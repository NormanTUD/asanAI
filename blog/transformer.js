"use strict";

var _TM_WHY = {
	"attn-pre-ln": {
		de: "<b>Intuition:</b> Jedes Token vor den Q/K/V-Projektionen auf eine vergleichbare Skala bringen. <b>Grenze der Intuition:</b> Das gilt pro Token; es bezieht Tokens nicht aufeinander und hält den Residual-Stream selbst nicht normiert.",
		en: "<b>Intuition:</b> normalize each token to a comparable scale before the Q/K/V projections. <b>Limit of this intuition:</b> it is per token; it does not relate tokens, and it does not keep the residual stream itself normalized."
	},
	"attn-residual": {
		de: "<b>Intuition:</b> $x \\leftarrow x + \\mathrm{Attn}(\\mathrm{Norm}(x))$: den Vorschlag addieren, den alten Vektor behalten. <b>Grenze der Intuition:</b> Addieren ist keine Auswahl; auch unpassende Heads schreiben in denselben Vektor, und Beiträge überlagern sich.",
		en: "<b>Intuition:</b> $x \\leftarrow x + \\mathrm{Attn}(\\mathrm{Norm}(x))$: add the proposal, keep the old vector. <b>Limit of this intuition:</b> addition is not selection; unrelated heads still write into the same vector, and contributions superpose."
	},
	"ffn-pre-ln": {
		de: "<b>Intuition:</b> Die Eingabe des FFN-Zweigs normalisieren, damit ihre Skala stabil ist. <b>Grenze der Intuition:</b> Der Residual-Stream kann weiter wachsen; sehr tiefe Pre-LN-Modelle brauchen meist eine finale LayerNorm.",
		en: "<b>Intuition:</b> normalize the branch input before the FFN so its scale is stable. <b>Limit of this intuition:</b> the residual stream can still grow; very deep pre-LN models usually need a final LayerNorm."
	},
	"ffn-expansion": {
		de: "<b>Intuition:</b> $h = \\mathrm{GELU}(W_1 x + b_1)$: Merkmale pro Token bilden; GELU lässt kleine negative Werte leben. <b>Grenze der Intuition:</b> Das FFN mischt keine Positionen; es transformiert nur, was Attention geliefert hat.",
		en: "<b>Intuition:</b> $h = \\mathrm{GELU}(W_1 x + b_1)$: build features per token; GELU keeps small negatives. <b>Limit of this intuition:</b> the FFN cannot mix positions; it only transforms what attention delivered."
	},
	"ffn-compression": {
		de: "<b>Intuition:</b> $y = W_2 h + b_2$: zurück auf $d_{\\mathrm{model}}$ projizieren, damit das Residual-Add passt. <b>Grenze der Intuition:</b> Das Update hat begrenzten Rang; vieles aus der Expansion wird verworfen.",
		en: "<b>Intuition:</b> $y = W_2 h + b_2$: project back to $d_{\\mathrm{model}}$ so the residual add works. <b>Limit of this intuition:</b> the update is rank-limited; much of the expansion is discarded."
	},
	"ffn-residual": {
		de: "<b>Intuition:</b> $x \\leftarrow x + \\mathrm{FFN}(\\mathrm{Norm}(x))$: den Stream verfeinern, den ursprünglichen Token behalten. <b>Grenze der Intuition:</b> Der Stream ist eine Summe; viele Schichten überlagern sich und können stören.",
		en: "<b>Intuition:</b> $x \\leftarrow x + \\mathrm{FFN}(\\mathrm{Norm}(x))$: refine the stream, keep the original token. <b>Limit of this intuition:</b> the stream is a sum; many layers superpose and can interfere."
	}
};
function _tmStepWhy(kind) {
	var de = !!(window.TM && TM.lang && TM.lang() === "de");
	var entry = _TM_WHY[kind] || { de: "", en: "" };
	return '<p class="tm-step-why">' + (de ? entry.de : entry.en) + '</p>';
}

/* Feed-forward nonlinearities. GELU is the demo default; ReLU is the
   original choice; SiLU and SwiGLU dominate modern open-weight models.
   SwiGLU needs a second projection (Wg) and is handled as a gated variant. */
var TM_ACTIVATIONS = {
	gelu:   { label: "GELU", latex: "\\mathrm{GELU}", html: "GELU" },
	relu:   { label: "ReLU", latex: "\\mathrm{ReLU}", html: "ReLU" },
	silu:   { label: "SiLU / Swish", latex: "\\mathrm{SiLU}", html: "SiLU" },
	tanh:   { label: "Tanh", latex: "\\tanh", html: "tanh" },
	swiglu: { label: "SwiGLU", latex: "\\mathrm{SwiGLU}", html: "SwiGLU" }
};
window.tmActivation = window.tmActivation || "gelu";
function tmActivationKind() {
	var kind = window.tmActivation || "gelu";
	return TM_ACTIVATIONS[kind] ? kind : "gelu";
}
function tmActivationInfo(kind) {
	return TM_ACTIVATIONS[kind || tmActivationKind()] || TM_ACTIVATIONS.gelu;
}
function tmActivationLabel(kind) { return tmActivationInfo(kind).label; }
function tmActivationLatex(kind) { return tmActivationInfo(kind).latex; }
function tmActivationIsGated(kind) { return (kind || tmActivationKind()) === "swiglu"; }
function tmFfnExpansionAbstractTex() {
	var kind = tmActivationKind();
	if (tmActivationIsGated(kind)) {
		return "\\text{out}_{L1}=\\operatorname{SiLU}(\\text{Norm}(h_1)W_1+b_1)\\odot(\\text{Norm}(h_1)W_g+b_g)";
	}
	return "\\text{out}_{L1}=" + tmActivationLatex(kind) + "(\\text{Norm}(h_1)W_1+b_1)";
}
function tmFfnPrelnAbstractTex() {
	return "\\text{Norm}(h_1)=\\gamma_2\\odot\\frac{h_1-\\mu}{\\sqrt{\\sigma^2+\\epsilon}}+\\beta_2";
}
function tmFfnCompressAbstractTex() {
	return "\\text{out}_{FFN}=\\text{out}_{L1}W_2+b_2";
}


/*
If you see stuff jumping around, try setting "overflow-anchor: none" to that element.
*/

window._trajectoryVfEnabled = false;
window.tlabVisualizationMode = 'train';
window._cachedFinalProjection = null;
window._activeUnifiedLayerIdx = 0;
window.isTraining = false;
window.tmInitializer = 'xavier';
window._paramBreakdownOpen = false;
window._paramBreakdownRendered = false;
const widthEmbeddingInit = 5;
const nr_fixed = 4;
const posEmbedScalar = 1;
let trainingDebounceTimer;
const epsilon = 1e-6;
function _tmHoverlabel() {
	const dark = !!(window.__MN_DARK && window.__MN_DARK.isDark && window.__MN_DARK.isDark());
	return {
		bgcolor: (typeof cssVar === "function" ? cssVar("--mn-surface") : "") || (dark ? "#0f172a" : "#ffffff"),
		bordercolor: (typeof cssVar === "function" ? cssVar("--mn-border") : "") || (dark ? "#475569" : "#cbd5e1"),
		font: {
			color: (typeof cssVar === "function" ? cssVar("--mn-text") : "") || (dark ? "#e2e8f0" : "#0f172a"),
			size: 12
		}
	};
}
const attentionRenderRegistry = new Map();
const positionalShiftRegistry = new Map();
const embeddingRenderRegistry = new Map();
const trajectoryRenderRegistry = new Map();
const multiLayerAttentionRegistry = new Map();
const transformerLabVisMigrationDataRegistry = new Map();
const positionalWavesRegistry = new Map();
window.tlab_trajectory_collector = null;
window._trajectoryVfEnabled = false;
window.__tmFullVizLoaded = false;
window.__tmFullVizPending = null;
window.__tmFullVizObserver = null;

/* Cooperative queue for heavy WebGL/Plotly renders.
   Each job gets its own frame so the browser can paint placeholders and
   keep the page responsive between plots instead of doing one long burst. */
/* Keep every plot view across redraws, purges and theme/metric changes:
   the 3D camera and the 2D axis ranges. The store is fed from the live
   interaction events, so a training epoch cannot snap the view back. */
(function () {
	var cameraStore = Object.create(null);
	var cameraTargets = Object.create(null);
	var axisViewStore = Object.create(null);
	var dragTracker = null;
	var deferredCatchUp = null;
	var programmatic = 0;

	function resolveEl(el) {
		if (el && typeof el === "string") return document.getElementById(el);
		return el || null;
	}

	function normCameraVec(v) {
		if (!v) return null;
		if (Array.isArray(v)) {
			return v.length >= 3
				? { x: Number(v[0]) || 0, y: Number(v[1]) || 0, z: Number(v[2]) || 0 }
				: null;
		}
		if (typeof v === "object" && v.x != null && v.y != null && v.z != null) {
			return { x: Number(v.x) || 0, y: Number(v.y) || 0, z: Number(v.z) || 0 };
		}
		return null;
	}

	function normCamera(camera, fallback) {
		var eye = camera && normCameraVec(camera.eye);
		if (!eye) return null;
		var base = fallback || {};
		return {
			eye: eye,
			center: normCameraVec(camera.center) || normCameraVec(base.center) || { x: 0, y: 0, z: 0 },
			up: normCameraVec(camera.up) || normCameraVec(base.up) || { x: 0, y: 0, z: 1 }
		};
	}

	/* Plotly keeps the camera the reader actually rotated in the live
	   scene object; `_fullLayout.scene.camera` can still hold the previous
	   render's value while a drag is in progress. Read the live one first. */
	function readCamera(el) {
		el = resolveEl(el);
		if (!el || !el._fullLayout || !el._fullLayout.scene) return null;
		var scene = el._fullLayout.scene;
		var live = scene._scene && scene._scene.camera;
		var camera = (live && (live.eye || live.center || live.up)) ? live : scene.camera;
		return normCamera(camera);
	}

	function cameraMatches(a, b) {
		if (!a || !b) return false;
		return ["eye", "center", "up"].every(function (key) {
			return ["x", "y", "z"].every(function (axis) {
				return Math.abs((a[key] && a[key][axis] || 0) - (b[key] && b[key][axis] || 0)) <= 0.0005;
			});
		});
	}

	function saveCamera(el) {
		el = resolveEl(el);
		if (!el || !el.id) return;
		var camera = readCamera(el);
		var target = cameraTargets[el.id];
		if (target) {
			if (!cameraMatches(camera, target)) return;
			delete cameraTargets[el.id];
		}
		if (camera) cameraStore[el.id] = camera;
	}

	function saveCameraEvent(el, event) {
		el = resolveEl(el);
		if (!el || !el.id || !event) return false;
		var raw = event["scene.camera"] || (event.scene && event.scene.camera);
		var camera = normCamera(raw, readCamera(el));
		if (!camera) return false;
		var target = cameraTargets[el.id];
		if (target && !cameraMatches(camera, target)) return false;
		delete cameraTargets[el.id];
		cameraStore[el.id] = camera;
		return true;
	}

	function saveCameraUpdate(el, update) {
		el = resolveEl(el);
		if (!el || !el.id || !update) return;
		var raw = update["scene.camera"] || (update.scene && update.scene.camera);
		var eye = raw && raw.eye;
		var center = raw && raw.center;
		var up = raw && raw.up;
		if (update["scene.camera.eye"]) {
			eye = update["scene.camera.eye"];
			center = update["scene.camera.center"] || center;
			up = update["scene.camera.up"] || up;
		}
		if (!eye) return;
		var camera = normCamera({ eye: eye, center: center, up: up }, readCamera(el));
		if (camera) {
			cameraStore[el.id] = camera;
			cameraTargets[el.id] = camera;
		}
	}

	function saveAxisView(el, event) {
		el = resolveEl(el);
		if (!el || !el.id || !event) return;
		var view = axisViewStore[el.id] ? Object.assign({}, axisViewStore[el.id]) : Object.create(null);
		["x", "y"].forEach(function (axis) {
			var key = axis + "axis";
			if (event[key + ".autorange"] === true || event[key + ".autorange"] === "true") {
				delete view[axis];
				return;
			}
			var rawLo = event[key + ".range[0]"];
			var rawHi = event[key + ".range[1]"];
			var lo = Number(rawLo);
			var hi = Number(rawHi);
			if (rawLo != null && rawHi != null && isFinite(lo) && isFinite(hi)) {
				view[axis] = [lo, hi];
				return;
			}
			var pair = event[key + ".range"];
			if (Array.isArray(pair) && pair.length >= 2 && isFinite(pair[0]) && isFinite(pair[1])) {
				view[axis] = [Number(pair[0]), Number(pair[1])];
			}
		});
		if (view.x || view.y) axisViewStore[el.id] = view;
		else delete axisViewStore[el.id];
	}

	function applyViewState(el, layout) {
		if (!layout || layout.__tmSkipCameraRestore) return;
		el = resolveEl(el);
		var id = el && el.id;
		if (layout.scene) {
			var camera = id && cameraStore[id];
			if (!camera) camera = readCamera(el);
			if (camera) layout.scene.camera = JSON.parse(JSON.stringify(camera));
		}
		if (id && !layout.__tmAllowUirevisionChange) {
			layout.uirevision = "tm-camera-" + id;
		}
		var view = id && axisViewStore[id];
		if (!view) return;
		["x", "y"].forEach(function (axis) {
			var key = axis + "axis";
			if (!layout[key] || !view[axis]) return;
			layout[key].range = view[axis].slice();
			layout[key].autorange = false;
		});
	}

	function rememberAfter(result, el, after) {
		var save = function () {
			saveCamera(el);
			if (after) after();
		};
		if (result && typeof result.then === "function") {
			result.then(save, function () {});
		} else {
			save();
		}
		return result;
	}

	function syncAxisView(el) {
		el = resolveEl(el);
		if (!el || !el.id || !el._fullLayout) return;
		var view = Object.create(null);
		["x", "y"].forEach(function (axis) {
			var ax = el._fullLayout[axis + "axis"];
			if (!ax || !ax.range || ax.autorange === true) return;
			view[axis] = [Number(ax.range[0]), Number(ax.range[1])];
		});
		if (view.x || view.y) axisViewStore[el.id] = view;
		else delete axisViewStore[el.id];
	}

	function runProgrammatic(fn) {
		programmatic++;
		var result;
		try {
			result = fn();
		} catch (e) {
			if (programmatic > 0) programmatic--;
			throw e;
		}
		var release = function () { if (programmatic > 0) programmatic--; };
		if (result && typeof result.then === "function") result.then(release, release);
		else release();
		return result;
	}

	function saveCameraLoop(el, duration) {
		if (!el) return;
		var end = performance.now() + Math.max(0, duration || 0);
		var tick = function () {
			if (!el || !el.isConnected) return;
			saveCamera(el);
			if (performance.now() < end) requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}

	function trackCamera(el) {
		el = resolveEl(el);
		if (!el) return;
		dragTracker = el;
		var tick = function () {
			if (!dragTracker || dragTracker !== el) return;
			saveCamera(el);
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}

	function stopTracking() {
		var el = dragTracker;
		dragTracker = null;
		if (!el) return null;
		saveCamera(el);
		/* Plotly applies the final 3D camera a frame or two after pointerup.
		   Keep sampling while it settles so the store never keeps the default. */
		saveCameraLoop(el, 700);
		return el;
	}

	function installCameraGuard() {
		if (!window.Plotly || window.__tmPlotlyCameraGuard) return;
		window.__tmPlotlyCameraGuard = true;
		window.__tmCameraStore = cameraStore;
		window.__tmAxisViewStore = axisViewStore;
		var originalReact = Plotly.react;
		var originalNewPlot = Plotly.newPlot;
		var originalPurge = Plotly.purge;
		var originalRelayout = Plotly.relayout;

		Plotly.purge = function (el) {
			saveCamera(el);
			return originalPurge.apply(this, arguments);
		};
		Plotly.react = function (el, traces, layout, config) {
			applyViewState(el, layout);
			return rememberAfter(runProgrammatic(function () {
				return originalReact.call(this, el, traces, layout, config);
			}.bind(this)), el);
		};
		if (typeof originalNewPlot === "function") {
			Plotly.newPlot = function (el, data, layout, config) {
				applyViewState(el, layout);
				return rememberAfter(runProgrammatic(function () {
					return originalNewPlot.call(this, el, data, layout, config);
				}.bind(this)), el);
			};
		}
		if (typeof originalRelayout === "function") {
			Plotly.relayout = function (el, update) {
				saveCameraUpdate(el, update);
				var result = runProgrammatic(function () {
					return originalRelayout.call(this, el, update);
				}.bind(this));
				saveCameraLoop(el, 300);
				return rememberAfter(result, el, function () { syncAxisView(el); });
			};
		}

		var onRelayout = function (ev) {
			if (!ev || !ev.target) return;
			if (programmatic) {
				/* A programmatic camera change must still enter the store;
				   otherwise the next react() resets the reader's new view. */
				if (ev["scene.camera"] || (ev.scene && ev.scene.camera)) saveCameraEvent(ev.target, ev);
				return;
			}
			if (!saveCameraEvent(ev.target, ev)) saveCamera(ev.target);
			saveAxisView(ev.target, ev);
		};
		document.addEventListener("plotly_relayout", onRelayout, true);
		document.addEventListener("plotly_relayouting", onRelayout, true);

		if (!window.__tmPlotInteractionGuard) {
			window.__tmPlotInteractionGuard = true;
			window.__tmPlotDragging = false;
			var plotDragging = false;
			var onPlotPointerDown = function (ev) {
				if (ev.pointerType === "mouse" && ev.button !== 0) return;
				var target = ev.target;
				if (!target || !target.closest) return;
				var plot = target.closest(".js-plotly-plot, [_echarts_instance_]");
				if (!plot) return;
				clearTimeout(deferredCatchUp);
				plotDragging = true;
				window.__tmPlotDragging = true;
				window.__tmDraggedPlot = plot;
				if (plot.classList && plot.classList.contains("js-plotly-plot")) trackCamera(plot);
			};
			var onPlotPointerUp = function () {
				if (!plotDragging) return;
				plotDragging = false;
				window.__tmPlotDragging = false;
				window.__tmDraggedPlot = null;
				var dragged = stopTracking();
				if (window.__tmVisualDeferred || window.__tmFeatureDeferred) {
					window.__tmVisualDeferred = false;
					window.__tmFeatureDeferred = false;
					clearTimeout(deferredCatchUp);
					/* Wait for the camera to settle, then save it once more
					   immediately before the deferred redraw reads the store. */
					deferredCatchUp = setTimeout(function () {
						if (dragged) saveCamera(dragged);
						if (typeof window.run_transformer_demo === "function") window.run_transformer_demo();
					}, 760);
				}
			};
			document.addEventListener("pointerdown", onPlotPointerDown, true);
			document.addEventListener("pointermove", function (ev) {
				if (!plotDragging) return;
				if (ev.pointerType === "mouse" && ev.buttons === 0) onPlotPointerUp();
			}, true);
			window.addEventListener("pointerup", onPlotPointerUp, true);
			window.addEventListener("pointercancel", onPlotPointerUp, true);
		}
	}
	window.tmResetPlotViews = function (ids) {
		var list = ids == null ? null : (Array.isArray(ids) ? ids : [ids]);
		if (!list) {
			cameraStore = Object.create(null);
			axisViewStore = Object.create(null);
			window.__tmCameraStore = cameraStore;
			window.__tmAxisViewStore = axisViewStore;
			return;
		}
		list.forEach(function (id) {
			delete cameraStore[id];
			delete axisViewStore[id];
		});
	};
	window.tmForgetPlotView = function (id) {
		delete cameraStore[id];
		delete axisViewStore[id];
	};
	if (window.Plotly) installCameraGuard();
	else window.addEventListener("load", installCameraGuard, { once: true });
})();

/* ECharts keeps its 3D camera in grid3D.viewControl. Carry the live value
   into the next option so a redraw (including setOption(..., true)) cannot
   reset a rotation or zoom the reader made during training. */
window.tmEchartsPreserveView = function (chart, option, current) {
	if (!chart || !option || (typeof chart.getOption !== "function" && !current)) return option;
	if (!current) {
		try { current = chart.getOption(); } catch (e) { return option; }
	}
	var grids = current && current.grid3D;
	var grid = grids && (Array.isArray(grids) ? grids[0] : grids);
	var view = grid && grid.viewControl;
	if (!view) return option;
	var next = option.grid3D;
	if (Array.isArray(next)) {
		if (!next.length) next.push({});
		next[0].viewControl = Object.assign({}, next[0].viewControl || {}, view);
	} else {
		option.grid3D = next || {};
		option.grid3D.viewControl = Object.assign({}, option.grid3D.viewControl || {}, view);
	}
	return option;
};

(function () {
	var supported = null;
	window.tmWebGLSupported = function () {
		if (supported !== null) return supported;
		try {
			var canvas = document.createElement('canvas');
			var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
			supported = !!gl;
			if (gl && gl.getExtension) {
				var lose = gl.getExtension('WEBGL_lose_context');
				if (lose) lose.loseContext();
			}
		} catch (e) {
			supported = false;
		}
		return supported;
	};
})();

/* Reuse the mounted Plotly plot while its trace family stays the same, so a
   training epoch updates the data in place instead of purging and rebuilding
   the whole scene. A purge still happens when the plot family changes. */
function _tmTraceKind(trace) {
	var type = trace && trace.type;
	if (!type) return "";
	if (type === "scatter3d" || type === "surface" || type === "cone" ||
		type === "mesh3d" || type === "isosurface" || type === "volume") return "3d";
	if (type === "parcoords" || type === "parcats") return "parcoords";
	return "2d";
}
function _tmPlotKind(container) {
	if (!container) return "";
	if (container.data && container.data.length) return _tmTraceKind(container.data[0]);
	return container.getAttribute ? (container.getAttribute("data-tm-plot-kind") || "") : "";
}
function tmPreparePlotlyFrame(container, kind) {
	if (!container) return false;
	var current = _tmPlotKind(container);
	var reused = !!current && current === kind && !!container._fullLayout;
	if (!reused) {
		if (window.Plotly) { try { Plotly.purge(container); } catch (e) { /* not a plot */ } }
		container.innerHTML = "";
		if (window.tmForgetPlotView) window.tmForgetPlotView(container.id);
	}
	container.setAttribute("data-tm-plot-kind", kind);
	return reused;
}
window.tmPreparePlotlyFrame = tmPreparePlotlyFrame;
function tmPlotlyReactSafe(el, traces, layout, config) {
	try {
		return Plotly.react(el, traces, layout, config);
	} catch (e) {
		if (e && /reading 'gl'/.test(String(e.message))) {
			if (el) el._tmPlotNeedsRetry = true;
			return null;
		}
		throw e;
	}
}
window.tmPlotlyReactSafe = tmPlotlyReactSafe;

/* Plotly has no 3D transition. For arrow plots that change every epoch we
   interpolate the numeric geometry over a few frames instead of snapping to
   the next value. A newer epoch cancels the running animation and continues
   from the frame currently on screen, so the arrows never jump backwards. */
window.tmAnimatePlotlyTraces = function (el, traces, layout, config, options) {
	el = typeof el === "string" ? document.getElementById(el) : el;
	if (!el || !window.Plotly || typeof Plotly.react !== "function" || !Array.isArray(traces)) return;
	options = options || {};
	if (el._tmGeoAnim) {
		cancelAnimationFrame(el._tmGeoAnim.raf);
		el._tmGeoAnim = null;
	}
	function safeReact(next) {
		try {
			return Plotly.react(el, next, layout, config);
		} catch (e) {
			// A WebGL scene can briefly lose its gl context while the page is
			// scrolled or a layer card is closed. Skip this frame; the next
			// training tick or visibility change renders the plot again.
			if (e && /reading 'gl'/.test(String(e.message))) { el._tmGeoAnim = null; return null; }
			throw e;
		}
	}
	var duration = Number(options.duration) || 0;
	var animate = duration > 0 && !!window.isTraining && !window.__tmPlotDragging &&
		Array.isArray(el.data) && el.data.length === traces.length;
	if (!animate) {
		safeReact(traces);
		return;
	}

	var axes = ["x", "y", "z", "u", "v", "w"];
	var from = el.data.map(function (trace) {
		var copy = Object.assign({}, trace);
		axes.forEach(function (axis) {
			if (Array.isArray(trace[axis])) copy[axis] = trace[axis].slice();
		});
		return copy;
	});
	var valid = traces.every(function (target, idx) {
		var old = from[idx];
		if (!old || old.type !== target.type) return false;
		return axes.every(function (axis) {
			if (target[axis] == null) return true;
			return Array.isArray(target[axis]) && Array.isArray(old[axis]) &&
				old[axis].length === target[axis].length;
		});
	});
	if (!valid) {
		safeReact(traces);
		return;
	}

	var start = performance.now();
	var lastPaint = 0;
	var frameMs = Math.max(0, Number(options.frameMs) || 33);
	var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
	var frame = function (now) {
		if (!el.isConnected) { el._tmGeoAnim = null; return; }
		var t = Math.min(1, (now - start) / duration);
		if (t < 1 && now - lastPaint < frameMs) {
			el._tmGeoAnim = { raf: requestAnimationFrame(frame) };
			return;
		}
		lastPaint = now;
		if (t >= 1) {
			el._tmGeoAnim = null;
			safeReact(traces);
			return;
		}
		var e = ease(t);
		var mixed = traces.map(function (target, idx) {
			var old = from[idx];
			var next = Object.assign({}, target);
			axes.forEach(function (axis) {
				if (!Array.isArray(target[axis]) || !Array.isArray(old[axis])) return;
				next[axis] = target[axis].map(function (value, i) {
					var previous = old[axis][i];
					return typeof value === "number" && typeof previous === "number"
						? previous + (value - previous) * e
						: value;
				});
			});
			return next;
		});
		el._tmGeoAnim = { raf: requestAnimationFrame(frame) };
		safeReact(mixed);
	};
	el._tmGeoAnim = { raf: requestAnimationFrame(frame) };
};

window.tmScheduleHeavyRender = (function () {
	let queue = [];
	let pumping = false;
	function pump() {
		if (pumping || queue.length === 0) return;
		pumping = true;
		requestAnimationFrame(function () {
			setTimeout(function () {
				pumping = false;
				const job = queue.shift();
				if (job) {
					try { job(); } catch (err) { console.warn("[transformer] deferred plot render deferred", err && err.message); }
				}
				if (queue.length) pump();
			}, 0);
		});
	}
	function schedule(fn, front) {
		if (typeof fn !== "function") return;
		if (front) queue.unshift(fn); else queue.push(fn);
		pump();
	}
	schedule.pending = function () { return queue.length; };
	return schedule;
})();

/* Some plot containers live inside a closed <details>. Their geometry is
   laid out but IntersectionObserver never reports them as intersecting, so
   they would wait forever. This small shared watcher schedules them once
   their box comes near the viewport, without polling. */
var tmNearViewportJobs = new Map();
var tmNearViewportTicking = false;
var tmNearViewportBound = false;
function tmFlushNearViewport() {
	tmNearViewportTicking = false;
	if (tmNearViewportJobs.size === 0) return;
	var vh = window.innerHeight || document.documentElement.clientHeight;
	var margin = 800;
	tmNearViewportJobs.forEach(function (job, key) {
		var rect = job.container.getBoundingClientRect();
		if (rect.top < vh + margin && rect.bottom > -margin) {
			tmNearViewportJobs.delete(key);
			job.run();
		}
	});
}
function tmRequestNearViewportFlush() {
	if (tmNearViewportTicking) return;
	tmNearViewportTicking = true;
	requestAnimationFrame(tmFlushNearViewport);
}
function tmScheduleWhenNearViewport(container, key, run) {
	tmNearViewportJobs.set(key, { container: container, run: run });
	if (!tmNearViewportBound) {
		tmNearViewportBound = true;
		window.addEventListener("scroll", tmRequestNearViewportFlush, { passive: true });
		window.addEventListener("resize", tmRequestNearViewportFlush, { passive: true });
	}
	tmRequestNearViewportFlush();
}

const oldTrajWrapper = document.getElementById('transformer-trajectory-full-path-wrapper');
const oldTrajDiv = document.getElementById('transformer-trajectory-full-path');
if (oldTrajDiv) {
	const trajChart = echarts.getInstanceByDom(oldTrajDiv);
	if (trajChart) dispose(trajChart);
	if (oldTrajWrapper) {
		oldTrajWrapper.remove();
	} else {
		oldTrajDiv.remove();
	}
}

window.addEventListener('DOMContentLoaded', (event) => {
	document.getElementById("ifscalfactornotone").style.display =  posEmbedScalar == 1 ? 'none' : 'block'
	document.getElementById("posEmbedScaleFactor").innerHTML = posEmbedScalar;
});

window.persistentEmbeddingSpace = null;
window.currentWeights = null;
window.lossHistory = [];
window.last_d_model = null;

const vectorMathRenderRegistry = {
    lastRendered: false,
    needsUpdate: false,
    isInViewport: false,
    _lastResultHtml: null
};

function _defaultGrid3DConfig(overrides = {}) {
	return {
		viewControl: {
			projection: 'perspective', alpha: 30, beta: 40,
			distance: 200, autoRotate: false, damping: 0.9
		},
		light: {
			main: { intensity: 1.2, shadow: false },
			ambient: { intensity: 0.3 }
		},
		environment: themeColor('#f9fafb'),
		boxWidth: 100, boxHeight: 100, boxDepth: 100,
		...overrides
	};
}

function paramBreakdownButtonHtml(open) {
	const count = window._currentNrParams;
	const suffix = count ? " · " + count.toLocaleString() + " parameters" : "";
	const label = open ? "Hide parameter breakdown" : "Show parameter breakdown";
	const rotation = open ? "rotate(90deg)" : "rotate(0deg)";
	return `<span id="param-breakdown-arrow" style="transition: transform 0.2s; transform: ${rotation};">▶</span> ${label}${suffix}`;
}

function _resetParamBreakdownState(nrDiv, toggleDiv, chartDiv) {
	if (nrDiv) { nrDiv.innerHTML = ''; nrDiv.style.display = 'none'; }
	if (toggleDiv) toggleDiv.style.display = 'none';
	if (chartDiv) chartDiv.style.display = 'none';

	if (window._paramBreakdownOpen) {
		window._paramBreakdownOpen = false;
		window._paramBreakdownRendered = false;
		const btn = document.getElementById('param-breakdown-btn');
		if (btn) {
			btn.innerHTML = paramBreakdownButtonHtml(false);
		}
		paramBreakdownObserver.unobserve(chartDiv);
	}
}

function buildTrajectoryHoverText(tokenLabel, tIdx, fromStage, toStage, hVec, embSnap, snapVocab) {
	const logitWord = _traj_get_logit_word(hVec, embSnap, snapVocab);
	const raw = (hVec || []).slice(0, 3).map(v => Number(v || 0).toFixed(3)).join(', ');
	return `Token: ${tokenLabel} (pos ${tIdx + 1})<br>` +
		`From: ${fromStage}<br>` +
		`To: ${toStage}<br>` +
		`Raw x,y,z: [${raw}]<br>` +
		`Nearest logit: <b>${logitWord}</b>`;
}

function registerLazyRenderable(containerId, registry, observer, data, renderFn, placeholder) {
	const container = document.getElementById(containerId);
	if (!container) return;

	const existing = registry.get(containerId);
	if (existing && window.isTraining) {
		// Merge new data into existing entry, preserving UI state
		Object.assign(existing, data);
		existing.rendered = false;
		existing._tmGen = (existing._tmGen || 0) + 1;
	} else {
		data.rendered = false;
		data._tmGen = 1;
		registry.set(containerId, data);
	}

	if (placeholder && !container.innerHTML) {
		container.innerHTML = placeholder;
	}
	observer.observe(container);

	const entry = registry.get(containerId);
	const generation = entry ? entry._tmGen : 0;
	const queueRender = function () {
		const current = registry.get(containerId);
		if (!current || current.rendered || current._tmScheduled) return;
		current._tmScheduled = true;
		window.tmScheduleHeavyRender(function () {
			const live = registry.get(containerId);
			if (!live) return;
			live._tmScheduled = false;
			if (live.rendered) return;
			// A newer registration replaced this one while it waited; hand
			// off to its job so the plot renders with the current data.
			if (live._tmGen !== generation) {
				if (typeof live._tmQueueRender === "function") live._tmQueueRender();
				return;
			}
			live.rendered = true;
			const loader = container.querySelector('.plot-loading');
			if (loader) loader.remove();
			renderFn();
		});
	};
	if (entry) entry._tmQueueRender = queueRender;
	// During training every epoch must reach the visible plot. Render it
	// synchronously instead of waiting for the shared heavy-render queue;
	// offscreen plots stay lazy.
	if (window.isTraining && isElementInViewport(container)) {
		const live = registry.get(containerId);
		if (live) {
			live.rendered = true;
			live._tmScheduled = false;
			const loader = container.querySelector('.plot-loading');
			if (loader) loader.remove();
			renderFn();
			return;
		}
	}
	if (isElementInViewport(container)) queueRender();
	else tmScheduleWhenNearViewport(container, containerId, queueRender);
}

function causalMultiHeadAttention(normH, weights, d_model, n_heads) {
	const seqLen = normH.length;
	const d_k = d_model / n_heads;

	// Full-width linear projections
	const Q = matMul(normH, weights.query);   // [seqLen, d_model]
	const K = matMul(normH, weights.key);
	const V = matMul(normH, weights.value);

	const headData = [];

	for (let h = 0; h < n_heads; h++) {
		const off = h * d_k;

		// Slice this head's dimensions from the full projection
		const qH = Q.map(row => row.slice(off, off + d_k));
		const kH = K.map(row => row.slice(off, off + d_k));
		const vH = V.map(row => row.slice(off, off + d_k));

		// ── Scaled dot-product scores: (Q_h · K_h^T) / √d_k ──
		const scores = Array.from({ length: seqLen }, (_, i) =>
			Array.from({ length: seqLen }, (_, j) => {
				let dot = 0;
				for (let d = 0; d < d_k; d++) dot += qH[i][d] * kH[j][d];
				return dot / Math.sqrt(d_k);
			})
		);

		// ── CAUSAL MASK: token i cannot attend to any token j > i ──
		// Mirrors training:  scores = tf.sub(scores, mask)
		// where mask is upper-triangle × 1e9
		for (let i = 0; i < seqLen; i++) {
			for (let j = i + 1; j < seqLen; j++) {
				scores[i][j] = -1e9;
			}
		}

		// Softmax per query position (rows)
		const attnWeights = scores.map(row => softmax(row));

		// Context: weighted sum of value vectors
		const context = Array.from({ length: seqLen }, (_, i) => {
			const out = new Array(d_k).fill(0);
			for (let j = 0; j < seqLen; j++) {
				for (let d = 0; d < d_k; d++) {
					out[d] += attnWeights[i][j] * vH[j][d];
				}
			}
			return out;
		});

		headData.push({
			q: qH,
			k: kH,
			v: vH,
			scores: scores,
			weights: attnWeights,
			context: context
		});
	}

	return headData;
}

function lockArchitectureControls(lock) {
	const controlIds = [
		// Architecture (would break weights)
		'transformer-dimension-model',   // d_model
		'transformer-heads',             // n_heads
		'transformer-depth',             // n_layers
		'transformer-context-size',      // context size
		'transformer-ffn-size',          // FFN hidden width
		'transformer-ffn-activation',    // FFN nonlinearity
		'transformer-tokenizer-type',    // tokenizer
		'transformer-initializer',       // initializer
		'transformer-preset',            // config preset

		// Training hyperparameters (safe, but locked by request)
		'train-epochs',                  // epochs
		'train-lr',                      // learning rate
		'train-optimizer',               // optimizer
	];

	controlIds.forEach(id => {
		const el = document.getElementById(id);
		if (!el) return;

		if (el.tagName === 'DIV') {
			el.querySelectorAll('input,select,textarea,button').forEach(c => { c.disabled = lock; });
		} else {
			el.disabled = lock;
		}

		// Visual feedback: grey out when locked
		el.style.opacity = lock ? '0.45' : '1';
		el.style.cursor  = lock ? 'not-allowed' : '';
		el.style.pointerEvents = lock ? 'none' : '';
	});

	// Also lock the training data textarea — changing vocabulary
	// would invalidate the embedding matrix dimensions
	const trainingData = document.getElementById('transformer-training-data');
	if (trainingData) {
		trainingData.disabled = lock;
		trainingData.style.opacity = lock ? '0.45' : '1';
		trainingData.style.cursor  = lock ? 'not-allowed' : '';
	}
}

function matAdd(A, B) {
	return A.map((row, i) => row.map((val, j) => val + B[i][j]));
}

function getTransformerConfig() {
	const d_model = parseInt(document.getElementById('transformer-dimension-model')?.value) || 3;
	const d_ff = parseInt(document.getElementById('transformer-ffn-size')?.value) || d_model * 4;
	return {
		d_model:     d_model,
		n_heads:     parseInt(document.getElementById('transformer-heads')?.value)             || 1,
		n_layers:    parseInt(document.getElementById('transformer-depth')?.value)             || 1,
		temperature: parseFloat(document.getElementById('transformer-temperature')?.value)     || 1.0,
		d_ff:        Math.max(1, d_ff),
		activation:  tmActivationKind(),
	};
}

function runSimpleForwardPass(tokens, weights, d_model, n_heads, n_layers, recordFinal) {
	if (n_layers === undefined) n_layers = weights.length;
	if (recordFinal && window.__tmKVCacheEnabled && typeof window.tmKVCachedForwardPass === "function") {
		const cachedKV = window.tmKVCachedForwardPass(tokens, weights, d_model, n_heads, n_layers);
		if (cachedKV) return cachedKV;
	}
	let h = embedTokensWithPE(tokens, d_model);

	// Provenance: record the final (inference) pass under the 'R:' namespace so
	// that h_last can be traced back through every layer to the input token.
	// Only the final prediction pass requests this; per-window prediction calls
	// must not overwrite those grids.
	if (recordFinal && window.Prov) {
		window.Prov.recordPre(tokens, d_model, window.persistentEmbeddingSpace, 'R:0');
	}

	for (let l = 0; l < n_layers; l++) {
		const w = weights[l];
		const h_in = h;
		const result = forwardOneLayer(h_in, w, d_model, n_heads, tokens, null);
		h = result.h_out;

		if (recordFinal && window.Prov) {
			// FFN sublayer internals — identical math to run_ffn_block()
			const gamma2 = w.gamma2 || new Array(d_model).fill(1.0);
			const beta2 = w.beta2 || new Array(d_model).fill(0.0);
			const norm2 = calculateLayerNorm(result.h_attn, gamma2, beta2);
			const outL1 = ffnHiddenMatrix(tmActivationKind(), norm2, w.W1, w.b1, w.Wg, w.bg);
			const outFFN = matMul(outL1, w.W2, w.b2);

			window.Prov.recordLayer(l, {
				d_model, n_heads,
				h_in,
				norm: result.normH,
				gamma: w.gamma, beta: w.beta,
				Wo: w.attention.output,
				concat: result.concat,
				proj: result.projected,
				h1: result.h_attn,
				tokens,
				headData: result.headData,
				attention: w.attention
			}, 'R');

			if (tmActivationKind() === 'gelu') window.Prov.recordFfn(l, {
				gamma2, beta2,
				norm2,
				W1: w.W1, b1: w.b1,
				outL1,
				W2: w.W2, b2: w.b2,
				outFFN,
				h2: result.h_out,
				h1: result.h_attn
			}, 'R');
		}
	}
	return h;
}

function tmSyncFeatureTrace(tokens, weights, d_model, n_heads, n_layers) {
	if (window.__tmPlotDragging) { window.__tmFeatureDeferred = true; return; }
	if (!tokens || !tokens.length || !weights || !weights.length) return;
	var current = (window.__tmFeatureTrace && window.__tmFeatureTrace[0]) ||
		(window.__tmLayerTrace && window.__tmLayerTrace[0]);
	var visTokens = (current && current.tokenStrings && current.tokenStrings.length) ? current.tokenStrings : tokens;
	var trace = [];
	var h = embedTokensWithPE(visTokens, d_model);
	for (var l = 0; l < n_layers; l++) {
		var h_in = h;
		var result = forwardOneLayer(h_in, weights[l], d_model, n_heads, visTokens, null);
		h = result.h_out;
		trace[l] = { h_in: h_in, h_out: h, tokenStrings: visTokens };
	}
	/* Keep the full trace intact: the formula cards and head analysis still
	   use it. Only the feature-migration plots read this lightweight copy. */
	window.__tmFeatureTrace = trace;
	window.__tmTraceVersion = (window.__tmTraceVersion || 0) + 1;
	if (typeof window.tmRefreshFeaturePlots === "function") {
		window.tmRefreshFeaturePlots({ visibleOnly: true });
	}
}
window.tmSyncFeatureTrace = tmSyncFeatureTrace;

function embedTokensWithPE(tokens, d_model, embSpace = window.persistentEmbeddingSpace) {
	return tokens.map((token, pos) => {
		const emb = (embSpace && embSpace[token]) || new Array(d_model).fill(0);
		return addPositionalEncoding(emb, pos, d_model, posEmbedScalar);
	});
}

function softmax(logits) {
	const maxLogit = Math.max(...logits);
	const exps = logits.map(l => Math.exp(l - maxLogit));
	const sumExps = exps.reduce((a, b) => a + b, 0);
	return exps.map(e => e / sumExps);
}

function matMul(matrix, weights, bias = null) {
	return matrix.map(row =>
		weights[0].map((_, j) => {
			let sum = bias ? bias[j] : 0;
			for (let k = 0; k < row.length; k++) sum += row[k] * weights[k][j];
			return sum;
		})
	);
}

function erfApprox(x) {
	const sign = x < 0 ? -1 : 1;
	const ax = Math.abs(x);
	const t = 1 / (1 + 0.3275911 * ax);
	const poly = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
	return sign * poly;
}

function geluApprox(x) {
	return 0.5 * x * (1 + erfApprox(x / Math.SQRT2));
}

function siluApprox(x) {
	return x / (1 + Math.exp(-x));
}

function activationValue(kind, x) {
	switch (kind || tmActivationKind()) {
		case "relu": return Math.max(0, x);
		case "silu": return siluApprox(x);
		case "tanh": return Math.tanh(x);
		case "gelu":
		default: return geluApprox(x);
	}
}

function activationMatrix(kind, matrix) {
	return matrix.map(row => row.map(v => activationValue(kind, v)));
}

/* Hidden layer of the FFN. For SwiGLU the gate projection W1 (with SiLU)
   multiplies a separate value projection Wg. Without Wg we fall back to the
   dense SiLU activation so an older weight set never produces NaNs. */
function ffnHiddenMatrix(kind, normed, W1, b1, Wg, bg) {
	const gate = matMul(normed, W1, b1);
	if (tmActivationIsGated(kind) && Wg) {
		const value = matMul(normed, Wg, bg);
		return gate.map((row, i) => row.map((v, j) => siluApprox(v) * ((value[i] && value[i][j]) || 0)));
	}
	const denseKind = tmActivationIsGated(kind) ? "silu" : kind;
	return activationMatrix(denseKind, gate);
}

function forwardOneLayer(h_current, layerWeights, d_model, n_heads, tokenStrings = null, containerId = null, ffnLayerIndex = null) {
	// 1. Pre-LN before attention
	const normH = calculateLayerNorm(h_current, layerWeights.gamma, layerWeights.beta);

	// 2. Multi-head attention WITH causal mask
	const headData = causalMultiHeadAttention(
		normH,
		layerWeights.attention,
		d_model,
		n_heads
	);

	// 3. Visualization setup
	if (containerId) {
		const engine = new AttentionEngine({
			d_model,
			n_heads,
			containerId,
			weights: layerWeights.attention
		});
		engine.forward(normH, tokenStrings || h_current, tokenStrings);

		const entry = attentionRenderRegistry.get(containerId);
		if (entry) {
			entry.headData = headData;
			entry.rendered = false;
		}
	}

	// 4. Concatenate heads
	const concat = h_current.map((_, tIdx) =>
		[].concat(...headData.map(hd => hd.context[tIdx]))
	);

	// 5. Output projection
	const Wo = layerWeights.attention.output;
	const projected = matMul(concat, Wo);

	// 6. Residual connection
	const h_attn = matAdd(h_current, projected);

	// 6b. Per-layer concat/layernorm/h1 visualization — now with tokenStrings
	if (ffnLayerIndex !== null) {
		ensureFFNLayerContainers(ffnLayerIndex);
		updateConcatenationDisplayForLayer(headData, tokenStrings || h_current, ffnLayerIndex, tokenStrings);
		render_h1_logic_for_layer(h_current, normH, concat, layerWeights.gamma, layerWeights.beta, Wo, ffnLayerIndex, tokenStrings);

		// Provenance: record all intermediate values of the attention sublayer
		if (window.Prov) {
			window.Prov.recordLayer(ffnLayerIndex, {
				d_model, n_heads,
				h_in: h_current,
				norm: normH,
				gamma: layerWeights.gamma,
				beta: layerWeights.beta,
				Wo,
				concat,
				proj: projected,
				h1: h_attn,
				tokens: tokenStrings,
				headData,
				attention: layerWeights.attention
			});
		}
	}

	// 7. FFN block — now with tokenStrings
	const skipFFNRender = (ffnLayerIndex === null);
	const h_out = run_ffn_block(h_attn, layerWeights, skipFFNRender, ffnLayerIndex !== null ? ffnLayerIndex : 0, tokenStrings);

	return { h_out, headData, concat, projected, normH, h_attn };
}

function matrixToPmatrix(matrix) {
	return `\\begin{pmatrix} ` +
		matrix.map(row => row.map(v => v.toFixed(nr_fixed)).join(' & ')).join(' \\\\ ') +
		` \\end{pmatrix}`;
}

function vecToPmatrix(vec) {
	return `\\begin{pmatrix} ${vec.map(v => v.toFixed(nr_fixed)).join(' & ')} \\end{pmatrix}`;
}

function switchTab(containerId, activeIdx, totalCount, idPrefixes, inactiveStyle, activeStyle) {
	// Hide all and reset button styles
	for (let i = 0; i < totalCount; i++) {
		const content = document.getElementById(`${idPrefixes.content}-${containerId}-${i}`);
		if (content) content.style.display = 'none';
		const btn = document.getElementById(`${idPrefixes.btn}-${containerId}-${i}`);
		if (btn) {
			btn.style.background = inactiveStyle.bg;
			if (inactiveStyle.color) btn.style.color = inactiveStyle.color;
			btn.style.fontWeight = 'normal';
			if (idPrefixes.btn === 'head-tab-btn') btn.classList.remove('is-active');
		}
	}

	// Show active and highlight its button
	const activeContent = document.getElementById(`${idPrefixes.content}-${containerId}-${activeIdx}`);
	if (activeContent) activeContent.style.display = 'block';
	const activeBtn = document.getElementById(`${idPrefixes.btn}-${containerId}-${activeIdx}`);
	if (activeBtn) {
		activeBtn.style.background = activeStyle.bg;
		if (activeStyle.color) activeBtn.style.color = activeStyle.color;
		activeBtn.style.fontWeight = 'bold';
		if (idPrefixes.btn === 'head-tab-btn') activeBtn.classList.add('is-active');
	}

	return activeContent;
}

function getContextSize() {
	const slider = document.getElementById('transformer-context-size');
	return slider ? parseInt(slider.value) : 16;
}

function dotProduct(a, b) {
	let sum = 0;
	const len = Math.min(a.length, b.length);
	for (let i = 0; i < len; i++) {
		sum += a[i] * (b[i] || 0);
	}
	return sum;
}

function createLazyRenderObserver(registry, renderFn, options = { threshold: 0 }) {
	return new IntersectionObserver((entries) => {
		entries.forEach(entry => {
			if (!entry.isIntersecting) return;
			const containerId = entry.target.id;
			const data = registry.get(containerId);
			if (!data || data.rendered || data._tmScheduled) return;
			data._tmScheduled = true;
			window.tmScheduleHeavyRender(function () {
				const current = registry.get(containerId);
				if (!current) return;
				current._tmScheduled = false;
				if (current.rendered) return;
				current.rendered = true;
				const loader = entry.target.querySelector('.plot-loading');
				if (loader) loader.remove();
				renderFn(containerId, current);
			});
		});
	}, options);
}

const embeddingObserver = createLazyRenderObserver(embeddingRenderRegistry, (id, data) => {
	_execute_embedding_render(data.d_model);
});

const positionalShiftObserver = createLazyRenderObserver(positionalShiftRegistry, (id, data) => {
	_execute_shift_render(data.tokenStrings, data.d_model, data.injectedEmbeddings);
});

const attentionObserver = createLazyRenderObserver(attentionRenderRegistry, (id, data) => {
	data.instance.executeActualRender(data.headData, data.tokens);
});

const trajectoryObserver = createLazyRenderObserver(trajectoryRenderRegistry, (id, data) => {
	tlab_render_trajectory_plot(data.d_model);
});

const migrationObserver = createLazyRenderObserver(transformerLabVisMigrationDataRegistry, (id, data) => {
	render_migration_logic(id, data.tokens, data.start_h, data.end_h, data.layerNum, data.d_model, data.h_after, data.tokenStrings);
});

const headContentObserver = new IntersectionObserver((entries) => {
	entries.forEach(entry => {
		if (entry.isIntersecting) {
			const el = entry.target;
			const containerId = el.dataset.containerId;
			const layerIdx = parseInt(el.dataset.layerIdx);
			const headIdx = parseInt(el.dataset.headIdx);

			if (el.dataset.rendered === 'true') return;

			const registryEntry = attentionRenderRegistry.get(containerId);
			if (registryEntry && registryEntry.instance) {
				console.log(`Head ${headIdx} in Layer ${layerIdx} visible: Rendering...`);
				registryEntry.instance._executeHeadRender(layerIdx, headIdx);
			}
		}
	});
}, { threshold: 0 });

const positionalWavesObserver = createLazyRenderObserver(positionalWavesRegistry, (id, data) => {
	_execute_positional_waves_render(data.d_model, data.tokens);
});

function _vmProtectInput(fn) {
    const inputEl = document.getElementById('transformer-vector-math-input');
    if (!inputEl) { fn(); return; }

    const savedValue    = inputEl.value;
    const savedSelStart = inputEl.selectionStart;
    const savedSelEnd   = inputEl.selectionEnd;
    const wasFocused    = (document.activeElement === inputEl);

    fn();

    // Restore if anything changed the input
    if (inputEl.value !== savedValue) {
        inputEl.value = savedValue;
    }
    if (wasFocused) {
        inputEl.focus({ preventScroll: true });
        try { inputEl.setSelectionRange(savedSelStart, savedSelEnd); }
        catch(e) {}
    }
}

function _vmUpdateResult(resDiv, html) {
    if (!resDiv) return;
    // Skip if content hasn't changed
    if (vectorMathRenderRegistry._lastResultHtml === html) return;
    vectorMathRenderRegistry._lastResultHtml = html;

    _vmProtectInput(() => {
        resDiv.innerHTML = html;

        // SCOPED math rendering — never global render_temml()
        try {
            if (window.temml && typeof window.temml.renderMathInElement === 'function') {
                window.temml.renderMathInElement(resDiv, {
                    delimiters: [
                        {left: '$$', right: '$$', display: true},
                        {left: '$',  right: '$',  display: false}
                    ],
                    throwOnError: false,
                    annotate: true
                });
            }
        } catch(e) {}

        if (typeof ensureDisplayMathScrollable === 'function') {
            ensureDisplayMathScrollable(resDiv);
        }

        // Re-observe the result div (innerHTML killed the old observation)
        vectorMathObserver.observe(resDiv);
    });
}

function getPositionColor(index, total, format = 'rgb') {
	const t = total > 1 ? index / (total - 1) : 0;
	const r = Math.round(59 + (16 - 59) * t);
	const g = Math.round(130 + (185 - 130) * t);
	const b = Math.round(246 + (129 - 246) * t);

	if (format === 'object') return { r, g, b };
	if (format === 'temml')  return `\\color[RGB]{${r},${g},${b}}`;
	return `rgb(${r}, ${g}, ${b})`;
}

function renderColorSample() {
	const host = document.getElementById('tm-color-sample');
	if (!host) return;
	const input = document.getElementById('transformer-training-data');
	const typeEl = document.getElementById('transformer-tokenizer-type');
	const type = typeEl ? typeEl.value : 'regex';
	const tokens = tokenizeTextCore(input ? input.value : '', type).filter(function (token) {
		return /\S/.test(token);
	});
	host.innerHTML = '';
	if (!tokens.length) {
		host.textContent = (window.TM && TM.lang && TM.lang() === 'de')
			? 'Der Farbcode folgt dem Satz im Trainingsfeld. Tippe oben einen Satz ein.'
			: 'The colour scale follows the sentence in the training box. Type a sentence above.';
		return;
	}
	tokens.forEach(function (token, index) {
		const chip = document.createElement('span');
		chip.className = 'tm-color-chip';
		chip.style.background = getPositionColor(index, tokens.length, 'rgb');
		chip.textContent = displayToken(token);
		host.appendChild(chip);
	});
}

function initColorSample() {
	renderColorSample();
	const input = document.getElementById('transformer-training-data');
	if (input && !input._tmColorSampleBound) {
		input._tmColorSampleBound = true;
		input.addEventListener('input', renderColorSample);
	}
	if (!window.__tmColorSampleListener) {
		window.__tmColorSampleListener = true;
		document.addEventListener('change', function (event) {
			if (event.target && event.target.id === 'transformer-tokenizer-type') renderColorSample();
		});
	}
}

function drawTrainingPlaceholder() {
	// The plot box is always mounted; draw a message instead of leaving it
	// empty, so the panel reads as "not started yet" rather than "broken".
	const box = document.getElementById('training-loss-plot');
	if (!box || typeof Plotly === 'undefined') return;
	const layout = {
		annotations: [{
			text: 'The training plot appears here<br>' +
				'<span style="font-size:0.82em">Press Train Model to start</span>',
			showarrow: false,
			x: 0.5, y: 0.5,
			xref: 'paper', yref: 'paper',
			xanchor: 'center', yanchor: 'middle', align: 'center',
			font: { size: 13, color: themeColor('#94a3b8') }
		}],
		margin: { t: 16, b: 16, l: 16, r: 16 },
		paper_bgcolor: 'rgba(0,0,0,0)',
		plot_bgcolor: 'rgba(0,0,0,0)',
		dragmode: false,
		xaxis: { visible: false },
		yaxis: { visible: false },
	};
	try {
		Plotly.react(box, [], layout, { responsive: true, displayModeBar: false });
	} catch (e) { /* Plotly unavailable */ }
}

function reset_graph() {
	// The loss panel stays mounted at a fixed 200px so the page never shifts
	// during training. Use Plotly.purge so the next Plotly.react() call
	// re-creates the chart cleanly — clearing innerHTML alone leaves Plotly's
	// internal state referring to a chart whose DOM is gone, which renders
	// an empty box.
	const lp = document.getElementById('training-loss-plot');
	if (lp) {
		if (typeof Plotly !== 'undefined') {
			try { Plotly.purge(lp); } catch (e) { lp.innerHTML = ''; }
		} else {
			lp.innerHTML = '';
		}
		if (window.tmForgetPlotView) window.tmForgetPlotView('training-loss-plot');
	}
	drawTrainingPlaceholder();
}

function computePositionalEncoding(pos, d_model, scalar = 1.0) {
	const pe = new Array(d_model);
	for (let i = 0; i < d_model; i++) {
		const divTerm = Math.pow(10000, (2 * Math.floor(i / 2)) / d_model);
		pe[i] = ((i % 2 === 0)
			? Math.sin(pos / divTerm)
			: Math.cos(pos / divTerm)) * scalar;
	}
	return pe;
}

function addPositionalEncoding(embedding, pos, d_model, scalar = 1.0) {
	const pe = computePositionalEncoding(pos, d_model, scalar);
	return embedding.map((val, i) => val + pe[i]);
}

function countAllNumbers(data) {
	let count = 0;

	// 1. Fall: Es ist direkt eine Zahl
	if (typeof data === 'number') {
		return 1;
	}

	// 2. Fall: Es ist ein Objekt oder Array (und nicht null)
	if (data !== null && typeof data === 'object') {
		// Wir iterieren über alle Werte des Objekts/Arrays
		for (let key in data) {
			if (Object.prototype.hasOwnProperty.call(data, key)) {
				count += countAllNumbers(data[key]);
			}
		}
	}

	return count;
}

const paramBreakdownObserver = new IntersectionObserver((entries) => {
	entries.forEach(entry => {
		if (entry.isIntersecting && window._paramBreakdownOpen && !window._paramBreakdownRendered) {
			_executeParamBreakdownRender();
		}
	});
}, { threshold: 0 });

function show_nr_of_params() {
	const weights = window.currentWeights;
	const nrDiv = document.getElementById('nr_params');
	const toggleDiv = document.getElementById('param-breakdown-toggle');
	const chartDiv = document.getElementById('param-breakdown-chart');

	if (!weights || weights.length === 0) {
		_resetParamBreakdownState(nrDiv, toggleDiv, chartDiv);
		return;
	}

	// Count internal layer parameters (attention, FFN, LayerNorm)
	const internalParams = countAllNumbers(weights);

	// Count embedding parameters (vocab_size × d_model) to match the sunburst chart
	const vocab = window.persistentEmbeddingSpace ? Object.keys(window.persistentEmbeddingSpace) : [];
	const d_model = window.last_d_model || 0;
	const embeddingParams = vocab.length * d_model;

	const nr_params = internalParams + embeddingParams;

	if (!nr_params) {
		_resetParamBreakdownState(nrDiv, toggleDiv, chartDiv);
		return;
	}

	window._currentNrParams = nr_params;
	const breakdownBtn = document.getElementById('param-breakdown-btn');
	if (breakdownBtn) breakdownBtn.innerHTML = paramBreakdownButtonHtml(!!window._paramBreakdownOpen);
	if (nrDiv) {
		nrDiv.innerHTML = `The current network has <b>${nr_params.toLocaleString()}</b> parameters.`;
		nrDiv.style.display = 'block';
	}

	if (toggleDiv) toggleDiv.style.display = 'block';

	// If the panel is already open, force an immediate re-render
	if (window._paramBreakdownOpen) {
		window._paramBreakdownRendered = false;
		_executeParamBreakdownRender();
	}
}

function toggleParamBreakdown() {
	const chartDiv = document.getElementById('param-breakdown-chart');
	const btn = document.getElementById('param-breakdown-btn');
	if (!chartDiv || !btn) return;

	window._paramBreakdownOpen = !window._paramBreakdownOpen;

	if (window._paramBreakdownOpen) {
		chartDiv.style.display = 'block';

		// Update button text with arrow already rotated via inline style
		btn.innerHTML = paramBreakdownButtonHtml(true);

		// Start observing for lazy render
		paramBreakdownObserver.observe(chartDiv);

		// Always render immediately when opening — don't rely on observer
		window._paramBreakdownRendered = false;
		_executeParamBreakdownRender();
	} else {
		chartDiv.style.display = 'none';

		// Update button text with arrow in default (collapsed) rotation
		btn.innerHTML = paramBreakdownButtonHtml(false);

		paramBreakdownObserver.unobserve(chartDiv);
	}
}

function _executeParamBreakdownRender() {
	if (window._paramBreakdownRendered) return;

	const weights = window.currentWeights;
	if (!weights || weights.length === 0) return;

	window._paramBreakdownRendered = true;
	renderParamBreakdown(weights);
}

function renderParamBreakdown(weights) {
	const { d_model, n_heads, d_ff } = getTransformerConfig();
	const n_layers = weights.length;

	// Count embedding parameters
	const vocab = window.persistentEmbeddingSpace ? Object.keys(window.persistentEmbeddingSpace) : [];
	const embeddingParams = vocab.length * d_model;

	// Per-layer breakdown
	const layerBreakdowns = [];
	let totalAttention = 0;
	let totalFFN = 0;
	let totalNorm = 0;

	for (let l = 0; l < n_layers; l++) {
		const layer = weights[l];

		const qParams = countAllNumbers(layer.attention.query);
		const kParams = countAllNumbers(layer.attention.key);
		const vParams = countAllNumbers(layer.attention.value);
		const oParams = countAllNumbers(layer.attention.output);
		const attnTotal = qParams + kParams + vParams + oParams;

		const w1Params = countAllNumbers(layer.W1);
		const b1Params = countAllNumbers(layer.b1);
		const w2Params = countAllNumbers(layer.W2);
		const b2Params = countAllNumbers(layer.b2);
		const wgParams = countAllNumbers(layer.Wg || []);
		const bgParams = countAllNumbers(layer.bg || []);
		const ffnTotal = w1Params + b1Params + w2Params + b2Params + wgParams + bgParams;

		const norm1Params = countAllNumbers(layer.gamma) + countAllNumbers(layer.beta);
		const norm2Params = countAllNumbers(layer.gamma2 || []) + countAllNumbers(layer.beta2 || []);
		const normTotal = norm1Params + norm2Params;

		totalAttention += attnTotal;
		totalFFN += ffnTotal;
		totalNorm += normTotal;

		layerBreakdowns.push({
			layer: l + 1,
			attention: { q: qParams, k: kParams, v: vParams, o: oParams, total: attnTotal },
			ffn: { w1: w1Params, b1: b1Params, w2: w2Params, b2: b2Params, wg: wgParams, bg: bgParams, total: ffnTotal },
			norm: { pre_attn: norm1Params, pre_ffn: norm2Params, total: normTotal },
			total: attnTotal + ffnTotal + normTotal
		});
	}

const grandTotal = embeddingParams + totalAttention + totalFFN + totalNorm;

	renderParamSunburst(layerBreakdowns, embeddingParams, grandTotal, d_model, n_heads, d_ff);
	renderParamTable(layerBreakdowns, embeddingParams, grandTotal);
}

function renderParamSunburst(layerBreakdowns, embeddingParams, grandTotal, d_model, n_heads, d_ff) {
	const sunburstData = buildSunburstData(layerBreakdowns, embeddingParams, grandTotal, d_model, n_heads, d_ff);
	const trace = buildSunburstTrace(sunburstData);
	const layout = buildSunburstLayout();

	Plotly.react('param-breakdown-plotly', [trace], layout, { responsive: true });
}

// ─── Sunburst data assembly ─────────────────────────────────────────

function buildSunburstData(layerBreakdowns, embeddingParams, grandTotal, d_model, n_heads, d_ff) {
	const data = createEmptySunburstArrays();

	appendSunburstRoot(data, grandTotal);
	appendSunburstEmbeddings(data, embeddingParams);

	layerBreakdowns.forEach(lb => {
		appendSunburstLayer(data, lb, d_model, d_ff);
	});

	return data;
}

function createEmptySunburstArrays() {
	return {
		ids: [], labels: [], parents: [], values: [], hoverTexts: [], colors: [],
		// Color constants
		embColor: '#6366f1',
		attnColor: '#3b82f6',
		ffnColor: '#f59e0b',
		normColor: '#10b981'
	};
}

function appendSunburstRoot(data, grandTotal) {
	data.ids.push('total');
	data.labels.push(`Total: ${grandTotal.toLocaleString()}`);
	data.parents.push('');
	data.values.push(grandTotal);
	data.hoverTexts.push(`Total parameters: ${grandTotal.toLocaleString()}`);
	data.colors.push('#1e293b');
}

function appendSunburstEmbeddings(data, embeddingParams) {
	data.ids.push('embeddings');
	data.labels.push('Embeddings');
	data.parents.push('total');
	data.values.push(embeddingParams);
	data.hoverTexts.push(`Embedding table: ${embeddingParams.toLocaleString()} params<br>vocab × d_model`);
	data.colors.push(data.embColor);
}

function appendSunburstLayer(data, lb, d_model, d_ff) {
	const layerId = `layer-${lb.layer}`;

	// Layer parent node
	data.ids.push(layerId);
	data.labels.push(`Layer ${lb.layer}`);
	data.parents.push('total');
	data.values.push(lb.total);
	data.hoverTexts.push(`Layer ${lb.layer}: ${lb.total.toLocaleString()} params`);
	data.colors.push('#475569');

	appendSunburstAttention(data, layerId, lb, d_model);
	appendSunburstFFN(data, layerId, lb, d_model, d_ff);
	appendSunburstNorm(data, layerId, lb, d_model);
}

function appendSunburstAttention(data, layerId, lb, d_model) {
	const attnId = `${layerId}-attn`;

	data.ids.push(attnId);
	data.labels.push('Attention');
	data.parents.push(layerId);
	data.values.push(lb.attention.total);
	data.hoverTexts.push(`Attention: ${lb.attention.total.toLocaleString()} params<br>Q + K + V + O projections`);
	data.colors.push(data.attnColor);

	const attnChildren = [
		{ key: 'q', label: 'W_Q', desc: `Query: ${d_model}×${d_model}` },
		{ key: 'k', label: 'W_K', desc: `Key: ${d_model}×${d_model}` },
		{ key: 'v', label: 'W_V', desc: `Value: ${d_model}×${d_model}` },
		{ key: 'o', label: 'W_O', desc: `Output: ${d_model}×${d_model}` }
	];

	attnChildren.forEach(({ key, label, desc }) => {
		appendSunburstLeaf(data, `${attnId}-${key}`, label, attnId, lb.attention[key], desc, data.attnColor);
	});
}

function appendSunburstFFN(data, layerId, lb, d_model, d_ff) {
	const ffnId = `${layerId}-ffn`;

	data.ids.push(ffnId);
	data.labels.push('FFN');
	data.parents.push(layerId);
	data.values.push(lb.ffn.total);
	const hasGate = (lb.ffn.wg || 0) > 0;
	data.hoverTexts.push(`FFN: ${lb.ffn.total.toLocaleString()} params<br>` + (hasGate ? 'W1 + b1 + gate + W2 + b2' : 'W1 + b1 + W2 + b2'));
	data.colors.push(data.ffnColor);

	const ffnChildren = [
		{ key: 'w1', label: 'W₁', desc: `Expansion: ${d_model}×${d_ff}` },
		{ key: 'b1', label: 'b₁', desc: `Bias: ${d_ff}` },
		{ key: 'w2', label: 'W₂', desc: `Compression: ${d_ff}×${d_model}` },
		{ key: 'b2', label: 'b₂', desc: `Bias: ${d_model}` }
	];
	if (hasGate) {
		ffnChildren.splice(2, 0,
			{ key: 'wg', label: 'W_g', desc: `SwiGLU gate: ${d_model}×${d_ff}` },
			{ key: 'bg', label: 'b_g', desc: `SwiGLU gate bias: ${d_ff}` }
		);
	}

	ffnChildren.forEach(({ key, label, desc }) => {
		appendSunburstLeaf(data, `${ffnId}-${key}`, label, ffnId, lb.ffn[key], desc, data.ffnColor);
	});
}

function appendSunburstNorm(data, layerId, lb, d_model) {
	const normId = `${layerId}-norm`;

	data.ids.push(normId);
	data.labels.push('LayerNorm');
	data.parents.push(layerId);
	data.values.push(lb.norm.total);
	data.hoverTexts.push(`LayerNorm: ${lb.norm.total.toLocaleString()} params<br>γ + β (pre-attn & pre-FFN)`);
	data.colors.push(data.normColor);

	appendSunburstLeaf(data, `${normId}-pre-attn`, 'Pre-Attn', normId, lb.norm.pre_attn,
		`Pre-Attention Norm: ${lb.norm.pre_attn.toLocaleString()} params<br>γ (${d_model}) + β (${d_model})`, data.normColor);

	appendSunburstLeaf(data, `${normId}-pre-ffn`, 'Pre-FFN', normId, lb.norm.pre_ffn,
		`Pre-FFN Norm: ${lb.norm.pre_ffn.toLocaleString()} params<br>γ₂ (${d_model}) + β₂ (${d_model})`, data.normColor);
}

function appendSunburstLeaf(data, id, label, parentId, value, hoverDesc, color) {
	data.ids.push(id);
	data.labels.push(label);
	data.parents.push(parentId);
	data.values.push(value);
	data.hoverTexts.push(`${label}: ${value.toLocaleString()} params<br>${hoverDesc}`);
	data.colors.push(color);
}

// ─── Plotly trace & layout construction ─────────────────────────────

function buildSunburstTrace(data) {
	return {
		type: 'sunburst',
		ids: data.ids,
		labels: data.labels,
		parents: data.parents,
		values: data.values,
		hovertext: data.hoverTexts,
		hoverinfo: 'text',
		branchvalues: 'total',
		marker: { colors: data.colors, line: { width: 1, color: '#fff' } },
		textinfo: 'label+percent parent',
		insidetextorientation: 'radial',
		maxdepth: 3
	};
}

function buildSunburstLayout() {
	return {
		title: { text: 'Parameter Distribution', font: { size: 14, color: '#1e293b' } },
		margin: { t: 40, b: 10, l: 10, r: 10 }
	};
}

function renderParamTable(layerBreakdowns, embeddingParams, grandTotal) {
	const tableDiv = document.getElementById('param-breakdown-table');
	if (!tableDiv) return;

	const fmt = (n) => n.toLocaleString();
	const pct = (n) => ((n / grandTotal) * 100).toFixed(1);

	const { totalAttn, totalFFN, totalNorm } = aggregateLayerTotals(layerBreakdowns);
	const d_model = inferDModelFromBreakdowns(layerBreakdowns);
	const vocab = window.persistentEmbeddingSpace ? Object.keys(window.persistentEmbeddingSpace) : [];

	let html = buildParamTableHeader();
	html += buildEmbeddingRow(embeddingParams, vocab.length, d_model, fmt, pct);
	html += buildAllLayerRows(layerBreakdowns, fmt, pct);
	html += buildTotalRow(grandTotal, totalAttn, totalFFN, fmt, pct);
	html += `</tbody></table>`;

	tableDiv.innerHTML = html;
}

function aggregateLayerTotals(layerBreakdowns) {
	let totalAttn = 0, totalFFN = 0, totalNorm = 0;
	layerBreakdowns.forEach(lb => {
		totalAttn += lb.attention.total;
		totalFFN += lb.ffn.total;
		totalNorm += lb.norm.total;
	});
	return { totalAttn, totalFFN, totalNorm };
}

function inferDModelFromBreakdowns(layerBreakdowns) {
	return layerBreakdowns.length > 0 ? (layerBreakdowns[0].norm.pre_attn / 2) : 0;
}

function buildParamTableHeader() {
	return `<table style="width:100%; border-collapse:collapse; font-family:'Inter',sans-serif; font-size:0.8rem;">
    <thead>
    <tr style="background:var(--mn-bg-subtle, #f1f5f9); border-bottom:2px solid var(--mn-border, #cbd5e1); color:var(--mn-text, #0f172a);">
	<th style="padding:6px 10px; text-align:left;">Component</th>
	<th style="padding:6px 10px; text-align:right;">Parameters</th>
	<th style="padding:6px 10px; text-align:right;">% of Total</th>
	<th style="padding:6px 10px; text-align:left;">Shape</th>
    </tr>
    </thead>
    <tbody>`;
}

function buildEmbeddingRow(embeddingParams, vocabSize, d_model, fmt, pct) {
	return `<tr style="background:color-mix(in srgb, var(--mn-accent) 10%, transparent); border-bottom:1px solid var(--mn-border, #e2e8f0);">
    <td style="padding:6px 10px; font-weight:600; color:var(--mn-accent);">Embeddings</td>
    <td style="padding:6px 10px; text-align:right; font-weight:600;">${fmt(embeddingParams)}</td>
    <td style="padding:6px 10px; text-align:right;">${pct(embeddingParams)}%</td>
    <td style="padding:6px 10px; color:var(--mn-text-muted);">${vocabSize} × ${d_model || '?'}</td>
    </tr>`;
}

function buildAllLayerRows(layerBreakdowns, fmt, pct) {
	return layerBreakdowns.map(lb => buildSingleLayerRows(lb, fmt, pct)).join('');
}

function buildSingleLayerRows(lb, fmt, pct) {
	let html = `<tr style="background:var(--mn-bg-subtle, #f8fafc); border-bottom:1px solid var(--mn-border, #f1f5f9); color:var(--mn-text, #0f172a);">
	<td style="padding:6px 10px; font-weight:600;" colspan="4">Layer ${lb.layer} — ${fmt(lb.total)} params (${pct(lb.total)}%)</td>
    </tr>`;

	html += buildLayerSubRow('Attention (Q+K+V+O)', '#3b82f6', lb.attention.total, '4 × (d×d)', fmt, pct);
	const hasGate = (lb.ffn.wg || 0) > 0;
	html += buildLayerSubRow(hasGate ? 'FFN (W₁+b₁+W_g+b_g+W₂+b₂)' : 'FFN (W₁+b₁+W₂+b₂)', '#f59e0b', lb.ffn.total,
		hasGate ? '3 × (d×d_ff) + 3 × bias' : 'd×d_ff + d_ff + d_ff×d + d', fmt, pct);
	html += buildLayerSubRow('LayerNorm (γ+β ×2)', '#10b981', lb.norm.total, '4 × d', fmt, pct, 'border-bottom:1px solid var(--mn-border, #e2e8f0);');

	return html;
}

function buildLayerSubRow(label, color, total, shape, fmt, pct, extraStyle = 'border-bottom:1px solid var(--mn-border, #f1f5f9);') {
	return `<tr style="${extraStyle}">
	<td style="padding:4px 10px 4px 30px; color:${color};">${label}</td>
	<td style="padding:4px 10px; text-align:right;">${fmt(total)}</td>
	<td style="padding:4px 10px; text-align:right;">${pct(total)}%</td>
	<td style="padding:4px 10px; color:var(--mn-text-muted);">${shape}</td>
    </tr>`;
}

function buildTotalRow(grandTotal, totalAttn, totalFFN, fmt, pct) {
	const attnVsFFN = totalAttn > 0 ? (totalFFN / totalAttn).toFixed(1) : '—';
	return `<tr style="background:color-mix(in srgb, var(--mn-emerald) 12%, transparent); border-top:2px solid var(--mn-emerald); font-weight:700;">
    <td style="padding:8px 10px;">Total</td>
    <td style="padding:8px 10px; text-align:right;">${fmt(grandTotal)}</td>
    <td style="padding:8px 10px; text-align:right;">100%</td>
    <td style="padding:8px 10px; color:var(--mn-emerald); font-weight:normal; font-size:0.75rem;">
	FFN is ${attnVsFFN}× the size of Attention
    </td>
    </tr>`;
}

function get_or_init_embeddings(tokens, d_model) {
	if (window.persistentEmbeddingSpace === null) {
		window.persistentEmbeddingSpace = {};
	}

	if (window.last_d_model !== d_model) {
		window.persistentEmbeddingSpace = {};
		window.last_d_model = d_model;
		reset_graph();
	}

	const space = window.persistentEmbeddingSpace;

	tokens.forEach(token => {
		if (!space[token]) {
			space[token] = Array.from({ length: d_model }, () =>
				parseFloat(gaussianRandom(-widthEmbeddingInit, widthEmbeddingInit).toFixed(nr_fixed))
			);
		}
	});

	const tokenSet = new Set(tokens);
	Object.keys(space).forEach(key => {
		if (!tokenSet.has(key)) {
			delete space[key];
		}
	});

	return space;
}

function _initKind() {
	return window.tmInitializer || 'xavier';
}

function _orthogonalMatrix(r, c) {
	const m = Array.from({ length: r }, () => Array.from({ length: c }, () => gaussianRandom()));
	const rows = r <= c;
	const n = rows ? r : c;
	const length = rows ? c : r;
	for (let a = 0; a < n; a++) {
		for (let b = 0; b < a; b++) {
			let dot = 0;
			for (let k = 0; k < length; k++) dot += rows ? m[a][k] * m[b][k] : m[k][a] * m[k][b];
			for (let k = 0; k < length; k++) {
				if (rows) m[a][k] -= dot * m[b][k];
				else m[k][a] -= dot * m[k][b];
			}
		}
		let norm = 0;
		for (let k = 0; k < length; k++) norm += rows ? m[a][k] * m[a][k] : m[k][a] * m[k][a];
		norm = Math.sqrt(norm) || 1;
		for (let k = 0; k < length; k++) {
			if (rows) m[a][k] /= norm;
			else m[k][a] /= norm;
		}
	}
	return m;
}

function initWeights(r, c, kind, residualScale) {
	kind = kind || _initKind();
	const fanIn = Math.max(1, r);
	const fanOut = Math.max(1, c);
	if (kind === 'orthogonal') return _orthogonalMatrix(r, c);
	if (kind === 'gpt2') {
		const std = 0.02 * (residualScale || 1);
		return Array.from({ length: r }, () => Array.from({ length: c }, () => gaussianRandom() * std));
	}
	if (kind === 'he') {
		const std = Math.sqrt(2 / fanIn);
		return Array.from({ length: r }, () => Array.from({ length: c }, () => gaussianRandom() * std));
	}
	if (kind === 'lecun') {
		const std = Math.sqrt(1 / fanIn);
		return Array.from({ length: r }, () => Array.from({ length: c }, () => gaussianRandom() * std));
	}
	if (kind === 'uniform') {
		const limit = 1 / Math.sqrt(fanIn);
		return Array.from({ length: r }, () => Array.from({ length: c }, () => Math.random() * 2 * limit - limit));
	}
	const limit = Math.sqrt(6 / (fanIn + fanOut));
	return Array.from({ length: r }, () =>
		Array.from({ length: c }, () => (Math.random() * 2 * limit) - limit)
	);
}

function renderInitializerHistogram() {
	const canvas = document.getElementById('transformer-init-hist');
	if (!canvas) return;
	if (!canvas._tmHistObserver && typeof ResizeObserver !== 'undefined') {
		// The first call can run before the config column has its final
		// width. Redraw whenever the box changes so the bitmap is never
		// stretched by the CSS width.
		canvas._tmHistObserver = new ResizeObserver(function () {
			renderInitializerHistogram();
		});
		canvas._tmHistObserver.observe(canvas);
	}
	const rect = canvas.getBoundingClientRect();
	if (rect.width < 40) return; // layout not ready yet; the observer retries
	const w = Math.max(220, rect.width);
	const h = Math.max(90, rect.height || 130);
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = Math.round(w * dpr);
	canvas.height = Math.round(h * dpr);
	const ctx = canvas.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	const kind = _initKind();
	const values = [];
	const matrix = initWeights(32, 32, kind);
	for (let i = 0; i < matrix.length; i++) for (let j = 0; j < matrix[i].length; j++) values.push(matrix[i][j]);
	let lo = Math.min.apply(null, values), hi = Math.max.apply(null, values);
	if (!isFinite(lo) || !isFinite(hi)) { lo = -1; hi = 1; }
	if (hi === lo) { hi = lo + 1; }
	const bins = 28, counts = new Array(bins).fill(0);
	for (const v of values) {
		const b = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / (hi - lo) * bins)));
		counts[b]++;
	}
	const maxC = Math.max.apply(null, counts) || 1;
	const padL = 8, padR = 8, padT = 8, padB = 18;
	const bw = (w - padL - padR) / bins;
	const ink = (typeof cssVar === 'function' ? cssVar('--mn-text') : '') || '#0f172a';
	const muted = (typeof cssVar === 'function' ? cssVar('--mn-text-secondary') : '') || '#64748b';
	const line = (typeof cssVar === 'function' ? cssVar('--mn-border') : '') || '#cbd5e1';
	ctx.strokeStyle = line;
	ctx.lineWidth = 1;
	ctx.beginPath(); ctx.moveTo(padL, h - padB); ctx.lineTo(w - padR, h - padB); ctx.stroke();
	for (let i = 0; i < bins; i++) {
		const bh = counts[i] / maxC * (h - padT - padB);
		ctx.fillStyle = 'rgba(59,130,246,.72)';
		ctx.fillRect(padL + i * bw + 1, h - padB - bh, Math.max(1, bw - 2), bh);
	}
	ctx.fillStyle = muted;
	ctx.font = '600 9px system-ui, sans-serif';
	ctx.textAlign = 'left';
	ctx.fillText(lo.toFixed(3), padL, h - 4);
	ctx.textAlign = 'right';
	ctx.fillText(hi.toFixed(3), w - padR, h - 4);
	ctx.textAlign = 'left';
	ctx.fillStyle = ink;
	ctx.font = '700 10px system-ui, sans-serif';
	ctx.fillText(kind + ' · sampled 32×32', padL, 12);
}

function applyTransformerInitializer(kind) {
	window.tmInitializer = kind || 'xavier';
	window.currentWeights = null;
	if (typeof run_transformer_demo === 'function') run_transformer_demo();
	renderInitializerHistogram();
}
window.applyTransformerInitializer = applyTransformerInitializer;

function tmStepFfnFormulaTex() {
	const kind = tmActivationKind();
	if (tmActivationIsGated(kind)) {
		return "\\operatorname{FFN}_{\\mathrm{SwiGLU}}(x) = W_2\\left(\\operatorname{SiLU}(W_1x+b_1)\\odot(W_gx+b_g)\\right)+b_2";
	}
	return "\\operatorname{FFN}(x) = W_2\\," + tmActivationLatex(kind) + "(W_1x+b_1)+b_2";
}

function _updateStepFfnFormula() {
	const el = document.getElementById('tm-step-ffn-formula');
	if (!el) return;
	const tex = tmStepFfnFormulaTex();
	el.setAttribute('data-tex', tex);
	try {
		if (window.temml && typeof temml.renderToString === 'function') {
			el.innerHTML = temml.renderToString(tex, { displayMode: true });
			el.setAttribute('data-tex-rendered', '1');
		}
	} catch (e) { /* leave the source for the next render pass */ }
}

function applyTransformerActivation(kind) {
	const next = TM_ACTIVATIONS[kind] ? kind : 'gelu';
	if (window.isTraining) return;
	window.tmActivation = next;
	window.currentWeights = null;
	const ffnContainer = document.getElementById('ffn-equations-container');
	if (ffnContainer) ffnContainer.innerHTML = '';
	_updateStepFfnFormula();
	if (typeof reset_graph === 'function') reset_graph();
	if (typeof run_transformer_demo === 'function') run_transformer_demo();
}
window.applyTransformerActivation = applyTransformerActivation;

window.showLayer = (containerId, layerIdx, numLayers) => {
    const activeContent = switchTab(containerId, layerIdx, numLayers,
        { content: 'layer-content', btn: 'layer-tab-btn' },
        { bg: '#bfdbfe' }, { bg: themeColor('#fff') }
    );

    const registryEntry = attentionRenderRegistry.get(containerId);
    if (registryEntry && registryEntry.instance) {
        registryEntry.instance._renderLayerContent(layerIdx);
    }

    const heatmaps = activeContent?.querySelectorAll('[id^="attn-heatmap-"]');
    if (heatmaps) heatmaps.forEach(hm => { try { Plotly.Plots.resize(hm); } catch(e) {} });

    // SCOPED, not global
    if (activeContent) _renderTemmlOnElements([activeContent]);
};


window.showHeadInLayer = (containerId, layerIdx, headIdx, numHeads) => {
    const activeContent = switchTab(`${containerId}-${layerIdx}`, headIdx, numHeads,
        { content: 'head-content', btn: 'head-tab-btn' },
        { bg: '#dbeafe', color: '#1e3a8a' }, { bg: '#2563eb', color: '#ffffff' }
    );

    const registryEntry = attentionRenderRegistry.get(containerId);
    if (registryEntry && registryEntry.instance) {
        registryEntry.instance._renderHeadContent(layerIdx, headIdx);
    }

    const heatmapDiv = activeContent?.querySelector('[id^="attn-heatmap-"]');
    if (heatmapDiv) { try { Plotly.Plots.resize(heatmapDiv); } catch(e) {} }

    // SCOPED, not global
    if (activeContent) _renderTemmlOnElements([activeContent]);
};

function calculate_positional_injection(tokens, d_model) {
	const injectedEncodings = computeInjectedEncodings(tokens, d_model);
	renderPositionalInjectionHtml(tokens, injectedEncodings, d_model);
	return injectedEncodings;
}

function computeInjectedEncodings(tokens, d_model) {
	const roundedSpace = {};
	tokens.forEach(t => {
		const vec = window.persistentEmbeddingSpace?.[t];
		roundedSpace[t] = vec
			? vec.map(v => parseFloat(v.toFixed(nr_fixed)))
			: new Array(d_model).fill(0);
	});
	return embedTokensWithPE(tokens, d_model, roundedSpace);
}

function renderPositionalInjectionHtml(tokens, injectedEncodings, d_model) {
	const resultsContainer = document.getElementById('transformer-pe-integration-results');
	if (!resultsContainer) return;

	const total = Math.max(1, tokens.length - 1);
	let head = '<tr><th scope="col" class="tm-pe-corner">Token</th><th scope="col" class="tm-pe-vector">Vector</th>';
	for (let d = 0; d < d_model; d++) head += `<th scope="col" class="tm-pe-dim">D${d}</th>`;
	head += '</tr>';

	let body = '';
	tokens.forEach((token, pos) => {
		const semanticVec = (window.persistentEmbeddingSpace && window.persistentEmbeddingSpace[token])
			? window.persistentEmbeddingSpace[token].map(v => parseFloat(v.toFixed(nr_fixed)))
			: Array.from({ length: d_model }, () => 0);

		const peVec = computePositionalEncoding(pos, d_model, posEmbedScalar);
		const combined = injectedEncodings[pos];

		body += buildInjectionRowHtml(token, pos, semanticVec, peVec, combined, total);
	});

	resultsContainer.innerHTML =
		'<div class="tm-pe-inject-wrap"><table class="tm-pe-inject-table">'
		+ '<thead>' + head + '</thead>'
		+ body
		+ '</table></div>';
}

function buildInjectionRowHtml(token, pos, semanticVec, peVec, combined, total) {
	const c = getPositionColor(pos, total, 'object');
	const color = `rgb(${c.r}, ${c.g}, ${c.b})`;
	const cells = (vec) => vec.map(v => `<td class="tm-pe-value">${v.toFixed(nr_fixed)}</td>`).join('');

	return `<tbody class="tm-pe-group" style="--tm-pe-token-color: ${color};">
		<tr class="tm-pe-row tm-pe-row--embed">
			<th scope="rowgroup" rowspan="3" class="tm-pe-token"><span class="tm-pe-pos">${pos}</span><span class="tm-pe-token-text">${escapeHtml(displayToken(token))}</span></th>
			<th scope="row" class="tm-pe-label">Embedding Vector</th>
			${cells(semanticVec)}
		</tr>
		<tr class="tm-pe-row tm-pe-row--pe">
			<th scope="row" class="tm-pe-label">PE (Sin/Cos)</th>
			${cells(peVec)}
		</tr>
		<tr class="tm-pe-row tm-pe-row--combined">
			<th scope="row" class="tm-pe-label">Combined</th>
			${cells(combined)}
		</tr>
	</tbody>`;
}

function render_positional_waves(d_model, tokens) {
    const containerId = 'transformer-pe-wave-plot';

    registerLazyRenderable(
        containerId,
        positionalWavesRegistry,
        positionalWavesObserver,
        { d_model, tokens },
        () => _execute_positional_waves_render(d_model, tokens),
        PlotState.loadingMarkup('Waiting for Positional Waves plot to load...')
    );
}

function _execute_positional_waves_render(d_model, tokens) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	const containerId = 'transformer-pe-wave-plot';
	const container = document.getElementById(containerId);
	if (!container) return;

	const traces = [];
	const resolution = 0.1;
	const seqLen = tokens.length;
	const maxPos = Math.max(1, seqLen);

	for (let i = 0; i < d_model; i++) {
		let x = [], y = [];
		for (let p = 0; p <= maxPos; p += resolution) {
			let div_term = Math.pow(10000, (2 * Math.floor(i / 2)) / d_model);
			let val = ((i % 2 === 0)
				? Math.sin(p / div_term)
				: Math.cos(p / div_term)) * posEmbedScalar;
			x.push(p);
			y.push(val);
		}
		traces.push({
			x: x, y: y, mode: 'lines',
			name: `Dim ${i} ${i % 2 === 0 ? 'Sin' : 'Cos'}`,
			line: { shape: 'spline', width: 2 }
		});
	}

	const tokenTotal = Math.max(1, tokens.length - 1);
	const tokenShapes = [];
	tokens.forEach((token, pos) => {
		const c = getPositionColor(pos, tokenTotal, 'object');
		const color = `rgb(${c.r}, ${c.g}, ${c.b})`;
		traces.push({
			x: [pos], y: [0], mode: 'markers+text',
			text: [displayToken(token)], textposition: 'top center',
			textfont: { color: color, size: 12 },
			marker: { size: 12, color: color, line: { color: themeColor('#ffffff'), width: 1 } },
			name: `Pos ${pos}: ${displayToken(token)}`, showlegend: false
		});
		if (tokens.length <= 40) {
			tokenShapes.push({
				type: 'line', x0: pos, x1: pos, y0: -1.1, y1: 1.1,
				line: { color: `rgba(${c.r}, ${c.g}, ${c.b}, 0.18)`, width: 1, dash: 'dot' },
				layer: 'below'
			});
		}
	});

	const axisTitleFont = { size: 12, color: themeColor('#64748b') };
	const tickFont = { size: 11, color: themeColor('#64748b') };

	const layout = {
		shapes: tokenShapes,
		title: {
			text: 'Sinusoidal Positional Waves',
			font: { size: 16, color: themeColor('#1e293b') }
		},
		margin: { t: 50, b: 50, l: 50, r: 20 },
		paper_bgcolor: 'rgba(0,0,0,0)',
		plot_bgcolor: 'rgba(0,0,0,0)',
		font: { color: themeColor('#475569') },
		xaxis: {
			title: { text: 'Token Position', font: axisTitleFont },
			gridcolor: themeColor('#f1f5f9'),
			zerolinecolor: themeColor('#e2e8f0'),
			tickfont: tickFont
		},
		yaxis: {
			title: { text: 'PE Value', font: axisTitleFont },
			range: [-1.1, 1.1],
			gridcolor: themeColor('#f1f5f9'),
			zerolinecolor: themeColor('#e2e8f0'),
			tickfont: tickFont
		},
		hoverlabel: { bgcolor: themeColor('#1e293b'), font: { color: themeColor('#f8fafc'), size: 12 } }
	};

	Plotly.react(containerId, traces, layout, { responsive: true, displayModeBar: false });
}

function run_transformer_demo(activeId = null) {
	if (window.__tmPlotDragging) {
		window.__tmVisualDeferred = true;
		return;
	}
	const trainingInput = document.getElementById('transformer-training-data');
	const masterInput = document.getElementById('transformer-master-token-input');

	if (!trainingInput || !masterInput) return;

	// 1. Tokenize both for logic
	const trainingTokens = transformer_tokenize_render(trainingInput.value, null);
	// The inference prompt has no EOS: the next token is predicted from the
	// last real prompt token, not from a marker the model never saw as input.
	const masterTokens = transformer_tokenize_render(masterInput.value, null, false);

	// 2. BPE visualization: respect the toggle mode
	const vizMode = window.tlabVisualizationMode || 'train';
	const vizSourceValue = (vizMode === 'inference')
		? masterInput.value
		: trainingInput.value;
	const vizTokens = transformer_tokenize_render(vizSourceValue, "transformer-viz-bpe", vizMode !== 'inference');

	// 3. Run the network
	run_and_visualize_network(vizTokens, trainingTokens, masterTokens);
	// The embedding space is populated inside the network step. Re-render the
	// tokenizer chips here so the vocabulary IDs are real numbers instead of "?".
	const vizContainer = document.getElementById("transformer-viz-bpe");
	if (vizContainer) renderTokenChips(vizContainer, vizTokens);

	show_nr_of_params();

	// TDA live: keep a "current state" snapshot even when not training
	if (window.TDALive && !window.isTraining) {
		const { d_model, n_layers, n_heads } = getTransformerConfig();
		const trainTokens = transformer_tokenize_render(trainingInput.value, null);
		window.TDALive.captureEpoch({
			epoch: -1,
			tokens: trainTokens,
			d_model, n_layers, n_heads,
			weights: window.currentWeights,
			prevWeights: null,
			loss: null
		});
	}

	// Keep the Probability Flow residual-write chart in step with the new
	// weights/token position (the river itself may already be rendered).
	if (typeof _themeriver_render_residual_contrib === 'function' &&
		document.getElementById('transformer-residual-contrib-plot')) {
		const tokenSel = document.getElementById('themeriver-token-select');
		const tokenIdx = tokenSel ? (parseInt(tokenSel.value) || 0) : 0;
		_themeriver_render_residual_contrib(tokenIdx, getTransformerConfig().d_model);
	}
	if (typeof _themeriver_render_residual_3d === 'function' &&
		document.getElementById('transformer-residual-stream-3d')) {
		_themeriver_render_residual_3d();
	}
}

function scrollToRunStep(attempt) {
	attempt = attempt || 0;
	const step = new URLSearchParams(location.search).get('step');
	if (!step) return;
	const target = document.getElementById('step-' + step);
	if (!target) return;
	target.scrollIntoView({ behavior: 'auto', block: 'start' });
	// The loader / resume banner can move the page after this runs; retry
	// briefly until the section actually sits at the top.
	if (attempt < 2 && Math.abs(target.getBoundingClientRect().top) > 8) {
		setTimeout(() => scrollToRunStep(attempt + 1), 700);
	}
}

function get_init_weights(n_layers, d_model, d_ff) {
	const weights = [];
	if (!d_ff) {
		const cfg = getTransformerConfig();
		d_ff = (cfg && cfg.d_ff) || d_model * 4;
	}
	d_ff = Math.max(1, parseInt(d_ff, 10) || d_model * 4);

	for (let n = 0; n < n_layers; n++) {
		const layer = {
			// Norm 1 (Pre-Attention)
			gamma: new Array(d_model).fill(1.0),
			beta: new Array(d_model).fill(0.0),

			// Attention
			attention: {
				query: initWeights(d_model, d_model, _initKind()),
				key: initWeights(d_model, d_model, _initKind()),
				value: initWeights(d_model, d_model, _initKind()),
				output: initWeights(d_model, d_model, _initKind(), 1 / Math.sqrt(2 * n_layers))
			},

			// Norm 2 (Pre-FFN) -- NEW: Separate norm for the second block
			gamma2: new Array(d_model).fill(1.0),
			beta2: new Array(d_model).fill(0.0),

			// Feed-Forward Network
			W1: initWeights(d_model, d_ff, _initKind()),
			b1: new Array(d_ff).fill(0),
			W2: initWeights(d_ff, d_model, _initKind(), 1 / Math.sqrt(2 * n_layers)),
			b2: new Array(d_model).fill(0)
		};
		if (tmActivationIsGated()) {
			layer.Wg = initWeights(d_model, d_ff, _initKind());
			layer.bg = new Array(d_ff).fill(0);
		}
		weights.push(layer);
	}

	show_nr_of_params();

	return weights;
}

function validateTrainingPreconditions(status) {
	const trainingData = document.getElementById('transformer-training-data').value;
	const preCheckTokens = transformer_tokenize_render(trainingData, null);

	if (preCheckTokens.length < 2) {
		status.style.display = 'block';
		status.innerText = 'Need at least 2 tokens in training data.';
		return null;
	}

	return preCheckTokens;
}

function initTrainingSession(btn, status) {
	window.isTraining = true;
	lockArchitectureControls(true);   // ← ADD THIS LINE
	btn.classList.add('active');
	btn.innerText = 'Stop Training';
	status.style.display = 'block';

	window.lossHistory = [];
	reset_graph();
	showTrainingProgressBar();
	if (window.TDALive) window.TDALive.beginSession();

	return {
		lr:       parseFloat(document.getElementById('train-lr').value) || 0.05,
		epochs:   parseInt(document.getElementById('train-epochs').value) || 500,
		optType:  (document.querySelector('input[name="train-optimizer-choice"]:checked') || {}).value || 'adam',
	};
}

function createOptimizer(optType, lr) {
	if (optType === 'adam')    return tf.train.adam(lr);
	if (optType === 'rmsprop') return tf.train.rmsprop(lr);
	return tf.train.sgd(lr);
}

function computeAndApplyGradients(tokens, weightVars, d_model, n_layers, n_heads, allVars, optimizer, clipValue) {
	const { value: cost, grads } = tf.variableGrads(
		() => tidy(() => calculate_tf_loss(tokens, weightVars, d_model, n_layers, n_heads)),
		allVars
	);

	const clippedGrads = {};
	for (const name in grads) {
		clippedGrads[name] = tf.clipByValue(grads[name], -clipValue, clipValue);
	}
	optimizer.applyGradients(clippedGrads);

	for (const name in grads) {
		dispose(grads[name]);
		dispose(clippedGrads[name]);
	}

	return cost;
}

function formatETA(ms) {
	if (isNaN(ms) || ms < 0) return "Calculating...";
	let seconds = Math.floor(ms / 1000);
	const hours   = Math.floor(seconds / 3600);
	seconds %= 3600;
	const minutes = Math.floor(seconds / 60);
	seconds %= 60;
	return [hours, minutes, seconds]
		.map(v => v < 10 ? "0" + v : v)
		.join(":");
}

function disposeWeightVars(weightVars) {
	if (!weightVars) return;
	weightVars.layers.forEach(layer => {
		dispose(layer.wq);
		dispose(layer.wk);
		dispose(layer.wv);
		dispose(layer.wo);
		dispose(layer.gamma);
		dispose(layer.beta);
		dispose(layer.gamma2);
		dispose(layer.beta2);
		dispose(layer.w1);
		dispose(layer.b1);
		dispose(layer.w2);
		dispose(layer.b2);
	});
	dispose(weightVars.embeddings);
}

function finalizeTrainingSession(btn, status, completedAll) {
	window.isTraining = false;
	lockArchitectureControls(false);  // ← ADD THIS LINE
	btn.classList.remove('active');
	btn.innerText = 'Train Model';
	status.innerText += completedAll ? " Training Complete!" : " Training Stopped.";
	hideTrainingProgressBar();
	if (window.TDALive) window.TDALive.endSession();
	if (typeof render_token_picker === 'function') render_token_picker();
	window.dispatchEvent(new CustomEvent("tm:training-end"));
}

async function tmWithCpuBackend(fn) {
	let prev = null;
	try {
		if (typeof tf.ready === 'function') await tf.ready();
		prev = tf.getBackend();
	} catch (e) { prev = null; }
	let switched = false;
	if (prev && prev !== 'cpu') {
		try { await tf.setBackend('cpu'); await tf.ready(); switched = true; } catch (e) { switched = false; }
	}
	try {
		return await fn();
	} finally {
		if (switched) {
			try { await tf.setBackend(prev); await tf.ready(); } catch (e) { /* stay on cpu */ }
		}
	}
}

async function _runTrainingSession(lr, epochs, optType, tokens, d_model, n_layers, n_heads, btn, status) {
	const optimizer = createOptimizer(optType, lr);

	ensureWeightsAndEmbeddings(tokens, n_layers, d_model);
	if (_forceFullTransformerVisualization) _forceFullTransformerVisualization();

	const weightVars = convert_weights_to_tensors(window.currentWeights);
	const allVars    = collectTrainableVars(weightVars);
	const startTime  = performance.now();
	let completedAll = true;

	// Training is CPU-heavy; the expensive visual rebuild is throttled so the
	// page keeps responding to hover/scroll/slider input while it runs. Longer
	// contexts make the rebuild more expensive, so the interval scales with it.
	const _ctx = getContextSize();

	for (let i = 0; i < epochs; i++) {
		if (!window.isTraining) { completedAll = false; break; }
		/* While the reader rotates a 3D plot, keep the main thread free:
		   the gradient step would block the camera for hundreds of ms. */
		while (window.__tmPlotDragging && window.isTraining) {
			await new Promise(function (resolve) { setTimeout(resolve, 30); });
		}
		if (!window.isTraining) { completedAll = false; break; }
		const isLast = (i === epochs - 1);
		// Every epoch must reach the plots: the reader sees the weights move.
		await runSingleEpoch(i, epochs, tokens, weightVars, allVars, optimizer, d_model, n_layers, n_heads, status, startTime, true);
		// Yield a frame even when the visual sync was skipped.
		await tf.nextFrame();
	}

	// Sync final weights back to JS arrays BEFORE disposing
	window.currentWeights = await convert_tensors_to_weights(weightVars);

	// NOW dispose all tf.variables
	disposeWeightVars(weightVars);

	// Also dispose the optimizer's internal state
	dispose(optimizer);

	// Reflect the final (or last stopped) state once the tensors are gone.
	run_transformer_demo();

	finalizeTrainingSession(btn, status, completedAll);
}

async function train_transformer() {
	const { d_model, n_layers, n_heads } = getTransformerConfig();
	const btn    = document.querySelector('.train-btn');
	const status = document.getElementById('training-status');

	if (!validateTrainingPreconditions(status)) return;
	if (window.isTraining) { window.isTraining = false; return; }

	const { lr, epochs, optType } = initTrainingSession(btn, status);

	const tokens = getTrainingTokens();
	if (tokens.length === 0) { finalizeTrainingSession(btn, status, false); return; }

	await tmWithCpuBackend(function () {
		return _runTrainingSession(lr, epochs, optType, tokens, d_model, n_layers, n_heads, btn, status);
	});
}

function getTrainingTokens() {
	const trainingData = document.getElementById('transformer-training-data').value;
	return transformer_tokenize_render(trainingData, null);
}

function ensureWeightsAndEmbeddings(tokens, n_layers, d_model) {
	if (!window.currentWeights) {
		window.currentWeights = get_init_weights(n_layers, d_model);
	}
	get_or_init_embeddings(tokens, d_model);
}

async function runSingleEpoch(epochIdx, totalEpochs, tokens, weightVars, allVars, optimizer, d_model, n_layers, n_heads, status, startTime, doVisualSync = true) {
	const clipValue = 1.0;

	// TDA live: snapshot the weights BEFORE the gradient step so we can
	// compute the weight deltas (W_new - W_prev) for this epoch.
	const tdaPrevWeights = (doVisualSync && window.TDALive && window.currentWeights)
		? JSON.parse(JSON.stringify(window.currentWeights))
		: null;

	// Gradient step
	const cost = computeAndApplyGradients(
		tokens, weightVars, d_model, n_layers, n_heads, allVars, optimizer, clipValue
	);

	const lossValue = await cost.data();
	window.lossHistory.push(lossValue[0]);

	// Progress & ETA
	updateEpochProgress(epochIdx, totalEpochs, lossValue[0], startTime, status);

	if (doVisualSync) {
		// Sync state
		await syncTrainingState(weightVars);

		// TDA live: capture residual stream + weight deltas for this epoch
		if (window.TDALive && !window.__tmPlotDragging) {
			window.TDALive.captureEpoch({
				epoch: epochIdx,
				tokens,
				d_model, n_layers, n_heads,
				weights: window.currentWeights,
				prevWeights: tdaPrevWeights,
				loss: lossValue[0]
			});
		}
		window.dispatchEvent(new CustomEvent("tm:training-tick", { detail: { epoch: epochIdx + 1 } }));
	} else if (!window.__tmPlotDragging && typeof window.tmFeaturePlotsVisible === "function" && window.tmFeaturePlotsVisible()) {
		/* Keep the visible feature-migration plots in step with every epoch
		   without rebuilding the whole visualization. */
		window.currentWeights = await convert_tensors_to_weights(weightVars);
		if (typeof window.tmSyncFeatureTrace === "function") {
			window.tmSyncFeatureTrace(tokens, window.currentWeights, d_model, n_heads, n_layers);
		}
	}

	dispose(cost);
}

function updateEpochProgress(epochIdx, totalEpochs, loss, startTime, status) {
	updateTrainingProgressBar(epochIdx + 1, totalEpochs, loss);

	const elapsed         = performance.now() - startTime;
	const avgTimePerEpoch = elapsed / (epochIdx + 1);
	const etaMs           = (totalEpochs - (epochIdx + 1)) * avgTimePerEpoch;
	status.innerText = `Epoch ${epochIdx + 1}: Loss = ${loss.toFixed(6)} | ETA: ${formatETA(etaMs)}`;
}

async function syncTrainingState(weightVars) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	renderLossGraph();
	window.currentWeights = await convert_tensors_to_weights(weightVars);
	run_transformer_demo();
	/* run_transformer_demo rebuilt __tmLayerTrace synchronously; redraw the
	   visible feature-migration plots with the fresh vectors instead of
	   waiting for the debounced tm:transformer-data listener. */
	if (typeof window.tmRefreshFeaturePlots === "function") {
		window.tmRefreshFeaturePlots({ visibleOnly: true });
	}
	await tf.nextFrame();
	calculate_vector_math();
	tled_syncTableFromSpace();
}




function convert_weights_to_tensors(weights) {
	const vocab = Object.keys(window.persistentEmbeddingSpace);
	const embMatrix = vocab.map(word => window.persistentEmbeddingSpace[word]);

	const vars = {
		layers: weights.map(layer => {
			const layerVars = {
				// Attention Weights
				wq: tf.variable(tensor2d(layer.attention.query)),
				wk: tf.variable(tensor2d(layer.attention.key)),
				wv: tf.variable(tensor2d(layer.attention.value)),
				wo: tf.variable(tensor2d(layer.attention.output)),

				// Layer Norm 1 Parameters
				gamma: tf.variable(tensor1d(layer.gamma)),
				beta: tf.variable(tensor1d(layer.beta)),

				// Layer Norm 2 Parameters (NEW)
				gamma2: tf.variable(tensor1d(layer.gamma2 || new Array(layer.gamma.length).fill(1.0))),
				beta2: tf.variable(tensor1d(layer.beta2 || new Array(layer.beta.length).fill(0.0))),

				// FFN Weights
				w1: tf.variable(tensor2d(layer.W1)),
				b1: tf.variable(tensor1d(layer.b1)),
				w2: tf.variable(tensor2d(layer.W2)),
				b2: tf.variable(tensor1d(layer.b2))
			};
			if (layer.Wg) {
				layerVars.wg = tf.variable(tensor2d(layer.Wg));
				layerVars.bg = tf.variable(tensor1d(layer.bg));
			}
			return layerVars;
		}),
		embeddings: tf.variable(tensor2d(embMatrix)),
		vocab_map: vocab
	};
	return vars;
}

function calculate_tf_loss(tokens, vars, d_model, n_layers, n_heads) {
	if (n_heads === undefined) n_heads = getTransformerConfig().n_heads;

	const d_k = d_model / n_heads;
	const thiscontextSize = Math.min(getContextSize(), tokens.length - 1);

	if (thiscontextSize < 1) {
		console.error("Context must have at least 2 elements");
		return scalar(100);
	}

	const mask = buildCausalMask(thiscontextSize);
	const losses = collectWindowLosses(tokens, vars, d_model, n_layers, n_heads, d_k, thiscontextSize, mask);

	dispose(mask);

	if (losses.length === 0) return scalar(10);
	return addN(losses).div(scalar(losses.length));
}

function buildCausalMask(contextSize) {
	return tidy(() => {
		const ones = tf.ones([contextSize, contextSize]);
		const upperTriangle = tf.linalg.bandPart(ones, 0, -1);
		const diagonal = tf.linalg.bandPart(ones, 0, 0);
		return tf.sub(upperTriangle, diagonal).mul(scalar(1e9));
	});
}

function collectWindowLosses(tokens, vars, d_model, n_layers, n_heads, d_k, contextSize, mask) {
	const losses = [];

	for (let startIdx = 0; startIdx < tokens.length - contextSize; startIdx++) {
		const loss = tidy(() => {
			const inputIds  = mapTokensToIds(tokens, startIdx, contextSize, vars.vocab_map);
			const targetIds = mapTokensToIds(tokens, startIdx + 1, contextSize, vars.vocab_map);

			let x = embedAndEncodePositions(inputIds, vars.embeddings, d_model);

			x = applyTransformerLayers(x, vars.layers, n_layers, n_heads, d_k, contextSize, d_model, mask);

			const logits = tf.matMul(x, vars.embeddings.transpose());
			const labels = tf.oneHot(tensor1d(targetIds, 'int32'), vars.vocab_map.length);
			return tf.losses.softmaxCrossEntropy(labels, logits);
		});

		losses.push(loss);
	}

	return losses;
}

function mapTokensToIds(tokens, startIdx, contextSize, vocabMap) {
	return tokens.slice(startIdx, startIdx + contextSize)
		.map(t => vocabMap.indexOf(t));
}

function embedAndEncodePositions(inputIds, embeddingsTensor, d_model) {
	let x = tf.gather(embeddingsTensor, tensor1d(inputIds, 'int32'));

	const peTensor = tidy(() => {
		const pos = tf.range(0, inputIds.length, 1).reshape([inputIds.length, 1]);
		const i = tf.range(0, d_model, 1).reshape([1, d_model]);
		const divTerm = tf.pow(
			scalar(10000),
			i.div(scalar(2)).floor().mul(scalar(2)).div(scalar(d_model))
		);
		const args = pos.div(divTerm);
		return tf.where(
			i.mod(scalar(2)).equal(scalar(0)),
			tf.sin(args),
			tf.cos(args)
		).mul(scalar(posEmbedScalar));
	});

	return add(x, peTensor);
}

function applyTransformerLayers(x, layers, n_layers, n_heads, d_k, contextSize, d_model, mask) {
	for (let i = 0; i < n_layers; i++) {
		x = applySingleTransformerLayer(x, layers[i], n_heads, d_k, contextSize, d_model, mask);
	}
	return x;
}

function applySingleTransformerLayer(x, layer, n_heads, d_k, contextSize, d_model, mask) {
	// Pre-LN + Multi-Head Attention
	const normX = tf_layer_norm(x, layer.gamma, layer.beta);
	const attnOutput = computeTfMultiHeadAttention(normX, layer, n_heads, d_k, contextSize, d_model, mask);
	x = add(x, attnOutput);

	// Pre-LN + FFN
	const normX2 = tf_layer_norm(x, layer.gamma2, layer.beta2);
	const kind = tmActivationKind();
	let ffn;
	if (tmActivationIsGated(kind) && layer.wg) {
		const gate = tf_silu(add(tf.matMul(normX2, layer.w1), layer.b1));
		const value = add(tf.matMul(normX2, layer.wg), layer.bg);
		ffn = add(tf.matMul(tf.mul(gate, value), layer.w2), layer.b2);
	} else {
		const denseKind = tmActivationIsGated(kind) ? 'silu' : kind;
		ffn = tf_activation(denseKind, add(tf.matMul(normX2, layer.w1), layer.b1));
		ffn = add(tf.matMul(ffn, layer.w2), layer.b2);
	}
	return add(x, ffn);
}

function computeTfMultiHeadAttention(normX, layer, n_heads, d_k, contextSize, d_model, mask) {
	const q = tf.matMul(normX, layer.wq);
	const k = tf.matMul(normX, layer.wk);
	const v = tf.matMul(normX, layer.wv);

	const qHeads = q.reshape([contextSize, n_heads, d_k]).transpose([1, 0, 2]);
	const kHeads = k.reshape([contextSize, n_heads, d_k]).transpose([1, 0, 2]);
	const vHeads = v.reshape([contextSize, n_heads, d_k]).transpose([1, 0, 2]);

	let scores = tf.matMul(qHeads, kHeads.transpose([0, 2, 1]))
		.div(tf.sqrt(scalar(d_k)));

	scores = tf.sub(scores, mask.expandDims(0));

	const attnWeights = tf.softmax(scores, -1);
	const context = tf.matMul(attnWeights, vHeads);

	const concat = context.transpose([1, 0, 2]).reshape([contextSize, d_model]);
	return tf.matMul(concat, layer.wo);
}

function collectTrainableVars(weightVars) {
	const vars = [];
	weightVars.layers.forEach(l => {
		vars.push(
			l.wq, l.wk, l.wv, l.wo,
			l.gamma, l.beta, l.gamma2, l.beta2,
			l.w1, l.b1, l.w2, l.b2
		);
		if (l.wg) vars.push(l.wg, l.bg);
	});
	vars.push(weightVars.embeddings);
	return vars;
}

async function convert_tensors_to_weights(vars) {
	const newWeights = [];
	for (const layer of vars.layers) {
		const outLayer = {
			attention: {
				query: (await layer.wq.array()),
				key: (await layer.wk.array()),
				value: (await layer.wv.array()),
				output: (await layer.wo.array())
			},
			W1: await layer.w1.array(),
			b1: await layer.b1.array(),
			W2: await layer.w2.array(),
			b2: await layer.b2.array(),
			gamma: await layer.gamma.array(),
			beta: await layer.beta.array(),
			gamma2: await layer.gamma2.array(),
			beta2: await layer.beta2.array()
		};
		if (layer.wg) {
			outLayer.Wg = await layer.wg.array();
			outLayer.bg = await layer.bg.array();
		}
		newWeights.push(outLayer);
	}

	// Sync embeddings back to the global persistent space
	const embArray = await vars.embeddings.array();
	vars.vocab_map.forEach((word, i) => {
		window.persistentEmbeddingSpace[word] = embArray[i];
	});

	return newWeights;
}

function renderLossGraph() {
	if (window.__tmPlotDragging) return;
	if (!window.lossHistory || window.lossHistory.length === 0) {
		drawTrainingPlaceholder();
		return;
	}

	const lineColor = themeColor('#10b981');
	const trace = {
		x: Array.from({length: window.lossHistory.length}, (_, i) => i),
		y: window.lossHistory,
		type: 'scatter',
		mode: 'lines',
		line: { color: lineColor, width: 2 }
	};

	const axisTitleFont = { size: 11, color: themeColor('#64748b') };
	const tickFont = { size: 11, color: themeColor('#64748b') };

	const layout = {
		title: { text: 'Training Loss', font: { size: 12, color: themeColor('#1e293b') } },
		margin: { t: 30, b: 30, l: 40, r: 10 },
		paper_bgcolor: 'rgba(0,0,0,0)',
		plot_bgcolor: 'rgba(0,0,0,0)',
		dragmode: false,
		font: { color: themeColor('#475569') },
		xaxis: {
			title: { text: 'Total Epochs', font: axisTitleFont },
			gridcolor: themeColor('#f1f5f9'),
			zerolinecolor: themeColor('#e2e8f0'),
			tickfont: tickFont
		},
		yaxis: {
			title: { text: 'Loss', font: axisTitleFont },
			gridcolor: themeColor('#f1f5f9'),
			zerolinecolor: themeColor('#e2e8f0'),
			tickfont: tickFont
		},
		hoverlabel: { bgcolor: themeColor('#1e293b'), font: { color: themeColor('#f8fafc'), size: 12 } }
	};

	// Loss panel is always mounted at a fixed height; just render into it.
	Plotly.react('training-loss-plot', [trace], layout, { responsive: true, displayModeBar: false });
}

function handleWeightReinit(d_model, n_heads, n_layers) {
	const d_ff = getTransformerConfig().d_ff;
	const needsReinit = !window.currentWeights ||
		window.currentWeights.length !== n_layers ||
		window.last_d_model !== d_model ||
		window.last_n_heads !== n_heads ||
		window.last_d_ff !== d_ff;

	if (needsReinit) {
		if (window.tmResetPlotViews) window.tmResetPlotViews();
		window.currentWeights = get_init_weights(n_layers, d_model, d_ff);
		window.last_d_model = d_model;
		window.last_n_heads = n_heads;
		window.last_d_ff = d_ff;
		window._cachedFinalProjection = null;

		reset_graph();
		calculate_vector_math();

		// Clear the global migration container
		const migrationContainer = document.getElementById('transformer-migration-plots-container');
		if (migrationContainer) {
			// Dispose any ECharts instances inside before clearing
			migrationContainer.querySelectorAll('[id^="migration-layer-"]').forEach(el => {
				const chart = echarts.getInstanceByDom(el);
				if (chart) dispose(chart);
			});
			migrationContainer.innerHTML = '';
			transformerLabVisMigrationDataRegistry.clear();
		}

		// Also clear per-layer migration containers inside unified tabs
		const ffnContainer = document.getElementById('ffn-equations-container');
		if (ffnContainer) {
			ffnContainer.querySelectorAll('[id$="-migration-container"]').forEach(el => {
				// Dispose ECharts on any plot divs inside
				el.querySelectorAll('[id^="migration-layer-"]').forEach(plotEl => {
					const chart = echarts.getInstanceByDom(plotEl);
					if (chart) dispose(chart);
				});
				el.innerHTML = '';
			});
			// Force full rebuild of unified tabs since d_model changed
			ffnContainer.innerHTML = '';
		}

		// Clear multi-layer attention registry so stale layer data doesn't persist
		multiLayerAttentionRegistry.clear();

		window.tlab_trajectory_collector = null;
		const oldTrajDiv = document.getElementById('transformer-trajectory-full-path');
		if (oldTrajDiv) {
			// Dispose any ECharts or Plotly on the trajectory div
			const trajChart = echarts.getInstanceByDom(oldTrajDiv);
			if (trajChart) dispose(trajChart);
			oldTrajDiv.remove();
		}
		trajectoryRenderRegistry.delete('transformer-trajectory-full-path');
	}

	const themeRiverDiv = document.getElementById('transformer-themeriver-plot');
	if (themeRiverDiv) {
		const trChart = echarts.getInstanceByDom(themeRiverDiv);
		if (trChart) dispose(trChart);
	}
	const themeRiverWrapper = document.getElementById('themeriver-wrapper');
	if (themeRiverWrapper) themeRiverWrapper.remove();
	themeRiverRegistry.clear();

	return needsReinit;
}

function renderPreAttentionVisualizations(knownTokens, trainingTokens, d_model, n_heads, n_layers, temperature) {
	window.persistentEmbeddingSpace = get_or_init_embeddings(trainingTokens, d_model);
	tled_updateVectorPlaceholder(window.persistentEmbeddingSpace);
	render_token_picker();
	render_embedding_plot(d_model);
	tled_initEditor();

	calculate_positional_injection(knownTokens, d_model);
	render_positional_waves(d_model, knownTokens);

	const h0 = render_positional_shift_plot(knownTokens, d_model);

	return h0;
}

function prepareMigrationState(needsReinit) {
	const migrationContainer = document.getElementById('transformer-migration-plots-container');
	if (migrationContainer && !needsReinit) {
		// Mark all migration entries as needing re-render.
		// NOTE: The IntersectionObserver will handle entries that scroll INTO
		// view later. For entries already in the viewport, the caller
		// (renderForwardPassOrPlaceholder) must explicitly check and re-render
		// them after the forward pass completes.
		transformerLabVisMigrationDataRegistry.forEach((val, key) => {
			val.rendered = false;
		});
	}

	window._activeMigrationIds = new Set();

	if (window.tlab_trajectory_collector) {
		window.tlab_trajectory_collector.steps = {};
	}

	const oldTrajDiv = document.getElementById('transformer-trajectory-full-path');
	if (oldTrajDiv) {
		const trajEntry = trajectoryRenderRegistry.get('transformer-trajectory-full-path');
		if (trajEntry) {
			trajEntry.rendered = false;
		}
	}

	themeRiverRegistry.forEach((val) => { val.rendered = false; });
}

function runVisualizedLayer0(h0, tokensWithPositional, knownTokens, weights, d_model, n_heads) {
	const layer = weights[0];
	const normH0 = calculateLayerNorm(h0, layer.gamma, layer.beta);
	const headData = causalMultiHeadAttention(normH0, layer.attention, d_model, n_heads);
	const virtualContainerId = "unified-attention-engine";
	const engine = new AttentionEngine({ d_model, n_heads, containerId: virtualContainerId, weights: layer.attention });
	engine.forward(normH0, tokensWithPositional, knownTokens);
	const regEntry = attentionRenderRegistry.get(virtualContainerId);
	if (regEntry) { regEntry.headData = headData; regEntry.rendered = false; }
	const multiHeadOutput = h0.map((_, tIdx) => [].concat(...headData.map(hd => hd.context[tIdx])));
	const Wo_layer0 = layer.attention.output;
	const projected = matMul(multiHeadOutput, Wo_layer0);
	const h1 = matAdd(h0, projected);
	const h2 = run_ffn_block(h1, layer, true, 0, knownTokens);
	const ffn0 = (window.__tmFFNTrace || [])[0];
	if (window.Prov && ffn0 && tmActivationKind() === 'gelu') {
		window.Prov.recordFfn(0, {
			gamma2: ffn0.gamma2, beta2: ffn0.beta2, norm2: ffn0.normed_h1,
			W1: ffn0.W1, b1: ffn0.b1, outL1: ffn0.out_L1,
			W2: ffn0.W2, b2: ffn0.b2, outFFN: ffn0.out_FFN,
			h2: ffn0.h2, h1: ffn0.h1
		});
	}
	if (window.Prov) window.Prov.recordLayer(0, {
		d_model, n_heads,
		h_in: h0,
		norm: normH0,
		gamma: layer.gamma,
		beta: layer.beta,
		Wo: Wo_layer0,
		concat: multiHeadOutput,
		proj: projected,
		h1,
		tokens: knownTokens,
		headData,
		attention: layer.attention
	});
	if (!window.__tmLayerTrace) window.__tmLayerTrace = [];
	window.__tmLayerTrace[0] = { h_in: h0, h_attn: h1, h_out: h2, headData, tokenStrings: knownTokens, normH: normH0, concat: multiHeadOutput, projected, Wo: Wo_layer0, gamma: layer.gamma, beta: layer.beta, ffn: (window.__tmFFNTrace || [])[0] };
	ensureFFNLayerContainers(0);
	return h2;
}

function _h1NamingForLayer(layerIndex) {
	const L = layerIndex + 1;
	const sup = `^{(${L})}`;
	const base = layerIndex * 2;
	const hInName = `h_{${base}}`;
	const hOutName = `h_{${base + 1}}`;
	const hInStage = layerIndex === 0
		? 'emb. + PE'
		: `out layer ${layerIndex}`;
	return { L, sup, hInName, hOutName, hInStage };
}

function buildH1NormHtmlForLayer(h0, normH0, gamma, beta, ts, naming) {
	const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
	const { sup, hInName, hInStage } = naming;

	return `
    <p style="font-weight:bold; color:#065f46;">Pre-Layer Normalization (applied <em>before</em> the sublayer)</p>
    ${_tmStepWhy("attn-pre-ln")}

    <div style="margin-bottom:15px;">
    <p style="font-size:0.85rem; color:#1e40af;">1. Normalize $${hInName}${sup}$ before attention:</p>
    $$ \\text{LayerNorm}(\\underbrace{${hInName}${sup}}_{\\text{${hInStage}}}) = \\underbrace{\\gamma${sup}}_{\\substack{\\text{Learnable} \\\\ \\text{Scale Parameter}}} \\underbrace{\\odot}_{\\substack{\\text{Hadamard} \\\\ \\text{Product}}} \\frac{\\underbrace{${hInName}${sup}}_{\\text{${hInStage}}} - \\underbrace{\\mu}_{\\text{Mean of } ${hInName}${sup}}}{\\sqrt{\\underbrace{\\sigma^2}_{\\text{Variance of } ${hInName}${sup}} + \\underbrace{\\epsilon}_{${epsilon}}}} + \\underbrace{\\beta${sup}}_{\\substack{\\text{Learnable} \\\\ \\text{Shift Parameter}}} $$
    <div style="overflow-x:auto; padding-bottom: 10px">
    $$ \\underbrace{${matrixToPmatrixLabeled(normH0, ts, 'after LN')}}_{\\text{LayerNorm}\\left(${hInName}${sup}\\right)} = \\text{LayerNorm}\\!\\left(\\underbrace{${matrixToPmatrixLabeled(h0, ts, hInStage)}}_{${hInName}${sup}},\\; \\underbrace{${vecToPmatrix(gamma)}}_{\\gamma${sup}},\\; \\underbrace{${vecToPmatrix(beta)}}_{\\beta${sup}}\\right) $$
    <br>
    </div>
    </div>
    `;
}

function buildH1FinalHtmlForLayer(h0, projectedMHA, multiHeadOutput, h1, WO, ts, naming) {
	const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
	const { sup, hInName, hOutName, hInStage } = naming;

	return `
    <div style="margin-bottom:15px;">
    <p style="font-size:0.85rem; color:#1e40af;">2. Output projection $\\underbrace{W^O{${sup}}}_{\\text{Output Projection Matrix}}$ mixes head outputs:</p>
    $$ \\underbrace{\\text{MultiHeadAttention}_{\\text{proj}}${sup}}_{\\text{Projected attention output}} = \\underbrace{\\text{Concat}(\\text{Heads})}_{\\text{Concatenated head contexts}} \\cdot \\underbrace{W^O{${sup}}}_{\\text{Output Projection Matrix}} $$
    <div style="overflow-x:auto; overflow-y: hidden; padding-bottom: 10px">
    $$ \\underbrace{${matrixToPmatrixLabeled(projectedMHA, ts, 'after output projection')}}_{\\text{MultiHeadAttention}_{\\text{proj}}${sup}} = \\underbrace{${matrixToPmatrixLabeled(multiHeadOutput, ts, 'concat heads')}}_{\\text{Concat}\\left(\\text{Heads}\\right)} \\cdot \\underbrace{${matrixToPmatrix(WO)}}_{W^O{${sup}}} $$
    </div>
    </div>

    <div style="margin-bottom:10px;">
    <p style="font-size:0.85rem; color:#1e40af;">3. Residual connection (Pre-LN: no normalization on sublayer output):</p>
    ${_tmStepWhy("attn-residual")}
    $$ \\underbrace{${hOutName}${sup}}_{\\text{Output of attention sublayer}} = \\underbrace{${hInName}${sup}}_{\\text{${hInStage}}} + \\underbrace{\\text{MultiHeadAttention}_{\\text{proj}}${sup}}_{\\text{Projected attention output}} $$
    </div>
    <div style="overflow-x:auto; overflow-y: hidden; padding-bottom: 10px">
    $$ \\underbrace{${matrixToPmatrixLabeled(h1, ts, 'after attn residual')}}_{${hOutName}${sup}} = \\underbrace{${matrixToPmatrixLabeled(h0, ts, hInStage)}}_{${hInName}${sup}} + \\underbrace{${matrixToPmatrixLabeled(projectedMHA, ts, 'after output projection')}}_{\\text{MultiHeadAttention}_{\\text{proj}}${sup}} $$
    </div>
    `;
}

function renderAttentionDetails() {
	const open = document.querySelector('.unified-layer-card[open]');
	if (!open) return;
	const layerIdx = parseInt(open.dataset.layerIdx, 10);
	if (!isNaN(layerIdx)) renderLayerAttention(layerIdx);
}

function renderTrajectoryPlot(d_model) {
	if (!window.tlab_trajectory_collector) return;

	const containerId = 'transformer-trajectory-full-path';
	const wrapperId   = containerId + '-wrapper';
	let trajDiv  = document.getElementById(containerId);
	let wrapper  = document.getElementById(wrapperId);

	const targetHeight = getTrajectoryPlotHeight(d_model);

	if (!trajDiv) {
		// ── Build wrapper (houses toggle + plot) ──
		wrapper = document.createElement('div');
		wrapper.id = wrapperId;
		wrapper.className = 'tm-plotly-frame';
		wrapper.style.cssText = 'margin-top:10px; box-sizing:border-box;';
		wrapper.setAttribute('data-d-model', d_model);

		trajDiv = document.createElement('div');
		trajDiv.id = containerId;
		trajDiv.style.cssText =
			`width:100%; height:${targetHeight}px; min-height:${targetHeight}px;` +
			`display:flex; align-items:center; justify-content:center;`;
		trajDiv.setAttribute('data-d-model', d_model);

		wrapper.appendChild(trajDiv);
		if (d_model <= 3) wrapper.appendChild(createTrajectoryVFToggleButton());
		var metricExplain = createTrajectoryMetricExplanation();
		wrapper.appendChild(metricExplain);
		if (window.tmTypesetMathIn) window.tmTypesetMathIn(metricExplain);
		if (d_model <= 3) wrapper.appendChild(createTrajectoryVFNote());
		document.getElementById('transformer-migration-plots-container').appendChild(wrapper);
	} else {
		const prevDModel = parseInt(trajDiv.getAttribute('data-d-model') || '0');
		if (prevDModel !== d_model) {
			trajDiv.setAttribute('data-d-model', d_model);
			trajDiv.style.height    = targetHeight + 'px';
			trajDiv.style.minHeight = targetHeight + 'px';

			if (wrapper) {
				wrapper.setAttribute('data-d-model', d_model);
				if (!wrapper.querySelector('.trajectory-metric-explain')) {
					var explain = createTrajectoryMetricExplanation();
					wrapper.appendChild(explain);
					if (window.tmTypesetMathIn) window.tmTypesetMathIn(explain);
				}
				const existingBtn = wrapper.querySelector('.trajectory-vf-toggle');
				const existingNote = wrapper.querySelector('.trajectory-vf-note');
				if (d_model <= 3 && !existingBtn) {
					var newBtn = createTrajectoryVFToggleButton();
					wrapper.insertBefore(newBtn, trajDiv.nextSibling || null);
				} else if (d_model > 3 && existingBtn) {
					existingBtn.remove();
					window._trajectoryVfEnabled = false;
				}
				if (d_model <= 3 && !existingNote) {
					wrapper.appendChild(createTrajectoryVFNote());
				} else if (d_model > 3 && existingNote) {
					existingNote.remove();
				}
			}
		}
	}

	registerLazyRenderable(
		containerId,
		trajectoryRenderRegistry,
		trajectoryObserver,
		{ d_model },
		() => tlab_render_trajectory_plot(d_model),
		`<div class="plot-loading traj-loading-placeholder" style="height:100%; flex-direction:column; justify-content:flex-start; padding-top:28px; gap:14px;"><div class="spinner"></div><span>Loading token trajectory: embedding → position → layer outputs...</span></div>`
	);
}

function pruneOrphanedMigrationPlots() {
	const globalContainer = document.getElementById('transformer-migration-plots-container');
	if (!window._activeMigrationIds) return;

	const activeIds = window._activeMigrationIds;

	const keysToDelete = [];
	transformerLabVisMigrationDataRegistry.forEach((val, key) => {
		if (!activeIds.has(key)) {
			keysToDelete.push(key);
		}
	});
	keysToDelete.forEach(key => {
		const orphanDiv = document.getElementById(key);
		if (orphanDiv) {
			const wrapper = orphanDiv.closest('[data-migration-wrapper]') || orphanDiv.parentNode;
			if (wrapper && wrapper.parentNode) {
				wrapper.remove();
			}
		}

		const latexDiv = document.getElementById(key + '-latex-debug');
		if (latexDiv) latexDiv.remove();

		transformerLabVisMigrationDataRegistry.delete(key);
	});
}

function run_and_visualize_network(inputTokens, trainingTokens, masterTokens) {
	/* A camera drag must not fight a visualization rebuild. Defer the
	   rebuild until the pointer is released. */
	if (window.__tmPlotDragging) {
		window.__tmVisualDeferred = true;
		window.__tmFeatureDeferred = true;
		return;
	}
	window.__tmLayerTrace = [];
	window.__tmFFNTrace = [];
	window.__tmFeatureTrace = null;
	window.__tmTraceVersion = (window.__tmTraceVersion || 0) + 1;
	const config = getTransformerConfig();
	const { d_model, n_heads, temperature, n_layers } = config;
	const valid = (d_model % n_heads === 0);

	const vocabulary = [...new Set(trainingTokens)];
	const knownTokens = getKnownTokensForVisualization(inputTokens, masterTokens, vocabulary);

	// Tokenization, embedding and position do not need the attention heads
	// to divide d_model. Keep them alive when only the head slices are
	// impossible; the invalid branch replaces just the layers.
	window.persistentEmbeddingSpace = get_or_init_embeddings(trainingTokens, d_model);
	const h0 = embedTokensWithPE(knownTokens, d_model);
	const tokensWithPositional = embedTokensWithPE(knownTokens, d_model);

	// 2b. Provenance: record the initial hidden states h_0 = embedding + PE
	if (window.Prov) window.Prov.recordPre(knownTokens, d_model);

	let weights = window.currentWeights;
	if (valid) {
		// 1. Reinitialize weights if config changed
		const needsReinit = handleWeightReinit(d_model, n_heads, n_layers);
		weights = window.currentWeights;
		// 2c. Final probabilities first: the output projection must fill even if
		// a later visualization (3D/GL, charts) throws. It only needs the weights.
		renderFinalProbabilities(masterTokens, vocabulary, weights, d_model, n_heads, n_layers, temperature);
		// 3. Prepare migration/trajectory state
		prepareMigrationState(needsReinit);
	} else {
		window.currentWeights = null;
	}

	// 4. Core forward pass + visualization. Keep the heavy layer cards and
	// plots out of the first paint; build them when the step section is near.
	window.__tmFullVizPending = { tokensWithPositional, knownTokens, trainingTokens, h0, weights, d_model, n_heads, n_layers };
	if (!window.__tmStepDepsReady) {
		window.__tmFullVizAfterDeps = true;
		window.dispatchEvent(new CustomEvent("tm:transformer-data"));
		return;
	}
	if (window.__tmFullVizLoaded) {
		var lastPayload = window.__tmFullVizLastPayload;
		var archChanged = !!lastPayload && (
			lastPayload.d_model !== window.__tmFullVizPending.d_model ||
			lastPayload.n_heads !== window.__tmFullVizPending.n_heads ||
			lastPayload.n_layers !== window.__tmFullVizPending.n_layers
		);
		if (archChanged || _fullVizNear()) _runFullTransformerVisualization(window.__tmFullVizPending);
		else {
			_renderDeferredPreAttentionVisualizations(window.__tmFullVizPending);
			_markFullVizDirty();
		}
	} else {
		_renderDeferredPreAttentionVisualizations(window.__tmFullVizPending);
		ensureFullTransformerVisualization();
		window.dispatchEvent(new CustomEvent("tm:transformer-data"));
	}
}

function _fullVizAnchor() {
	return document.getElementById('ffn-equations-container') ||
		document.querySelector('.unified-layer-stack') ||
		document.getElementById('transformer-step-visuals');
}

function _fullVizNear() {
	const anchor = _fullVizAnchor();
	if (!anchor) return true;
	const rect = anchor.getBoundingClientRect();
	return rect.top < window.innerHeight + 500 && rect.bottom > -500;
}

function _markFullVizDirty() {
	window.__tmFullVizDirty = true;
	if (window.__tmFullVizDirtyObserver) return;
	const anchor = _fullVizAnchor();
	if (!anchor) return;
	if (!('IntersectionObserver' in window)) {
		window.__tmFullVizDirty = false;
		if (window.__tmFullVizPending) _runFullTransformerVisualization(window.__tmFullVizPending);
		return;
	}
	window.__tmFullVizDirtyObserver = new IntersectionObserver(function (entries) {
		if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
		if (!window.__tmFullVizDirty) return;
		window.__tmFullVizDirty = false;
		if (window.__tmFullVizPending) _runFullTransformerVisualization(window.__tmFullVizPending);
	}, { rootMargin: '700px 0px' });
	window.__tmFullVizDirtyObserver.observe(anchor);
}

function _renderDeferredPreAttentionVisualizations(payload) {
	render_token_picker();
	render_embedding_plot(payload.d_model);
	tled_initEditor();
	calculate_positional_injection(payload.knownTokens, payload.d_model);
	render_positional_waves(payload.d_model, payload.knownTokens);
	render_positional_shift_plot(payload.knownTokens, payload.d_model);
}

function _runFullTransformerVisualization(payload) {
	if (!payload) return;
	window.__tmFullVizLastPayload = payload;
	_renderDeferredPreAttentionVisualizations(payload);
	window.__tmCollectLayerTrace = true;
	try {
		renderForwardPassOrPlaceholder(
			payload.tokensWithPositional, payload.knownTokens, payload.h0,
			payload.weights, payload.d_model, payload.n_heads, payload.n_layers
		);
	} finally {
		window.__tmCollectLayerTrace = false;
	}
	if (window.MNMath && typeof window.MNMath.scheduleDisplayMathScrollable === 'function') {
		window.MNMath.scheduleDisplayMathScrollable(document);
	} else if (typeof ensureDisplayMathScrollable === 'function') {
		ensureDisplayMathScrollable(document);
	}
	window.__tmFullVizLoaded = true;
	window.dispatchEvent(new CustomEvent("tm:transformer-data"));
}

function ensureFullTransformerVisualization(force) {
	if (window.__tmFullVizLoaded) return;
	if (!window.__tmStepDepsReady) {
		window.__tmFullVizAfterDeps = true;
		return;
	}
	if (force && window.__tmFullVizPending) {
		_runFullTransformerVisualization(window.__tmFullVizPending);
		return;
	}
	if (window.__tmFullVizObserver) return;
	const anchor = document.getElementById('transformer-step-visuals') ||
		document.getElementById('ffn-equations-container');
	if (!anchor) {
		setTimeout(function () { ensureFullTransformerVisualization(false); }, 200);
		return;
	}
	if (!('IntersectionObserver' in window)) {
		_runFullTransformerVisualization(window.__tmFullVizPending);
		return;
	}
	window.__tmFullVizObserver = new IntersectionObserver(function (entries) {
		if (!entries.some(function (e) { return e.isIntersecting; })) return;
		window.__tmFullVizObserver.disconnect();
		window.__tmFullVizObserver = null;
		_runFullTransformerVisualization(window.__tmFullVizPending);
	}, { rootMargin: '700px 0px' });
	window.__tmFullVizObserver.observe(anchor);
}
window.ensureFullTransformerVisualization = ensureFullTransformerVisualization;

// Training needs the layer cards live, even if the reader pressed Train at the top.
function _forceFullTransformerVisualization() {
	ensureFullTransformerVisualization(true);
}


function getKnownTokensForVisualization(inputTokens, masterTokens, vocabulary) {
	const vizMode = window.tlabVisualizationMode || 'train';
	const vizSourceTokens = (vizMode === 'inference') ? masterTokens : inputTokens;
	return vizSourceTokens.filter(token => vocabulary.includes(token));
}

function validateModelDimensions(d_model, n_heads) {
	return d_model % n_heads === 0;
}

function _tmInvalidLayerCard(d_model, n_heads, layerIdx) {
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	const dk = d_model / n_heads;
	const dkText = Number.isInteger(dk) ? String(dk) : dk.toFixed(2);
	const validHeads = getValidHeads(d_model);
	const validDims = getValidDimensions(n_heads);
	const layerLabel = isDe ? `Schicht ${layerIdx + 1}` : `Layer ${layerIdx + 1}`;
	const reason = isDe
		? `Diese Schicht kann nicht gebaut werden: <code>d_k = d_model / h = ${d_model} / ${n_heads} = ${dkText}</code> ist keine ganze Zahl. Jeder Attention-Kopf braucht einen gleich großen, ganzzahligen Ausschnitt des Vektors.`
		: `This layer cannot be built: <code>d_k = d_model / h = ${d_model} / ${n_heads} = ${dkText}</code> is not an integer. Each attention head needs an equal, integer-sized slice of the vector.`;
	const fixA = isDe
		? `Behalte <code>d_model = ${d_model}</code> und wähle <code>h ∈ {${validHeads.join(', ')}}</code>.`
		: `Keep <code>d_model = ${d_model}</code> and choose <code>h ∈ {${validHeads.join(', ')}}</code>.`;
	const fixB = isDe
		? `Behalte <code>h = ${n_heads}</code> und wähle <code>d_model ∈ {${validDims.join(', ')}}</code>.`
		: `Keep <code>h = ${n_heads}</code> and choose <code>d_model ∈ {${validDims.join(', ')}}</code>.`;
	const note = isDe
		? 'Tokenisierung und Embedding funktionieren weiterhin. Nur die Attention-Schichten brauchen die ganzzahlige Teilung.'
		: 'Tokenization and embedding still work. Only the attention layers need the integer division.';
	return `<section class="tm-layer-card tm-layer-card--invalid" data-layer-idx="${layerIdx}">
		<div class="tm-layer-head" style="cursor:default;"><span class="tm-layer-num">${layerLabel}</span><span class="tm-layer-sub">${isDe ? 'nicht baubar' : 'cannot be built'}</span></div>
		<div class="tm-layer-invalid-body">
			<p class="tm-layer-invalid-title">${isDe ? 'Warum diese Schicht nicht existiert' : 'Why this layer cannot exist'}</p>
			<p>${reason}</p>
			<p>${fixA}</p>
			<p>${fixB}</p>
			<p class="tm-layer-invalid-note">${note}</p>
		</div>
	</section>`;
}

function showInvalidLayerMessage(d_model, n_heads) {
	const container = document.getElementById('ffn-equations-container');
	if (!container) return;
	container.innerHTML = '';
	const stack = document.createElement('div');
	stack.className = 'unified-layer-stack lg-widescroll';
	const config = getTransformerConfig();
	const n_layers = Math.max(1, parseInt(config.n_layers, 10) || 1);
	for (let l = 0; l < n_layers; l++) {
		const wrap = document.createElement('div');
		wrap.innerHTML = _tmInvalidLayerCard(d_model, n_heads, l);
		stack.appendChild(wrap.firstElementChild);
	}
	container.appendChild(stack);
	window.dispatchEvent(new CustomEvent('tm:transformer-data'));
}

function renderForwardPassOrPlaceholder(tokensWithPositional, knownTokens, h0, weights, d_model, n_heads, n_layers) {
	if (!validateModelDimensions(d_model, n_heads)) {
		showInvalidLayerMessage(d_model, n_heads);
		return;
	}
	if (tokensWithPositional.length === 0) {
		showEmptyInputMessage();
		return;
	}

	const trainingUpdate = !!window.isTraining && !!document.querySelector('.tm-layer-card');
	if (!trainingUpdate) {
		clearFFNEquationsContainer();
		for (let l = 0; l < n_layers; l++) {
			ensureUnifiedLayerContainer(l, n_layers, 'mha-calculation-details');
		}
	}

	const h2 = runVisualizedLayer0(h0, tokensWithPositional, knownTokens, weights, d_model, n_heads);
	create_migration_plot('migration-layer-1', tokensWithPositional, h0, h2, 1, d_model, h2, knownTokens);
	run_deep_layers(h2, tokensWithPositional, n_layers, d_model, n_heads, weights, 1, knownTokens);

	if (!trainingUpdate) renderAttentionDetails();
	renderTrajectoryPlot(d_model);
	tlab_render_themeriver(d_model);        // ← NEU
	pruneOrphanedMigrationPlots();

	forceRerenderVisibleMigrationPlots();
	forceRerenderVisibleTrajectoryPlot(d_model);
	forceRerenderVisibleThemeRiver(d_model); // ← NEU
	if (window.isTraining && typeof refreshOpenLayerSubboxes === 'function') refreshOpenLayerSubboxes();
}

function forceRerenderVisibleMigrationPlots() {
	// Read all viewport rects first; rendering one plot mutates the DOM and
	// would otherwise make the next isElementInViewport() force a layout.
	const visible = [];
	transformerLabVisMigrationDataRegistry.forEach((data, id) => {
		if (!window.isTraining && (data.rendered || data._tmScheduled)) return;
		if (!data.rendered || window.isTraining) {
			const el = document.getElementById(id);
			const openSub = el && el.closest('.tm-layer-subbox[open]');
			if (el && (isElementInViewport(el) || (window.isTraining && openSub))) visible.push([id, data]);
		}
	});
	visible.forEach(([id, data]) => {
		render_migration_logic(
			id, data.tokens, data.start_h, data.end_h,
			data.layerNum, data.d_model, data.h_after,
			data.tokenStrings
		);
		data.rendered = true;
	});
}

function forceRerenderVisibleTrajectoryPlot(d_model) {
	const trajId = 'transformer-trajectory-full-path';
	const trajEntry = trajectoryRenderRegistry.get(trajId);
	if (!window.isTraining && trajEntry && (trajEntry.rendered || trajEntry._tmScheduled)) return;
	if (trajEntry && (!trajEntry.rendered || window.isTraining)) {
		const trajEl = document.getElementById(trajId);
		if (trajEl && isElementInViewport(trajEl)) {
			tlab_render_trajectory_plot(d_model);
			trajEntry.rendered = true;
		}
	}
}

function showEmptyInputMessage() {
	document.getElementById('transformer-output-projection').innerHTML =
		`<div style="padding:20px; color: #64748b; text-align:center;">
	    Input words not found in Training Data.
	</div>`;
}

function renderFinalProbabilities(masterTokens, vocabulary, weights, d_model, n_heads, n_layers, temperature) {
	let finalTokens = masterTokens.filter(token => vocabulary.includes(token));
	// Unknown prompt tokens still have a zero embedding, so run them through
	// instead of blanking the panel. With no prompt at all (e.g. after Clear)
	// fall back to the last real training token so the projection stays filled.
	if (finalTokens.length === 0 && masterTokens.length > 0) finalTokens = masterTokens.slice();
	if (finalTokens.length === 0) {
		const real = vocabulary.filter(token => token !== TM_EOS_TOKEN);
		if (real.length) finalTokens = [real[real.length - 1]];
	}
	if (finalTokens.length === 0) return;

	const h_final = runSimpleForwardPass(finalTokens, weights, d_model, n_heads, n_layers, true);

	// *** NEU: Cache für Temperature-only Re-Rendering ***
	window._cachedFinalProjection = {
		h_final: h_final,
		vocabulary: vocabulary,
		d_model: d_model
	};

	render_final_projection(h_final, vocabulary, d_model, temperature);
}

window.tmShowInferenceBusy = function () {
	const el = document.getElementById('tm-inference-busy');
	if (!el) return;
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	const text = document.getElementById('tm-inference-busy-text');
	if (text) text.textContent = isDe ? 'Berechne das nächste Token…' : 'Computing the next token…';
	el.hidden = false;
	clearTimeout(window.__tmBusyInferenceTimer);
	window.__tmBusyInferenceTimer = setTimeout(function () {
		if (typeof window.tmHideInferenceBusy === 'function') window.tmHideInferenceBusy();
	}, 10000);
};

window.tmHideInferenceBusy = function () {
	const el = document.getElementById('tm-inference-busy');
	if (el) el.hidden = true;
	clearTimeout(window.__tmBusyInferenceTimer);
};

window.select_suggested_word = (word) => {
	const masterInput = document.getElementById('transformer-master-token-input');
	if (!masterInput) return;

	if (typeof window.tmShowInferenceBusy === 'function') window.tmShowInferenceBusy();
	// Let the overlay paint before the synchronous forward pass blocks the thread.
	requestAnimationFrame(function () {
		setTimeout(function () {
			// Keep the token separate without inserting a visible space.
			if (masterInput.value.length > 0 && !/[\s\u200B]$/.test(masterInput.value)) {
				masterInput.value += TM_TOKEN_BOUNDARY;
			}
			masterInput.value += word;

			// Set master as active and re-run
			run_transformer_demo('transformer-master-token-input');
			if (typeof window.tmHideInferenceBusy === 'function') window.tmHideInferenceBusy();
		}, 0);
	});
};

function computeFinalPredictions(h_last, vocabulary, d_model, temperature) {
	const W_vocab = vocabulary.map(word =>
		window.persistentEmbeddingSpace[word] || new Array(d_model).fill(0)
	);

	const logits = vocabulary.map((word, i) => {
		const w_row = W_vocab[i];
		return { word, val: dotProduct(h_last, w_row), w_row };
	});

	// Original probabilities (T=1.0)
	const originalLogits = logits.map(item => item.val);
	const originalProbs = softmax(originalLogits);

	// Temperature-scaled probabilities
	const scaledLogits = logits.map(item => item.val / temperature);
	const probs = softmax(scaledLogits);

	const predictions = logits.map((item, i) => ({
		word: item.word,
		prob: probs[i],
		originalProb: originalProbs[i],
		logit: item.val
	})).sort((a, b) => b.prob - a.prob);

	return { logits, predictions };
}

function buildLogitDetailsHtml(h_last, logits) {
	const temperature = parseFloat(document.getElementById('transformer-temperature')?.value) || 1.0;
	const logitValues = logits.map(l => l.val);
	const vocabWords = logits.map(l => l.word);
	const W_vocab = logits.map(l => l.w_row);

	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	const intro = isDe
		? 'Lies das von links nach rechts: Der Hidden-Vektor h_last des letzten Tokens wird mit jeder Vokabularzeile in W_vocab multipliziert; das ergibt einen rohen Logit pro Wort. Softmax macht daraus Wahrscheinlichkeiten; die Temperatur ändert ihre Schärfe, nicht ihre Reihenfolge. Die Tabelle am Ende vergleicht dieselben Logits vor und nach der Temperatur-Skalierung.'
		: "Read this from left to right: the last token's hidden vector h_last is dotted with every vocabulary row in W_vocab, giving one raw logit per word. Softmax turns those logits into probabilities; temperature changes their sharpness, not their order. The table at the end compares the same logits before and after temperature scaling.";
	const outro = isDe
		? 'Die höchste Wahrscheinlichkeit ist die beste Vermutung des Modells; die Decoding-Regel wählt daraus mit der eingestellten Temperatur und Top-k ein Token.'
		: "The highest probability is the model's best guess; the decoding rule chooses a token from these probabilities with the selected temperature and top-k.";
	let html = `<p class="logit-explainer" style="margin:0 0 12px; color:var(--mn-text-muted); font-size:.9rem; line-height:1.5;">${intro}</p>`;
	const step = (n, en, de) => `<p class="logit-step-title" style="margin:18px 0 4px; font:700 .85rem/1.3 Barlow, Open Sans, sans-serif; color:var(--mn-accent);">${n} · ${isDe ? de : en}</p>`;
	html += step(1, "The last token's vector", "Der Vektor des letzten Tokens");
	html += buildHLastSection(h_last);
	html += step(2, "Compare with every word in the vocabulary", "Mit jedem Wort im Vokabular vergleichen");
	html += buildVocabMatrixMultiplicationSection(h_last, vocabWords, W_vocab, logits);
	html += step(3, "Softmax: logits become probabilities", "Softmax: Logits werden Wahrscheinlichkeiten");
	html += buildSoftmaxSection(logits, logitValues);
	html += step(4, "Temperature changes the sharpness", "Temperatur ändert die Schärfe");
	html += buildTemperatureSection(logits, logitValues, temperature);
	html += `<p class="logit-explainer" style="margin:12px 0 0; color:var(--mn-text-muted); font-size:.9rem; line-height:1.5;">${outro}</p>`;
	html += `</span></div>`;
	return html;
}

function buildHLastDisplayLatex(h_last) {
	// One component per matrix row, so long residual vectors stay readable
	// without a very wide single-line equation.
	return h_last.map((v, dim) =>
		`\\underbrace{${v.toFixed(nr_fixed)}}_{\\substack{h_{${dim}} \\\\ \\text{hidden dim ${dim}}}}`
	).join(' \\\\ ');
}

function buildHLastSection(h_last) {
	const hLastRows = buildHLastDisplayLatex(h_last);
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	const head = isDe ? 'Aktuell' : 'Current';
	const note = isDe
		? '(die letzte Zeile der Ausgabematrix der letzten Schicht der Inferenzdaten)'
		: "(the last layers' output matrix last line of the inference-data)";
	return `<div style="margin-top: 25px; text-align: center;">
    <div class="logit_calc" style="text-align: center; margin-left: auto; margin-right: auto;">
    $$\\text{${head}} \\; h_\\text{last} = \\begin{pmatrix} ${hLastRows} \\end{pmatrix}$$
    <p style="margin: 4px 0 0;">${note}</p>
    </div>\n`;
}

function buildVocabMatrixMultiplicationSection(h_last, vocabWords, W_vocab, logits) {
	const vocabMatrixRows = W_vocab.map((row, wIdx) => {
		const displayWord = /^\s+$/.test(vocabWords[wIdx]) ? vocabWords[wIdx].replace(/ /g, '␣') : vocabWords[wIdx];
		const safeWord = displayWord.replace(/#/g, '\\#').replace(/_/g, '\\_');
		const vals = row.map(v => v.toFixed(nr_fixed)).join(' & ');
		const color = getPositionColor(wIdx, vocabWords.length, 'temml');
		return `${color}{\\text{${safeWord}}} & ${vals}`;
	}).join(' \\\\ ');

	const vocabColSpec = 'r|' + 'r'.repeat(h_last.length);

	const hLastRows = h_last.map((v, dim) => {
		const color = getPositionColor(dim, h_last.length, 'temml');
		return `${color} ${v.toFixed(nr_fixed)}`;
	}).join(' \\\\ ');

	const logitRows = buildLogitLatexRows(logits);

	return `<div style="overflow-x:auto; padding:10px 0;">
$$
\\underbrace{
    \\left(\\begin{array}{${vocabColSpec}} ${vocabMatrixRows} \\end{array}\\right)
}_{W_{\\text{vocab}}\\;(\\text{${vocabWords.length} words} \\times d_{\\text{model}})}
\\cdot
\\underbrace{
    \\begin{pmatrix} ${hLastRows} \\end{pmatrix}
}_{h_{\\text{last}}}
=
\\underbrace{
    \\left(\\begin{array}{r|r} ${logitRows} \\end{array}\\right)
}_{\\text{logits}}
$$
</div>`;
}

function buildLogitLatexRows(logits) {
	return logits.map(({ word, val }, i) => {
		const displayWord = /^\s+$/.test(word) ? word.replace(/ /g, '␣') : word;
		const safeWord = displayWord.replace(/#/g, '\\#').replace(/_/g, '\\_');
		const color = getPositionColor(i, logits.length, 'temml');
		return `${color}{\\text{${safeWord}}} & ${val.toFixed(nr_fixed)}`;
	}).join(' \\\\ ');
}

function buildSoftmaxSection(logits, logitValues) {
	const probs = softmax(logitValues);
	const logitRows = buildLogitLatexRows(logits);

	const probRows = logits.map(({ word }, i) => {
		const displayWord = /^\s+$/.test(word) ? word.replace(/ /g, '␣') : word;
		const safeWord = displayWord.replace(/#/g, '\\#').replace(/_/g, '\\_');
		const color = getPositionColor(i, logits.length, 'temml');
		const pct = (probs[i] * 100).toFixed(2);
		return `${color} \\text{${safeWord}} & ${color} ${pct}\\%`;
	}).join(' \\\\ ');

	return `
<div style="overflow-x:auto; padding:10px 0;">
$$
\\underbrace{
    \\left(\\begin{array}{l|r}
    \\text{word} & \\% \\\\
    \\hline
    ${probRows}
    \\end{array}\\right)
}_{\\text{word probabilities}}
= \\text{softmax}\\!\\left(
\\underbrace{
    \\left(\\begin{array}{r|r} ${logitRows} \\end{array}\\right)
}_{\\text{logits}}
\\right)
$$
</div>`;
}

function computeEntropyBits(probs) {
    return -probs.reduce((sum, p) => sum + (p > 1e-12 ? p * Math.log2(p) : 0), 0);
}

function buildTemperatureSection(logits, logitValues, temperature) {
    const probs = softmax(logitValues);

    const scaledLogitValues = logitValues.map(v => v / temperature);
    const scaledProbs = softmax(scaledLogitValues);

    const scaledProbRows = buildTemperatureComparisonRows(logits, probs, scaledProbs, temperature);
    const entropySection = buildEntropyLatex(probs, scaledProbs, logits.length, temperature);

    return `
<div style="overflow-x:auto; padding:10px 0;">
$$
\\text{softmax}\\!\\left(\\frac{\\underbrace{\\text{logit}_w}_{\\substack{\\text{Raw score} \\\\ \\text{for word } w}}}{\\underbrace{${temperature.toFixed(1)}}_{\\substack{\\text{Temperature} \\\\ T > 1 \\text{ flattens} \\\\ T < 1 \\text{ sharpens}}}}\\right) =
\\left(\\begin{array}{l|r|r|r}
\\text{word} & \\underbrace{P_{T=1}}_{\\substack{\\text{Original} \\\\ \\text{probability}}} & \\underbrace{P_{T=${temperature.toFixed(1)}}}_{\\substack{\\text{Scaled} \\\\ \\text{probability}}} & \\underbrace{\\Delta}_{\\substack{\\text{Change from} \\\\ \\text{scaling}}} \\\\
\\hline
    ${scaledProbRows}
\\end{array}\\right)
$$
</div>

        ${entropySection}`;
}

function buildTemperatureComparisonRows(logits, probs, scaledProbs, temperature) {
	return logits.map(({ word }, i) => {
		const displayWord = /^\s+$/.test(word) ? word.replace(/ /g, '␣') : word;
		const safeWord = displayWord.replace(/#/g, '\\#').replace(/_/g, '\\_');
		const color = getPositionColor(i, logits.length, 'temml');
		const origPct = (probs[i] * 100).toFixed(2);
		const scaledPct = (scaledProbs[i] * 100).toFixed(2);
		const diff = (scaledProbs[i] - probs[i]) * 100;
		const diffSign = diff >= 0 ? '+' : '';
		return `${color} \\text{${safeWord}} & ${color} ${origPct}\\% & ${color} ${scaledPct}\\% & ${color} ${diffSign}${diff.toFixed(2)}\\%`;
	}).join(' \\\\ ');
}

function buildEntropyLatex(probs, scaledProbs, vocabSize, temperature) {
    const entropyOrig = computeEntropyBits(probs);
    const entropyScaled = computeEntropyBits(scaledProbs);
    const maxEntropy = Math.log2(vocabSize);

    return `<div class="lg-scroll" style="padding:10px 0;">
$$
\\underbrace{H_{T=1}}_{\\substack{\\text{Entropy of} \\\\ \\text{unscaled distribution} \\\\ \\text{(Temperature = 1)}}} = ${entropyOrig.toFixed(4)} \\text{ bits}, \\quad
\\underbrace{H_{T=${temperature.toFixed(1)}}}_{\\substack{\\text{Entropy after} \\\\ \\text{temperature scaling} \\\\ \\text{(T = ${temperature.toFixed(1)})}}} = ${entropyScaled.toFixed(4)} \\text{ bits}, \\quad
\\underbrace{H_{\\max}}_{\\substack{\\text{Maximum possible entropy} \\\\ \\text{(uniform distribution} \\\\ \\text{over all ${vocabSize} words)}}} = \\log_2(${vocabSize}) = ${maxEntropy.toFixed(4)} \\text{ bits}
$$
</div>`;
}

function ensureProjectionSubContainers(container) {
	const oldChips = document.getElementById('tlab-final-chips');
	if (oldChips) oldChips.remove();

	let detailsDiv = document.getElementById('tlab-final-details');
	if (!detailsDiv) {
		container.innerHTML = `<div id="tlab-final-details"></div>`;
		detailsDiv = document.getElementById('tlab-final-details');
	}

	return { detailsDiv };
}

function renderFinalAngleView() {
	const data = window._tmFinalUnembed;
	const view = document.getElementById('tm-final-angle-view');
	const finalSel = document.querySelector('.tm-final-view select');
	if (finalSel) finalSel.value = window.tmUnembedAngleView ? 'angle' : 'logits';
	if (!data || !view) return;
	if (!window.tmUnembedAngleView) { view.style.display = 'none'; return; }
	view.style.display = 'block';
	const h = data.h_last || [];
	const space = window.persistentEmbeddingSpace || {};
	let hn = 0;
	for (let i = 0; i < h.length; i++) hn += h[i] * h[i];
	hn = Math.sqrt(hn) || 1;
	const rows = data.vocabulary.map(word => {
		const w = space[word] || [];
		let dot = 0, wn = 0;
		for (let i = 0; i < h.length; i++) {
			dot += (h[i] || 0) * (w[i] || 0);
			wn += (w[i] || 0) * (w[i] || 0);
		}
		const cos = Math.max(-1, Math.min(1, dot / (hn * (Math.sqrt(wn) || 1))));
		return { word, cos, angle: Math.acos(cos) / Math.PI };
	}).sort((a, b) => b.cos - a.cos).slice(0, 12);
	view.innerHTML = '<div class="tm-final-angle-title">Angle view: h_last vs vocabulary rows</div>'
		+ '<p class="tm-final-angle-note">cos = 1 means same direction; θ/π 0 = same, 1 = opposite. This is a normalized direction view, not the model probability.</p>'
		+ rows.map(r => '<div class="tm-final-angle-row"><span class="tm-final-angle-word">' + escapeHtml(displayToken(r.word)) + '</span>'
			+ '<span class="tm-final-angle-bar"><i style="width:' + Math.max(0, Math.round(r.cos * 100)) + '%"></i></span>'
			+ '<span class="tm-final-angle-val">cos ' + r.cos.toFixed(2) + ' · θ/π ' + r.angle.toFixed(3) + '</span></div>').join('');
}
if (!window.__tmFinalAngleListener) {
	window.__tmFinalAngleListener = true;
	window.addEventListener('tm:unembedview', renderFinalAngleView);
}

function render_final_projection(h_final, vocabulary, d_model, temperature) {
    const container = document.getElementById('transformer-output-projection');
    if (!container) return;

    const h_last = h_final[h_final.length - 1];
    const { logits } = computeFinalPredictions(h_last, vocabulary, d_model, temperature);
    const { detailsDiv } = ensureProjectionSubContainers(container);

    detailsDiv.innerHTML = buildLogitDetailsHtml(h_last, logits);
    window._tmFinalUnembed = { h_last, vocabulary, d_model, temperature };
    const viewControl = document.createElement('label');
    viewControl.className = 'tm-final-view';
    const isDeView = !!(window.TM && TM.lang && TM.lang() === 'de');
    viewControl.innerHTML = (isDeView ? 'Wortansicht' : 'Word view') + ' <select><option value="logits"' + (!window.tmUnembedAngleView ? ' selected' : '') + '>' + (isDeView ? 'Logits' : 'Logits') + '</option><option value="angle"' + (window.tmUnembedAngleView ? ' selected' : '') + '>' + (isDeView ? 'Winkel (Cosinus)' : 'Angle (cosine)') + '</option></select>';
    const viewSelect = viewControl.querySelector('select');
    viewSelect.addEventListener('change', () => {
        window.tmUnembedAngleView = viewSelect.value === 'angle';
        window.dispatchEvent(new CustomEvent('tm:unembedview', { detail: { angle: window.tmUnembedAngleView } }));
    });
    detailsDiv.insertBefore(viewControl, detailsDiv.firstChild);
    const angleView = document.createElement('div');
    angleView.id = 'tm-final-angle-view';
    detailsDiv.appendChild(angleView);
    renderFinalAngleView();

    // SCOPED rendering — do NOT call global render_temml()
    _renderTemmlOnElements([detailsDiv]);

    // Provenance: record the final stage and annotate the rendered numbers
    if (window.Prov) {
        const logitValues = logits.map(l => l.val);
        const originalProbs = softmax(logitValues);
        const scaledProbs = softmax(logitValues.map(v => v / temperature));
        window.Prov.recordFinal({
            h_last,
            W_vocab: logits.map(l => l.w_row),
            logitValues,
            originalProbs,
            scaledProbs,
            temperature,
            vocabulary,
            vocabSize: vocabulary.length,
            h_final,
            lastLayer: getTransformerConfig().n_layers
        });
        const overDivs = detailsDiv.querySelectorAll('div[style*="overflow-x:auto"]');
        const hLastP = detailsDiv.querySelector('.logit_calc');
        window.Prov.apply(hLastP || detailsDiv, { inline: true, grids: ['F:h_last'] });
        window.Prov.apply(overDivs[0], [
            { grid: 'F:Wv' },
            { grid: 'F:h_last', oneCol: 0 },
            { grid: 'F:logits', oneCol: 1 }
        ]);
        window.Prov.apply(overDivs[1], [
            { grid: 'F:probs_pct', oneCol: 1 },
            { grid: 'F:logits', oneCol: 1 }
        ]);
        window.Prov.apply(overDivs[2], [{
            cols: [
                { grid: 'F:probs_pct', col: 1 },
                { grid: 'F:sprobs_pct', col: 2 },
                { grid: 'F:delta_pct', col: 3 }
            ]
        }]);
        window.Prov.apply(overDivs[3], { inline: true, grids: ['F:ent_orig', 'F:ent_scaled', 'F:ent_max'] });
    }
    if (typeof render_token_picker === 'function') render_token_picker();
}

window.appendToken = (token) => {
	const input = document.getElementById('transformer-master-token-input');
	if (!input) return;

	// Logic to handle "##" tokens (subwords)
	if (token.startsWith('##')) {
		input.value += token.replace('##', '');
	} else {
		const boundary = (input.value && !/[\s\u200B]$/.test(input.value) && !/^\s/.test(token)) ? TM_TOKEN_BOUNDARY : '';
		input.value += boundary + token;
	}
	// Trigger update
	if (typeof render_token_picker_chips === 'function') render_token_picker_chips();
	run_transformer_demo();
};

function getHueFromToken(str) {
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		hash = str.charCodeAt(i) + ((hash << 5) - hash);
	}
	return Math.abs(hash) % 360;
}

function _tmTransformMetric(v) {
	return (window.tmMetric && window.tmMetric.transform) ? window.tmMetric.transform(v, window.tmMetric.get()) : v;
}

function _tmMetricTitle(base) {
	return base + (window.tmMetric && window.tmMetric.label ? " · " + window.tmMetric.label() : "");
}

function _tmUnitSphereSeries() {
	const rows = [];
	const nu = 12, nv = 24;
	for (let u = 0; u <= nu; u++) {
		const row = [];
		const theta = Math.PI * u / nu;
		for (let v = 0; v <= nv; v++) {
			const phi = 2 * Math.PI * v / nv;
			row.push([Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)]);
		}
		rows.push(row);
	}
	const points = [];
	rows.forEach((row, u) => row.forEach((pt, v) => { if (u % 2 === 0 && v % 2 === 0) points.push(pt); }));
	return [
		{ type: 'surface', name: 'unit sphere', data: rows, shading: 'color', itemStyle: { color: '#3b82f6', opacity: 0.18 }, wireframe: { show: true, lineStyle: { color: '#3b82f6', opacity: 0.12 } }, silent: true },
		{ type: 'scatter3D', name: 'unit sphere points', data: points, symbolSize: 2, itemStyle: { color: '#3b82f6', opacity: 0.18 }, silent: false, tooltip: { formatter: () => (window.tmMetric && window.tmMetric.sphereHint ? window.tmMetric.sphereHint(false) : '') } }
	];
}

function render_embedding_plot(dimensions, highlightPos = null, steps = []) {
	const containerId = 'transformer-plotly-space';

	registerLazyRenderable(
		containerId,
		embeddingRenderRegistry,
		embeddingObserver,
		{ d_model: dimensions, highlightPos, steps },
		() => _execute_embedding_render(dimensions, highlightPos, steps),
		PlotState.loadingMarkup('Wait for Embedding Space to load...')
	);
}

function computePerpendicularVectors(nx, ny, nz) {
	let ax, ay, az;
	if (Math.abs(nx) < 0.9) {
		ax = 1; ay = 0; az = 0;
	} else {
		ax = 0; ay = 1; az = 0;
	}

	// Cross product: perp1 = direction × arbitrary
	let p1x = ny * az - nz * ay;
	let p1y = nz * ax - nx * az;
	let p1z = nx * ay - ny * ax;
	const p1mag = Math.sqrt(p1x * p1x + p1y * p1y + p1z * p1z);
	p1x /= p1mag; p1y /= p1mag; p1z /= p1mag;

	// Cross product: perp2 = direction × perp1
	let p2x = ny * p1z - nz * p1y;
	let p2y = nz * p1x - nx * p1z;
	let p2z = nx * p1y - ny * p1x;
	const p2mag = Math.sqrt(p2x * p2x + p2y * p2y + p2z * p2z);
	p2x /= p2mag; p2y /= p2mag; p2z /= p2mag;

	return {
		perp1: { x: p1x, y: p1y, z: p1z },
		perp2: { x: p2x, y: p2y, z: p2z }
	};
}

function renderLowDimEmbeddingPlot(container, tokens, dimensions, highlightPos, steps) {
	if (!window.tmPlotly) return;
	const c = window.tmPlotly.colors();
	const traces = [];
	if (window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere()) {
		Array.prototype.push.apply(traces, dimensions === 3 ? window.tmPlotly.sphereTraces() : window.tmPlotly.circleTraces());
	}
	const coord = v => (v || []).slice(0, 3).map(x => Number(x || 0).toFixed(3)).join(', ');
	tokens.forEach((token, tokenIdx) => {
		const raw = window.persistentEmbeddingSpace[token] || [];
		const vec = _tmTransformMetric(raw);
		let tip = `<b>${displayToken(token)}</b><br>Raw x,y,z: [${coord(raw)}]<br>Plot x,y,z: [${coord(vec)}]`;
		if (highlightPos && window.tmMetric && window.tmMetric.distance) {
			const ang = window.tmMetric.distance(raw, highlightPos, 'angular');
			tip += `<br>angle to result: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
		}
		if (dimensions === 3) {
			traces.push({
				type: 'scatter3d', mode: 'markers+text',
				x: [vec[0]], y: [vec[1] || 0], z: [vec[2] || 0],
				text: [displayToken(token)], textposition: 'top center',
				textfont: { color: c.ink, size: 10 },
				hovertext: [tip], hovertemplate: '%{hovertext}<extra></extra>',
				marker: { size: 5, color: getPositionColor(tokenIdx, tokens.length - 1) },
				name: displayToken(token)
			});
		} else {
			traces.push({
				type: 'scatter', mode: 'markers+text',
				x: [vec[0]], y: [vec[1] || 0],
				text: [displayToken(token)], textposition: 'top center',
				textfont: { color: c.ink, size: 10 },
				hovertext: [tip], hovertemplate: '%{hovertext}<extra></extra>',
				marker: { size: 7, color: getPositionColor(tokenIdx, tokens.length - 1) },
				name: displayToken(token)
			});
		}
	});
	if (steps && steps.length) {
		steps.forEach((step, stepIdx) => {
			const from = _tmTransformMetric(step.from);
			const to = _tmTransformMetric(step.to);
			const tip = `<b>${step.label || 'step'}</b><br>from [${coord(from)}]<br>to [${coord(to)}]`;
			const angular = window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular' && window.tmMetric.slerpPoints;
			const stepColor = getPositionColor(stepIdx, steps.length - 1);
			if (dimensions === 3) {
				const arc = angular ? window.tmMetric.slerpPoints(from, to, 24) : [from, to];
				traces.push({ type: 'scatter3d', mode: 'lines', x: arc.map(pt => pt[0]), y: arc.map(pt => pt[1] || 0), z: arc.map(pt => pt[2] || 0), line: { color: stepColor, width: 4 }, hoverinfo: 'skip', showlegend: false });
				const last = arc[arc.length - 1], prev = arc[arc.length - 2] || from;
				const dx = last[0] - prev[0], dy = (last[1] || 0) - (prev[1] || 0), dz = (last[2] || 0) - (prev[2] || 0);
				const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
				const cone = window.tmPlotly.coneTrace([{ x: last[0], y: last[1] || 0, z: last[2] || 0, u: dx / len, v: dy / len, w: dz / len, tip: tip }], stepColor, step.label || 'step');
				if (cone) traces.push(cone);
			} else {
				const arc2 = angular ? window.tmMetric.slerpPoints([from[0], from[1] || 0, 0], [to[0], to[1] || 0, 0], 14).map(pt => [pt[0], pt[1]]) : [[from[0], from[1] || 0], [to[0], to[1] || 0]];
				traces.push({ type: 'scatter', mode: 'lines+markers', x: arc2.map(pt => pt[0]), y: arc2.map(pt => pt[1]), line: { color: stepColor, width: 2 }, marker: { symbol: arc2.map((_, k) => k === arc2.length - 1 ? 'arrow' : 'circle'), size: arc2.map((_, k) => k === arc2.length - 1 ? 8 : (k === 0 ? 6 : 0)), color: stepColor, angleref: 'previous' }, hovertext: arc2.map(() => tip), hovertemplate: '%{hovertext}<extra></extra>', showlegend: false });
			}
		});
	}
	if (highlightPos) {
		const hp = _tmTransformMetric(highlightPos);
		traces.push(dimensions === 3
			? { type: 'scatter3d', mode: 'markers', x: [hp[0]], y: [hp[1] || 0], z: [hp[2] || 0], marker: { size: 8, symbol: 'diamond', color: '#ef4444' }, name: 'Result' }
			: { type: 'scatter', mode: 'markers', x: [hp[0]], y: [hp[1] || 0], marker: { size: 9, symbol: 'diamond', color: '#ef4444' }, name: 'Result' });
	}
	const title = _tmMetricTitle('Embedding Space');
	const layout = dimensions === 3 ? window.tmPlotly.layout3D(title, ['Dim 0', 'Dim 1', 'Dim 2']) : window.tmPlotly.layout2D(title, ['Dim 0', 'Dim 1']);
	if (dimensions === 3) window.tmPlotly.equalize3D(layout, traces);
	if (window.echarts) { const oldChart = echarts.getInstanceByDom(container); if (oldChart) oldChart.dispose(); }
	tmPlotlyReactSafe(container, traces, layout, { responsive: true, displayModeBar: false });
}

function renderHighDimEmbeddingPlot(container, tokens, dimensions) {
	if (!window.tmPlotly) return;
	const c = window.tmPlotly.colors();
	const dims = Array.from({ length: dimensions }, (_, i) => ({ label: dimensions > 8 && i % 2 ? '' : `D${i}`, values: [] }));
	const colors = [];
	tokens.forEach((token, idx) => {
		const vec = _tmTransformMetric(window.persistentEmbeddingSpace[token] || []);
		dims.forEach((d, i) => d.values.push(vec[i] || 0));
		colors.push(idx);
	});
	try {
		Plotly.react(container, [{
			type: 'parcoords',
			line: { color: colors, colorscale: [[0, '#3b82f6'], [1, '#10b981']], showscale: false },
			dimensions: dims
		}], {
			paper_bgcolor: c.paper, plot_bgcolor: c.plot,
			title: { text: _tmMetricTitle('Embedding Space · parallel'), font: { size: 13, color: c.ink } },
			margin: { l: 60, r: 30, t: 40, b: 20 },
			labelfont: { size: 9, color: c.muted }, tickfont: { size: 8, color: c.muted }, labelside: 'bottom'
		}, { responsive: true, displayModeBar: false });
	} catch (e) {
		/* Fallback: first two dimensions as a scatter */
		Plotly.react(container, [{
			type: 'scatter', mode: 'markers',
			x: dims[0] ? dims[0].values : [], y: dims[1] ? dims[1].values : [],
			marker: { size: 5, color: colors, colorscale: [[0, '#3b82f6'], [1, '#10b981']] }
		}], window.tmPlotly.layout2D(_tmMetricTitle('Embedding Space'), ['D0', 'D1']), { responsive: true, displayModeBar: false });
	}
}

function _embedding_render_highdim_pca(container, tokens, dimensions, highlightPos, steps) {
	const c = window.tmPlotly.colors();
	const rawVecs = tokens.map(t => window.persistentEmbeddingSpace[t] || []);
	const vecs = rawVecs.map(_tmTransformMetric);
	const all = vecs.slice();
	const hp = highlightPos ? _tmTransformMetric(highlightPos) : null;
	if (hp) all.push(hp);
	const coords = window.tmPCA3 ? window.tmPCA3(all) : all.map(v => v.slice(0, 3));
	const normalize3 = p => { const n = Math.sqrt(p.reduce((s, x) => s + x * x, 0)) || 1; return p.map(x => x / n); };
	const plotted = (window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular') ? coords.map(normalize3) : coords;
	const traces = [];
	if (window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere()) {
		Array.prototype.push.apply(traces, window.tmPlotly.sphereTraces());
	}
	const coord = v => (v || []).slice(0, 3).map(x => Number(x || 0).toFixed(3)).join(', ');
	tokens.forEach((token, idx) => {
		let tip = `<b>${displayToken(token)}</b><br>Raw x,y,z: [${coord(rawVecs[idx])}]<br>PCA x,y,z: [${coord(plotted[idx])}]`;
		if (hp && window.tmMetric && window.tmMetric.distance) {
			const ang = window.tmMetric.distance(rawVecs[idx], highlightPos, 'angular');
			tip += `<br>angle to result: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
		}
		traces.push({
			type: 'scatter3d', mode: 'markers+text',
			x: [plotted[idx][0]], y: [plotted[idx][1]], z: [plotted[idx][2]],
			text: [displayToken(token)], textposition: 'top center',
			textfont: { color: c.ink, size: 10 },
			hovertext: [tip], hovertemplate: '%{hovertext}<extra></extra>',
			marker: { size: 5, color: getPositionColor(idx, tokens.length - 1) }, name: displayToken(token), showlegend: false
		});
	});
	if (hp) {
		traces.push({
			type: 'scatter3d', mode: 'markers', x: [plotted[plotted.length - 1][0]], y: [plotted[plotted.length - 1][1]], z: [plotted[plotted.length - 1][2]],
			marker: { size: 8, symbol: 'diamond', color: '#ef4444' }, name: 'Result', showlegend: false
		});
	}
	const layout = window.tmPlotly.layout3D(_tmMetricTitle('Embedding Space · PCA (d→3)'), ['PC 1', 'PC 2', 'PC 3']);
	window.tmPlotly.equalize3D(layout, traces);
	if (window.echarts) { const oldChart = echarts.getInstanceByDom(container); if (oldChart) oldChart.dispose(); }
	tmPlotlyReactSafe(container, traces, layout, { responsive: true, displayModeBar: false });
}

function _execute_embedding_render(dimensions, highlightPos = null, steps = []) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	const container = document.getElementById('transformer-plotly-space');
	if (!container) return;

	if (!window.persistentEmbeddingSpace || Object.keys(window.persistentEmbeddingSpace).length === 0) {
		_renderChartError(
			container,
			'⚠️ Invalid Configuration — embedding space unavailable',
			'No embedding space exists because <i>d<sub>model</sub></i> is not evenly divisible by <i>h</i>. Fix the configuration above to restore this visualization.'
		);
		return;
	}

	const embHeight = (typeof getTrajectoryPlotHeight === 'function')
		? getTrajectoryPlotHeight(dimensions)
		: (dimensions <= 3 ? 850 : 520);
	const previousHeight = container._tmPlotHeight;
	container._tmPlotHeight = embHeight;
	container.style.height = embHeight + 'px';
	container.style.minHeight = embHeight + 'px';

	const kind = dimensions <= 3
		? (dimensions === 3 ? '3d' : '2d')
		: (window.tmHighDimMode === 'parallel' ? 'parcoords' : '3d');
	const reused = tmPreparePlotlyFrame(container, kind);

	const tokens = Object.keys(window.persistentEmbeddingSpace);

	if (dimensions <= 3) {
		renderLowDimEmbeddingPlot(container, tokens, dimensions, highlightPos, steps);
	} else if (window.tmHighDimMode === 'parallel') {
		renderHighDimEmbeddingPlot(container, tokens, dimensions);
	} else {
		_embedding_render_highdim_pca(container, tokens, dimensions, highlightPos, steps);
	}
	if (reused && previousHeight !== embHeight && window.Plotly && Plotly.Plots) {
		requestAnimationFrame(function () {
			try { Plotly.Plots.resize(container); } catch (e) { /* plot is gone */ }
		});
	}
}

// Updated Tokenizer to allow different containers

const TM_EOS_TOKEN = '<|endoftext|>';
// Invisible boundary between adjacent chips: keeps them as separate tokens
// without inserting a visible space the reader did not type.
const TM_TOKEN_BOUNDARY = '\u200B';

function _getDemoBPETokenizer(corpus) {
	if (typeof BPETokenizer === 'undefined') return null;
	const key = String(corpus || '');
	if (!window.__tmDemoBPETokenizer || window.__tmDemoBPETokenizer.corpus !== key) {
		const tokenizer = new BPETokenizer();
		tokenizer.train(key, { maxMerges: 60, minFrequency: 2 });
		window.__tmDemoBPETokenizer = { corpus: key, tokenizer: tokenizer };
	}
	return window.__tmDemoBPETokenizer.tokenizer;
}

function tokenizeTextCore(text, type) {
	const raw = String(text == null ? '' : text);
	const cleaned = raw.split(TM_EOS_TOKEN).join(' ').replace(/ {2,}/g, ' ');
	if (type === 'chars') {
		return Array.from(cleaned);
	}
	if (type === 'bpe') {
		const corpusEl = document.getElementById('transformer-training-data');
		const corpus = corpusEl ? corpusEl.value : cleaned;
		const tokenizer = _getDemoBPETokenizer(corpus);
		if (tokenizer) {
			const bpeTokens = tokenizer.tokenize(cleaned);
			if (bpeTokens.length) return bpeTokens;
		}
	}
	const tokens = [];
	let i = 0;
	while (i < cleaned.length) {
		const ch = String.fromCodePoint(cleaned.codePointAt(i));
		if (ch === TM_TOKEN_BOUNDARY) {
			// Chip boundary, not a token: keeps adjacent chips separate
			// without creating a space token.
			i += ch.length;
			continue;
		}
		if (/\s/u.test(ch)) {
			tokens.push(ch);
			i += ch.length;
			continue;
		}
		const word = cleaned.slice(i).match(/^[\p{L}\p{M}\p{N}_]+/u);
		if (word) {
			tokens.push(word[0]);
			i += word[0].length;
			continue;
		}
		tokens.push(ch);
		i += ch.length;
	}
	return tokens;
}

function tokenizeText(text, type) {
	const tokens = tokenizeTextCore(text, type);
	tokens.push(TM_EOS_TOKEN);
	return tokens;
}

function renderTokenChips(container, tokens) {
	if (!container) return;

	container.innerHTML = '';

	const vocab = Object.keys(window.persistentEmbeddingSpace || {});
	const total = Math.max(1, tokens.length - 1);

	tokens.forEach((t, i) => {
		const c = getPositionColor(i, total, 'object');
		const dark = `rgb(${Math.round(c.r * 0.7)},${Math.round(c.g * 0.7)},${Math.round(c.b * 0.7)})`;
		const light = `rgb(${c.r},${c.g},${c.b})`;
		const glow = `rgba(${c.r},${c.g},${c.b},0.35)`;
		const border = `rgba(${c.r},${c.g},${c.b},0.45)`;
		const vocabId = vocab.indexOf(t);
		const idLabel = vocabId >= 0 ? String(vocabId) : '?';
		const displayToken = t.replace(/ /g, '␣').replace(/\t/g, '⇥').replace(/\n/g, '⏎').replace(/\r/g, '␍');

		const badge = document.createElement('div');
		badge.className = 'token-badge token-enter';
		badge.style.cssText = `
	    --token-bg: linear-gradient(135deg, ${light}, ${dark});
	    --token-glow: ${glow};
	    --token-border: ${border};
	    animation-delay: ${i * 18}ms;
	`;

		badge.innerHTML = `
	    <span class="token-text">${escapeHtml(displayToken)}</span><br><span class="token-id">ID ${idLabel}</span>
	`;

		badge.setAttribute('title', `"${t}" → ID ${idLabel} · position ${i}`);
		container.appendChild(badge);
	});
}


function _tmPickerDisplay(token) {
	return String(token).replace(/ /g, '␣').replace(/\t/g, '⇥').replace(/\n/g, '⏎').replace(/\r/g, '␍');
}

function _tmTokenColorChip(token) {
	var color = tokenColor(token);
	var chip = document.createElement('button');
	chip.type = 'button';
	chip.className = 'tm-token-chip';
	chip.textContent = _tmPickerDisplay(token);
	chip.style.background = color.bg;
	chip.style.borderColor = color.border;
	chip.title = token === ' ' ? ((window.TM && TM.lang && TM.lang() === 'de') ? 'Leerzeichen' : 'space') : token;
	return chip;
}

function _tmTokenPickerProbs() {
	var cache = window._cachedFinalProjection;
	if (!cache || !cache.h_final || !cache.h_final.length) return {};
	var tempEl = document.getElementById('transformer-temperature');
	var temperature = parseFloat(tempEl ? tempEl.value : 1) || 1;
	try {
		var computed = computeFinalPredictions(cache.h_final[cache.h_final.length - 1], cache.vocabulary, cache.d_model, temperature);
		var map = {};
		computed.predictions.forEach(function (p) { map[p.word] = p.prob; });
		return map;
	} catch (e) { return {}; }
}

function _tmTokenPickerSelectedProbs(tokens) {
	if (window.isTraining || !window.currentWeights || !window.persistentEmbeddingSpace) return {};
	const cfg = getTransformerConfig();
	if (!cfg.d_model || !cfg.n_heads || !cfg.n_layers || cfg.d_model % cfg.n_heads !== 0) return {};
	try {
		const h = runSimpleForwardPass(tokens, window.currentWeights, cfg.d_model, cfg.n_heads, cfg.n_layers, false);
		const vocab = Object.keys(window.persistentEmbeddingSpace).filter(token => token !== TM_EOS_TOKEN);
		const rows = vocab.map(word => window.persistentEmbeddingSpace[word]);
		const result = {};
		if (tokens.length) {
			const firstIdx = vocab.indexOf(tokens[0]);
			if (firstIdx >= 0) {
				const start = runSimpleForwardPass([TM_EOS_TOKEN], window.currentWeights, cfg.d_model, cfg.n_heads, cfg.n_layers, false);
				const logits = rows.map(row => dotProduct(start[0], row));
				const probs = softmax(logits.map(v => v / (cfg.temperature || 1)));
				result[0] = probs[firstIdx];
			}
		}
		for (let i = 1; i < tokens.length; i++) {
			const idx = vocab.indexOf(tokens[i]);
			if (idx < 0) continue;
			const logits = rows.map(row => dotProduct(h[i - 1], row));
			const probs = softmax(logits.map(v => v / (cfg.temperature || 1)));
			result[i] = probs[idx];
		}
		return result;
	} catch (e) {
		return {};
	}
}

function render_token_picker_chips() {
	var input = document.getElementById('transformer-master-token-input');
	var chips = document.getElementById('transformer-token-picker-chips');
	if (!input || !chips) return;
	var typeEl = document.getElementById('transformer-tokenizer-type');
	var type = typeEl ? typeEl.value : 'regex';
	var tokens = tokenizeTextCore(input.value, type);
	var selectedProbs = _tmTokenPickerSelectedProbs(tokens);
	chips.innerHTML = '';
	tokens.forEach(function (token, idx) {
		var chip = _tmTokenColorChip(token);
		chip.classList.add('is-selected');
		chip.setAttribute('data-idx', String(idx));
		var prob = selectedProbs[idx];
		if (prob != null) {
			var pct = document.createElement('span');
			pct.className = 'tm-token-chip-prob';
			pct.textContent = (prob * 100).toFixed(1) + '%';
			chip.appendChild(pct);
		}
		var removeLabel = (window.TM && TM.lang && TM.lang() === 'de') ? ' — zum Entfernen klicken' : ' — click to remove';
		chip.title = (token === ' ' ? ((window.TM && TM.lang && TM.lang() === 'de') ? 'Leerzeichen' : 'space') : token) + (prob != null ? ' — ' + (prob * 100).toFixed(1) + '%' : '') + removeLabel;
		chips.appendChild(chip);
	});
}

function render_token_picker() {
	var palette = document.getElementById('transformer-token-picker-palette');
	var chips = document.getElementById('transformer-token-picker-chips');
	var input = document.getElementById('transformer-master-token-input');
	if (!palette || !chips || !input || !window.persistentEmbeddingSpace) return;

	var probs = _tmTokenPickerProbs();
	var tokens = Object.keys(window.persistentEmbeddingSpace);
	tokens.sort(function (a, b) {
		var pa = probs[a] || 0, pb = probs[b] || 0;
		if (pb !== pa) return pb - pa;
		return a.localeCompare(b);
	});
	var signature = tokens.join('\u0001') + '|' + tokens.map(function (token) {
		return (probs[token] || 0).toFixed(4);
	}).join(',');
	if (palette.dataset.tmPickerSig !== signature) {
		palette.innerHTML = '';
		tokens.forEach(function (token) {
			var chip = _tmTokenColorChip(token);
			chip.setAttribute('data-token', token);
			if (probs[token] != null) {
				var pct = document.createElement('span');
				pct.className = 'tm-token-chip-prob';
				pct.textContent = (probs[token] * 100).toFixed(1) + '%';
				chip.appendChild(pct);
			}
			palette.appendChild(chip);
		});
		palette.dataset.tmPickerSig = signature;
	}

	if (!palette._tmPickerBound) {
		palette._tmPickerBound = true;
		var clearBtn = document.getElementById('transformer-token-picker-clear');
		var typeEl = document.getElementById('transformer-tokenizer-type');
		var tempEl = document.getElementById('transformer-temperature');
		palette.addEventListener('click', function (event) {
			var chip = event.target.closest && event.target.closest('.tm-token-chip');
			if (!chip) return;
			var token = chip.getAttribute('data-token');
			if (token == null || token === TM_EOS_TOKEN) return;
			// Keep words as separate tokens: a non-space token appended after
			// another word gets an invisible boundary, not a visible space.
			if (token.indexOf('##') === 0) {
				input.value += token.slice(2);
			} else {
				var needsBoundary = input.value && !/[\s\u200B]$/.test(input.value) && !/^\s/.test(token);
				input.value += (needsBoundary ? TM_TOKEN_BOUNDARY : '') + token;
			}
			input.dispatchEvent(new Event('input', { bubbles: true }));
			render_token_picker_chips();
		});
		if (clearBtn) clearBtn.addEventListener('click', function () {
			input.value = '';
			input.dispatchEvent(new Event('input', { bubbles: true }));
			render_token_picker_chips();
		});
		chips.addEventListener('click', function (event) {
			var chip = event.target.closest && event.target.closest('.tm-token-chip');
			if (!chip) return;
			var idx = parseInt(chip.getAttribute('data-idx'), 10);
			var type = typeEl ? typeEl.value : 'regex';
			var tokens = tokenizeTextCore(input.value, type);
			if (idx < 0 || idx >= tokens.length) return;
			tokens.splice(idx, 1);
			input.value = tokens.join(TM_TOKEN_BOUNDARY);
			input.dispatchEvent(new Event('input', { bubbles: true }));
			render_token_picker_chips();
		});
		input.addEventListener('input', function () {
			render_token_picker_chips();
			render_token_picker();
		});
		if (tempEl) tempEl.addEventListener('input', function () { render_token_picker(); });
	}
	render_token_picker_chips();
}

function transformer_tokenize_render(text, containerId = "transformer-viz-bpe", appendEos = true) {
	const typeElement = document.getElementById('transformer-tokenizer-type');
	const type = typeElement ? typeElement.value : 'regex';

	// Training corpora end with EOS so the model learns when to stop.
	// Inference prompts must NOT carry it: the next-token distribution is
	// read from the last real prompt token, and EOS was never trained as an
	// input token, so appending it made the model predict EOS right away.
	const tokens = appendEos ? tokenizeText(text, type) : tokenizeTextCore(text, type);

	const container = document.getElementById(containerId);
	const signature = tokens.join('\u0001');
	if (container && container.dataset.tmTokenSig === signature && container.children.length) {
		return tokens;
	}
	renderTokenChips(container, tokens);
	if (container) container.dataset.tmTokenSig = signature;

	return tokens;
}

function _renderConcatCore(container, headData, tokens, tokenStrings, stageLabel) {
	if (!container || !headData.length) return [];
	const ts = tokenStrings || null;

	const headMatricesLaTeX = headData.map((h, i) =>
		`\\underbrace{${matrixToPmatrixLabeled(h.context, ts, stageLabel ? `head ${i+1} ctx` : undefined)}}_{\\text{Head } ${i + 1}}`
	).join(', ');

	const fullMatrixData = tokens.map((_, tIdx) =>
		[].concat(...headData.map(h => h.context[tIdx]))
	);

	const finalLaTeX = `\\underbrace{${matrixToPmatrixLabeled(fullMatrixData, ts, stageLabel || undefined)}}_{\\text{Total } d_{\\text{model}}}`;
	const newHtml = `<div class="tm-concat-formula" style='overflow-x: auto; overflow-y: hidden; max-width: 100%;'>$$ \\text{Concat} \\left( \\left[ ${headMatricesLaTeX} \\right] \\right) = ${finalLaTeX} $$</div>`;

	heightLockedMathUpdate([container], [newHtml]);
	return fullMatrixData;
}

function updateConcatenationDisplay(headData, tokens, tokenStrings) {
	return _renderConcatCore(document.getElementById('transformer-concat-viz'), headData, tokens, tokenStrings, null);
}

function updateConcatenationDisplayForLayer(headData, tokens, layerIndex, tokenStrings) {
	const container = document.getElementById(`unified-layer-${layerIndex}-concat-viz`);
	const full = _renderConcatCore(container, headData, tokens, tokenStrings, 'after concat');

	// Provenance: annotate the concatenation equation (per-head contexts + full matrix)
	if (window.Prov && container) {
		const P = 'L:' + (layerIndex + 1);
		const entries = headData.map((h, hi) => ({ grid: P + ':head:' + hi + ':ctx' }));
		entries.push({ grid: P + ':concat' });
		window.Prov.apply(container, entries);
	}
	return full;
}

function calculateLayerNorm(matrix, gamma, beta) {
	return matrix.map(row => {
		const mean = row.reduce((a, b) => a + b, 0) / row.length;
		const variance = row.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / row.length;

		return row.map((val, i) => {
			const standardized = (val - mean) / Math.sqrt(variance + epsilon);
			return standardized * gamma[i] + beta[i];
		});
	});
}

function validateShape(name, data, expectedRows, expectedCols) {
	if (!data) return false;
	const actualRows = data.length;
	const actualCols = Array.isArray(data[0]) ? data[0].length : 1;

	if (actualRows !== expectedRows || actualCols !== expectedCols) {
		throw new Error(`Shape Mismatch for ${name}: Expected [${expectedRows}, ${expectedCols}], got [${actualRows}, ${actualCols}]`);
	}
	return true;
}

function assertShape(name, value, expected_rows, expected_cols) {
        try {
                validateShape(name, value, expected_rows, expected_cols);
                return value;
        } catch (err) {
                throw new Error(
                        `${name} has invalid shape. Expected ${expected_rows}x${expected_cols}.`
                );
        }
}

function clearFFNEquationsContainer() {
	const container = document.getElementById('ffn-equations-container');
	if (!container) return;

	// FIX: During training, do NOT destroy the unified tabs.
	// Only do a full clear when the architecture config has changed
	// (detected by comparing the number of existing layer tabs to n_layers).
	const { n_layers } = getTransformerConfig();
	const existingCards = container.querySelectorAll('.tm-layer-card');

	if (existingCards.length === n_layers) {
		container.querySelectorAll('.tm-layer-card').forEach(card => {
			const body = card.querySelector('[id$="-formula-body"]');
			if (body) body.dataset.formulasRendered = 'false';
		});
		return;
	}

	container.innerHTML = '';
}

function run_ffn_block(h1, params = {}, skipRender = false, layerIndex = 0, tokenStrings = null) {
	const d_model = h1[0].length;
	const d_ff = (params.W1 && params.W1[0] && params.W1[0].length) || d_model * 4;

	let W1 = assertShape('W1', params.W1, d_model, d_ff);
	let b1 = assertShape('b1', params.b1, d_ff, 1);
	let W2 = assertShape('W2', params.W2, d_ff, d_model);
	let b2 = assertShape('b2', params.b2, d_model, 1);
	let Wg = params.Wg || null;
	let bg = params.bg || null;
	let gamma2 = params.gamma2 || new Array(d_model).fill(1.0);
	let beta2 = params.beta2 || new Array(d_model).fill(0.0);

	const normed_h1 = calculateLayerNorm(h1, gamma2, beta2);

	const out_L1 = ffnHiddenMatrix(tmActivationKind(), normed_h1, W1, b1, Wg, bg);

	const out_FFN = matMul(out_L1, W2, b2);

	const h2 = matAdd(h1, out_FFN);

	if (window.__tmCollectLayerTrace) {
		if (!window.__tmFFNTrace) window.__tmFFNTrace = [];
		window.__tmFFNTrace[layerIndex] = { h1, normed_h1, out_L1, out_FFN, h2, W1, b1, W2, b2, Wg, bg, gamma2, beta2 };
	}

	if (!skipRender) {
		// Provenance: the FFN derivation cards assume GELU. Skip them for
		// the other nonlinearities instead of showing a wrong formula.
		if (window.Prov && tmActivationKind() === 'gelu') {
			window.Prov.recordFfn(layerIndex, {
				gamma2, beta2,
				norm2: normed_h1,
				W1, b1,
				outL1: out_L1,
				W2, b2,
				outFFN: out_FFN,
				h2,
				h1
			});
		}
		render_ffn(h1, normed_h1, W1, b1, out_L1, W2, b2, out_FFN, h2, gamma2, beta2, layerIndex, tokenStrings, Wg, bg);
	}

	return h2;
}

function render_ffn(h1, normed_h1, W1, b1, out_L1, W2, b2, out_FFN, h2, gamma, beta, layerIndex, tokenStrings, Wg, bg) {
	ensureFFNLayerContainers(layerIndex);
	const prefix = `unified-layer-${layerIndex}`;

	const contentDiv = document.getElementById(`${prefix}-content`);
	if (!contentDiv) return;

	// Store latest data for deferred rendering
	contentDiv._deferredFFNData = { h1, normed_h1, W1, b1, out_L1, W2, b2, out_FFN, h2, gamma, beta, layerIndex, tokenStrings, Wg, bg };

	if (contentDiv.style.display === 'none') {
		contentDiv.dataset.ffnRendered = 'false';
		return;
	}

	const hash = _ffnContentHash(h1, normed_h1, out_L1, out_FFN, h2, gamma, beta) + '|' + tmActivationKind() + '|' + (Wg ? 'gate' : '');

	if (contentDiv.dataset.ffnRendered === 'true' && contentDiv._lastFFNHash === hash) {
		return;
	}

	contentDiv._lastFFNHash = hash;
	_writeFFNContent(prefix, h1, normed_h1, W1, b1, out_L1, W2, b2, out_FFN, h2, gamma, beta, layerIndex, tokenStrings, Wg, bg);
	contentDiv.dataset.ffnRendered = 'true';
}

const flattenDisplay = (mat) => {
	if (!mat || !mat.length) return '';
	return mat.map(row =>
		Array.isArray(row)
		? row.map(v => v.toFixed(nr_fixed)).join(',')
		: row.toFixed(nr_fixed)
	).join(';');
};

function _ffnContentHash(h1, normed_h1, out_L1, out_FFN, h2, gamma, beta) {
	// Hash the DISPLAYED values (toFixed(nr_fixed)) so we only re-render
	// when what the user actually sees would change
	return [
		flattenDisplay(h1),
		flattenDisplay(normed_h1),
		flattenDisplay(out_L1),
		flattenDisplay(out_FFN),
		flattenDisplay(h2),
		flattenDisplay(gamma),
		flattenDisplay(beta)
	].join('|');
}

function heightLockedMathUpdate(elements, htmlArray) {
	// elements and htmlArray must be same length
	const updated = [];
	elements.forEach((el, i) => {
		if (el && htmlArray[i] !== undefined) {
			_heightLockedUpdate(el, htmlArray[i]);
			updated.push(el);
		}
	});
	_renderTemmlOnElements(updated);
}

function _heightLockedUpdate(el, newHtml) {
	if (!el) return false;
	if (el.innerHTML === newHtml) return false;

	el.innerHTML = newHtml;

	return true;
}

function _writeFFNContent(prefix, h1, normed_h1, W1, b1, out_L1, W2, b2, out_FFN, h2, gamma, beta, layerIndex, tokenStrings, Wg, bg) {
	const naming = _ffnNaming(layerIndex);
	const ts = tokenStrings || null;

	const step1 = document.getElementById(`${prefix}-step-1`);
	const step2 = document.getElementById(`${prefix}-step-2`);
	const step3 = document.getElementById(`${prefix}-step-3`);
	const prelnEl = document.getElementById(`${prefix}-ffn-preln-formula`);
	const expandEl = document.getElementById(`${prefix}-ffn-expand-formula`);
	if (!step1 || !step2 || !step3 || !prelnEl || !expandEl) return;

	const { sup, h1name, h1Stage } = naming;
	const prelnHtml = _buildFFNPreLNSection(sup, h1name, h1Stage, h1, normed_h1, gamma, beta, ts);
	const expansionHtml = _buildFFNExpansionSection(sup, h1name, normed_h1, W1, b1, out_L1, ts, Wg, bg);
	const step2Html = _buildFFNStep2Html(naming, out_L1, W2, b2, out_FFN, ts);
	const step3Html = _buildFFNStep3Html(naming, h1, out_FFN, h2, ts);

	heightLockedMathUpdate([prelnEl, expandEl, step2, step3], [prelnHtml, expansionHtml, step2Html, step3Html]);

	// Provenance: annotate the three FFN steps
	if (window.Prov) {
		const P = 'L:' + (layerIndex + 1);
		window.Prov.apply(step1, [
			{ grid: P + ':norm2' },
			{ grid: P + ':h1' },
			{ vec: P + ':gamma2' },
			{ vec: P + ':beta2' },
			{ grid: P + ':outL1' },
			{ grid: P + ':norm2' },
			{ grid: P + ':W1' },
			{ vec: P + ':b1' }
		]);
		window.Prov.apply(step2, [
			{ grid: P + ':outFFN' },
			{ grid: P + ':outL1' },
			{ grid: P + ':W2' },
			{ vec: P + ':b2' }
		]);
		window.Prov.apply(step3, [
			{ grid: P + ':h2' },
			{ grid: P + ':h1' },
			{ grid: P + ':outFFN' }
		]);
	}
}

function _ffnNaming(layerIndex) {
    const L = layerIndex + 1;
    const sup = `^{(${L})}`;
    const base = layerIndex * 2;
    const h1name = `h_{${base + 1}}`;
    const h2name = `h_{${base + 2}}`;
    const h1Stage = layerIndex === 0
        ? 'after attn residual'
        : `out layer ${layerIndex}`;
    return { L, sup, h1name, h2name, h1Stage };
}

function _buildFFNPreLNSection(sup, h1name, h1Stage, h1, normed_h1, gamma, beta, ts) {
    const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
    return `
    <div style="margin-bottom:15px;">
    <p style="font-size:0.85rem; color:#065f46;"><strong>Pre-LN:</strong> Normalize $${h1name}${sup}$ before FFN</p>
    ${_tmStepWhy("ffn-pre-ln")}
    $$ \\text{LayerNorm}(${h1name}${sup}) = \\underbrace{\\gamma_{\\text{ffn}}${sup}}_{\\substack{\\text{Learnable} \\\\ \\text{Parameter}}} \\underbrace{\\odot}_{\\substack{\\text{Hadamard} \\\\ \\text{Product}}} \\frac{${h1name}${sup} - \\underbrace{\\mu}_{\\text{Mean of } ${h1name}${sup}}}{\\sqrt{\\underbrace{\\sigma^2}_{\\text{Variance of } ${h1name}${sup}} + \\underbrace{${epsilon}}_\\epsilon}} + \\underbrace{\\beta_{\\text{ffn}}${sup}}_{\\substack{\\text{Learnable} \\\\ \\text{Parameter}}} $$
    <div style="overflow-x:auto;">
    $$ \\underbrace{${matrixToPmatrixLabeled(normed_h1, ts, 'after LN₂')}}_{\\text{Norm}\\left(${h1name}${sup}\\right)} = \\text{LayerNorm}\\!\\left(\\underbrace{${matrixToPmatrixLabeled(h1, ts, h1Stage)}}_{${h1name}${sup}},\\; \\underbrace{${vecToPmatrix(gamma)}}_{\\gamma${sup}},\\; \\underbrace{${vecToPmatrix(beta)}}_{\\beta${sup}}\\right) $$
    <br>
    </div>
    </div>`;
}

function _buildFFNExpansionSection(sup, h1name, normed_h1, W1, b1, out_L1, ts, Wg, bg) {
    const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
    const kind = tmActivationKind();
    const label = tmActivationLabel(kind);
    const act = tmActivationLatex(kind);
    const why = kind === "gelu"
        ? _tmStepWhy("ffn-expansion")
        : '<p class="tm-step-why">The FFN expands each token, applies ' + label + ', and compresses back. <b>Limit of this intuition:</b> the FFN cannot mix positions; it only transforms what attention delivered.</p>';
    if (tmActivationIsGated(kind) && Wg) {
        return `
    <p style="font-size:0.85rem; color:#1e40af;"><strong>FFN Layer 1: Expansion + SwiGLU gate</strong></p>
    ${why}

    $$ \\underbrace{\\text{gate}${sup}}_{\\text{Gate}} = \\underbrace{\\operatorname{SiLU}}_{\\text{Activation}}\\!\\left(\\underbrace{\\text{Norm}(${h1name}${sup})}_{\\text{Normalized input}} \\cdot \\underbrace{W_1${sup}}_{\\text{Gate Weight}} + \\underbrace{b_1${sup}}_{\\text{Gate Bias}}\\right) $$
    $$ \\underbrace{\\text{value}${sup}}_{\\text{Value}} = \\underbrace{\\text{Norm}(${h1name}${sup})}_{\\text{Normalized input}} \\cdot \\underbrace{W_g${sup}}_{\\text{Value Weight}} + \\underbrace{b_g${sup}}_{\\text{Value Bias}} $$
    $$ \\underbrace{\\text{out}_{L1}${sup}}_{\\text{Hidden layer (gated)}} = \\underbrace{\\text{gate}${sup}}_{\\text{Gate}} \\odot \\underbrace{\\text{value}${sup}}_{\\text{Value}} $$

    <div style="overflow-x:auto; padding-bottom: 10px;">
    $$ \\underbrace{${matrixToPmatrixLabeled(out_L1, ts, 'after SwiGLU')}}_{\\text{out}_{L1}${sup}} = \\operatorname{SiLU}\\!\\left( \\underbrace{${matrixToPmatrixLabeled(normed_h1, ts, 'after LN₂')}}_{\\text{Norm}(${h1name}${sup})} \\cdot \\underbrace{${matrixToPmatrix(W1)}}_{W_1${sup}} + \\underbrace{${vecToPmatrix(b1)}}_{b_1${sup}} \\right) \\odot \\left( \\underbrace{${matrixToPmatrixLabeled(normed_h1, ts, 'after LN₂')}}_{\\text{Norm}(${h1name}${sup})} \\cdot \\underbrace{${matrixToPmatrix(Wg)}}_{W_g${sup}} + \\underbrace{${vecToPmatrix(bg)}}_{b_g${sup}} \\right) $$
    </div>`;
    }
    return `
    <p style="font-size:0.85rem; color:#1e40af;"><strong>FFN Layer 1: Expansion + ${label}</strong></p>
    ${why}

    $$ \\underbrace{\\text{out}_{L1}${sup}}_{\\text{Hidden layer (expanded)}} = \\underbrace{${act}}_{\\text{Activation}}\\!\\left(\\underbrace{\\text{Norm}(${h1name}${sup})}_{\\text{Normalized input}} \\cdot \\underbrace{W_1${sup}}_{\\substack{\\text{Expansion} \\\\ \\text{Weight Matrix}}} + \\underbrace{b_1${sup}}_{\\text{Expansion Bias}}\\right) $$

    <div style="overflow-x:auto; padding-bottom: 10px;">
    $$ \\underbrace{${matrixToPmatrixLabeled(out_L1, ts, 'after ' + label)}}_{\\text{out}_{L1}${sup}} = ${act}\\!\\left( \\underbrace{${matrixToPmatrixLabeled(normed_h1, ts, 'after LN₂')}}_{\\text{Norm}(${h1name}${sup})} \\cdot \\underbrace{${matrixToPmatrix(W1)}}_{W_1${sup}} + \\underbrace{${vecToPmatrix(b1)}}_{b_1${sup}} \\right) $$
    </div>`;
}

function _buildFFNStep2Html(naming, out_L1, W2, b2, out_FFN, ts) {
    const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
    const { sup } = naming;

    return `
    <p style="font-size:0.85rem; color:#1e40af;"><strong>FFN Layer 2: Compression</strong></p>
    ${_tmStepWhy("ffn-compression")}

    $$ \\underbrace{\\text{out}_{L2}${sup}}_{\\text{FFN output (compressed)}} = \\underbrace{\\text{out}_{L1}${sup}}_{\\text{Hidden layer (expanded)}} \\cdot \\underbrace{W_2${sup}}_{\\substack{\\text{Compression} \\\\ \\text{Weight Matrix}}} + \\underbrace{b_2${sup}}_{\\text{Compression Bias}} $$

    <div style="overflow-x:auto; padding-bottom: 10px;">
    $$ \\underbrace{${matrixToPmatrixLabeled(out_FFN, ts, 'FFN output')}}_{\\text{Out}_\\text{FFN}${sup}} = \\underbrace{${matrixToPmatrixLabeled(out_L1, ts, 'after ' + tmActivationLabel())}}_{\\text{out}_{L1}${sup}} \\cdot \\underbrace{${matrixToPmatrix(W2)}}_{W_2${sup}} + \\underbrace{${vecToPmatrix(b2)}}_{b_2${sup}} $$
    </div>`;
}

function _buildFFNStep3Html(naming, h1, out_FFN, h2, ts) {
    const isDe = !!(window.TM && TM.lang && TM.lang() === "de");
    const { sup, h1name, h2name, h1Stage } = naming;

    return `
    <div style="margin-bottom:10px;">
    <p style="font-size:0.85rem; color:#1e40af;"><strong>Residual connection</strong> (Pre-LN: no normalization on sublayer output):</p>
    ${_tmStepWhy("ffn-residual")}
    $$ \\underbrace{${h2name}${sup}}_{\\text{Layer output}} = \\underbrace{${h1name}${sup}}_{\\text{${h1Stage}}} + \\underbrace{\\text{out}_{L2}${sup}}_{\\text{FFN output (compressed)}} $$
    </div>
    <div style="overflow-x:auto; overflow-y: hidden; padding-bottom: 10px;">
    $$ \\underbrace{${matrixToPmatrixLabeled(h2, ts, 'layer output')}}_{${h2name}${sup}} = \\underbrace{${matrixToPmatrixLabeled(h1, ts, h1Stage)}}_{${h1name}${sup}} + \\underbrace{${matrixToPmatrixLabeled(out_FFN, ts, 'FFN output')}}_{\\text{out}_{L2}${sup}} $$
    </div>`;
}

function _renderTemmlOnElements(elements) {
    if (!window.temml || typeof window.temml.renderMathInElement !== 'function') {
        // DO NOT fall back to global render_temml() — it can wipe
        // the vector math input by processing the entire document.
        console.warn('renderMathInElement not available, skipping scoped render');
        return;
    }
    elements.forEach(el => {
        if (!el) return;
        try {
            window.temml.renderMathInElement(el, {
                delimiters: [
                    {left: '$$', right: '$$', display: true},
                    {left: '$', right: '$', display: false}
                ],
                throwOnError: false,
                annotate: true
            });
        } catch(e) {}
        if (typeof ensureDisplayMathScrollable === 'function') {
            ensureDisplayMathScrollable(el);
        }
    });
}

function run_deep_layers(h_initial, tokens, total_depth, d_model, n_heads, this_weights, startLayer = 0, tokenStrings = null) {
	let h_current = h_initial;
	for (let n = startLayer; n < total_depth; n++) {
		const layer = this_weights[n];
		const h_before_layer = h_current.map(row => row.slice());
		const normH = calculateLayerNorm(h_current, layer.gamma, layer.beta);
		const headData = causalMultiHeadAttention(normH, layer.attention, d_model, n_heads);
		const virtualContainerId = "unified-attention-engine";
		const engine = new AttentionEngine({ d_model, n_heads, containerId: virtualContainerId, weights: layer.attention });
		engine.forward(normH, tokenStrings || h_current, tokenStrings);
		const regEntry = attentionRenderRegistry.get(virtualContainerId);
		if (regEntry) { regEntry.headData = headData; regEntry.rendered = false; }
		const concat = h_current.map((_, tIdx) => [].concat(...headData.map(hd => hd.context[tIdx])));
		const projected = matMul(concat, layer.attention.output);
		const h_attn = matAdd(h_current, projected);
		const h_out = run_ffn_block(h_attn, layer, true, n, tokenStrings);
		if (window.Prov) {
			window.Prov.recordLayer(n, {
				d_model, n_heads,
				h_in: h_current,
				norm: normH,
				gamma: layer.gamma,
				beta: layer.beta,
				Wo: layer.attention.output,
				concat: concat,
				proj: projected,
				h1: h_attn,
				tokens: tokenStrings,
				headData: headData,
				attention: layer.attention
			});
			const ffn = (window.__tmFFNTrace || [])[n];
			if (ffn && tmActivationKind() === 'gelu') {
				window.Prov.recordFfn(n, {
					gamma2: ffn.gamma2, beta2: ffn.beta2, norm2: ffn.normed_h1,
					W1: ffn.W1, b1: ffn.b1, outL1: ffn.out_L1,
					W2: ffn.W2, b2: ffn.b2, outFFN: ffn.out_FFN,
					h2: ffn.h2, h1: ffn.h1
				});
			}
		}
		if (!window.__tmLayerTrace) window.__tmLayerTrace = [];
		window.__tmLayerTrace[n] = { h_in: h_before_layer, h_attn, h_out, headData, tokenStrings, normH, concat, projected, Wo: layer.attention.output, gamma: layer.gamma, beta: layer.beta, ffn: (window.__tmFFNTrace || [])[n] };
		create_migration_plot(`migration-layer-${n + 1}`, tokens, h_before_layer, h_out, n + 1, d_model, h_out, tokenStrings);
		h_current = h_out;
	}
	return h_current;
}

// ─── Sub-functions ───────────────────────────────────────────

function _vf2d_magnitude_color(normMag) {
	const r = Math.round(normMag * 239 + (1 - normMag) * 59);
	const g = Math.round(normMag * 68 + (1 - normMag) * 130);
	const b = Math.round(normMag * 68 + (1 - normMag) * 246);
	return `rgb(${r},${g},${b})`;
}

function _vf2d_arrow_geometry(p, maxMag, maxArrowLen) {
	const normMag = p.mag / maxMag;
	const arrowLen = maxArrowLen * normMag;
	const lineWidth = 2;

	// Use the ACTUAL dx/dy direction, not unit vectors
	// This preserves the exact direction without floating-point drift
	let ux = 0, uy = 0;
	if (p.mag > 1e-10) {
		ux = p.dx / p.mag;
		uy = p.dy / p.mag;
	}

	return { ux, uy, arrowLen, lineWidth, normMag };
}

function _vf3d_magnitude_color(normMag) {
	let r, g, b;
	if (normMag < 0.5) {
		const t = normMag * 2;
		r = Math.round(59 + (168 - 59) * t);
		g = Math.round(130 + (85 - 130) * t);
		b = Math.round(246 + (247 - 246) * t);
	} else {
		const t = (normMag - 0.5) * 2;
		r = Math.round(168 + (239 - 168) * t);
		g = Math.round(85 + (68 - 85) * t);
		b = Math.round(247 + (68 - 247) * t);
	}
	return `rgb(${r},${g},${b})`;
}

function isElementInViewport(el) {
    const rect = el.getBoundingClientRect();
    return (
        rect.top < (window.innerHeight || document.documentElement.clientHeight) &&
        rect.bottom > 0 &&
        rect.left < (window.innerWidth || document.documentElement.clientWidth) &&
        rect.right > 0
    );
}

function tlab_get_colorblind_pixel(val) {
	// Clamp value between -1 and 1
	const t = Math.max(0, Math.min(1, (val + 1) / 2));

	// Simple Blue-Yellow transition (Cividis-like)
	// t=0 (Blueish): 0, 32, 77
	// t=1 (Yellow): 255, 255, 0
	const r = Math.floor(t * 255);
	const g = Math.floor(32 + t * 223);
	const b = Math.floor(77 * (1 - t));

	return `rgb(${r}, ${g}, ${b})`;
}

function tlab_render_echarts(plotDiv, tokens, start_h, end_h, layerNum, d_model, isLastLayer, nextWordIndex) {
	let myChart = echarts.getInstanceByDom(plotDiv);
	if (!myChart) myChart = echarts.init(plotDiv);

	const axes = Array.from({ length: d_model }, (_, i) => ({
		dim: i, name: `Dim ${i}`
	}));

	const data = tokens.map((token, i) => {
		const sourceWord = displayToken(tlab_get_top_word_only(start_h[i]));
		const destWord = displayToken(tlab_get_top_word_only(end_h[i]));
		return {
			value: [...end_h[i], i + 1],
			name: token,
			source: sourceWord,
			destination: destWord,
			pos: i + 1
		};
	});

	myChart.setOption({
		title: { text: `Layer ${layerNum} Migration`, left: 'center' },
		tooltip: {
			trigger: 'item',
			formatter: p => `From '${p.data.source}' to '${p.data.destination}', position ${p.data.pos}`
		},
		visualMap: {
			type: 'continuous',
			min: 1,
			max: tokens.length,
			dimension: d_model,
			orient: 'horizontal',
			bottom: 10,
			left: 'center',
			text: ['End Position', 'Start Position'],
			inRange: { color: ['rgb(59, 130, 246)', 'rgb(16, 185, 129)'] }
		},
		parallelAxis: axes,
		series: [{
			type: 'parallel',
			data: data,
			lineStyle: { width: 2, opacity: 0.7 }
		}]
	}, true);
}

function create_migration_plot(id, tokens, start_h, end_h, layerNum, d_model, h_after, tokenStrings) {
	const globalContainer = document.getElementById('transformer-migration-plots-container');
	if (!globalContainer) return;

	if (window._activeMigrationIds) {
		window._activeMigrationIds.add(id);
	}

	const displayTokens = getMigrationDisplayTokens(tokens, tokenStrings);

	// The trajectory needs token strings for the embedding lookup; the migration
	// plot itself works on vectors, so `tokens` may be hidden states here.
	const trajectoryTokens = (tokenStrings && tokenStrings.length) ? tokenStrings : tokens;
	initTrajectoryCollector(trajectoryTokens, displayTokens, d_model, start_h);
	recordTrajectoryLayerOutput(layerNum, end_h);
	// Layer 1 is the embedding-to-block step; the user wants no migration
	// subbox for it. Keep the trajectory data, skip the plot.
	if (layerNum === 1) return;

	// Determine parent container
	const parentContainer = getMigrationParentContainer(layerNum, globalContainer);

	// Preserve existing VF toggle state
	const existingRegData = transformerLabVisMigrationDataRegistry.get(id);
	const existingVfEnabled = existingRegData ? !!existingRegData._vfEnabled : false;

	// Ensure DOM elements exist
	ensureMigrationPlotDiv(id, d_model, existingVfEnabled, parentContainer);

	// Build registry data and register for lazy rendering
	const registryData = buildMigrationRegistryData(tokens, start_h, end_h, layerNum, d_model, h_after, tokenStrings, existingVfEnabled);

	registerLazyRenderable(
		id,
		transformerLabVisMigrationDataRegistry,
		migrationObserver,
		registryData,
		() => render_migration_logic(id, tokens, start_h, end_h, layerNum, d_model, h_after, tokenStrings),
		PlotState.loadingMarkup('Loading feature migration plot...')
	);

}

function getMigrationDisplayTokens(tokens, tokenStrings) {
	if (tokenStrings && tokenStrings.length === tokens.length) {
		return tokenStrings.map(t => displayToken(t));
	}
	return tokens.map((t, i) => {
		if (typeof t === 'string') return displayToken(t);
		return displayToken(tlab_get_top_word_only(t));
	});
}

function initTrajectoryCollector(tokens, displayTokens, d_model, start_h) {
	if (!window.tlab_trajectory_collector) {
		window.tlab_trajectory_collector = {
			steps: {},
			tokens: [...tokens],
			displayTokens: [...displayTokens],
			d_model: d_model
		};
	} else {
		// ── FIX: always sync with current input ──
		window.tlab_trajectory_collector.tokens = [...tokens];
		window.tlab_trajectory_collector.displayTokens = [...displayTokens];
		window.tlab_trajectory_collector.d_model = d_model;
	}

	const rawKey = tokens.join("\u0001") + "|" + d_model;
	if (!window.tlab_trajectory_collector.steps["00_raw"] || window.tlab_trajectory_collector._rawKey !== rawKey) {
		// Use the raw token strings, not the display labels: display() turns a
		// space into "␣", which is not a key in the embedding space and used to
		// make every space token start at the origin.
		const rawEmbs = tokens.map(t => {
			if (window.persistentEmbeddingSpace && window.persistentEmbeddingSpace[t]) {
				return window.persistentEmbeddingSpace[t];
			}
			return new Array(d_model).fill(0);
		});

		const freeze = (data) => JSON.parse(JSON.stringify(data));

		window.tlab_trajectory_collector.steps["00_raw"] = {
			name: "Original Embedding",
			data: freeze(rawEmbs)
		};
		window.tlab_trajectory_collector.steps["01_pe"] = {
			name: "Embedding + Position",
			data: freeze(start_h)
		};
		window.tlab_trajectory_collector._rawKey = rawKey;
	}
}

function recordTrajectoryLayerOutput(layerNum, end_h) {
	const freeze = (data) => JSON.parse(JSON.stringify(data));
	const layerKey = "02_layer_" + String(layerNum).padStart(2, '0');
	window.tlab_trajectory_collector.steps[layerKey] = {
		name: `Layer ${layerNum} Output`,
		data: freeze(end_h)
	};
}

function getMigrationParentContainer(layerNum, globalContainer) {
	const layerIndex = layerNum - 1;
	const unifiedMigrationContainer = document.getElementById(`unified-layer-${layerIndex}-migration-container`);
	return unifiedMigrationContainer || globalContainer;
}

function createVFToggleButton(id, d_model, existingVfEnabled) {
	const toggleBtn = document.createElement('button');
	toggleBtn.className = 'migration-vf-toggle';
	toggleBtn.dataset.mode = existingVfEnabled ? 'on' : 'off';
	toggleBtn.dataset.migrationId = id;
	toggleBtn.textContent = existingVfEnabled ? ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld ausblenden' : '🧭 Hide Vector Field') : ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld zeigen' : '🧭 Show Vector Field');
	toggleBtn.style.cssText = `
	margin: 6px 12px 0; padding: 6px 16px; border-radius: 6px;
	border: 1px solid #3b82f6; background: ${existingVfEnabled ? '#dbeafe' : '#fff'}; color: #3b82f6;
	cursor: pointer; font-weight: 600; font-size: 0.82rem;
	transition: all 0.15s;
    `;
	if (d_model >= 4) {
		toggleBtn.style.display = 'none';
	}

	toggleBtn.addEventListener('mouseover', () => {
		toggleBtn.style.background = toggleBtn.dataset.mode === 'off' ? '#eff6ff' : '#fee2e2';
	});
	toggleBtn.addEventListener('mouseout', () => {
		toggleBtn.style.background = toggleBtn.dataset.mode === 'off' ? themeColor('#ffffff') : '#dbeafe';
	});
	toggleBtn.addEventListener('click', () => {
		const currentMode = toggleBtn.dataset.mode;
		const migId = toggleBtn.dataset.migrationId;
		const regData = transformerLabVisMigrationDataRegistry.get(migId);
		if (!regData) return;

		if (currentMode === 'off') {
			toggleBtn.dataset.mode = 'on';
			toggleBtn.textContent = ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld ausblenden' : '🧭 Hide Vector Field');
			toggleBtn.style.background = '#dbeafe';
			regData._vfEnabled = true;
			render_migration_logic(migId, regData.tokens, regData.start_h, regData.end_h, regData.layerNum, regData.d_model, regData.h_after, regData.tokenStrings);
		} else {
			toggleBtn.dataset.mode = 'off';
			toggleBtn.textContent = ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld zeigen' : '🧭 Show Vector Field');
			toggleBtn.style.background = themeColor('#ffffff');
			regData._vfEnabled = false;
			render_migration_logic(migId, regData.tokens, regData.start_h, regData.end_h, regData.layerNum, regData.d_model, regData.h_after, regData.tokenStrings);
		}
	});

	return toggleBtn;
}

function createMigrationPlotDOM(id, d_model, existingVfEnabled, parentContainer) {
	const wrapperDiv = document.createElement('div');
	wrapperDiv.style.cssText = "border: 2px solid " + themeColor('#cbd5e1') + "; border-radius: 12px; margin-top: 10px; background: " + themeColor('#fff') + ";";
	wrapperDiv.setAttribute('data-migration-wrapper', id);
	wrapperDiv.setAttribute('data-d-model', d_model); // track d_model

	const toggleBtn = createVFToggleButton(id, d_model, existingVfEnabled);
	wrapperDiv.appendChild(toggleBtn);

	const plotDiv = document.createElement('div');
	plotDiv.id = id;
	const migrationHeight = 500;
	plotDiv.style.cssText = `height: ${migrationHeight}px; width: 100%; position: relative;`;

	wrapperDiv.appendChild(plotDiv);
	parentContainer.appendChild(wrapperDiv);

	return plotDiv;
}

function ensureMigrationPlotDiv(id, d_model, existingVfEnabled, parentContainer) {
	let plotDiv = document.getElementById(id);
	if (!plotDiv) {
		plotDiv = createMigrationPlotDOM(id, d_model, existingVfEnabled, parentContainer);
	} else {
		// If d_model changed, update the height
		const wrapper = plotDiv.closest('[data-migration-wrapper]');
		if (wrapper) {
			const prevDModel = parseInt(wrapper.getAttribute('data-d-model') || '0');
			if (prevDModel !== d_model) {
				wrapper.setAttribute('data-d-model', d_model);
				const migrationHeight = 500;
				plotDiv.style.height = migrationHeight + 'px';
			}
			if (wrapper.parentNode !== parentContainer) {
				parentContainer.appendChild(wrapper);
			}
		}
	}
	return plotDiv;
}

function getTrajectoryPlotHeight(d_model) {
	return d_model <= 3 ? 850 : 520;
}

window.addEventListener('resize', debounce(() => {
	const trajDiv = document.getElementById('transformer-trajectory-full-path');
	if (!trajDiv) return;

	const d_model = parseInt(trajDiv.getAttribute('data-d-model') || '0');
	if (d_model < 4) return; // only high-dim uses the grid

	const newHeight = getTrajectoryPlotHeight(d_model);
	trajDiv.style.height = newHeight + 'px';
	trajDiv.style.minHeight = newHeight + 'px';
}, 300));

function buildMigrationRegistryData(tokens, start_h, end_h, layerNum, d_model, h_after, tokenStrings, existingVfEnabled) {
	return {
		tokens: [...tokens],
		start_h: Array.isArray(start_h) ? start_h.slice() : start_h,
		end_h: Array.isArray(end_h) ? end_h.slice() : end_h,
		layerNum,
		d_model,
		h_after,
		tokenStrings: tokenStrings || null,
		_vfEnabled: existingVfEnabled,
	};
}

function _renderChartError(container, title, message) {
	if (window.PlotState) {
		PlotState.error(container, title, message);
		return;
	}
	container.innerHTML = '';
	const err = document.createElement('div');
	err.style.cssText = `
		display: flex; flex-direction: column; align-items: center; justify-content: center;
		gap: 6px; width: 100%; height: 100%; min-height: 160px; text-align: center; padding: 24px;
		box-sizing: border-box;
		background: ${themeColor('#fef2f2')};
		border: 2px solid ${themeColor('#ef4444')};
		border-radius: 12px;
		color: ${themeColor('#991b1b')};
		font-size: 0.85rem; line-height: 1.6;
	`;
	err.innerHTML = `
		<div style="font-weight: 700; font-size: 0.95rem;">${title}</div>
		<div style="max-width: 520px; opacity: 0.92;">${message}</div>
	`;
	container.appendChild(err);
}

function _renderMigrationError(plotDiv) {
	_renderChartError(
		plotDiv,
		'⚠️ Invalid Configuration — vector field unavailable',
		'No embedding space exists because <i>d<sub>model</sub></i> is not evenly divisible by <i>h</i>. Fix the configuration above to restore this visualization.'
	);
}

function render_migration_logic(id, tokens, start_h, end_h, layerNum, d_model, h_after, tokenStrings) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	document.querySelectorAll('.weight-grid-viz').forEach(el => el.remove());
	const plotDiv = document.getElementById(id);
	if (!plotDiv) return;

	const loadingPlaceholder = plotDiv.querySelector('.plot-loading');
	if (loadingPlaceholder) loadingPlaceholder.remove();

	plotDiv.style.width = '100%';

	if (!window.persistentEmbeddingSpace || Object.keys(window.persistentEmbeddingSpace).length === 0) {
		_renderMigrationError(plotDiv);
		syncVFToggleButtonState(id, plotDiv, false);
		return;
	}

	const regData = transformerLabVisMigrationDataRegistry.get(id);
	const vfEnabled = regData && regData._vfEnabled && d_model < 4;

	if (d_model <= 3) {
		renderMigrationLowDim(id, plotDiv, tokens, start_h, end_h, layerNum, d_model, vfEnabled);
	} else {
		renderMigrationHighDim(id, plotDiv, tokens, start_h, end_h, layerNum, d_model);
	}

	syncVFToggleButtonState(id, plotDiv, vfEnabled);
	tlab_render_latex_matrix(id, plotDiv, tokens, start_h, end_h, h_after, d_model, tokenStrings);
}

function _mig_ec2d_vocab_series() {
	const data = [];
	Object.entries(window.persistentEmbeddingSpace).forEach(([word, vec]) => {
		data.push({ value: [vec[0], vec[1] || 0], name: displayToken(word) });
	});
	return {
		type: 'scatter', name: 'Vocab', data: data,
		symbol: 'diamond', symbolSize: 10,
		itemStyle: { color: 'rgba(71,85,105,0.9)', borderWidth: 1, borderColor: '#000' },
		label: { show: true, position: 'top', formatter: p => p.name, fontSize: 10, color: '#1e293b' },
		tooltip: { formatter: p => `<b>${p.name}</b>` },
		z: 5
	};
}

function _ec2d_render_arrow(startPx, endPx, color, lineW) {
	const dx = endPx[0] - startPx[0];
	const dy = endPx[1] - startPx[1];
	const len = Math.sqrt(dx * dx + dy * dy);

	if (len < 1) {
		return { type: 'circle', shape: { cx: startPx[0], cy: startPx[1], r: 3 }, style: { fill: color } };
	}

	const ux = dx / len, uy = dy / len;
	const headLen = Math.min(12, len * 0.3);
	const headW = Math.max(3, lineW * 2.5);
	const px = -uy, py = ux;
	const bx = endPx[0] - ux * headLen;
	const by = endPx[1] - uy * headLen;

	return {
		type: 'group',
		children: [
			{ type: 'line', shape: { x1: startPx[0], y1: startPx[1], x2: bx, y2: by }, style: { stroke: color, lineWidth: lineW } },
			{ type: 'polygon', shape: { points: [[endPx[0], endPx[1]], [bx + px * headW, by + py * headW], [bx - px * headW, by - py * headW]] }, style: { fill: color } },
			{ type: 'circle', shape: { cx: startPx[0], cy: startPx[1], r: Math.max(2, lineW) }, style: { fill: color, stroke: '#fff', lineWidth: 1 } }
		]
	};
}

function _ec2d_render_dashed_arrow(startPx, endPx, color, lineW) {
	const dx = endPx[0] - startPx[0];
	const dy = endPx[1] - startPx[1];
	const len = Math.sqrt(dx * dx + dy * dy);

	if (len < 1) {
		return { type: 'circle', shape: { cx: startPx[0], cy: startPx[1], r: 3 }, style: { fill: color } };
	}

	const ux = dx / len, uy = dy / len;
	const headLen = Math.min(10, len * 0.3);
	const headW = Math.max(2.5, lineW * 2);
	const px = -uy, py = ux;
	const bx = endPx[0] - ux * headLen;
	const by = endPx[1] - uy * headLen;

	return {
		type: 'group',
		children: [
			{
				type: 'line',
				shape: { x1: startPx[0], y1: startPx[1], x2: bx, y2: by },
				style: { stroke: color, lineWidth: lineW, lineDash: [6, 4], opacity: 0.7 }
			},
			{
				type: 'polygon',
				shape: {
					points: [
						[endPx[0], endPx[1]],
						[bx + px * headW, by + py * headW],
						[bx - px * headW, by - py * headW]
					]
				},
				style: { fill: color, opacity: 0.7 }
			},
			{
				type: 'circle',
				shape: { cx: startPx[0], cy: startPx[1], r: Math.max(2, lineW) },
				style: { fill: color, stroke: '#fff', lineWidth: 1 }
			}
		]
	};
}

function _mig_ec2d_two_segment_arrow_series(tokens, raw_h, pe_h, end_h, d_model, nTokens) {
	// Segment 1: Raw Embedding → Embedding + PE (dashed style)
	const seg1Data = tokens.map((token, i) => ({
		value: [
			raw_h[i][0], d_model >= 2 ? raw_h[i][1] : 0,
			pe_h[i][0],  d_model >= 2 ? pe_h[i][1] : 0,
			i
		],
		_src: displayToken(tlab_get_top_word_only(raw_h[i])),
		_dst: displayToken(tlab_get_top_word_only(pe_h[i])),
		_pos: i + 1,
		_stage: 'Raw Emb → +PE'
	}));

	const seg1 = {
		type: 'custom',
		name: 'Embedding → +PE',
		renderItem: function (params, api) {
			const sPx = api.coord([api.value(0), api.value(1)]);
			const ePx = api.coord([api.value(2), api.value(3)]);
			const color = getPositionColor(api.value(4), nTokens);
			return _ec2d_render_dashed_arrow(sPx, ePx, color, 2.5);
		},
		encode: { x: [0, 2], y: [1, 3] },
		data: seg1Data,
		tooltip: { formatter: p =>
			`${p.data._stage}: '${p.data._src}' → '${p.data._dst}', position ${p.data._pos}` },
		z: 9
	};

	// Segment 2: Embedding + PE → Layer 1 Output (solid arrow)
	const seg2Data = tokens.map((token, i) => ({
		value: [
			pe_h[i][0],  d_model >= 2 ? pe_h[i][1] : 0,
			end_h[i][0], d_model >= 2 ? end_h[i][1] : 0,
			i
		],
		_src: displayToken(tlab_get_top_word_only(pe_h[i])),
		_dst: displayToken(tlab_get_top_word_only(end_h[i])),
		_pos: i + 1,
		_stage: '+PE → Layer 1 Out'
	}));

	const seg2 = {
		type: 'custom',
		name: 'Migration',
		renderItem: function (params, api) {
			const sPx = api.coord([api.value(0), api.value(1)]);
			const ePx = api.coord([api.value(2), api.value(3)]);
			const color = getPositionColor(api.value(4), nTokens);
			return _ec2d_render_arrow(sPx, ePx, color, 3);
		},
		encode: { x: [0, 2], y: [1, 3] },
		data: seg2Data,
		tooltip: { formatter: p =>
			`${p.data._stage}: '${p.data._src}' → '${p.data._dst}', position ${p.data._pos}` },
		z: 10
	};

	// Start markers at raw embedding positions
	const startMarkers = {
		type: 'custom',
		name: 'Raw Embedding',
		renderItem: function (params, api) {
			const px = api.coord([api.value(0), api.value(1)]);
			const color = getPositionColor(api.value(2), nTokens);
			return {
				type: 'circle',
				shape: { cx: px[0], cy: px[1], r: 5 },
				style: { fill: color, stroke: '#000', lineWidth: 1.5 }
			};
		},
		encode: { x: [0], y: [1] },
		data: tokens.map((token, i) => ({
			value: [
				raw_h[i][0], d_model >= 2 ? raw_h[i][1] : 0,
				i
			],
			_label: `Raw embedding: '${displayToken(tlab_get_top_word_only(raw_h[i]))}' pos ${i + 1}`
		})),
		tooltip: { formatter: p => p.data._label },
		z: 11
	};

	return [seg1, seg2, startMarkers];
}

function _mig_ec2d_arrow_series(tokens, start_h, end_h, d_model, nTokens, layerNum, raw_h) {
	// For layer 1, if raw embeddings are available, draw two-segment arrows
	if (layerNum === 1 && raw_h) {
		return _mig_ec2d_two_segment_arrow_series(tokens, raw_h, start_h, end_h, d_model, nTokens);
	}

	// Original single-segment arrow for layers > 1
	const data = tokens.map((token, i) => ({
		value: [
			start_h[i][0], d_model >= 2 ? start_h[i][1] : 0,
			end_h[i][0],   d_model >= 2 ? end_h[i][1] : 0,
			i
		],
		_src: displayToken(tlab_get_top_word_only(start_h[i])),
		_dst: displayToken(tlab_get_top_word_only(end_h[i])),
		_pos: i + 1
	}));

	return {
		type: 'custom',
		name: 'Migration',
		renderItem: function (params, api) {
			const sPx = api.coord([api.value(0), api.value(1)]);
			const ePx = api.coord([api.value(2), api.value(3)]);
			const color = getPositionColor(api.value(4), nTokens);
			return _ec2d_render_arrow(sPx, ePx, color, 3);
		},
		encode: { x: [0, 2], y: [1, 3] },
		data: data,
		tooltip: { formatter: p =>
			`From '${p.data._src}' to '${p.data._dst}', position ${p.data._pos}` },
		z: 10
	};
}

function _vf_ec3d_series(computed) {
	const { points, maxMag, maxArrowLen } = computed;
	const series = [];
	const tipData = [];

	points.forEach(pt => {
		const normMag = pt.mag / maxMag;
		const color = _vf3d_magnitude_color(normMag);
		const arrowLen = maxArrowLen * normMag;  // length = magnitude, no minimum

		let ux = 0, uy = 0, uz = 0;
		if (pt.mag > 1e-10) { ux = pt.dx / pt.mag; uy = pt.dy / pt.mag; uz = pt.dz / pt.mag; }

		const endX = pt.x + ux * arrowLen;
		const endY = pt.y + uy * arrowLen;
		const endZ = pt.z + uz * arrowLen;

		series.push({
			name: 'VF', type: 'line3D',
			data: [[pt.x, pt.y, pt.z], [endX, endY, endZ]],
			lineStyle: { width: 3, color: color, opacity: 0.3 },  // ← constant width
			silent: true
		});

		tipData.push({
			value: [endX, endY, endZ],
			itemStyle: { color: color, opacity: 0.4 },
			symbolSize: 5,  // ← constant tip size
			_hover: `(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}, ${pt.z.toFixed(2)})<br>|Δh|: ${pt.mag.toFixed(4)}`
		});
	});

	series.push({
		name: 'VF Tips', type: 'scatter3D',
		data: tipData, symbol: 'triangle',
		tooltip: { formatter: p => p.data._hover }
	});

	return series;
}

function _vf_ec2d_custom_series(computed) {
	const { points, maxMag, maxArrowLen } = computed;

	const data = points.map(p => {
		const { ux, uy, arrowLen, lineWidth, normMag } = _vf2d_arrow_geometry(p, maxMag, maxArrowLen);
		return {
			// Store start, end, AND the original direction for pixel-space fallback
			value: [p.x, p.y, p.x + ux * arrowLen, p.y + uy * arrowLen, normMag, ux, uy],
			_mag: p.mag, _dx: p.dx, _dy: p.dy
		};
	});

	return {
		type: 'custom', name: 'Vector Field',
		renderItem: function (params, api) {
			const sPx = api.coord([api.value(0), api.value(1)]);
			const ePx = api.coord([api.value(2), api.value(3)]);
			const normMag = api.value(4);
			const color = _vf2d_magnitude_color(normMag);
			const lineW = 2;

			const dx = ePx[0] - sPx[0], dy = ePx[1] - sPx[1];
			const len = Math.sqrt(dx * dx + dy * dy);

			// Too short to draw meaningfully
			if (len < 2) return { type: 'circle', shape: { cx: sPx[0], cy: sPx[1], r: 1 }, style: { fill: color, opacity: 0.3 } };

			const ux2 = dx / len, uy2 = dy / len;

			// Ensure arrowhead never exceeds 40% of total length
			const headLen = Math.min(8, len * 0.3);
			// If headLen would be > 80% of len, skip arrowhead entirely
			if (headLen > len * 0.8) {
				// Just draw a simple line, no arrowhead
				return {
					type: 'line',
					shape: { x1: sPx[0], y1: sPx[1], x2: ePx[0], y2: ePx[1] },
					style: { stroke: color, lineWidth: lineW, opacity: 0.4 }
				};
			}

			const headW = 4;
			const px = -uy2, py = ux2;
			const bx = ePx[0] - ux2 * headLen, by = ePx[1] - uy2 * headLen;

			return {
				type: 'group', children: [
					{ type: 'line', shape: { x1: sPx[0], y1: sPx[1], x2: bx, y2: by }, style: { stroke: color, lineWidth: lineW, opacity: 0.4 } },
					{ type: 'polygon', shape: { points: [[ePx[0], ePx[1]], [bx + px * headW, by + py * headW], [bx - px * headW, by - py * headW]] }, style: { fill: color, opacity: 0.4 } },
					{ type: 'circle', shape: { cx: sPx[0], cy: sPx[1], r: 2 }, style: { fill: color, stroke: '#fff', lineWidth: 0.5, opacity: 0.3 } }
				]
			};
		},
		encode: { x: [0, 2], y: [1, 3] },
		data: data,
		tooltip: {
			formatter: p => `Point: (${p.data.value[0].toFixed(2)}, ${p.data.value[1].toFixed(2)})<br>Δ: (${p.data._dx.toFixed(3)}, ${p.data._dy.toFixed(3)})<br>|Δh|: ${p.data._mag.toFixed(4)}`
		},
		z: 1
	};
}

function _traj_vf_2d_plotly_traces(computed) {
	if (!computed) return [];
	const { points, maxMag, maxArrowLen } = computed;

	const traces = [];

	points.forEach(p => {
		const { ux, uy, arrowLen, normMag } = _vf2d_arrow_geometry(p, maxMag, maxArrowLen);
		if (arrowLen < 1e-6) return;

		const r = Math.round(normMag * 239 + (1 - normMag) * 59);
		const g = Math.round(normMag * 68  + (1 - normMag) * 130);
		const b = Math.round(normMag * 68  + (1 - normMag) * 246);
		const color = `rgba(${r},${g},${b},0.35)`;

		const endX = p.x + ux * arrowLen;
		const endY = p.y + uy * arrowLen;

		// Each VF arrow is a line+markers trace with an arrow marker at the end
		traces.push({
			type: 'scatter',
			x: [p.x, endX],
			y: [p.y, endY],
			mode: 'lines+markers',
			line: { width: 2, color: color },
			marker: {
				size: [3, 10],
				symbol: ['circle', 'arrow'],
				angleref: 'previous',
				color: color
			},
			hoverinfo: 'text',
			hovertemplate: `(${p.x.toFixed(2)}, ${p.y.toFixed(2)})<br>|Δh|: ${p.mag.toFixed(4)}<extra></extra>`,
			showlegend: false,
			legendgroup: 'vf'
		});
	});

	// Add one dummy trace for the legend
	if (traces.length > 0) {
		traces[0].showlegend = true;
		traces[0].name = 'Vector Field';
	}

	return traces;
}

function _migration_render_2d_echarts(chart, migId, tokens, start_h, end_h, layerNum, d_model, vfEnabled) {
	const series = [];
	const nTokens = tokens.length;

	series.push(_mig_ec2d_vocab_series());

	// For layer 1, retrieve raw embeddings (before PE) from trajectory collector
	let raw_h = null;
	if (layerNum === 1 && window.tlab_trajectory_collector &&
		window.tlab_trajectory_collector.steps["00_raw"]) {
		raw_h = window.tlab_trajectory_collector.steps["00_raw"].data;
	}

	const arrowResult = _mig_ec2d_arrow_series(tokens, start_h, end_h, d_model, nTokens, layerNum, raw_h);

	// arrowResult is either a single series object or an array of series (for layer 1)
	if (Array.isArray(arrowResult)) {
		arrowResult.forEach(s => series.push(s));
	} else {
		series.push(arrowResult);
	}

	if (vfEnabled) {
		const { n_heads } = getTransformerConfig();
		const computed = _compute_vector_field_points_2d(migId, layerNum, d_model, n_heads);
		if (computed) {
			series.push(_vf_ec2d_custom_series(computed));
		}
	}

	chart.setOption({
		title: { text: `Layer ${layerNum}: Feature Migration`, left: 'center', 			textStyle: { fontSize: 14, color: themeColor('#1e293b') } },
		tooltip: { show: true, trigger: 'item', confine: true },
		xAxis: { type: 'value', name: 'Dim 0', nameLocation: 'center', nameGap: 25, splitLine: { lineStyle: { color: themeColor('#f0f0f0') } } },
		yAxis: { type: 'value', name: 'Dim 1', nameLocation: 'center', nameGap: 35, splitLine: { lineStyle: { color: themeColor('#f0f0f0') } } },
		grid: { top: 60, bottom: 50, left: 55, right: 80 },
		graphic: _mig_ec_position_legend(nTokens),
		series: series,
		animation: false
	}, true);
}

function _mig_ec_position_legend(nTokens) {
	if (nTokens < 2) return [];

	const stops = [];
	for (let i = 0; i <= 10; i++) {
		const t = i / 10;
		const idx = Math.round(t * (nTokens - 1));
		const { r, g, b } = getPositionColor(idx, nTokens, 'object');
		stops.push({ offset: t, color: `rgb(${r},${g},${b})` });
	}

	return [{
		type: 'group', right: 15, top: '15%',
		children: [
			{ type: 'text', style: { text: 'Position', fill: '#64748b', fontSize: 10, textAlign: 'center' }, left: -2, top: -18 },
			{ type: 'text', style: { text: String(nTokens), fill: '#64748b', fontSize: 9, textAlign: 'center' }, left: 2, top: -4 },
			{ type: 'rect', shape: { width: 14, height: 140 }, top: 8, style: { fill: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: stops } } },
			{ type: 'text', style: { text: '1', fill: '#64748b', fontSize: 9, textAlign: 'center' }, left: 3, top: 152 }
		]
	}];
}

function _mig_ec3d_vocab_series() {
	const data = [];
	Object.entries(window.persistentEmbeddingSpace).forEach(([word, vec]) => {
		data.push({ name: displayToken(word), value: [vec[0], vec[1] || 0, vec[2] || 0] });
	});
	return {
		name: 'Vocab Embeddings', type: 'scatter3D', data: data,
		symbol: 'diamond', symbolSize: 8,
		itemStyle: { color: 'rgba(100,116,139,0.8)', borderWidth: 1, borderColor: '#334155' },
		label: { show: true, position: 'top', distance: 5, formatter: p => p.name, textStyle: { fontSize: 10, color: themeColor('#475569') } }
	};
}

function _migration_render_3d_echarts(chart, migId, tokens, start_h, end_h, layerNum, d_model, vfEnabled) {
	const series = [];
	const legendData = ['Vocab Embeddings'];
	const nTokens = tokens.length;

	series.push(_mig_ec3d_vocab_series());

	// For layer 1, retrieve raw embeddings
	let raw_h = null;
	if (layerNum === 1 && window.tlab_trajectory_collector &&
		window.tlab_trajectory_collector.steps["00_raw"]) {
		raw_h = window.tlab_trajectory_collector.steps["00_raw"].data;
	}

	tokens.forEach((token, i) => {
		const color = getPositionColor(i, nTokens);
		const src = displayToken(tlab_get_top_word_only(start_h[i]));
		const dst = displayToken(tlab_get_top_word_only(end_h[i]));
		const label = `${src}→${dst} (${i + 1})`;
		legendData.push(label);

		if (layerNum === 1 && raw_h) {
			// Two-segment path for layer 1
			const rawSrc = displayToken(tlab_get_top_word_only(raw_h[i]));

			// Segment 1: Raw Embedding → Embedding + PE (dashed-style via thinner line)
			const rawFrom3 = raw_h[i].slice(0, 3);
			const peFrom3 = start_h[i].slice(0, 3);

			const shaftEnd1 = _computeArrowheadBase(rawFrom3, peFrom3, 0.4);
			series.push({
				name: label, type: 'line3D',
				data: [rawFrom3, shaftEnd1],
				lineStyle: { width: 3, color: color, opacity: 0.6 }
			});
			_add3DArrowheadSeries(series, rawFrom3, peFrom3, color, {
				lineWidth: 5, maxHeadLen: 0.4, spreadRatio: 0.3, name: label
			});

			// Segment 2: Embedding + PE → Layer Output (solid, thicker)
			const to3 = end_h[i].slice(0, 3);
			const shaftEnd2 = _computeArrowheadBase(peFrom3, to3, 0.5);
			series.push({
				name: label, type: 'line3D',
				data: [peFrom3, shaftEnd2],
				lineStyle: { width: 4, color: color, opacity: 0.85 }
			});
			_add3DArrowheadSeries(series, peFrom3, to3, color, {
				lineWidth: 7, maxHeadLen: 0.5, spreadRatio: 0.4, name: label
			});

			// Start marker at raw embedding position
			series.push({
				name: label, type: 'scatter3D',
				data: [{
					value: rawFrom3, symbolSize: 8,
					itemStyle: { color: color, borderWidth: 2, borderColor: '#000' },
					_hover: `Raw Embedding: '${rawSrc}' pos ${i + 1}`
				}],
				symbol: 'circle',
				tooltip: { formatter: p => p.data._hover }
			});

			// Mid marker at PE position (smaller, shows the bend point)
			series.push({
				name: label, type: 'scatter3D',
				data: [{
					value: peFrom3, symbolSize: 5,
					itemStyle: { color: color, borderWidth: 1, borderColor: '#fff', opacity: 0.8 },
					_hover: `+PE: '${src}' pos ${i + 1}`
				}],
				symbol: 'circle',
				tooltip: { formatter: p => p.data._hover }
			});
		} else {
			// Original single-segment arrow for layers > 1
			const from3 = start_h[i].slice(0, 3);
			const to3   = end_h[i].slice(0, 3);

			const shaftEnd = _computeArrowheadBase(from3, to3, 0.5);
			series.push({
				name: label, type: 'line3D',
				data: [from3, shaftEnd],
				lineStyle: { width: 4, color: color, opacity: 0.85 }
			});

			_add3DArrowheadSeries(series, from3, to3, color, {
				lineWidth: 7, maxHeadLen: 0.5, spreadRatio: 0.4, name: label
			});

			series.push({
				name: label, type: 'scatter3D',
				data: [{
					value: from3, symbolSize: 8,
					itemStyle: { color: color, borderWidth: 2, borderColor: '#000' },
					_hover: `Start: '${src}' pos ${i + 1}`
				}],
				symbol: 'circle',
				tooltip: { formatter: p => p.data._hover }
			});
		}
	});

	if (vfEnabled) {
		const { n_heads } = getTransformerConfig();
		const computed = _compute_vector_field_points_3d(migId, layerNum, d_model, n_heads);
		if (computed) series.push(..._vf_ec3d_series(computed));
	}

	const option = {
		title: { text: `Layer ${layerNum}: Feature Migration`, left: 'center',
			textStyle: { fontSize: 14, color: themeColor('#1e293b') } },
		tooltip: { show: true, trigger: 'item', confine: true },
		legend: { data: legendData, type: 'scroll', orient: 'horizontal', bottom: 0,
			left: 'center', width: '92%', textStyle: { fontSize: 11, color: themeColor('#1e293b') } },
		xAxis3D: { type: 'value', name: 'Dim 0' },
		yAxis3D: { type: 'value', name: 'Dim 1' },
		zAxis3D: { type: 'value', name: 'Dim 2' },
		grid3D: _defaultGrid3DConfig({ bottom: 55 }),
		series: series,
		animation: true,
		animationDuration: 0,
		animationDurationUpdate: 320,
		animationEasingUpdate: 'cubicOut'
	};
	let current = null;
	try { current = chart.getOption ? chart.getOption() : null; } catch (e) { current = null; }
	if (typeof window.tmEchartsPreserveView === 'function') window.tmEchartsPreserveView(chart, option, current);
	/* Merging keeps the existing series and lets ECharts GL morph the
	   line3D arrows. A changed series count (e.g. the vector field toggle)
	   falls back to a clean rebuild. */
	const previousSeries = current && current.series;
	const merge = Array.isArray(previousSeries) && previousSeries.length === series.length;
	chart.setOption(option, !merge);
}

function _traj_ec3d_line_series_with_arrows(tokenLabel, color, dataPoints, tIdx) {
	const seriesArr = [];
	const pts = dataPoints.map(p => p.data[tIdx].slice(0, 3));

	for (let i = 0; i < pts.length - 1; i++) {
		const from3 = pts[i];
		const to3   = pts[i + 1];

		// Shaft shortened to arrowhead base
		const shaftEnd = _computeArrowheadBase(from3, to3, 0.4);
		seriesArr.push({
			name: tokenLabel,
			type: 'line3D',
			data: [from3, shaftEnd],
			lineStyle: { width: 4, color: color, opacity: 0.85 }
		});

		// Oriented V-chevron arrowhead
		_add3DArrowheadSeries(seriesArr, from3, to3, color, {
			lineWidth: 6, maxHeadLen: 0.4, spreadRatio: 0.35, name: tokenLabel
		});
	}

	return seriesArr;
}

function renderMigrationLowDim(id, plotDiv, tokens, start_h, end_h, layerNum, d_model, vfEnabled) {
	// Purge any old Plotly chart on this div

	let chart = echarts.getInstanceByDom(plotDiv);
	const use3d = d_model === 3 && typeof window.tmWebGLSupported === 'function' && window.tmWebGLSupported();
	if (chart && plotDiv._tmMigration3d && !use3d) {
		chart.dispose();
		chart = null;
	}
	if (!chart) chart = echarts.init(plotDiv);
	plotDiv._tmMigration3d = use3d;

	if (use3d) {
		_migration_render_3d_echarts(chart, id, tokens, start_h, end_h, layerNum, d_model, vfEnabled);
	} else {
		_migration_render_2d_echarts(chart, id, tokens, start_h, end_h, layerNum, d_model, vfEnabled);
	}

	if (!plotDiv._ecMigResize) {
		plotDiv._ecMigResize = () => {
			const c = echarts.getInstanceByDom(plotDiv);
			if (c) c.resize();
		};
		window.addEventListener('resize', plotDiv._ecMigResize);
	}
}

function renderMigrationHighDim(id, plotDiv, tokens, start_h, end_h, layerNum, d_model) {
	let chart = echarts.getInstanceByDom(plotDiv);
	if (!chart) chart = echarts.init(plotDiv);

	const axes = Array.from({ length: d_model }, (_, i) => ({
		dim: i, name: `Dim ${i}`
	}));

	// For layer 1, include raw embeddings as an additional starting point
	let raw_h = null;
	if (layerNum === 1 && window.tlab_trajectory_collector &&
		window.tlab_trajectory_collector.steps["00_raw"]) {
		raw_h = window.tlab_trajectory_collector.steps["00_raw"].data;
	}

	const data = [];
	tokens.forEach((token, i) => {
		const sourceWord = displayToken(tlab_get_top_word_only(start_h[i]));
		const destWord = displayToken(tlab_get_top_word_only(end_h[i]));

		if (layerNum === 1 && raw_h) {
			// Add raw embedding line (will appear as first trace)
			data.push({
				value: [...raw_h[i], i + 1],
				name: token,
				source: displayToken(tlab_get_top_word_only(raw_h[i])),
				destination: sourceWord,
				pos: i + 1,
				lineStyle: { opacity: 0.4, type: 'dashed' }
			});
		}

		data.push({
			value: [...end_h[i], i + 1],
			name: token,
			source: sourceWord,
			destination: destWord,
			pos: i + 1
		});
	});

	chart.setOption({
		title: { text: `Layer ${layerNum} Migration`, left: 'center' },
		tooltip: {
			trigger: 'item',
			formatter: p => `From '${p.data.source}' to '${p.data.destination}', position ${p.data.pos}`
		},
		visualMap: {
			type: 'continuous',
			min: 1,
			max: tokens.length,
			dimension: d_model,
			orient: 'horizontal',
			bottom: 10,
			left: 'center',
			text: ['End Position', 'Start Position'],
			inRange: { color: ['rgb(59, 130, 246)', 'rgb(16, 185, 129)'] }
		},
		parallelAxis: axes,
		series: [{
			type: 'parallel',
			data: data,
			lineStyle: { width: 2, opacity: 0.7 }
		}]
	}, true);
}

function syncVFToggleButtonState(id, plotDiv, vfEnabled) {
	const wrapper = plotDiv.closest('[data-migration-wrapper]');
	const toggleBtn = wrapper ? wrapper.querySelector('.migration-vf-toggle') : null;
	if (!toggleBtn) return;

	if (vfEnabled) {
		toggleBtn.dataset.mode = 'on';
		toggleBtn.textContent = ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld ausblenden' : '🧭 Hide Vector Field');
		toggleBtn.style.background = '#dbeafe';
	} else {
		toggleBtn.dataset.mode = 'off';
		toggleBtn.textContent = ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld zeigen' : '🧭 Show Vector Field');
		toggleBtn.style.background = themeColor('#ffffff');
	}
}

function _vf_metric_is_angular() {
	return !!(window.tmMetric && window.tmMetric.get && window.tmMetric.get() === "angular");
}

function _vf_display_unit(v, dims) {
	const out = [];
	for (let i = 0; i < dims; i++) out.push((v && v[i]) || 0);
	const n = Math.sqrt(out.reduce((s, x) => s + x * x, 0)) || 1;
	return out.map(x => x / n);
}

function _vf_angular_circle_points(count) {
	const points = [];
	for (let i = 0; i < count; i++) {
		const theta = 2 * Math.PI * i / count;
		points.push({ x: Math.cos(theta), y: Math.sin(theta) });
	}
	return points;
}

function _vf_angular_sphere_points(count) {
	const points = [];
	const golden = Math.PI * (1 + Math.sqrt(5));
	for (let i = 0; i < count; i++) {
		const y = 1 - 2 * (i + 0.5) / count;
		const radius = Math.sqrt(Math.max(0, 1 - y * y));
		const theta = golden * i;
		points.push({ x: Math.cos(theta) * radius, y: y, z: Math.sin(theta) * radius });
	}
	return points;
}

function _compute_vector_field_points_2d(migrationId, layerNum, d_model, n_heads) {
	const regData = transformerLabVisMigrationDataRegistry.get(migrationId);
	if (!regData) return null;

	const realContext = regData.start_h;
	const seqLen = realContext.length;
	const substitutePos = seqLen - 1;

	if (_vf_metric_is_angular()) {
		const gridRes = 24;
		const layerWeights = window.currentWeights[layerNum - 1];
		const points = [];
		let maxMag = 0;
		_vf_angular_circle_points(gridRes).forEach(p => {
			const modifiedContext = realContext.map((row, idx) => idx === substitutePos ? [p.x, p.y] : [...row]);
			const result = forwardOneLayer(modifiedContext, layerWeights, d_model, n_heads, null, null, null);
			const end = _vf_display_unit(result.h_out[substitutePos], 2);
			const dx = end[0] - p.x;
			const dy = end[1] - p.y;
			const mag = Math.sqrt(dx * dx + dy * dy);
			points.push({ x: p.x, y: p.y, dx, dy, mag });
			if (mag > maxMag) maxMag = mag;
		});
		return { points, maxMag: Math.max(maxMag, 1e-8), maxArrowLen: 0.18, seqLen, substitutePos };
	}

	const allVecs = Object.values(window.persistentEmbeddingSpace);
	let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
	allVecs.forEach(v => {
		if (v[0] < xMin) xMin = v[0];
		if (v[0] > xMax) xMax = v[0];
		if (v.length > 1 && v[1] < yMin) yMin = v[1];
		if (v.length > 1 && v[1] > yMax) yMax = v[1];
	});
	realContext.forEach(v => {
		if (v[0] < xMin) xMin = v[0];
		if (v[0] > xMax) xMax = v[0];
		if (v.length > 1 && v[1] < yMin) yMin = v[1];
		if (v.length > 1 && v[1] > yMax) yMax = v[1];
	});
	if (xMin === xMax) { xMin -= 1; xMax += 1; }
	if (yMin === yMax) { yMin -= 1; yMax += 1; }
	const pad = 2;
	xMin -= pad; xMax += pad; yMin -= pad; yMax += pad;

	const gridRes = 12;
	const layerWeights = window.currentWeights[layerNum - 1];
	const totalPoints = (gridRes + 1) * (gridRes + 1);

	const points = [];
	let maxMag = 0;

	for (let i = 0; i <= gridRes; i++) {
		for (let j = 0; j <= gridRes; j++) {
			const x = xMin + (xMax - xMin) * (i / gridRes);
			const y = yMin + (yMax - yMin) * (j / gridRes);

			const modifiedContext = realContext.map((row, idx) => {
				if (idx === substitutePos) {
					return [x, y];
				}
				return [...row];
			});

			const result = forwardOneLayer(modifiedContext, layerWeights, d_model, n_heads, null, null, null);
			const h_out = result.h_out[substitutePos];

			const dx = h_out[0] - x;
			const dy = h_out[1] - y;
			const mag = Math.sqrt(dx * dx + dy * dy);

			points.push({ x, y, dx, dy, mag });
			if (mag > maxMag) maxMag = mag;
		}
	}

	if (maxMag < 1e-8) maxMag = 1e-8;

	const cellW = (xMax - xMin) / gridRes;
	const cellH = (yMax - yMin) / gridRes;
	const maxArrowLen = Math.min(cellW, cellH) * 1.2;

	return { points, maxMag, maxArrowLen, seqLen, substitutePos };
}

function _compute_vector_field_points_3d(migrationId, layerNum, d_model, n_heads) {
	const regData = transformerLabVisMigrationDataRegistry.get(migrationId);
	if (!regData) return null;

	const realContext = regData.start_h;
	const seqLen = realContext.length;
	const substitutePos = seqLen - 1;

	if (_vf_metric_is_angular()) {
		const layerWeights = window.currentWeights[layerNum - 1];
		const points = [];
		let maxMag = 0;
		_vf_angular_sphere_points(64).forEach(p => {
			const modifiedContext = realContext.map((row, idx) => idx === substitutePos ? [p.x, p.y, p.z] : [...row]);
			const result = forwardOneLayer(modifiedContext, layerWeights, d_model, n_heads, null, null, null);
			const end = _vf_display_unit(result.h_out[substitutePos], 3);
			const dx = end[0] - p.x;
			const dy = end[1] - p.y;
			const dz = end[2] - p.z;
			const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);
			points.push({ x: p.x, y: p.y, z: p.z, dx, dy, dz, mag });
			if (mag > maxMag) maxMag = mag;
		});
		return { points, maxMag: Math.max(maxMag, 1e-8), maxArrowLen: 0.16, seqLen, substitutePos };
	}

	const bounds = _vf3d_overlay_compute_bounds_from_context_and_embeddings(realContext);
	const gridRes = 6;
	const layerWeights = window.currentWeights[layerNum - 1];

	const { points, maxMag } = _vf3d_sample_grid_with_context(
		bounds, gridRes, layerWeights, d_model, n_heads, realContext, substitutePos
	);

	const maxArrowLen = _vf3d_compute_max_arrow_length(bounds, gridRes);

	return { points, maxMag, maxArrowLen, seqLen, substitutePos };
}

function _vf3d_overlay_compute_bounds_from_context_and_embeddings(realContext) {
	const allVecs = Object.values(window.persistentEmbeddingSpace);
	let xMin = Infinity, xMax = -Infinity;
	let yMin = Infinity, yMax = -Infinity;
	let zMin = Infinity, zMax = -Infinity;

	const updateBounds = (v) => {
		if (v[0] < xMin) xMin = v[0];
		if (v[0] > xMax) xMax = v[0];
		if (v.length > 1) {
			if (v[1] < yMin) yMin = v[1];
			if (v[1] > yMax) yMax = v[1];
		}
		if (v.length > 2) {
			if (v[2] < zMin) zMin = v[2];
			if (v[2] > zMax) zMax = v[2];
		}
	};

	allVecs.forEach(updateBounds);
	realContext.forEach(updateBounds);

	if (xMin === xMax) { xMin -= 1; xMax += 1; }
	if (yMin === yMax) { yMin -= 1; yMax += 1; }
	if (zMin === zMax) { zMin -= 1; zMax += 1; }

	const pad = 2;
	return {
		xMin: xMin - pad, xMax: xMax + pad,
		yMin: yMin - pad, yMax: yMax + pad,
		zMin: zMin - pad, zMax: zMax + pad
	};
}

function _vf3d_sample_grid_with_context(bounds, gridRes, layerWeights, d_model, n_heads, realContext, substitutePos) {
	const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds;
	const points = [];
	let maxMag = 0;

	for (let i = 0; i <= gridRes; i++) {
		for (let j = 0; j <= gridRes; j++) {
			for (let k = 0; k <= gridRes; k++) {
				const x = xMin + (xMax - xMin) * (i / gridRes);
				const y = yMin + (yMax - yMin) * (j / gridRes);
				const z = zMin + (zMax - zMin) * (k / gridRes);

				const result = _vf3d_evaluate_single_point(
					x, y, z, realContext, substitutePos, layerWeights, d_model, n_heads
				);

				points.push(result);
				if (result.mag > maxMag) maxMag = result.mag;
			}
		}
	}

	if (maxMag < 1e-8) maxMag = 1e-8;
	return { points, maxMag };
}

function _vf3d_evaluate_single_point(x, y, z, realContext, substitutePos, layerWeights, d_model, n_heads) {
	const modifiedContext = _vf_substitute_context_3d(realContext, substitutePos, x, y, z);
	const result = forwardOneLayer(modifiedContext, layerWeights, d_model, n_heads, null, null, null);
	const h_out = result.h_out[substitutePos];

	const dx = h_out[0] - x;
	const dy = h_out[1] - y;
	const dz = h_out[2] - z;
	const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);

	return { x, y, z, dx, dy, dz, mag };
}

function _vf3d_compute_max_arrow_length(bounds, gridRes) {
	const cellX = (bounds.xMax - bounds.xMin) / gridRes;
	const cellY = (bounds.yMax - bounds.yMin) / gridRes;
	const cellZ = (bounds.zMax - bounds.zMin) / gridRes;
	return Math.min(cellX, cellY, cellZ) * 1.1;
}

function _vf_substitute_context_3d(realContext, substitutePos, x, y, z) {
	return realContext.map((row, idx) => {
		if (idx === substitutePos) return [x, y, z];
		return [...row];
	});
}

// ─── Helper: Snapshot embedding space and build vocabulary lookup ───
function _traj_snapshot_embeddings() {
	const embSnap = {};
	if (window.persistentEmbeddingSpace) {
		for (const word in window.persistentEmbeddingSpace) {
			embSnap[word] = [...window.persistentEmbeddingSpace[word]];
		}
	}
	return { embSnap, snapVocab: Object.keys(embSnap) };
}

// ─── Helper: Find nearest vocabulary word by cosine similarity ───
function _traj_get_logit_word(hVec, embSnap, snapVocab) {
	if (!hVec || snapVocab.length === 0) return '???';
	let bestWord = '???';
	let bestSim = -Infinity;
	let hMag = 0;
	for (let i = 0; i < hVec.length; i++) hMag += hVec[i] * hVec[i];
	hMag = Math.sqrt(hMag);
	if (hMag < 1e-12) return '???';
	for (let w = 0; w < snapVocab.length; w++) {
		const word = snapVocab[w];
		const wVec = embSnap[word];
		let dot = 0, wMag = 0;
		for (let i = 0; i < hVec.length; i++) {
			dot += hVec[i] * (wVec[i] || 0);
			wMag += (wVec[i] || 0) * (wVec[i] || 0);
		}
		wMag = Math.sqrt(wMag);
		if (wMag < 1e-12) continue;
		const cosSim = dot / (hMag * wMag);
		if (cosSim > bestSim) {
			bestSim = cosSim;
			bestWord = word;
		}
	}
	return bestWord;
}

// ─── Helper: Build 2D embedding landmark trace ───
function _traj_metric_transform(v) {
	return (window.tmMetric && window.tmMetric.transform) ? window.tmMetric.transform(v, window.tmMetric.get()) : v;
}

function _traj_unit_sphere_series() {
	const rows = [];
	const nu = 12, nv = 24;
	for (let u = 0; u <= nu; u++) {
		const row = [];
		const theta = Math.PI * u / nu;
		for (let v = 0; v <= nv; v++) {
			const phi = 2 * Math.PI * v / nv;
			row.push([
				Math.sin(theta) * Math.cos(phi),
				Math.sin(theta) * Math.sin(phi),
				Math.cos(theta)
			]);
		}
		rows.push(row);
	}
	const points = [];
	rows.forEach((row, u) => row.forEach((pt, v) => { if (u % 2 === 0 && v % 2 === 0) points.push(pt); }));
	return [
		{ type: 'surface', name: 'unit sphere', data: rows, shading: 'color', itemStyle: { color: '#3b82f6', opacity: 0.18 }, wireframe: { show: true, lineStyle: { color: '#3b82f6', opacity: 0.12 } }, silent: true },
		{ type: 'scatter3D', name: 'unit sphere points', data: points, symbolSize: 2, itemStyle: { color: '#3b82f6', opacity: 0.18 }, silent: false, tooltip: { formatter: () => (window.tmMetric && window.tmMetric.sphereHint ? window.tmMetric.sphereHint(false) : '') } }
	];
}

function _traj_build_embedding_landmarks_2D(embSnap, snapVocab, dimA, dimB) {
	const xs = [], ys = [], texts = [];
	for (const word of snapVocab) {
		const v = _traj_metric_transform(embSnap[word]);
		xs.push(v[dimA] || 0);
		ys.push(v[dimB] || 0);
		texts.push(displayToken(word));
	}
	return {
		type: 'scatter',
		x: xs, y: ys,
		mode: 'markers+text',
		text: texts,
		textposition: 'top center',
		textfont: { size: 10, color: '#475569' },
		marker: {
			size: 8,
			symbol: 'diamond',
			color: 'rgba(100, 116, 139, 0.7)',
			line: { width: 1, color: '#334155' }
		},
		name: 'Vocab Embeddings',
		legendgroup: 'vocab_emb',
		showlegend: true,
		hoverinfo: 'text',
		hovertemplate: '<b>Embedding: %{text}</b><extra></extra>'
	};
}

// ─── 1. Generate all unique dimension pairs ───
function _traj_generate_dimension_pairs(d_model) {
	const pairs = [];
	for (let i = 0; i < d_model; i++) {
		for (let j = i + 1; j < d_model; j++) {
			pairs.push([i, j]);
		}
	}
	return pairs;
}

// ─── 2. Ensure the heading element exists and update its text ───
function _traj_ensure_heading(trajDiv, pairCount) {
	let heading = trajDiv.querySelector('[data-traj-heading]');
	if (!heading) {
		heading = document.createElement('div');
		heading.setAttribute('data-traj-heading', 'true');
		heading.style.cssText = "text-align:center; padding:15px 10px 5px; font-size:1rem; color:#1e40af; width:100%;";
		trajDiv.prepend(heading);  // Use prepend to ensure it's ABOVE the grid
	}
	heading.innerHTML = `<b>Token Trajectory — choose a dimension pair (${pairCount} possible)</b>`;
	return heading;
}

// ─── 3. Ensure the grid container exists ───
function _traj_ensure_grid(trajDiv) {
	let grid = trajDiv.querySelector('[data-traj-grid]');
	if (!grid) {
		grid = document.createElement('div');
		grid.setAttribute('data-traj-grid', 'true');
		grid.style.cssText = "display:grid; grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); gap:15px; padding:10px;";
		trajDiv.appendChild(grid);
	}
	return grid;
}

// ─── 4. Ensure a slice plot div exists for a given dimension pair ───
function _traj_ensure_slice_div(grid, dimA, dimB) {
	const plotId = `traj-slice-${dimA}-${dimB}`;
	let sliceDiv = document.getElementById(plotId);
	if (!sliceDiv) {
		sliceDiv = document.createElement('div');
		sliceDiv.id = plotId;
		sliceDiv.style.cssText = "height:400px; border:1px solid #e2e8f0; border-radius:8px; background:#fff;";
		grid.appendChild(sliceDiv);
	}
	return plotId;
}

// ─── 5. Build hover text array for a single token across all stages ───
function _traj_build_hover_texts(tIdx, labels, dataPoints, embSnap, snapVocab) {
	return dataPoints.map((p, pIdx) => {
		const curVec = (p.rawData || p.data)[tIdx];
		const logitWord = _traj_get_logit_word(curVec, embSnap, snapVocab);
		const fromStage = pIdx > 0 ? dataPoints[pIdx - 1].name : '(start)';
		const toStage = p.name;
		const plotVec = p.data[tIdx] || [];
		const rawText = (curVec || []).slice(0, 3).map(v => Number(v || 0).toFixed(3)).join(', ');
		const plotText = (plotVec || []).slice(0, 3).map(v => Number(v || 0).toFixed(3)).join(', ');
		let distLine = "";
		if (pIdx > 0 && window.tmMetric && window.tmMetric.distance) {
			const prevVec = (dataPoints[pIdx - 1].rawData || dataPoints[pIdx - 1].data)[tIdx];
			const l2 = window.tmMetric.distance(prevVec, curVec, "euclidean");
			const ang = window.tmMetric.distance(prevVec, curVec, "angular");
			distLine = `<br>L2 step: ${l2.toFixed(3)}<br>angle: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
		}
		return `Token: ${labels[tIdx]} (pos ${tIdx + 1})<br>` +
			`From: ${fromStage}<br>` +
			`To: ${toStage}<br>` +
			`Raw x,y,z: [${rawText}]<br>` +
			`Plot x,y,z: [${plotText}]<br>` +
			`Nearest logit: <b>${logitWord}</b>` + distLine;
	});
}

// ─── 6. Build the main trajectory line trace for one token in a 2D slice ───
function _traj_build_token_line_trace(x, y, tokenLabel, tColor, hoverTexts) {
	return {
		type: 'scatter',
		x: x, y: y,
		mode: 'lines+markers',
		name: tokenLabel,
		legendgroup: tokenLabel,
		line: { width: 4, color: tColor },
		marker: {
			size: x.map((_, i) => i === 0 ? 0 : 14),
			symbol: 'arrow',
			angleref: 'previous',
			color: tColor
		},
		hoverinfo: 'text',
		hovertemplate: '%{text}<extra></extra>',
		text: hoverTexts,
		showlegend: true
	};
}

function _traj_build_endpoint_marker(x, y, tColor, tokenLabel, labels, tIdx, dataPoints, embSnap, snapVocab, isStart) {
	const pIdx = isStart ? 0 : dataPoints.length - 1;
	const logitWord = _traj_get_logit_word((dataPoints[pIdx].rawData || dataPoints[pIdx].data)[tIdx], embSnap, snapVocab);
	const label = isStart ? 'Start' : 'End';
	const marker = {
		type: 'scatter',
		x: [isStart ? x[0] : x[x.length - 1]],
		y: [isStart ? y[0] : y[y.length - 1]],
		mode: isStart ? 'markers+text' : 'markers',
		marker: {
			size: isStart ? 10 : 14,
			symbol: isStart ? 0 : 17,
			color: tColor,
			line: { width: isStart ? 2 : 1.5, color: '#000' }
		},
		legendgroup: tokenLabel,
		showlegend: false,
		hoverinfo: 'text',
		hovertemplate: '%{hovertext}<extra></extra>',
		hovertext: [`Token: ${labels[tIdx]} — ${label}<br>Stage: ${dataPoints[pIdx].name}<br>Nearest logit: <b>${logitWord}</b>`]
	};
	if (isStart) {
		marker.text = [labels[tIdx]];
		marker.textposition = 'bottom center';
		marker.textfont = { size: 10, color: tColor };
	}
	return marker;
}

// ─── 9. Build stage-label annotations (only for the first token) ───
function _traj_build_stage_annotations(x, y, dataPoints) {
	return dataPoints.map((p, pIdx) => ({
		x: x[pIdx], y: y[pIdx],
		xref: 'x', yref: 'y',
		text: p.name,
		showarrow: false,
		font: { size: 8, color: '#64748b' },
		yshift: 12
	}));
}

// ─── 10. Collect all traces and annotations for a single dimension-pair slice ───
function _traj_build_slice_traces(tokens, labels, dataPoints, dimA, dimB, embSnap, snapVocab) {
	const traces = [];
	const annotations = [];

	// Embedding landmark points
	traces.push(_traj_build_embedding_landmarks_2D(embSnap, snapVocab, dimA, dimB));

	tokens.forEach((token, tIdx) => {
		const hasDataInAllSteps = dataPoints.every(p => p.data && p.data[tIdx]);
		if (!hasDataInAllSteps) return;

		let x = dataPoints.map(p => p.data[tIdx][dimA]);
		let y = dataPoints.map(p => p.data[tIdx][dimB]);
		const tColor = getPositionColor(tIdx, tokens.length);
		const tokenLabel = `${labels[tIdx]} (${tIdx + 1})`;

		let hoverTexts = _traj_build_hover_texts(tIdx, labels, dataPoints, embSnap, snapVocab);
		if (window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular' && window.tmMetric.slerpPoints && x.length > 1) {
			const ax = [], ay = [], ah = [];
			for (let i = 0; i < x.length; i++) {
				if (i === 0) { ax.push(x[0]); ay.push(y[0]); ah.push(hoverTexts[0]); continue; }
				const arc = window.tmMetric.slerpPoints([x[i - 1], y[i - 1], 0], [x[i], y[i], 0], 16);
				for (let k = 1; k < arc.length; k++) { ax.push(arc[k][0]); ay.push(arc[k][1]); ah.push(hoverTexts[i]); }
			}
			x = ax; y = ay; hoverTexts = ah;
		}

		traces.push(_traj_build_token_line_trace(x, y, tokenLabel, tColor, hoverTexts));
		traces.push(_traj_build_endpoint_marker(x, y, tColor, tokenLabel, labels, tIdx, dataPoints, embSnap, snapVocab, 1));
		traces.push(_traj_build_endpoint_marker(x, y, tColor, tokenLabel, labels, tIdx, dataPoints, embSnap, snapVocab, 0));

		// Stage annotations only for the first token to avoid clutter
		if (tIdx === 0) {
			annotations.push(..._traj_build_stage_annotations(x, y, dataPoints));
		}
	});

	return { traces, annotations };
}

// ─── 11. Build the Plotly layout for a single dimension-pair slice ───
function _traj_build_slice_layout(dimA, dimB, annotations) {
	return {
		title: { text: `Dim ${dimA} × Dim ${dimB}`, font: { size: 13 } },
		xaxis: { title: `Dim ${dimA}`, showgrid: true, zeroline: false },
		yaxis: { title: `Dim ${dimB}`, showgrid: true, zeroline: false },
		annotations: annotations,
		margin: { l: 45, r: 10, b: 45, t: 40 },
		showlegend: true,
		legend: { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.2, font: { size: 11, color: themeColor('#1e293b') } }
	};
}

// ─── 12. Render a single dimension-pair slice plot ───
function _traj_render_single_slice(grid, tokens, labels, dataPoints, dimA, dimB, embSnap, snapVocab) {
	const plotId = _traj_ensure_slice_div(grid, dimA, dimB);
	const { traces, annotations } = _traj_build_slice_traces(tokens, labels, dataPoints, dimA, dimB, embSnap, snapVocab);
	const layout = _traj_build_slice_layout(dimA, dimB, annotations);
	Plotly.react(plotId, traces, layout, { responsive: true });
}

// ─── Main function: now a clean orchestrator ───
function _traj_high_dim_pair_score(dataPoints, dimA, dimB) {
	let n = 0, sumA = 0, sumB = 0, sumA2 = 0, sumB2 = 0;
	dataPoints.forEach(p => {
		(p.data || []).forEach(v => {
			if (!v) return;
			const a = v[dimA] || 0, b = v[dimB] || 0;
			sumA += a; sumB += b; sumA2 += a * a; sumB2 += b * b; n++;
		});
	});
	if (!n) return 0;
	return (sumA2 / n - (sumA / n) ** 2) + (sumB2 / n - (sumB / n) ** 2);
}

function _traj_render_high_dimensional(trajDiv, tokens, labels, dataPoints, d_model, embSnap, snapVocab) {
	const pairs = _traj_generate_dimension_pairs(d_model);
	_traj_ensure_heading(trajDiv, pairs.length);

	let controls = trajDiv.querySelector('[data-traj-controls]');
	if (!controls) {
		controls = document.createElement('div');
		controls.setAttribute('data-traj-controls', 'true');
		controls.style.cssText = 'display:flex; flex-wrap:wrap; gap:8px 12px; align-items:center; justify-content:center; padding:4px 10px 12px;';
		controls.innerHTML = '<label style="font:600 0.82rem Barlow, system-ui, sans-serif; color:#1e40af;">Dimension pair: <select data-traj-pair style="padding:4px 8px; border:1px solid #93c5fd; border-radius:6px; background:#fff;"></select></label>';
		trajDiv.appendChild(controls);
	}
	const select = controls.querySelector('[data-traj-pair]');
	if (!select) return;

	const best = pairs.reduce((acc, pair) => {
		const score = _traj_high_dim_pair_score(dataPoints, pair[0], pair[1]);
		return (!acc || score > acc.score) ? { pair, score } : acc;
	}, null).pair;

	if (!select.options.length) {
		pairs.forEach(pair => {
			const option = document.createElement('option');
			option.value = pair[0] + ',' + pair[1];
			option.textContent = `Dim ${pair[0]} / Dim ${pair[1]}`;
			select.appendChild(option);
		});
	}
	select.value = best[0] + ',' + best[1];

	const grid = _traj_ensure_grid(trajDiv);
	function renderPair(a, b) {
		grid.innerHTML = '';
		_traj_render_single_slice(grid, tokens, labels, dataPoints, a, b, embSnap, snapVocab);
	}
	select.onchange = function () {
		const parts = select.value.split(',').map(Number);
		renderPair(parts[0], parts[1]);
	};
	renderPair(best[0], best[1]);
}

function _traj_build_2d_token_traces(tokens, labels, dataPoints, embSnap, snapVocab) {
	const traces = [];
	const annotations = [];

	traces.push(_traj_build_embedding_landmarks_2D(embSnap, snapVocab, 0, 1));

	tokens.forEach((token, tIdx) => {
		if (!dataPoints.every(p => p.data && p.data[tIdx])) return;

		const x = dataPoints.map(p => p.data[tIdx][0]);
		const y = dataPoints.map(p => p.data[tIdx][1]);
		const tColor = getPositionColor(tIdx, tokens.length);
		const tokenLabel = `${labels[tIdx]} (${tIdx + 1})`;
		const hoverTexts = _traj_build_hover_texts(tIdx, labels, dataPoints, embSnap, snapVocab);

		traces.push(_traj_build_token_line_trace(x, y, tokenLabel, tColor, hoverTexts));
		traces.push(_traj_build_endpoint_marker(x, y, tColor, tokenLabel, labels, tIdx, dataPoints, embSnap, snapVocab, 1));
		traces.push(_traj_build_endpoint_marker(x, y, tColor, tokenLabel, labels, tIdx, dataPoints, embSnap, snapVocab, 0));

		if (tIdx === 0) {
			annotations.push(..._traj_build_stage_annotations(x, y, dataPoints));
		}
	});

	return { traces, annotations };
}

function _traj_render_low_dimensional(trajDiv, tokens, labels, dataPoints, d_model, embSnap, snapVocab, vfEnabled) {
	if (d_model === 3) {
		_traj_render_3d_echarts(trajDiv, tokens, labels, dataPoints, embSnap, snapVocab, vfEnabled);
		return;
	}

	// ── 2D: Plotly path ──
	const result = _traj_build_2d_token_traces(tokens, labels, dataPoints, embSnap, snapVocab);

	// ── VF overlay (all-layers) — now as TRACES, not annotations ──
	let vfTraces = [];
	if (vfEnabled) {
		const { n_heads, n_layers } = getTransformerConfig();
		const computed = _compute_trajectory_vf_2d(d_model, n_heads, n_layers);
		if (computed) vfTraces = _traj_vf_2d_plotly_traces(computed);
	}

	const axisTemplate = {
		showticklabels: false, showgrid: true, zeroline: false,
		title: { text: "" }, backgroundcolor: "rgba(0,0,0,0)"
	};

	const layout = {
		title: '<b>Token Trajectory: Embedding + Position through the Layers</b>',
		hoverlabel: _tmHoverlabel(),
		xaxis: axisTemplate, yaxis: axisTemplate,
		annotations: result.annotations,  // ← only stage labels, no VF annotations
		margin: { l: 10, r: 10, b: 50, t: 80 },
		showlegend: true,
		legend: { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.1, font: { size: 14, color: themeColor('#1e293b') } }
	};

	let circleTraces = [];
	if (d_model === 2 && window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere()) {
		const cx = [], cy = [];
		for (let a = 0; a <= 96; a++) {
			const t = 2 * Math.PI * a / 96;
			cx.push(Math.cos(t));
			cy.push(Math.sin(t));
		}
		circleTraces.push({
			type: 'scatter', x: cx, y: cy, mode: 'lines', fill: 'toself',
			fillcolor: 'rgba(59,130,246,0.12)',
			line: { color: '#3b82f6', width: 1, opacity: 0.35 },
			hoverinfo: 'text',
			text: cx.map(() => (window.tmMetric && window.tmMetric.sphereHint ? window.tmMetric.sphereHint(true) : '')),
			hovertemplate: '%{text}<extra></extra>',
			showlegend: false, name: 'unit circle'
		});
	}
	// Combine token traces + VF traces
	window.tmAnimatePlotlyTraces(trajDiv.id, [...circleTraces, ...result.traces, ...vfTraces], layout,
		{ responsive: true, displayModeBar: false }, { duration: 260 });
}

// ─── Main 3D ECharts renderer ───────────────────────────────

function _traj_render_3d_echarts(trajDiv, tokens, labels, dataPoints, embSnap, snapVocab, vfEnabled, titleSuffix) {
	const traces = [];
	const colors = window.tmPlotly.colors();
	if (window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere()) {
		Array.prototype.push.apply(traces, window.tmPlotly.sphereTraces());
	}
	const transform = v => _tmTransformMetric(v);
	const coord = v => (v || []).slice(0, 3).map(x => Number(x || 0).toFixed(3)).join(', ');

	// Vocabulary embedding landmarks
	if (snapVocab && snapVocab.length) {
		const lx = [], ly = [], lz = [], lt = [];
		snapVocab.forEach(word => {
			const v = transform(embSnap[word] || []);
			lx.push(v[0] || 0); ly.push(v[1] || 0); lz.push(v[2] || 0); lt.push(displayToken(word));
		});
		traces.push({
			type: 'scatter3d', mode: 'markers', x: lx, y: ly, z: lz,
			marker: { size: 3, symbol: 'diamond', color: 'rgba(100,116,139,0.8)' },
			text: lt, hovertext: lt, hovertemplate: 'Vocab: %{hovertext}<extra></extra>', name: 'Vocab Embeddings', showlegend: false
		});
	}

	tokens.forEach((token, tIdx) => {
		const points = dataPoints.filter(p => p.data && p.data[tIdx]);
		if (points.length < 2) return;
		const color = getPositionColor(tIdx, tokens.length);
		const xs = [], ys = [], zs = [], hover = [];
		points.forEach((p, pIdx) => {
			const plot = p.data[tIdx];
			const raw = (p.rawData || p.data)[tIdx];
			xs.push(plot[0] || 0); ys.push(plot[1] || 0); zs.push(plot[2] || 0);
			const fromStage = pIdx > 0 ? points[pIdx - 1].name : '(start)';
			let tip = `<b>${labels[tIdx]}</b> (pos ${tIdx + 1})<br>${fromStage} → ${p.name}<br>Raw x,y,z: [${coord(raw)}]<br>Plot x,y,z: [${coord(plot)}]`;
			if (pIdx > 0) {
				const prevRaw = (points[pIdx - 1].rawData || points[pIdx - 1].data)[tIdx];
				const l2 = window.tmMetric ? window.tmMetric.distance(prevRaw, raw, 'euclidean') : 0;
				const ang = window.tmMetric ? window.tmMetric.distance(prevRaw, raw, 'angular') : 0;
				tip += `<br>L2 step: ${l2.toFixed(3)}<br>angle: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
			}
			hover.push(tip);
		});
		const angular = window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular' && window.tmMetric.slerpPoints;
		const lineX = [], lineY = [], lineZ = [];
		points.forEach((p, pIdx) => {
			if (pIdx === 0) {
				const a = p.data[tIdx];
				lineX.push(a[0] || 0); lineY.push(a[1] || 0); lineZ.push(a[2] || 0);
			} else {
				const a = points[pIdx - 1].data[tIdx], b = p.data[tIdx];
				const arc = angular ? window.tmMetric.slerpPoints(a, b, 16) : [a, b];
				for (let k = 1; k < arc.length; k++) {
					lineX.push(arc[k][0] || 0); lineY.push(arc[k][1] || 0); lineZ.push(arc[k][2] || 0);
				}
			}
		});
		traces.push({
			type: 'scatter3d', mode: 'lines', x: lineX, y: lineY, z: lineZ,
			line: { color: color, width: 6 }, hoverinfo: 'skip', showlegend: false
		});
		traces.push({
			type: 'scatter3d', mode: 'markers', x: xs, y: ys, z: zs,
			marker: { size: 5, color: color },
			hovertext: hover, hovertemplate: '%{hovertext}<extra></extra>', name: labels[tIdx], showlegend: false
		});
		/* The first stage is the raw token embedding, before any position
		   vector is added. Keep its token label visible, not only on hover. */
		traces.push({
			type: 'scatter3d', mode: 'text', x: [xs[0]], y: [ys[0]], z: [zs[0]],
			text: [labels[tIdx]], textposition: 'top center',
			textfont: { color: color, size: 11 },
			hoverinfo: 'skip', showlegend: false
		});
		const cones = [];
		for (let pIdx = 1; pIdx < points.length; pIdx++) {
			const a = points[pIdx - 1].data[tIdx], b = points[pIdx].data[tIdx];
			const arc = angular ? window.tmMetric.slerpPoints(a, b, 16) : [a, b];
			const last = arc[arc.length - 1], prev = arc[arc.length - 2] || a;
			const dx = (last[0] || 0) - (prev[0] || 0), dy = (last[1] || 0) - (prev[1] || 0), dz = (last[2] || 0) - (prev[2] || 0);
			const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
			cones.push({ x: last[0] || 0, y: last[1] || 0, z: last[2] || 0, u: dx / len, v: dy / len, w: dz / len, tip: hover[pIdx] });
		}
		const cone = window.tmPlotly.coneTrace(cones, color, labels[tIdx]);
		if (cone) traces.push(cone);
	});

	if (vfEnabled && typeof _compute_trajectory_vf_3d === 'function') {
		const { n_heads, n_layers } = getTransformerConfig();
		const computed = _compute_trajectory_vf_3d(3, n_heads, n_layers);
		if (computed && computed.points) {
			const vf = computed.points.map(pt => {
				const len = pt.mag || 1;
				return { x: pt.x, y: pt.y, z: pt.z, u: pt.dx / len, v: pt.dy / len, w: pt.dz / len, tip: '|Δh| ' + pt.mag.toFixed(4) };
			});
			const cone = window.tmPlotly.coneTrace(vf, '#8b5cf6', 'Vector field');
			if (cone) traces.push(cone);
		}
	}

	const title = 'Token Trajectory: Embedding → +Position → Layer Outputs' + (window.tmMetric && window.tmMetric.label ? ' · ' + window.tmMetric.label() : '') + (titleSuffix ? ' · ' + titleSuffix : '');
	const layout = window.tmPlotly.layout3D(title, ['Dim 0', 'Dim 1', 'Dim 2']);
	window.tmPlotly.equalize3D(layout, traces);
	layout.uirevision = 'tm-trajectory';
	if (!trajDiv._tmCameraBound && trajDiv.on) {
		trajDiv.on('plotly_relayout', function (event) {
			if (event && event['scene.camera']) trajDiv._tmCamera = event['scene.camera'];
		});
		trajDiv._tmCameraBound = true;
	}
	const currentCamera = trajDiv._tmCamera ||
		(trajDiv._fullLayout && trajDiv._fullLayout.scene && trajDiv._fullLayout.scene.camera);
	if (currentCamera) layout.scene.camera = JSON.parse(JSON.stringify(currentCamera));
	if (window.echarts) { const oldChart = echarts.getInstanceByDom(trajDiv); if (oldChart) oldChart.dispose(); }
	window.tmAnimatePlotlyTraces(trajDiv, traces, layout,
		{ responsive: true, displayModeBar: false }, { duration: 260 });
}

// ─── Embedding landmark diamonds ─────────────────────────────

function _traj_ec3d_landmark_series(embSnap, snapVocab) {
	return {
		name: 'Vocab Embeddings',
		type: 'scatter3D',
		data: snapVocab.map(word => {
			const v = _traj_metric_transform(embSnap[word]);
			return { name: displayToken(word), value: [v[0], v[1] || 0, v[2] || 0] };
		}),
		symbol: 'diamond',
		symbolSize: 8,
		itemStyle: {
			color: 'rgba(100,116,139,0.8)',
			borderWidth: 1,
			borderColor: '#334155'
		},
		label: {
			show: true,
			position: 'top',
			distance: 5,
			formatter: p => p.name,
			textStyle: { fontSize: 10, color: themeColor('#475569'), fontFamily: 'Inter, sans-serif' }
		}
	};
}

// ─── Step markers (hover, start/end emphasis) for one token ──

function _traj_ec3d_marker_series(tokenLabel, color, dataPoints, tIdx, labels, embSnap, snapVocab) {
	const data = dataPoints.map((p, pIdx) => {
		const fromStage = pIdx > 0 ? dataPoints[pIdx - 1].name : '(start)';
		let hoverHtml = buildTrajectoryHoverText(
			labels[tIdx], tIdx, fromStage, p.name,
			(p.rawData || p.data)[tIdx], embSnap, snapVocab
		);
		const plotVec = p.data[tIdx] || [];
		hoverHtml += `<br>Plot x,y,z: [${(plotVec || []).slice(0, 3).map(v => Number(v || 0).toFixed(3)).join(', ')}]`;
		if (pIdx > 0 && window.tmMetric && window.tmMetric.distance) {
			const prevVec = (dataPoints[pIdx - 1].rawData || dataPoints[pIdx - 1].data)[tIdx];
			const curVec = (p.rawData || p.data)[tIdx];
			const l2 = window.tmMetric.distance(prevVec, curVec, "euclidean");
			const ang = window.tmMetric.distance(prevVec, curVec, "angular");
			hoverHtml += `<br>L2 step: ${l2.toFixed(3)}<br>angle: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
		}

		const isStart = pIdx === 0;

		return {
			value: p.data[tIdx].slice(0, 3),
			symbolSize: isStart ? 10 : 4,
			itemStyle: {
				color: color,
				borderWidth: isStart ? 2 : 0,
				borderColor: '#000',
				opacity: isStart ? 1 : 0.01   // ← invisible but still hoverable
			},
			_hover: hoverHtml
		};
	});

	return {
		name: tokenLabel,
		type: 'scatter3D',
		data: data,
		symbol: 'circle',
		tooltip: { formatter: params => params.data._hover }
	};
}

// ─── Full chart option ───────────────────────────────────────

function _traj_ec3d_option(series, legendData) {
	return {
		title: {
			text: 'Token Trajectory: Embedding → +Position → Layer Outputs' + (window.tmMetric && window.tmMetric.label ? ' · ' + window.tmMetric.label() : ''),
			left: 'center', top: 10,
			textStyle: { fontSize: 14, fontWeight: 'bold', color: themeColor('#1e293b') }
		},
		tooltip: { show: true, trigger: 'item', confine: true },
		legend: {
			data: legendData,
			orient: 'horizontal',
			bottom: 5, left: 'center',
			textStyle: { fontSize: 12, color: themeColor('#1e293b') }
		},
		xAxis3D: { type: 'value', name: 'Dim 0' },
		yAxis3D: { type: 'value', name: 'Dim 1' },
		zAxis3D: { type: 'value', name: 'Dim 2' },
		grid3D:_defaultGrid3DConfig({
			axisLine:    { lineStyle: { color: themeColor('#cbd5e1') } },
			axisPointer: { show: false }
		}),
		series: series
	};
}

// ─── Main function: now a clean orchestrator ───
function tlab_render_trajectory_plot(d_model) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	const mainContainer = document.getElementById('transformer-migration-plots-container');
	if (!mainContainer || !window.tlab_trajectory_collector) return;

	const { tokens, steps, displayTokens } = window.tlab_trajectory_collector;

	const sortedKeys = Object.keys(steps).sort();
	if (sortedKeys.length < 3) return;

	let trajDiv = document.getElementById('transformer-trajectory-full-path');
	if (!trajDiv) {
		trajDiv = document.createElement('div');
		trajDiv.id = 'transformer-trajectory-full-path';
		mainContainer.appendChild(trajDiv);
	}

	const placeholder = trajDiv.querySelector('.traj-loading-placeholder');
	if (placeholder) placeholder.remove();
	trajDiv.style.display        = 'block';
	trajDiv.style.alignItems     = '';
	trajDiv.style.justifyContent = '';
	trajDiv.style.width          = '100%';

	const labels = displayTokens || tokens.map((t, i) => {
		if (typeof t === 'string') return displayToken(t);
		return displayToken(tlab_get_top_word_only(t));
	});

	const dataPoints = sortedKeys.map(k => steps[k]);
	const { embSnap, snapVocab } = _traj_snapshot_embeddings();
	const vfEnabled = window._trajectoryVfEnabled && d_model <= 3;
	const metric = (window.tmMetric && window.tmMetric.get) ? window.tmMetric.get() : "angular";
	const transform = (v) => (window.tmMetric && window.tmMetric.transform) ? window.tmMetric.transform(v, metric) : v;
	const plottedPoints = dataPoints.map(stage => {
		if (!stage || !stage.data) return stage;
		return Object.assign({}, stage, { data: stage.data.map(transform), rawData: stage.data });
	});

	if (d_model >= 4) {
		if (window.tmHighDimMode === 'parallel') {
			_traj_render_high_dimensional(trajDiv, tokens, labels, plottedPoints, d_model, embSnap, snapVocab);
		} else {
			const all = [];
			plottedPoints.forEach(p => { if (p && p.data) all.push(...p.data); });
			const coords = (window.tmPCA3 ? window.tmPCA3(all) : all.map(v => v.slice(0, 3)));
			const normalize3 = p => { const n = Math.sqrt(p.reduce((s, x) => s + x * x, 0)) || 1; return p.map(x => x / n); };
			let cursor = 0;
			const pcaPoints = plottedPoints.map(p => {
				if (!p || !p.data) return p;
				const chunk = coords.slice(cursor, cursor + p.data.length);
				cursor += p.data.length;
				return Object.assign({}, p, { data: metric === 'angular' ? chunk.map(normalize3) : chunk, rawData: p.rawData || p.data });
			});
			_traj_render_3d_echarts(trajDiv, tokens, labels, pcaPoints, {}, [], false, 'PCA (d→3)');
		}
		requestAnimationFrame(() => {
			const actualHeight = trajDiv.scrollHeight;
			trajDiv.style.height    = actualHeight + 'px';
			trajDiv.style.minHeight = actualHeight + 'px';
		});
	} else {
		_traj_render_low_dimensional(trajDiv, tokens, labels, plottedPoints, d_model, embSnap, snapVocab, vfEnabled);
	}
}

function buildVocabTransitionRows(tokens, start_h, end_h, d_model) {
	return tokens.map((_, tIdx) => {
		const fromList = tlab_get_top_vocab_list(start_h[tIdx], d_model);
		const toList = tlab_get_top_vocab_list(end_h[tIdx], d_model);
		const colorCmd = getPositionColor(tIdx, tokens.length, 'temml');

		return fromList.map((fromItem, i) => {
			const toItem = toList[i] || { word: '???', prob: 0 };
			const cleanFrom = fromItem.word.replace(/#/g, '\\#').replace(/_/g, '\\_');
			const cleanTo = toItem.word.replace(/#/g, '\\#').replace(/_/g, '\\_');
			const fromProb = Math.round(fromItem.prob * 100);
			const toProb = Math.round(toItem.prob * 100);

			if (fromItem.word === toItem.word) {
				if (fromProb === toProb) {
					return `${colorCmd} \\text{${cleanFrom}}`;
				}
				const arrow = toProb > fromProb ? '\\uparrow' : '\\downarrow';
				return `${colorCmd} \\text{${cleanFrom}} (${fromProb}\\% \\,${arrow}\\, ${toProb}\\%)`;
			}

			return `${colorCmd} \\text{${cleanFrom}} (${fromProb}\\%) \\rightarrow \\text{${cleanTo}} (${toProb}\\%)`;
		}).join(' & ');
	}).join(' \\\\ ');
}

function ensureLatexDebugDiv(id, plotDiv) {
	let latexDiv = document.getElementById(id + '-latex-debug');
	if (!latexDiv) {
		latexDiv = document.createElement('div');
		latexDiv.id = id + '-latex-debug';
		latexDiv.style.cssText = 'margin-top: 20px; overflow-x: auto; font-size: 0.8rem; max-width: 100%; box-sizing: border-box;';

		plotDiv.parentNode.insertBefore(latexDiv, plotDiv.nextSibling);
	}
	return latexDiv;
}

function tlab_render_latex_matrix(id, plotDiv, tokens, start_h, end_h, h_after, d_model, tokenStrings) {
	const vocabRows = buildVocabTransitionRows(tokens, start_h, end_h, d_model);
	const ts = tokenStrings || null;
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	const layerMatch = id.match(/migration-layer-(\d+)/);
	const layerLabel = layerMatch
		? (isDe ? `Schicht ${parseInt(layerMatch[1], 10)}` : `layer ${parseInt(layerMatch[1], 10)}`)
		: (isDe ? 'Schicht' : 'layer');

	let stageLabel = isDe ? 'Schicht-Ausgabe' : 'layer output';
	if (layerMatch) {
		stageLabel = isDe ? `Ausgabe Schicht ${parseInt(layerMatch[1], 10)}` : `out layer ${parseInt(layerMatch[1], 10)}`;
	}
	const hAfterMatrix = matrixToPmatrixLabeled(h_after, ts, stageLabel);
	const interpNote = isDe
		? 'Die linke Matrix ist der Hidden State $h_\\text{after}$ nach diesem Layer. Die rechte Gleichung projiziert ihn mit der Vokabular-Matrix $W_\\text{vocab}$ auf Wörter: Sie zeigt, welche Wörter der Layer nahelegt und wie sich diese Repräsentationen verschieben. Das ist Logit-Lens/Feature Migration und nur zur Interpretation; der Forward-Pass benutzt diese Projektion nicht.'
		: 'The left matrix is the hidden state $h_\\text{after}$ after this layer. The equation on the right projects it with the vocabulary matrix $W_\\text{vocab}$ onto words: it shows which words the layer suggests and how those representations shift. This is logit lens/feature migration and only for interpretation; the forward pass does not use it.';

	function safe(value) {
		return displayToken(String(value == null ? '' : value))
			.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
	}
	function topWords(vec, count) {
		return tlab_get_top_vocab_list(vec, d_model).slice(0, count);
	}
	function chip(item, color) {
		const pct = Math.max(0, Math.min(100, Math.round((item.prob || 0) * 100)));
		return `<span class="tm-logit-chip" style="--tm-logit-color:${color}"><span class="tm-logit-word">${safe(item.word)}</span><span class="tm-logit-pct">${pct}%</span><i style="width:${pct}%"></i></span>`;
	}
	const rows = tokens.map((_, tIdx) => {
		const before = topWords(start_h[tIdx], 3);
		const after = topWords(end_h[tIdx], 3);
		const label = ts && ts[tIdx] ? displayToken(ts[tIdx]) : displayToken(tlab_get_top_word_only(h_after[tIdx]));
		return `<div class="tm-logit-row"><span class="tm-logit-token">${safe(label)}</span><div class="tm-logit-side">${before.map(function (w) { return chip(w, 'var(--tm-blue)'); }).join('')}</div><span class="tm-logit-arrow">→</span><div class="tm-logit-side">${after.map(function (w) { return chip(w, 'var(--tm-green)'); }).join('')}</div></div>`;
	}).join('');

	const compact = `<div class="tm-logit-lens"><div class="tm-logit-head"><span>${isDe ? 'Token' : 'token'}</span><span>${isDe ? 'vorher' : 'before'}</span><span>${isDe ? 'nachher' : 'after'}</span></div>${rows}</div>`;
	const full = `<details class="tm-logit-full"><summary>${isDe ? 'Vollständige Logit-Lens-Matrix' : 'Full logit-lens matrix'}</summary><p class="tm-logit-note">${interpNote}</p><div style="overflow-x:auto; padding:8px 0;">$$h_\\text{after} = ${hAfterMatrix}$$</div><div style="overflow-x:auto; padding:8px 0;">$$h_\\text{after} \\cdot W_\\text{vocab} = \\begin{pmatrix} ${vocabRows} \\end{pmatrix}$$</div></details>`;
	const html = `<div class="tm-logit-wrap"><div class="tm-logit-title">${isDe ? 'Logit-Linse · ' : 'Logit lens · '}${layerLabel}</div>${compact}${full}</div>`;

	const latexDiv = ensureLatexDebugDiv(id, plotDiv);
	if (latexDiv._lastLatexHash === html) return;
	latexDiv._lastLatexHash = html;
	heightLockedMathUpdate([latexDiv], [html]);
}

function tlab_get_top_word_only(h_vec) {
	if (!window.persistentEmbeddingSpace) return "???";
	const vocabulary = Object.keys(window.persistentEmbeddingSpace);
	let maxDot = -Infinity;
	let bestWord = "???";
	vocabulary.forEach(word => {
		const w_vec = window.persistentEmbeddingSpace[word];
		const dot = dotProduct(h_vec, w_vec);
		if (dot > maxDot) {
			maxDot = dot;
			bestWord = word;
		}
	});
	return bestWord;
}

function tlab_get_top_vocab_list(h_vec, d_model) {
	if (!window.persistentEmbeddingSpace) return [];
	const vocabulary = Object.keys(window.persistentEmbeddingSpace);
	const { temperature } = getTransformerConfig();

	let scores = vocabulary.map(word => {
		const w_vec = window.persistentEmbeddingSpace[word];
		const dot = dotProduct(h_vec, w_vec);
		return { word, score: dot };
	});

	const scaledScores = scores.map(s => s.score / temperature);
	const probs = softmax(scaledScores);

	return scores.map((s, i) => ({
		word: displayToken(s.word).replace(/#/g, '\\#').replace(/_/g, '\\_'),
		prob: probs[i]
	})).sort((a, b) => b.prob - a.prob).slice(0, d_model);
}

function render_positional_shift_plot(tokenStrings, d_model) {
	const containerId = 'transformer-pe-shift-plot';

	if (!Array.isArray(tokenStrings) || typeof tokenStrings[0] !== 'string') {
		console.error("Plotting requires an array of string tokens.");
		return [];
	}

	const injectedEmbeddings = embedTokensWithPE(tokenStrings, d_model);

	registerLazyRenderable(
		containerId,
		positionalShiftRegistry,
		positionalShiftObserver,
		{ tokenStrings, d_model, injectedEmbeddings },
		() => _execute_shift_render(tokenStrings, d_model, injectedEmbeddings),
		PlotState.loadingMarkup('Wait for Positional Shift Plot to load...')
	);

	return injectedEmbeddings;
}

function _execute_shift_render(tokenStrings, d_model, injectedEmbeddings) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	const container = document.getElementById('transformer-pe-shift-plot');
	if (!Array.isArray(tokenStrings) || typeof tokenStrings[0] !== 'string') {
		console.error("Plotting requires an array of string tokens.");
		return;
	}
	if (!window.persistentEmbeddingSpace || Object.keys(window.persistentEmbeddingSpace).length === 0) {
		_renderChartError(container, '⚠️ Invalid Configuration — positional shift unavailable',
			'No embedding space exists because <i>d<sub>model</sub></i> is not evenly divisible by <i>h</i>. Fix the configuration above to restore this visualization.');
		return;
	}
	const kind = d_model === 3
		? '3d'
		: (d_model <= 2 ? '2d' : (window.tmHighDimMode === 'parallel' ? 'parcoords' : '3d'));
	tmPreparePlotlyFrame(container, kind);
	const rawBase = tokenStrings.map(t => window.persistentEmbeddingSpace[t] || []);
	const rawCombined = injectedEmbeddings;
	const base = rawBase.map(_tmTransformMetric);
	const combined = rawCombined.map(_tmTransformMetric);
	if (d_model === 3) {
		_shift_render_3d_plotly(container, tokenStrings, rawBase, rawCombined, base, combined);
	} else if (d_model <= 2) {
		_shift_render_2d_plotly(container, tokenStrings, rawBase, rawCombined, base, combined, d_model);
	} else if (window.tmHighDimMode === 'parallel') {
		_shift_render_highdim_plotly(container, tokenStrings, base, combined, d_model);
	} else {
		const all = base.concat(combined);
		const coords = (window.tmPCA3 ? window.tmPCA3(all) : all.map(v => v.slice(0, 3)));
		const normalize3 = p => { const n = Math.sqrt(p.reduce((s, x) => s + x * x, 0)) || 1; return p.map(x => x / n); };
		const plotted = (window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular') ? coords.map(normalize3) : coords;
		const nTokens = tokenStrings.length;
		_shift_render_3d_plotly(container, tokenStrings, rawBase, rawCombined, plotted.slice(0, nTokens), plotted.slice(nTokens), 'PCA (d→3)');
	}
}

function _shift_metricTip(token, pos, rawBase, rawCombined) {
	const l2 = window.tmMetric ? window.tmMetric.distance(rawBase, rawCombined, "euclidean") : 0;
	const ang = window.tmMetric ? window.tmMetric.distance(rawBase, rawCombined, "angular") : 0;
	const coord = v => (v || []).slice(0, 3).map(x => Number(x || 0).toFixed(3)).join(', ');
	return `<b>${displayToken(token)}</b> (pos ${pos})<br>Raw x,y,z:<br>[${coord(rawBase)}]<br>→ [${coord(rawCombined)}]<br>L2: ${l2.toFixed(3)}<br>angle: ${ang.toFixed(3)} (${(ang * 180).toFixed(1)}°)`;
}

function _shift_render_2d_plotly(container, tokenStrings, rawBase, rawCombined, base, combined, d_model) {
	if (!window.tmPlotly) return;
	const traces = [];
	if (window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere() && d_model === 2) {
		Array.prototype.push.apply(traces, window.tmPlotly.circleTraces());
	}
	tokenStrings.forEach((token, pos) => {
		const from = base[pos] || [], to = combined[pos] || [];
		const tip = _shift_metricTip(token, pos, rawBase[pos] || [], rawCombined[pos] || []);
		const color = getPositionColor(pos, tokenStrings.length - 1);
		const angular = window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular' && window.tmMetric.slerpPoints;
		const arc2 = angular ? window.tmMetric.slerpPoints([from[0], from[1] || 0, 0], [to[0], to[1] || 0, 0], 14).map(pt => [pt[0], pt[1]]) : [[from[0], from[1] || 0], [to[0], to[1] || 0]];
		traces.push({
			type: 'scatter', mode: 'lines+markers',
			x: arc2.map(pt => pt[0]), y: arc2.map(pt => pt[1]),
			line: { color: color, width: 2 },
			marker: {
				symbol: arc2.map((_, k) => k === arc2.length - 1 ? 'arrow' : 'circle'),
				size: arc2.map((_, k) => k === arc2.length - 1 ? 8 : (k === 0 ? 6 : 0)),
				color: color, angleref: 'previous'
			},
			hovertext: arc2.map(() => tip), hovertemplate: '%{hovertext}<extra></extra>', showlegend: false
		});
		traces.push({
			type: 'scatter', mode: 'markers+text', x: [from[0]], y: [from[1] || 0],
			marker: { size: 7, color: color, line: { color: themeColor('#1e293b'), width: 1 } },
			text: [displayToken(token)], textposition: 'bottom center',
			textfont: { size: 10, color: themeColor('#334155') },
			hovertext: [tip], hovertemplate: '%{hovertext}<extra></extra>', showlegend: false
		});
	});
	const layout = window.tmPlotly.layout2D('', ['Dim 0', 'Dim 1']);
	if (window.echarts) { const oldChart = echarts.getInstanceByDom(container); if (oldChart) oldChart.dispose(); }
	window.tmAnimatePlotlyTraces(container, traces, layout,
		{ responsive: true, displayModeBar: false }, { duration: 260 });
}

function _shift_render_3d_plotly(container, tokenStrings, rawBase, rawCombined, base, combined, modeLabel) {
	if (!window.tmPlotly) return;
	const traces = [];
	if (window.tmMetric && window.tmMetric.showSphere && window.tmMetric.showSphere()) {
		Array.prototype.push.apply(traces, window.tmPlotly.sphereTraces());
	}
	const markerPoints = [];
	tokenStrings.forEach((token, pos) => {
		const from = base[pos] || [], to = combined[pos] || [];
		const tip = _shift_metricTip(token, pos, rawBase[pos] || [], rawCombined[pos] || []);
		const color = getPositionColor(pos, tokenStrings.length - 1);
		const angular3 = window.tmMetric && window.tmMetric.get && window.tmMetric.get() === 'angular' && window.tmMetric.slerpPoints;
		const arc3 = angular3 ? window.tmMetric.slerpPoints(from, to, 14) : [from, to];
		traces.push({
			type: 'scatter3d', mode: 'lines',
			x: arc3.map(pt => pt[0]), y: arc3.map(pt => pt[1] || 0), z: arc3.map(pt => pt[2] || 0),
			line: { color: color, width: 6 }, hoverinfo: 'skip', showlegend: false
		});
		const last3 = arc3[arc3.length - 1], prev3 = arc3[arc3.length - 2] || from;
		const dx = last3[0] - prev3[0], dy = (last3[1] || 0) - (prev3[1] || 0), dz = (last3[2] || 0) - (prev3[2] || 0);
		const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
		const cone = window.tmPlotly.coneTrace([{ x: last3[0], y: last3[1] || 0, z: last3[2] || 0, u: dx / len, v: dy / len, w: dz / len, tip: tip }], color, token, 0.044);
		if (cone) traces.push(cone);
		markerPoints.push({ x: from[0], y: from[1] || 0, z: from[2] || 0, size: 6, color: color, symbol: 'circle', hover: tip, label: displayToken(token) });
		markerPoints.push({ x: to[0], y: to[1] || 0, z: to[2] || 0, size: 8, color: color, symbol: 'diamond', hover: tip });
	});
	if (markerPoints.length) traces.push(_tmMarkerTrace(markerPoints));
	const metricLabel = (window.tmMetric && window.tmMetric.label) ? window.tmMetric.label() : '';
	const title = 'Positional shift' + (metricLabel ? ' · ' + metricLabel : '') + (modeLabel ? ' · ' + modeLabel : '');
	const layout = window.tmPlotly.layout3D(title, ['Dim 0', 'Dim 1', 'Dim 2']);
	window.tmPlotly.equalize3D(layout, traces);
	if (window.echarts) { const oldChart = echarts.getInstanceByDom(container); if (oldChart) oldChart.dispose(); }
	window.tmAnimatePlotlyTraces(container, traces, layout,
		{ responsive: true, displayModeBar: false }, { duration: 260 });
}

function _tmMarkerTrace(points, name) {
	const hasLabels = points.some(p => p.label);
	return {
		type: 'scatter3d', mode: hasLabels ? 'markers+text' : 'markers',
		x: points.map(p => p.x), y: points.map(p => p.y), z: points.map(p => p.z),
		marker: {
			size: points.map(p => p.size),
			color: points.map(p => p.color),
			symbol: points.map(p => p.symbol)
		},
		text: hasLabels ? points.map(p => p.label || '') : undefined,
		textposition: hasLabels ? 'bottom center' : undefined,
		textfont: hasLabels ? { size: 10, color: themeColor('#334155') } : undefined,
		hovertext: points.map(p => p.hover || ''),
		hovertemplate: '%{hovertext}<extra></extra>',
		showlegend: false,
		name: name || 'tokens'
	};
}

function _shift_render_highdim_plotly(container, tokenStrings, base, combined, d_model) {
	const dims = [];
	for (let i = 0; i < d_model; i++) {
		const baseLabel = d_model > 10 && i % 2 ? '' : `D${i}`;
		dims.push({ label: baseLabel, values: base.map(v => (v[i] || 0)) });
		dims.push({ label: d_model > 6 ? '' : `D${i}+`, values: combined.map(v => (v[i] || 0)) });
	}
	const colors = tokenStrings.map((_, i) => i);
	try {
		Plotly.react(container, [{
			type: 'parcoords',
			line: { color: colors, colorscale: [[0, '#3b82f6'], [1, '#10b981']], showscale: false },
			dimensions: dims
		}], {
			paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
			title: { text: '' },
			margin: { l: 60, r: 30, t: 10, b: 20 },
			labelfont: { size: 9, color: themeColor('#64748b') }, tickfont: { size: 8, color: themeColor('#64748b') }, labelside: 'bottom'
		}, { responsive: true, displayModeBar: false });
	} catch (e) {
		Plotly.react(container, [{
			type: 'scatter', mode: 'markers',
			x: base.map(v => v[0] || 0), y: combined.map(v => v[0] || 0),
			marker: { size: 6, color: colors, colorscale: [[0, '#3b82f6'], [1, '#10b981']] }
		}], window.tmPlotly.layout2D('', ['D0 Base', 'D0 +PE']), { responsive: true, displayModeBar: false });
	}
}

function tf_layer_norm(x, gamma, beta) {
	return tidy(() => {
		const { mean, variance } = tf.moments(x, -1, true);
		const tf_epsilon = scalar(epsilon);
		const normalized = x.sub(mean).div(tf.sqrt(variance.add(tf_epsilon)));
		return normalized.mul(gamma).add(beta);
	});
}

function tf_gelu(x) {
	return tidy(() => {
		const half = scalar(0.5);
		const one = scalar(1);
		const sqrtTwo = scalar(Math.SQRT2);
		return x.mul(half).mul(one.add(tf.erf(x.div(sqrtTwo))));
	});
}

function tf_silu(x) {
	return x.mul(x.sigmoid());
}

function tf_activation(kind, x) {
	switch (kind || tmActivationKind()) {
		case "relu": return x.relu();
		case "silu": return tf_silu(x);
		case "tanh": return x.tanh();
		case "gelu":
		default: return tf_gelu(x);
	}
}

function applyTransformerPreset(name) {
	if (!name || name === 'custom') return;
	const presets = {
		tiny:          { d: 3,  h: 3, n: 4, ffn: 12,  text: 'the king rules the land and the queen rules the sea' },
		wide16:        { d: 16, h: 4, n: 4, ffn: 64,  text: 'the king rules the land and the queen rules the sea' },
		wide32:        { d: 32, h: 8, n: 4, ffn: 128, text: 'the king rules the land and the queen rules the sea' },
		wide64:        { d: 64, h: 8, n: 4, ffn: 256, text: 'the king rules the land and the queen rules the sea' },
		copy16:        { d: 16, h: 4, n: 2, ffn: 64,  text: 'a b c d a b c d a b c d x y z w x y z w' },
		conditional16: { d: 16, h: 4, n: 2, ffn: 64,  text: 'if a then b . now a so b . if x then y . now x so y .' }
	};
	const preset = presets[name];
	if (!preset) return;
	const setVal = (id, value) => {
		const el = document.getElementById(id);
		if (!el) return;
		el.value = String(value);
		el.dispatchEvent(new Event('input', { bubbles: true }));
	};
	const tok = document.getElementById('transformer-tokenizer-type');
	if (tok) { tok.value = 'regex'; tok.dispatchEvent(new Event('change', { bubbles: true })); }
	if (preset.text) {
		const ta = document.getElementById('transformer-training-data');
		if (ta) {
			ta.value = preset.text;
			ta.dispatchEvent(new Event('input', { bubbles: true }));
		}
	}
	setVal('transformer-dimension-model', preset.d);
	setVal('transformer-heads', preset.h);
	setVal('transformer-depth', preset.n);
	setVal('transformer-ffn-size', preset.ffn);
	clearTimeout(trainingDebounceTimer);
	if (window.syncTransformerSettings) window.syncTransformerSettings('preset');
	const tokens = (typeof getTrainingTokens === 'function') ? getTrainingTokens() : [];
	if (tokens.length > 1) setVal('transformer-context-size', Math.min(256, tokens.length - 1));
	if (name === 'wide16' || name === 'wide32' || name === 'wide64') window.tmHighDimMode = 'pca';
	if (typeof run_transformer_demo === 'function') run_transformer_demo();
}
window.applyTransformerPreset = applyTransformerPreset;

function syncTransformerSettings(trigger) {
	const dimSlider = document.getElementById('transformer-dimension-model');
	const headSlider = document.getElementById('transformer-heads');

	let d_model = parseInt(dimSlider.value);
	let h = parseInt(headSlider.value);

	// ── NO AUTO-SNAPPING ──
	// Just update the labels to reflect whatever the user chose.
	document.getElementById('dim-val').innerText = d_model;
	document.getElementById('heads-val').innerText = h;
	const ffnSlider = document.getElementById('transformer-ffn-size');
	const ffnVal = document.getElementById('ffn-val');
	if (ffnSlider) {
		const d_ff = Math.max(1, parseInt(ffnSlider.value) || d_model * 4);
		if (ffnVal) ffnVal.innerText = d_ff;
		window.last_d_ff = d_ff;
	}

	// Clear stale weights so the next valid run reinitializes cleanly
	window.currentWeights = null;
	window.persistentEmbeddingSpace = null;
	window.last_d_model = d_model;

	// Check validity and update the UI accordingly
	updateArchitectureValidityUI();

	// Re-run even when only the attention slices are impossible: the
	// tokenizer, embedding and position views still work and must refresh.
	debounced_run_transformer_demo();
}

function updateArchitectureValidityUI() {
	const d_model = parseInt(document.getElementById('transformer-dimension-model').value) || 3;
	const h       = parseInt(document.getElementById('transformer-heads').value) || 1;
	const isValid = (d_model % h === 0);
	const isDe    = !!(window.TM && TM.lang && TM.lang() === 'de');
	const panelOpen = tmHyperOverlayOpen();

	// ── Train button ──
	const trainBtn = document.querySelector('.train-btn');
	if (trainBtn) {
		if (!isValid) {
			trainBtn.disabled = true;
			trainBtn.title = isDe
				? `d_model (${d_model}) muss durch die Anzahl der Heads (${h}) teilbar sein`
				: `d_model (${d_model}) must be divisible by heads (${h})`;
			trainBtn.style.opacity = '0.45';
			trainBtn.style.cursor = 'not-allowed';
		} else {
			// Delegate to the existing function so the token-count check
			// is also evaluated before enabling.
			updateTrainButtonState();
		}
	}

	// ── Validity message container ──
	let msgDiv = document.getElementById('arch-validity-message');
	if (!msgDiv) {
		msgDiv = document.createElement('div');
		msgDiv.id = 'arch-validity-message';
		document.body.appendChild(msgDiv);
	}

	const validHeads = getValidHeads(d_model);
	const validDims  = getValidDimensions(h);
	const dkValue = (d_model / h).toFixed(2);
	updateArchitectureInlineValidity({ isValid, d_model, h, validHeads, validDims, dkValue, isDe });

	if (isValid) {
		msgDiv.style.display = 'none';
		msgDiv.innerHTML = '';
		setSliderOutline('transformer-dimension-model', '');
		setSliderOutline('transformer-heads', '');
		return;
	}

	// ── Invalid state: mark the sliders ──
	setSliderOutline('transformer-dimension-model', '2px solid var(--tm-coral, var(--mn-rose, #9185be))');
	setSliderOutline('transformer-heads', '2px solid var(--tm-coral, var(--mn-rose, #9185be))');

	// The panel shows the reason next to each offending slider, so the
	// floating toast only speaks when the panel is closed.
	if (panelOpen) {
		msgDiv.style.display = 'none';
		msgDiv.innerHTML = '';
		return;
	}

	msgDiv.style.cssText = `
	display: block;
	position: fixed;
	top: 70px;
	right: 16px;
	left: auto;
	z-index: 10050;
	max-width: min(480px, calc(100vw - 24px));
	margin: 0;
	padding: 12px 16px;
	box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
	background: color-mix(in srgb, var(--tm-coral, var(--mn-rose, #9185be)) 10%, var(--tm-paper, #ffffff));
	border: 2px solid var(--tm-coral, var(--mn-rose, #9185be));
	border-radius: 8px;
	font-size: 0.85rem;
	color: var(--tm-ink, var(--mn-text, #000000));
	line-height: 1.7;
    `;

	msgDiv.innerHTML = isDe ? `
	<strong>⚠️ Ungültige Konfiguration — Training deaktiviert</strong><br>
	<p>
	    $d_{\\text{model}}$ muss durch $h$ teilbar sein, damit jeder
	    Attention-Kopf einen gleich großen, ganzzahligen Ausschnitt des Vektors bekommt:
	</p>
	<p style="text-align:center;">
	    $d_k = \\dfrac{d_{\\text{model}}}{h} = \\dfrac{${d_model}}{${h}} = ${dkValue}$
	    &nbsp;— <strong>keine ganze Zahl.</strong>
	</p>

	<p style="margin-top:8px;">
	    <strong>Option A</strong> — behalte $d_{\\text{model}} = ${d_model}$,
	    ändere $h$ auf einen von:
	    <code>${validHeads.length > 0 ? validHeads.join(', ') : 'keiner im Reglerbereich'}</code>
	</p>
	<p>
	    <strong>Option B</strong> — behalte $h = ${h}$,
	    ändere $d_{\\text{model}}$ auf einen von:
	    <code>${validDims.length > 0 ? validDims.join(', ') : 'keiner im Reglerbereich'}</code>
	</p>
	<p style="margin-top:8px;">
	    Tokenisierung und Embedding funktionieren weiterhin; nur die Attention-Schichten brauchen die ganzzahlige Teilung.
	</p>
    ` : `
	<strong>⚠️ Invalid Configuration — Training Disabled</strong><br>
	<p>
	    $d_{\\text{model}}$ must be evenly divisible by $h$ so that each
	    attention head receives an equal integer-sized slice of the vector:
	</p>
	<p style="text-align:center;">
	    $d_k = \\dfrac{d_{\\text{model}}}{h} = \\dfrac{${d_model}}{${h}} = ${dkValue}$
	    &nbsp;— <strong>not an integer.</strong>
	</p>

	<p style="margin-top:8px;">
	    <strong>Fix option A</strong> — keep $d_{\\text{model}} = ${d_model}$,
	    change $h$ to one of:
	    <code>${validHeads.length > 0 ? validHeads.join(', ') : 'none in slider range'}</code>
	</p>
	<p>
	    <strong>Fix option B</strong> — keep $h = ${h}$,
	    change $d_{\\text{model}}$ to one of:
	    <code>${validDims.length > 0 ? validDims.join(', ') : 'none in slider range'}</code>
	</p>
	<p style="margin-top:8px;">
	    Tokenization and embedding still work; only the attention layers need the integer slice.
	</p>
    `;
	if (msgDiv) _renderTemmlOnElements([msgDiv]);
}

function tmHyperOverlayOpen() {
	const overlay = document.getElementById('transformer-hyper-overlay');
	return !!overlay && !overlay.hidden;
}

function tmArchitectureConfigValid() {
	const dimSlider = document.getElementById('transformer-dimension-model');
	const headSlider = document.getElementById('transformer-heads');
	if (!dimSlider || !headSlider) return true;
	const d_model = parseInt(dimSlider.value, 10);
	const h = parseInt(headSlider.value, 10);
	return d_model > 0 && h > 0 && d_model % h === 0;
}
window.tmArchitectureConfigValid = tmArchitectureConfigValid;

function _tmSetInlineValidityNote(note, field, html) {
	if (!note) return;
	note.innerHTML = html || '';
	note.hidden = !html;
	if (field) field.classList.toggle('tm-field-invalid', !!html);
}

function updateArchitectureInlineValidity(state) {
	const dimNote = document.getElementById('tm-hyper-invalid-dim');
	const headNote = document.getElementById('tm-hyper-invalid-heads');
	const closeHint = document.getElementById('tm-hyper-close-hint');
	const dimSlider = document.getElementById('transformer-dimension-model');
	const headSlider = document.getElementById('transformer-heads');
	const dimField = dimSlider ? dimSlider.closest('.transformer-config-field') : null;
	const headField = headSlider ? headSlider.closest('.transformer-config-field') : null;

	if (state.isValid) {
		_tmSetInlineValidityNote(dimNote, dimField, '');
		_tmSetInlineValidityNote(headNote, headField, '');
		if (closeHint) {
			closeHint.hidden = true;
			closeHint.textContent = '';
		}
		return;
	}

	const dkText = state.isDe ? state.dkValue.replace('.', ',') : state.dkValue;
	const dimChoices = state.validDims.length
		? state.validDims.join(', ')
		: (state.isDe ? 'keiner im Reglerbereich' : 'none in slider range');
	const headChoices = state.validHeads.length
		? state.validHeads.join(', ')
		: (state.isDe ? 'keiner im Reglerbereich' : 'none in slider range');

	_tmSetInlineValidityNote(dimNote, dimField, state.isDe
		? `<strong>Warum das nicht geht:</strong> <code>d_model = ${state.d_model}</code> ist nicht durch <code>h = ${state.h}</code> teilbar. Jeder Attention-Kopf braucht eine ganze Anzahl von Dimensionen, aber <code>d_k = ${state.d_model} / ${state.h} = ${dkText}</code>. Setze <code>d_model</code> auf ${dimChoices} oder ändere die Heads.`
		: `<strong>Why this cannot work:</strong> <code>d_model = ${state.d_model}</code> is not divisible by <code>h = ${state.h}</code>. Each attention head needs a whole number of dimensions, but <code>d_k = ${state.d_model} / ${state.h} = ${dkText}</code>. Set <code>d_model</code> to ${dimChoices} or change the heads.`);
	_tmSetInlineValidityNote(headNote, headField, state.isDe
		? `<strong>Warum das nicht geht:</strong> <code>h = ${state.h}</code> teilt <code>d_model = ${state.d_model}</code> nicht. Jeder Attention-Kopf braucht eine ganze Anzahl von Dimensionen, aber <code>d_k = ${state.d_model} / ${state.h} = ${dkText}</code>. Setze <code>h</code> auf ${headChoices} oder ändere d_model.`
		: `<strong>Why this cannot work:</strong> <code>h = ${state.h}</code> does not divide <code>d_model = ${state.d_model}</code>. Each attention head needs a whole number of dimensions, but <code>d_k = ${state.d_model} / ${state.h} = ${dkText}</code>. Set <code>h</code> to ${headChoices} or change d_model.`);

	if (closeHint) {
		closeHint.hidden = false;
		closeHint.textContent = state.isDe
			? 'Behebe die markierten Werte, um das Fenster zu schließen.'
			: 'Fix the highlighted values to close this window.';
	}
}

function tmRevealArchitectureIssue() {
	const overlay = document.getElementById('transformer-hyper-overlay');
	if (!overlay || overlay.hidden) return;
	const notes = Array.from(overlay.querySelectorAll('.tm-hyper-invalid')).filter(note => !note.hidden);
	const target = notes[0] || overlay.querySelector('.tm-field-invalid');
	if (!target) return;
	const field = target.closest('.transformer-config-field') || target;
	if (typeof field.scrollIntoView === 'function') {
		field.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}
	notes.forEach(note => {
		note.classList.remove('tm-attention');
		void note.offsetWidth;
		note.classList.add('tm-attention');
	});
	const slider = field.querySelector('input[type="range"]');
	if (slider && typeof slider.focus === 'function') slider.focus({ preventScroll: true });
}
window.tmRevealArchitectureIssue = tmRevealArchitectureIssue;

function getValidHeads(d_model) {
	const maxHeads = parseInt(document.getElementById('transformer-heads').max) || 8;
	const valid = [];
	for (let candidate = 1; candidate <= maxHeads; candidate++) {
		if (d_model % candidate === 0) valid.push(candidate);
	}
	return valid;
}

function getValidDimensions(h) {
	const minDim = parseInt(document.getElementById('transformer-dimension-model').min) || 2;
	const maxDim = parseInt(document.getElementById('transformer-dimension-model').max) || 16;
	const valid = [];
	for (let candidate = minDim; candidate <= maxDim; candidate++) {
		if (candidate % h === 0) valid.push(candidate);
	}
	return valid;
}

function setSliderOutline(sliderId, outline) {
	const el = document.getElementById(sliderId);
	if (el) el.style.outline = outline;
}

function debounce(func, wait) {
	let timeout;
	return function(...args) {
		const context = this;
		clearTimeout(timeout);
		timeout = setTimeout(() => func.apply(context, args), wait);
	};
}

// 1. Define the debounced version of your heavy function
// 300ms is usually the "sweet spot" for human typing speed
const debouncedRun = debounce((id) => {
	run_transformer_demo(id);
}, 600);

// ═══════════════════════════════════════════════════════════════
// Vector Math — v9 NUCLEAR REWRITE
//
// Strategy: The input value is stored in a JS variable, NOT
// read from the DOM. The DOM input is just a view. All renders
// read from the JS variable. A MutationObserver + polling loop
// ensures the DOM input always reflects the JS variable.
//
// This makes it IMPOSSIBLE for any external DOM mutation to
// lose the user's input, because the source of truth is a
// plain JS string, not a DOM element.
// ═══════════════════════════════════════════════════════════════

// ── Source of truth: a plain JS string ──
window._vmInputValue = '';
window._vmInputSelStart = 0;
window._vmInputSelEnd = 0;

// ── Guardian: runs every 50ms and restores input if wiped ──
(function _vmStartGuardian() {
    setInterval(() => {
        const el = document.getElementById('transformer-vector-math-input');
        if (!el) return;

        // If the DOM input was cleared but our JS variable has content,
        // restore it immediately
        if (el.value === '' && window._vmInputValue !== '') {
            el.value = window._vmInputValue;
            try {
                if (document.activeElement === el) {
                    el.setSelectionRange(window._vmInputSelStart, window._vmInputSelEnd);
                }
            } catch(e) {}
        }

        // If the DOM input has content that DIFFERS from our variable,
        // and the user is actively editing, trust the DOM
        if (document.activeElement === el && el.value !== '' && el.value !== window._vmInputValue) {
            window._vmInputValue = el.value;
            window._vmInputSelStart = el.selectionStart;
            window._vmInputSelEnd = el.selectionEnd;
        }
    }, 50);
})();

const vectorMathObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        // If ANY observed element is intersecting, consider it in viewport
        if (entry.isIntersecting) {
            vectorMathRenderRegistry.isInViewport = true;
        }

        // Only set to false if the STABLE parent (not just the result div)
        // goes out of viewport
        if (!entry.isIntersecting && entry.target.id !== 'transformer-vector-math-result') {
            vectorMathRenderRegistry.isInViewport = false;
        }
    });

    // If in viewport and pending update, execute it
    if (vectorMathRenderRegistry.isInViewport && vectorMathRenderRegistry.needsUpdate) {
        calculate_vector_math();
        vectorMathRenderRegistry.needsUpdate = false;
    }
}, { threshold: 0 });

setInterval(() => {
	const el = document.getElementById('transformer-vector-math-input');
	if (!el) return;

	// Only restore if the element is NOT focused (don't fight user edits)
	if (el.value === '' && window._vmInputValue !== '' && document.activeElement !== el) {
		el.value = window._vmInputValue;
	}

	if (document.activeElement === el && el.value !== '' && el.value !== window._vmInputValue) {
		window._vmInputValue = el.value;
		window._vmInputSelStart = el.selectionStart;
		window._vmInputSelEnd = el.selectionEnd;
	}
}, 50);

function observer_vector_math() {
	const vmResult = document.getElementById('transformer-vector-math-result');
	const vmInput  = document.getElementById('transformer-vector-math-input');
	if (vmResult) vectorMathObserver.observe(vmResult);
	if (vmInput) {
		const stableParent = vmInput.closest('div[style*="background"]');
		if (stableParent) vectorMathObserver.observe(stableParent);

		// Attach the input tracking events ONCE
		if (!vmInput._vmEventsAttached) {
			vmInput._vmEventsAttached = true;

			vmInput.addEventListener('input', () => {
				window._vmInputValue = vmInput.value;
				window._vmInputSelStart = vmInput.selectionStart;
				window._vmInputSelEnd = vmInput.selectionEnd;
			});

			vmInput.addEventListener('keyup', () => {
				window._vmInputValue = vmInput.value;
				window._vmInputSelStart = vmInput.selectionStart;
				window._vmInputSelEnd = vmInput.selectionEnd;
			});

			// Add to the input element setup in observer_vector_math()
			vmInput.addEventListener('blur', (e) => {
				// Allow blur ONLY for truly intentional actions:
				// 1. User pressed Enter/Tab/Escape (flagged via keydown)
				// 2. User clicked on something OUTSIDE the vector-math area
				//    (relatedTarget exists AND is not inside the VM container)

				if (window._vmIntentionalBlur) {
					window._vmIntentionalBlur = false;
					return; // Let it blur naturally
				}

				// Check if relatedTarget is inside the vector-math container
				// (which means it was a DOM mutation, not a real user click outside)
				const vmContainer = vmInput.closest('div[style*="background"]');
				const targetIsInsideVM = e.relatedTarget && vmContainer && vmContainer.contains(e.relatedTarget);
				const targetIsResultDiv = e.relatedTarget && e.relatedTarget.closest('#transformer-vector-math-result');

				// If relatedTarget is null (DOM mutation stole focus) OR
				// relatedTarget is inside the VM area (Temml reflow artifact),
				// then refocus
				if (!e.relatedTarget || targetIsInsideVM || targetIsResultDiv) {
					requestAnimationFrame(() => {
						const el = document.getElementById('transformer-vector-math-input');
						if (el && document.activeElement !== el) {
							el.focus({ preventScroll: true });
							try {
								el.setSelectionRange(window._vmInputSelStart, window._vmInputSelEnd);
							} catch(e) {}
						}
					});
				}
				// else: relatedTarget is outside the VM area → real click outside → let it blur
			});

			// Mark intentional blurs
			vmInput.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === 'Tab' || e.key === 'Escape') {
					window._vmIntentionalBlur = true;
				}
			});

			// Also track selection changes (click, shift+arrow, etc.)
			vmInput.addEventListener('select', () => {
				window._vmInputSelStart = vmInput.selectionStart;
				window._vmInputSelEnd = vmInput.selectionEnd;
			});
		}
	}
}

// ── Result rendering: completely isolated from input ──
function _vmRenderResult(html) {
    const resDiv = document.getElementById('transformer-vector-math-result');
    if (!resDiv) return;

    // Skip if content hasn't changed
    if (vectorMathRenderRegistry._lastResultHtml === html) return;
    vectorMathRenderRegistry._lastResultHtml = html;

    // Snapshot the input BEFORE touching the DOM
    const inputEl = document.getElementById('transformer-vector-math-input');
    const preValue = inputEl ? inputEl.value : '';
    const preFocused = inputEl && (document.activeElement === inputEl);
    const preSelStart = inputEl ? inputEl.selectionStart : 0;
    const preSelEnd = inputEl ? inputEl.selectionEnd : 0;

    // Update result div
    resDiv.innerHTML = html;

    // Scoped math rendering — NEVER global render_temml()
    try {
        if (window.temml && typeof window.temml.renderMathInElement === 'function') {
            window.temml.renderMathInElement(resDiv, {
                delimiters: [
                    {left: '$$', right: '$$', display: true},
                    {left: '$', right: '$', display: false}
                ],
                throwOnError: false,
                annotate: true
            });
        }
    } catch(e) {}

    if (typeof ensureDisplayMathScrollable === 'function') {
        ensureDisplayMathScrollable(resDiv);
    }

    // IMMEDIATELY restore input if it was disturbed
    if (inputEl) {
        if (inputEl.value !== window._vmInputValue && window._vmInputValue !== '') {
            inputEl.value = window._vmInputValue;
        } else if (inputEl.value !== preValue && preValue !== '') {
            inputEl.value = preValue;
        }

        if (preFocused) {
            inputEl.focus({ preventScroll: true });
            try {
                inputEl.setSelectionRange(preSelStart, preSelEnd);
            } catch(e) {}
        }
    }

    // Re-observe (innerHTML kills observation)
    vectorMathObserver.observe(resDiv);
}

// ── Core math: reads from _vmInputValue, NEVER from DOM ──
function _vmDoMath(updatePlot) {
    const resDiv = document.getElementById('transformer-vector-math-result');
    if (!resDiv) return;

    // READ FROM JS VARIABLE, NOT FROM DOM
    const inputVal = window._vmInputValue;
    const space = window.persistentEmbeddingSpace;

    if (!hasValidEmbeddingSpace(space)) {
        _vmRenderResult("<em style='color: #94a3b8;'>Enter an equation...</em>");
        return;
    }

    const vocabKeys = Object.keys(space);
    if (vocabKeys.length === 0) {
        _vmRenderResult("<em style='color: #94a3b8;'>No vocabulary loaded yet.</em>");
        return;
    }

    const d_model = space[vocabKeys[0]].length;
    const tokens = tokenizeVectorMathInput(inputVal);

    if (!tokens || tokens.length === 0) {
        _vmRenderResult("<em style='color: #94a3b8;'>Enter an equation...</em>");
        if (updatePlot) {
            _execute_embedding_render(d_model, null, []);
        }
        return;
    }

    try {
        const { result, steps } = evaluateVectorExpression(
            tokens, space, vocabKeys, d_model);
        const nearest = findNearestEmbedding(result.val, space, vocabKeys);
        const html = buildVectorMathResultHtml(result, nearest, d_model);

        _vmRenderResult(html);

        if (updatePlot) {
            _execute_embedding_render(d_model, result.val, steps);
        }
    } catch (e) {
        _vmRenderResult("<span style='color: #ef4444;'>Syntax Error.</span>");
    }
}

// ── Public API ──
window.calculate_vector_math = function() {
    if (!vectorMathRenderRegistry.isInViewport) {
        vectorMathRenderRegistry.needsUpdate = true;
        return;
    }
    _vmDoMath(false);
    vectorMathRenderRegistry.needsUpdate = false;
};

window.debounced_vector_math = debounce(function() {
    if (!vectorMathRenderRegistry.isInViewport) {
        vectorMathRenderRegistry.needsUpdate = true;
        return;
    }
    _vmDoMath(false);
    vectorMathRenderRegistry.needsUpdate = false;
}, 400);

window.immediate_vector_math = function() {
    if (!vectorMathRenderRegistry.isInViewport) {
        vectorMathRenderRegistry.needsUpdate = true;
        return;
    }
    _vmDoMath(true);
    vectorMathRenderRegistry.needsUpdate = false;
};

function hasValidEmbeddingSpace(space) {
	return space && Object.keys(space).length > 0;
}

function tokenizeVectorMathInput(inputVal) {
	return inputVal.match(/[a-zA-ZäöüÄÖÜ0-9_#]+|\d*\.\d+|\d+|[\+\-\*\/\(\)]/g);
}

function evaluateVectorExpression(tokens, space, vocabKeys, d_model) {
	const lowerVocab = buildLowerCaseVocabMap(space, vocabKeys);
	let pos = 0;
	let steps = [];

	const toVecTex = (arr) => `\\begin{pmatrix} ${arr.map(v => v.toFixed(nr_fixed)).join(' \\\\ ')} \\end{pmatrix}`;

	function peek()    { return tokens[pos]; }
	function consume() { return tokens[pos++]; }

	function parseFactor() {
		let token = consume();
		if (!token) throw new Error("Unexpected end of input");

		if (token === '(') return parseParenthesized();
		if (token === '-') return parseNegation();
		if (isNumericLiteral(token, lowerVocab)) return parseScalar(token, d_model);
		return parseWordVector(token, lowerVocab, d_model, toVecTex);
	}

	function parseParenthesized() {
		let res = parseExpression();
		if (peek() === ')') consume();
		return { val: res.val, tex: `\\left( ${res.tex} \\right)`, isScalar: res.isScalar, label: res.label };
	}

	function parseNegation() {
		let res = parseFactor();
		return { val: res.val.map(v => -v), tex: `-${res.tex}`, isScalar: res.isScalar, label: `-${res.label}` };
	}

	function parseTerm() {
		let left = parseFactor();
		while (peek() === '*' || peek() === '/') {
			let op = consume();
			let right = parseFactor();
			left = applyMultiplicativeOp(left, right, op);
		}
		return left;
	}

	function parseExpression() {
		let left = parseTerm();
		while (peek() === '+' || peek() === '-') {
			let op = consume();
			let right = parseTerm();
			let prev = [...left.val];

			left.val = (op === '+')
				? left.val.map((v, i) => v + right.val[i])
				: left.val.map((v, i) => v - right.val[i]);

			steps.push({ from: prev, to: [...left.val], label: `${op} ${right.label}` });
			left.tex   = `${left.tex} ${op} ${right.tex}`;
			left.label = `${left.label}${op}${right.label}`;
		}
		return left;
	}

	const result = parseExpression();
	return { result, steps };
}

function buildLowerCaseVocabMap(space, vocabKeys) {
	return vocabKeys.reduce((acc, word) => {
		acc[word.toLowerCase()] = { vec: space[word], original: word };
		return acc;
	}, {});
}

function isNumericLiteral(token, lowerVocab) {
    return !isNaN(token) && !lowerVocab[token.toLowerCase()];
}

function parseScalar(token, d_model) {
    const s = parseFloat(token);
    return { val: Array(d_model).fill(s), tex: `${s}`, isScalar: true, label: `${s}` };
}

function parseWordVector(token, lowerVocab, d_model, toVecTex) {
	const entry = lowerVocab[token.toLowerCase()];
	const vec = entry ? [...entry.vec] : Array(d_model).fill(0);
	const displayName = entry ? entry.original : token;
	const safeName = displayName.replace(/#/g, '\\#').replace(/_/g, '\\_');

	return {
		val: vec,
		tex: `\\underbrace{${toVecTex(vec)}}_{\\text{${safeName}}}`,
		isScalar: false,
		label: safeName
	};
}

function applyMultiplicativeOp(left, right, op) {
	const opTex = op === '*' ? '\\cdot' : '\\div';

	if (op === '*') {
		if (left.isScalar) {
			left.val = right.val.map(v => left.val[0] * v);
			left.isScalar = right.isScalar;
		} else {
			left.val = left.val.map((v, i) => v * (right.isScalar ? right.val[0] : right.val[i]));
		}
	} else {
		left.val = left.val.map((v, i) => v / (right.isScalar ? right.val[0] : (right.val[i] || 1)));
	}

	left.tex   = `${left.tex} ${opTex} ${right.tex}`;
	left.label = `${left.label}${op}${right.label}`;
	return left;
}

function findNearestEmbedding(resultVec, space, vocabKeys) {
	let nearest = "None";
	let nearestVec = Array(resultVec.length).fill(0);
	let minDist = Infinity;

	vocabKeys.forEach(w => {
		const v = space[w];
		const d = Math.sqrt(v.reduce((s, val, i) => s + Math.pow(val - resultVec[i], 2), 0));
		if (d < minDist) {
			minDist = d;
			nearest = w;
			nearestVec = v;
		}
	});

	return { word: nearest, vec: nearestVec, distance: minDist };
}

function buildVectorMathResultHtml(result, nearest, d_model) {
    const toVecTex = (arr) => `\\begin{pmatrix} ${arr.map(v => v.toFixed(nr_fixed)).join(' \\\\ ')} \\end{pmatrix}`;

    const isExact = nearest.distance < 0.001;
    const symbol = isExact ? "=" : "\\approx";
    const safeNearest = nearest.word.replace(/#/g, '\\#').replace(/_/g, '\\_');

    const resultTex = `\\underbrace{${toVecTex(result.val)}}_{\\substack{ ${symbol} \\text{ ${safeNearest}} \\\\ ${toVecTex(nearest.vec)} }}`;

    return `
        <div style="overflow-x: auto; padding: 10px 0; font-size: 1.1em;">
            $$ ${result.tex} = ${resultTex} $$
        </div>
    `;
}

function debounced_run_transformer_demo(activeId) {
	updateTrainButtonState();
	clearTimeout(trainingDebounceTimer);
	trainingDebounceTimer = setTimeout(() => {
		run_transformer_demo(activeId);
	}, 600);
}

function updateTrainButtonState() {
	const btn = document.querySelector('.train-btn');
	if (!btn) return;

	const trainingData = document.getElementById('transformer-training-data').value;
	const tokens = transformer_tokenize_render(trainingData, null);

	const d_model = parseInt(document.getElementById('transformer-dimension-model').value) || 3;
	const h       = parseInt(document.getElementById('transformer-heads').value) || 1;
	const isDe    = !!(window.TM && TM.lang && TM.lang() === 'de');

	if (d_model % h !== 0) {
		btn.disabled = true;
		btn.title = isDe
			? `d_model (${d_model}) muss durch die Anzahl der Heads (${h}) teilbar sein`
			: `d_model (${d_model}) must be divisible by heads (${h})`;
		btn.style.opacity = '0.45';
		btn.style.cursor = 'not-allowed';
	} else if (tokens.length < 2) {
		btn.disabled = true;
		btn.title = isDe ? 'Mindestens 2 Tokens in den Trainingsdaten nötig' : 'Need at least 2 tokens in training data';
		btn.style.opacity = '0.5';
		btn.style.cursor = 'not-allowed';
	} else {
		btn.disabled = false;
		btn.title = '';
		btn.style.opacity = '1';
		btn.style.cursor = 'pointer';
	}
}

function buildTokenChipStrip(strip, tokens) {
	const existingChips = strip.querySelectorAll('.sa-token-block');

	if (existingChips.length === tokens.length) {
		existingChips.forEach((chip, i) => {
			const displayWord = displayToken(
				(typeof tokens[i] === 'string') ? tokens[i] : tlab_get_top_word_only(tokens[i])
			);
			if (chip.textContent.trim() !== displayWord) {
				chip.textContent = displayWord;
			}
		});
		return existingChips;
	}

	strip.innerHTML = tokens.map((word, i) => {
		const displayWord = displayToken(
			(typeof word === 'string') ? word : tlab_get_top_word_only(word)
		);
		return `<div class="sa-token-block" style="
	    display:inline-block; padding:8px 14px; margin:0 6px;
	    background:#e0e7ff; border-radius:8px; cursor:pointer;
	    font-weight:600; font-size:0.95rem; user-select:none;
	    white-space:nowrap; flex-shrink:0; min-width:60px;
	    text-align:center;
	    border:2px solid transparent; transition: border-color 0.15s;"
	    data-token-idx="${i}">
	    ${displayWord}
	</div>`;
	}).join('');

	return strip.querySelectorAll('.sa-token-block');
}

function renderDynamicAttentionWeb(containerId, canvasId, stripId, tokens, weights) {
	const container = document.getElementById(containerId);
	const canvas    = document.getElementById(canvasId);
	const strip     = document.getElementById(stripId);
	if (!container || !canvas || !strip) return;

	const prevChipCount = strip.querySelectorAll('.sa-token-block').length;
	const chips = buildTokenChipStrip(strip, tokens);
	const chipsRebuilt = (prevChipCount !== tokens.length);

	// Store latest weights on the container so drawArcs always reads fresh data
	container._attnWebWeights = weights;
	container._attnWebTokens = tokens;

	let hoverIndex = container._attnWebHoverIndex ?? null;

	const drawArcs = () => drawAttentionArcs(
		container, canvas, chips,
		container._attnWebTokens,
		container._attnWebWeights,
		container._attnWebHoverIndex ?? null
	);

	// Always redraw through the current closure; the scroll listener and
	// the ResizeObserver only attach once, but the chips are rebuilt on
	// every token change.
	container._attnWebDraw = drawArcs;

	// Only re-attach events if chips were rebuilt or first time
	if (chipsRebuilt || !container._attnWebInitialized) {
		container._attnWebHoverIndex = null;

		attachChipHoverEvents(chips, (idx) => {
			container._attnWebHoverIndex = idx;
			drawArcs();
		}, () => {
			container._attnWebHoverIndex = null;
			drawArcs();
		});

		// Only attach scroll listener once
		if (!container._attnWebInitialized) {
			container.addEventListener('scroll', () => {
				if (container._attnWebDraw) container._attnWebDraw();
			});
			attachResizeHandler(containerId, () => {
				if (container._attnWebDraw) container._attnWebDraw();
			});
			// The web is often first rendered while its tab is hidden
			// (clientWidth 0); redraw the moment it gets a real size and
			// whenever the token strip grows or shrinks.
			if (typeof ResizeObserver !== 'undefined') {
				container._attnWebResizeObserver = new ResizeObserver(() => {
					if (container._attnWebDraw) container._attnWebDraw();
				});
				container._attnWebResizeObserver.observe(container);
				container._attnWebResizeObserver.observe(strip);
			}
		}
		container._attnWebInitialized = true;
	}

	drawArcs();
}

function attachChipHoverEvents(chips, onHover, onLeave) {
	chips.forEach((chip, idx) => {
		chip.addEventListener('mouseover', () => onHover(idx));
		chip.addEventListener('mouseout', onLeave);
	});
}

function drawAttentionArcs(container, canvas, chips, tokens, weights, hoverIndex) {
	// A hidden tab reports zero size; keep the previous canvas and wait
	// for the ResizeObserver to fire once the tab becomes visible.
	if (!container.clientWidth) return;

	const scrollW = container.scrollWidth;
	const scrollH = container.scrollHeight;
	canvas.width  = scrollW;
	canvas.height = scrollH;
	canvas.style.width  = scrollW + 'px';
	canvas.style.height = scrollH + 'px';

	const ctx = canvas.getContext('2d');
	ctx.clearRect(0, 0, canvas.width, canvas.height);

	const containerRect = container.getBoundingClientRect();

	// Cache chip rects ONCE per draw — they don't change inside a single
	// drawArcs call, so calling getBoundingClientRect 2× per arc pair
	// (N² pairs) was the dominant cost: N read-pairs per draw instead of 2·N².
	const chipRects = new Array(chips.length);
	for (let k = 0; k < chips.length; k++) {
		chipRects[k] = chips[k].getBoundingClientRect();
	}

	const n = Math.min(tokens.length, chips.length, weights.length);  // ← ADD THIS

	for (let i = 0; i < n; i++) {                                     // ← USE n
		for (let j = 0; j < n; j++) {                                 // ← USE n
			if (i === j) continue;
			if (!weights[i] || weights[i].length <= j) continue;      // ← SAFETY CHECK
			const strength = weights[i][j];
			if (strength < 0.01) continue;

			drawSingleArc(ctx, container, containerRect, chipRects[i], chipRects[j], strength, hoverIndex === i);
		}
	}

	highlightHoveredChip(chips, hoverIndex);
}

function drawSingleArc(ctx, container, containerRect, chip1, chip2, strength, isSource) {
	const scrollLeft = container.scrollLeft;
	const scrollTop  = container.scrollTop;

	const x1 = (chip1.left + chip1.width / 2) - containerRect.left + scrollLeft;
	const x2 = (chip2.left + chip2.width / 2) - containerRect.left + scrollLeft;
	const baseY = (chip1.top - containerRect.top) + scrollTop;

	// Non-source base colour: #cbd5e1 → #64748b in dark mode (see __MN_DARK.pairs).
	// Parse the swapped hex into rgb so we can layer alpha 0.2 on top.
	const dimHex = themeColor('#cbd5e1');
	const dimR = parseInt(dimHex.slice(1, 3), 16);
	const dimG = parseInt(dimHex.slice(3, 5), 16);
	const dimB = parseInt(dimHex.slice(5, 7), 16);

	ctx.beginPath();
	if (isSource) {
		ctx.lineWidth   = 2 + strength * 20;
		ctx.strokeStyle = `rgba(37, 99, 235, ${0.3 + strength * 0.7})`;
	} else {
		ctx.lineWidth   = 1;
		ctx.strokeStyle = `rgba(${dimR}, ${dimG}, ${dimB}, 0.2)`;
	}

	const dist = Math.abs(x2 - x1);
	const h    = Math.min(dist * 0.5, 150);

	ctx.moveTo(x1, baseY);
	ctx.bezierCurveTo(x1, baseY - h, x2, baseY - h, x2, baseY);
	ctx.stroke();

	if (isSource && strength > 0.05) {
		// #1e40af → #bfdbfe in dark mode so the percentage label stays readable.
		ctx.fillStyle = themeColor('#1e40af');
		ctx.font = "bold 14px Inter, sans-serif";
		ctx.fillText(Math.round(strength * 100) + "%", (x1 + x2) / 2 - 10, baseY - h / 1.5);
	}
}

function highlightHoveredChip(chips, hoverIndex) {
	chips.forEach((chip, idx) => {
		chip.style.borderColor = (idx === hoverIndex) ? '#2563eb' : 'transparent';
	});
}

function attachResizeHandler(containerId, drawFn) {
	const resizeKey = `_resizeHandler_${containerId}`;
	if (window[resizeKey]) window.removeEventListener('resize', window[resizeKey]);
	window[resizeKey] = drawFn;
	window.addEventListener('resize', drawFn);
}

function tled_updateVectorPlaceholder(space) {
	const input = document.getElementById('transformer-vector-math-input');
	if (!input) return;

	const tokens = Object.keys(space || {})
		.filter(token => /^[a-zA-ZäöüÄÖÜ0-9_#]+$/.test(token))
		.slice(0, 3);
	if (tokens.length < 2) {
		input.placeholder = 'e.g., king - man + woman';
		return;
	}
	input.placeholder = 'e.g., ' + tokens[0] + ' - ' + tokens[1] +
		(tokens.length > 2 ? ' + ' + tokens[2] : '');
}

function tled_initEditor() {
	const container = document.getElementById('tled-editor-container');
	if (!container) return;

	const space = window.persistentEmbeddingSpace;
	tled_updateVectorPlaceholder(space);
	if (!space || Object.keys(space).length === 0) {
		container.innerHTML = `<p style="color:#94a3b8; padding:10px;">No embeddings yet. Enter training data and run the model.</p>`;
		return;
	}

	const words = Object.keys(space);
	const d_model = space[words[0]].length;

	// Build dimension header labels
	let dimHeaders = '';
	for (let d = 0; d < d_model; d++) {
		dimHeaders += `<th style="padding: 10px; text-align: center; white-space: nowrap;">D${d}</th>`;
	}

	let html = `
    <div style="overflow-x: auto; margin-top: 20px;">
	<table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13px;" id="tled-table">
	    <thead style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
		<tr>
		    <th style="padding: 10px; text-align: left;">Token</th>
		    ${dimHeaders}
		</tr>
	    </thead>
	    <tbody>`;

	words.forEach(word => {
		html += tled_generateRowHtml(word, space[word], d_model);
	});

	html += `
	    </tbody>
	</table>
	<!--
	<div style="padding: 10px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; gap: 10px;">
	    <input type="text" id="tled-new-token-input" placeholder="New token name..."
		style="flex-grow: 1; padding: 6px; border: 1px solid #cbd5e1; border-radius: 4px;"
		onkeyup="if(event.key==='Enter') tled_addToken()">
	    <button onclick="tled_addToken()"
		style="background: #3b82f6; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;">
		+ Add Token
	    </button>
	</div>
	-->
    </div>`;

	container.innerHTML = html;
}

function tled_generateRowHtml(word, vec, d_model) {
	const safeWord = word.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
		const safeWordAttr = word.replace(/"/g, '&quot;');
			const dispWord = displayToken(word);

			let dimCells = '';
			for (let d = 0; d < d_model; d++) {
				dimCells += `
    <td style="padding: 5px; text-align: center;">
	<input
	type="number"
	value="${vec[d].toFixed(4)}"
	step="0.1"
	data-tled-word="${safeWordAttr}"
	data-tled-dim="${d}"
				style="width: 70px; padding: 4px; border: 1px solid var(--mn-border, #cbd5e1); border-radius: 4px; text-align: center; font-size: 12px; background: var(--mn-surface, white); color: var(--mn-text, #1e293b);"
				oninput="tled_updateEmbedding(this)"
	>
    </td>`;
			}

			return `
    <tr style="border-bottom: 1px solid #f1f5f9;" id="tled-row-${safeWordAttr}">
    <td style="padding: 8px 10px; font-weight: 500;">${escapeHtml(dispWord)}</td>
    ${dimCells}
    </tr>`;
		}

function tled_updateEmbedding(inputEl) {
	const word = inputEl.getAttribute('data-tled-word');
	const dim = parseInt(inputEl.getAttribute('data-tled-dim'));
	const val = parseFloat(inputEl.value) || 0;

	const space = window.persistentEmbeddingSpace;
	if (!space || !space[word]) return;

	// Update the value in the global embedding space
	space[word][dim] = val;

	// Re-render the embedding plot and vector math (lightweight refresh)
	const d_model = space[word].length;
	render_embedding_plot(d_model);

	// Recalculate vector math if there's an active equation
	calculate_vector_math();
}

const gaussianRandom = (min, max) => {
	let u = 0, v = 0;
	while (u === 0) u = Math.random();
	while (v === 0) v = Math.random();

	// Standard Normal Distribution (mean = 0, std = 1)
	let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);

	// If no range is provided, return standard distribution
	if (min === undefined || max === undefined) return num;

	num = num / 10.0 + 0.5; // Translate to 0 -> 1

	// Clamp to [0, 1] if the value falls in the far tails
	if (num > 1 || num < 0) {
		return gaussianRandom(min, max); // Resample if out of bounds
	}

	return num * (max - min) + min;
};

function tled_addToken() {
	const nameInput = document.getElementById('tled-new-token-input');
	if (!nameInput) return;

	const tokenName = nameInput.value.trim();
	if (!tokenName) {
		console.warn("Please enter a token name.");
		return;
	}

	const space = window.persistentEmbeddingSpace;
	if (!space) {
		console.warn("No embedding space initialized. Please enter training data first.");
		return;
	}

	if (space[tokenName]) {
		console.warn(`Token "${tokenName}" already exists in the vocabulary.`);
		return;
	}

	const existingWords = Object.keys(space);
	if (existingWords.length === 0) return;

	const d_model = space[existingWords[0]].length;

	space[tokenName] = Array.from({ length: d_model }, () =>
		parseFloat(gaussianRandom(-widthEmbeddingInit, widthEmbeddingInit).toFixed(4))
	);

	// Update the table by appending a new row
	const tbody = document.querySelector('#tled-table tbody');
	if (tbody) {
		tbody.insertAdjacentHTML('beforeend',
			tled_generateRowHtml(tokenName, space[tokenName], d_model)
		);
	}

	// Clear input
	nameInput.value = '';

	// Refresh the embedding plot
	render_embedding_plot(d_model);

	calculate_vector_math();
}

function tled_syncTableFromSpace() {
	const container = document.getElementById('tled-editor-container');
	if (!container) return;

	const space = window.persistentEmbeddingSpace;
	if (!space || Object.keys(space).length === 0) return;

	const table = document.getElementById('tled-table');

	// If the table doesn't exist yet (first run), do a full init
	if (!table) {
		tled_initEditor();
		return;
	}

	const words = Object.keys(space);
	const d_model = space[words[0]].length;

	// Check if d_model changed (dimension slider moved) — full rebuild needed
	const firstInput = table.querySelector('input[data-tled-dim]');
	if (firstInput) {
		const firstWord = firstInput.getAttribute('data-tled-word');
		const existingDims = table.querySelectorAll(`input[data-tled-word="${firstWord}"]`).length;
		if (existingDims !== d_model) {
			tled_initEditor();
			return;
		}
	}

	// Update existing rows in-place
	const existingRows = new Set();
	table.querySelectorAll('tbody tr').forEach(row => {
		const wordCell = row.querySelector('td');
		if (wordCell) existingRows.add(wordCell.textContent.trim());
	});

	// Add new tokens that appeared (e.g., from training data change)
	words.forEach(word => {
		if (!existingRows.has(word)) {
			const tbody = table.querySelector('tbody');
			if (tbody) {
				tbody.insertAdjacentHTML('beforeend',
					tled_generateRowHtml(word, space[word], d_model)
				);
			}
		}
	});

	// Remove tokens that no longer exist
	existingRows.forEach(word => {
		if (!space[word]) {
			const row = document.getElementById(`tled-row-${word}`);
			if (row) row.remove();
		}
	});

	// Update all input values to match current embeddings
	words.forEach(word => {
		const vec = space[word];
		for (let d = 0; d < d_model; d++) {
			const input = table.querySelector(
`input[data-tled-word="${word}"][data-tled-dim="${d}"]`
			);
			if (input && document.activeElement !== input) {
				// Only update if the user isn't currently editing this cell
				input.value = vec[d].toFixed(4);
			}
		}
	});
}

function setVisualizationMode(mode) {
	window.tlabVisualizationMode = mode;

	const trainBtn = document.getElementById('view-toggle-train');
	const inferBtn = document.getElementById('view-toggle-inference');

	if (trainBtn && inferBtn) {
		const t = mode === 'train';
		trainBtn.style.background = t ? '#3b82f6' : '#1f2937';
		trainBtn.style.color      = t ? '#ffffff' : '#9ca3af';
		inferBtn.style.background = t ? '#1f2937' : '#3b82f6';
		inferBtn.style.color      = t ? '#9ca3af' : '#ffffff';
		trainBtn.style.border     = t ? '1px solid #3b82f6' : '1px solid #374151';
		inferBtn.style.border     = t ? '1px solid #374151' : '1px solid #3b82f6';
	}

	_gracefulModeTransition(
		() => {
			run_transformer_demo();
		},
		() => {}
	);
}

function _gracefulModeTransition(heavyWork, afterSettle) {
	let executed = false;

	// Kill stale overlay from rapid clicks
	const stale = document.getElementById('tlab-mode-overlay');
	if (stale) stale.remove();

	// ── Build overlay ────────────────────────────────────────────
	const ov = document.createElement('div');
	ov.id = 'tlab-mode-overlay';
	ov.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9999;
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    will-change: opacity;
  `;

	ov.innerHTML = `
    <div class="tlab-ob" style="
      position: absolute;
      inset: 0;
      background:
	radial-gradient(ellipse 80% 60% at 50% 40%,
	  rgba(30, 58, 138, 0.25) 0%, transparent 70%),
	radial-gradient(ellipse 60% 80% at 70% 60%,
	  rgba(99, 102, 241, 0.12) 0%, transparent 60%),
	linear-gradient(160deg,
	  rgba(15, 23, 42, 0.92) 0%,
	  rgba(15, 23, 42, 0.97) 100%);
      backdrop-filter: blur(16px) saturate(1.5);
      -webkit-backdrop-filter: blur(16px) saturate(1.5);
    "></div>
    <div class="tlab-oc" style="
      position: relative;
      z-index: 1;
      text-align: center;
      transform: translateY(8px) scale(0.96);
      opacity: 0;
      transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s,
		  opacity  0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s;
    ">
      <div class="tlab-orb-wrap" style="
	position: relative; width: 56px; height: 56px; margin: 0 auto 20px;
      ">
	<div class="tlab-orb-ring" style="
	  position: absolute; inset: 0; border-radius: 50%;
	  border: 1.5px solid rgba(96, 165, 250, 0.25);
	  animation: tlab-ripple 2.8s ease-out infinite;
	"></div>
	<div class="tlab-orb-ring" style="
	  position: absolute; inset: 0; border-radius: 50%;
	  border: 1.5px solid rgba(96, 165, 250, 0.25);
	  animation: tlab-ripple 2.8s ease-out infinite 0.7s;
	"></div>
	<div class="tlab-orb-ring" style="
	  position: absolute; inset: 0; border-radius: 50%;
	  border: 1.5px solid rgba(96, 165, 250, 0.25);
	  animation: tlab-ripple 2.8s ease-out infinite 1.4s;
	"></div>
	<div class="tlab-orb-core" style="
	  position: absolute; inset: 12px; border-radius: 50%;
	  background: radial-gradient(circle at 38% 32%,
	    rgba(147, 197, 253, 0.95),
	    rgba(59, 130, 246, 0.7) 55%,
	    rgba(37, 99, 235, 0.35) 100%);
	  box-shadow:
	    0 0 24px 4px rgba(59, 130, 246, 0.35),
	    0 0 80px 8px rgba(59, 130, 246, 0.10),
	    inset 0 -3px 6px rgba(30, 64, 175, 0.3);
	  animation: tlab-breathe 2.4s ease-in-out infinite;
	"></div>
      </div>
      <div class="tlab-ol" style="
	font-family: 'Inter', system-ui, -apple-system, sans-serif;
	font-size: 0.68rem;
	font-weight: 600;
	letter-spacing: 0.14em;
	text-transform: uppercase;
	color: rgba(148, 163, 184, 0.9);
      ">Updating view</div>
    </div>`;

	document.body.appendChild(ov);

	// ── Inject keyframes if missing ──────────────────────────────
	if (!document.getElementById('tlab-kf')) {
		const kf = document.createElement('style');
		kf.id = 'tlab-kf';
		kf.textContent = `
      @keyframes tlab-ripple {
	0%   { transform: scale(0.5); opacity: 0.9; }
	100% { transform: scale(2.6); opacity: 0;   }
      }
      @keyframes tlab-breathe {
	0%, 100% { transform: scale(1);    opacity: 0.85; }
	50%      { transform: scale(1.12); opacity: 1;    }
      }
      @keyframes tlab-shimmer {
	0%   { background-position: 200% 0; }
	100% { background-position: -200% 0; }
      }
    `;
		document.head.appendChild(kf);
	}

	// ── Phase 1 — Fade IN ────────────────────────────────────────
	// Force reflow so browser registers opacity:0 BEFORE we set 1
	void ov.offsetHeight;

	ov.style.opacity = '1';

	// Animate inner card up
	const card = ov.querySelector('.tlab-oc');
	if (card) {
		card.style.transform = 'translateY(0) scale(1)';
		card.style.opacity = '1';
	}

	// ── Phase 2 — Execute work when fully opaque ─────────────────
	const run = () => {
		if (executed) return;
		executed = true;

		// Do the heavy DOM work — user can't see it behind the overlay
		heavyWork();

		// Tag content sections for stagger reveal
		const sections = _getRevealTargets();
		sections.forEach(el => {
			el.style.opacity = '0';
			el.style.transform = 'translateY(16px)';
			el.style.transition = 'none';
		});

		// ── Phase 3 — Fade OUT + stagger reveal ──────────────────
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				if (afterSettle) afterSettle();

				// Fade out overlay
				ov.style.opacity = '0';
				if (card) {
					card.style.transform = 'translateY(-8px) scale(0.98)';
					card.style.opacity = '0';
				}

				// Stagger reveal each section
				sections.forEach((el, i) => {
					setTimeout(() => {
						el.style.transition =
							'opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), ' +
							'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)';
						el.style.opacity = '1';
						el.style.transform = 'translateY(0)';

						// Clean up inline styles after animation
						const cleanup = () => {
							el.style.removeProperty('opacity');
							el.style.removeProperty('transform');
							el.style.removeProperty('transition');
						};
						el.addEventListener('transitionend', cleanup, { once: true });
						setTimeout(cleanup, 600);
					}, i * 60);
				});

				// Remove overlay after fade
				const removeOverlay = () => { if (ov.parentNode) ov.remove(); };
				ov.addEventListener('transitionend', (e) => {
					if (e.target === ov) removeOverlay();
				}, { once: true });
				setTimeout(removeOverlay, 1000);
			});
		});
	};

	// Fire when fade-in transition ends
	ov.addEventListener('transitionend', (e) => {
		if (e.target === ov && e.propertyName === 'opacity') run();
	}, { once: true });

	// Safety net
	setTimeout(run, 500);
}

/* ═══════════════════════════════════════════════════════════════════════
   Gather content sections to stagger-reveal
   — Adjust selectors to match your layout
   ═══════════════════════════════════════════════════════════════════════ */
function _getRevealTargets() {
	const candidates = document.querySelectorAll([
		'.transformer-container > *',
		'.transformer-section',
		'.plot-container',
		'.equation-block',
		'.equation-container',
		'[id$="-plot"]',
		'[id$="-equations"]'
	].join(','));

	return Array.from(candidates).slice(0, 20);
}

function _render_h1_logic_core(containerIds, h0, normH0, multiHeadOutput, gamma, beta, WO, tokenStrings, naming) {
	const normContainer = document.getElementById(containerIds.norm);
	const finalContainer = document.getElementById(containerIds.final);
	if (!normContainer || !finalContainer || !gamma || !beta || !WO) return;

	const projectedMHA = matMul(multiHeadOutput, WO);
	const h1 = matAdd(h0, projectedMHA);

	const hash = computeH1Hash(h0, normH0, multiHeadOutput, projectedMHA, h1, gamma, beta);
	if (normContainer._lastHash === hash && finalContainer._lastHash === hash) return h1;
	normContainer._lastHash = hash;
	finalContainer._lastHash = hash;

	const ts = tokenStrings || null;
	// Use the *ForLayer builders — they already accept a naming object
	const normHtml = buildH1NormHtmlForLayer(h0, normH0, gamma, beta, ts, naming);
	const finalHtml = buildH1FinalHtmlForLayer(h0, projectedMHA, multiHeadOutput, h1, WO, ts, naming);

	heightLockedMathUpdate(
		[normContainer, finalContainer],
		[normHtml, finalHtml]
	);

	// Provenance: annotate the rendered h1/LayerNorm equations
	if (window.Prov) {
		const P = 'L:' + naming.L;
		window.Prov.apply(normContainer, [
			{ grid: P + ':norm' },
			{ grid: P + ':hin' },
			{ vec: P + ':gamma' },
			{ vec: P + ':beta' }
		]);
		window.Prov.apply(finalContainer, [
			{ grid: P + ':proj' },
			{ grid: P + ':concat' },
			{ grid: P + ':Wo' },
			{ grid: P + ':h1' },
			{ grid: P + ':hin' },
			{ grid: P + ':proj' }
		]);
	}

	return h1;
}

function render_h1_logic(h0, normH0, multiHeadOutput, gamma, beta, WO, tokenStrings) {
	const naming = { L: 1, sup: '', hInName: 'h_0', hOutName: 'h_1', hInStage: 'embedding + PE' };
	return _render_h1_logic_core(
		{ norm: 'transformer-h1-layernorm-viz', final: 'transformer-h1-final-viz' },
		h0, normH0, multiHeadOutput, gamma, beta, WO, tokenStrings, naming
	);
}

function render_h1_logic_for_layer(h0, normH0, multiHeadOutput, gamma, beta, WO, layerIndex, tokenStrings) {
	const naming = _h1NamingForLayer(layerIndex);
	const prefix = `unified-layer-${layerIndex}`;
	return _render_h1_logic_core(
		{ norm: `${prefix}-layernorm-viz`, final: `${prefix}-h1-final-viz` },
		h0, normH0, multiHeadOutput, gamma, beta, WO, tokenStrings, naming
	);
}

function computeH1Hash(h0, normH0, multiHeadOutput, projectedMHA, h1, gamma, beta) {
	return [
		flattenDisplay(h0),
		flattenDisplay(normH0),
		flattenDisplay(multiHeadOutput),
		flattenDisplay(projectedMHA),
		flattenDisplay(h1),
		flattenDisplay(gamma),
		flattenDisplay(beta)
	].join('|');
}

function matrixToPmatrixLabeled(matrix, tokenStrings, stageLabel) {
	if (!tokenStrings || tokenStrings.length !== matrix.length) {
		return matrixToPmatrix(matrix);
	}

	const total = matrix.length;
	const numCols = matrix[0].length;
	const colSpec = 'r|' + 'r'.repeat(numCols);
	const escapeLabel = (value) => String(value)
		.replace(/#/g, '\\#')
		.replace(/_/g, '\\_')
		.replace(/&/g, '\\&');

	const rows = matrix.map((row, tIdx) => {
		const colorCmd = getPositionColor(tIdx, total, 'temml');
		const safeLabel = escapeLabel(displayToken(tokenStrings[tIdx]));
		const label = `${colorCmd} \\text{${safeLabel}}_{${tIdx}}`;
		const vals = row.map(v => `${colorCmd} ${v.toFixed(nr_fixed)}`).join(' & ');
		return `${label} & ${vals}`;
	}).join(' \\\\ ');

	let footer = '';
	if (stageLabel) {
		const safeStage = escapeLabel(stageLabel);
		const firstLabel = escapeLabel(displayToken(tokenStrings[0]));
		const blanks = Array(numCols).fill('').join(' & ');
		footer = ` \\\\ \\underbrace{\\phantom{\\text{${firstLabel}}}}_{\\text{${safeStage}}} & ${blanks}`;
	}

	return `\\left(\\begin{array}{${colSpec}} ${rows}${footer} \\end{array}\\right)`;
}

function _tmLayerCard(layerIdx) {
	return document.getElementById(`unified-layer-${layerIdx}-card`);
}

function _layerCards(container) {
	return container ? Array.from(container.querySelectorAll('.tm-layer-card')) : [];
}

function _layerCardIsOpen(card) {
	const body = card.querySelector('.tm-layer-body');
	return !!body && !body.hidden;
}

function updateLayerCollapseAllLabel(container) {
	const btn = container && container.querySelector('.tm-layer-collapse-all');
	if (!btn) return;
	const anyOpen = _layerCards(container).some(_layerCardIsOpen);
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	btn.textContent = anyOpen
		? (isDe ? 'Alle Schichten einklappen' : 'Collapse all layers')
		: (isDe ? 'Alle Schichten ausklappen' : 'Expand all layers');
	btn.setAttribute('aria-label', btn.textContent);
}

function setLayerCardsOpen(container, open) {
	_layerCards(container).forEach(function (card) {
		const body = card.querySelector('.tm-layer-body');
		const head = card.querySelector('.tm-layer-head');
		const preview = card.querySelector('.tm-layer-preview');
		if (body) body.hidden = !open;
		if (head) head.setAttribute('aria-expanded', String(open));
		if (preview) preview.setAttribute('aria-expanded', String(open));
		card.classList.toggle('is-open', open);
		if (open) applyLayerTab(card, card.dataset.layerTab || 'all');
		else card.querySelectorAll('.tm-layer-subbox').forEach(function (sub) { sub.open = false; });
	});
	updateLayerCollapseAllLabel(container);
	updateLayerOpenAllDetailsLabel(container);
	updateLayerNav(container);
}

function _refreshOpenLayerEoyPlots() {
	const run = function () {
		if (window.TMRawLab && typeof window.TMRawLab.refreshLayerEoy === "function") {
			try { window.TMRawLab.refreshLayerEoy(); } catch (e) { /* ignore */ }
		}
	};
	setTimeout(run, 60);
	setTimeout(run, 320);
}

function _layerTabMatches(tab, kind) {
	if (tab === 'all') return true;
	if (tab === 'overview') return kind === 'migration' || kind === 'residual-eoy';
	if (tab === 'attention') return kind === 'attention';
	if (tab === 'ffn') return kind === 'ffn';
	if (tab === 'formulas') return kind === 'attention' || kind === 'ffn';
	if (tab === 'residual') return kind === 'residual-eoy';
	if (tab === 'logit') return kind === 'migration';
	return true;
}

function applyLayerTab(card, tab) {
	if (!card) return;
	tab = tab || 'all';
	card.dataset.layerTab = tab;
	const body = card.querySelector('.tm-layer-body');
	if (!body) return;
	body.querySelectorAll('.tm-layer-tabs .tm-layer-tab').forEach(function (btn) {
		const active = btn.getAttribute('data-layer-tab') === tab;
		btn.classList.toggle('is-active', active);
		btn.setAttribute('aria-selected', active ? 'true' : 'false');
	});
	const stack = body.querySelector('.tm-layer-subbox-stack') || body;
	stack.querySelectorAll(':scope > .tm-layer-subbox').forEach(function (sub) {
		const show = _layerTabMatches(tab, sub.getAttribute('data-sub'));
		sub.hidden = !show;
		if (show) sub.open = true;
	});
	const logit = card.querySelector('.tm-logit-subbox');
	if (logit) {
		const showLogit = tab === 'all' || tab === 'logit';
		logit.hidden = !showLogit;
		if (showLogit) logit.open = true;
	}
	const container = card.closest('#ffn-equations-container') || document;
	if (typeof updateLayerOpenAllDetailsLabel === 'function') updateLayerOpenAllDetailsLabel(container);
	if (card.classList.contains('is-open') && (tab === 'all' || tab === 'residual')) _refreshOpenLayerEoyPlots();
}

function updateLayerNav(container) {
	if (!container) return;
	const cards = _layerCards(container);
	const pos = container.querySelector('.tm-layer-position');
	const prev = container.querySelector('.tm-layer-nav-prev');
	const next = container.querySelector('.tm-layer-nav-next');
	if (!cards.length) return;
	let idx = -1;
	cards.forEach(function (card, i) { if (_layerCardIsOpen(card)) idx = i; });
	if (idx < 0 && typeof container._tmCurrentLayer === 'number') idx = Math.min(cards.length - 1, Math.max(0, container._tmCurrentLayer));
	if (idx < 0) idx = 0;
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	if (pos) pos.textContent = (isDe ? 'Schicht ' : 'Layer ') + (idx + 1) + ' / ' + cards.length;
	if (prev) prev.disabled = idx <= 0;
	if (next) next.disabled = idx >= cards.length - 1;
}

function updateLayerOpenAllDetailsLabel(container) {
	if (!container) return;
	const btn = container.querySelector('.tm-layer-open-details');
	if (!btn) return;
	const cards = _layerCards(container);
	const allOpen = cards.length > 0 && cards.every(function (card) {
		const body = card.querySelector('.tm-layer-body');
		if (!body || body.hidden) return false;
		const subs = card.querySelectorAll('.tm-layer-subbox');
		return subs.length > 0 && Array.from(subs).every(function (sub) { return sub.open; });
	});
	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	btn.setAttribute('aria-pressed', allOpen ? 'true' : 'false');
	btn.textContent = allOpen
		? (isDe ? 'Alle Details schließen' : 'Close all details')
		: (isDe ? 'Alle Details öffnen' : 'Open all details');
}

function focusLayerCard(container, index) {
	const cards = _layerCards(container);
	if (!cards.length) return;
	index = Math.max(0, Math.min(cards.length - 1, index));
	const target = cards[index];
	cards.forEach(function (card) {
		const body = card.querySelector('.tm-layer-body');
		const head = card.querySelector('.tm-layer-head');
		const preview = card.querySelector('.tm-layer-preview');
		if (card === target) return;
		if (body) body.hidden = true;
		if (head) head.setAttribute('aria-expanded', 'false');
		if (preview) preview.setAttribute('aria-expanded', 'false');
		card.classList.remove('is-open');
	});
	const body = target.querySelector('.tm-layer-body');
	const head = target.querySelector('.tm-layer-head');
	const preview = target.querySelector('.tm-layer-preview');
	if (body) body.hidden = false;
	if (head) head.setAttribute('aria-expanded', 'true');
	if (preview) preview.setAttribute('aria-expanded', 'true');
	target.classList.add('is-open');
	container._tmCurrentLayer = index;
	applyLayerTab(target, target.dataset.layerTab || 'all');
	_refreshOpenLayerEoyPlots();
	updateLayerNav(container);
	updateLayerCollapseAllLabel(container);
	updateLayerOpenAllDetailsLabel(container);
	try { target.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { target.scrollIntoView(); }
}

function ensureUnifiedLayerContainer(layerIndex, n_layers, containerId) {
	const container = document.getElementById('ffn-equations-container');
	if (!container) return;

	container.style.overflowAnchor = 'none';
	let stack = container.querySelector('.unified-layer-stack');
	if (!stack) {
		stack = document.createElement('div');
		stack.className = 'unified-layer-stack lg-widescroll';
		container.appendChild(stack);
	}

	const prefix = `unified-layer-${layerIndex}`;
	if (document.getElementById(`${prefix}-card`)) return;

	const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
	if (!container.querySelector('.tm-layer-toolbar')) {
		const toolbar = document.createElement('div');
		toolbar.className = 'tm-layer-toolbar';
		const prev = document.createElement('button');
		prev.type = 'button';
		prev.className = 'tm-layer-nav-btn tm-layer-nav-prev';
		prev.textContent = isDe ? '← Vorige Schicht' : '← Previous layer';
		prev.addEventListener('click', function () {
			const cards = _layerCards(container);
			let idx = -1;
			cards.forEach(function (card, i) { if (_layerCardIsOpen(card)) idx = i; });
			if (idx < 0) idx = typeof container._tmCurrentLayer === 'number' ? container._tmCurrentLayer : 0;
			focusLayerCard(container, idx - 1);
		});
		const position = document.createElement('span');
		position.className = 'tm-layer-position';
		position.setAttribute('aria-live', 'polite');
		const next = document.createElement('button');
		next.type = 'button';
		next.className = 'tm-layer-nav-btn tm-layer-nav-next';
		next.textContent = isDe ? 'Nächste Schicht →' : 'Next layer →';
		next.addEventListener('click', function () {
			const cards = _layerCards(container);
			let idx = -1;
			cards.forEach(function (card, i) { if (_layerCardIsOpen(card)) idx = i; });
			if (idx < 0) idx = typeof container._tmCurrentLayer === 'number' ? container._tmCurrentLayer : -1;
			focusLayerCard(container, idx + 1);
		});
		const detailsBtn = document.createElement('button');
		detailsBtn.type = 'button';
		detailsBtn.className = 'tm-layer-open-details';
		detailsBtn.setAttribute('aria-pressed', 'false');
		detailsBtn.textContent = isDe ? 'Alle Details öffnen' : 'Open all details';
		detailsBtn.addEventListener('click', function () {
			const cards = _layerCards(container);
			if (!cards.length) return;
			const allOpen = cards.every(function (card) {
				const body = card.querySelector('.tm-layer-body');
				const subs = card.querySelectorAll('.tm-layer-subbox');
				return body && !body.hidden && subs.length > 0 && Array.from(subs).every(function (sub) { return sub.open; });
			});
			if (allOpen) {
				cards.forEach(function (card) {
					card.querySelectorAll('.tm-layer-subbox').forEach(function (sub) { sub.open = false; });
				});
			} else {
				cards.forEach(function (card, i) {
					const body = card.querySelector('.tm-layer-body');
					if (body) body.hidden = false;
					card.classList.add('is-open');
					applyLayerTab(card, 'all');
					container._tmCurrentLayer = i;
				});
				_refreshOpenLayerEoyPlots();
			}
			updateLayerCollapseAllLabel(container);
			updateLayerOpenAllDetailsLabel(container);
			updateLayerNav(container);
		});
		const collapseAll = document.createElement('button');
		collapseAll.type = 'button';
		collapseAll.className = 'tm-layer-collapse-all';
		collapseAll.textContent = isDe ? 'Alle Schichten einklappen' : 'Collapse all layers';
		collapseAll.addEventListener('click', function () {
			const anyOpen = _layerCards(container).some(_layerCardIsOpen);
			setLayerCardsOpen(container, !anyOpen);
		});
		toolbar.appendChild(prev);
		toolbar.appendChild(position);
		toolbar.appendChild(next);
		toolbar.appendChild(detailsBtn);
		toolbar.appendChild(collapseAll);
		container.insertBefore(toolbar, stack);
	}
	const card = document.createElement('section');
	card.id = `${prefix}-card`;
	card.className = 'tm-layer-card';
	card.dataset.layerIdx = layerIndex;

	const head = document.createElement('button');
	head.type = 'button';
	head.className = 'tm-layer-head';
	head.setAttribute('aria-expanded', 'false');
	head.innerHTML = `<span class="tm-layer-num">Layer ${layerIndex + 1}</span><span class="tm-layer-sub">${isDe ? 'Signal · Attention · FFN · Residual' : 'Signal · attention · FFN · residual'}</span><span class="tm-layer-chevron" aria-hidden="true">⌄</span>`;
	card.appendChild(head);

	const preview = document.createElement('div');
	preview.className = 'tm-layer-preview';
	preview.setAttribute('role', 'button');
	preview.tabIndex = 0;
	preview.setAttribute('aria-expanded', 'false');
	preview.setAttribute('aria-label', isDe ? `Signal von Schicht ${layerIndex + 1}; klicken für Details` : `Signal of layer ${layerIndex + 1}; click for details`);
	preview.innerHTML = `<canvas id="${prefix}-signal-canvas" data-layer-idx="${layerIndex}" class="layer-signal-canvas" aria-label="${isDe ? 'Signal und Transformation dieser Schicht, pro Token und Dimension' : 'Signal and transformation in this layer, per token and dimension'}"></canvas>
	<p class="tm-layer-minimal-text">${isDe ? 'Diese Schicht verschiebt jedes Token so, dass es im Kontext steht; danach wählt ein kleines neuronales Netz die Richtung des nächsten Schritts im Raum.' : 'This layer moves every token into its context; a small neural network then chooses the direction of the next step in the space.'}</p>`;
	card.appendChild(preview);

	const migration = `
	<details class="tm-layer-subbox" data-sub="migration">
		<summary>${isDe ? 'Wohin die Punkte wandern' : 'Where the points move'}</summary>
		<div class="tm-layer-subbox-body">
			<p class="tm-level-text">${isDe ? 'Diese Schicht liest den laufenden Vektor und schreibt ein Update. Die Pfeile zeigen die Token-Vektoren vor dieser Schicht (grau) und danach (farbig), auf zwei Hauptkomponenten projiziert. Der Residual-Stream addiert das Update zum alten Vektor; nichts wird überschrieben.' : 'This layer reads the running vector and writes an update. The arrows show the token vectors before this layer (grey) and after it (coloured), projected onto two principal components. The residual stream adds the update to the old vector; nothing is overwritten.'}</p>
			<canvas id="${prefix}-migration-canvas" data-layer-idx="${layerIndex}" class="tm-migration-canvas" aria-label="${isDe ? 'Pfeile zeigen, wohin sich die Token-Vektoren in dieser Schicht bewegen' : 'Arrows show where the token vectors move in this layer'}"></canvas>
			<div id="${prefix}-migration-container" class="tm-migration-detail">
				<p class="migration-parallel-note">${isDe ? 'Parallele Koordinaten: Jede Linie ist ein Token, jede senkrechte Achse eine Dimension. Der Weg der Linie zeigt, wie sich der Vektor des Tokens von Schicht zu Schicht verändert; so siehst du alle Dimensionen auf einmal, ohne sie auf zwei Achsen zu projizieren.' : 'Parallel coordinates: each line is one token, each vertical axis is one dimension. The path shows how the token vector changes from layer to layer, so you can see all dimensions at once without projecting them onto two axes.'}</p>
			</div>
		</div>
	</details>`;

	const body = document.createElement('div');
	body.className = 'tm-layer-body';
	body.hidden = true;
	const tabsHtml = `<div class="tm-layer-tabs" role="tablist" aria-label="${isDe ? 'Ansichten dieser Schicht' : 'Views of this layer'}">
		<button type="button" role="tab" class="tm-layer-tab is-active" data-layer-tab="all" aria-selected="true">${isDe ? 'Alle' : 'All'}</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="overview" aria-selected="false">${isDe ? 'Übersicht' : 'Overview'}</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="attention" aria-selected="false">Attention</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="ffn" aria-selected="false">${isDe ? 'FFN / Dense' : 'FFN / Dense'}</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="formulas" aria-selected="false">${isDe ? 'Formeln' : 'Formulas'}</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="residual" aria-selected="false">Residual</button>
		<button type="button" role="tab" class="tm-layer-tab" data-layer-tab="logit" aria-selected="false">Logit-Lens</button>
	</div>`;
	body.innerHTML = tabsHtml + `<div class="tm-layer-subbox-stack">
	${migration}
	<details class="tm-layer-subbox" data-sub="attention">
		<summary>Attention</summary>
		<div class="tm-layer-subbox-body">
			<p class="tm-level-text">${isDe ? 'Attention lässt jedes Token die anderen lesen. Die Query fragt, was es sucht; der Key sagt, was ein anderes Token anbietet; der Value ist der Inhalt, der bei einem guten Match weitergegeben wird. Die Köpfe laufen parallel, jeder mit einer eigenen Frage. Die Bögen unten sind Attention-Gewichte: Eine dickere Linie trägt mehr Information.' : 'Attention lets every token read the others. The query asks what it is looking for; the key says what another token offers; the value is the content that travels when the match is good. The heads run in parallel, each with its own question. The arcs below are attention weights: a thicker line carries more information.'}</p>
			<p class="unified-layer-hint">${isDe ? 'Klicke auf ein Wort, um zu sehen, worauf es seine Attention richtet.' : 'Click a word to see where it focuses its attention.'}</p>
			<div id="${prefix}-attention-heads"></div>
		</div>
	</details>
	<details class="tm-layer-subbox" data-sub="ffn">
		<summary>${isDe ? 'FFN / MLP' : 'FFN / MLP'}</summary>
		<div class="tm-layer-subbox-body" id="${prefix}-content">
			<p class="tm-level-text">${isDe ? 'Hier stehen die exakten Matrizen dieser Schicht: Pre-LayerNorm, Query-, Key- und Value-Projektionen, die Softmax-Gewichte, der gewichtete Value-Mix, die Ausgabeprojektion, der Residual-Schritt, dann die FFN-Expansion, die Aktivierung und die Kompression. Jede Zeile ist eine Token-Position; jede Spalte eine Dimension.' : 'Here are the exact matrices of this layer: pre-LayerNorm, the query, key and value projections, the softmax weights, the weighted value mix, the output projection, the residual add, then the FFN expansion, the activation and compression. Each row is a token position; each column is a dimension.'}</p>
			<div class="tm-preln-block" id="${prefix}-preln-block">
				<div class="tm-reveal-head tm-preln-reveal-head" data-reveal-target="${prefix}-layernorm-step" role="button" tabindex="0" aria-expanded="false">
					<div class="tm-reveal-copy">
						<span class="tm-reveal-title">${isDe ? 'Pre-LN: Eingang → normiert' : 'Pre-LN: input → normalized'}</span>
						<span class="tm-reveal-hint">${isDe ? 'Klicke auf die Heatmaps, um die LayerNorm-Formeln zu zeigen.' : 'Click the heatmaps to show the LayerNorm formulas.'}</span>
					</div>
					<div class="tm-preln-triple">
						<div class="tm-triple-cell"><div class="tm-triple-label">${isDe ? 'Eingang' : 'input'}</div><canvas id="${prefix}-preln-in" class="tm-residual-heatmap-canvas" data-layer-idx="${layerIndex}" data-which="in"></canvas></div>
						<span class="tm-triple-op">→</span>
						<div class="tm-triple-cell"><div class="tm-triple-label">${isDe ? 'Norm-Änderung' : 'norm change'}</div><canvas id="${prefix}-preln-delta" class="tm-residual-heatmap-canvas" data-layer-idx="${layerIndex}" data-which="normdelta"></canvas></div>
						<span class="tm-triple-op">=</span>
						<div class="tm-triple-cell"><div class="tm-triple-label">${isDe ? 'Normiert' : 'normalized'}</div><canvas id="${prefix}-preln-out" class="tm-residual-heatmap-canvas" data-layer-idx="${layerIndex}" data-which="norm"></canvas></div>
					</div>
				</div>
				<details class="tm-formula-step" id="${prefix}-layernorm-step"><summary>${isDe ? 'LayerNorm-Formeln' : 'LayerNorm formulas'}</summary><div id="${prefix}-layernorm-viz" class="tm-formula-block"></div></details>
			</div>
			<details class="tm-formula-step"><summary>${isDe ? 'Attention-Ausgabe + Residual' : 'Attention output + residual'}</summary><div id="${prefix}-concat-viz" class="tm-formula-block"></div><div id="${prefix}-h1-final-viz" class="tm-formula-block"></div></details>
			<div class="tm-ffn-stages">
				<div class="tm-ffn-stage" data-reveal-target="${prefix}-ffn-preln-formula" data-reveal-group="ffn" role="button" tabindex="0" aria-expanded="false">
					<div class="tm-ffn-stage-head"><span class="tm-ffn-stage-title">Pre-LN</span><span class="tm-ffn-stage-shape" id="${prefix}-ffn-shape-preln">h₁ → Norm</span></div>
					<div class="tm-ffn-stage-desc">${isDe ? 'Zwei echte Token-Matrizen: vor und nach LayerNorm. Jede Zeile ist ein Token, jede Spalte eine Dimension; die Norm zieht jede Zeile auf Mittelwert 0 und Streuung 1.' : 'Two real token matrices: before and after LayerNorm. Each row is a token, each column a dimension; the norm pulls each row to mean 0 and variance 1.'}</div>
					<div class="tm-ffn-stage-formula" data-tex="${tmFfnPrelnAbstractTex()}" data-tex-display="false"></div>
					<div class="tm-ffn-stage-plots tm-ffn-stage-plots--two">
						<canvas id="${prefix}-ffn-preln-in" class="tm-ffn-stage-canvas" aria-label="${isDe ? 'FFN-Eingang vor LayerNorm' : 'FFN input before LayerNorm'}"></canvas>
						<canvas id="${prefix}-ffn-preln-out" class="tm-ffn-stage-canvas" aria-label="${isDe ? 'FFN-Eingang nach LayerNorm' : 'FFN input after LayerNorm'}"></canvas>
					</div>
				</div>
				<span class="tm-ffn-stage-arrow" aria-hidden="true">→</span>
				<div class="tm-ffn-stage" data-reveal-target="${prefix}-ffn-expand-formula" data-reveal-group="ffn" role="button" tabindex="0" aria-expanded="false">
					<div class="tm-ffn-stage-head"><span class="tm-ffn-stage-title">Expansion + ${tmActivationInfo(tmActivationKind()).html}</span><span class="tm-ffn-stage-shape" id="${prefix}-ffn-shape-expand">d_model → d_ff</span></div>
					<div class="tm-ffn-widthbar" id="${prefix}-ffn-width-expand" aria-hidden="true"></div>
					<div class="tm-ffn-stage-desc">${isDe ? 'Die echte W₁-Projektion in den breiteren Raum. Heatmap: alle Hidden-Aktivierungen. Space fan: W₁/W₂ als Gewichte. Aktivierung: die Aktivierungsfunktion an den echten Voraktivierungen. Raumkrümmung: ein flacher 2-D-Schnitt durch den echten Eingang, von W₁, Aktivierung und W₂ zu einer gekrümmten Fläche gefaltet.' : 'The real W₁ projection into the wider space. Heatmap: all hidden activations. Space fan: W₁/W₂ as weights. Activation: the activation function at the real pre-activations. Space curvature: a flat 2-D slice through the real input, folded into a curved surface by W₁, the activation and W₂.'}</div>
					<div class="tm-ffn-stage-formula" data-tex="${tmFfnExpansionAbstractTex()}" data-tex-display="false"></div>
					<div class="tm-ffn-viewswitch" role="tablist" aria-label="${isDe ? 'Ansicht' : 'View'}">
						<button type="button" data-view="heatmap" class="is-active">Heatmap</button>
						<button type="button" data-view="fan">Space fan</button>
						<button type="button" data-view="curve">${isDe ? 'Aktivierung' : 'Activation'}</button>
						<button type="button" data-view="space">${isDe ? 'Raumkrümmung' : 'Space curvature'}</button>
					</div>
					<div class="tm-ffn-stage-plots">
						<canvas id="${prefix}-ffn-heatmap" class="tm-ffn-stage-canvas" data-view="heatmap" aria-label="${isDe ? 'FFN-Hidden-Aktivierungen für alle Tokens' : 'FFN hidden activations for all tokens'}"></canvas>
						<canvas id="${prefix}-ffn-fan" class="tm-ffn-stage-canvas" data-view="fan" hidden aria-label="${isDe ? 'W1- und W2-Gewichte als Fächer' : 'W1 and W2 weights as a fan-out'}"></canvas>
						<canvas id="${prefix}-ffn-curve" class="tm-ffn-stage-canvas" data-view="curve" hidden aria-label="${isDe ? 'Aktivierungsfunktion und echte Voraktivierungen' : 'Activation function and real pre-activations'}"></canvas>
						<canvas id="${prefix}-ffn-space" class="tm-ffn-stage-canvas" data-view="space" hidden aria-label="${isDe ? 'Raumkrümmung: flacher Eingabe-Schnitt, vom echten FFN gefaltet' : 'Space curvature: flat input slice folded by the real FFN'}"></canvas>
					</div>
				</div>
				<span class="tm-ffn-stage-arrow" aria-hidden="true">→</span>
				<div class="tm-ffn-stage" data-reveal-target="${prefix}-ffn-compress-formula" data-reveal-group="ffn" role="button" tabindex="0" aria-expanded="false">
					<div class="tm-ffn-stage-head"><span class="tm-ffn-stage-title">Compression</span><span class="tm-ffn-stage-shape" id="${prefix}-ffn-shape-compress">d_ff → d_model</span></div>
					<div class="tm-ffn-widthbar" id="${prefix}-ffn-width-compress" aria-hidden="true"></div>
					<div class="tm-ffn-stage-desc">${isDe ? 'Die echte W₂-Projektion zurück auf d_model. Das Ergebnis ist das FFN-Update, das der Residual-Stream zum alten Vektor addiert.' : 'The real W₂ projection back to d_model. The result is the FFN update that the residual stream adds to the old vector.'}</div>
					<div class="tm-ffn-stage-formula" data-tex="${tmFfnCompressAbstractTex()}" data-tex-display="false"></div>
					<div class="tm-ffn-stage-plots">
						<canvas id="${prefix}-ffn-compress-heatmap" class="tm-ffn-stage-canvas" aria-label="${isDe ? 'FFN-Ausgabe nach der Kompression' : 'FFN output after compression'}"></canvas>
					</div>
				</div>
			</div>
			<details class="tm-tda-step" id="${prefix}-tda-step">
				<summary>${isDe ? 'Topologie (TDA): Bleiben Strukturen erhalten?' : 'Topology (TDA): do structures survive?'}</summary>
				<div class="tm-tda-body">
					<p class="tm-tda-intro">${isDe ? 'Persistente Homologie (Vietoris–Rips) auf der echten Token-Wolke vor und nach dem FFN. Blau ist H0 (Komponenten), Gold ist H1 (Schleifen). Der Slider ist der Filtrationsradius ε, als Anteil am jeweiligen Durchmesser der Wolke.' : 'Persistent homology (Vietoris–Rips) on the real token cloud before and after the FFN. Blue is H0 (components), gold is H1 (loops). The slider is the filtration radius ε as a fraction of each cloud’s diameter.'}</p>
					<div class="tm-tda-controls">
						<label for="${prefix}-tda-eps">${isDe ? 'Filtrationsradius ε' : 'Filtration radius ε'}</label>
						<input type="range" id="${prefix}-tda-eps" min="0" max="100" step="1" value="35">
						<span class="tm-tda-eps-val" id="${prefix}-tda-eps-val">0.35</span>
						<label for="${prefix}-tda-mode">${isDe ? 'Vergleich' : 'Comparison'}</label>
						<select id="${prefix}-tda-mode">
							<option value="residual">${isDe ? 'h₁ → h₂ (mit Residual)' : 'h₁ → h₂ (with residual)'}</option>
							<option value="ffn">${isDe ? 'normiert → FFN-Update' : 'normalized → FFN update'}</option>
						</select>
					</div>
					<div class="tm-tda-betti" id="${prefix}-tda-betti" aria-live="polite"></div>
					<div class="tm-tda-status" id="${prefix}-tda-status" aria-live="polite"></div>
					<div class="tm-tda-grid">
						<div class="tm-tda-cell">
							<div class="tm-tda-cell-title" id="${prefix}-tda-before-title">${isDe ? 'Vorher: Token-Wolke (h₁)' : 'Before: token cloud (h₁)'}</div>
							<canvas id="${prefix}-tda-before-cloud" class="tm-tda-canvas" aria-label="${isDe ? 'Token-Punktwolke vor dem FFN, Kanten beim aktuellen Radius' : 'Token point cloud before the FFN, edges at the current radius'}"></canvas>
						</div>
						<div class="tm-tda-cell">
							<div class="tm-tda-cell-title" id="${prefix}-tda-after-title">${isDe ? 'Nachher: Token-Wolke (h₂)' : 'After: token cloud (h₂)'}</div>
							<canvas id="${prefix}-tda-after-cloud" class="tm-tda-canvas" aria-label="${isDe ? 'Token-Punktwolke nach dem FFN, Kanten beim aktuellen Radius' : 'Token point cloud after the FFN, edges at the current radius'}"></canvas>
						</div>
					</div>
					<div class="tm-tda-grid tm-tda-grid--barcode">
						<div class="tm-tda-cell">
							<div class="tm-tda-cell-title">${isDe ? 'Barcodes vorher' : 'Barcodes before'}</div>
							<canvas id="${prefix}-tda-before-barcode" class="tm-tda-canvas tm-tda-canvas--barcode" aria-label="${isDe ? 'Barcodes der persistenten Homologie vor dem FFN' : 'Persistent homology barcodes before the FFN'}"></canvas>
						</div>
						<div class="tm-tda-cell">
							<div class="tm-tda-cell-title">${isDe ? 'Barcodes nachher' : 'Barcodes after'}</div>
							<canvas id="${prefix}-tda-after-barcode" class="tm-tda-canvas tm-tda-canvas--barcode" aria-label="${isDe ? 'Barcodes der persistenten Homologie nach dem FFN' : 'Persistent homology barcodes after the FFN'}"></canvas>
						</div>
					</div>
					<p class="tm-tda-explain" id="${prefix}-tda-explain"></p>
					<p class="tm-tda-note">${isDe ? 'H1-Balken mit Persistenz unter 0.08 sind blass und zählen nicht als belastbare Struktur; die Schwelle ist eine heuristische Anzeigehilfe, kein statistischer Test. Bei so wenigen Tokens ist das eine explorative Diagnose, keine statistische Aussage. Die Wolken sind auf ihren eigenen Durchmesser normiert, damit die Formen vergleichbar bleiben; die Barcodes zeigen, wann Komponenten verschmelzen und wann Schleifen gefüllt werden. Für die Filtration werden höchstens die ersten 16 Tokens verwendet.' : 'H1 bars with persistence below 0.08 are drawn faintly and do not count as a reliable structure; the threshold is a heuristic display aid, not a statistical test. With so few tokens this is an exploratory diagnostic, not a statistical claim. Each cloud is normalised by its own diameter so the shapes stay comparable; the barcodes show when components merge and when loops are filled. The filtration uses at most the first 16 tokens.'}</p>
				</div>
			</details>
			<div id="${prefix}-formula-body">
				<div id="${prefix}-step-1" class="math_transformer">
					<div id="${prefix}-ffn-preln-formula" class="tm-ffn-answer" hidden></div>
					<div id="${prefix}-ffn-expand-formula" class="tm-ffn-answer" hidden></div>
				</div>
				<div id="${prefix}-ffn-compress-formula" class="tm-ffn-answer" hidden>
					<div id="${prefix}-step-2" class="math_transformer"></div>
					<div id="${prefix}-step-3" class="math_transformer"></div>
				</div>
				<details class="tm-formula-step"><summary>h_last</summary><div id="${prefix}-hlast" class="tm-hlast"></div></details>
			</div>
		</div>
	</details>
	</div>`;
	card.appendChild(body);

	function openCardSubboxes() {
		card.querySelectorAll('.tm-layer-subbox').forEach(function (sub) {
			if (!sub.open) sub.open = true;
		});
	}
	function toggleCard() {
		const open = body.hidden;
		body.hidden = !open;
		head.setAttribute('aria-expanded', String(open));
		preview.setAttribute('aria-expanded', String(open));
		card.classList.toggle('is-open', open);
		if (open) {
			applyLayerTab(card, card.dataset.layerTab || 'all');
			container._tmCurrentLayer = layerIndex;
			_refreshOpenLayerEoyPlots();
		}
		updateLayerCollapseAllLabel(container);
		updateLayerOpenAllDetailsLabel(container);
		updateLayerNav(container);
	}
	head.addEventListener('click', toggleCard);
	preview.addEventListener('click', function (event) {
		if (event.target && event.target.closest('a, button, input, select, textarea, summary')) return;
		toggleCard();
	});
	preview.addEventListener('keydown', function (event) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggleCard();
	});
	body.querySelectorAll('.tm-layer-subbox').forEach(function (sub) {
		sub.addEventListener('toggle', function () {
			if (!sub.open) {
				if (window.tmSubboxLoading) window.tmSubboxLoading.hide(sub);
				return;
			}
			if (window.tmSubboxLoading) window.tmSubboxLoading.show(sub);
			const render = function () {
				if (!sub.open) { if (window.tmSubboxLoading) window.tmSubboxLoading.hide(sub); return; }
				const kind = sub.getAttribute('data-sub');
				try {
					if (kind === 'migration') {
						renderLayerMigration(layerIndex);
						renderLayerMigrationPlot(layerIndex);
					} else if (kind === 'attention') {
						renderLayerAttentionLines(layerIndex);
						renderLayerFormulas(layerIndex);
						renderLayerAttention(layerIndex);
						if (window.TransformerSteps && window.TransformerSteps.renderLayerPreLNTriple) window.TransformerSteps.renderLayerPreLNTriple(layerIndex);
					} else if (kind === 'ffn') {
						renderLayerFFNStages(layerIndex);
						renderLayerFormulas(layerIndex);
					}
				} finally {
					if (window.tmSubboxLoading) window.tmSubboxLoading.hide(sub);
				}
			};
			if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(render); });
			else render();
		});
	});
	body.querySelectorAll('.tm-layer-tabs .tm-layer-tab').forEach(function (btn) {
		btn.addEventListener('click', function () {
			applyLayerTab(card, btn.getAttribute('data-layer-tab'));
		});
	});
	stack.appendChild(card);
	updateLayerCollapseAllLabel(container);
	updateLayerOpenAllDetailsLabel(container);
	updateLayerNav(container);
}

function renderLayerMigration(layerIdx) {
	const canvas = document.getElementById(`unified-layer-${layerIdx}-migration-canvas`);
	if (canvas && window.TransformerSteps && window.TransformerSteps.renderLayerMigration) {
		window.TransformerSteps.renderLayerMigration(canvas.id, layerIdx);
	}
}

function refreshOpenLayerSubboxes() {
	document.querySelectorAll('.tm-layer-subbox[open]').forEach(function (sub) {
		const card = sub.closest('.tm-layer-card');
		if (!card) return;
		const idx = parseInt(card.dataset.layerIdx, 10);
		if (isNaN(idx)) return;
		const kind = sub.getAttribute('data-sub');
		if (kind === 'migration') {
			renderLayerMigration(idx);
			renderLayerMigrationPlot(idx);
		} else if (kind === 'attention') {
			renderLayerAttentionLines(idx);
			renderLayerAttention(idx);
			if (window.TransformerSteps && window.TransformerSteps.renderLayerPreLNTriple) window.TransformerSteps.renderLayerPreLNTriple(idx);
		} else if (kind === 'ffn') {
			renderLayerFFNStages(idx);
			renderLayerFormulas(idx);
		}
	});
}

function openUnifiedLayer(layerIdx) {
	const card = _tmLayerCard(layerIdx);
	if (!card) return;
	const body = card.querySelector('.tm-layer-body');
	const head = card.querySelector('.tm-layer-head');
	if (body) body.hidden = false;
	if (head) head.setAttribute('aria-expanded', 'true');
	card.classList.add('is-open');
	applyLayerTab(card, card.dataset.layerTab || 'all');
	_refreshOpenLayerEoyPlots();
	const container = card.closest('#ffn-equations-container') || document;
	if (container && container !== document) container._tmCurrentLayer = layerIdx;
	updateLayerCollapseAllLabel(container);
	updateLayerOpenAllDetailsLabel(container);
	updateLayerNav(container);
}

window.showUnifiedLayer = function (layerIdx) {
	openUnifiedLayer(layerIdx);
};

function renderLayerAttentionLines(layerIdx) {
	const canvas = document.getElementById(`unified-layer-${layerIdx}-attention-lines`);
	if (canvas && window.TransformerSteps && window.TransformerSteps.renderLayerAttentionLines) {
		window.TransformerSteps.renderLayerAttentionLines(canvas.id, layerIdx);
	}
}

function renderLayerFFNHeatmap(layerIdx) {
	const canvas = document.getElementById(`unified-layer-${layerIdx}-ffn-heatmap`);
	if (canvas && window.TransformerSteps && window.TransformerSteps.renderLayerFFNHeatmap) {
		window.TransformerSteps.renderLayerFFNHeatmap(canvas.id, layerIdx);
	}
}

function renderLayerFFNStages(layerIdx) {
	if (window.TransformerSteps && window.TransformerSteps.renderLayerFFNStages) {
		window.TransformerSteps.renderLayerFFNStages(layerIdx);
	}
}

function renderLayerAttention(layerIdx) {
	const registryEntry = attentionRenderRegistry.get('unified-attention-engine');
	if (!registryEntry || !registryEntry.instance) return;
	if (typeof registryEntry.instance.renderLayer === 'function') {
		registryEntry.instance.renderLayer(layerIdx);
	} else {
		const mhaRegistry = multiLayerAttentionRegistry.get('unified-attention-engine');
		if (mhaRegistry && mhaRegistry.layers[layerIdx]) {
			registryEntry.instance.executeActualRender(registryEntry.headData, registryEntry.tokens);
		}
	}
	if (window.tmClassifyAttentionHeads) setTimeout(window.tmClassifyAttentionHeads, 0);
}

function renderLayerMigrationPlot(layerIdx) {
	if (window.__tmPlotDragging) { window.__tmVisualDeferred = true; return; }
	const migrationId = `migration-layer-${layerIdx + 1}`;
	const migrationData = transformerLabVisMigrationDataRegistry.get(migrationId);
	if (!migrationData) return;
	const plotDiv = document.getElementById(migrationId);
	if (!plotDiv) return;
	tlab_render_latex_matrix(migrationId, plotDiv, migrationData.tokens, migrationData.start_h, migrationData.end_h, migrationData.h_after, migrationData.d_model, migrationData.tokenStrings);
	if (isElementInViewport(plotDiv) || (window.isTraining && plotDiv.closest('.tm-layer-subbox[open]'))) {
		render_migration_logic(migrationId, migrationData.tokens, migrationData.start_h, migrationData.end_h, migrationData.layerNum, migrationData.d_model, migrationData.h_after, migrationData.tokenStrings);
		migrationData.rendered = true;
	}
}

function renderLayerFormulas(layerIdx) {
	const trace = (window.__tmLayerTrace || [])[layerIdx];
	if (!trace) return;
	const prefix = `unified-layer-${layerIdx}`;
	const body = document.getElementById(`${prefix}-formula-body`);
	if (!body) return;
	const tokens = trace.tokenStrings || [];
	if (trace.headData && trace.concat) {
		updateConcatenationDisplayForLayer(trace.headData, tokens, layerIdx, tokens);
	}
	if (trace.normH && trace.Wo) {
		render_h1_logic_for_layer(trace.h_in, trace.normH, trace.concat, trace.gamma, trace.beta, trace.Wo, layerIdx, tokens);
	}
	const ffn = trace.ffn || (window.__tmFFNTrace || [])[layerIdx];
	if (ffn) {
		render_ffn(ffn.h1, ffn.normed_h1, ffn.W1, ffn.b1, ffn.out_L1, ffn.W2, ffn.b2, ffn.out_FFN, ffn.h2, ffn.gamma2, ffn.beta2, layerIdx, tokens, ffn.Wg, ffn.bg);
	}
	const hlast = document.getElementById(`${prefix}-hlast`);
	if (hlast && layerIdx === (window.__tmLayerTrace || []).length - 1) {
		const hLast = trace.h_out[trace.h_out.length - 1];
		const isDe = !!(window.TM && TM.lang && TM.lang() === 'de');
		const rows = buildHLastDisplayLatex(hLast);
		hlast.innerHTML = `$$\\text{${isDe ? 'Aktuell' : 'Current'}} \\; h_\\text{last} = \\begin{pmatrix} ${rows} \\end{pmatrix}$$<p>${isDe ? '(die letzte Zeile der Ausgabematrix der aktuellen Layer-Ansicht)' : "(the output matrix last line of the current layer view)"}</p>`;
	}
	_renderTemmlOnElements([body]);
}

function ensureFFNLayerContainers(layerIndex) {
	// Delegate to the unified layer container system
	const { n_layers } = getTransformerConfig();
	ensureUnifiedLayerContainer(layerIndex, n_layers, 'mha-calculation-details');
}

function rerender_temperature_only() {
	const cached = window._cachedFinalProjection;
	if (!cached) {
		// Kein Cache vorhanden (z.B. erster Aufruf) → voller Durchlauf
		debounced_run_transformer_demo();
		return;
	}

	const temperature = parseFloat(
		document.getElementById('transformer-temperature')?.value
	) || 1.0;

	render_final_projection(
		cached.h_final,
		cached.vocabulary,
		cached.d_model,
		temperature
	);
}

function _add3DArrowheadSeries(series, from3, to3, color, options = {}) {
	const lineWidth   = options.lineWidth   || 7;
	const maxHeadLen  = options.maxHeadLen  || 0.5;
	const spreadRatio = options.spreadRatio || 0.4;
	const name        = options.name        || undefined;

	const dx = to3[0] - from3[0];
	const dy = to3[1] - from3[1];
	const dz = to3[2] - from3[2];
	const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);
	if (mag < 1e-10) return;

	const nx = dx / mag, ny = dy / mag, nz = dz / mag;
	const headLen = Math.min(mag * 0.3, maxHeadLen);
	const { perp1, perp2 } = computePerpendicularVectors(nx, ny, nz);
	const spread = headLen * spreadRatio;

	// Base center (pulled back from tip along shaft direction)
	const bx = to3[0] - nx * headLen;
	const by = to3[1] - ny * headLen;
	const bz = to3[2] - nz * headLen;

	// Wing points in perp1 plane
	const w1a = [bx + spread * perp1.x, by + spread * perp1.y, bz + spread * perp1.z];
	const w1b = [bx - spread * perp1.x, by - spread * perp1.y, bz - spread * perp1.z];

	// Wing points in perp2 plane
	const w2a = [bx + spread * perp2.x, by + spread * perp2.y, bz + spread * perp2.z];
	const w2b = [bx - spread * perp2.x, by - spread * perp2.y, bz - spread * perp2.z];

	// V-chevron 1: wing → tip → wing (one continuous polyline = clean V shape)
	series.push({
		type: 'line3D',
		name: name,
		data: [w1a, to3, w1b],
		lineStyle: { width: lineWidth, color: color },
		silent: true
	});

	// V-chevron 2: perpendicular plane
	series.push({
		type: 'line3D',
		name: name,
		data: [w2a, to3, w2b],
		lineStyle: { width: lineWidth, color: color },
		silent: true
	});
}

function _computeArrowheadBase(from3, to3, maxHeadLen) {
	const dx = to3[0] - from3[0];
	const dy = to3[1] - from3[1];
	const dz = to3[2] - from3[2];
	const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);
	if (mag < 1e-10) return [...to3];
	const headLen = Math.min(mag * 0.3, maxHeadLen || 0.5);
	const nx = dx / mag, ny = dy / mag, nz = dz / mag;
	return [to3[0] - nx * headLen, to3[1] - ny * headLen, to3[2] - nz * headLen];
}

const themeRiverRegistry = new Map();
const themeRiverObserver = createLazyRenderObserver(themeRiverRegistry, (id, data) => {
	_execute_themeriver_render(data.d_model);
});

window._themeriver_on_change = function () {
	const entry = themeRiverRegistry.get('transformer-themeriver-plot');
	if (entry) _execute_themeriver_render(entry.d_model);
};

/* The final projection is often rendered while the page loader still hides
   #contents (width 0). Re-run the math-scroll pass once it gets a real width
   so wide matrices cannot stay unclamped and trip the layout guardrail. */
function _observeOutputProjectionMath() {
	const out = document.getElementById('transformer-output-projection');
	if (!out || out._mathScrollObs || typeof ResizeObserver === 'undefined') return;
	out._mathScrollObs = new ResizeObserver(() => {
		if (out.clientWidth > 0 && typeof ensureDisplayMathScrollable === 'function') {
			ensureDisplayMathScrollable(out);
		}
	});
	out._mathScrollObs.observe(out);
}

function _tmInitStaticPlotLoading() {
	const texts = {
		'transformer-plotly-space': 'Loading embedding space…',
		'transformer-pe-wave-plot': 'Loading positional waves…',
		'transformer-pe-shift-plot': 'Loading positional shift…'
	};
	const cfg = (typeof getTransformerConfig === 'function') ? getTransformerConfig() : { d_model: 3 };
	const emb = document.getElementById('transformer-plotly-space');
	if (emb) {
		const h = (typeof getTrajectoryPlotHeight === 'function')
			? getTrajectoryPlotHeight(cfg.d_model)
			: (cfg.d_model <= 3 ? 850 : 520);
		emb.style.height = h + 'px';
		emb.style.minHeight = h + 'px';
	}
	Object.keys(texts).forEach(function (id) {
		const el = document.getElementById(id);
		if (!el || el.innerHTML.trim()) return;
		if (window.PlotState && typeof PlotState.loading === 'function') {
			PlotState.loading(el, texts[id]);
		} else {
			el.innerHTML = '<div class="plot-loading" style="height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px;"><div class="spinner"></div><span>' + texts[id] + '</span></div>';
		}
	});
}

async function loadTransformerModule () {
	updateLoadingStatus("Loading section about transformers...");

	_tmInitStaticPlotLoading();
	observer_vector_math();
	initColorSample();

	drawTrainingPlaceholder();
	updateTrainButtonState();
	updateArchitectureValidityUI();
	run_transformer_demo();
	renderInitializerHistogram();
	window.addEventListener('tm:theme', renderInitializerHistogram);
	if (window.__MN_DARK && window.__MN_DARK.onChange) window.__MN_DARK.onChange(renderInitializerHistogram);
	_observeOutputProjectionMath();
	window.addEventListener('blogPostLoadComplete', scrollToRunStep, { once: true });
	scrollToRunStep();

	const inputElement = document.getElementById('transformer-master-token-input');
	inputElement.addEventListener('input', (event) => {
		debouncedRun('transformer-master-token-input');
	});

	return Promise.resolve();
}

function displayToken(token) {
	if (typeof token !== 'string') return String(token);
	return /^\s+$/.test(token) ? token.replace(/ /g, '␣') : token;
}

function createTrajectoryVFNote() {
	const note = document.createElement('p');
	note.className = 'trajectory-vf-note';
	note.textContent = (window.TM && TM.lang && TM.lang() === 'de')
		? 'Das Vektorfeld tastet die Schicht auf einem Punktgitter ab: Jeder Pfeil zeigt, wohin das Modell einen Zustand schiebt. Die Linien sind deine Tokens, das Feld ist die Strömung drumherum.'
		: 'The vector field samples the layer on a grid of points: each arrow shows where the model pushes a state. The lines are your tokens; the field is the flow around them.';
	note.style.cssText = 'margin: 0 12px 12px; font-size: 0.78rem; line-height: 1.45; color: ' + themeColor('#64748b') + ';';
	return note;
}

function createTrajectoryMetricExplanation() {
	const box = document.createElement('div');
	box.className = 'trajectory-metric-explain';
	box.innerHTML = (window.tmMetric && window.tmMetric.explainHtml)
		? window.tmMetric.explainHtml()
		: '';
	if (window.tmTypesetMathIn) window.tmTypesetMathIn(box);
	else if (typeof _renderTemmlOnElements === 'function') _renderTemmlOnElements([box]);
	return box;
}

function installTrajectoryMetricListener() {
	if (window.__tmTrajectoryMetricListener) return;
	window.__tmTrajectoryMetricListener = true;
	window.addEventListener('tm:metricchange', () => {
		const embData = embeddingRenderRegistry.get('transformer-plotly-space');
		if (embData && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-plotly-space'), () => {
				_execute_embedding_render(embData.d_model, embData.highlightPos, embData.steps);
			});
		}
		const peData = positionalShiftRegistry.get('transformer-pe-shift-plot');
		if (peData && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-pe-shift-plot'), () => {
				_execute_shift_render(peData.tokenStrings, peData.d_model, peData.injectedEmbeddings);
			});
		}
		if (window.tlab_trajectory_collector && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-trajectory-full-path'), () => {
				tlab_render_trajectory_plot(getTransformerConfig().d_model);
			});
		}
		document.querySelectorAll('.trajectory-metric-explain').forEach(el => {
			el.innerHTML = (window.tmMetric && window.tmMetric.explainHtml) ? window.tmMetric.explainHtml() : '';
			if (window.tmTypesetMathIn) window.tmTypesetMathIn(el);
			else if (typeof _renderTemmlOnElements === 'function') _renderTemmlOnElements([el]);
		});
	});
	window.addEventListener('tm:highdimmode', () => {
		const embData = embeddingRenderRegistry.get('transformer-plotly-space');
		if (embData && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-plotly-space'), () => {
				_execute_embedding_render(embData.d_model, embData.highlightPos, embData.steps);
			});
		}
		const peData = positionalShiftRegistry.get('transformer-pe-shift-plot');
		if (peData && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-pe-shift-plot'), () => {
				_execute_shift_render(peData.tokenStrings, peData.d_model, peData.injectedEmbeddings);
			});
		}
		if (window.tlab_trajectory_collector && window.tmMetric && window.tmMetric.rerenderWithOverlay) {
			window.tmMetric.rerenderWithOverlay(document.getElementById('transformer-trajectory-full-path'), () => {
				tlab_render_trajectory_plot(getTransformerConfig().d_model);
			});
		}
	});
}
installTrajectoryMetricListener();

function createTrajectoryVFToggleButton() {
	const toggleBtn = document.createElement('button');
	toggleBtn.className = 'trajectory-vf-toggle';
	toggleBtn.dataset.mode = window._trajectoryVfEnabled ? 'on' : 'off';
	toggleBtn.textContent = window._trajectoryVfEnabled
		? ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld ausblenden' : '🧭 Hide Vector Field')
		: ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld zeigen' : '🧭 Show Vector Field');
	toggleBtn.style.cssText = `
	margin: 6px 12px 0; padding: 6px 16px; border-radius: 6px;
	border: 1px solid #8b5cf6;
	background: ${window._trajectoryVfEnabled ? '#ede9fe' : '#fff'};
	color: #8b5cf6;
	cursor: pointer; font-weight: 600; font-size: 0.82rem;
	transition: all 0.15s;
	`;

	toggleBtn.addEventListener('mouseover', () => {
		toggleBtn.style.background =
			toggleBtn.dataset.mode === 'off' ? '#f5f3ff' : '#fce7f3';
	});
	toggleBtn.addEventListener('mouseout', () => {
		toggleBtn.style.background =
			toggleBtn.dataset.mode === 'off' ? '#fff' : '#ede9fe';
	});

	toggleBtn.addEventListener('click', () => {
		const isOn = toggleBtn.dataset.mode === 'on';
		window._trajectoryVfEnabled = !isOn;
		toggleBtn.dataset.mode = isOn ? 'off' : 'on';
		toggleBtn.textContent = isOn
			? ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld zeigen' : '🧭 Show Vector Field')
			: ((window.TM && TM.lang && TM.lang() === 'de') ? '🧭 Vektorfeld ausblenden' : '🧭 Hide Vector Field');
		toggleBtn.style.background = isOn ? themeColor('#ffffff') : '#ede9fe';

		// Re-render trajectory
		const trajDiv = document.getElementById('transformer-trajectory-full-path');
		const d_model = trajDiv
			? parseInt(trajDiv.getAttribute('data-d-model') || '0')
			: 0;
		if (d_model > 0) {
			const trajEntry = trajectoryRenderRegistry.get('transformer-trajectory-full-path');
			if (trajEntry) trajEntry.rendered = false;
			tlab_render_trajectory_plot(d_model);
		}
	});

	return toggleBtn;
}

function _compute_trajectory_vf_2d(d_model, n_heads, n_layers) {
	const collector = window.tlab_trajectory_collector;
	if (!collector || !collector.steps["01_pe"]) return null;

	const h0 = collector.steps["01_pe"].data;
	const seqLen = h0.length;
	const substitutePos = seqLen - 1;
	const weights = window.currentWeights;
	if (!weights || weights.length < n_layers) return null;

	if (_vf_metric_is_angular()) {
		const gridRes = 24;
		const points = [];
		let maxMag = 0;
		_vf_angular_circle_points(gridRes).forEach(p => {
			const modifiedH0 = h0.map((row, idx) => idx === substitutePos ? [p.x, p.y] : [...row]);
			let h = modifiedH0;
			for (let l = 0; l < n_layers; l++) {
				h = forwardOneLayer(h, weights[l], d_model, n_heads, null, null, null).h_out;
			}
			const end = _vf_display_unit(h[substitutePos], 2);
			const dx = end[0] - p.x;
			const dy = end[1] - p.y;
			const mag = Math.sqrt(dx * dx + dy * dy);
			points.push({ x: p.x, y: p.y, dx, dy, mag });
			if (mag > maxMag) maxMag = mag;
		});
		return { points, maxMag: Math.max(maxMag, 1e-8), maxArrowLen: 0.18 };
	}

	// ── Bounds from every trajectory stage + vocab embeddings ──
	let xMin = Infinity, xMax = -Infinity,
		yMin = Infinity, yMax = -Infinity;

	const updateBounds2d = (vec) => {
		if (vec[0] < xMin) xMin = vec[0];
		if (vec[0] > xMax) xMax = vec[0];
		if (vec.length > 1) {
			if (vec[1] < yMin) yMin = vec[1];
			if (vec[1] > yMax) yMax = vec[1];
		}
	};

	Object.keys(collector.steps).sort().forEach(key => {
		collector.steps[key].data.forEach(updateBounds2d);
	});
	Object.values(window.persistentEmbeddingSpace).forEach(updateBounds2d);

	if (xMin === xMax) { xMin -= 1; xMax += 1; }
	if (yMin === yMax) { yMin -= 1; yMax += 1; }
	const pad = 2;
	xMin -= pad; xMax += pad; yMin -= pad; yMax += pad;

	// ── Sample grid, run ALL layers for each point ──
	const gridRes = 12;
	const points = [];
	let maxMag = 0;

	for (let i = 0; i <= gridRes; i++) {
		for (let j = 0; j <= gridRes; j++) {
			const x = xMin + (xMax - xMin) * (i / gridRes);
			const y = yMin + (yMax - yMin) * (j / gridRes);

			const modifiedH0 = h0.map((row, idx) =>
				idx === substitutePos
				? (d_model >= 2 ? [x, y] : [x])
				: [...row]
			);

			let h = modifiedH0;
			for (let l = 0; l < n_layers; l++) {
				h = forwardOneLayer(h, weights[l], d_model, n_heads, null, null, null).h_out;
			}

			const hOut = h[substitutePos];
			const dx = hOut[0] - x;
			const dy = (d_model >= 2 ? hOut[1] : 0) - y;
			const mag = Math.sqrt(dx * dx + dy * dy);

			points.push({ x, y, dx, dy, mag });
			if (mag > maxMag) maxMag = mag;
		}
	}

	if (maxMag < 1e-8) maxMag = 1e-8;
	const cellW = (xMax - xMin) / gridRes;
	const cellH = (yMax - yMin) / gridRes;
	return { points, maxMag, maxArrowLen: Math.min(cellW, cellH) * 1.2 };
}

function _compute_trajectory_vf_3d(d_model, n_heads, n_layers) {
	const collector = window.tlab_trajectory_collector;
	if (!collector || !collector.steps["01_pe"]) return null;

	const h0 = collector.steps["01_pe"].data;
	const seqLen = h0.length;
	const substitutePos = seqLen - 1;
	const weights = window.currentWeights;
	if (!weights || weights.length < n_layers) return null;

	if (_vf_metric_is_angular()) {
		const points = [];
		let maxMag = 0;
		_vf_angular_sphere_points(64).forEach(p => {
			const modifiedH0 = h0.map((row, idx) => idx === substitutePos ? [p.x, p.y, p.z] : [...row]);
			let h = modifiedH0;
			for (let l = 0; l < n_layers; l++) {
				h = forwardOneLayer(h, weights[l], d_model, n_heads, null, null, null).h_out;
			}
			const end = _vf_display_unit(h[substitutePos], 3);
			const dx = end[0] - p.x;
			const dy = end[1] - p.y;
			const dz = end[2] - p.z;
			const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);
			points.push({ x: p.x, y: p.y, z: p.z, dx, dy, dz, mag });
			if (mag > maxMag) maxMag = mag;
		});
		return { points, maxMag: Math.max(maxMag, 1e-8), maxArrowLen: 0.16 };
	}

	let xMin = Infinity, xMax = -Infinity,
		yMin = Infinity, yMax = -Infinity,
		zMin = Infinity, zMax = -Infinity;

	const updateBounds3d = (vec) => {
		if (vec[0] < xMin) xMin = vec[0];
		if (vec[0] > xMax) xMax = vec[0];
		if (vec.length > 1) { if (vec[1] < yMin) yMin = vec[1]; if (vec[1] > yMax) yMax = vec[1]; }
		if (vec.length > 2) { if (vec[2] < zMin) zMin = vec[2]; if (vec[2] > zMax) zMax = vec[2]; }
	};

	Object.keys(collector.steps).sort().forEach(key => {
		collector.steps[key].data.forEach(updateBounds3d);
	});
	Object.values(window.persistentEmbeddingSpace).forEach(updateBounds3d);

	if (xMin === xMax) { xMin -= 1; xMax += 1; }
	if (yMin === yMax) { yMin -= 1; yMax += 1; }
	if (zMin === zMax) { zMin -= 1; zMax += 1; }
	const pad = 2;
	xMin -= pad; xMax += pad; yMin -= pad; yMax += pad; zMin -= pad; zMax += pad;

	const gridRes = 6;
	const points = [];
	let maxMag = 0;

	for (let i = 0; i <= gridRes; i++) {
		for (let j = 0; j <= gridRes; j++) {
			for (let k = 0; k <= gridRes; k++) {
				const x = xMin + (xMax - xMin) * (i / gridRes);
				const y = yMin + (yMax - yMin) * (j / gridRes);
				const z = zMin + (zMax - zMin) * (k / gridRes);

				const modifiedH0 = h0.map((row, idx) =>
					idx === substitutePos ? [x, y, z] : [...row]
				);

				let h = modifiedH0;
				for (let l = 0; l < n_layers; l++) {
					h = forwardOneLayer(h, weights[l], d_model, n_heads, null, null, null).h_out;
				}

				const hOut = h[substitutePos];
				const dx = hOut[0] - x;
				const dy = hOut[1] - y;
				const dz = hOut[2] - z;
				const mag = Math.sqrt(dx * dx + dy * dy + dz * dz);

				points.push({ x, y, z, dx, dy, dz, mag });
				if (mag > maxMag) maxMag = mag;
			}
		}
	}

	if (maxMag < 1e-8) maxMag = 1e-8;
	const cellX = (xMax - xMin) / gridRes;
	const cellY = (yMax - yMin) / gridRes;
	const cellZ = (zMax - zMin) / gridRes;
	return { points, maxMag, maxArrowLen: Math.min(cellX, cellY, cellZ) * 1.1 };
}

function _traj_vf_2d_plotly_annotations(computed) {
	if (!computed) return [];
	const { points, maxMag, maxArrowLen } = computed;

	return points.map(p => {
		const { ux, uy, arrowLen, normMag } = _vf2d_arrow_geometry(p, maxMag, maxArrowLen);
		const r = Math.round(normMag * 239 + (1 - normMag) * 59);
		const g = Math.round(normMag * 68  + (1 - normMag) * 130);
		const b = Math.round(normMag * 68  + (1 - normMag) * 246);
		const color = `rgba(${r},${g},${b},0.35)`;

		return {
			x: p.x + ux * arrowLen,
			y: p.y + uy * arrowLen,
			ax: p.x, ay: p.y,
			xref: 'x', yref: 'y',
			axref: 'x', ayref: 'y',
			showarrow: true,
			arrowhead: 2,
			arrowsize: 1.2,        // ← constant arrowhead size
			arrowwidth: 2,         // ← constant line width
			arrowcolor: color,
			text: '', standoff: 0
		};
	}).filter(a => {
		const dx = a.x - a.ax, dy = a.y - a.ay;
		return Math.sqrt(dx * dx + dy * dy) > 1e-6;
	});
}

// Re-render the transformer visualizations when the user toggles dark/light mode
// so that plot colours stay readable.
if (window.__MN_DARK) {
	window.__MN_DARK.onChange((isDark) => {
		if (window.isTraining) return;
		if (typeof debounced_run_transformer_demo === 'function') {
			debounced_run_transformer_demo();
		}
		const lossPlot = document.getElementById('training-loss-plot');
		if (lossPlot && lossPlot.style.display !== 'none') {
			renderLossGraph();
		}
		updateArchitectureValidityUI();
	});
}

/* Keep an open layer card in sync when a new forward pass arrives. */
if (!window.__tmLayerCardListener) {
	window.__tmLayerCardListener = true;
	window.addEventListener('tm:transformer-data', function () {
		document.querySelectorAll('.tm-layer-card.is-open').forEach(function (card) {
			var idx = parseInt(card.dataset.layerIdx, 10);
			if (!isNaN(idx)) refreshOpenLayerSubboxes();
		});
	});
}
