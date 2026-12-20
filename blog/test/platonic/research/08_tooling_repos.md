# 08 — Practical tooling, repositories, datasets and implementation details

**Project:** CPU-friendly Python GUI (uv + Gradio) that trains/loads small causal LMs, extracts layerwise activations, probes world structure, tests homomorphisms, performs causal activation patching, runs topology/Morse-style analysis, LoRA-finetunes, and diffs models.

**Research date:** 2026-12-20. **Local test environment:** Alpine Linux (musl), `uv 0.11.19`, Python 3.14. **Recommended target for the tool:** Python **3.12** on glibc Linux (or macOS/Windows), because torch has no musllinux wheels and scikit-learn/gudhi are absent on musl.

**Verification method.** Every URL/version/model ID below was checked against at least one of: GitHub API/raw files, PyPI JSON and wheel filenames, Hugging Face Hub API/raw configs/tokenizer files, arXiv abstract pages, or official docs (uv, Gradio, GUDHI, pyvene). More than 60 distinct lookups were made. Versions are "latest at lookup" and may move; pin them in the app. No full application code is included, only API contracts, minimal snippets and pseudocode.

---

## 0. Executive summary / recommendations

1. **Make raw Hugging Face `transformers` + forward hooks the primary backend.** It is the smallest, most stable path for GPT-2, Pythia, Qwen2.5 and SmolLM2/TinyLlama on CPU. Do **not** make TransformerLens a hard dependency: TransformerLens 4.x removed `HookedTransformer` and requires `transformers>=5.9,<5.24`, `torch>=2.6`, Python `>=3.10` (`transformer-lens 4.5.0`). It is excellent as an optional adapter, but its 4.x API (`TransformerBridge`) is very different from the 2.x/3.x notebooks most readers know.
2. **If you want TransformerLens with transformers 4.57.x, pin `transformer-lens==3.2.0`** (requires `transformers>=4.56`, `torch>=2.6`). Do not mix `transformer-lens>=4.5` with transformers 4.x.
3. **Capture block outputs with your own forward hooks and apply the real final norm explicitly for logit lens.** Across transformers 4.44–4.57 and 5.x, `hidden_states[-1]` is the **post-final-norm** state for GPT-2, Pythia (GPTNeoX), Qwen2 and Llama/SmolLM2; `hidden_states[-2]` is the input to the last block (output of block L-2), **not** the last block's raw output. The raw output of the last block is not present in `hidden_states` unless you use transformers 5.x `tie_last_hidden_states=False`.
4. **Use Python 3.12 + a glibc base image.** `torch 2.16.0` has cp312 manylinux_2_28 wheels but **no musllinux wheels and no sdist**; `scikit-learn` and `gudhi` also have no musllinux wheels. On Alpine, torch cannot be installed from PyPI (or from the PyTorch CPU index, which is also manylinux/glibc). `uv` itself runs on musl.
5. **Use the PyTorch CPU index explicitly** with `[[tool.uv.index]] ... explicit = true` plus `[tool.uv.sources] torch = { index = "pytorch-cpu" }`. Without it, Linux PyPI torch pulls CUDA wheels/dependencies. A verified CPU wheel (`torch-2.16.0+cpu-cp312-cp312-manylinux_2_28_x86_64.whl`) was **223,049,694 bytes (~223 MB)** at HEAD.
6. **Recommended dependency tiers**
   - **Core:** `torch` (CPU index), `transformers`, `peft`, `accelerate` (PEFT dependency), `safetensors`, `tokenizers`, `huggingface-hub`, `numpy`, `scipy`, `scikit-learn`, `ripser`, `persim`, `plotly`, `gradio`, `pandas`.
   - **Optional ML/interp:** `transformer-lens` (version chosen by transformers pin), `nnsight`, `nnterp`, `sae-lens`, `pyvene`, `datasets`, `rsatoolbox`, `gudhi`, `kmapper`.
   - **Avoid for this app:** `giotto-tda` (AGPL-3.0, pins `scikit-learn==1.3.2`, stale), `dionysus` (manylinux_2_39 only), `torch_topological` (heavy stack: gudhi + giotto-ph + POT + torch), `baukit` (no license, no PyPI, stale), `repeng` (`numpy<2.0.0`), `bitsandbytes` on CPU, and the gigantic chess activation datasets unless needed.
7. **Similarity + calibration:** use `netrep` (MIT GitHub-only; CKA/Procrustes/permutation metric) or a small in-house CKA implementation; use `rsatoolbox` (MIT, PyPI) for RSA/inference. For a significance/null test, hand-roll row-permutation calibration by permuting samples of X or Y and recomputing CKA/RSA; `netrep.metrics.PermutationMetric` aligns neuron permutations, it is **not** a null-distribution test.
8. **TDA:** `ripser` + `persim` is enough for Vietoris–Rips H0/H1 and bottleneck/Wasserstein distances, with good Python 3.12 wheel coverage (including musllinux for ripser). Add `gudhi` only if you need lower-star/cubical/simplex-tree persistence and can accept glibc-only x86_64 Linux wheels.
9. **Gradio:** current Gradio 6.34 has breaking API moves relative to 5.x: `theme`, `css`, `css_paths`, `js`, `head`, `head_paths` moved from `gr.Blocks(...)` to `demo.launch(...)`; `show_api` is replaced by `footer_links`; event `api_name=False`/`show_api` is replaced by `api_visibility`. `gr.Plot`, `gr.Dataframe`, `gr.File`, generator streaming, `launch(prevent_thread_lock=True, server_name="0.0.0.0", share=False)` and `GRADIO_ANALYTICS_ENABLED=False` all exist in 6.34.
10. **Dataset licensing is mixed.** MIB/RAVEL `hij/ravel`/Othello `taufeeque/othellogpt`/InterpBench model have clear licenses; Geometry of Truth (HF `other`, repo no LICENSE), SAEBench (no LICENSE), Nanda Grokking weights (no LICENSE), and `adamkarvonen/othello_45MB_games` (no license) need care before redistribution.

---

## 1. Interpretability libraries: verified APIs, support, license, maintenance

Versions and licenses were read from PyPI JSON and GitHub repositories on 2026-12-20.

| Library | Latest (PyPI) | License | Maintenance signal | Target-model support | Weight/CPU fit |
|---|---|---|---|---|---|
| **TransformerLens** `transformer-lens` | **4.5.0** | MIT | active (repo pushed 2026-12-20) | GPT-2, Pythia, Qwen2.5, SmolLM2, TinyLlama **verified** in registry; 15k+ models claimed | heavy-ish: `torch>=2.6`, `transformers>=5.9,<5.24`, `datasets`, `wandb`, `accelerate`, `pandas`, `rich`, `jaxtyping`, `beartype`, etc. |
| **nnsight** | **0.8.4** | MIT | active (repo pushed 2026-12-20) | generic HF models via `TransformersModel`; GPT-2 README example; NDIF remote optional | lightweight relative to TL; deps: torch, greenlet, pydantic, pyyaml, cloudpickle, transformers, huggingface-hub, websocket-client, zstandard, httpx, tqdm |
| **nnterp** | **2.0.0** | MIT | active (pushed 2026-11-18) | GPT-2, Llama, Pythia, Qwen, Gemma, Mamba families (README); Llama-style unified names | depends on `nnsight>=0.8`, **`transformers>=5.19`**, jaxtyping; lightweight |
| **SAELens** `sae-lens` | **6.57.2** | MIT (README badge; PyPI metadata blank) | active (pushed 2026-12-18) | pretrained SAEs for **gpt2-small**, **pythia-70m-deduped** verified in registry; inference any PyTorch model via `encode`/`decode` | heavy training deps; inference CPU okay (`SAE.from_pretrained(..., device="cpu")`) |
| **circuitsvis** | **1.43.3** | MIT | active-ish (pushed 2026-04-30) | model-agnostic (takes token list + attention/activation arrays) | visualization only; Jupyter/React oriented; torch dep |
| **pyvene** | **0.1.8** | Apache-2.0 | active-ish (pushed 2026-03-06) | model mappings verified for GPT2, GPTNeoX/Pythia, Qwen2, Llama; SmolLM2 uses Llama class | heavier: `datasets`, `plotnine`, `ipywidgets`, `matplotlib`, `tokenizers`, `transformers>=4.45.1` |
| **repeng** | **0.4.0** | MIT (repo; PyPI license blank) | pushed 2025-09-24 | GPT-2-like (`transformer.h`) and Llama/Mistral/Qwen/SmolLM-like (`model.layers`); **not Pythia** | deps include **`numpy<2.0.0`**, `gguf`, `scikit-learn>=1.4`, `torch>=2.1.2`, `transformers>=4.36.2`; conflicts with modern numpy 2 stack |
| **baukit** | no PyPI (`pip install git+...`) | **none declared** | pushed 2024-02-22 | any PyTorch model via named modules | small; no license means do not redistribute; `Trace`, `TraceDict`, `replace_module`, `subsequence` |
| **Transformer Scout** | not found | — | — | — | No verified GitHub/PyPI/HF artifact matching a mech-interp library named "Transformer Scout" |
| **serimats** | not a library | — | — | — | SERI MATS is a training program; GitHub hits are application repos, not a reusable package |
| **HookedTransformer legacy** | removed in TL 4.0; TL 3.2.0 still available | MIT | 3.x branch maintained for bug fixes only | — | `HookedTransformer.from_pretrained` works only in TL <=3.x; TL 4.0 raises `ImportError` pointing to `TransformerBridge` |

### 1.1 TransformerLens 4.5.0 — exact current API

**Install / load.** README and docs (`https://github.com/TransformerLensOrg/TransformerLens`, `docs/source/content/getting_started.md`):

```python
from transformer_lens.model_bridge import TransformerBridge

bridge = TransformerBridge.boot_transformers("gpt2", device="cpu")
logits, cache = bridge.run_with_cache("Hello world")
```

- `HookedTransformer` is removed in 4.0 (`docs/source/content/migrating_to_v4.md`). Use `TransformerBridge.boot_transformers(name)`.
- By default the bridge **preserves raw HF weights**: logits/activations match HF, **not** legacy `HookedTransformer`. Call `bridge.enable_compatibility_mode()` for legacy numerics (LayerNorm folding, `center_writing_weights`, `center_unembed`) — verified in migration docs.
- Legacy TL-format repos (`NeelNanda/*`, `Baidicoot/*`, e.g. `Baidicoot/Othello-GPT-Transformer-Lens`) have no HF `model_type`; load with `TransformerBridge.boot_tl_legacy(name)` (or `boot_transformers` routes known aliases with a warning).
- `run_with_cache(input, return_cache_object=True, remove_batch_dim=False, names_filter=None, stop_at_layer=None, start_at_layer=None, pos_slice=None, incl_bwd=False, reset_hooks_end=True, clear_contexts=False, **kwargs)` returns `(output, ActivationCache)` by default; `return_cache_object=False` returns `(output, Dict[str, Tensor])`. Hooks passed directly to `run_with_cache` are rejected; use `with bridge.hooks(fwd_hooks=...)` around it, or `bridge.run_with_hooks(input, fwd_hooks=[(name, fn), ...], ...)`.
- `bridge.run_with_hooks(...)` returns logits by default, supports `fwd_hooks`, `bwd_hooks`, `return_type="logits"` (other return types supported per bridge; scalar loss needed for `incl_bwd=True`), `start_at_layer`, `stop_at_layer`.
- `transformer_lens.utilities.get_act_name` still exists with HT-style shorthand (`get_act_name("resid_pre", 2)` → `"blocks.2.hook_resid_pre"`, `get_act_name("embed")` → `"hook_embed"`).

**Verified model IDs in the v4 model registry** (`transformer_lens/tools/model_registry/data/supported_models.json`):

| HF model ID | TL registry architecture | Status |
|---|---|---|
| `openai-community/gpt2` | `GPT2LMHeadModel` | verified (core) |
| `distilbert/distilgpt2` | `GPT2LMHeadModel` | verified (full) |
| `EleutherAI/pythia-70m-deduped` | `GPTNeoXForCausalLM` | verified (full) |
| `EleutherAI/pythia-160m-deduped` | `GPTNeoXForCausalLM` | verified (full) |
| `HuggingFaceTB/SmolLM2-135M` | `LlamaForCausalLM` | verified (full) |
| `HuggingFaceTB/SmolLM2-360M` | `LlamaForCausalLM` | verified (core) |
| `Qwen/Qwen2.5-0.5B` | `Qwen2ForCausalLM` | verified (full; P4 skipped) |
| `Qwen/Qwen2.5-0.5B-Instruct` | `Qwen2ForCausalLM` | verified (core; prompt profile chat) |
| `TinyLlama/TinyLlama-1.1B-Chat-v1.0` | `LlamaForCausalLM` | verified (full; prompt profile chat) |
| `sshleifer/tiny-gpt2` | `GPT2LMHeadModel` | **status 3 / below threshold** (P3 logits equivalence failed); use only as a UI smoke-test model, not for numeric parity tests |

Legacy aliases are deprecated but still accepted with a warning. `model_aliases.json` maps `gpt2` → `gpt2-small`, `Baidicoot/Othello-GPT-Transformer-Lens` → `othello-gpt`, etc.

**Hook names in TL 4.5** (from `docs/source/content/model_structure.md`, which is itself checked by tests against a tiny GPT-2 and Gemma-3 bridge):

| Tensor | Canonical name | Legacy HT alias |
|---|---|---|
| token embeddings | `embed.hook_out` | `hook_embed` |
| positional embeddings | `pos_embed.hook_out` (absent on rotary models) | `hook_pos_embed` |
| block input residual (`resid_pre`) | `blocks.{i}.hook_in` | `blocks.{i}.hook_resid_pre` |
| residual after attention add-back (`resid_mid`) | `blocks.{i}.ln2.hook_in` (sum, not attention branch; `blocks.{i}.mlp.hook_in` when there is no `ln2`) | `blocks.{i}.hook_resid_mid` |
| block output residual (`resid_post`) | `blocks.{i}.hook_out` | `blocks.{i}.hook_resid_post` |
| attention branch output | `blocks.{i}.attn.hook_out` | `blocks.{i}.hook_attn_out` |
| MLP branch output | `blocks.{i}.mlp.hook_out` | `blocks.{i}.hook_mlp_out` |
| attention pattern | `blocks.{i}.attn.hook_pattern` | same |
| MLP pre/post activation | `blocks.{i}.mlp.hook_pre`, `blocks.{i}.mlp.hook_post` | same |
| final norm **pre-gain/bias normalized** | `ln_final.hook_normalized` | same (legacy meaning) |
| final norm output (gain/bias applied) | `ln_final.hook_out` | no legacy equivalent |
| logits | `unembed.hook_out` | `hook_unembed` |

**Important alias/flag caveats.**
- `blocks.{i}.hook_resid_mid` aliases `blocks.{i}.ln2.hook_in` (the residual **sum** after attention), not `blocks.{i}.attn.hook_out`.
- `blocks.{i}.hook_mlp_in`, `blocks.{i}.hook_attn_in`, `blocks.{i}.hook_q_input/...`, `blocks.{i}.attn.hook_result` are **flag-gated legacy hooks**, not aliases. Enable with `bridge.set_use_hook_mlp_in(True)`, `bridge.set_use_split_qkv_input(True)`, `bridge.set_use_attn_result(True)` etc. (docs `model_structure.md`).
- `hook_normalized` on any norm is `x / scale` **before** learned gain/bias; `hook_out` is the real norm output. Do not use `ln_final.hook_normalized` as the final-norm output for logit lens.
- Qwen2 is GQA; K/V hooks have `n_key_value_heads` shape. GPT-2 and GPTNeoX have fused QKV; split-QKV hooks are not reachable on fused-QKV bridges (docs list GPT-2, BLOOM, GPT-NeoX, Falcon, Phi-3, CodeGen among fused-QKV).
- `enable_compatibility_mode()` changes numerics (folded/centered weights), not names.

**Built-in helpers worth using if TL is present** (paths verified in repo):
- `transformer_lens/tools/analysis/logit_lens.py`: `logit_lens(model, tokens, ...)` and `logit_readout(...)` apply the real `ln_final` module, `W_U`, `b_U`, and adapter output transforms (Gemma softcap, Cohere scale, etc.), chunking over vocabulary. This avoids the "did I apply the final norm?" bug.
- `transformer_lens/tools/analysis/attribution_patching.py`, `direct_path_patching.py`, `interchange.py`, `sparse_probing.py`, `direct_logit_attribution.py` exist in the same folder.
- `demos/` contains `Activation_Patching_in_TL_Demo.ipynb`, `Attribution_Patching_Demo.ipynb`, `Grokking_Demo.ipynb`, `Othello_GPT.ipynb`, `Qwen.ipynb`, `LLaMA.ipynb`, `Tracr_to_Transformer_Lens_Demo.ipynb`, `Main_Demo.ipynb` (verified via git tree).

### 1.2 nnsight 0.8.4 — trace/save/edit

README (`https://github.com/ndif-team/nnsight`) verified on 2026-12-20:

```python
from nnsight import TransformersModel
model = TransformersModel("openai-community/gpt2", dispatch=True)
with model.trace("The Eiffel Tower is in the city of"):
    model.transformer.h[0].output[:] = 0          # edit in place
    hidden = model.transformer.h[6].output.save() # read
    logits = model.output.logits.save()
```

- Inside `with model.trace(...)` you describe operations; `.save()` is mandatory for tensors used after the block; `nnsight.save(x)` also works.
- `.output` for GPT-2 blocks is a plain tensor; some modules return tuples, so index `.output[0]`.
- Module paths are native HF paths: GPT-2 `model.transformer.h[i]`; Qwen/Llama `model.model.layers[i]`; Pythia `model.gpt_neox.layers[i]`.
- `with model.trace(..., remote=True)` runs on NDIF after `CONFIG.set_default_api_key(...)`; local CPU tracing needs no key.
- `NNsight(nn.Module)` wraps arbitrary PyTorch models, not only HF.

### 1.3 nnterp 2.0.0 — one module vocabulary over nnsight

README (`https://github.com/ndif-team/nnterp`) verified:

```python
from nnterp import StandardizedTransformer
model = StandardizedTransformer("openai-community/gpt2")
with model.trace("The Eiffel Tower is in"):
    attn = model.layers[5].self_attn.attention_output.save()
    resid = model.layers[5].layer_output.save()
    logits = model.logits.save()
```

- Unifies names to Llama-style: `model.embed_tokens`, `model.layers[i]`, `model.layers[i].self_attn`, `.mlp`, `model.norm`, `model.lm_head`; GPT-2's `transformer.h[i]` and `model.layers[i]` are the same nnsight envoy (native names keep working).
- Standard values: `layer_input`, `layer_output` (residual leaving block), `attention_output`, `mlp_output`, `attention_norm_output`, `layer_mid`, `mlp_norm_output`, `mlp_input`; whole-model `token_embeddings`, `final_norm_output`, `lm_head_output`, `next_token_probs`; methods `steer`, `skip_layers`, `project_on_vocab`, `get_topk_closest_tokens`.
- `model.project_on_vocab(model.layers[6].layer_output).save()` is a logit-lens helper.
- **Version constraint:** `nnterp 2.0.0` requires `transformers>=5.19` and `nnsight>=0.8`; incompatible with a transformers 4.57 pin.
- README recommends `attn_implementation="eager"` when saving `attention_probabilities` (SDPA doesn't expose them).

### 1.4 SAELens 6.57.2

PyPI/README (`https://github.com/decoderesearch/SAELens`) verified:
- v6 is a major refactor; inference is framework-agnostic (`encode()`/`decode()` on any activations), with deep TL integration via `SAETransformerBridge` and legacy `HookedSAETransformer`.
- API (from `sae_lens/saes/sae.py`):

```python
from sae_lens import SAE
sae = SAE.from_pretrained(
    release="gpt2-small-res-jb",
    sae_id="blocks.0.hook_resid_pre",
    device="cpu",
    dtype="float32",
)
feats = sae.encode(acts)      # activations at the hook point, e.g. [batch, pos, d_model]
recon = sae.decode(feats)
```

- Verified pretrained releases/IDs in `sae_lens/pretrained_saes.yaml`:
  - `gpt2-small-res-jb` → repo `jbloom/GPT2-Small-SAEs-Reformatted`, IDs `blocks.{0..11}.hook_resid_pre`; model link `https://huggingface.co/gpt2`.
  - `pythia-70m-deduped-res-sm` → repo `ctigges/pythia-70m-deduped__res-sm_processed`, IDs `blocks.0.hook_resid_pre`, `blocks.{0..5}.hook_resid_post`; model link `https://huggingface.co/EleutherAI/pythia-70m-deduped`.
- Hook names are legacy TL names; on raw HF, map `blocks.i.hook_resid_pre` → input to block i, `hook_resid_post` → output of block i. With TL 4.5, legacy aliases resolve automatically.
- `sae-lens 6.57.2` requires `transformer-lens>=3.0,<5.0` and `transformers>=4.38.1,<6.0`; active maintenance. SAEs for Qwen2/SmolLM2 are not in the default registry list; use `encode`/`decode` with any HF activation if you find compatible SAE weights elsewhere.

### 1.5 pyvene 0.1.8 — interventions / activation patching

Docs/README (`https://github.com/stanfordnlp/pyvene`, `https://stanfordnlp.github.io/pyvene/`) and `pyvene/__init__.py` verified. API pattern from `tutorials/basic_tutorials/Basic_Intervention.ipynb`:

```python
import pyvene as pv
config = pv.IntervenableConfig(
    model_type=type(model),
    representations=[
        pv.RepresentationConfig(layer, "mlp_output", "pos", 1),
    ],
    intervention_types=pv.VanillaIntervention,
)
intervenable = pv.IntervenableModel(config, model)
_, counterfactual_outputs = intervenable(base, [source], {"sources->base": pos})
```

- For activation patching use component `"block_output"` (or `"block_input"`), `"mlp_output"`, `"attention_output"`; `unit="pos"` and `max_number_of_units=1` for single-position swaps. The tutorial uses the shorthand `{"sources->base": pos_i}`; see docs for batched/position-list forms.
- Mappings verified in `pyvene/models/intervenable_modelcard.py`: `GPT2LMHeadModel`, `GPTNeoXModel`/`GPTNeoXForCausalLM`, `LlamaForCausalLM`, `Qwen2Model`/`Qwen2ForCausalLM` (plus Gemma, Mistral, OLMo, Qwen3, etc.).
- GPT-2 mapping uses `transformer.h[%s]` for `block_input`/`block_output`, `transformer.h[%s].mlp` for `mlp_output`, `transformer.h[%s].attn.resid_dropout` for `attention_output`; Qwen2 uses `model.layers[%s]` / `.mlp` / `.self_attn`.
- Exports include `VanillaIntervention`, `AdditionIntervention`, `SubtractionIntervention`, `RotatedSpaceIntervention`, `BoundlessRotatedSpaceIntervention`, `ZeroIntervention`, `CollectIntervention`, `ConstantSourceIntervention`, `LowRankRotatedSpaceIntervention`, `SigmoidMaskIntervention`, etc.
- Not "static intervention" by name (`StaticRepresentationIntervention` is not in the public `__init__`); use `VanillaIntervention`/`CollectIntervention`/`ConstantSourceIntervention` or custom subclasses.
- PyPI deps are heavy (`datasets`, `plotnine`, `ipywidgets`, `matplotlib`, `tokenizers`, `transformers>=4.45.1`, `torch>=2.0`); it is an optional adapter, not core.

### 1.6 repeng 0.4.0 — control vectors / representation engineering

README and wheel source (`https://github.com/vgel/repeng`) verified:

```python
from repeng import ControlVector, ControlModel, DatasetEntry
model = ControlModel(model, list(range(-5, -18, -1)))
vec = ControlVector.train(model, tokenizer, dataset)
model.set_control(vec, strength)
```

- `ControlVector.train(model, tokenizer, dataset)` takes `DatasetEntry` pairs of positive/negative prompt-completion examples; `ControlModel.set_control(vector, strength)`; `dataset` helpers in the README/notebooks.
- `model_layer_list` supports `model.model.layers` ("mistral-like", also Llama/Qwen/SmolLM/TinyLlama) and `model.transformer.h` (GPT-2). **Pythia/GPTNeoX raises `ValueError: don't know how to get layer list`**.
- `repeng` pins `numpy<2.0.0` (PyPI metadata) — if installed into a modern env it will downgrade numpy and can break other packages. Prefer implementing steering in ~20 lines with forward hooks, or isolate repeng in its own venv.
- Repo license MIT; PyPI metadata license blank.

### 1.7 circuitsvis and baukit

- **circuitsvis 1.43.3 (MIT).** `import circuitsvis as cv; cv.attention.attention_patterns(tokens=[...], attention=attn)` where `attention` is `[n_heads, dest, src]`; README notes `attention_patterns` is deprecated in favor of `attention_heads`; `cv.tokens.colored_tokens(tokens, values)` verified in wheel source. It is a React/Jupyter visualization library; for Gradio, either embed the returned HTML via `gr.HTML` or (safer) render Plotly heatmaps in-app.
- **baukit.** `pip install git+https://github.com/davidbau/baukit` (no PyPI). Verified README: `from baukit import Trace`; `with Trace(net, 'layer.name') as ret: _ = net(inp); representation = ret.output`; also `TraceDict`, `subsequence`, `replace_module`. GitHub API reports **no license**; last push 2024-02-22. Do not vendor/redistribute without permission; its API is simple enough to replicate with `register_forward_hook`.

### 1.8 Manual hooking with HF `transformers`: required pitfalls

These are the bugs to encode as tests if you implement hooks yourself (recommended for the core app):

1. **Numerics differ between TL and HF.** TL 4 defaults to raw HF weights; TL 3 `HookedTransformer` folded LayerNorm and centered weights. If you compare with HF logits or logit lens, use raw HF (`TransformerBridge` default, or no compatibility mode) and apply the actual `ln_f`/`norm` module.
2. **Block output may be a tensor or a tuple** depending on model/version/config (`return_dict`, `output_attentions`, hidden-states handling). Always do `out0 = out[0] if isinstance(out, tuple) else out` and rebuild `(new0,) + out[1:]` when patching.
3. **Pythia uses parallel attention + MLP** (`use_parallel_residual=True`, `rotary_pct=0.25`): block output = input + attn_out + mlp_out; attention and MLP read the same normalized residual. Patching `mlp` output only patches the MLP branch, not the full residual.
4. **SDPA hides attention weights.** For attention-pattern analysis call `AutoModelForCausalLM.from_pretrained(..., attn_implementation="eager")`; activation hooks on block outputs and MLP/attention outputs still fire under SDPA.
5. **Remove hooks in `finally`.** Use `handle.remove()`; do not rely on GC. Run extraction under `model.eval()` and `torch.no_grad()`.
6. **Token alignment is positional.** Clean/corrupted prompts must have matching token positions. Use the same tokenizer and `padding_side`, and mask/pad consistently. GPT-2 has no pad token; setting `pad_token = eos_token` is common, but do not patch pad positions.
7. **Leading-space BPE.** In GPT-2/SmolLM2/Qwen ByteLevel tokenizers, `" Paris"` and `"Paris"` usually tokenize as different token IDs. Use the exact string form the model sees when selecting target tokens and when computing probe labels; board/move tokens in Othello are single tokens by construction.
8. **Multi-token words.** Probe per token or aggregate a word's sub-tokens (mean of residual vectors) using offset mappings; never assume one token per word or align across tokenizers.
9. **Vocabulary padding / stray rows.** Model logit dimensions can exceed tokenizer vocabulary: Pythia config `vocab_size=50304` while tokenizer has 50,254 base + 25 added tokens (max id 50276, so usable length 50,277); Qwen2.5 config `vocab_size=151936` while tokenizer has 151,643 base + 22 added (max id 151,664, usable length 151,665). Slice/ filter top-k logits to `len(tokenizer)` (or mask unused rows) when decoding or reporting top tokens.
10. **Final norm off-by-one.** See §5.3: `hidden_states[-1]` is post-final-norm; `hidden_states[-2]` is the input to the last block. Capture raw block outputs with hooks and apply the final norm yourself for logit lens.
11. **HF v5 renames and args.** In `transformers 5.27.1`, Pythia's output head is `model.lm_head` (v4 was `model.embed_out`), and `from_pretrained(..., torch_dtype=...)` is deprecated in favor of `dtype=` (`modeling_utils.py` lines 1401–1406: "`torch_dtype` is deprecated! Use `dtype` instead!"). Use `model.get_output_embeddings()` or version-branching to avoid hardcoding.
12. **Do not use `trust_remote_code`.** All target models use built-in transformers classes (`gpt2`, `gpt_neox`, `qwen2`, `llama`).

---

## 2. Representation-similarity tooling

| Tool | Version / source | License | Fit for this project |
|---|---|---|---|
| **netrep** | GitHub only (`ahwillia/netrep`), `pip install -e .` | MIT (GitHub API) | **Best single optional toolkit**: `LinearMetric` (Procrustes/CCA interpolation via `alpha`), `LinearCKA`, `PermutationMetric` (optimal neuron permutation alignment), `GaussianStochasticMetric`, `EnergyStochasticMetric`; sklearn `fit`/`score` API, cross-validatable |
| **torch-cka** (`torch_cka` import) | PyPI **0.21**, `AntixK/PyTorch-Model-Compare` | MIT; repo pushed 2023-05-17 | `CKA(model1, model2, model1_layers=..., model2_layers=...)`, `.compare(dataloader)`, `.export()`. README/package aimed at vision nets (ResNet examples); for HF causal LMs you must verify layer extraction/output-tuple behavior. `pip install torch-cka` (PyPI name has hyphen; README says `torch_cka`) |
| **google-research representation_similarity** | `google-research/google-research/representation_similarity/` | Apache-2.0 (parent repo) | Old Kornblith-ish CKA code; folder currently contains only `README.md` + `Demo.ipynb`; not a maintained package |
| **svcca** | `google/svcca` | Apache-2.0; **archived** (pushed 2021) | Historical CCA/PWCCA reference; not recommended as live dependency |
| **rsatoolbox** | PyPI **1.0.0**, `rsagroup/rsatoolbox` | MIT; Python >=3.10; active (pushed 2026-12-10) | RSA RDM computation/comparison/inference: `rsatoolbox.data.Dataset`, `rsatoolbox.rdm.calc_rdm`, `rsatoolbox.rdm.compare`, `rsatoolbox.inference.eval_fixed`, `eval_bootstrap_rdm`, `eval_bootstrap_pattern`, `rsatoolbox.vis.plot_model_comparison`; docs `https://rsatoolbox.readthedocs.io/` |
| **relreps** (relative representations) | `lucmos/relreps` | MIT; pushed 2023-04-26 | Research code for zero-shot latent communication via relative representations (arXiv 2209.15430); not a pip package with stable API |
| **vec2vec** | `rjha18/vec2vec` | **no license detected**; pushed 2026-07-07 | GAN translation between embedding spaces (arXiv 2505.12540); trained weights on GitHub releases; unsupervised, no paired data; not needed for layerwise CKA |
| **mini-vec2vec** | `guy-dar/mini-vec2vec` | **no license detected**; pushed 2025-10-11 | Minimal vec2vec implementation; research code |
| **"Getting Aligned"** | arXiv **2310.13018**, "Getting aligned on representational alignment" (Sucholutsky et al.) | paper/survey | Conceptual survey/position paper; **not a code library**. PyPI **`repralign 0.1.1`** (MIT, author `jnmz`, deps torch/transformers/Pillow/etc.) is a separate small multimodal layer-alignment package, not from this paper |
| **brain-score** | `brain-score/brain-score` returned 404 on GitHub API at lookup; related org repos like `brain-score/candidate_models` exist | — | Not verified as a usable core dependency; skip |
| **"cka"** PyPI | `cka 0.1.5` | MIT metadata | **Not** centered kernel alignment: PyPI description is "A placeholder Python SDK package for BSO" (`yourorg/bso`); do not install by name without checking |

### 2.1 Verified netrep API

From `ahwillia/netrep` README and `netrep/metrics/` source:

```python
from netrep.metrics import LinearMetric
proc = LinearMetric(alpha=1.0, center_columns=True)  # alpha=1 -> rotation/Procrustes-like; alpha=0 -> CCA-like
proc.fit(X_train, Y_train)                           # X: (n_samples, n_neurons_1), Y: (n_samples, n_neurons_2)
dist = proc.score(X_test, Y_test)
```

- `LinearMetric` zero-pads the smaller representation by default (`zero_pad=True`) when neuron counts differ; `alpha` ranges `0..1`.
- `netrep.metrics.cka.LinearCKA` provides CKA; `netrep.metrics.perm.PermutationMetric` finds optimal **permutation** alignment (Hungarian/linear sum assignment), with `score_method="angular"|"euclidean"`.
- `GaussianStochasticMetric`/`EnergyStochasticMetric` are for stochastic (trial-varying) representations.
- Because it follows scikit-learn estimators, `sklearn.model_selection.cross_validate(metric, X, Y, cv=10)` works.

### 2.2 Verified rsatoolbox API

README + docs source (`docs/source/inference.rst`, `src/rsatoolbox/`):

```python
import numpy as np, rsatoolbox
data = rsatoolbox.data.Dataset(np.random.rand(10, 5))
rdms = rsatoolbox.rdm.calc_rdm(data)
# model comparison/inference:
# results = rsatoolbox.inference.eval_fixed(models, rdms, method='corr_cov')
# rsatoolbox.vis.plot_model_comparison(results)
```

- Inference module exposes `eval_fixed`, `eval_bootstrap_rdm`, `eval_bootstrap_pattern` (verified in docs); RDMs via `rsatoolbox.rdm.calc_rdm`; comparison measures via `rsatoolbox.rdm.compare`.
- `rsatoolbox.vis.show_rdm(rdms)` for quick plots; `rsatoolbox.vis.plot_model_comparison(results)` for model comparisons.

### 2.3 Permutation calibration (null tests) — what is and is not provided

- **`netrep.PermutationMetric` is alignment, not calibration.** It finds optimal neuron permutations between two representations; it does not produce a p-value for "is CKA above chance?".
- **`rsatoolbox.inference`** provides bootstrap-based uncertainty and model comparisons (`eval_bootstrap_rdm`, etc.) rather than a drop-in permutation p-value for arbitrary layer pairs.
- **Recommended:** implement the null yourself, explicitly over **samples** (rows), not neurons:
  1. Align token/state sample rows across X and Y (same inputs, same positions).
  2. Compute observed similarity `s_obs = CKA(X, Y)` (or RSA correlation).
  3. For `k in 1..K`: permute rows of Y (or X), recompute `s_k = CKA(X, P_k Y)`.
  4. Report `p = (1 + #{s_k >= s_obs}) / (K + 1)` and a z-score. Use identical permutations for all layers if you want a layerwise null curve, and keep a held-out sample split for fitting Procrustes/CCA-like metrics.
- For CKA with linear kernel, the pure NumPy/Torch fallback is short and avoids a heavyweight dependency:
  - center columns of `X (n×d1)` and `Y (n×d2)`;
  - `K = X @ X.T`, `L = Y @ Y.T`;
  - `hsic(K, L) = trace(K @ L) / (n-1)^2` (or use the unbiased estimator for small n);
  - `CKA = hsic(K, L) / sqrt(hsic(K, K) * hsic(L, L))`; use `float64`, and note memory is O(n²).
- Do not compare CKA values across different sample sets, tokenization, or pooling schemes; use identical token positions across layers/models.

---

## 3. Topological data analysis (TDA) tooling and packaging

Wheel information below is from the PyPI JSON API for the latest release on 2026-12-20. "cp312" means Python 3.12 wheels exist for Linux x86_64.

| Package | Latest | License (verified source) | cp312 glibc Linux wheel | cp312 musllinux wheel | Wheel size | Declared runtime deps | Role |
|---|---|---|---|---|---|---|---|
| **ripser** | **0.7.1** | MIT (README; repo API says NOASSERTION) | yes: `manylinux_2_24_x86_64.manylinux_2_28_x86_64` (also aarch64) | **yes**: `musllinux_1_2_x86_64` and aarch64 | ~0.84 MB manylinux; ~1.86 MB musl | `numpy`, `persim`, `scipy`, `scikit-learn` | Vietoris–Rips H0/H1+ persistence; fastest practical default |
| **persim** | **0.4.3** | MIT | pure Python `py3-none-any` | pure Python (but deps: sklearn has no musl wheel) | ~0.05 MB | `deprecated`, `joblib`, `matplotlib`, `numpy`, `scikit-learn`, `scipy` | bottleneck/Wasserstein distances, persistence images/landscapes, `plot_diagrams` |
| **gudhi** | **3.13.0** | MIT (repo `LICENSE` on master; docs pages also say MIT) | yes: `manylinux_2_27_x86_64.manylinux_2_28_x86_64`; cp310–cp314 | **no musllinux wheels** (and no Linux aarch64 wheels; macOS universal2 + Windows wheels exist) | ~4.46 MB Linux x86_64 | none declared (C++ extension) | SimplexTree, CubicalComplex, lower-star/extended persistence, edge collapses |
| **giotto-tda** | **0.6.2** | **AGPL-3.0** (PyPI license field) | yes: `manylinux_2_17_x86_64`; cp310–cp312 (no cp313/cp314) | no | ~1.36 MB | `scikit-learn==1.3.2`, `giotto-ph`, `pyflagser`, `igraph`, `plotly`, `ipywidgets`, etc. | pipelines for Rips/Cubical persistence + Mapper; stale (repo last push 2024-06-18); avoid for licensing and dependency-pin reasons |
| **torch_topological** | **0.1.9** | PyPI metadata blank | pure wheel `py3-none-any` | pure Python, but deps heavy | ~0.06 MB | `giotto-ph>=0.2`, `gudhi>=3.4`, `matplotlib>=3.5`, `pot>=0.9`, `torch>=1.12` | differentiable persistence/topological regularization helpers; pulls gudhi + POT + torch |
| **scikit-tda** | **1.1.1** | MIT | pure Python metapackage | pure Python | ~0.0 MB | (metapackage) | umbrella install for scikit-tda projects |
| **kmapper** (KeplerMapper) | **2.1.0** | MIT | pure Python `py3-none-any` | pure Python (deps sklearn/Jinja2; sklearn lacks musl wheel) | ~0.13 MB | `scikit-learn`, `numpy`, `scipy`, `Jinja2` | Mapper algorithm and HTML visualization |
| **dionysus** | **2.2.3** | repo `mrzv/dionysus` license not SPDX-detected | yes but **manylinux_2_39_x86_64 only** (glibc ≥2.39); cp310–cp313 | no | ~0.87 MB | `intervaltree>=3.1`, `numpy>=2`, `sortedcontainers>=2.4` | alternative persistent homology library; poor portability (Ubuntu 22.04 is glibc 2.35) |
| **eirene** | not on PyPI (404) | — | — | — | — | — | no verified pip artifact; skip |
| **dmsh** | 0.3.9 | PyPI metadata blank | `cp312-none-any` wheel | pure wheel | ~0.11 MB | — | **2D/3D mesh generation, not TDA**; no reason to add for persistence |

**Install-size takeaway:** `ripser` (~0.8–1.9 MB wheel) + `persim` (~0.05 MB) is tiny; the real size comes from `scipy`/`scikit-learn`/`matplotlib` already in the app. `gudhi` is only ~4.5 MB and fast, but Linux wheels are glibc x86_64 only. `dionysus` needs glibc ≥2.39, so it is unsuitable for a general Alpine/older-Ubuntu image. `giotto-tda`'s `scikit-learn==1.3.2` pin conflicts with a modern Python 3.12 stack and its AGPL license may matter for distribution.

### 3.1 Verified ripser/persim API

`ripser` signature from the installed 0.7.1 wheel (`ripser/ripser.py`):

```python
def ripser(X, maxdim=1, thresh=np.inf, coeff=2, distance_matrix=False,
           do_cocycles=False, metric="euclidean", n_perm=None): ...
```

Minimal verified usage (README):

```python
import numpy as np
from ripser import ripser
from persim import plot_diagrams, bottleneck, wasserstein

res = ripser(X, maxdim=1, metric="euclidean")   # X: (n_points, n_features)
dgms = res["dgms"]                              # dgms[0] = H0, dgms[1] = H1; each (n_bars, 2)
H0, H1 = dgms[0], dgms[1]

d1 = bottleneck(H1_a, H1_b)                     # persim.bottleneck(dgm1, dgm2, matching=False)
d2 = wasserstein(H1_a, H1_b)
plot_diagrams(dgms, show=False)
```

- For a precomputed distance matrix (e.g., shortest-path distances on a state-transition graph), pass `distance_matrix=True`; `thresh` caps edge lengths and controls memory/time.
- `maxdim=1` computes H0 and H1; H0 always contains an infinite death bar (`np.inf`). Drop `np.inf` bars before finite Wasserstein/bottleneck comparisons or use `persim` matching semantics deliberately.
- `from ripser import Rips` provides a scikit-learn-style transformer (`Rips().fit_transform(X)`; `.plot(dgms)`).
- `persim` also exports `bottleneck`, `wasserstein`, `sliced_wasserstein`, `heat`, `PersistenceImager`, `PersLandscapeExact`, `PersLandscapeApprox`, `plot_diagrams`, `bottleneck_matching`, `wasserstein_matching` (checked in `persim/__init__.py`).

### 3.2 Verified GUDHI API for lower-star, simplex trees and cubical complexes

GUDHI 3.13 docs (`https://gudhi.inria.fr/python/latest/simplex_tree_ref.html`, `.../cubical_complex_ref.html`) and the SimplexTree method list verify:

- v3.13 SimplexTree methods include `insert`, `insert_batch`, `insert_edges_from_coo_matrix`, `assign_filtration`, `get_filtration`, `make_filtration_non_decreasing`, `compute_persistence`, `persistence`, `persistence_pairs`, `persistence_intervals_in_dimension`, `lower_star_persistence_generators`, `extend_filtration`, `extended_persistence`, `collapse_edges`, `expansion`, `prune_above_filtration`, `num_simplices`, `dimension`.
- `insert(simplex, filtration=0.0)` inserts the N-simplex **and its subfaces**; if an existing simplex has higher filtration it is lowered. (Older GUDHI examples often say `insert_simplex`; in 3.13 the reference lists `insert`, not `insert_simplex`.)
- `lower_star_persistence_generators()`: "Assuming this is a lower-star filtration, this function returns the persistence pairs, where each simplex is replaced with the vertex that gave it its filtration value" — returns regular pairs grouped by dimension and essential features. **Requires `persistence()` to have been called first.**
- `extend_filtration()` uses only the 0-dimensional simplex filtration values and computes the extended persistence diagram induced by the lower-star filtration (docs note it modifies filtration values; `extended_persistence()` retrieves original values).
- `make_filtration_non_decreasing()` fixes filtration monotonicity if callers assign values manually; call it before persistence.
- `collapse_edges(nb_iterations=1)` is specifically for graph complexes (interprets the 1-skeleton as a flag complex, replaces with a smaller graph preserving persistent homology); `expansion()` expands back.
- `gudhi.CubicalComplex(top_dimensional_cells=array)` builds a cubical complex; docs note `CubicalPersistence` may be significantly faster than `CubicalComplex` in some cases.

Minimal lower-star pattern (schematic, verified method names):

```python
import gudhi
st = gudhi.SimplexTree()
# vertices have scalar values f(v); sublevel-set lower-star filtration:
for v, fv in enumerate(vertex_values):
    st.insert([v], filtration=float(fv))
for u, v in edges:                       # or st.insert_edges_from_coo_matrix(edges)
    st.insert([u, v], filtration=float(max(vertex_values[u], vertex_values[v])))
st.make_filtration_non_decreasing()
st.compute_persistence(homology_coeff_field=2, min_persistence=0.0)
pairs = st.persistence()                 # list of (dim, (birth, death))
ls = st.lower_star_persistence_generators()  # call only after persistence()
```

Cubical grid pattern (verified docs):

```python
import numpy as np, gudhi
cc = gudhi.CubicalComplex(top_dimensional_cells=np.array([[1., 8., 7.], [4., 20., 6.], [6., 4., 5.]]))
cc.compute_persistence()
cc.persistence()
```

**Morse / discrete-Morse note.** The GUDHI Python docs we fetched expose persistence, persistence pairs, edge collapses and lower-star generators, but **no dedicated discrete-Morse API**. The practical route is lower-star filtration + persistence pairs (birth/death simplices), optionally `collapse_edges`/`expand` for graph reduction. Do not promise a "Morse module" in the app unless you implement the discrete gradient yourself or vendor a verified third-party package. (The 3.13 docs advertise a TensorFlow layer for lower-star persistence on simplex trees, but it is not a general Morse package either.)

**TDA design recommendation.** For board-state / homomorphism point clouds use `ripser(maxdim=1)` on the distance matrix; for a scalar-valued vertex function (e.g., a learned energy or probe score over a graph of states) use GUDHI lower-star. For a 2-D grid of cells (e.g., a board or a 2-D latent map) use `CubicalComplex(top_dimensional_cells=...)`. Only add GUDHI if those two use cases are implemented; otherwise `ripser` + `persim` keeps wheels portable and the dependency set small.

---

## 4. Synthetic worlds, interpretability codebases and datasets

| Artifact | URL | License | What is actually there |
|---|---|---|---|
| **Othello-GPT official code** (`likenneth/othello_world`) | `https://github.com/likenneth/othello_world` | MIT (LICENSE verified) | Training/probing/intervention code for "Emergent World Representations" (arXiv 2210.13382), minGPT-based. Default branch is **`master`** (README 404 on `main`). Board logic in `data/othello.py`; saved sequences `mechanistic_interpretability/board_seqs_int_small.npy`, `board_seqs_string_small.npy`; `tl_probing_v1.py`, `tl_initial_exploration.py`, `mech_interp_othello_utils.py`; notebooks for probing/interventions. README links Neel Nanda's TL notebook. |
| **Othello-GPT HF models** | `https://huggingface.co/Baidicoot/Othello-GPT-Transformer-Lens` (MIT, config.json + final.pth ~101.4 MB); `https://huggingface.co/NeelNanda/Othello-GPT-Transformer-Lens` (no license; `championship_model.pth`, `synthetic_model.pth` ~101.25 MB each) | MIT for Baidicoot; none for NeelNanda repo | Baidicoot repo has a TL-style config (`n_layers=8, d_model=512, d_mlp=2048, d_head=64, n_heads=8, n_ctx=59, d_vocab=61, act_fn=gelu, architecture=mingpt`). TL 4 loads this as a legacy TL-format checkpoint (`boot_tl_legacy` or `boot_transformers` alias `othello-gpt`), not as a native HF `AutoModel`. |
| **Neel Nanda Othello demo** | `https://github.com/TransformerLensOrg/TransformerLens/blob/main/demos/Othello_GPT.ipynb` (old `neelnanda-io/TransformerLens` URL redirects) | MIT (repo) | TL demo notebook; TL 4 repo still contains it (verified 20,353 bytes). |
| **Chess world-model probes** (`adamkarvonen/chess_llm_interpretability`) | `https://github.com/adamkarvonen/chess_llm_interpretability` | MIT (LICENSE verified) | Linear probes on LLMs trained on PGN chess games; visualize/check board state; delete pieces from internal world model; `train_test_chess.py`, notebooks, requirements. Related paper/repo links are in README (blog 2024-01-03). |
| **arXiv 2508.19851** (user-mentioned ID) | `https://arxiv.org/abs/2508.19851` | paper | **Correction:** this is *"Tracking World States with Language Models: State-Based Evaluation Using Chess"* by Romain Harang, Jason Naradowsky, Yaswitha Gujju, Yusuke Miyao — **not** Karvonen's repo. No code link was found on the abstract page. |
| **SAEBench** | `https://github.com/adamkarvonen/SAEBench` | **no LICENSE file found** (pyproject version 0.7.0) | SAE benchmark suite; README lists Feature Absorption, AutoInterp, RAVEL, Spurious Correlation Removal, TPP, Sparse Probing, Unlearning; works with SAELens. |
| **Nanda Grokking dump** | `https://github.com/neelnanda-io/Grokking` | **no LICENSE file found** | Saved weights/loss curves for "A Mechanistic Interpretability Analysis of Grokking"; README links a Colab notebook. Also HF repos `smithjessk/grokking-saved-runs`, `LawrenceChan/more-grokking-runs`, `callummcdougall/grokking_full_run_data`. |
| **modular addition / grokking exercises** | `https://github.com/callummcdougall/ARENA_3.0/tree/main/chapter1_transformer_interp/exercises/part52_grokking_and_modular_arithmetic` | repo has no top-level LICENSE (404); `pyproject` requires Python >=3.12 | Notebooks + solutions for grokking & modular arithmetic. |
| **Tracr** | `https://github.com/google-deepmind/tracr` | Apache-2.0 (LICENSE verified) | Compiler from RASP programs to transformer weights (Weiss et al.); CPU-friendly ground-truth tiny transformers; TL has a `Tracr_to_Transformer_Lens_Demo.ipynb`. |
| **nanoGPT** | `https://github.com/karpathy/nanoGPT` | MIT (LICENSE verified) | Minimal GPT trainer (`model.py`; details in §6.4); good for train-from-scratch toy models on CPU. |
| **Toy Models of Superposition** | `https://github.com/anthropics/toy-models-of-superposition` | MIT (LICENSE verified) | Notebooks accompanying Anthropic's "Toy Models of Superposition". |
| **ARENA 3.0 Othello exercise** | `https://github.com/callummcdougall/ARENA_3.0/tree/main/chapter1_transformer_interp/exercises/part53_othellogpt` | repo license not verified | `1.5.3_OthelloGPT_exercises.ipynb`, solutions, tests, utils; direct world-model exercise. |
| **ARENA 3.0 Toy Models/SAEs exercise** | `https://github.com/callummcdougall/ARENA_3.0/tree/main/chapter1_transformer_interp/exercises/part54_toy_models_of_superposition_and_saes` | repo license not verified | `1.5.4_Toy_Models_of_Superposition_&_SAEs_*.ipynb` + solutions. |
| **Gurnee & Tegmark "Language Models Represent Space and Time" code/data** | `https://github.com/wesg52/world-models` | MIT (GitHub API) | Official repo (verified README). Cleaned entity CSVs in `data/entity_datasets/`; tokenized prompt datasets for Llama and Pythia in `data/prompt_datasets/`; experimental infrastructure. |
| **Physics of Language Models** | `https://github.com/facebookresearch/PhysicsLM4` (Apache-2.0); synthetic math datasets `https://github.com/facebookresearch/iGSM` (MIT) | Apache-2.0 / MIT | `PhysicsLM4` contains synthetic pretraining data (Depo/Brevo/Capo/Mano/Lano), training recipes, HF model collection; `iGSM` creates grade-school-math datasets. Other "PhysicsLM" repos are not under that exact name (search found only PhysicsLM4 + iGSM + TRAPS). |
| **MIB** | `https://github.com/aaronmueller/MIB`; paper `https://arxiv.org/abs/2504.13151`; HF collection `https://huggingface.co/collections/mib-bench/mib-datasets-67f55273612ec3067a42a56b` | repo Apache-2.0 (LICENSE verified) | Two tracks (circuit localization; causal variable localization) over IOI, MCQA, Arithmetic, ARC, RAVEL; models GPT-2 Small, Qwen2.5-0.5B, Gemma-2-2B, Llama-3.1-8B, InterpBench. Circuit-track repo `hannamw/MIB-circuit-track`, causal-variable repo `atticusg/CausalAbstraction`, leaderboard HF Space `mib-bench/leaderboard`. |
| **MIB HF datasets** | `mib-bench/ioi` (MIT, ~49 MB, JSON), `mib-bench/ravel` (~12.5 MB parquet, no license metadata), `mib-bench/arc_easy` (Apache-2.0, ~12.3 MB), `mib-bench/arithmetic_addition` (~38.2 MB, no license metadata), `mib-bench/arithmetic_subtraction`, `mib-bench/copycolors_mcqa` | mixed | Small enough for CPU/local; good GUI dataset menu. |
| **InterpBench** | repo `https://github.com/FlyingPumba/InterpBench`; paper `https://arxiv.org/abs/2407.14494`; HF models `https://huggingface.co/cybershiptrooper/InterpBench` | repo MIT (LICENSE verified); HF model card `cc-by-4.0`; model repo ~99.9 MB, 350 files | Semi-synthetic transformers with known circuits (IIT / SIIT / IOI); HF repo has pretrained checkpoints; training/eval code uses Poetry/Docker. |
| **RAVEL** | repo `https://github.com/explanare/ravel`; paper `https://arxiv.org/abs/2402.17700`; HF dataset `https://huggingface.co/datasets/hij/ravel` | repo MIT (LICENSE verified); HF dataset MIT; ~0.3 MB | Contrastive attribute/value pairs over cities/entities; `hij/ravel` has `city_entity` and `city_prompt` splits; `adamkarvonen/ravel_prompts` (MIT, ~2.2 MB) has prompt mappings. Integrated into MIB and SAEBench. |
| **Geometry of Truth** | repo `https://github.com/saprmarks/geometry-of-truth`; paper `https://arxiv.org/abs/2310.06824`; HF dataset `https://huggingface.co/datasets/arena-education/geometry-of-truth` | repo **no LICENSE file**; HF dataset license field `other`; ~2.2 MB | CSVs (`cities.csv`, `neg_cities.csv`, `larger_than.csv`, `likely.csv`, `sp_en_trans.csv`, ...); repo scripts for LLaMA activation generation, probes, interventions. Small and CPU-friendly once activations are generated from a small model (labels transfer conceptually). |
| **Othello HF datasets** | `taufeeque/othellogpt` (MIT, ~1.07 GB, 20 train parquet shards + test); `adamkarvonen/othello_45MB_games` (no license metadata, ~91 MB); `taufeeque/othellogpt_old` | mixed | Game sequences; `adamkarvonen` one is much smaller and better for a local demo; still check license before redistribution. |
| **Chess HF datasets** | `austindavis/chess-gpt2-hiddenstates-512` (~?); `austindavis/chess-gpt2-hiddenstates-768` (~48.6 GB, 145 files); `Isamu136/chess-gpt-data` (Apache-2.0, ~245 GB) | mixed | **Not CPU/local GUI friendly** due to size; use only with download-on-demand and caching, or generate a small sample. |
| **BoardGameModels** | no GitHub repo found by search (`total_count: 0`) | — | Not verified as a public artifact; do not cite a URL. |
| **"LatentPrion"** | no GitHub/HF-papers/HF-model result at lookup | — | Could not verify; likely a misspelling or non-public artifact. Do not rely on it. |

**Dataset recommendation for a small CPU GUI.** Ship loaders (or download buttons) for:
1. a locally generated modular-addition dataset (no external artifact, fully deterministic);
2. Othello sequences from `likenneth/othello_world` `.npy` files (MIT) or the 91 MB `adamkarvonen/othello_45MB_games` dataset (check license);
3. RAVEL `hij/ravel` (MIT, 0.3 MB) and/or `mib-bench/ioi` (MIT, 49 MB);
4. Geometry of Truth CSVs (small, license "other" — for research use, not redistribution);
5. optionally MIB `mib-bench/ravel`/`mib-bench/arc_easy` and a handful of InterpBench checkpoints (99.9 MB model repo).
Avoid the 48–245 GB chess hidden-state datasets in the default install.

---

## 5. Small Hugging Face models verified for CPU

All model IDs below were verified via the HF API (`?blobs=true`), raw `config.json`, and raw `tokenizer_config.json`/`tokenizer.json`. None are gated. Sizes are the actual `model.safetensors` file (the repo may also contain a duplicate `.bin` and other formats, which the "total siblings" API number counts; ignore that larger figure).

| Model ID | Params (weights only) | `model.safetensors` | Repo dtype | License | Layers / width / heads (KV heads) | Vocab / context | CPU notes |
|---|---|---|---|---|---|---|---|
| `openai-community/gpt2` | 124.4 M | 548.11 MB | F32 | MIT | 12 / 768 / 12 (12) | 50,257 / 1,024 | Easiest baseline; already fp32; no pad token; `gelu_new`, LayerNorm eps 1e-5 |
| `distilbert/distilgpt2` | 81.9 M | 352.82 MB | F32 | Apache-2.0 | 6 / 768 / 12 (12) | 50,257 / 1,024 | Same tokenizer as GPT-2; faster experiments |
| `EleutherAI/pythia-70m-deduped` | 70.4 M (+ 2048² attention bias buffers per layer in checkpoint) | 166.03 MB | F16 | Apache-2.0 | 6 / 512 / 8 (8) | 50,304 / 2,048 | Tiny; parallel residual; rotary_pct 0.25; cast to fp32 on CPU; vocab padding |
| `EleutherAI/pythia-160m-deduped` | 162.3 M | 375.0 MB | F16 | Apache-2.0 | 12 / 768 / 12 (12) | 50,304 / 2,048 | Good GPT-2-comparable Pythia; parallel residual |
| `HuggingFaceTB/SmolLM2-135M` | 134.5 M | 269.06 MB | BF16 | Apache-2.0 | 30 / 576 / 9 (3) | 49,152 / 8,192 | Llama architecture; tied embeddings; RMSNorm eps 1e-5; silu; GQA 3 KV heads |
| `HuggingFaceTB/SmolLM2-360M` | 361.8 M | 723.67 MB | BF16 | Apache-2.0 | 32 / 960 / 15 (5) | 49,152 / 8,192 | Same architecture; heavier but still CPU-feasible for short sequences |
| `Qwen/Qwen2.5-0.5B` | 494.0 M | 988.1 MB | BF16 | Apache-2.0 | 24 / 896 / 14 (2) | 151,936 / 32,768 | GQA with only 2 KV heads; tied; RMSNorm eps 1e-6; rope theta 1e6; sliding window disabled; large vocab makes logits heavy |
| `Qwen/Qwen2.5-0.5B-Instruct` | 494.0 M | 988.1 MB | BF16 | Apache-2.0 | 24 / 896 / 14 (2) | 151,936 / 32,768 | Same architecture; chat prompt profile; contains chat template |
| `TinyLlama/TinyLlama-1.1B-Chat-v1.0` | 1,100.0 M | 2,200.12 MB | BF16 | Apache-2.0 | 22 / 2,048 / 32 (4) | 32,000 / 2,048 | Llama architecture; untied lm_head; fp32 load roughly doubles memory; heavier on CPU |
| `sshleifer/tiny-gpt2` | ~0.1 M | `pytorch_model.bin` 2.51 MB (no safetensors) | — | **no license metadata** | 2 / 2 / 2 (2) | 50,257 / 1,024 | Smoke/UI test only; TL registry marks it below threshold (logits equivalence failed) |

Config facts worth preserving in code:
- GPT-2: `model_type=gpt2`, `activation_function=gelu_new`, `n_positions=1024`, `layer_norm_epsilon=1e-5`, LM head tied to `wte` in the standard checkpoint (`lm_head.weight` is not stored separately in `model.safetensors`).
- Pythia: `model_type=gpt_neox`, `use_parallel_residual=True`, `rotary_pct=0.25`, `rotary_emb_base=10000`, `tie_word_embeddings=False`, `hidden_act=gelu`, `max_position_embeddings=2048`, `torch_dtype=float16` in config (repo safetensors F16).
- SmolLM2: `model_type=llama` (`LlamaForCausalLM`), 30/32 layers, `tie_word_embeddings=True`, `rms_norm_eps=1e-5`, `hidden_act=silu`, `rope_theta=100000`, `num_key_value_heads` 3/5.
- Qwen2.5-0.5B: `model_type=qwen2`, `tie_word_embeddings=True`, `rms_norm_eps=1e-6`, `rope_theta=1e6`, `sliding_window=32768` but `use_sliding_window=False`, `max_position_embeddings=32768` (tokenizer `model_max_length=131072`), `pad_token_id` omitted in config (tokenizer sets pad=eos).
- TinyLlama: `model_type=llama`, `bos_token_id=1`, `eos_token_id=2`, `pad_token_id` omitted (tokenizer sets pad=eos), `tie_word_embeddings=False`, `rms_norm_eps=1e-5`.

### 5.1 Tokenizer quirks (verified from raw tokenizer files)

| Model | Tokenizer classes / post-processing | BOS/PAD/EOS behavior | Special pitfalls |
|---|---|---|---|
| GPT-2 | ByteLevel BPE; `tokenizer.json` post_processor `ByteLevel(add_prefix_space=True)` | Config `bos_token_id=eos_token_id=50256`; added `<|endoftext|>` id 50256; **no pad token**; no automatic BOS token in the post-processor | Leading-space BPE: `" Paris"` vs `"Paris"` differ. Set `pad_token = eos_token` for batches, and use attention masks. `tokenizer.model_max_length=1024` |
| Pythia | `GPTNeoXTokenizer`; ByteLevel post_processor with no special-token template; `add_prefix_space=False` | `bos_token=eos_token=unk_token="<|endoftext|>"` (id 0); **no pad token**; config bos id 0 but tokenizer does **not** prepend BOS automatically | Tokenizer usable length 50,277 (50,254 base + 25 added, max id 50,276), while model `vocab_size=50,304`; 27 padded/unused logit rows |
| SmolLM2 | `GPT2Tokenizer` class (per `tokenizer_config.json`); pre-tokenizer `Sequence([Digits(individual_digits=True), ByteLevel(add_prefix_space=False)])`; post_processor `None` | `bos=eos="<|endoftext|>"` (id 0); **no pad token**; no automatic BOS/EOS | Digit splitting differs from GPT-2 (`123` → individual digits); decoder ByteLevel `add_prefix_space=True`; vocab 49,152 matches model |
| Qwen2.5 (base) | `Qwen2Tokenizer`; ByteLevel post_processor, NFC normalizer, regex split; `add_prefix_space=False` | `bos_token=None`, `add_bos_token=False`; `eos_token=pad_token="<|endoftext|>"` (id 151,643); chat template present | Model `vocab_size=151,936` vs tokenizer usable length 151,665 (151,643 base + 22 added, max id 151,664); GQA; config max_position 32,768 vs tokenizer max 131,072 |
| Qwen2.5-Instruct | same tokenizer family | `bos_token=None`, `add_bos_token=False`; `eos_token="<|im_end|>"` (config `eos_token_id=151,645`), `pad_token="<|endoftext|>"`; `bos_token_id=151,643` | Same padded vocab as base; use instruct EOS id (151,645) for stop tokens, not base EOS 151,643 |
| TinyLlama | `LlamaTokenizer` (SentencePiece); `TemplateProcessing` prepends `<s>`; decoder ByteFallback | `bos="<s>"`, `eos="</s>"`, `pad="</s>"`, `unk="<unk>"`; **adds BOS automatically** | Padding with eos is okay for HF but mask pad labels; leading-space behavior differs from GPT-2 |

**Rule:** always set/record `pad_token_id`, `padding_side`, and whether BOS is added; use the model's own tokenizer for every model; never share token indices across GPT-2/Pythia/Qwen. When decoding top-k logits, mask IDs `>= len(tokenizer)` or use `tokenizer.convert_ids_to_tokens` with bounds checks (especially Pythia and Qwen).

### 5.2 `output_hidden_states` semantics — verified in source, not just docs

**Conclusion for all four architectures (GPT-2, Pythia/GPTNeoX, Qwen2, Llama/SmolLM2):**
- With `output_hidden_states=True`, the returned tuple has length `n_layers + 1`.
- Index `0` is the input to block 0 (embeddings, after embedding dropout for GPT-2/Pythia; no final norm).
- Index `k` (`1 ≤ k ≤ n_layers-1`) is the **input to block k**, i.e. the output of block `k-1` (pre-final-norm).
- Index `n_layers` (`hidden_states[-1]`) is the **post-final-norm** tensor and equals `last_hidden_state` for these models.
- In transformers 4.x, the raw output of the **last** block (pre-final-norm) is **not** in `hidden_states` at all. `hidden_states[-2]` is the input to the last block (output of block L-2), not the last block output.
- In transformers 5.x, `tie_last_hidden_states=True` is the default and overwrites `hidden_states[-1]` with `outputs.last_hidden_state` (post-final-norm). You can pass `tie_last_hidden_states=False` (forward kwarg or config) to keep the raw last block output at `hidden_states[-1]`. Do not depend on this flag if you also support 4.x; use hooks.

Source evidence (raw files fetched from GitHub tags; source-inspected, not executed in this Alpine/no-torch environment):

| Version / model | Evidence |
|---|---|
| `v4.44.0` `modeling_gpt2.py` | `all_hidden_states = all_hidden_states + (hidden_states,)` before each block (line ~1114); `hidden_states = self.ln_f(hidden_states)` (line ~1155); then append post-`ln_f` hidden state (line ~1160) |
| `v4.44.0` `modeling_gpt_neox.py` | append before each layer (~866); `hidden_states = self.final_layer_norm(hidden_states)` (~895); append (~898) |
| `v4.44.0` `modeling_qwen2.py` | append before each decoder layer (~901); `hidden_states = self.norm(hidden_states)` (~933); append (~937) |
| `v4.44.0` `modeling_llama.py` | append before each decoder layer (~986); `hidden_states = self.norm(hidden_states)` (~1020); append (~1024) |
| `v4.57.0` GPT-2 / GPTNeoX | same explicit pattern: GPT-2 append (~923), `ln_f` (~951), append (~956); NeoX append (~473), `final_layer_norm` (~492), append (~495) |
| `v4.57.0` Qwen2 / Llama | moved to `_can_record_outputs` + `@check_model_inputs`; `src/transformers/utils/generic.py` lines ~1089–1091 do `collected_outputs[key] = collected_outputs[key][:-1]` then `+= (outputs.last_hidden_state,)` — i.e., last item overwritten with post-norm `last_hidden_state` |
| `v5.27.1` all four | `_can_record_outputs` captures block outputs via output-capturing hooks (`src/transformers/utils/output_capturing.py`); decorator docstring: `tie_last_hidden_states` "Whether to overwrite `out.hidden_states[-1]` with `out.last_hidden_state`. This can be disabled when the hidden state before the final normalization ... is needed" (default True) |

**Why this matters for logit lens:** `hidden_states[k]` for intermediate `k` is pre-final-norm, while `hidden_states[-1]` is post-final-norm. Applying the final norm to every layer is required for a consistent lens; applying it twice to `hidden_states[-1]` (or assuming `hidden_states[-2]` is the last block output) produces silent errors. Also, in transformers 5.x, `torch_dtype=` is deprecated in favor of `dtype=` (`modeling_utils.py`: "`torch_dtype` is deprecated! Use `dtype` instead!"). Use `dtype=torch.float32` on v5; for v4.57 use `torch_dtype=torch.float32`.

### 5.3 Exact submodule paths for hooks and final norms

| Architecture (`config.model_type`) | Blocks | Final norm | Embeddings | Output head | Notes |
|---|---|---|---|---|---|
| GPT-2 (`gpt2`) | `model.transformer.h[i]` | `model.transformer.ln_f` (`nn.LayerNorm`) | `model.transformer.wte`, `model.transformer.wpe` | `model.lm_head` (tied to `wte` in standard checkpoint) | `model.transformer` is `GPT2Model`; `lm_head` bias=False |
| Pythia (`gpt_neox`) | `model.gpt_neox.layers[i]` | `model.gpt_neox.final_layer_norm` (`nn.LayerNorm`) | `model.gpt_neox.embed_in` | **v4:** `model.embed_out`; **v5.27.1:** `model.lm_head` | Use `model.get_output_embeddings()` to be version-safe; parallel residual; `embed_out` was renamed in v5 |
| Qwen2.5 (`qwen2`) | `model.model.layers[i]` | `model.model.norm` (`Qwen2RMSNorm`, weight only) | `model.model.embed_tokens` | `model.lm_head` (tied; `tie_word_embeddings=True`) | GQA; RMSNorm; q/k/v projections have bias, o_proj does not (verified in HF Qwen2 source) |
| SmolLM2 (`llama`) | `model.model.layers[i]` | `model.model.norm` (`LlamaRMSNorm`, weight only) | `model.model.embed_tokens` | `model.lm_head` (tied) | Llama decoder; GQA; rope theta 100000; `torch_dtype`/`dtype` bf16 in repo |
| TinyLlama (`llama`) | `model.model.layers[i]` | `model.model.norm` (`LlamaRMSNorm`) | `model.model.embed_tokens` | `model.lm_head` (untied) | 32 Q heads / 4 KV heads; adds BOS in tokenizer |

For a `LlamaForCausalLM`/`Qwen2ForCausalLM`, `model.model` is the base transformer; for `GPTNeoXForCausalLM`, the base is `model.gpt_neox`; for `GPT2LMHeadModel`, the base is `model.transformer`. The final norm module is applied immediately before the output head in all four; for logit lens apply the actual norm module (not just RMS scaling or cached pre-gain `hook_normalized`).

### 5.4 Logit-lens capture without TransformerLens (recommended core)

Pseudocode (architecture map + hooks):

```python
import torch

def arch_parts(model):
    mt = model.config.model_type
    if mt == "gpt2":
        return (model.transformer.h, model.transformer.ln_f, model.get_output_embeddings())
    if mt == "gpt_neox":
        return (model.gpt_neox.layers, model.gpt_neox.final_layer_norm,
                model.get_output_embeddings())   # embed_out (v4) or lm_head (v5)
    if mt in ("llama", "qwen2"):
        return (model.model.layers, model.model.norm, model.get_output_embeddings())
    raise ValueError(mt)

def capture_blocks(model, batch):
    blocks, norm, head = arch_parts(model)
    captured, handles = {}, []
    def make_hook(i):
        def hook(mod, inp, out):
            h = out[0] if isinstance(out, tuple) else out
            captured[i] = h.detach()
        return hook
    for i, b in enumerate(blocks):
        handles.append(b.register_forward_hook(make_hook(i)))
    try:
        with torch.no_grad():
            outputs = model(**batch)
    finally:
        for h in handles:
            h.remove()
    return outputs.logits, captured, norm, head

def lens_logits(h, norm, head):
    # h: [batch, pos, d_model] residual after block i, before final norm
    return head(norm(h.to(torch.float32)))  # restrict/softmax over valid vocab range
```

- For the final layer, compare `head(norm(captured[L-1]))` with `outputs.logits` (should match within float tolerance in fp32; in bf16 conversion/accumulation causes small differences).
- For `hidden_states`-based checks: `model(..., output_hidden_states=True).hidden_states[-1]` equals `norm(captured[L-1])` on 4.x/5.x default; `hidden_states[k]` for `k=1..L-1` equals `captured[k-1]` (up to version capture details). This is a good automated parity test.
- For TL users, `transformer_lens.tools.analysis.logit_lens` already handles final norm, unembedding, tied weights, and output transforms; see §1.1.

---

## 6. Training, LoRA fine-tuning, nanoGPT, Gradio/Plotly

### 6.1 PEFT LoRA (verified current API)

`peft 0.22.0` (PyPI): Apache-2.0, Python `>=3.11`, deps include `torch>=1.13`, `transformers` (unpinned), `accelerate>=0.21`, `safetensors`, `huggingface_hub>=0.25`, `numpy`, `packaging`, `psutil`, `pyyaml`, `tqdm`. Current release supports Python 3.11–3.14.

Verified README pattern (`https://github.com/huggingface/peft`):

```python
from peft import LoraConfig, TaskType, get_peft_model, PeftModel
config = LoraConfig(
    r=16, lora_alpha=32, lora_dropout=0.05,
    task_type=TaskType.CAUSAL_LM,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                    "gate_proj", "up_proj", "down_proj"],
    # fan_in_fan_out=True,  # needed for GPT-2 Conv1D targets
)
model = get_peft_model(model, config)     # model is the HF CausalLM
model.print_trainable_parameters()
model.save_pretrained("adapter-dir")     # saves adapter only

base = AutoModelForCausalLM.from_pretrained(model_id)   # fresh base
loaded = PeftModel.from_pretrained(base, "adapter-dir")
merged = loaded.merge_and_unload()       # BaseTuner.merge_and_unload (verified in tuners_utils.py)
```

**LoRA target-module conventions** (module names verified in HF model source and PEFT docs):

| Family | Attention linears | MLP linears | PEFT notes |
|---|---|---|---|
| GPT-2 (Conv1D) | `c_attn`, `c_proj` | `c_fc`, `c_proj` | PEFT docs: "gpt-2 uses `Conv1D` which stores weights like (fan_in, fan_out) and hence `fan_in_fan_out` should be `True`." `target_modules="all-linear"` includes both `nn.Linear` and `Conv1D` (excluding output embeddings for `PreTrainedModel`), but still set `fan_in_fan_out=True` for GPT-2 |
| Pythia / GPTNeoX | `query_key_value`, `dense` | `dense_h_to_4h`, `dense_4h_to_h` | Parallel residual; attention dense and MLP linears; `lm_head`/`embed_out` excluded by `all-linear` |
| Qwen2.5 | `q_proj`, `k_proj`, `v_proj`, `o_proj` | `gate_proj`, `up_proj`, `down_proj` | GQA; q/k/v have bias; `tie_word_embeddings=True` means `lm_head` tied to embeddings — do not LoRA the embeddings/head unless intentional |
| SmolLM2 / TinyLlama (Llama) | `q_proj`, `k_proj`, `v_proj`, `o_proj` | `gate_proj`, `up_proj`, `down_proj` | Same names; `all-linear` or explicit list |

`LoraConfig.target_modules` semantics verified in `peft/tuners/lora/config.py`: list entries are exact or suffix matches; a string is a regex; `"all-linear"` selects all linear/Conv1D modules (excluding output head for HF `PreTrainedModel`). `use_dora=True`, `use_rslora=True`, `init_lora_weights` variants exist but are not needed for a CPU demo; default LoRA at `r=8..32`, `lora_alpha=r` or `2r` is fine.

**PEFT + hooks/diffing gotchas.**
- `get_peft_model` replaces each targeted module with a PEFT wrapper (`lora.Linear`/`lora.Conv1D`) but **keeps the module path** (`model.transformer.h[0].attn.c_attn`). Hooks on parent blocks still fire; hooks on the targeted module fire on the wrapper (its output includes the LoRA delta). For clean base-only activations, load/use the base model separately; for tuned activations, keep the adapter active but be aware the wrapper is the module.
- `PeftModel` nests the base under `peft_model.base_model.model`; use `model.get_base_model()` (verified method in `peft_model.py`) to reach the unwrapped HF model for architecture mapping.
- For model diffing: compare `base.state_dict()` vs `merged.state_dict()` (after `merge_and_unload`) per module, or inspect adapters via `get_peft_model_state_dict`; `merge_and_unload` is the clean way to obtain a single HF model for activation extraction and weight diffing.
- With tied embeddings (`Qwen2.5`, `SmolLM2`), PEFT can emit a warning when a tied layer is part of the adapter; avoid targeting embeddings/`lm_head` to keep merging simple.
- Do **not** use `bitsandbytes` 4-bit/8-bit as a CPU path: `bitsandbytes 0.51.0` exists for Python 3.11–3.14 and requires `torch>=2.6,<3`, but its quantization workflow is GPU-oriented. For CPU, plain fp32 or bf16 weights + LoRA are the reliable route.

**Trainer-free minimal loop (pseudocode):**

```python
torch.set_num_threads(min(8, os.cpu_count() or 1))  # set early; do not exceed physical cores
model.train(); model.config.use_cache = False      # required with gradient checkpointing
# model.gradient_checkpointing_enable()            # optional; slower, saves memory
opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=2e-4, weight_decay=0.0)
for step, batch in enumerate(loader):
    batch = {k: v.to("cpu") for k, v in batch.items()}
    labels = batch["input_ids"].clone()
    labels[batch["attention_mask"] == 0] = -100     # mask pad tokens
    loss = model(**batch, labels=labels).loss
    (loss / grad_accum).backward()
    if (step + 1) % grad_accum == 0:
        opt.step(); opt.zero_grad(set_to_none=True)
```

- Tokenization for LoRA: pad to batch max/block size with `tokenizer.pad_token` set (`eos_token` when absent); `truncation=True`, `max_length` <= model context; build labels from `input_ids` and mask pads; use `attention_mask`.
- CPU dtype: cast to `torch.float32` for reproducibility (`dtype=torch.float32` in transformers 5.x; `torch_dtype=` in 4.57). bf16 on CPU works on some AVX-512/ARM CPUs but is not universally faster and makes strict parity tests harder.
- `gradient_checkpointing_enable()` on HF models works on CPU but adds recomputation overhead; use only if memory-constrained. `use_cache=False` during training.
- `datasets` 5.2.0 (Apache-2.0, py>=3.10) is optional; for tiny demos, plain `numpy`/CSV/JSON/text + a `torch.utils.data.Dataset` avoids `pyarrow`/`pandas` bloat (though Gradio `Dataframe` often benefits from pandas anyway).
- Set `TOKENIZERS_PARALLELISM=false` and `OMP_NUM_THREADS`/`MKL_NUM_THREADS` before importing torch in containers to avoid oversubscription warnings and thread contention; Gradio request handlers run concurrently, so serialize heavy model calls (`queue(default_concurrency_limit=1)`) and keep a lock around model mutation/training.

### 6.2 Gradio 5 vs 6 and Plotly compatibility

Current versions at lookup: `gradio 6.34.0` (Python >=3.10; classifiers 3.10–3.13), `plotly 7.2.0` (Python >=3.10). Gradio 5.49.1 is the last 5.x docs selector; Gradio 6 migration guide: `https://www.gradio.app/guides/gradio-6-migration-guide`.

Verified Gradio 6.34 component/launch facts (docs pages `.../docs/gradio/blocks`, `/plot`, `/dataframe`, `/file`, `/queue`; migration guide; CHANGELOG):

- **App-level params moved.** In Gradio 6, `theme`, `css`, `css_paths`, `js`, `head`, `head_paths` are passed to `demo.launch(...)`, not `gr.Blocks(...)`. Code that puts them on `Blocks` (the 5.x style) is not 6-compatible.
- **`show_api` → `footer_links`.** In `launch()`, `show_api` is replaced by `footer_links` (list containing `"api"`, `"gradio"`, `"settings"`). In event listeners, `show_api` and `api_name=False` are replaced by `api_visibility` (`"public"`, `"undocumented"`, `"private"`). Use `pip install gradio==5.50` to see deprecation warnings if you must support both.
- **`gr.Blocks` / `gr.Plot` / `gr.Dataframe` / `gr.File` all still exist in 6.34.**
  - `gr.Plot`: accepts matplotlib, bokeh, Plotly, or Altair figure objects; `format="webp"` controls matplotlib image format. Gradio changelog includes "Plotly 6.0 Fix: Install latest plotly js version" (PR #10515) and "Fix gr.Plot collapsing to zero height for autosize Plotly figures" (PR #13540). Plotly 6.0 is explicitly addressed; Plotly 7.2 is current on PyPI but not named in the Gradio 6.34 changelog — pin/test rather than assuming.
  - `gr.Dataframe`: `type` can be `"pandas"`, `"numpy"`, `"polars"`, `"array"`; value accepts pandas/numpy/polars/list/dict/str; `datatype` supports `"str"`, `"number"`, `"bool"`, `"date"`, `"markdown"`, `"html"`, `"image"`, `"auto"`.
  - `gr.File`: `file_count="single" | "multiple" | "directory"`; `type="filepath"` (default) or `"binary"`; `file_types` restricts extensions; returns temporary-file path(s).
- **Generator streaming.** A Python function that `yield`s successive values passed to an event streams updates (verified guide `https://www.gradio.app/guides/streaming-outputs`). Use this for token-by-token generation, layer-by-layer activation extraction, or training-loss progress. Keep CPU work serialized with `demo.queue(default_concurrency_limit=1)` and event `concurrency_limit=1` where appropriate.
- **Headless/server launch.** `launch(prevent_thread_lock=True, server_name="0.0.0.0", server_port=7860, share=False, inbrowser=False)` is documented: `prevent_thread_lock=True` makes the server not block the main thread and terminate when the script ends (embedding in scripts/tests). Use `server_name="0.0.0.0"` for containers; `share=False`; `inbrowser=False` for headless.
- **Telemetry.** `analytics_enabled` is a `gr.Blocks` init parameter in the 6.34 docs: "If None, will use `GRADIO_ANALYTICS_ENABLED` environment variable or default to True." Set `GRADIO_ANALYTICS_ENABLED=False` in the environment and/or pass `analytics_enabled=False` to `Blocks`.
- **Gradio 6 `Plot` vs Plotly 7:** if you hit a Plotly serialization/frontend issue, the robust fallback is to render `fig.to_html(include_plotlyjs="cdn", full_html=False)` inside `gr.HTML`, or return a static matplotlib figure via `gr.Plot`; keep Plotly JSON small (decimate scatter points, avoid full-vocab tensors).

### 6.3 nanoGPT `model.py` architecture (verified)

From `https://github.com/karpathy/nanoGPT/blob/master/model.py`:

- `GPTConfig`: `block_size=1024`, `vocab_size=50304` ("GPT-2 vocab_size of 50257, padded up to nearest multiple of 64 for efficiency"), `n_layer=12`, `n_head=12`, `n_embd=768`, `dropout=0.0`, `bias=True`.
- `LayerNorm`: uses `F.layer_norm(..., 1e-5)` with optional bias (`bias=False` allowed, which PyTorch LayerNorm doesn't support directly).
- `CausalSelfAttention`: `c_attn = nn.Linear(n_embd, 3*n_embd, bias=config.bias)`, `c_proj = nn.Linear(n_embd, n_embd, bias=...)`; uses `torch.nn.functional.scaled_dot_product_attention(q,k,v, attn_mask=None, dropout_p=..., is_causal=True)` when available (`hasattr(torch.nn.functional, "scaled_dot_product_attention")`), otherwise materializes a lower-triangular mask.
- `MLP`: `c_fc` (`n_embd → 4*n_embd`), `GELU()`, `c_proj` (`4*n_embd → n_embd`), dropout.
- `Block`: pre-LN residual (`x = x + attn(ln_1(x))`; `x = x + mlp(ln_2(x))`).
- `GPT`: `wte`, `wpe`, `drop`, `h = ModuleList([Block ...])`, `ln_f`; `lm_head = nn.Linear(n_embd, vocab_size, bias=False)`; **weight tying** `self.transformer.wte.weight = self.lm_head.weight`; initialization normal std `0.02` (scaled by `1/sqrt(2*n_layer)` for residual projections), zeros for biases.
- SDPA with `is_causal=True` is available in torch >=2.0 (we use torch 2.6+ for TL/PEFT compatibility); on CPU it works, but for attention-pattern inspection use an eager path.

nanoGPT is a good reference for a "train tiny GPT from scratch" tab; for pretrained probes use HF models + hooks (nanoGPT has no HF tokenizer/model wrappers).

---

## 7. Packaging: PEP 723 + uv, CPU wheels, musl/glibc, minimal dependency set

### 7.1 PEP 723 inline metadata with uv — syntax verified locally

`uv` docs (`https://docs.astral.sh/uv/guides/scripts/`, `.../guides/integration/pytorch/`, `.../reference/settings/`) confirm:
- PEP 723 inline metadata blocks start with `# /// script` and end with `# ///`.
- `requires-python` is honored; uv will search for/download the requested Python if missing.
- `dependencies` **must be present even if empty**.
- Inline metadata ignores the surrounding project's dependencies; `--no-project` is not needed.
- Scripts can be locked with `uv lock --script example.py` (creates `example.py.lock`).
- Custom indexes can be declared inline with `[[tool.uv.index]]` (the docs show `uv add --index ... --script` emitting a commented `# [[tool.uv.index]]` block), and `[tool.uv.sources]` selects them. An index with `explicit = true` is used only by dependencies that select it via `tool.uv.sources`.

**Tested on this machine** with `uv 0.11.19 (x86_64-alpine-linux-musl)`: the following inline metadata resolved 11 packages with `uv lock --script`, and the lock file recorded `torch` from `https://download.pytorch.org/whl/cpu` (it resolved `torch 2.16.0` for the Linux environment and wrote `requirements = [{ name = "torch", specifier = ">=2.6", index = "https://download.pytorch.org/whl/cpu" }]`):

```python
# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "torch>=2.6",
# ]
#
# [[tool.uv.index]]
# name = "pytorch-cpu"
# url = "https://download.pytorch.org/whl/cpu"
# explicit = true
#
# [tool.uv.sources]
# torch = { index = "pytorch-cpu" }
# ///
```

**Caveat:** our local test ran `uv lock` (resolution only) on musl; it does not prove a musl install works. Wheel metadata (below) shows torch is glibc-only, so the actual app must run on glibc (use `python:3.12-slim`/Debian/Ubuntu, or a glibc-based devcontainer). The same inline structure works for a multi-dependency script; add `[[tool.uv.index]]`/`[tool.uv.sources]` only when you need the CPU index. If you later make the app a project (`pyproject.toml`), move the same tables to `[tool.uv]`/`[project]`.

### 7.2 Python/platform constraints (verified from PyPI wheel lists)

- **torch 2.16.0:** `requires_python >=3.11`; PyPI wheel `torch-2.16.0-cp312-cp312-manylinux_2_28_x86_64.whl` ~547.2 MB; **zero musllinux wheels, no sdist**. The CPU index has `torch-2.16.0+cpu-cp312-cp312-manylinux_2_28_x86_64.whl` (~223.0 MB, HEAD `content-length: 223049694`). On Linux, installing torch from default PyPI pulls CUDA/NVIDIA dependencies (PyPI metadata lists `cuda-toolkit`, `nvidia-cublas`, `nvidia-cudnn-cu13`, etc.); always select the CPU index.
- **transformers 5.27.1:** `requires_python >=3.11`; pure `py3-none-any` wheel. transformers 4.57.x supports Python 3.9+ (but our other deps push to 3.11+).
- **peft 0.22.0:** `>=3.11`; pure Python.
- **gradio 6.34.0:** `>=3.10`; classifiers list 3.10–3.13 (not 3.14 yet); pure Python.
- **numpy 2.5.5 / scipy 1.18.1:** musllinux wheels exist for cp312 x86_64/aarch64; **scikit-learn 1.10.0 has no musllinux wheels** (manylinux x86_64 yes; a source build on musl is fragile/needs a compiler and BLAS/OpenMP); **gudhi has no musllinux wheels and no Linux aarch64 wheels**; **ripser has both manylinux and musllinux cp312 wheels**; **dionysus requires glibc ≥2.39**; **giotto-tda like sklearn needs glibc**.
- **Python recommendation:** `requires-python = ">=3.12,<3.13"` (or `==3.12.*`) for the widest verified wheel set (torch CPU, scipy, sklearn, gudhi, gradio, ripser). Python 3.13 is mostly fine (torch/gudhi/ripser/scipy have cp313; gradio classifier includes 3.13), but Gradio 6.34 classifiers stop at 3.13 and some deps may lag. Python 3.14 works locally for uv but Gradio 6.34 does not list 3.14 in classifiers; avoid for the app.
- **Alpine/musl:** `uv` runs on musl, and numpy/scipy/ripser do have musl wheels, but **torch, scikit-learn and gudhi block an Alpine install**. `ripser` alone is not enough because the app needs torch to load/train models. Use a glibc image; if you must run on Alpine, precompute activations elsewhere and run only pure-NumPy CKA/RSA or ripser-based TDA, or install torch from an unofficial musl build at your own risk (not recommended/verified).

### 7.3 Verified minimal dependency set and install-size notes

**Core (raw HF backend; recommended):**

```text
torch>=2.6,<3                 # from https://download.pytorch.org/whl/cpu, explicit=true (223 MB wheel)
transformers>=5.19,<5.24      # window compatible with TransformerLens 4.5 if TL is added; pin exactly
peft>=0.22                    # pulls accelerate>=0.21, safetensors, huggingface-hub
numpy>=2
scipy>=1.11
scikit-learn>=1.4             # also needed by ripser and optional netrep
pandas>=2.0                   # for Gradio Dataframe and CSV datasets
ripser>=0.7.1                 # pulls persim, scipy, sklearn; ~0.8 MB glibc / ~1.9 MB musl wheel
persim>=0.4.3                 # explicit even though ripser depends on it
plotly>=6,<7                  # Gradio 6 explicitly supports Plotly 6 (changelog PR #10515); 7.2 unverified with Gradio
gradio>=6.34                  # Python >=3.10; pure Python but many transitive web deps
```

Why `transformers>=5.19,<5.24`? It is the overlap of TransformerLens 4.5 (`>=5.9,<5.24`) and nnterp 2.0 (`>=5.19`), so the optional interp adapters can coexist. If you do not use TL/nnterp, `transformers==4.57.6` is a well-understood older pin (use `torch_dtype=`, TL 3.2.0, SAELens 6.57.2 compatible; nnterp 2.0 not compatible). Whichever pin you pick, run the parity tests in §8.4.

**Optional extras:**

- `transformer-lens>=4.5,<4.6` — adds `accelerate`, `datasets`, `wandb`, `rich`, `jaxtyping`, `beartype`, `typeguard`, `fancy-einsum`, `sentencepiece`, etc.; use only if you want `logit_lens`/TL hooks; keep it optional/import-guarded.
- `nnsight>=0.8`, `nnterp>=2.0` — trace/edit API; nnterp needs transformers >=5.19.
- `sae-lens>=6.57` — pretrained SAE loading; brings transformer-lens + plotly + nltk + babe etc.
- `pyvene>=0.1.8` — intervention configs; brings datasets, plotnine, ipywidgets, matplotlib.
- `datasets>=5.2` — only if loading MIB/RAVEL HF datasets; brings pyarrow/pandas/dill/etc.; for local `.npy`/CSV Othello/GOT data, skip.
- `rsatoolbox>=1.0`, `gudhi>=3.13`, `kmapper>=2.1` — optional similarity/TDA/lower-star/Mapper.
- `netrep` — not on PyPI; install from GitHub (`pip install git+https://github.com/ahwillia/netrep`) or copy/implement the metric classes. Its MIT license permits reuse.
- **Do not add by default:** `giotto-tda` (AGPL + sklearn pin), `dionysus` (glibc 2.39), `torch_topological` (POT/giotto-ph/gudhi stack), `baukit` (no license), `repeng` (`numpy<2`), `bitsandbytes` (CPU), `vec2vec`/`mini-vec2vec` (no license, unrelated to layerwise CKA), `plotly==7.2` (test first), `circuitsvis` (Jupyter-only unless embedded).

**Install size drivers:** torch CPU wheel ~223 MB (installed larger), gradio's web stack, pandas/arrow, scipy/sklearn; ripser/persim/gudhi are small. Keeping `transformer-lens`, `datasets`, `sae-lens`, and `pyvene` optional avoids pulling six packages that each pull their own transitive stack.

### 7.4 If torch is unavailable (Alpine/offline/pure-Python fallback)

- **No torch = no HF model loading/training.** Do not pretend a NumPy-only path can train/load these models. Practical alternatives: (a) run on glibc; (b) precompute activations on another machine and load `.npy`/`.parquet` in the GUI; (c) remote execution (e.g., nnsight/NDIF) if network access is acceptable.
- **Worth implementing in pure NumPy/SciPy** so parts of the app still function on data files: CKA/RSA/Procrustes, row-permutation calibration, linear probes with scikit-learn, CSV/`.npy` loaders, `ripser` + `persim` TDA (ripser has musl wheels; sklearn still needed by ripser, so on musl you may need to avoid sklearn or wait for wheels), and Plotly figures.
- **Not worth reimplementing in NumPy:** persistent homology H1 (use ripser), transformer forward passes, tokenization/BPE.

---

## 8. Concrete recommendations for the tool

### 8.1 Suggested code structure

```text
app.py                       # PEP 723 entrypoint; Gradio Blocks; launch(theme=..., ...)
interp/
  __init__.py
  models.py                  # model registry, dtype, tokenizer pad/BOS, device, thread guards
  hooks.py                   # capture residuals, apply final norm, logit lens, activation patch
  probes.py                  # linear probes, CKA/RSA/netrep bridges, permutation null
  topology.py                # ripser/persim; optional gudhi lower-star/cubical
  lora.py                    # PEFT config/target discovery, train loop, merge, weight diff
  datasets.py                # modular addition, Othello npy, RAVEL/MIB/GOT CSV/JSON loaders
  viz.py                     # Plotly figures; decimated scatter/heatmaps
scripts/
  prefetch_models.py         # snapshot_download for chosen HF IDs (optional)
tests/
  test_hidden_states.py      # final-norm / off-by-one parity
  test_tokenizers.py         # pad/BOS/vocab padding
  test_patching.py           # clean vs corrupted identity checks
  test_lora_targets.py       # module discovery per architecture
  test_tda.py                # circle H1 sanity check
```

- Use a per-process model cache keyed by `(model_id, dtype, device, adapter_path)`; hold a `threading.Lock` around forward/backward; set `demo.queue(default_concurrency_limit=1)`; unload models on demand (`del` + `gc.collect()`) if RAM is tight.
- Set `torch.set_num_threads(...)` once at startup; expose a "CPU threads" setting but clamp to physical cores. Use `model.eval()` + `torch.no_grad()` for extraction; `model.train()` only for LoRA.
- Keep the model-selection menu to the verified set: GPT-2, distilgpt2, pythia-70m/160m-deduped, SmolLM2-135M/360M, Qwen2.5-0.5B(-Instruct), TinyLlama (warn on size). Use `sshleifer/tiny-gpt2` only for UI smoke tests.

### 8.2 Recommended verified dependency list (copy/paste rationale)

**Tier A — required for the core CPU GUI**

- `torch>=2.6,<3` from the explicit CPU index (`https://download.pytorch.org/whl/cpu`)
- `transformers>=5.19,<5.24` (with optional TL 4.5 + nnterp 2.0 coexistence) **or** `transformers==4.57.6` (if pinning the older ecosystem; then use TL 3.2.0 and do not install nnterp 2.0)
- `peft>=0.22`, `accelerate>=0.21` (transitive), `safetensors`, `tokenizers`, `huggingface-hub`
- `numpy`, `scipy`, `scikit-learn`, `pandas`
- `ripser>=0.7.1`, `persim>=0.4.3`
- `plotly>=6,<7`, `gradio>=6.34`
- Python `>=3.12,<3.13` (glibc Linux)

**Tier B — optional adapters, each import-guarded**

- `transformer-lens>=4.5,<4.6` (only with transformers 5.9–5.23; use `TransformerBridge`, not `HookedTransformer`)
- `nnsight>=0.8`, `nnterp>=2.0` (nnterp only with transformers >=5.19)
- `sae-lens>=6.57` (SAE loading/training; heavy)
- `pyvene>=0.1.8`
- `datasets>=5.2` (HF dataset loaders)
- `rsatoolbox>=1.0`
- `gudhi>=3.13` (lower-star/cubical/Morse-like experiments; glibc x86_64 only)
- `kmapper>=2.1` (Mapper)
- `netrep` from GitHub (or reimplement CKA/Procrustes)

**Tier C — avoid or isolate**

`giotto-tda`, `dionysus`, `torch_topological`, `baukit`, `repeng`, `vec2vec`/`mini-vec2vec`, `bitsandbytes` on CPU, `plotly` 7.x until tested with Gradio, and the 48–245 GB chess activation datasets.

### 8.3 API snippets / pseudocode

**(a) Residual-stream capture + final norm + logit lens** — see §5.4 for the full pattern. Keep these invariants as assertions:

```python
# captured[i] is the raw output of block i, shape [B, T, d_model]
# hidden_states[k] (output_hidden_states=True):
#   k == 0            -> embeddings (block 0 input)
#   1 <= k <= L-1     -> captured[k-1] (block k-1 output, pre-final-norm)
#   k == L ([-1])     -> norm(captured[L-1]) == last_hidden_state (v4.44–v5 default)
# There is NO captured[L-1] raw pre-norm entry in hidden_states in v4.
```

For TL 4.5 users, prefer `from transformer_lens.tools.analysis import logit_lens` (handles `ln_final`, `W_U`, `b_U`, output transforms); if reading a TL cache manually, use `ln_final.hook_out`/the real module, not `ln_final.hook_normalized` alone.

**(b) Activation patching (residual block output):**

```python
# 1) clean run: capture clean_resid[i] at blocks[i].hook_out / HF block output
# 2) corrupted run with a forward hook at the same block that replaces selected positions:
def make_patch_hook(clean_tensor, positions=None):
    def hook(module, inputs, output):
        is_tuple = isinstance(output, tuple)
        h = output[0] if is_tuple else output
        new = h.clone()
        if positions is None:
            new[...] = clean_tensor.to(h.dtype)[...]      # full-tensor patch (same shape)
        else:
            new[:, positions, :] = clean_tensor[:, positions, :].to(h.dtype)
        return (new,) + output[1:] if is_tuple else new
    return hook
# metric: logit_diff = logit(target, pos)[-1] - logit(corrupted_token, pos)[-1]
# or KL(clean || patched) over the last-position distribution; average over a dataset.
```

- Align clean and corrupted prompts token-by-token (same length/positions); for multi-token targets, score the first token of the target or sum log-probs of its token span.
- Test with identity patching: patching clean into clean must reproduce clean logits bit-for-bit (up to fp32 non-determinism); patching corrupted into corrupted must reproduce corrupted logits. This catches hook/position/off-by-one bugs.
- For per-component patching (attn/MLP), patch the component output (branch contribution) and remember Pythia's parallel residual adds both branches to the input separately; for residual-stream patching, patch block output, not `attn_out` alone.

**(c) LoRA target discovery:**

```python
import torch
from transformers.pytorch_utils import Conv1D

def lora_targets(model):
    mt = model.config.model_type
    if mt == "gpt2":
        return ["c_attn", "c_proj", "c_fc"], True       # fan_in_fan_out=True
    if mt == "gpt_neox":
        return ["query_key_value", "dense", "dense_h_to_4h", "dense_4h_to_h"], False
    if mt in ("llama", "qwen2"):
        return ["q_proj", "k_proj", "v_proj", "o_proj",
                "gate_proj", "up_proj", "down_proj"], False
    # fallback: discover modules, excluding output head
    head = model.get_output_embeddings()
    names = {n for n, m in model.named_modules()
             if isinstance(m, (torch.nn.Linear, Conv1D)) and m is not head}
    return sorted(names), False

targets, fifo = lora_targets(model)
cfg = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05,
                 target_modules=targets, fan_in_fan_out=fifo,
                 task_type="CAUSAL_LM")
```

- Alternatively `target_modules="all-linear"` is supported and excludes the output head for HF `PreTrainedModel`, but **still set `fan_in_fan_out=True` for GPT-2**; hardcoded lists are easier to test and explain in a GUI.
- Wrap only after capturing the base model reference; call `model.get_base_model()` when you need to map back to architecture paths for hooks.

**(d) Dataset loaders (pseudocode):**

```python
# modular addition (synthetic; no download)
# states = [(a, b, (a+b) % p) for ...]; tokenize with fixed-width digit format or train tiny model from scratch

# Othello (official repo, MIT): .npy sequence files
# seqs = np.load("othello_world/mechanistic_interpretability/board_seqs_int_small.npy")
# tokens are single-token moves; labels = next move; board states recoverable via data/othello.py

# RAVEL (MIT, 0.3 MB):
# ds = datasets.load_dataset("hij/ravel")                  # city_entity, city_prompt splits
# or use data/ files directly from https://huggingface.co/datasets/hij/ravel

# MIB IOI (MIT, 49 MB JSON):
# ds = datasets.load_dataset("mib-bench/ioi")              # train/dev/test json

# Geometry of Truth (small CSVs; HF license "other", repo no LICENSE):
# ds = datasets.load_dataset("arena-education/geometry-of-truth",
#                            data_files="datasets/cities.csv")   # check repo layout
# or read saprmarks/geometry-of-truth/datasets/*.csv with pandas

# InterpBench models (cc-by-4.0): from huggingface_hub import snapshot_download
# snapshot_download("cybershiptrooper/InterpBench")       # ~100 MB, 350 files
```

- For a GUI, put dataset provenance/license text next to each download button; avoid auto-downloading large datasets (`austindavis/chess-gpt2-hiddenstates-768` ~48.6 GB, `Isamu136/chess-gpt-data` ~245 GB).
- For Othello state probing, use the board logic in `likenneth/othello_world/data/othello.py` to generate ground-truth board labels aligned to tokens; this avoids reimplementing Othello rules.

### 8.4 Pitfalls checklist (turn each into a test)

1. **Final norm / off-by-one.** Assert `norm(captured[L-1]) == hidden_states[-1]` (v4.57/v5 default) and `captured[k-1] == hidden_states[k]` for `k=1..L-1`; assert `hidden_states[-1]` is not equal to `captured[L-1]` in fp32 (it should differ by the norm) and that applying the norm twice changes results. In transformers 5.x, test `tie_last_hidden_states=False` behavior explicitly if you use `hidden_states`.
2. **Model-family module map.** Test `arch_parts()` for GPT-2, Pythia, Qwen2.5, SmolLM2, TinyLlama; specifically check Pythia output head is `embed_out` on transformers 4.x and `lm_head` on 5.x (or use `get_output_embeddings()`). Test that `final_norm` is LayerNorm (GPT-2/Pythia) vs RMSNorm (Qwen2/Llama/SmolLM2/TinyLlama).
3. **TL alias vs canonical.** `cache["blocks.0.hook_resid_pre"]` and `cache["blocks.0.hook_in"]` must be the same tensor; `hook_resid_mid` is `ln2.hook_in` (residual sum), not `attn.hook_out`; `ln_final.hook_normalized` is pre-gain/bias, not final norm output. TL 4.5 compatibility mode changes numerics (folded/centered) — test with and without.
4. **Pythia parallel residual.** Block output = `x + attn + mlp`; hooking `mlp` gives only the MLP branch; patching block output patches both branches.
5. **Tokenization.** GPT-2 no pad, leading-space BPE; Pythia no automatic BOS and no pad; SmolLM2 digit splitting and no auto BOS; Qwen2.5 bos None/pad=eos; TinyLlama auto-BOS/pad=eos. Assert `len(tokenizer)` vs model `vocab_size`; mask/slice padded logits for Pythia (50,277 vs 50,304) and Qwen2.5 (151,665 vs 151,936).
6. **HF v5 API changes.** `torch_dtype=` deprecated → `dtype=`; Pythia `embed_out` → `lm_head`; verify `output_hidden_states` still returns post-norm last state; TL 4.5 cannot be installed with transformers 4.57; nnterp 2.0 cannot be installed with transformers 4.57.
7. **LoRA.** GPT-2 `fan_in_fan_out=True`; `all-linear` excludes `lm_head` for `PreTrainedModel`; adapter wrappers keep module paths but `PeftModel` nests base under `base_model.model`; merge before clean activation diffing; don't target tied embeddings/head on Qwen2.5/SmolLM2.
8. **Dtype/precision.** On CPU, load fp32 for parity tests; if using bf16 repo weights, cast and compare tolerances; compute CKA/persistence in float64 (or centered float32 with adequate n); H0 contains `inf` bars.
9. **Gradio 6.** Put `theme`/`css`/`js` on `launch()`, not `Blocks`; use `footer_links` and `api_visibility`; serialize CPU work with queue concurrency 1; set `GRADIO_ANALYTICS_ENABLED=False`; test `gr.Plot` with a small Plotly figure and a static matplotlib fallback; `gr.Plot` Plotly height bug was fixed in recent PRs, but pin known-good versions.
10. **TDA memory.** Rips H1 is O(n³) worst case; cap `n_points`/`thresh`; decimate or use landmarks; avoid `maxdim>=2` in a UI unless small; GUDHI lower-star requires monotone filtration (`make_filtration_non_decreasing`) and `lower_star_persistence_generators()` only after `persistence()`.
11. **Packaging.** On Alpine, `torch`/`scikit-learn`/`gudhi` have no wheels; the `uv lock` success on musl is not an install test. Use glibc Python 3.12; ensure the CPU index is `explicit=true` and selected via `[tool.uv.sources]`; do not let PyPI torch pull CUDA deps.
12. **Model/dataset licenses.** Check licenses before bundling or redistributing: Othello official MIT; Baidicoot Othello model MIT; NeelNanda Othello weights no license; SAEBench/Geometry of Truth repo/Grokking weights/`adamkarvonen/othello_45MB_games` lack clear licenses; `mib-bench/ravel` and `arithmetic_*` HF datasets have no license metadata; chess hidden-state datasets are huge.

### 8.5 Bottom line

The smallest robust design is: **Python 3.12 glibc + uv PEP 723 + CPU torch index + raw transformers hooks + PEFT LoRA + Gradio 6 + ripser/persim + Plotly 6**. Implement hooks yourself and test the final-norm/off-by-one and tokenizer/vocab-padding invariants; add TransformerLens 4.5, nnsight/nnterp, SAELens, pyvene, GUDHI, rsatoolbox and netrep behind optional imports only when their specific features are needed. This keeps the install fast enough for a CPU GUI while preserving a path to the richer interpretability ecosystem.

---

## Appendix A. Principal verified URLs (lookup log)

**Interp libraries / docs**
- https://github.com/TransformerLensOrg/TransformerLens — README, `pyproject.toml`, `docs/source/content/{getting_started,model_structure,migrating_to_v3,migrating_to_v4}.md`, `transformer_lens/tools/analysis/logit_lens.py`, `transformer_lens/tools/model_registry/data/supported_models.json`, `model_aliases.json`, `transformer_lens/model_bridge/**`, `demos/` tree.
- https://pypi.org/project/transformer-lens/ (4.5.0; also 3.2.0/3.9.0 metadata).
- https://github.com/ndif-team/nnsight — README (trace/save/edit/NDIF); https://pypi.org/project/nnsight/ (0.8.4).
- https://github.com/ndif-team/nnterp — README (unified names, project_on_vocab, transformers>=5.19); PyPI 2.0.0.
- https://github.com/decoderesearch/SAELens — README, `sae_lens/saes/sae.py`, `sae_lens/pretrained_saes.yaml`; PyPI `sae-lens` 6.57.2.
- https://github.com/stanfordnlp/pyvene — README, `pyvene/__init__.py`, `intervenable_modelcard.py`, `tutorials/basic_tutorials/Basic_Intervention.ipynb`, `qwen2/modelings_intervenable_qwen2.py`; PyPI 0.1.8; docs https://stanfordnlp.github.io/pyvene/.
- https://github.com/vgel/repeng — README/source; PyPI 0.4.0.
- https://github.com/TransformerLensOrg/CircuitsVis — README; PyPI `circuitsvis` 1.43.3 (wheel inspected `attention.py`, `tokens.py`, `__init__.py`).
- https://github.com/davidbau/baukit — README; GitHub API: no license, last push 2024-02-22; no PyPI.

**Representation similarity**
- https://github.com/ahwillia/netrep — README, `netrep/metrics/{linear,cka,perm,stochastic}.py`; GitHub API MIT.
- https://github.com/AntixK/PyTorch-Model-Compare — README; PyPI `torch-cka` 0.21; GitHub API MIT.
- https://github.com/google-research/google-research/tree/master/representation_similarity — README + Demo.ipynb (verified via GitHub API contents).
- https://github.com/google/svcca — GitHub API (Apache-2.0, archived).
- https://github.com/rsagroup/rsatoolbox — README, `docs/source/inference.rst`, `src/rsatoolbox/inference/*.py`; PyPI 1.0.0; docs https://rsatoolbox.readthedocs.io/.
- https://github.com/lucmos/relreps — README (MIT).
- https://github.com/rjha18/vec2vec; https://github.com/guy-dar/mini-vec2vec — READMEs; no license detected.
- https://arxiv.org/abs/2310.13018 — "Getting aligned on representational alignment" (Sucholutsky et al.); PyPI `repralign` 0.1.1 (separate package).

**TDA**
- https://pypi.org/pypi/ripser/json (0.7.1; wheel list), https://pypi.org/pypi/persim/json (0.4.3), https://pypi.org/pypi/gudhi/json (3.13.0), https://pypi.org/pypi/giotto-tda/json (0.6.2; AGPLv3), https://pypi.org/pypi/torch-topological/json (0.1.9), https://pypi.org/pypi/dionysus/json (2.2.3), https://pypi.org/pypi/kmapper/json (2.1.0), https://pypi.org/pypi/scikit-tda/json (1.1.1), https://pypi.org/pypi/dmsh/json (0.3.9).
- https://github.com/scikit-tda/ripser.py (README; MIT README); installed wheel `ripser/ripser.py` inspected for signature; https://github.com/scikit-tda/persim (MIT; `persim/__init__.py` inspected); https://github.com/scikit-tda/kepler-mapper (README).
- https://gudhi.inria.fr/python/latest/simplex_tree_ref.html and https://gudhi.inria.fr/python/latest/cubical_complex_ref.html — method list and lower-star/persistence docstrings; https://raw.githubusercontent.com/GUDHI/gudhi-devel/master/LICENSE (MIT); https://gudhi.inria.fr/python/latest/cubical_complex_user.html (CubicalComplex example).
- https://github.com/giotto-ai/giotto-tda (last push 2024-06-18), https://github.com/mrzv/dionysus (license not SPDX-detected).

**Models / transforms / tokenizers**
- HF API `https://huggingface.co/api/models/{id}?blobs=true` and raw `config.json`, `tokenizer_config.json`, `tokenizer.json` for: `openai-community/gpt2`, `distilbert/distilgpt2`, `EleutherAI/pythia-70m-deduped`, `EleutherAI/pythia-160m-deduped`, `HuggingFaceTB/SmolLM2-135M`, `HuggingFaceTB/SmolLM2-360M`, `Qwen/Qwen2.5-0.5B`, `Qwen/Qwen2.5-0.5B-Instruct`, `TinyLlama/TinyLlama-1.1B-Chat-v1.0`, `sshleifer/tiny-gpt2`.
- transformers source raw files at tags `v4.44.0`, `v4.57.0`, `v5.27.1`: `src/transformers/models/{gpt2,gpt_neox,qwen2,llama}/modeling_*.py`; `v4.57.0/src/transformers/utils/generic.py`; `v5.27.1/src/transformers/utils/output_capturing.py`; `v5.27.1/src/transformers/modeling_utils.py`.
- PyPI `transformers` JSON (5.27.1; versions 4.44.0-4.57.6/5.19 etc.), `peft` (0.22.0), `accelerate` (1.16.0), `gradio` (6.34.0), `plotly` (7.2.0), `bitsandbytes` (0.51.0), `datasets` (5.2.0).

**Training / GUI / packaging**
- https://github.com/huggingface/peft — README, `src/peft/tuners/lora/config.py`, `tuners_utils.py` (`all-linear`, `fan_in_fan_out`, `merge_and_unload`), `peft_model.py` (`get_base_model`).
- https://github.com/karpathy/nanoGPT/blob/master/model.py — architecture details.
- https://www.gradio.app/guides/gradio-6-migration-guide; https://www.gradio.app/docs/gradio/{blocks,plot,dataframe,file}; https://www.gradio.app/guides/streaming-outputs; https://raw.githubusercontent.com/gradio-app/gradio/main/CHANGELOG.md (Plotly 6 fix PR #10515, gr.Plot autosize PR #13540).
- https://docs.astral.sh/uv/guides/scripts/; https://docs.astral.sh/uv/guides/integration/pytorch/; https://docs.astral.sh/uv/reference/settings/ — PEP 723, custom index, CPU index; local `uv lock --script` test (`uv 0.11.19` musl) resolved torch from `https://download.pytorch.org/whl/cpu`.
- https://pypi.org/pypi/torch/json (2.16.0; no musllinux/no sdist; 547.2 MB PyPI wheel); `https://download.pytorch.org/whl/cpu/torch/` wheel listing (2.16.0+cpu cp312 manylinux_2_28_x86_64); HEAD content-length 223,049,694 bytes.

**World models / datasets**
- https://github.com/likenneth/othello_world (master; MIT; `data/othello.py`, `.npy` sequences); https://arxiv.org/abs/2210.13382.
- https://huggingface.co/Baidicoot/Othello-GPT-Transformer-Lens (MIT; config + final.pth); https://huggingface.co/NeelNanda/Othello-GPT-Transformer-Lens (weights only, no license); TL demo `demos/Othello_GPT.ipynb`.
- https://github.com/adamkarvonen/chess_llm_interpretability (MIT); https://arxiv.org/abs/2508.19851 (Harang et al., "Tracking World States...", not Karvonen).
- https://github.com/adamkarvonen/SAEBench (no LICENSE); https://github.com/neelnanda-io/Grokking (no LICENSE); https://github.com/callummcdougall/ARENA_3.0 (parts 52/53/54 verified); https://github.com/google-deepmind/tracr; https://github.com/anthropics/toy-models-of-superposition; https://github.com/karpathy/nanoGPT.
- https://github.com/wesg52/world-models (MIT; data/entity_datasets, data/prompt_datasets); https://arxiv.org/abs/2310.02207.
- https://github.com/facebookresearch/PhysicsLM4 (Apache-2.0); https://github.com/facebookresearch/iGSM (MIT).
- https://github.com/aaronmueller/MIB; https://arxiv.org/abs/2504.13151; HF collection `mib-bench/mib-datasets-67f55273612ec3067a42a56b`; datasets `mib-bench/{ioi,ravel,arc_easy,arithmetic_addition,arithmetic_subtraction,copycolors_mcqa}` (HF API verified licenses/sizes).
- https://github.com/FlyingPumba/InterpBench; https://arxiv.org/abs/2407.14494; https://huggingface.co/cybershiptrooper/InterpBench (cc-by-4.0, ~99.9 MB).
- https://github.com/explanare/ravel; https://arxiv.org/abs/2402.17700; https://huggingface.co/datasets/hij/ravel (MIT); https://huggingface.co/datasets/mib-bench/ravel.
- https://github.com/saprmarks/geometry-of-truth; https://arxiv.org/abs/2310.06824; https://huggingface.co/datasets/arena-education/geometry-of-truth (license `other`).
- Othello/chess HF dataset metadata: `taufeeque/othellogpt` (MIT, ~1.07 GB), `adamkarvonen/othello_45MB_games` (~91 MB, no license), `austindavis/chess-gpt2-hiddenstates-768` (~48.6 GB), `Isamu136/chess-gpt-data` (Apache-2.0, ~245 GB).

**Unverified / negative lookups**
- "Transformer Scout": no GitHub repo or PyPI package found; "serimats": not a library; "BoardGameModels": GitHub search total 0; "LatentPrion": no GitHub/HF papers result; `brain-score/brain-score`: GitHub API 404 at lookup; `cka` PyPI is an unrelated placeholder, and `eirene` is not on PyPI.




