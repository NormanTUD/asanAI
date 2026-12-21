#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "playwright>=1.40",
# ]
# ///
"""Performance regression test for the transformer lesson.

Guards the load path and the main interactive views against regressions that
would make the page feel stuck:

  * initial navigation, DOMContentLoaded and load stay bounded,
  * the lazy step bundle, layer cards and raw-space data arrive promptly,
  * no single main-thread long task blocks the page for seconds,
  * opening a layer card and switching 2D/3D Voronoi do not freeze the UI,
  * the idle page keeps painting and does not leave a runaway timer.

Run from the repository root:
    uv run blog/tests/transformer_performance_test.py
"""

from __future__ import annotations

import json
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BLOG = ROOT / "blog"
if not (BLOG / "transformer.php").exists():
    BLOG = Path(__file__).resolve().parents[1]
    ROOT = BLOG.parent

CASES: list[tuple[str, bool, str]] = []
METRICS: dict[str, float | int] = {}


def check(name: str, ok: bool, detail: str = "") -> None:
    CASES.append((name, bool(ok), detail))
    print(("  PASS  " if ok else "  FAIL  ") + name + (f" — {detail}" if detail and not ok else ""))


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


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
    return subprocess.Popen(
        [php, "-S", f"127.0.0.1:{port}", "-t", str(BLOG)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def wait_seconds(page, condition: str, timeout: int) -> tuple[bool, float]:
    start = time.monotonic()
    try:
        page.wait_for_function(condition, timeout=timeout)
        return True, time.monotonic() - start
    except Exception:
        return False, time.monotonic() - start


def page_checks(page, base_url: str) -> None:
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)

    page.add_init_script(
        """
        window.__tmLt = [];
        try {
            new PerformanceObserver(function (list) {
                for (const e of list.getEntries()) {
                    window.__tmLt.push({start: Math.round(e.startTime), dur: Math.round(e.duration)});
                }
            }).observe({entryTypes: ['longtask']});
        } catch (e) { /* longtask unsupported: other budgets still apply */ }
        """
    )

    t0 = time.monotonic()
    page.goto(base_url + "/transformer.php", wait_until="commit", timeout=120000)
    nav_ok, dcl_wait = wait_seconds(page, 'document.readyState !== "loading"', 120000)
    check("initial document reaches DOMContentLoaded", nav_ok, f"{dcl_wait:.2f}s")
    load_ok, load_wait = wait_seconds(page, 'document.readyState === "complete"', 120000)
    check("initial page reaches window load", load_ok, f"{load_wait:.2f}s")

    ready_ok, ready_wait = wait_seconds(
        page, 'document.documentElement.classList.contains("is-ready")', 120000
    )
    is_ready_s = time.monotonic() - t0
    METRICS["is_ready_s"] = round(is_ready_s, 2)
    check("page becomes visible promptly", ready_ok and is_ready_s < 30.0, f"{is_ready_s:.2f}s")
    nav = page.evaluate(
        """() => {
            const n = performance.getEntriesByType('navigation')[0] || {};
            return {dcl: n.domContentLoadedEventEnd || 0, load: n.loadEventEnd || 0};
        }"""
    )
    METRICS["dcl_ms"] = round(nav["dcl"])
    METRICS["load_ms"] = round(nav["load"])
    check("navigation timings stay within budget",
          nav["dcl"] < 10000 and nav["load"] < 15000,
          f"domContentLoaded={nav['dcl']:.0f}ms load={nav['load']:.0f}ms")

    page.evaluate("() => document.getElementById('transformer-step-visuals').scrollIntoView()")
    deps_ok, deps_wait = wait_seconds(page, "window.__tmStepDepsReady === true", 90000)
    METRICS["step_deps_s"] = round(deps_wait, 2)
    check("lazy step bundle initializes", deps_ok and deps_wait < 15.0, f"{deps_wait:.2f}s")
    cards_ok, cards_wait = wait_seconds(page, "!!document.querySelector('.tm-layer-card')", 60000)
    METRICS["layer_cards_s"] = round(cards_wait, 2)
    check("layer cards appear after the bundle", cards_ok and cards_wait < 8.0, f"{cards_wait:.2f}s")

    page.locator("#tm-raw-lab").scroll_into_view_if_needed()
    raw_ok, raw_wait = wait_seconds(
        page, "!!(window.TMRawLab && window.TMRawLab.state.data)", 60000
    )
    METRICS["raw_data_s"] = round(raw_wait, 2)
    check("raw Voronoi data loads when scrolled near", raw_ok and raw_wait < 10.0, f"{raw_wait:.2f}s")

    page.wait_for_timeout(1200)
    longtasks = page.evaluate(
        """() => {
            const lt = window.__tmLt || [];
            return {
                count: lt.length,
                total: lt.reduce((a, b) => a + b.dur, 0),
                max: lt.reduce((a, b) => Math.max(a, b.dur), 0),
                top: lt.slice().sort((a, b) => b.dur - a.dur).slice(0, 5)
            };
        }"""
    )
    METRICS["longtask_max_ms"] = longtasks["max"]
    METRICS["longtask_total_ms"] = longtasks["total"]
    check("no single long task blocks the main thread for seconds",
          longtasks["max"] < 8000, json.dumps(longtasks)[:260])
    check("total blocking time during load stays bounded",
          longtasks["total"] < 60000, json.dumps(longtasks)[:260])

    # Direct in-page clicks measure the app handler, not Playwright actionability.
    page.evaluate("() => document.querySelector('.tm-layer-card[data-layer-idx=\"0\"]').scrollIntoView({block: 'center'})")
    page.wait_for_timeout(250)
    layer_timing = page.evaluate(
        """async () => {
            const card = document.querySelector('.tm-layer-card[data-layer-idx="0"]');
            const head = card.querySelector('.tm-layer-head');
            const waitFrames = () => new Promise(resolve =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const t0 = performance.now();
            head.click();
            const sync = performance.now() - t0;
            await waitFrames();
            const settled = performance.now() - t0;
            const open = !card.querySelector('.tm-layer-body').hidden;
            // Let the detail plots scheduled by opening finish before timing
            // an unrelated close action.
            await new Promise(resolve => setTimeout(resolve, 1200));
            const t1 = performance.now();
            head.click();
            const closeSync = performance.now() - t1;
            await waitFrames();
            const closeSettled = performance.now() - t1;
            return {sync, settled, closeSync, closeSettled, open};
        }"""
    )
    check("opening a layer card does not freeze the UI",
          layer_timing["open"] and layer_timing["sync"] < 2000
          and layer_timing["settled"] < 4000,
          json.dumps(layer_timing))
    check("closing a layer card does not freeze the UI",
          layer_timing["closeSync"] < 1500 and layer_timing["closeSettled"] < 3000,
          json.dumps(layer_timing))

    page.locator("#tm-raw-lab").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    switch_2d = page.evaluate(
        """async () => {
            const waitFrames = () => new Promise(resolve =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const btn = document.querySelector('#tm-raw-lab [data-raw-set-dim="2"]');
            const t0 = performance.now();
            btn.click();
            const sync = performance.now() - t0;
            await waitFrames();
            await new Promise(resolve => setTimeout(resolve, 120));
            const settled = performance.now() - t0;
            return {sync, settled, view: window.TMRawLab.debugSnapshot().viewDims};
        }"""
    )
    check("switching to 2D Voronoi stays responsive",
          switch_2d["view"] == 2 and switch_2d["sync"] < 2000 and switch_2d["settled"] < 4000,
          json.dumps(switch_2d))

    switch_3d = page.evaluate(
        """async () => {
            const btn = document.querySelector('#tm-raw-lab [data-raw-set-dim="3"]');
            const t0 = performance.now();
            btn.click();
            const sync = performance.now() - t0;
            while (performance.now() - t0 < 15000) {
                await new Promise(resolve => setTimeout(resolve, 50));
                const snap = window.TMRawLab.debugSnapshot();
                if (snap.viewDims === 3 && !snap.loading3d) break;
            }
            return {
                sync,
                settled: performance.now() - t0,
                view: window.TMRawLab.debugSnapshot().viewDims,
                loading: window.TMRawLab.debugSnapshot().loading3d
            };
        }"""
    )
    check("switching back to 3D bubbles settles promptly",
          switch_3d["view"] == 3 and not switch_3d["loading"]
          and switch_3d["sync"] < 2000 and switch_3d["settled"] < 6000,
          json.dumps(switch_3d))

    # Idle heartbeat: a runaway interval or synchronous watcher would leave gaps.
    heartbeat = page.evaluate(
        """() => new Promise(resolve => {
            const gaps = [];
            let last = performance.now();
            let ticks = 0;
            const timer = setInterval(() => {
                const now = performance.now();
                gaps.push(now - last);
                last = now;
                ticks += 1;
                if (ticks >= 15) {
                    clearInterval(timer);
                    resolve({max: Math.max(...gaps), avg: gaps.reduce((a, b) => a + b, 0) / gaps.length});
                }
            }, 40);
        })"""
    )
    METRICS["idle_max_ms"] = round(heartbeat["max"], 1)
    METRICS["idle_avg_ms"] = round(heartbeat["avg"], 1)
    check("idle page keeps its event loop responsive",
          heartbeat["max"] < 800 and heartbeat["avg"] < 300, json.dumps(heartbeat))

    check("no console/page errors during load or interaction", not errors, "; ".join(errors[:3]))


def main() -> None:
    port = free_port()
    server = serve(port)
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            page = browser.new_page(viewport={"width": 1400, "height": 1000})
            page.set_default_timeout(60000)
            page_checks(page, f"http://127.0.0.1:{port}")
            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except Exception:
            server.kill()

    passed = sum(1 for _, ok, _ in CASES if ok)
    failed = len(CASES) - passed
    print("\nTimings: " + json.dumps(METRICS))
    print(f"{passed}/{len(CASES)} checks passed")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
