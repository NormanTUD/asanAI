# EOY day 19 residual demo — compare/diff work

Status: in progress. Keep this file and the opencode todo list in sync after each chunk.
Constraint from the user: the remote server currently allows only **2 requests/minute**.
Work in small, self-contained chunks. Do not rewrite huge blocks in one go.

## Files

- `demos/residual.js` — the whole demo. The Qwen view is still phase id `"gpt2"`.
- `data.js` — steps. Day 19 = `residualSteps[0]`; `residualNotebookStep` is defined but **not** in `steps`.
- `gpt2test/extract_qwen_residual.py` — extractor (CPU, bf16, eager attention).
- `gpt2test/qwen_residual_full.json` — old 29.6 MB single JSON (loader no longer uses it).
- `gpt2test/qwen_predictions.json` — 15.5 KB meta/predictions/stats (loader source).
- `gpt2test/qwen_matrices/s0.bin` … `s9.bin` — per-sentence Float32 little-endian matrices.
  Order: residual `(L+1,T,D)`, attn_out `(L,T,D)`, ffn_out `(L,T,D)`; L=24, T=tokens, D=896.
- `/tmp/opencode/build_qwen_assets.py` — builds the JSON + binaries and prints the load profile.
- `/tmp/opencode/measure_qwen.py`, `check_readout.py`, `check_readout2.py`, `check_mobile.py`, `check_tweaks.py` — Playwright checks.
- Local server: `cd blog/eoy && php -S 127.0.0.1:8099 -t .` → `http://127.0.0.1:8099/19.php`.

## Measured load profile (already observed)

- Old: 29.64 MB, `json.load` 1838 ms (browser JSON.parse similar order).
- New predictions: 15.55 KB; one sentence binary: 1.3–1.8 MB; decode 5–33 ms.
- Equivalent JSON per sentence: 3.38 MB, JSON.parse ~191 ms.
- Initial: predictions + one binary = 1.85 MB vs 29.64 MB; first draw ~150 ms after click
  (predictions and matrix fetched in parallel; `prefetchQwenMatrix(0)`).
- Sentence switch: ~165–270 ms; draw 7–16 ms desktop, ~9 ms mobile; visible ~226 dims
  desktop (was 50), ~116 dims at 420 px.
- Baseline console errors (pre-existing, both on 18.php and 19.php):
  two `pageerror: Unexpected token '<'`. Zero new errors after the Qwen work.

## Done

- Split payload to lazy per-sentence Float32 binaries; predictions JSON separate.
- `residual.js` loader now: `qwenPredictionsAsset()`, `qwenMatrixAsset(i)`,
  `fetchQwenMatrix` (shared promise), `prefetchQwenMatrix(0)`, `applyQwenMatrix`.
- Instrumentation: `window.__qwenPerf.events`, `qlog(...)`, `[qwen] ready`
  `console.info`; logs predictions/matrix fetch+decode, sample/mode switch, draw ms.
- Reader: selected sentence only (top 8), layer profile bars, largest dimensions
  in current layer; per-layer `max |x|` (not global).
- Autoplay: Stop is preserved when switching sentence (`setQwenSample` keeps
  `gpt2.userStopped`); verified layer stays put for 1.8 s.
- Layout: dims closer together (`slot = plotW/240`, ~226 visible), footer moved
  above a thin scrollbar, no left/right text collision, responsive truncation,
  mobile no horizontal overflow.
- Qwen token rows: removed the `#1` sub-label, token font larger (9–13 px).
- `Embedding (Keim)` / `embedding (seed)` → `Embedding`.
- Removed the caption element under the demo (`ls-res-caption`, `setCaptions`,
  `noteCaption`) so nothing renders under the demo.

## Open (in order)

1. **Move the caveat paragraph to the visible left text.**
   The caveat was appended to `residualNotebookStep.body` (DE/EN), but that step is
   not in `steps`. Append it to `residualSteps[0].body` (DE/EN) instead, after the
   final blockquote, and revert the unused `residualNotebookStep` copy.
   Text (DE): `Starke Vereinfachung, keine Messung: … (Tenney et al., 2019; Lad et al., 2024).`
   Text (EN): `Strong simplification, not a measurement: … (Tenney et al., 2019; Lad et al., 2024).`
   Then verify with Playwright that `.ls-text` contains the note and
   `.ls-res-caption` is absent.

2. **Verify the visual tweaks** (token size, no `#n`, `Embedding`, no caption).

3. **Add `only show differences` checkbox next to the sentence select.**
   - State: `gpt2.diffOnly` (default false), built in `buildQwenControls` after
     `.ls-res-sentence`; keep checked state on every rebuild (`sync` clears `layerRow`).
   - Residual mode: draw `Δ = x_l − x_{l−1}` (layer 0: the embedding itself),
     signed bars from a zero baseline, normalised by the row Δ std; no light-blue
     previous bars, no gold prev→cur connector.
   - Attn/FFN modes: those outputs are already the added contributions; decide and
     state clearly in the readout/caption whether the checkbox is ignored there.
   - Readout: show per-layer `max |Δ|` and `largest updates this layer` (compute from
     matrix; do not reuse `residual_max` stats).
   - Tooltip: show `token · dX · Δ +value`.
   - Log `diff:toggle`.

4. **Compare sentences (previous user request, still open).**
   - State `gpt2.compare = -1`; second `<select>` in `buildQwenControls`
     (`— vergleichen —` + all sentences). Selecting one loads its matrix via
     `loadQwenMatrix`; selecting `-1` turns it off.
   - Compare at the **last token** of each sentence (the position that predicts the
     next token); say so in the readout.
   - Default view stays exactly as now; comparison replaces the token rows with a
     layer × dimension heatmap of the difference (signed diverging colours:
     one colour = A larger, other = B larger, pale = equal). Rows = layers 0..24,
     columns = visible dims (same `dimOffset`/scrollbar), so it stays fast.
   - Offscreen-canvas cache keyed by `(sample, compare, mode, offset, visible,
     diffOnly, plotW, plotH)`; blit each frame, overlay current-layer row + hover.
   - Clicking a heatmap row sets the layer and stops autoplay; tooltip computes
     layer/dim from canvas geometry (no 5k-cell hit array).
   - Readout when comparing: A vs B sentences, top predictions of both, and a
     summary: similar vs different dims at the selected layer, max |Δ| layer/dim,
     largest differing dims with A/B/Δ. Define "similar" with a relative threshold
     and state it.
   - Log `compare:set`, matrix loads, heatmap cache build ms.

5. **Extend instrumentation** for compare/diff (ready summary, cache build, compare
   switch). Keep `console.debug` only for `[qwen]`; no `console.error`.

6. **Validate and report raw output.**
   - `node --check demos/residual.js`
   - Playwright desktop 1180×900 and mobile 420×780: no new page errors, caption
     absent, note in left text, checkbox toggles, compare dropdown loads, heatmap
     draws, tooltip text, stop + sentence switch stays stopped.
   - Re-measure load/switch/draw; update this file with numbers.
   - Check both DE and EN (switch language) for the note and compare labels.

## Invariants / gotchas

- Phase id stays `"gpt2"`; do not add a step to `data.js` (day = step index).
- Keep `window.__qwenPerf` and `qlog`; use `console.debug`/`info`, never `console.error`.
- Matrices are little-endian Float32; all browsers target LE. Shapes come from
  `gpt2.hidden`, `gpt2.nLayers`, `s.tokens.length`.
- `sync()` clears `layerRow`; `buildQwenControls` must rebuild the selects/checkbox
  and restore their values from `gpt2.sample`, `gpt2.compare`, `gpt2.diffOnly`.
- Do not break the notebook view or the disabled stream branch.
- Update DE and EN data strings together.
