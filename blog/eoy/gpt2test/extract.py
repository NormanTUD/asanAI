#!/usr/bin/env python3
"""
Extract GPT-2 token embeddings, residual streams, attention and MLP activations,
then project them to 3D for the companion Three.js visualization.

Usage:
    pip install torch transformers scikit-learn numpy
    python extract.py

Optional:
    python extract.py --text "Curiouser and curiouser!" --output activations.json
    python extract.py --device cuda
"""
import argparse
import json
from pathlib import Path

import numpy as np
import torch
from sklearn.decomposition import PCA
from transformers import AutoModelForCausalLM, AutoTokenizer


def to_numpy(tensor):
    return tensor.detach().float().cpu().numpy()


def pca3(samples, seed=7):
    """Fit one shared PCA basis to a collection of vectors."""
    x = np.asarray(samples, dtype=np.float32)
    if x.ndim != 2 or x.shape[0] < 2:
        raise ValueError("PCA needs at least two vectors.")
    # Centering/scaling is deliberately left to PCA: preserve the model's
    # activation geometry rather than standardizing individual dimensions.
    reducer = PCA(n_components=3, svd_solver="full", random_state=seed)
    projected = reducer.fit_transform(x)
    return projected, reducer


def normalize_cloud(points, scale=1.0):
    """Keep the visual footprint legible without changing relative geometry."""
    points = np.asarray(points, dtype=np.float32)
    extent = np.max(np.linalg.norm(points, axis=1))
    if extent > 1e-8:
        points = points / extent * scale
    return points


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="gpt2")
    parser.add_argument("--text", default="Curiouser and curiouser!")
    parser.add_argument("--output", default="activations.json")
    parser.add_argument("--device", default="auto", choices=["auto", "cpu", "cuda"])
    args = parser.parse_args()

    if args.device == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("--device cuda requested, but CUDA is unavailable.")
    device = ("cuda" if torch.cuda.is_available() else "cpu") if args.device == "auto" else args.device

    print(f"Loading {args.model} on {device} ...")
    tokenizer = AutoTokenizer.from_pretrained(args.model)
    model = AutoModelForCausalLM.from_pretrained(
        args.model,
        attn_implementation="eager",  # expose attention matrices reliably
    ).to(device).eval()

    encoded = tokenizer(args.text, return_tensors="pt", add_special_tokens=False)
    input_ids = encoded["input_ids"].to(device)
    if input_ids.shape[1] < 2:
        raise ValueError("The input must tokenize to at least two tokens.")

    token_ids = input_ids[0].tolist()
    token_strings = tokenizer.convert_ids_to_tokens(token_ids)
    readable_tokens = [tokenizer.convert_tokens_to_string([t]) for t in token_strings]

    captured = {"attn_out": [], "mlp_hidden": [], "mlp_out": []}
    handles = []

    # GPT-2 MLP: c_fc -> GELU -> c_proj. Capture the expanded representation
    # after GELU (the actual nonlinear FFN hidden state).
    for block in model.transformer.h:
        handles.append(block.attn.register_forward_hook(
            lambda module, inputs, output: captured["attn_out"].append(to_numpy(output[0][0]))
        ))
        handles.append(block.mlp.act.register_forward_hook(
            lambda module, inputs, output: captured["mlp_hidden"].append(to_numpy(output[0]))
        ))
        handles.append(block.mlp.c_proj.register_forward_hook(
            lambda module, inputs, output: captured["mlp_out"].append(to_numpy(output[0]))
        ))

    with torch.inference_mode():
        outputs = model(
            input_ids=input_ids,
            output_hidden_states=True,
            output_attentions=True,
            use_cache=False,
            return_dict=True,
        )

    for handle in handles:
        handle.remove()

    # GPT-2 hidden_states: embedding output, then each block's residual output.
    residual = [to_numpy(h[0]) for h in outputs.hidden_states]
    attentions = [to_numpy(a[0]) for a in outputs.attentions]
    n_layers = len(model.transformer.h)
    n_tokens = len(token_ids)

    # A single PCA basis across all residual snapshots makes movement between
    # layers directly comparable. FFN hidden states get their own PCA basis:
    # they live in a different, much wider feature space.
    residual_stack = np.concatenate(residual, axis=0)
    residual_3d_raw, residual_pca = pca3(residual_stack)
    residual_extent = max(float(np.max(np.linalg.norm(residual_3d_raw, axis=1))), 1e-8)
    residual_3d = (residual_3d_raw / residual_extent * 1.85).reshape(len(residual), n_tokens, 3)

    ffn_stack = np.concatenate(captured["mlp_hidden"], axis=0)
    ffn_3d_raw, ffn_pca = pca3(ffn_stack)
    ffn_extent = max(float(np.max(np.linalg.norm(ffn_3d_raw, axis=1))), 1e-8)
    ffn_3d = (ffn_3d_raw / ffn_extent * 1.15).reshape(n_layers, n_tokens, 3)

    # Attention output and MLP output share the residual PCA basis and scale.
    def transform_residual(arr):
        projected = residual_pca.transform(np.asarray(arr, dtype=np.float32))
        return (projected / residual_extent * 1.85).reshape(n_tokens, 3)

    # sklearn PCA transform is shared with the residual stream basis.
    attn_out_3d = [transform_residual(x) for x in captured["attn_out"]]
    mlp_out_3d = [transform_residual(x) for x in captured["mlp_out"]]

    def clean(a):
        return np.asarray(a, dtype=np.float32).round(6).tolist()

    data = {
        "meta": {
            "model": args.model,
            "text": args.text,
            "device": device,
            "n_layers": n_layers,
            "n_tokens": n_tokens,
            "hidden_size": int(model.config.n_embd),
            "ffn_size": int(model.config.n_inner or 4 * model.config.n_embd),
            "residual_pca_explained_variance": clean(residual_pca.explained_variance_ratio_),
            "ffn_pca_explained_variance": clean(ffn_pca.explained_variance_ratio_),
            "note": "Residual PCA uses one shared basis across embedding output and all layer outputs. FFN PCA has a separate basis because its feature dimension differs.",
        },
        "tokens": [
            {"id": int(token_ids[i]), "raw": token_strings[i], "text": readable_tokens[i]}
            for i in range(n_tokens)
        ],
        "residual": clean(residual_3d),
        "attention": clean(np.asarray(attentions)),
        "attention_output": clean(np.asarray(attn_out_3d)),
        "ffn_hidden": clean(ffn_3d),
        "ffn_output": clean(np.asarray(mlp_out_3d)),
    }

    output_path = Path(args.output)
    output_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Saved {output_path.resolve()}")
    print(f"Tokens: {n_tokens} | Layers: {n_layers}")
    print(f"Residual PCA variance: {residual_pca.explained_variance_ratio_.sum():.1%}")
    print(f"FFN PCA variance: {ffn_pca.explained_variance_ratio_.sum():.1%}")


if __name__ == "__main__":
    main()
