import os, gc, json, time

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
os.environ["OMP_NUM_THREADS"] = "2"

import torch
torch.set_num_threads(2)
from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL = "Qwen/Qwen2-0.5B"
TOPK = 20
LENS_TOPK = 5

# Deliberately short prompts that end at a prediction point. The first three are
# the exact same statement in EN / DE / FR; every last token is "is"/"ist"/"est"
# so the next-token distribution should put "Paris" on top.
SENTENCES = [
    "The capital of France is",                    # EN
    "Die Hauptstadt von Frankreich ist",           # DE
    "La capitale de la France est",                # FR
    "The cat sat on the mat because",
    "Machine learning models learn from",
    "Language models predict the next",
    "Attention lets the model look at",
    "Neural networks approximate complex",
    "Die Katze sitzt auf der",
    "Le chat est assis sur le",
]


def mem_mb():
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    return int(line.split()[1]) / 1024.0
    except OSError:
        pass
    return 99999.0


avail = mem_mb()
print(f"[mem] available before load: {avail:.0f} MB")
if avail < 1800:
    raise SystemExit("Refusing to load: <1800 MB available. Free memory first.")

print(f"[load] {MODEL} bfloat16 eager offline")
tok = AutoTokenizer.from_pretrained(MODEL, local_files_only=True)
model = AutoModelForCausalLM.from_pretrained(
    MODEL, local_files_only=True, torch_dtype=torch.bfloat16,
    low_cpu_mem_usage=True, attn_implementation="eager",
).eval()
blk = model.model.layers
n_layers = model.config.num_hidden_layers
hidden = model.config.hidden_size
final_norm = model.model.norm
lm_head = model.get_output_embeddings()
print(f"[load] layers={n_layers} hidden={hidden}")

full = {
    "meta": {
        "model": MODEL, "hidden_size": hidden, "num_hidden_layers": n_layers,
        "snapshots": n_layers + 1, "topk": TOPK,
        "note": "residual[layer][token][dim] (0=embedding). attn_out/ffn_out[layer][token][dim]. attn_weights[layer][query][key] mean over heads.",
    },
    "samples": [],
}

for s in SENTENCES:
    ids = tok(s, add_special_tokens=False)["input_ids"]
    toks = [tok.decode([i]) for i in ids]
    T = len(ids)
    attn_out, ffn_out = [], []
    handles = []
    for layer in blk:
        handles.append(layer.self_attn.register_forward_hook(
            lambda m, i, o: attn_out.append(o[0].float().cpu())))
        handles.append(layer.mlp.register_forward_hook(
            lambda m, i, o: ffn_out.append(o.float().cpu())))
    t0 = time.time()
    with torch.inference_mode():
        out = model(input_ids=torch.tensor([ids]), output_hidden_states=True,
                    output_attentions=True, use_cache=False, return_dict=True)
    for h in handles:
        h.remove()

    residual = [[[round(float(x), 4) for x in vec] for vec in layer[0].float().cpu()]
                for layer in out.hidden_states]
    attn = [[[round(float(x), 4) for x in vec] for vec in a[0]] for a in attn_out]
    ffn = [[[round(float(x), 4) for x in vec] for vec in f[0]] for f in ffn_out]
    # attention weights: average over heads -> [layer][query][key]
    attn_w = [a[0].float().cpu().mean(dim=0).tolist() for a in out.attentions]

    logits = out.logits[0, -1].float()
    probs = torch.softmax(logits, dim=-1)
    topv, topi = torch.topk(probs, TOPK)
    top = [{"token": tok.decode([int(i)]), "prob": round(float(p), 6)}
           for p, i in zip(topv, topi)]

    # Logit lens: apply the final RMSNorm and the tied unembedding to every
    # layer's residual stream at the last token, so the view can show how the
    # next-token prediction develops layer by layer.
    lens = []
    for h in out.hidden_states:
        with torch.inference_mode():
            lens_probs = torch.softmax(lm_head(final_norm(h[0, -1:]))[0].float(), dim=-1)
        lens_v, lens_i = torch.topk(lens_probs, LENS_TOPK)
        lens.append([{"token": tok.decode([int(i)]), "prob": round(float(p), 6)}
                     for p, i in zip(lens_v, lens_i)])
    lens[-1] = top[:LENS_TOPK]

    def maxabs(mat):  # mat [token][dim]
        return max(abs(x) for row in mat for x in row)

    stats = {
        "residual_max": [maxabs(m) for m in residual],
        "attn_max": [maxabs(m) for m in attn],
        "ffn_max": [maxabs(m) for m in ffn],
        "residual_mean": [round(sum(sum(r) for r in m) / (len(m) * hidden), 4) for m in residual],
        "dims_max": [round(max(abs(residual[l][t][d]) for l in range(len(residual)) for t in range(T)), 4)
                     for d in range(hidden)],
    }

    full["samples"].append({
        "text": s, "tokens": toks, "residual": residual,
        "attn_out": attn, "ffn_out": ffn, "attn_weights": attn_w,
        "top": top, "lens": lens, "stats": stats,
    })
    print(f"\n[{time.time()-t0:5.2f}s] {' '.join(repr(t) for t in toks)}  (T={T})")
    print("   top20:", ", ".join(f"{d['token']!r} {d['prob']*100:.2f}%" for d in top))
    del out, residual, attn, ffn, attn_w, logits, probs, topv, topi
    gc.collect()

out_dir = "/home/norman/websites/asanai/blog/eoy/gpt2test"
os.makedirs(out_dir, exist_ok=True)
path = os.path.join(out_dir, "qwen_residual_full.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(full, f, ensure_ascii=False, separators=(",", ":"))
print(f"\n[saved] {path} ({os.path.getsize(path)/1e6:.1f} MB)")
print(f"[mem] available after: {mem_mb():.0f} MB")
