# Qwen residual-stream demo — task list

Location: `blog/eoy/gpt2test`
Goal: page 19 ("Residual") shows a larger, real model (`Qwen/Qwen2-0.5B`):
all 896 dimensions, horizontally scrollable, a fixed left "Layer 0–24" rail,
plus attention, FFN and top-20 next-token outputs. Ten short prompts; three of
them are "The capital of France is" in EN / DE / FR.

## Done

- [x] Extract the full residual stream (embedding + 24 blocks), attention
      output, FFN output, mean attention weights, per-layer max/mean stats and
      the top-20 next tokens for ten prompts.
- [x] Save `gpt2test/qwen_residual_full.json` (29.6 MB).
- [x] Run CPU-only, bfloat16, offline; memory stayed safe (>4.5 GB free).

## Testing

- [x] Headless Chromium: Qwen phase loads, 896 dims, fixed "Layer 0–24"
      rail, 10 sentence options, top-20 readout, 0 new page errors. (Two
      `Unexpected token '<'` also occur on day 18, so they are pre-existing.)
- [ ] Optional: light/dark visual polish, mobile check.
- [ ] Optional: run the 1.5B RAG model extraction when memory is free.

## Done (view)

- [x] Copy the extractor script into `gpt2test`.
- [x] Page-19 view: all 896 dims with horizontal scroll + scrollbar.
- [x] Fixed left "Layer 0–24" rail with a slider.
- [x] Residual / attention / FFN modes per layer and dimension.
- [x] Sentence selector (10 prompts) + top-20 next-token readout.
- [x] Wired into `demos/residual.js` for day 19; day-19 copy updated.

## Notes

- Prompts are 5–7 tokens (natural endings); "The capital of France is" is 5
  tokens, its DE/FR translations are 7. Rows keep their own token counts.
- Qwen2-0.5B: 24 layers, 896 hidden dims, 14 heads, 2 KV heads, bf16.
- The 1.5B RAG model would not fit safely here (swap full, ~5 GB free), so the
  same-family 0.5B is used.
