# Work State: EOY Day 19 Qwen Residual Demo

Last updated: 2026-12-02
Working directory: `/workspace`
No git repository.

## Goal

Improve the Qwen residual-stream demo for EOY day 19, “The shared notebook becomes the stream”.

The demo should show:

- a normal Qwen token/dimension view,
- a two-model comparison view that looks like the normal view, not a heatmap,
- correct local min/max and max-abs values with fixed-width numbers,
- a slider that snaps to integer layers while canvas transitions stay fluid,
- a clickable logit lens for every layer,
- a smooth “only differences” / residual-update view.

## Hard constraints

- The user explicitly said: **“DO NOT ACCESS THAT. work here locally.”**
- Do not download or call the real Qwen model; do not use external network access for data generation.
- The previously downloaded model under `.tmp_qwen` was removed.
- All slide/demo copy is DE/EN. UI strings use the existing `DE` boolean in `demos/residual.js`.
- Keep changes minimal and inside the existing patterns of `demos/residual.js`.

## Current demo behavior

### Normal Qwen view

- `demos/residual.js` loads `gpt2test/qwen_predictions.json` and matrices from `gpt2test/qwen_matrices/s*.bin`.
- Readout shows token count, hidden dimensions, local `max |x|` measured from the current matrix, and global min/max.
- Numbers are fixed-width with tabular numerals (`min-width:5ch` / `6ch`) so the layout does not jump.
- Layer profile bars and readout values are clickable and set the target layer.
- Manual slider drag is direct and continuous:
  - while dragging, `gpt2.layer` and `gpt2.target` follow the pointer continuously,
  - the thumb uses the continuous layer position,
  - the readout updates at most once per animation frame,
  - on release, the target snaps to the nearest integer and the layer animates to it.
- Layer/canvas transitions animate smoothly.
- Logit lens strip shows 25 layers for the last token. Each cell is a clickable button with `data-qwen-layer`, top-1 token + probability, and a tooltip containing the top 5.
- A dedicated **top 5 predictions for the currently viewed layer** is shown in the readout and updates while dragging or changing layers. The final-layer top 8 remains separately labelled.

### Compare view

- Comparison is no longer a heatmap.
- It renders two normal token-row panes: A above, B below.
- Both panes share layer and dimension controls.
- Compare readout shows:
  - last tokens for A/B,
  - similar-value count,
  - largest difference at the current layer,
  - top predictions for A/B,
  - a clickable A/B logit-lens strip per layer,
  - layer with largest mean difference,
  - largest per-dimension differences.

The compare readout now has **25 A/B lens cells**. Each cell shows:

- `L<layer>`,
- `A <token> <pct>%`,
- `B <token> <pct>%`.

Hovering shows the top 5 for both A and B. Clicking sets the shared layer target.

### Diff-only view

- Checkbox label: `nur Differenzen` / `only differences`.
- `gpt2.diffMix`, `gpt2.diffTarget`, `gpt2.diffFrom`, `gpt2.diffStart` drive the full-value ↔ delta transition over 620 ms.
- Per-layer deltas use a separate time-based crossfade:
  - `gpt2.diffLayerFrom`, `gpt2.diffLayerTo`, `gpt2.diffLayerMix`, `gpt2.diffLayerStart`,
  - delta rows come from `qwenDeltaRow(...)`,
  - `diffLayerMix` eases from 0 to 1 over 620 ms.
- This crossfades directly from the old layer delta to the new target delta. It deliberately avoids sweeping through every unstable intermediate delta when jumping several layers.
- Normalisation is done separately for the full row and for each delta endpoint, then the **normalised bar positions** are blended:
  - `curN` from full `cur`,
  - `daN` and `dbN` from the two delta rows,
  - `deltaN = lerp(daN, dbN, diffLayerMix)`,
  - `rowN = lerp(curN, deltaN, diffMix)`.
- This avoids re-normalising blended values, which caused visible bar-scale breathing during the transition.
- While the slider is dragged in diff mode, the delta is read directly at the continuous `gpt2.layer` position and normalised, so scrubbing is immediate. After release, the normal 620 ms crossfade animates from the last dragged delta to the snapped target delta.
- The HTML readout is crossfaded on diff toggle only: `renderQwenReadout(true)` clones the old readout, paints it opaque, swaps in the new content, and fades the old layer out over 620 ms.
- Ghost bars / gold connectors use `prevLayer = max(0, ceil(gpt2.layer) - 1)`, which removes the old jump at the first 4% after a layer boundary.

## CI / language consistency fixes

- `learnsys.js`: `next()` and `prev()` no longer throw when called before `LS.mount`.
  - They queue `pendingNext` / `pendingPrev` and flush after `booted = true`.
  - This addresses `TypeError: Cannot read properties of null (reading 'eoySingle')` from `LearnSys.next()`.
- `_page.php`: nested proxy language params such as `?eoy/19?lang=de` are now parsed server-side, matching the client-side regex in `assets/site.js`.
- `_page.php` exposes `window.__ASANAI_SERVER_LANG__` from the server-rendered language.
- `assets/site.js`: `readLang()` prefers that server language over stale `localStorage` / cookie language choices, so server-rendered slide text and the client demo cannot diverge.
- `data.js`: the lesson/demo `DE` flag also prefers `window.__ASANAI_SERVER_LANG__`.
- `demos/residual.js`: `DE` follows the rendered document language, with `api.lang` only as fallback.
- Verified in headless Chromium with stored `de` but server `en`: the residual demo showed English labels (`Logit lens ...`, `only differences`, `Stop`) and no console errors.
- Verified `LearnSys.next()` / `LearnSys.prev()` before mount no longer throw.

## Recent changes in this session

1. **Fixed the diff-only motion**
   - Old diff code used `prevLayer` derived from `Math.round(gpt2.layer)` and a `< 0.04` threshold.
   - That made per-layer deltas jump when the rounded previous layer flipped.
   - Added `qwenDeltaRow(sampleIndex, tokenIndex, layerIndex, dims)`.
   - Replaced the delta sweep with a time-based crossfade between `Δ(from)` and `Δ(target)`:
     - `gpt2.diffLayerFrom` / `gpt2.diffLayerTo`,
     - `gpt2.diffLayerMix` / `gpt2.diffLayerStart`,
     - 620 ms ease, matching the other 620 ms transitions.
   - `drawQwenRows` now blends normalised positions (`curN`, `daN`, `dbN`) rather than normalising blended raw values.
   - This removes bar-scale breathing during the transition.
   - Headless frame tests now show a smooth bell-shaped change instead of sharp jumps.
   - Ghost bars / connectors now use `prevLayer = max(0, ceil(gpt2.layer) - 1)` in the Qwen view.

2. **Fixed stale logit-lens data**
   - `qwen_predictions.json` was fetched with `{ cache: "force-cache" }`.
   - That can keep serving an older JSON without `samples[].lens`, so no lens UI appears.
   - Changed `fetch(qwenPredictionsAsset(), { cache: "no-cache" })`.
   - Deliberately did **not** add `?v=...` because `api.asset()` in the WordPress proxy path already adds its own query; a second `?` can break the proxied asset path.

3. **Added logit lens to compare mode**
   - `qwenCompareReadoutHTML()` now builds an A/B lens strip from `sA.lens` and `sB.lens`.
   - Reuses the readout-level delegated click handler via `data-qwen-layer`.
   - This covers the case where the user is in compare mode and previously saw no lens.

4. **Made lens affordance explicit**
   - Normal label: `Logit lens per layer (last token, click a layer):` / German equivalent.
   - Compare label: `Logit lens per layer (last token, A/B, click a layer):` / German equivalent.

5. **Crossfaded the HTML readout on diff toggle**
   - `renderQwenReadout(fade)` clones the old readout, covers the new content with it, and fades the clone out over 620 ms.
   - The diff toggle calls `sync(true)` so the canvas and the readout animate together.
   - Repeated toggles remove previously cloned ghost layers before cloning.

6. **Made manual slider drag continuous**
   - `setGpt2Layer` no longer rounds while `gpt2.sliding` is true; it sets both layer and target to the pointer position.
   - `syncGpt2Slider` follows the continuous layer position while dragging or animating, then snaps.
   - Pointer release snaps to the nearest integer and animates.
   - Readout rebuilds are throttled with `scheduleQwenReadout()` / `requestAnimationFrame`.
   - Diff mode uses `qwenDeltaAt(...)` for direct continuous delta scrubbing.

7. **Added current-layer top 5 predictions**
   - `qwenReadoutHTML` now renders `Top 5 predictions at layer N (last token)` from `s.lens[N]`.
   - The layer index follows `Math.round(gpt2.target)`, so it updates while dragging and when clicking lens/profile layers.
   - The final-layer top 8 is separately labelled `Top 8 at the end (layer 24)`.

## Verification already done

- `demos/residual.js` parses with `esprima`.
- `gpt2test/qwen_predictions.json`:
  - top-level keys: `meta`, `samples`,
  - 10 samples,
  - each sample has 25 `lens` entries and 20 `top` predictions,
  - `meta.lens_note`: “logit lens: final RMSNorm + tied unembedding applied to each layer residual at the last token; lens[layer] = top 5 tokens”.
- Headless Chromium against a temporary `_preview19.html`:
  - normal lens label present: `Logit lens per layer (last token, click a layer):`,
  - compare lens label present: `Logit lens per layer (last token, A/B, click a layer):`,
  - compare mode has 25 A/B lens cells,
  - first compare cell: `L0 / A is 100% / B because 100%`,
  - no console errors.
- Normal layer animation:
  - smooth, monotonically settling frame differences.
- Diff-only layer jump (autoplay stopped, jump to layer 8):
  - smooth bell-shaped crossfade in canvas frame differences,
  - no sharp first-frame jump from the old `prevLayer` logic,
  - no console errors.
- Diff-only toggle:
  - smooth bell-shaped fade over roughly 620 ms,
  - readout region now changes over the same transition instead of switching in one frame,
  - no console errors.
- Manual slider drag:
  - pointer drag from layer 1 to 17 produced 14 unique canvas frames, one per move,
  - thumb `--pos` advanced continuously from 5% to 70%, while `aria-valuenow` advanced 1→17,
  - top-5 panel changed with the layer (checked layers 2, 7, 14, 22),
  - same behaviour with diff-only enabled,
  - no console errors.
- Temporary `_preview19.html` was removed; HTTP server and Chromium were stopped.

The user has **not yet confirmed** the latest slider/top-5 behaviour visually.

## Known open issues / likely next checks

1. **Diff-only smoothness**
   - Implemented a 620 ms crossfade between per-layer deltas plus continuous `prevLayer`.
   - Headless frame tests are smooth; visual confirmation from the user is pending.
   - If still not smooth, inspect:
     - readout text and `mxDiff` / `topDims`, which still use `Math.round(gpt2.target)` and therefore switch at the start of a target change,
     - layer profile bars, which use `layerNow = Math.round(gpt2.target)`,
     - rapid retargeting during an unfinished crossfade.

2. **User says “da nix mit anklickbar und logit lense”**
   - Likely cause was stale `qwen_predictions.json` served from `force-cache`; changed to `no-cache`.
   - Compare mode previously had no lens; now it does.
   - If it still does not appear:
     - hard-reload the page,
     - confirm the network response contains `samples[].lens`,
     - confirm `fetch(qwenPredictionsAsset(), { cache: "no-cache" })` is actually served,
     - check that the user is not on an older deployed JS bundle,
     - inspect `document.querySelectorAll('.ls-res-readout [data-qwen-layer]')`.

3. **`1709` max-abs discrepancy**
   - User reported seeing `1709`.
   - Local measurements:
     - sample 0: min `−195`, max `1024`,
     - all local samples: max abs `1080` (sample 4),
     - no `1709` found in local JSON/binaries.
   - Cannot regenerate from the model because external/model access is forbidden.
   - Current readout measures the loaded matrix directly, not precomputed stats.

4. **Lens cell count in normal mode**
   - A test query for `.ls-res-readout [data-qwen-layer]` returned 50 in normal mode because the profile bars also use `data-qwen-layer`.
   - Actual normal lens cells: 25.
   - Compare lens cells: 25.

## Data facts

- Model: Qwen2-0.5B.
- Hidden size: 896.
- Transformer layers: 24.
- Residual positions: 25 including embedding.
- Files:
  - `gpt2test/qwen_predictions.json` — sample text, tokens, top predictions, stats, lens.
  - `gpt2test/qwen_matrices/s0.bin` … `s9.bin`.
- Matrix layout per sample:
  - residual: `(L+1, T, D)` = `(25, T, 896)`,
  - attn: `(L, T, D)` = `(24, T, 896)`,
  - ffn: `(L, T, D)` = `(24, T, 896)`.
- `lens[layer]` = top 5 tokens for the last token at that layer.
- Final lens layer is replaced with the authoritative stored `top` so the last layer matches the readout.

## Relevant source files

- `/workspace/demos/residual.js`
  - main Qwen demo, compare view, readout, logit lens, slider, diff animation.
  - key functions:
    - `qwenPredictionsAsset`
    - `qwenMatrixRange`
    - `qwenTokenValueAt`
    - `qwenDeltaRow`
    - `qwenReadoutHTML`
    - `qwenCompareReadoutHTML`
    - `drawQwenRows`
    - `drawQwen`
    - `animateDiff`
    - `stepGpt2`
    - `setGpt2Layer`
    - `syncGpt2Slider`
- `/workspace/gpt2test/qwen_predictions.json`
- `/workspace/gpt2test/qwen_matrices/s0.bin` … `s9.bin`
- `/workspace/gpt2test/extract_qwen_residual.py`
  - extractor; includes `LENS_TOPK = 5`, final RMSNorm + tied unembedding.
- `/workspace/todo_eoy_residual_compare.md`
  - prior design/performance notes.

## Local test harness

No PHP and no Node/Playwright in this environment. Previous testing used:

- `python3 -m http.server 8099` in `/workspace`
- headless Chromium with `--remote-debugging-port=9222`
- a temporary `_preview19.html`
- `/tmp/opencode/cdp.py` as a small CDP client

The preview file and browser/server were cleaned up. Recreate the preview with:

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script>
    window.EOY_DAY = 19;
    window.LS_BUILD = 1;
    window.TM_HIDE_EXPAND_ALL = false;
  </script>
  <link rel="stylesheet" href="assets/site.css">
  <link rel="stylesheet" href="learnsys.css">
  <link rel="stylesheet" href="eoy-nav.css">
  <link rel="stylesheet" href="scads-theme.css">
  <style>
    #tm-lang-switch, #ls-focus { display: none !important; }
    .ls-top, .ls-navbar { display: none !important; }
    body[data-page="lesson"] .ls-app { grid-template-rows: minmax(0,1fr); }
    body[data-page="lesson"] .ls-main { grid-row: 1; }
  </style>
</head>
<body
  data-page="lesson"
  data-lesson="intuition"
  data-eoy-root="0"
  data-eoy-day="19"
  data-eoy-resolved="19"
  data-no-full-article
>
  <div id="learnsys"></div>
  <script src="assets/site.js" defer></script>
  <script src="assets/learnsys-visuals.js" defer></script>
  <script src="assets/learnsys-scene-kit.js" defer></script>
  <script src="eoy-loading.js" defer></script>
  <script src="learnsys.js" defer></script>
  <script src="intuition_gpt2_data.js" defer></script>
  <script src="assets/sinus-data.js" defer></script>
  <script src="demos/_core.js" defer></script>
  <script src="demos/residual.js" defer></script>
  <script src="intuition_learnsys-demos.js" defer></script>
  <script src="data.js" defer></script>
</body>
</html>
```

Then open `http://127.0.0.1:8099/_preview19.html?demo=residual` in Chromium and switch to the `Qwen` phase.

The test scripts used were:

- `/tmp/opencode/test_lens_compare.py`
- `/tmp/opencode/test_diff_smooth.py`
- `/tmp/opencode/test_diff_toggle.py`
- `/tmp/opencode/test_normal_smooth.py`
- `/tmp/opencode/test_slider_drag.py`
- `/tmp/opencode/test_slider_diff_drag.py`
- `/tmp/opencode/test_top5_adapt.py`

They may disappear with `/tmp`; recreate using the CDP helper if needed.

## Suggested next steps

1. Ask the user to hard-reload and confirm whether the lens is now visible/clickable in both normal and compare modes.
2. If diff-only still feels less smooth, identify which part is still abrupt:
   - HTML readout/profile during **layer changes** (currently only crossfaded on diff toggle),
   - autoplay layer changes in diff mode (readout still updates instantly each layer),
   - rapid retargeting during an unfinished crossfade.
3. Do not regenerate model data externally. If the `1709` value is still important, it must be explained or supplied by the user from a local source.
