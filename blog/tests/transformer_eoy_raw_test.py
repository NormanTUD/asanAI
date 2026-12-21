#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "playwright>=1.40",
# ]
# ///
"""Regression test for raw 2D/3D/PCA spaces and the EOY residual stream view.

Covers:
  * 2D Voronoi cells built from live embeddings (and the logit-region toggle),
  * 3D Voronoi bubbles (half-space clipped polyhedra) with tokens inside,
  * PCA for d_model > 3 (4D and 10D), with no raw-geometry claim,
  * EOY-style residual stream panel (modes, diff, layer profile, logit lens,
    hover readout, click row = melody, playback moves the layer cursor),
  * the same EOY view inside every layer card,
  * exact geometry clippers, live training updates, speed, and error-free UI.

Run from the repository root:
    uv run blog/tests/transformer_eoy_raw_test.py
"""

from __future__ import annotations

import shutil
import socket
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BLOG = ROOT / "blog"
if not (BLOG / "transformer.php").exists():
    BLOG = Path(__file__).resolve().parents[1]
    ROOT = BLOG.parent

CASES: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    CASES.append((name, bool(ok), detail))
    print(("  PASS  " if ok else "  FAIL  ") + name + (f" — {detail}" if detail and not ok else ""))


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def ensure_chromium() -> None:
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            browser.close()
            return
    except Exception:
        pass
    subprocess.run([sys.executable, "-m", "playwright", "install", "chromium"],
                   stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)


def launch_browser(playwright):
    attempts = [{}, {"executable_path": shutil.which("chromium") or shutil.which("chromium-browser") or shutil.which("google-chrome")}]
    for attempt in attempts:
        opts = dict(attempt)
        if opts.get("executable_path") is None and "executable_path" in opts:
            continue
        try:
            return playwright.chromium.launch(
                headless=True,
                args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
                **opts,
            )
        except Exception:
            continue
    raise SystemExit("Could not launch Chromium")


def serve(port: int) -> subprocess.Popen:
    php = shutil.which("php")
    if php is None:
        print("ERROR: php is not on PATH", file=sys.stderr)
        raise SystemExit(1)
    return subprocess.Popen([php, "-S", f"127.0.0.1:{port}", "-t", str(BLOG)],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def source_checks() -> None:
    php = (BLOG / "transformer.php").read_text(encoding="utf-8")
    js = (BLOG / "transformer_eoy_raw.js").read_text(encoding="utf-8")
    css = (BLOG / "transformer_eoy_raw.css").read_text(encoding="utf-8")

    check("transformer.php loads the raw lab stylesheet", "transformer_eoy_raw.css" in php)
    check("transformer.php includes the raw lab and EOY residual panels",
          'id="tm-raw-lab"' in php and 'id="tm-residual-music"' in php
          and 'id="tm-residual-eoy-canvas"' in php)
    check("raw lab module is loaded lazily", "transformer_eoy_raw.js" in php and "IntersectionObserver" in php)
    check("module exposes 2D/3D logit-cell and residual builders",
          all(name in js for name in ("computeVoronoiCells", "computeVoronoiCells3D",
                                      "buildMusicPayload", "residualCanvasLayout")))
    check("raw lab + EOY styles stay token-based", "--tm-" in css and "--mn-" in css)
    check("residual stream plots and layer cards are styled",
          ".tm-residual-eoy-canvas" in css and ".tm-layer-eoy-canvas" in css)
    for marker in ('id="transformer-step-visuals"', 'id="ffn-equations-container"',
                   'id="transformer-migration-plots-container"', 'id="transformer-hyper-overlay"',
                   'id="modern-transformer-lab-optional"'):
        check("existing markup remains: " + marker, marker in php)
    check("deferred full-visualization payload is tracked in transformer.js",
          "__tmFullVizLastPayload" in (BLOG / "transformer.js").read_text(encoding="utf-8"))


def scroll_selector(page, selector: str, block: str = "start") -> None:
    page.evaluate("""([sel, block]) => {
        const el = document.querySelector(sel);
        if (el) el.scrollIntoView({block, inline: 'nearest', behavior: 'instant'});
    }""", [selector, block])
    page.wait_for_timeout(120)


def scroll_raw(page) -> None:
    scroll_selector(page, "#tm-raw-lab", "start")


def open_residual_overview(page) -> None:
    overview = page.locator(".tm-residual-overview")
    if overview.count() == 0:
        return
    body = overview.locator(".tm-step-body")
    if body.get_attribute("hidden") is not None:
        overview.locator(".tm-step-toggle").click()
        page.wait_for_timeout(300)


def set_config(page, dim: int, heads: int = 1) -> None:
    page.evaluate("""([dim, heads]) => {
        const h = document.getElementById('transformer-heads');
        h.value = String(heads); h.dispatchEvent(new Event('input', {bubbles: true}));
        const d = document.getElementById('transformer-dimension-model');
        d.value = String(dim); d.dispatchEvent(new Event('input', {bubbles: true}));
    }""", [dim, heads])
    page.wait_for_timeout(750)
    scroll_raw(page)


def canvas_pixels(page, selector: str) -> dict:
    return page.evaluate("""(sel) => {
        const c = document.querySelector(sel);
        if (!c) return {missing: true};
        const r = c.getBoundingClientRect();
        const ctx = c.getContext('2d');
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let opaque = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i]) opaque++;
        return {missing: false, w: r.width, h: r.height, cw: c.width, ch: c.height,
                opaque, overflow: c.scrollWidth - c.clientWidth};
    }""", selector)


def canvas_point(page, selector: str, row: int, fixed_layer: int | None = None) -> dict:
    return page.evaluate("""([sel, row, fixedLayer]) => {
        const c = document.querySelector(sel);
        const r = c.getBoundingClientRect();
        const opts = fixedLayer == null ? {} : {fixedLayer};
        const L = window.TMRawLab.residualLayout(r.width, r.height, window.TMRawLab.state.data, opts);
        return {x: r.left + L.plotX + Math.min(24, L.plotW / 2),
                y: r.top + L.padT + row * (L.rowH + L.gap) + L.rowH * 0.52};
    }""", [selector, row, fixed_layer])


def page_checks(page, base_url: str) -> None:
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)

    page.goto(base_url + "/transformer.php", wait_until="load", timeout=120000)
    page.wait_for_function("() => document.documentElement.classList.contains('is-ready')", timeout=120000)
    page.evaluate("() => document.getElementById('transformer-step-visuals').scrollIntoView()")
    page.wait_for_function("() => window.__tmStepDepsReady === true", timeout=120000)
    page.wait_for_function("() => (window.__tmLayerTrace || []).length > 0", timeout=120000)
    scroll_raw(page)
    page.wait_for_function("() => window.TMRawLab && window.TMRawLab.state.data", timeout=120000)
    page.wait_for_timeout(1100)

    # ── default d_model = 3: raw 3D Voronoi bubbles ──────────────
    placement = page.evaluate("""() => {
        const raw = document.getElementById('tm-raw-lab');
        const res = document.getElementById('tm-residual-music');
        const rawStep = raw ? raw.closest('.tm-step') : null;
        const resOverview = res ? res.closest('.tm-residual-overview') : null;
        const play = document.getElementById('tm-music-play');
        const hint = document.querySelector('.tm-residual-audio-hint');
        const actions = document.querySelector('.tm-residual-head-actions');
        return {
            rawH3: rawStep && rawStep.querySelector('h3') ? rawStep.querySelector('h3').textContent : '',
            resOverview: !!resOverview,
            resTitle: resOverview && resOverview.querySelector('h3') ? resOverview.querySelector('h3').textContent : '',
            standaloneIntro: !!document.getElementById('tm-raw-lab-intro'),
            playTitle: play ? play.title : '',
            hintTitle: hint ? hint.title : '',
            actionsMargin: actions ? getComputedStyle(actions).marginLeft : '',
            playInHead: !!(play && actions && actions.contains(play)),
            spinner: !!document.getElementById('tm-raw-busy'),
            busyText: !!document.getElementById('tm-raw-busy-text'),
            hasRegionToggle: !!document.getElementById('tm-raw-region-toggle'),
            jumpLinks: document.querySelectorAll('.tm-jump-nav a').length,
            rawHelp: !!document.querySelector('.tm-raw-help summary'),
            sideHint: document.querySelector('.tm-raw-side-hint') ? document.querySelector('.tm-raw-side-hint').textContent : '',
            loading3dHidden: document.getElementById('tm-raw-3d-loading').hidden
        };
    }""")
    check("raw space lives at the end of the 5 · Unembedding block",
          "unembedding" in placement["rawH3"].lower() and not placement["standaloneIntro"],
          str(placement))
    check("Residual stream · all layers lives in Residual stream overview",
          placement["resOverview"] and "residual" in placement["resTitle"].lower(),
          str(placement))
    check("audio is a right-side Play button with a Spielerei tooltip",
          placement["playInHead"] and "spielerei" in placement["playTitle"].lower()
          and "spielerei" in placement["hintTitle"].lower(), str(placement))
    check("spinner/status exists and nearest-neighbour toggle is gone",
          placement["spinner"] and placement["busyText"] and not placement["hasRegionToggle"],
          str(placement))
    check("page offers compact jump links and the raw panel explains its controls",
          placement["jumpLinks"] >= 4 and placement["rawHelp"] and len(placement["sideHint"]) > 10
          and placement["loading3dHidden"], str(placement)[:240])
    order = page.evaluate("""() => {
        const box = document.getElementById('tm-transformer-body');
        const traj = document.getElementById('transformer-trajectory-full-path-wrapper') || document.getElementById('transformer-trajectory-full-path');
        const unembed = Array.from(document.querySelectorAll('.tm-step h3')).find(h => /unembedding/i.test(h.textContent));
        const unembedStep = unembed ? unembed.closest('.tm-step') : null;
        const param = document.getElementById('param-breakdown-end');
        return {
            trajFirst: !!(box && traj && box.firstElementChild === traj),
            trajParent: !!(traj && box && traj.parentNode === box),
            paramAfterUnembed: !!(param && unembedStep &&
                (unembedStep.compareDocumentPosition(param) & Node.DOCUMENT_POSITION_FOLLOWING)),
            paramVisible: !!param && getComputedStyle(param).display !== 'none'
        };
    }""")
    check("token trajectory opens the transformer block and parameter breakdown follows Unembedding",
          order["trajFirst"] and order["trajParent"] and order["paramAfterUnembed"] and order["paramVisible"],
          str(order))

    snap = page.evaluate("() => window.TMRawLab.debugSnapshot()")
    check("default d_model=3 shows raw 3D Voronoi bubbles",
          snap["d_model"] == 3 and snap["viewDims"] == 3 and snap["projection"] == "voronoi3d"
          and snap["layers"] >= 1, str(snap)[:180])
    three = page.evaluate("""() => {
        const host = document.getElementById('tm-raw-plot-3d');
        const space = window.persistentEmbeddingSpace || {};
        const words = Object.keys(space);
        const anchor = window.TMRawLab.debugSnapshot().anchors.find(a => a.word === words[0]);
        return {
            hidden: host.hidden,
            traces: host.data ? host.data.length : 0,
            meshes: host.data ? host.data.filter(t => t.type === 'mesh3d').length : 0,
            title: host.layout ? host.layout.title.text : '',
            raw: anchor ? anchor.vec : null,
            space: space[words[0]] ? space[words[0]].slice(0, 3) : null,
            dimSelectHidden: document.getElementById('tm-raw-dimselect').hidden,
            legendHidden: document.getElementById('tm-raw-legend').hidden,
            c2Hidden: document.getElementById('tm-raw-canvas-2d').hidden,
            btn3Active: document.querySelector('[data-raw-set-dim="3"]').classList.contains('is-active'),
            viewHint: document.getElementById('tm-raw-view-hint').textContent,
            loadingHidden: document.getElementById('tm-raw-3d-loading').hidden,
            overflow: host.scrollWidth - host.clientWidth
        };
    }""")
    anchors_count = len(snap["anchors"])
    check("3D bubbles are actual mesh3d cells, one per vocabulary row",
          (not three["hidden"]) and three["meshes"] == anchors_count
          and three["traces"] >= anchors_count + snap["layers"] + 2,
          str(three)[:220])
    check("3D bubbles are labelled Voronoi bubbles and keep the 2D-only controls hidden",
          "bubbles" in three["title"].lower() and "logit" not in three["title"].lower()
          and three["dimSelectHidden"] and three["legendHidden"] and three["c2Hidden"]
          and three["btn3Active"] and three["loadingHidden"]
          and "rotate" in three["viewHint"].lower() and three["overflow"] <= 1, str(three)[:220])
    check("3D anchor coordinates are the raw model coordinates",
          three["raw"] is not None and three["space"] is not None
          and all(abs(float(three["raw"][i]) - float(three["space"][i])) < 1e-6 for i in range(3)),
          str(three)[:180])
    check("all 3D bubbles have non-empty faces",
          all((not b["empty"]) and b["faces"] >= 4 for b in (snap["bubbles"] or [])),
          str(snap["bubbles"])[:200])

    # Pure geometry: logit half-space clipping in 2D and 3D.
    geometry = page.evaluate("""() => {
        const T = window.TMRawLab;
        const bounds2 = {min: [-4, -4], max: [6, 4]};
        const cells2 = T.computeVoronoiCells([{word: 'a', full: [1, 0]}, {word: 'b', full: [0, 1]}], bounds2);
        const euclid = T.computeVoronoiCells([{word: 'a', full: [0, 0]}, {word: 'b', full: [4, 0]}], bounds2);
        const euclidA = inside(euclid[0], 1, 0), euclidB = inside(euclid[0], 3, 0);
        const bounds3 = {min: [-4, -4, -4], max: [6, 4, 4], dims: 3};
        const bubbles = T.computeVoronoiCells3D([{word: 'a', full: [0, 0, 0]}, {word: 'b', full: [2, 0, 0]}], bounds3);
        function inside(cell, x, y) {
            const poly = cell.polygon;
            let hit = false;
            for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
                const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
                if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) hit = !hit;
            }
            return hit;
        }
        const verts3 = bubbles[0].faces.flat();
        const maxXa = Math.max(...verts3.map(p => p[0]));
        const minXb = Math.min(...bubbles[1].faces.flat().map(p => p[0]));
        const t0 = performance.now();
        for (let i = 0; i < 8; i++) T.computeVoronoiCells3D(
            window.TMRawLab.state.data.anchors,
            window.TMRawLab.state.bounds && window.TMRawLab.state.bounds['3']
                ? window.TMRawLab.state.bounds['3']
                : bounds3
        );
        const ms = (performance.now() - t0) / 8;
        return {
            count2: cells2.length,
            aHasA: inside(cells2[0], 2, 0), aHasB: inside(cells2[0], 0, 2),
            bHasB: inside(cells2[1], 0, 2),
            euclidA, euclidB,
            bubbleCount: bubbles.length,
            bubbleAFaces: bubbles[0].faces.length, bubbleBFaces: bubbles[1].faces.length,
            maxXa, minXb,
            ms
        };
    }""")
    check("2D Voronoi clipper builds embedding-centered Euclidean cells",
          geometry["count2"] == 2 and geometry["aHasA"] and not geometry["aHasB"]
          and geometry["bHasB"] and geometry["euclidA"] and not geometry["euclidB"],
          str(geometry))
    check("3D Voronoi clipper builds the x=1 bubble with polyhedra",
          geometry["bubbleCount"] == 2 and geometry["bubbleAFaces"] >= 5
          and geometry["bubbleBFaces"] >= 5
          and geometry["maxXa"] <= 1.0001 and geometry["minXb"] >= 0.9999,
          str(geometry))
    check("3D bubble geometry is fast", geometry["ms"] < 250, f"{geometry['ms']:.1f} ms")

    # ── per-layer EOY view exists and renders for each layer ─────
    page.wait_for_function("() => document.querySelectorAll('.tm-layer-eoy-subbox').length > 0", timeout=30000)
    sub_count = page.locator(".tm-layer-eoy-subbox").count()
    check("every layer card gets the EOY residual stream view",
          sub_count == snap["layers"], f"{sub_count} vs {snap['layers']}")
    first_card = page.locator('.tm-layer-card[data-layer-idx="0"]')
    compact = page.evaluate("""() => {
        const card = document.querySelector('.tm-layer-card[data-layer-idx="0"]');
        const preview = card.querySelector('.tm-layer-preview');
        return {
            bodyHidden: card.querySelector('.tm-layer-body').hidden,
            previewHidden: getComputedStyle(preview).display === 'none',
            summary: card.querySelector('.tm-layer-sub').textContent
        };
    }""")
    check("layer cards keep the signal preview and summary visible",
          compact["bodyHidden"] and not compact["previewHidden"]
          and "attention" in compact["summary"].lower() and "residual" in compact["summary"].lower(),
          str(compact))
    head = first_card.locator(".tm-layer-head")
    if first_card.locator(".tm-layer-body").get_attribute("hidden") is not None:
        first_card.locator(".tm-layer-preview").click()
        page.wait_for_timeout(350)
    first_sub = first_card.locator(".tm-layer-eoy-subbox")
    if first_sub.get_attribute("open") is None:
        first_sub.locator("summary").click()
    page.wait_for_timeout(550)
    opened_details = page.evaluate("""() => {
        const card = document.querySelector('.tm-layer-card[data-layer-idx="0"]');
        const subs = Array.from(card.querySelectorAll('.tm-layer-subbox'));
        return {count: subs.length, open: subs.filter(s => s.open).length,
                kinds: subs.map(s => s.getAttribute('data-sub'))};
    }""")
    check("clicking a layer reveals all its visualizations",
          opened_details["count"] >= 5 and opened_details["open"] == opened_details["count"]
          and "attention" in opened_details["kinds"] and "ffn" in opened_details["kinds"]
          and "migration" in opened_details["kinds"] and "residual-eoy" in opened_details["kinds"],
          str(opened_details))
    scroll_selector(page, '.tm-layer-card[data-layer-idx="0"] .tm-layer-eoy-canvas', "center")
    page.wait_for_timeout(550)
    layer_pixels = canvas_pixels(page, '.tm-layer-card[data-layer-idx="0"] .tm-layer-eoy-canvas')
    tab_state = page.evaluate("""() => {
        const card = document.querySelector('.tm-layer-card[data-layer-idx="0"]');
        const tabs = Array.from(card.querySelectorAll('.tm-layer-tabs .tm-layer-tab'));
        const att = card.querySelector('.tm-layer-tab[data-layer-tab="attention"]');
        att.click();
        const visibleAfterAtt = Array.from(card.querySelectorAll('.tm-layer-subbox-stack > .tm-layer-subbox'))
            .filter(s => !s.hidden).map(s => s.getAttribute('data-sub'));
        card.querySelector('.tm-layer-tab[data-layer-tab="all"]').click();
        return {
            count: tabs.length,
            labels: tabs.map(t => t.textContent.trim()),
            visibleAfterAtt,
            allOpenAgain: Array.from(card.querySelectorAll('.tm-layer-subbox-stack > .tm-layer-subbox')).every(s => !s.hidden && s.open)
        };
    }""")
    check("layer explorer tabs focus each visualization group",
          tab_state["count"] >= 7 and tab_state["visibleAfterAtt"] == ["attention"]
          and any("formula" in l.lower() or "formel" in l.lower() for l in tab_state["labels"])
          and any("dense" in l.lower() or "ffn" in l.lower() for l in tab_state["labels"])
          and any("logit" in l.lower() for l in tab_state["labels"])
          and tab_state["allOpenAgain"], str(tab_state))
    nav_state = page.evaluate("""() => {
        const toolbar = document.querySelector('.tm-layer-toolbar');
        if (!toolbar) return null;
        document.querySelector('.tm-layer-nav-next').click();
        return {
            hasPrev: !!toolbar.querySelector('.tm-layer-nav-prev'),
            hasNext: !!toolbar.querySelector('.tm-layer-nav-next'),
            hasDetails: !!toolbar.querySelector('.tm-layer-open-details'),
            pos: toolbar.querySelector('.tm-layer-position') ? toolbar.querySelector('.tm-layer-position').textContent : ''
        };
    }""")
    page.wait_for_timeout(250)
    next_state = page.evaluate("""() => {
        const c0 = document.querySelector('.tm-layer-card[data-layer-idx="0"]');
        const c1 = document.querySelector('.tm-layer-card[data-layer-idx="1"]');
        return {
            firstOpen: c0.classList.contains('is-open'),
            secondOpen: c1.classList.contains('is-open'),
            secondSubs: Array.from(c1.querySelectorAll('.tm-layer-subbox')).every(s => s.open),
            pos: document.querySelector('.tm-layer-position') ? document.querySelector('.tm-layer-position').textContent : ''
        };
    }""")
    page.evaluate("() => document.querySelector('.tm-layer-nav-prev').click()")
    page.wait_for_timeout(220)
    first_again = page.evaluate("""() => document.querySelector(".tm-layer-card[data-layer-idx='0']").classList.contains('is-open')""")
    check("layer explorer has prev/next navigation and open-all-details control",
          bool(nav_state) and nav_state["hasPrev"] and nav_state["hasNext"] and nav_state["hasDetails"]
          and "2" in next_state["pos"] and next_state["secondOpen"] and next_state["secondSubs"]
          and not next_state["firstOpen"] and first_again,
          str({"nav": nav_state, "next": next_state, "firstAgain": first_again}))
    check("layer EOY canvas renders real residuals",
          (not layer_pixels.get("missing")) and layer_pixels["w"] > 200 and layer_pixels["h"] > 150
          and layer_pixels["opaque"] > 1000 and layer_pixels["overflow"] <= 1,
          str(layer_pixels))
    scroll_selector(page, '.tm-layer-card[data-layer-idx="0"] .tm-layer-eoy-canvas', "center")
    lpt0 = canvas_point(page, '.tm-layer-card[data-layer-idx="0"] .tm-layer-eoy-canvas', 1, fixed_layer=1)
    page.mouse.move(lpt0["x"], lpt0["y"])
    page.wait_for_timeout(250)
    check("layer EOY hover shows real token/dimension values",
          "d0" in page.locator('.tm-layer-card[data-layer-idx="0"] .tm-layer-eoy-hover').inner_text())

    # Signal plots sit between the layer cards, as in the shared lesson layout.
    page.wait_for_function("() => document.querySelectorAll('.tm-layer-signal-between').length > 1", timeout=30000)
    sig = page.evaluate("""() => {
        const wraps = Array.from(document.querySelectorAll('.tm-layer-signal-between'));
        const painted = wraps.map(w => {
            const c = w.querySelector('canvas');
            if (!c) return 0;
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let n = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
            return n;
        });
        return {
            wraps: wraps.length,
            labels: wraps.map(w => (w.querySelector('.tm-signal-between-label') || {}).textContent || ''),
            painted,
            inPreviews: document.querySelectorAll('.tm-layer-preview .layer-signal-canvas').length
        };
    }""")
    check("layer signal plots are placed between the layer cards",
          sig["wraps"] == snap["layers"] + 1
          and all("layer" in l.lower() or "schicht" in l.lower() for l in sig["labels"])
          and all(n > 1000 for n in sig["painted"]) and sig["inPreviews"] == 0,
          str(sig)[:220])

    # ── 2D view switch without touching model hyperparameters ───
    model_before = page.evaluate("""() => ({
        dim: document.getElementById('transformer-dimension-model').value,
        heads: document.getElementById('transformer-heads').value,
        lastD: window.last_d_model,
        anchors: window.TMRawLab.state.data.anchors.map(a => a.vec.slice())
    })""")
    scroll_raw(page)
    busy_now = page.evaluate("""() => {
        document.querySelector('#tm-raw-lab [data-raw-set-dim="2"]').click();
        return {hidden: document.getElementById('tm-raw-busy').hidden, text: document.getElementById('tm-raw-busy-text').textContent};
    }""")
    page.wait_for_function("() => window.TMRawLab.debugSnapshot().viewDims === 2", timeout=30000)
    check("switching to 2D shows the spinner/status text", not busy_now["hidden"] and len(busy_now["text"]) > 3, str(busy_now))
    page.wait_for_timeout(500)
    model_after = page.evaluate("""() => ({
        dim: document.getElementById('transformer-dimension-model').value,
        heads: document.getElementById('transformer-heads').value,
        lastD: window.last_d_model,
        anchors: window.TMRawLab.state.data.anchors.map(a => a.vec.slice())
    })""")
    check("2D/3D buttons do not change the model hyperparameters or weights",
          model_after["dim"] == model_before["dim"] and model_after["heads"] == model_before["heads"]
          and model_after["lastD"] == model_before["lastD"]
          and model_after["anchors"] == model_before["anchors"], str(model_before)[:120])
    snap2 = page.evaluate("() => window.TMRawLab.debugSnapshot()")
    check("2D view is the embedding Voronoi in the chosen dimensions",
          snap2["d_model"] == 3 and snap2["viewDims"] == 2 and snap2["projection"] == "voronoi2d"
          and len(snap2["cells"] or []) == len(snap2["anchors"]) and len(snap2["anchors"]) > 0,
          str(snap2)[:180])
    canvas2 = canvas_pixels(page, "#tm-raw-canvas-2d")
    check("2D Voronoi canvas is visible and painted with dimension selectors",
          (not canvas2.get("missing")) and canvas2["w"] > 200 and canvas2["h"] > 300
          and canvas2["opaque"] > 1000 and canvas2["overflow"] <= 1
          and page.evaluate("() => { const s=document.getElementById('tm-raw-dimselect'); return !s.hidden && document.getElementById('tm-raw-dim-x').options.length === 3 && document.getElementById('tm-raw-dim-y').options.length === 3; }"),
          str(canvas2))
    # Choose other dimensions in the 2D view.
    cells_before = page.evaluate("() => JSON.stringify(window.TMRawLab.debugSnapshot().cells)")
    page.evaluate("""() => {
        const y = document.getElementById('tm-raw-dim-y');
        y.value = '2'; y.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    page.wait_for_timeout(450)
    dim_changed = page.evaluate("""() => ({
        dimX: window.TMRawLab.debugSnapshot().dimX,
        dimY: window.TMRawLab.debugSnapshot().dimY,
        cells: JSON.stringify(window.TMRawLab.debugSnapshot().cells),
        cellsCount: (window.TMRawLab.debugSnapshot().cells || []).length,
        anchors: window.TMRawLab.debugSnapshot().anchors.length
    })""")
    check("2D view can choose which model dimensions to display",
          dim_changed["dimX"] == 0 and dim_changed["dimY"] == 2
          and dim_changed["cells"] != cells_before
          and dim_changed["cellsCount"] == dim_changed["anchors"], str(dim_changed)[:200])
    scroll_selector(page, "#tm-raw-canvas-2d", "center")
    box = page.locator("#tm-raw-canvas-2d").bounding_box()
    page.mouse.move(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5)
    page.wait_for_timeout(300)
    hover = page.locator("#tm-raw-readout").inner_text()
    check("pointer readout names the nearest embedding and state update",
          "NEAREST ANCHOR" in hover.upper() and "POINTER" in hover.upper()
          and "RAW" in hover.upper() and "UPDATE ΔH" in hover.upper(), hover[:240])
    # Back to 3D quickly, still without changing the model; spinner covers loading.
    loading3d = page.evaluate("""() => {
        document.querySelector('#tm-raw-lab [data-raw-set-dim="3"]').click();
        const l = document.getElementById('tm-raw-3d-loading');
        return {hidden: l.hidden, text: document.getElementById('tm-raw-3d-loading-text').textContent};
    }""")
    check("the 3D Voronoi bubble plot shows its loading spinner until ready",
          (not loading3d["hidden"]) and len(loading3d["text"]) > 5, str(loading3d))
    page.wait_for_function("() => window.TMRawLab.debugSnapshot().viewDims === 3 && !window.TMRawLab.debugSnapshot().loading3d", timeout=30000)
    page.wait_for_timeout(200)
    check("switching back to 3D is quick and keeps the model",
          page.evaluate("() => ({dim:document.getElementById('transformer-dimension-model').value, view:window.TMRawLab.debugSnapshot().viewDims, proj:window.TMRawLab.debugSnapshot().projection})")
          == {"dim": "3", "view": 3, "proj": "voronoi3d"})

    # ── training changes the live embeddings and Voronoi cells ───
    page.locator('#tm-raw-lab [data-raw-set-dim="2"]').first.click()
    page.wait_for_timeout(300)
    before = page.evaluate("""() => ({
        anchors: window.TMRawLab.debugSnapshot().anchors,
        loss: (window.lossHistory || []).length
    })""")
    page.evaluate("""() => {
        const ep = document.getElementById('train-epochs'); if (ep) ep.value = '8';
        const btn = document.querySelector('.train-btn'); if (btn) btn.click();
    }""")
    page.wait_for_function("() => window.isTraining === true", timeout=60000)
    try:
        page.wait_for_function("() => { const d = window.TMRawLab && window.TMRawLab.state.residualDisplays.residualEoy; const b = document.getElementById('tm-raw-busy'); return !!d && d.duration === 360 && b && !b.hidden && /training/i.test(document.getElementById('tm-raw-busy-text').textContent); }", timeout=30000)
        training_smooth = True
    except Exception:
        training_smooth = False
    check("training uses smooth residual bars and a live spinner status", training_smooth)
    page.wait_for_function("() => (window.lossHistory || []).length >= 8", timeout=120000)
    page.wait_for_function("() => window.isTraining === false", timeout=120000)
    page.wait_for_timeout(800)
    scroll_raw(page)
    page.wait_for_function("() => window.TMRawLab.state.data && window.TMRawLab.state.data.d === 3", timeout=30000)
    page.wait_for_timeout(500)
    after = page.evaluate("""() => ({
        anchors: window.TMRawLab.debugSnapshot().anchors,
        loss: (window.lossHistory || []).length,
        cells: window.TMRawLab.debugSnapshot().cells,
        epochText: document.getElementById('tm-raw-space-label').textContent,
        busyHidden: document.getElementById('tm-raw-busy').hidden
    })""")
    moved = any(abs(a["vec"][i] - b["vec"][i]) > 1e-6
                for a, b in zip(before["anchors"], after["anchors"]) for i in range(2))
    check("training adds epochs and moves the real embeddings",
          after["loss"] > before["loss"] and moved, str(after)[:220])
    check("Voronoi cells rebuild from the trained embeddings and spinner stops",
          after["cells"] is not None and len(after["cells"]) == len(after["anchors"])
          and "epoch" in after["epochText"].lower() and after["busyHidden"], str(after)[:220])

    # ── d_model=2: 2D Voronoi only; 3D button disabled ───────────
    set_config(page, 2, 1)
    page.wait_for_function("() => window.TMRawLab.state.data && window.TMRawLab.state.data.d === 2", timeout=120000)
    page.wait_for_timeout(600)
    d2 = page.evaluate("""() => ({
        view: window.TMRawLab.debugSnapshot().viewDims,
        selectDisabled: document.getElementById('tm-raw-dim-x').disabled,
        options: document.getElementById('tm-raw-dim-x').options.length,
        btn3Disabled: document.querySelector('[data-raw-set-dim="3"]').disabled,
        hidden: document.getElementById('tm-raw-lab').hidden,
        cells: (window.TMRawLab.debugSnapshot().cells || []).length,
        anchors: window.TMRawLab.debugSnapshot().anchors.length
    })""")
    check("d_model=2 shows 2D embedding Voronoi and disables 3D",
          d2["view"] == 2 and d2["selectDisabled"] and d2["options"] == 2
          and d2["btn3Disabled"] and not d2["hidden"]
          and d2["cells"] == d2["anchors"], str(d2))

    # ── EOY residual stream panel (all layers + music) ───────────
    open_residual_overview(page)
    page.wait_for_timeout(350)
    page.evaluate("() => document.getElementById('tm-residual-music').scrollIntoView({block: 'start', behavior: 'instant'})")
    page.wait_for_timeout(150)
    analysis = page.evaluate("""() => {
        const det = document.getElementById('tm-residual-analysis');
        return {exists: !!det, open: !!(det && det.open), summary: det && det.querySelector('summary') ? det.querySelector('summary').textContent : ''};
    }""")
    check("advanced residual analysis starts collapsed",
          analysis["exists"] and not analysis["open"] and "analyse" in analysis["summary"].lower(),
          str(analysis))
    page.locator("#tm-residual-analysis > summary").click()
    page.wait_for_timeout(150)
    resmat = page.evaluate("""() => {
        const T = window.TMRawLab;
        const d = T.state.data;
        const m = T.residualMatrices(d, d.L, 'both', false);
        return {
            tokens: m.cur.length, dims: m.cur[0] ? m.cur[0].length : 0,
            dataTokens: d.tokens.length, dataDims: d.d,
            display: T.debugSnapshot().residualDisplay
        };
    }""")
    check("residual plot contains every token in every chosen dimension",
          resmat["tokens"] == resmat["dataTokens"] and resmat["dims"] == resmat["dataDims"]
          and resmat["display"] and resmat["display"]["tokens"] == resmat["dataTokens"]
          and resmat["display"]["dims"] == resmat["dataDims"], str(resmat)[:220])
    anim = page.evaluate("""() => {
        const before = window.TMRawLab.state.residualDisplays.residualEoy.start;
        const btn = document.querySelector('#tm-residual-layer-profile [data-residual-layer="3"]');
        btn.click();
        const d = window.TMRawLab.state.residualDisplays.residualEoy;
        return {before, start: d.start, duration: d.duration, raf: d.raf, layer: window.TMRawLab.state.layer};
    }""")
    check("layer changes animate smoothly instead of snapping",
          anim["layer"] == 3 and anim["start"] > anim["before"]
          and anim["duration"] >= 200 and anim["raf"] > 0,
          str(anim))
    page.wait_for_timeout(420)
    check("smooth transition settles", page.evaluate("() => !window.TMRawLab.state.residualDisplays.residualEoy.raf"))
    page.locator('#tm-residual-layer-profile [data-residual-layer="4"]').click()
    page.wait_for_timeout(320)
    eoy = page.evaluate("""() => ({
        profile: document.querySelectorAll('#tm-residual-layer-profile [data-residual-layer]').length,
        lens: document.querySelectorAll('#tm-residual-lens [data-residual-layer]').length,
        layerMax: document.getElementById('tm-residual-layer-range').max,
        layers: window.TMRawLab.state.data.L
    })""")
    check("residual panel lists every layer in profile and logit lens",
          eoy["profile"] == eoy["layers"] + 1 and eoy["lens"] == eoy["layers"]
          and eoy["layerMax"] == str(eoy["layers"]), str(eoy))

    # Source modes and differences toggle.
    page.locator('[data-residual-source="attn"]').click()
    page.wait_for_timeout(250)
    attn_state = page.evaluate("() => ({source: window.TMRawLab.state.source, diffDisabled: document.getElementById('tm-residual-diff').disabled})")
    check("Attention mode switches source and disables the residual-only diff box",
          attn_state["source"] == "attn" and attn_state["diffDisabled"], str(attn_state))
    page.locator('[data-residual-source="ffn"]').click()
    page.wait_for_timeout(200)
    check("FFN mode switches source", page.evaluate("() => window.TMRawLab.state.source") == "ffn")
    page.locator('[data-residual-source="both"]').click()
    page.wait_for_timeout(300)

    # Layer selection via profile + lens + range.
    page.locator('#tm-residual-layer-profile [data-residual-layer="2"]').click()
    page.wait_for_timeout(200)
    check("layer profile selects a layer and syncs the range",
          page.evaluate("() => window.TMRawLab.state.layer") == 2
          and page.locator("#tm-residual-layer-range").input_value() == "2")
    page.locator('#tm-residual-lens [data-residual-layer="1"]').click()
    page.wait_for_timeout(200)
    check("logit-lens chip selects a layer",
          page.evaluate("() => window.TMRawLab.state.layer") == 1)
    page.locator("#tm-residual-diff").check()
    page.wait_for_timeout(300)
    check("diff-only toggle switches to per-layer updates",
          page.evaluate("() => window.TMRawLab.state.diffOnly") is True
          and page.locator("#tm-residual-eoy-readout").inner_text() != "")
    page.locator("#tm-residual-diff").uncheck()
    page.wait_for_timeout(250)

    # Hover + click row on the residual canvas (click starts the melody).
    scroll_selector(page, "#tm-residual-eoy-canvas", "center")
    pt = canvas_point(page, "#tm-residual-eoy-canvas", 2)
    page.mouse.move(pt["x"], pt["y"])
    page.wait_for_timeout(250)
    hover_txt = page.locator("#tm-residual-eoy-hover").inner_text()
    check("residual canvas hover reports a real token, dimension and values",
          "d" in hover_txt and "value" in hover_txt and "prev" in hover_txt, hover_txt)
    row_target = 2
    page.mouse.click(pt["x"], pt["y"])
    page.wait_for_function("() => !!window.TMRawLab.state.music.playing", timeout=10000)
    page.wait_for_timeout(550)
    play_state = page.evaluate("""() => ({
        selected: window.TMRawLab.state.selectedToken,
        layer: window.TMRawLab.state.layer,
        playing: !!window.TMRawLab.state.music.playing,
        status: document.getElementById('tm-music-status').textContent
    })""")
    check("clicking a token row selects it, plays, and moves the layer cursor",
          play_state["selected"] == row_target and play_state["playing"]
          and play_state["layer"] >= 1 and "playing" in play_state["status"].lower(),
          str(play_state))
    page.locator("#tm-music-stop").click()
    page.wait_for_timeout(250)
    check("stop ends playback", not page.evaluate("() => !!window.TMRawLab.state.music.playing"))

    # Music payloads are real, deterministic, and source/token dependent.
    music = page.evaluate("""() => {
        const T = window.TMRawLab;
        const p = T.buildMusicPayload(2, {source: 'both', layerMs: 400});
        const again = T.buildMusicPayload(2, {source: 'both', layerMs: 400});
        const attn = T.buildMusicPayload(2, {source: 'attn', layerMs: 400});
        const other = T.buildMusicPayload(5, {source: 'both', layerMs: 400});
        let peak = 0, repeat = 0, diffSource = 0, diffToken = 0;
        for (let i = 0; i < p.left.length; i++) {
            peak = Math.max(peak, Math.abs(p.left[i]), Math.abs(p.right[i]));
            repeat = Math.max(repeat, Math.abs(p.left[i] - again.left[i]));
            diffSource = Math.max(diffSource, Math.abs(p.left[i] - attn.left[i]));
            diffToken = Math.max(diffToken, Math.abs(p.left[i] - other.left[i]));
        }
        return {
            layers: p.layers.length, traceLayers: (window.__tmLayerTrace || []).length,
            samples: p.left.length, expected: Math.round(44100 * 0.4) * p.layers.length,
            duration: p.durationSec, peak, repeat, diffSource, diffToken,
            topWords: p.layers.map(l => l.topWord),
            norms: p.layers.map(l => l.updateNorm),
            semis: p.layers.map(l => l.semitone)
        };
    }""")
    check("music has one note per real layer and the right length",
          music["layers"] == music["traceLayers"] and music["layers"] > 0
          and music["samples"] == music["expected"]
          and abs(music["duration"] - music["layers"] * 0.4) < 0.05, str(music)[:220])
    check("music is non-silent, deterministic, and driven by the model",
          music["peak"] > 0.05 and music["repeat"] < 1e-9
          and music["diffSource"] > 1e-6 and music["diffToken"] > 1e-6
          and all(isinstance(n, (int, float)) and n >= 0 for n in music["norms"])
          and all(isinstance(s, (int, float)) for s in music["semis"])
          and all(isinstance(w, str) for w in music["topWords"]), str(music)[:240])

    # Click inside a per-layer residual view selects and starts playback too.
    scroll_raw(page)
    page.wait_for_function("() => document.querySelectorAll('.tm-layer-eoy-subbox').length > 0", timeout=30000)
    card1 = page.locator('.tm-layer-card[data-layer-idx="1"]')
    if card1.locator(".tm-layer-body").get_attribute("hidden") is not None:
        card1.locator(".tm-layer-head").click()
        page.wait_for_timeout(300)
    sub1 = card1.locator(".tm-layer-eoy-subbox")
    if sub1.get_attribute("open") is None:
        sub1.locator("summary").click()
    page.wait_for_timeout(550)
    scroll_selector(page, '.tm-layer-card[data-layer-idx="1"] .tm-layer-eoy-canvas', "center")
    lpt = canvas_point(page, '.tm-layer-card[data-layer-idx="1"] .tm-layer-eoy-canvas', 3, fixed_layer=2)
    page.mouse.click(lpt["x"], lpt["y"])
    try:
        page.wait_for_function("() => !!window.TMRawLab.state.music.playing", timeout=15000)
        played_per_layer = True
    except Exception:
        played_per_layer = False
    page.wait_for_timeout(250)
    layer_play = page.evaluate("() => ({selected: window.TMRawLab.state.selectedToken, layer: window.TMRawLab.state.layer, playing: !!window.TMRawLab.state.music.playing, status: document.getElementById('tm-music-status').textContent})")
    check("per-layer EOY row click selects the token and plays its melody",
          played_per_layer and layer_play["selected"] == 3 and layer_play["playing"]
          and "playing" in layer_play["status"].lower(), str(layer_play))
    page.locator("#tm-music-stop").click()
    page.wait_for_timeout(200)

    # ── d_model > 3: raw Voronoi stays visible with selectable 3D axes ──
    set_config(page, 4, 1)
    page.wait_for_function("() => window.TMRawLab.state.data && window.TMRawLab.state.data.d === 4", timeout=120000)
    page.wait_for_function("() => !window.TMRawLab.debugSnapshot().loading3d", timeout=30000)
    page.wait_for_timeout(650)
    scroll_raw(page)
    snap4 = page.evaluate("() => window.TMRawLab.debugSnapshot()")
    four = page.evaluate("""() => {
        const lab = document.getElementById('tm-raw-lab');
        const p3 = document.getElementById('tm-raw-plot-3d');
        return {
            hidden: lab.hidden,
            rects: lab.getClientRects().length,
            p3: p3.layout ? (p3.layout.title ? p3.layout.title.text : '') : '',
            dimSelectHidden: document.getElementById('tm-raw-dimselect').hidden,
            zLabelHidden: document.getElementById('tm-raw-dim-z-label').hidden,
            zOptions: document.getElementById('tm-raw-dim-z').options.length,
            subboxes: window.TMRawLab.debugSnapshot().layerEoySubboxes,
            music: !!window.TMRawLab.buildMusicPayload(0, {source: 'both', layerMs: 250})
        };
    }""")
    check("d_model=4 shows the raw Voronoi space with selectable 3D dimensions",
          snap4["d_model"] == 4 and snap4["viewDims"] == 3 and snap4["rawHidden"] is False
          and (not four["hidden"]) and four["rects"] > 0
          and (not four["dimSelectHidden"]) and (not four["zLabelHidden"])
          and four["zOptions"] == 4 and "pca" not in four["p3"].lower(),
          str(four)[:220])
    check("4D still keeps layer EOY canvases and residual music",
          four["subboxes"] == snap4["layers"] and four["music"]
          and page.locator("#tm-residual-eoy-canvas").count() == 1)
    page.evaluate("""() => {
        const z = document.getElementById('tm-raw-dim-z');
        z.value = '3'; z.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    page.wait_for_function("() => window.TMRawLab.debugSnapshot().dimZ === 3 && !window.TMRawLab.debugSnapshot().loading3d", timeout=30000)
    dims4 = page.evaluate("""() => {
        const host = document.getElementById('tm-raw-plot-3d');
        const axes = host.layout && host.layout.scene ? host.layout.scene : {};
        return {
            snap: window.TMRawLab.debugSnapshot(),
            xt: axes.xaxis && axes.xaxis.title ? axes.xaxis.title.text : '',
            yt: axes.yaxis && axes.yaxis.title ? axes.yaxis.title.text : '',
            zt: axes.zaxis && axes.zaxis.title ? axes.zaxis.title.text : ''
        };
    }""")
    check("3D view can choose which model dimensions to display",
          dims4["snap"]["dimX"] == 0 and dims4["snap"]["dimY"] == 1 and dims4["snap"]["dimZ"] == 3
          and "d3" in dims4["zt"].lower() and "d0" in dims4["xt"].lower(),
          str(dims4)[:220])

    set_config(page, 10, 1)
    page.wait_for_function("() => window.TMRawLab.state.data && window.TMRawLab.state.data.d === 10", timeout=120000)
    page.wait_for_function("() => !window.TMRawLab.debugSnapshot().loading3d", timeout=30000)
    page.wait_for_timeout(650)
    scroll_raw(page)
    snap10 = page.evaluate("() => window.TMRawLab.debugSnapshot()")
    ten = page.evaluate("""() => ({
        hidden: document.getElementById('tm-raw-lab').hidden,
        rects: document.getElementById('tm-raw-lab').getClientRects().length,
        dimSelectHidden: document.getElementById('tm-raw-dimselect').hidden,
        xOptions: document.getElementById('tm-raw-dim-x').options.length,
        yOptions: document.getElementById('tm-raw-dim-y').options.length,
        zOptions: document.getElementById('tm-raw-dim-z').options.length,
        musicOverflow: document.getElementById('tm-residual-music').scrollWidth - document.getElementById('tm-residual-music').clientWidth
    })""")
    check("d_model=10 keeps the raw Voronoi visible with all axis choices and the column clean",
          snap10["d_model"] == 10 and snap10["rawHidden"] is False
          and (not ten["hidden"]) and ten["rects"] > 0 and (not ten["dimSelectHidden"])
          and ten["xOptions"] == 10 and ten["yOptions"] == 10 and ten["zOptions"] == 10
          and ten["musicOverflow"] <= 1,
          str(ten)[:220])

    # ── global open-all-details toggle ───────────────────────────
    details_toggle = page.evaluate("""async () => {
        const btn = document.querySelector('.tm-layer-open-details');
        if (!btn) return null;
        btn.click();
        await new Promise(r => setTimeout(r, 250));
        const cards = Array.from(document.querySelectorAll('.tm-layer-card'));
        const opened = cards.filter(c => {
            const body = c.querySelector('.tm-layer-body');
            const subs = Array.from(c.querySelectorAll('.tm-layer-subbox'));
            return body && !body.hidden && subs.length && subs.every(s => s.open && !s.hidden);
        }).length;
        const pressed = btn.getAttribute('aria-pressed');
        btn.click();
        return {cards: cards.length, opened, pressed};
    }""")
    check("open-all-details toggle opens every layer with all visualizations",
          bool(details_toggle) and details_toggle["cards"] > 0
          and details_toggle["opened"] == details_toggle["cards"]
          and details_toggle["pressed"] == "true", str(details_toggle))

    # ── core-path / deep-dive navigation ─────────────────────────
    page.wait_for_function("() => !!document.querySelector('#tm-deepdive-nav .tm-deepdive-chip')", timeout=30000)
    deep = page.evaluate("""() => {
        const nav = document.getElementById('tm-deepdive-nav');
        const chips = Array.from(nav.querySelectorAll('.tm-deepdive-chip'));
        const toggle = nav.querySelector('.tm-core-path-toggle');
        const target = chips.length ? chips[0] : null;
        const title = target ? target.textContent : '';
        if (target) target.click();
        toggle.click();
        const contents = document.getElementById('contents');
        const hiddenByCore = contents.classList.contains('tm-core-path')
            && Array.from(document.querySelectorAll('.optional.tm-deepdive-block'))
                .every(b => getComputedStyle(b).display === 'none');
        toggle.click();
        return {
            chips: chips.length,
            toggle: !!toggle,
            title,
            hiddenByCore,
            restored: !contents.classList.contains('tm-core-path')
        };
    }""")
    check("core-path mode hides deep dives and chips restore them",
          deep["chips"] >= 8 and deep["toggle"] and deep["hiddenByCore"] and deep["restored"],
          str(deep))
    page.wait_for_timeout(250)
    check("deep-dive chip opens its optional section",
          page.evaluate("""() => {
              const blocks = Array.from(document.querySelectorAll('.optional.tm-deepdive-block'));
              return blocks.some(b => {
                  const h = b.querySelector('.optional-header');
                  const c = b.querySelector('.optional-content');
                  return h && h.getAttribute('aria-expanded') === 'true' && c && c.style.display !== 'none';
              });
          }"""))

    # Narrow viewport and dark theme keep the layout clean and alive.
    page.set_viewport_size({"width": 1024, "height": 900})
    page.wait_for_timeout(450)
    scroll_raw(page)
    narrow = page.evaluate("""() => {
        const el = document.getElementById('tm-raw-lab');
        const res = document.getElementById('tm-residual-music');
        return {lab: el.scrollWidth - el.clientWidth, res: res.scrollWidth - res.clientWidth};
    }""")
    check("raw + residual panels fit at 1024px", narrow["lab"] <= 1 and narrow["res"] <= 1, str(narrow))
    page.set_viewport_size({"width": 1400, "height": 1000})
    was_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
    page.evaluate("() => { if (typeof toggleTheme === 'function') toggleTheme(); }")
    page.wait_for_timeout(450)
    scroll_raw(page)
    dark_now = page.evaluate("() => document.documentElement.classList.contains('dark')")
    theme_pixels = canvas_pixels(page, "#tm-residual-eoy-canvas")
    check("theme toggle redraws the residual view without errors",
          dark_now != was_dark and theme_pixels["opaque"] > 1000, str(theme_pixels))
    page.evaluate("() => { if (typeof toggleTheme === 'function') toggleTheme(); }")
    page.wait_for_timeout(250)

    check("no console/page errors", not errors, " | ".join(errors[:5]))


def main() -> None:
    source_checks()
    ensure_chromium()
    port = free_port()
    server = serve(port)
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            page = browser.new_page(viewport={"width": 1400, "height": 1000})
            page_checks(page, f"http://127.0.0.1:{port}")
            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except Exception:
            server.kill()
    passed = sum(1 for _, ok, _ in CASES if ok)
    print(f"\n{passed}/{len(CASES)} checks passed")
    if passed != len(CASES):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
