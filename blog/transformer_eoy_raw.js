/* Raw-space views of the live tiny transformer.
 *
 * Ported from the EOY demos that fit the model width:
 *   - the 2D Voronoi meadow (real token embeddings, dynamically rebuilt),
 *   - raw 2D / 3D state plots (no PCA, only the model's own coordinates),
 *   - the residual-stream melody (Web Audio synth from the real trace).
 *
 * Everything here reads window.__tmLayerTrace, window.__tmFFNTrace and
 * window.persistentEmbeddingSpace. Nothing is hard-coded model data.
 */
(function () {
	"use strict";

	function DE() {
		return !!(window.TM && window.TM.lang && window.TM.lang() === "de");
	}

	function byId(id) {
		return document.getElementById(id);
	}

	function clamp(v, lo, hi) {
		return v < lo ? lo : v > hi ? hi : v;
	}

	function smoothstep(u) {
		u = clamp(u, 0, 1);
		return u * u * (3 - 2 * u);
	}

	function dot(a, b) {
		var s = 0;
		var n = Math.min(a ? a.length : 0, b ? b.length : 0);
		for (var i = 0; i < n; i++) s += (a[i] || 0) * (b[i] || 0);
		return s;
	}

	function vecSub(a, b) {
		var s = 0;
		var n = Math.min(a.length, b.length);
		for (var i = 0; i < n; i++) {
			var d = (a[i] || 0) - (b[i] || 0);
			s += d * d;
		}
		return Math.sqrt(s);
	}

	function vecNorm(a) {
		var s = 0;
		for (var i = 0; i < a.length; i++) s += (a[i] || 0) * (a[i] || 0);
		return Math.sqrt(s);
	}

	function percentile(sorted, p) {
		if (!sorted.length) return 0;
		var idx = (sorted.length - 1) * p / 100;
		var lo = Math.floor(idx);
		var hi = Math.ceil(idx);
		return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
	}

	function hashText(text) {
		var h = 2166136261;
		text = String(text == null ? "" : text);
		for (var i = 0; i < text.length; i++) {
			h ^= text.charCodeAt(i);
			h = Math.imul(h, 16777619);
		}
		return h >>> 0;
	}

	function hashWord(word) {
		if (typeof window.getHueFromToken === "function") {
			try {
				var hue = window.getHueFromToken(word);
				if (isFinite(hue)) return ((hue % 360) + 360) % 360;
			} catch (e) { /* fall through */ }
		}
		return hashText(word) % 360;
	}

	function display(value) {
		if (typeof window.displayToken === "function") {
			try { return window.displayToken(value); } catch (e) { /* ignore */ }
		}
		return String(value == null ? "" : value).replace(/\s/g, "␣");
	}

	function esc(value) {
		return String(value == null ? "" : value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&#39;");
	}

	function cssVar(name, fallback) {
		var value = getComputedStyle(document.documentElement).getPropertyValue(name);
		return value ? value.trim() : fallback;
	}

	function palette() {
		var dark = document.documentElement.getAttribute("data-theme") === "dark" ||
			document.documentElement.classList.contains("dark");
		return {
			dark: dark,
			paper: cssVar("--tm-paper", cssVar("--mn-bg", dark ? "#071a22" : "#ffffff")),
			paper2: cssVar("--tm-paper-2", cssVar("--mn-bg-subtle", dark ? "#0a222c" : "#f8fafc")),
			ink: cssVar("--tm-ink", cssVar("--mn-text", dark ? "#e9f2ee" : "#0f172a")),
			muted: cssVar("--tm-muted", cssVar("--mn-text-muted", dark ? "#9db5b5" : "#627476")),
			line: cssVar("--tm-line", dark ? "rgba(238,247,244,.18)" : "rgba(0,75,111,.16)"),
			blue: cssVar("--tm-blue", "#1275ac"),
			sky: cssVar("--tm-sky", "#5c9baf"),
			green: cssVar("--tm-green", "#63a44b"),
			lime: cssVar("--tm-lime", "#869b55"),
			gold: cssVar("--tm-gold", "#9f9700"),
			lilac: cssVar("--tm-coral", "#9185be"),
			teal: cssVar("--tm-petrol-mid", "#009299")
		};
	}

	function tokenColor(index, total, alpha) {
		var rgb = null;
		if (typeof window.getPositionColor === "function") {
			try { rgb = window.getPositionColor(index, Math.max(0, total - 1), "rgb"); } catch (e) { rgb = null; }
		}
		if (!rgb) {
			var hue = total > 1 ? 195 + (index / (total - 1)) * 110 : 205;
			rgb = "hsl(" + hue.toFixed(1) + ", 58%, 48%)";
		}
		if (alpha == null || alpha >= 1) return rgb;
		var m = /^rgb\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\)$/.exec(rgb);
		if (m) return "rgba(" + m[1] + "," + m[2] + "," + m[3] + "," + alpha + ")";
		return rgb;
	}

	function cellFill(hue, dark, alpha) {
		var light = dark ? 38 : 68;
		var light2 = dark ? 30 : 78;
		return "hsla(" + hue.toFixed(1) + ", 56%, " + light + "%, " + alpha + ")";
	}

	/* ── geometry ─────────────────────────────────────────────── */

	function readData() {
		var trace = Array.isArray(window.__tmLayerTrace) ? window.__tmLayerTrace : [];
		if (!trace.length) return null;
		var tokens = (trace[0].tokenStrings || []).slice();
		var first = trace[0].h_in && trace[0].h_in[0];
		if (!tokens.length || !first) return null;
		var d = first.length;
		if (d < 2) return null;
		var space = window.persistentEmbeddingSpace || {};
		var words = Object.keys(space);
		var anchors = [];
		for (var w = 0; w < words.length; w++) {
			var full = space[words[w]];
			if (!Array.isArray(full) || full.length < d) continue;
			anchors.push({
				word: words[w],
				label: display(words[w]),
				full: full.slice(),
				vec: full.slice(0, d),
				hue: hashWord(words[w])
			});
		}
		var L = trace.length;
		var paths = [];
		for (var t = 0; t < tokens.length; t++) {
			var path = [];
			path.push(((trace[0].h_in[t] || [])).slice(0, d));
			for (var l = 0; l < L; l++) {
				var tr = trace[l];
				path.push(((tr.h_out && tr.h_out[t]) || trace[0].h_in[t] || []).slice(0, d));
			}
			paths.push(path);
		}
		var cfg = {};
		if (typeof window.getTransformerConfig === "function") {
			try { cfg = window.getTransformerConfig() || {}; } catch (e) { cfg = {}; }
		}
		return {
			trace: trace,
			ffn: Array.isArray(window.__tmFFNTrace) ? window.__tmFFNTrace : [],
			tokens: tokens,
			d: d,
			L: L,
			anchors: anchors,
			paths: paths,
			cfg: cfg,
			temperature: Math.max(0.05, parseFloat(cfg.temperature) || 1),
			version: window.__tmTraceVersion || 0
		};
	}

	function pointAt(data, tokenIndex, layerIndex) {
		var path = data.paths[tokenIndex] || [];
		var idx = clamp(layerIndex, 0, path.length - 1);
		return (path[idx] || []).slice(0, data.d);
	}

	function allPoints(data, dims) {
		var pts = [];
		for (var a = 0; a < data.anchors.length; a++) pts.push(data.anchors[a].vec.slice(0, dims));
		for (var t = 0; t < data.paths.length; t++) {
			for (var l = 0; l < data.paths[t].length; l++) pts.push(data.paths[t][l].slice(0, dims));
		}
		return pts;
	}

	function fitBounds(points, dims) {
		var min = new Array(dims).fill(Infinity);
		var max = new Array(dims).fill(-Infinity);
		for (var p = 0; p < points.length; p++) {
			for (var k = 0; k < dims; k++) {
				var v = points[p][k];
				if (!isFinite(v)) continue;
				if (v < min[k]) min[k] = v;
				if (v > max[k]) max[k] = v;
			}
		}
		for (var z = 0; z < dims; z++) {
			if (!isFinite(min[z])) { min[z] = -1; max[z] = 1; }
			if (max[z] - min[z] < 1e-6) { min[z] -= 0.25; max[z] += 0.25; }
		}
		if (dims === 3) {
			var span = 0.5;
			for (var q = 0; q < 3; q++) span = Math.max(span, max[q] - min[q]);
			span *= 1.22;
			for (var r = 0; r < 3; r++) {
				var mid = (min[r] + max[r]) / 2;
				min[r] = mid - span / 2;
				max[r] = mid + span / 2;
			}
		} else {
			for (var m = 0; m < 2; m++) {
				var pad = (max[m] - min[m]) * 0.12;
				min[m] -= pad;
				max[m] += pad;
			}
		}
		return { min: min, max: max, dims: dims };
	}

	function normalizeBounds(bounds) {
		if (!bounds) return null;
		var min = bounds.min || [bounds.minX, bounds.minY];
		var max = bounds.max || [bounds.maxX, bounds.maxY];
		return { min: [Number(min[0]), Number(min[1])], max: [Number(max[0]), Number(max[1])], dims: 2 };
	}

	function clipPolygon(poly, a, b, c) {
		var out = [];
		var eps = 1e-9;
		if (!poly.length) return out;
		for (var i = 0; i < poly.length; i++) {
			var p0 = poly[i];
			var p1 = poly[(i + 1) % poly.length];
			var f0 = a * p0[0] + b * p0[1] - c;
			var f1 = a * p1[0] + b * p1[1] - c;
			var in0 = f0 <= eps;
			var in1 = f1 <= eps;
			if (in0 && in1) out.push(p1);
			else if (in0 && !in1) {
				var t = f0 / (f0 - f1);
				out.push([p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])]);
			} else if (!in0 && in1) {
				var t2 = f0 / (f0 - f1);
				out.push([p0[0] + t2 * (p1[0] - p0[0]), p0[1] + t2 * (p1[1] - p0[1])]);
				out.push(p1);
			}
		}
		return out;
	}

	function vec3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
	function vec3Cross(a, b) {
		return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	}
	function vec3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
	function vec3Norm(v) { return Math.sqrt(vec3Dot(v, v)); }
	function vec3Unit(v) {
		var n = vec3Norm(v) || 1;
		return [v[0] / n, v[1] / n, v[2] / n];
	}

	function dedupe3(points, eps) {
		var out = [];
		for (var i = 0; i < points.length; i++) {
			var p = points[i];
			var dup = false;
			for (var j = 0; j < out.length; j++) {
				if (Math.abs(out[j][0] - p[0]) < eps && Math.abs(out[j][1] - p[1]) < eps && Math.abs(out[j][2] - p[2]) < eps) {
					dup = true;
					break;
				}
			}
			if (!dup) out.push(p);
		}
		return out;
	}

	function cleanFace(face) {
		var out = [];
		for (var i = 0; i < face.length; i++) {
			var p = face[i];
			var prev = out[out.length - 1];
			if (prev && Math.abs(prev[0] - p[0]) < 1e-7 && Math.abs(prev[1] - p[1]) < 1e-7 && Math.abs(prev[2] - p[2]) < 1e-7) continue;
			out.push(p);
		}
		if (out.length > 1) {
			var first = out[0], last = out[out.length - 1];
			if (Math.abs(first[0] - last[0]) < 1e-7 && Math.abs(first[1] - last[1]) < 1e-7 && Math.abs(first[2] - last[2]) < 1e-7) out.pop();
		}
		return out;
	}

	function clipPolyhedron(faces, a, b, c, d) {
		var eps = 1e-8;
		var outFaces = [];
		var capPts = [];
		for (var fi = 0; fi < faces.length; fi++) {
			var face = faces[fi];
			var out = [];
			var n = face.length;
			for (var i = 0; i < n; i++) {
				var p0 = face[i];
				var p1 = face[(i + 1) % n];
				var f0 = a * p0[0] + b * p0[1] + c * p0[2] - d;
				var f1 = a * p1[0] + b * p1[1] + c * p1[2] - d;
				var in0 = f0 <= eps;
				var in1 = f1 <= eps;
				if (in0 && in1) {
					out.push(p1);
				} else if (in0 && !in1) {
					var t = f0 / (f0 - f1);
					var q = [p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1]), p0[2] + t * (p1[2] - p0[2])];
					out.push(q);
					capPts.push(q);
				} else if (!in0 && in1) {
					var t2 = f0 / (f0 - f1);
					var q2 = [p0[0] + t2 * (p1[0] - p0[0]), p0[1] + t2 * (p1[1] - p0[1]), p0[2] + t2 * (p1[2] - p0[2])];
					out.push(q2);
					out.push(p1);
					capPts.push(q2);
				}
			}
			out = cleanFace(out);
			if (out.length >= 3) outFaces.push(out);
		}
		capPts = dedupe3(capPts, 1e-6);
		if (capPts.length >= 3) {
			var cx = 0, cy = 0, cz = 0;
			for (var ci = 0; ci < capPts.length; ci++) {
				cx += capPts[ci][0]; cy += capPts[ci][1]; cz += capPts[ci][2];
			}
			cx /= capPts.length; cy /= capPts.length; cz /= capPts.length;
			var normal = vec3Unit([a, b, c]);
			var axis = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
			var u = vec3Unit(vec3Cross(normal, axis));
			var v = vec3Cross(normal, u);
			capPts.sort(function (p, q) {
				var dp = vec3Dot([p[0] - cx, p[1] - cy, p[2] - cz], v);
				var dq = vec3Dot([q[0] - cx, q[1] - cy, q[2] - cz], v);
				var up = vec3Dot([p[0] - cx, p[1] - cy, p[2] - cz], u);
				var uq = vec3Dot([q[0] - cx, q[1] - cy, q[2] - cz], u);
				return Math.atan2(dp, up) - Math.atan2(dq, uq);
			});
			var cap = cleanFace(capPts);
			if (cap.length >= 3) outFaces.push(cap);
		}
		return outFaces;
	}

	function computeVoronoiCells3D(seeds, bounds) {
		if (!seeds || !seeds.length) return [];
		var B = bounds;
		var minX = B.min[0], maxX = B.max[0];
		var minY = B.min[1], maxY = B.max[1];
		var minZ = B.min[2], maxZ = B.max[2];
		var box = [
			[[minX, minY, minZ], [minX, minY, maxZ], [minX, maxY, maxZ], [minX, maxY, minZ]],
			[[maxX, minY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], [maxX, minY, maxZ]],
			[[minX, minY, minZ], [maxX, minY, minZ], [maxX, minY, maxZ], [minX, minY, maxZ]],
			[[minX, maxY, minZ], [minX, maxY, maxZ], [maxX, maxY, maxZ], [maxX, maxY, minZ]],
			[[minX, minY, minZ], [minX, maxY, minZ], [maxX, maxY, minZ], [maxX, minY, minZ]],
			[[minX, minY, maxZ], [maxX, minY, maxZ], [maxX, maxY, maxZ], [minX, maxY, maxZ]]
		];
		var anchors = seeds.map(function (seed) { return seedCoords(seed); });
		var cells = [];
		for (var i = 0; i < anchors.length; i++) {
			var xi = anchors[i][0] || 0, yi = anchors[i][1] || 0, zi = anchors[i][2] || 0;
			var poly = box;
			for (var j = 0; j < anchors.length && poly.length; j++) {
				if (i === j) continue;
				var xj = anchors[j][0] || 0, yj = anchors[j][1] || 0, zj = anchors[j][2] || 0;
				var a = 2 * (xj - xi);
				var b = 2 * (yj - yi);
				var c = 2 * (zj - zi);
				var d = xj * xj + yj * yj + zj * zj - xi * xi - yi * yi - zi * zi;
				if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 1e-12) continue;
				poly = clipPolyhedron(poly, a, b, c, d);
			}
			cells.push({
				index: i,
				word: seedWord(seeds[i], i),
				seed: [xi, yi, zi],
				faces: poly,
				empty: poly.length === 0
			});
		}
		return cells;
	}

	function meshFromFaces(faces, center) {
		var xs = [], ys = [], zs = [], ii = [], jj = [], kk = [];
		var vertexMap = {};
		var tol = 1e-5;
		function keyOf(p) {
			return Math.round(p[0] / tol) + "|" + Math.round(p[1] / tol) + "|" + Math.round(p[2] / tol);
		}
		function addVertex(p) {
			var key = keyOf(p);
			if (vertexMap[key] != null) return vertexMap[key];
			var idx = xs.length;
			xs.push(p[0]); ys.push(p[1]); zs.push(p[2]);
			vertexMap[key] = idx;
			return idx;
		}
		for (var f = 0; f < faces.length; f++) {
			var face = faces[f];
			if (face.length < 3) continue;
			var p0 = face[0], p1 = face[1], p2 = face[2];
			var normal = vec3Cross(vec3Sub(p1, p0), vec3Sub(p2, p0));
			if (vec3Norm(normal) < 1e-12) continue;
			var cx = 0, cy = 0, cz = 0;
			for (var c = 0; c < face.length; c++) { cx += face[c][0]; cy += face[c][1]; cz += face[c][2]; }
			cx /= face.length; cy /= face.length; cz /= face.length;
			if (vec3Dot(normal, [cx - center[0], cy - center[1], cz - center[2]]) < 0) face = face.slice().reverse();
			var ids = face.map(addVertex);
			for (var t = 1; t < ids.length - 1; t++) {
				ii.push(ids[0]); jj.push(ids[t]); kk.push(ids[t + 1]);
			}
		}
		return { x: xs, y: ys, z: zs, i: ii, j: jj, k: kk };
	}

	function seedCoords(seed) {
		if (Array.isArray(seed)) return seed;
		if (seed && Array.isArray(seed.full)) return seed.full;
		if (seed && Array.isArray(seed.vec)) return seed.vec;
		if (seed && Array.isArray(seed.coords)) return seed.coords;
		return [];
	}

	function seedWord(seed, index) {
		if (seed && typeof seed === "object" && !Array.isArray(seed)) {
			if (seed.word != null) return String(seed.word);
			if (seed.label != null) return String(seed.label);
		}
		return String(index);
	}

	/* 2D Voronoi cells of the embeddings: every point belongs to the
	   nearest anchor in the selected pair of dimensions. */
	function computeVoronoiCells2D(seeds, bounds) {
		var B = normalizeBounds(bounds);
		if (!B || !seeds || !seeds.length) return [];
		var start = [[B.min[0], B.min[1]], [B.max[0], B.min[1]], [B.max[0], B.max[1]], [B.min[0], B.max[1]]];
		var anchors = seeds.map(function (seed) { return seedCoords(seed); });
		var cells = [];
		for (var i = 0; i < anchors.length; i++) {
			var xi = anchors[i][0] || 0, yi = anchors[i][1] || 0;
			var poly = start.map(function (c) { return c.slice(); });
			for (var j = 0; j < anchors.length && poly.length >= 3; j++) {
				if (i === j) continue;
				var xj = anchors[j][0] || 0, yj = anchors[j][1] || 0;
				var a = xj - xi;
				var b = yj - yi;
				if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) continue;
				var c = (xj * xj + yj * yj - xi * xi - yi * yi) / 2;
				poly = clipPolygon(poly, a, b, c);
			}
			cells.push({
				index: i,
				word: seedWord(seeds[i], i),
				seed: [xi, yi],
				polygon: poly,
				empty: poly.length < 3
			});
		}
		return cells;
	}

	function computeVoronoiCells(seeds, bounds) {
		return computeVoronoiCells2D(seeds, bounds);
	}

	function computeLogitScores(point, anchors, temperature) {
		var T = Math.max(0.05, Number(temperature) || 1);
		var rows = (anchors || []).map(function (a, i) {
			var vec = Array.isArray(a) ? a : (a.full || a.vec || []);
			return { word: seedWord(a, i), logit: dot(vec, point) };
		});
		if (!rows.length) return [];
		var max = -Infinity;
		for (var i = 0; i < rows.length; i++) if (rows[i].logit > max) max = rows[i].logit;
		var sum = 0;
		for (var j = 0; j < rows.length; j++) {
			rows[j].exp = Math.exp((rows[j].logit - max) / T);
			sum += rows[j].exp;
		}
		for (var k = 0; k < rows.length; k++) rows[k].prob = rows[k].exp / (sum || 1);
		rows.sort(function (x, y) { return y.prob - x.prob; });
		return rows;
	}

	function mapper(width, height, bounds, pad) {
		var minX = bounds.min[0], maxX = bounds.max[0];
		var minY = bounds.min[1], maxY = bounds.max[1];
		var spanX = Math.max(1e-6, maxX - minX);
		var spanY = Math.max(1e-6, maxY - minY);
		var p = pad == null ? 24 : pad;
		var scale = Math.min((width - p * 2) / spanX, (height - p * 2) / spanY);
		var cx = (minX + maxX) / 2;
		var cy = (minY + maxY) / 2;
		return {
			scale: scale,
			toPx: function (x, y) {
				return [width / 2 + (x - cx) * scale, height / 2 - (y - cy) * scale];
			},
			toData: function (px, py) {
				return [cx + (px - width / 2) / scale, cy - (py - height / 2) / scale];
			}
		};
	}

	function setupCanvas(canvas, draw) {
		if (!canvas) return null;
		var ctx = canvas.getContext("2d");
		var raf = 0;
		function paint() {
			raf = 0;
			var rect = canvas.getBoundingClientRect();
			if (!rect.width || !rect.height) return;
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
				canvas.width = Math.round(rect.width * dpr);
				canvas.height = Math.round(rect.height * dpr);
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			draw(ctx, rect.width, rect.height);
		}
		function request() {
			if (raf) return;
			raf = requestAnimationFrame(paint);
		}
		if (window.ResizeObserver) new ResizeObserver(request).observe(canvas);
		else window.addEventListener("resize", request);
		request();
		return { request: request, paint: paint };
	}

	function pathPolygon(ctx, pts) {
		ctx.beginPath();
		ctx.moveTo(pts[0][0], pts[0][1]);
		for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
		ctx.closePath();
	}

	function drawPill(ctx, text, x, y, bg, fg, size) {
		size = size || 10;
		ctx.font = "600 " + size + "px Barlow, 'Open Sans', system-ui, sans-serif";
		var w = ctx.measureText(text).width;
		var h = size + 5;
		var rx = x - w / 2 - 4;
		var ry = y - h / 2;
		ctx.globalAlpha = 0.88;
		ctx.fillStyle = bg;
		if (ctx.roundRect) {
			ctx.beginPath();
			ctx.roundRect(rx, ry, w + 8, h, 4);
			ctx.fill();
		} else {
			ctx.fillRect(rx, ry, w + 8, h);
		}
		ctx.globalAlpha = 1;
		ctx.fillStyle = fg;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(text, x, y + 0.5);
		ctx.textBaseline = "alphabetic";
	}

	function paintCells(ctx, w, h, cells, bounds, pal, opts) {
		opts = opts || {};
		var map = mapper(w, h, bounds, opts.pad == null ? 24 : opts.pad);
		var highlight = opts.highlightWord;
		for (var c = 0; c < cells.length; c++) {
			var cell = cells[c];
			if (!cell.polygon || cell.polygon.length < 3) continue;
			var pts = cell.polygon.map(function (pt) { return map.toPx(pt[0], pt[1]); });
			var seed = map.toPx(cell.seed[0], cell.seed[1]);
			var maxR = 0;
			for (var p = 0; p < pts.length; p++) maxR = Math.max(maxR, Math.hypot(pts[p][0] - seed[0], pts[p][1] - seed[1]));
			maxR = Math.max(maxR, 18);
			var hue = opts.hueFor ? opts.hueFor(cell.word) : hashWord(cell.word);
			var grad = ctx.createRadialGradient(seed[0], seed[1], 2, seed[0], seed[1], maxR);
			grad.addColorStop(0, cellFill(hue, pal.dark, opts.fillAlpha ? opts.fillAlpha * 1.25 : 0.62));
			grad.addColorStop(0.72, cellFill(hue, pal.dark, opts.fillAlpha ? opts.fillAlpha * 0.85 : 0.38));
			grad.addColorStop(1, cellFill(hue, pal.dark, pal.dark ? 0.18 : 0.2));
			pathPolygon(ctx, pts);
			ctx.fillStyle = grad;
			ctx.fill();
			ctx.strokeStyle = pal.dark ? "rgba(238,247,244,0.26)" : "rgba(0,75,111,0.20)";
			ctx.lineWidth = 1;
			ctx.stroke();
			if (highlight && cell.word === highlight) {
				pathPolygon(ctx, pts);
				ctx.strokeStyle = pal.gold;
				ctx.lineWidth = 2.4;
				ctx.stroke();
			}
		}
		return map;
	}

	/* ── page state ───────────────────────────────────────────── */

	var state = {
		ready: false,
		node: null,
		data: null,
		selectedToken: null,
		highlightWord: null,
		layer: null,
		dims: 0,
		viewDims: 0,
		dimX: 0,
		dimY: 1,
		dimZ: 2,
		lastModelD: 0,
		rawBusy: null,
		_raw3dToken: 0,
		_raw3dReady: false,
		_raw3dShowLoading: false,
		showTrails: true,
		showLabels: true,
		hover: null,
		source: "both",
		diffOnly: false,
		projectionMode: "voronoi2d",
		bubbles: null,
		_bubbleKey: "",
		residualHover: null,
		residualMeta: null,
		residualDisplays: {},
		raw2dDisplay: null,
		layerHover: {},
		boundsCache: {},
		lastRefresh: 0,
		refreshPending: false,
		visible: true,
		platforms: {},
		music: {
			ctx: null,
			source: null,
			request: 0,
			playing: null,
			raf: 0,
			status: "idle",
			lastMeta: null
		}
	};

	function styleVisible(el) {
		if (!el) return false;
		var r = el.getBoundingClientRect();
		if (r.width < 2 || r.height < 2) return false;
		return r.bottom > -240 && r.top < (window.innerHeight || 1000) + 240;
	}

	function isResidualVisible() {
		var res = byId("tm-residual-music");
		return !!(res && styleVisible(res));
	}

	function isAnyVisible() {
		if (state.node && styleVisible(state.node)) return true;
		return isResidualVisible();
	}

	function boundsForPoints(points, dims, cacheKey) {
		var cached = cacheKey != null ? state.boundsCache[cacheKey] : null;
		var fresh = fitBounds(points, dims);
		if (window.isTraining && cached) {
			var merged = {
				min: [],
				max: [],
				dims: dims
			};
			for (var k = 0; k < dims; k++) {
				merged.min[k] = Math.min(cached.min[k], fresh.min[k]);
				merged.max[k] = Math.max(cached.max[k], fresh.max[k]);
			}
			if (dims === 3) {
				var span = 0.5;
				for (var i = 0; i < 3; i++) span = Math.max(span, merged.max[i] - merged.min[i]);
				span *= 1.22;
				for (var j = 0; j < 3; j++) {
					var mid = (merged.min[j] + merged.max[j]) / 2;
					merged.min[j] = mid - span / 2;
					merged.max[j] = mid + span / 2;
				}
			}
			if (cacheKey != null) state.boundsCache[cacheKey] = merged;
			return merged;
		}
		if (!window.isTraining || !cached) {
			if (cacheKey != null) state.boundsCache[cacheKey] = fresh;
		}
		return cacheKey != null ? (state.boundsCache[cacheKey] || fresh) : fresh;
	}

	function boundsFor(data, dims) {
		return boundsForPoints(allPoints(data, dims), dims, dims);
	}

	function boundsForPair(data, ix, iy) {
		var pts = [];
		for (var a = 0; a < data.anchors.length; a++) {
			pts.push([data.anchors[a].full[ix] || 0, data.anchors[a].full[iy] || 0]);
		}
		for (var t = 0; t < data.paths.length; t++) {
			for (var l = 0; l < data.paths[t].length; l++) {
				pts.push([data.paths[t][l][ix] || 0, data.paths[t][l][iy] || 0]);
			}
		}
		return boundsForPoints(pts, 2, "pair|" + ix + "|" + iy);
	}

	function boundsForTriple(data, ix, iy, iz) {
		var pts = [];
		for (var a = 0; a < data.anchors.length; a++) {
			pts.push([data.anchors[a].full[ix] || 0, data.anchors[a].full[iy] || 0, data.anchors[a].full[iz] || 0]);
		}
		for (var t = 0; t < data.paths.length; t++) {
			for (var l = 0; l < data.paths[t].length; l++) {
				pts.push([data.paths[t][l][ix] || 0, data.paths[t][l][iy] || 0, data.paths[t][l][iz] || 0]);
			}
		}
		return boundsForPoints(pts, 3, "triple|" + ix + "|" + iy + "|" + iz);
	}

	function projectedAnchors(data, ix, iy, iz) {
		var dims = iz == null ? [ix, iy] : [ix, iy, iz];
		return data.anchors.map(function (a) {
			return {
				word: a.word,
				label: a.label,
				hue: a.hue,
				full: dims.map(function (k) { return a.full[k] || 0; })
			};
		});
	}

	function projectedPaths(data, ix, iy, iz) {
		var dims = iz == null ? [ix, iy] : [ix, iy, iz];
		return data.paths.map(function (path) {
			return path.map(function (p) {
				return dims.map(function (k) { return p[k] || 0; });
			});
		});
	}

	function normalizeProjectionDims(data) {
		if (!data || data.d < 2) return;
		var d = data.d;
		state.dimX = clamp(state.dimX, 0, d - 1);
		state.dimY = clamp(state.dimY, 0, d - 1);
		state.dimZ = clamp(state.dimZ, 0, d - 1);
		if (state.dimY === state.dimX) state.dimY = (state.dimX + 1) % d;
		if (state.viewDims === 3 && d >= 3 && (state.dimZ === state.dimX || state.dimZ === state.dimY)) {
			for (var k = 0; k < d; k++) {
				if (k !== state.dimX && k !== state.dimY) { state.dimZ = k; break; }
			}
		}
	}

	function ensureSelected(data) {
		if (state.selectedToken == null || state.selectedToken >= data.tokens.length || state.selectedToken < 0) {
			state.selectedToken = Math.max(0, data.tokens.length - 1);
		}
		if (state.layer == null || state.layer > data.L || state.layer < 0) {
			state.layer = data.L;
		}
	}

	function renderLegend(data) {
		var host = byId("tm-raw-legend");
		if (!host) return;
		var html = '<div class="tm-raw-legend-title">' + (DE() ? "Vokabular-Zellen" : "Vocabulary cells") + '</div>';
		data.anchors.forEach(function (a, i) {
			var selected = state.highlightWord === a.word ? " is-active" : "";
			html += '<button type="button" class="tm-raw-legend-chip' + selected + '" data-word="' + esc(a.word) + '"' +
				' style="--tm-chip-hue:' + a.hue.toFixed(1) + '">' +
				'<i aria-hidden="true"></i><span>' + esc(a.label) + '</span></button>';
		});
		host.innerHTML = html;
		host.querySelectorAll(".tm-raw-legend-chip").forEach(function (btn) {
			btn.addEventListener("click", function () {
				var word = btn.getAttribute("data-word");
				state.highlightWord = state.highlightWord === word ? null : word;
				var tokenIdx = state.data ? state.data.tokens.indexOf(word) : -1;
				if (tokenIdx >= 0) selectToken(tokenIdx, false);
				scheduleRefresh(true);
			});
		});
	}

	function formatCoord(v) {
		return (Number(v) || 0).toFixed(3);
	}

	function formatVector(vec, maxN) {
		var n = Math.min(vec.length, maxN || 12);
		var parts = [];
		for (var i = 0; i < n; i++) parts.push(formatCoord(vec[i]));
		if (vec.length > n) parts.push("…");
		return "[" + parts.join(", ") + "]";
	}

	function layerName(layer) {
		if (layer === 0) return DE() ? "Einbettung + Position (h₀)" : "embedding + position (h₀)";
		return (DE() ? "Schicht " : "layer ") + layer;
	}

	function updateReadout(data) {
		var host = byId("tm-raw-readout");
		if (!host || !data) return;
		var tokenIdx = state.selectedToken;
		var layer = clamp(state.layer, 0, data.L);
		var point = pointAt(data, tokenIdx, layer);
		var top = computeLogitScores(point, data.anchors, data.temperature).slice(0, 3);
		var label = display(data.tokens[tokenIdx]);
		var html = '';
		html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Token" : "token") + '</span><b>' + esc(label) + '</b></div>';
		html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Zustand" : "state") + '</span><b>' + esc(layerName(layer)) + '</b></div>';
		html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Rohwerte" : "raw") + '</span><code>' + esc(formatVector(point, 12)) + '</code></div>';
		if (layer > 0) {
			var prev = pointAt(data, tokenIdx, layer - 1);
			var deltaNorm = vecSub(point, prev);
			html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Update Δh" : "update Δh") + '</span><b>‖Δh‖ = ' + deltaNorm.toFixed(3) + '</b></div>';
		}
		if (top.length) {
			html += '<div class="tm-raw-top"><div class="tm-raw-top-title">' + (DE() ? "Modell-Logits von hier" : "model logits from here") + '</div>';
			top.forEach(function (row) {
				var pct = Math.round(row.prob * 100);
				html += '<div class="tm-raw-top-row"><span>' + esc(display(row.word)) + '</span><i><b style="width:' + pct + '%"></b></i><em>' + pct + '%</em></div>';
			});
			html += '</div>';
		}
		if (state.hover) {
			var hp = state.hover.point;
			var ix = state.hover.ix != null ? state.hover.ix : clamp(state.dimX, 0, data.d - 1);
			var iy = state.hover.iy != null ? state.hover.iy : clamp(state.dimY, 0, data.d - 1);
			var nearest = null, nearestDist = Infinity;
			data.anchors.forEach(function (a) {
				var dx = (a.full[ix] || 0) - hp[0];
				var dy = (a.full[iy] || 0) - hp[1];
				var dist = Math.sqrt(dx * dx + dy * dy);
				if (dist < nearestDist) { nearestDist = dist; nearest = a; }
			});
			html += '<div class="tm-raw-hover-card" id="tm-raw-hover-readout">';
			html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Zeiger" : "pointer") + '</span><code>d' + ix + '=' + formatCoord(hp[0]) + ', d' + iy + '=' + formatCoord(hp[1]) + '</code></div>';
			html += '<div class="tm-raw-readout-row"><span>' + (DE() ? "Nächster Anker" : "nearest anchor") + '</span><b>' + esc(display(nearest ? nearest.word : "")) + '</b><small>Δ ' + formatCoord(nearestDist) + '</small></div>';
			html += '</div>';
		}
		host.innerHTML = html;
	}

	function renderSpaceHeader(data) {
		var badge = byId("tm-raw-mode-badge");
		var title = byId("tm-raw-title");
		var spaceLabel = byId("tm-raw-space-label");
		var dims = data.d;
		var view = state.viewDims || (dims >= 3 ? 3 : 2);
		var layer = clamp(state.layer, 0, data.L);
		var epochLabel = (window.lossHistory || []).length
			? (DE() ? " · Epoche " : " · epoch ") + window.lossHistory.length
			: (DE() ? " · untrainiert" : " · untrained");
		var ix = clamp(state.dimX, 0, Math.max(0, dims - 1));
		var iy = clamp(state.dimY, 0, Math.max(0, dims - 1));
		var iz = clamp(state.dimZ, 0, Math.max(0, dims - 1));
		if (view === 2) {
			if (badge) badge.textContent = DE() ? "2D-Voronoi · Embeddings" : "2D Voronoi · embeddings";
			if (title) title.textContent = DE() ? "Voronoi-Zellen der Embeddings" : "Voronoi cells of the embeddings";
			if (spaceLabel) spaceLabel.textContent = "d_model=" + dims + " · d" + ix + " × d" + iy + " · " + layerName(layer) + epochLabel;
		} else {
			if (badge) badge.textContent = DE() ? "3D-Voronoi · Blasen" : "3D Voronoi · bubbles";
			if (title) title.textContent = DE() ? "3D-Voronoi-Blasen der Embeddings" : "3D Voronoi bubbles of the embeddings";
			if (spaceLabel) spaceLabel.textContent = "d_model=" + dims + " · d" + ix + " × d" + iy + " × d" + iz + " · " + layerName(layer) + epochLabel;
		}
	}

	function renderRaw2D(data) {
		var canvas = byId("tm-raw-canvas-2d");
		if (!canvas) return;
		state._raw3dToken = (state._raw3dToken || 0) + 1;
		hide3DLoading();
		if (!state.platforms.main2d) {
			state.platforms.main2d = setupCanvas(canvas, function (ctx, w, h) {
				var d = state.data;
				if (!d || d.d < 2) return;
				var pal = palette();
				var ix = clamp(state.dimX, 0, d.d - 1);
				var iy = clamp(state.dimY, 0, d.d - 1);
				if (iy === ix) iy = (ix + 1) % d.d;
				var bounds = boundsForPair(d, ix, iy);
				var disp2 = state.raw2dDisplay;
				var A = disp2 && disp2.anchors.length === d.anchors.length
					? disp2.anchors
					: d.anchors.map(function (a) { return [a.vec[0], a.vec[1]]; });
				var P = disp2 && disp2.paths.length === d.paths.length
					? disp2.paths
					: d.paths.map(function (path) { return path.map(function (q) { return [q[0], q[1]]; }); });
				var seeds = d.anchors.map(function (a, i) {
					return { word: a.word, full: [A[i][0], A[i][1]], hue: a.hue };
				});
				var cells = computeVoronoiCells2D(seeds, bounds);
				state.cells = cells;
				ctx.clearRect(0, 0, w, h);
				var map = paintCells(ctx, w, h, cells, bounds, pal, {
					highlightWord: state.highlightWord,
					hueFor: function (word) { return hashWord(word); }
				});
				d.anchors.forEach(function (a, ai) {
					var p = map.toPx(A[ai][0], A[ai][1]);
					ctx.beginPath();
					ctx.arc(p[0], p[1], 3.4, 0, Math.PI * 2);
					ctx.fillStyle = pal.paper;
					ctx.fill();
					ctx.strokeStyle = "hsl(" + a.hue.toFixed(1) + ", 62%, " + (pal.dark ? "62%" : "42%") + ")";
					ctx.lineWidth = 1.8;
					ctx.stroke();
					if (state.showLabels) drawPill(ctx, a.label, p[0], p[1] - 13, pal.paper, pal.ink, 9.5);
				});
				for (var t = 0; t < P.length; t++) {
					var path = P[t];
					var isSel = t === state.selectedToken;
					if (!state.showTrails && !isSel) continue;
					ctx.globalAlpha = isSel ? 0.96 : 0.24;
					ctx.strokeStyle = tokenColor(t, d.tokens.length, 1);
					ctx.lineWidth = isSel ? 2.6 : 1.3;
					ctx.beginPath();
					for (var l = 0; l < path.length; l++) {
						var pp = map.toPx(path[l][0], path[l][1]);
						if (l === 0) ctx.moveTo(pp[0], pp[1]);
						else ctx.lineTo(pp[0], pp[1]);
					}
					ctx.stroke();
					if (isSel) {
						for (var k = 0; k < path.length; k++) {
							var pk = map.toPx(path[k][0], path[k][1]);
							ctx.beginPath();
							ctx.arc(pk[0], pk[1], k === state.layer ? 4.8 : 2.6, 0, Math.PI * 2);
							ctx.fillStyle = k === state.layer ? tokenColor(t, d.tokens.length, 1) : pal.paper;
							ctx.fill();
							ctx.strokeStyle = tokenColor(t, d.tokens.length, 1);
							ctx.lineWidth = 1.5;
							ctx.stroke();
						}
					}
				}
				ctx.globalAlpha = 1;
				for (var ti = 0; ti < d.tokens.length; ti++) {
					var pathI = P[ti] || [];
					var idxL = clamp(state.layer, 0, pathI.length - 1);
					var pt = pathI[idxL] || [0, 0];
					var ps = map.toPx(pt[0], pt[1]);
					var sel = ti === state.selectedToken;
					ctx.save();
					if (sel) {
						ctx.shadowColor = tokenColor(ti, d.tokens.length, 0.75);
						ctx.shadowBlur = 12;
					}
					ctx.beginPath();
					ctx.arc(ps[0], ps[1], sel ? 6.4 : 4.2, 0, Math.PI * 2);
					ctx.fillStyle = tokenColor(ti, d.tokens.length, 1);
					ctx.fill();
					ctx.shadowBlur = 0;
					ctx.lineWidth = sel ? 2.2 : 1.5;
					ctx.strokeStyle = pal.paper;
					ctx.stroke();
					ctx.restore();
					if (state.showLabels || sel) {
						drawPill(ctx, display(d.tokens[ti]), ps[0], ps[1] + (sel ? 18 : 15), pal.paper, pal.ink, sel ? 10.5 : 9);
					}
				}
				if (state.hover) {
					var hp = map.toPx(state.hover.point[0], state.hover.point[1]);
					ctx.strokeStyle = pal.gold;
					ctx.lineWidth = 1.5;
					ctx.setLineDash([4, 3]);
					ctx.beginPath();
					ctx.moveTo(hp[0] - 10, hp[1]); ctx.lineTo(hp[0] + 10, hp[1]);
					ctx.moveTo(hp[0], hp[1] - 10); ctx.lineTo(hp[0], hp[1] + 10);
					ctx.stroke();
					ctx.setLineDash([]);
					ctx.beginPath();
					ctx.arc(hp[0], hp[1], 5, 0, Math.PI * 2);
					ctx.strokeStyle = pal.ink;
					ctx.stroke();
				}
				ctx.fillStyle = pal.muted;
				ctx.font = "600 9px Barlow, 'Open Sans', system-ui, sans-serif";
				ctx.textAlign = "left";
				ctx.fillText("d" + ix + " →", 12, h - 10);
				ctx.save();
				ctx.translate(14, h - 26);
				ctx.rotate(-Math.PI / 2);
				ctx.fillText("d" + iy + " →", 0, 0);
				ctx.restore();
			});
		}
		state.platforms.main2d.request();
	}

	function show3DLoading(text) {
		var el = byId("tm-raw-3d-loading");
		var label = byId("tm-raw-3d-loading-text");
		if (label) label.textContent = text || (DE() ? "Baue 3D-Voronoi-Blasen…" : "Building 3D Voronoi bubbles…");
		if (el) el.hidden = false;
	}

	function hide3DLoading() {
		var el = byId("tm-raw-3d-loading");
		if (el) el.hidden = true;
	}

	function renderRaw3D(data) {
		var host = byId("tm-raw-plot-3d");
		if (!host) return;
		var d = data.d;
		var ix = clamp(state.dimX, 0, d - 1);
		var iy = clamp(state.dimY, 0, d - 1);
		var iz = clamp(state.dimZ, 0, d - 1);
		if (iy === ix) iy = (ix + 1) % d;
		if (d >= 3 && (iz === ix || iz === iy)) {
			for (var k = 0; k < d; k++) {
				if (k !== ix && k !== iy) { iz = k; break; }
			}
		}
		state.dimX = ix; state.dimY = iy; state.dimZ = iz;
		var showLoading = !state._raw3dReady || state._raw3dShowLoading;
		state._raw3dShowLoading = false;
		var token = ++state._raw3dToken;
		var busyText = DE() ? "Baue 3D-Voronoi-Blasen…" : "Building 3D Voronoi bubbles…";
		if (showLoading) show3DLoading(busyText);
		if (!window.Plotly || typeof window.Plotly.react !== "function") {
			setTimeout(function () { scheduleRefresh(true); }, 350);
			return;
		}
		var pal = palette();
		var bounds = boundsForTriple(data, ix, iy, iz);
		var projAnchors = projectedAnchors(data, ix, iy, iz);
		var tracePaths = projectedPaths(data, ix, iy, iz);
		var traceAnchors = projAnchors.map(function (a) { return a.full; });
		var bubbleKey = [data.version || 0, d, ix, iy, iz, projAnchors.length].join("|");
		var bubbleCells = state._bubbleKey === bubbleKey && state.bubbles
			? state.bubbles
			: computeVoronoiCells3D(projAnchors, bounds);
		state.bubbles = bubbleCells;
		state._bubbleKey = bubbleKey;
		state._bubbleData = data;
		state.projectionMode = "voronoi3d";
		function coordText(p) {
			return "d" + ix + "=" + formatCoord(p[0]) + " · d" + iy + "=" + formatCoord(p[1]) + " · d" + iz + "=" + formatCoord(p[2]);
		}
		var traces = [];
		bubbleCells.forEach(function (cell) {
			if (cell.empty || !cell.faces.length) return;
			var mesh = meshFromFaces(cell.faces, cell.seed);
			if (!mesh.x.length || !mesh.i.length) return;
			var hue = hashWord(cell.word);
			var light = pal.dark ? 58 : 46;
			traces.push({
				type: "mesh3d",
				name: cell.word,
				x: mesh.x, y: mesh.y, z: mesh.z,
				i: mesh.i, j: mesh.j, k: mesh.k,
				color: "hsl(" + hue.toFixed(1) + ", 58%, " + light + "%)",
				opacity: 0.18,
				flatshading: true,
				lighting: { ambient: 0.85, diffuse: 0.3, specular: 0.04, roughness: 0.9 },
				hovertemplate: "<b>" + esc(display(cell.word)) + "</b> · Voronoi bubble<extra></extra>",
				showlegend: false,
				hoverinfo: "text"
			});
		});
		traces.push({
			type: "scatter3d",
			mode: "markers+text",
			name: "vocab",
			x: traceAnchors.map(function (p) { return p[0]; }),
			y: traceAnchors.map(function (p) { return p[1]; }),
			z: traceAnchors.map(function (p) { return p[2]; }),
			text: projAnchors.map(function (a) { return state.showLabels ? a.label : ""; }),
			textposition: "top center",
			textfont: { size: 9, color: pal.ink },
			marker: {
				size: 4.5,
				color: projAnchors.map(function (a) { return "hsl(" + a.hue.toFixed(1) + ", 62%, " + (pal.dark ? "62%" : "44%") + ")"; }),
				line: { color: pal.paper, width: 1 },
				opacity: 0.9
			},
			hovertemplate: projAnchors.map(function (a, ai) {
				return "<b>" + esc(a.label) + "</b><br>" + coordText(traceAnchors[ai]) + "<extra></extra>";
			}),
			showlegend: false
		});
		for (var t = 0; t < data.paths.length; t++) {
			var path = tracePaths[t];
			var sel = t === state.selectedToken;
			if (!state.showTrails && !sel) continue;
			traces.push({
				type: "scatter3d",
				mode: "lines",
				x: path.map(function (p) { return p[0]; }),
				y: path.map(function (p) { return p[1]; }),
				z: path.map(function (p) { return p[2]; }),
				line: { color: tokenColor(t, data.tokens.length, 1), width: sel ? 6 : 2 },
				opacity: sel ? 1 : 0.26,
				hoverinfo: "skip",
				showlegend: false
			});
		}
		var curX = [], curY = [], curZ = [], curColor = [], curSize = [], curText = [], curHover = [];
		for (var ti = 0; ti < data.tokens.length; ti++) {
			var p = tracePaths[ti][clamp(state.layer, 0, data.L)] || tracePaths[ti][0] || [0, 0, 0];
			var raw = pointAt(data, ti, state.layer);
			curX.push(p[0]); curY.push(p[1]); curZ.push(p[2]);
			curColor.push(tokenColor(ti, data.tokens.length, 1));
			curSize.push(ti === state.selectedToken ? 9 : 5.5);
			curText.push(state.showLabels || ti === state.selectedToken ? display(data.tokens[ti]) : "");
			var top = computeLogitScores(raw, data.anchors, data.temperature)[0];
			curHover.push("<b>" + esc(display(data.tokens[ti])) + "</b> · " + esc(layerName(state.layer)) +
				"<br>" + coordText(p) +
				"<br>top logit: " + esc(display(top ? top.word : "")) + " (" + Math.round((top ? top.prob : 0) * 100) + "%)");
		}
		traces.push({
			type: "scatter3d",
			mode: "markers+text",
			name: "tokens",
			x: curX, y: curY, z: curZ,
			text: curText,
			textposition: "top center",
			textfont: { size: 10, color: pal.ink },
			marker: { size: curSize, color: curColor, line: { color: pal.paper, width: 1.2 } },
			customdata: data.tokens.map(function (_, i) { return i; }),
			hovertemplate: curHover.map(function (h) { return h + "<extra></extra>"; }),
			showlegend: false
		});
		var selLayer = clamp(state.layer, 0, data.L);
		if (selLayer > 0) {
			var fromP = tracePaths[state.selectedToken][selLayer - 1] || tracePaths[state.selectedToken][0];
			var toP = tracePaths[state.selectedToken][selLayer] || fromP;
			var dx = toP[0] - fromP[0], dy = toP[1] - fromP[1], dz = toP[2] - fromP[2];
			var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
			traces.push({
				type: "cone",
				x: [toP[0]], y: [toP[1]], z: [toP[2]],
				u: [dx / len], v: [dy / len], w: [dz / len],
				sizemode: "absolute", sizeref: Math.max(0.08, (bounds.max[0] - bounds.min[0]) * 0.035),
				anchor: "tip",
				colorscale: [[0, pal.gold], [1, pal.gold]],
				showscale: false,
				hovertemplate: (DE() ? "Update aus " : "update from ") + esc(display(data.tokens[state.selectedToken])) + "<extra></extra>",
				name: "update",
				showlegend: false
			});
		}
		var layout = {
			uirevision: "tm-raw-3d",
			paper_bgcolor: "rgba(0,0,0,0)",
			plot_bgcolor: "rgba(0,0,0,0)",
			hoverlabel: { bgcolor: pal.paper, bordercolor: pal.line, font: { color: pal.ink, size: 12 } },
			title: { text: (DE() ? "3D-Voronoi-Blasen · rohe Embeddings" : "3D Voronoi bubbles · raw embeddings"), font: { size: 13, color: pal.ink } },
			showlegend: false,
			margin: { l: 0, r: 0, t: 38, b: 0 },
			scene: {
				aspectmode: "cube",
				dragmode: "turntable",
				xaxis: { title: { text: "Dim " + ix + " (d" + ix + ")" }, range: [bounds.min[0], bounds.max[0]], color: pal.muted, gridcolor: pal.line, zerolinecolor: pal.line },
				yaxis: { title: { text: "Dim " + iy + " (d" + iy + ")" }, range: [bounds.min[1], bounds.max[1]], color: pal.muted, gridcolor: pal.line, zerolinecolor: pal.line },
				zaxis: { title: { text: "Dim " + iz + " (d" + iz + ")" }, range: [bounds.min[2], bounds.max[2]], color: pal.muted, gridcolor: pal.line, zerolinecolor: pal.line },
				camera: { eye: { x: 1.55, y: 1.55, z: 1.15 } }
			}
		};
		var config = { responsive: true, displayModeBar: false };
		var finished = false;
		function finish3D() {
			if (finished || token !== state._raw3dToken) return;
			finished = true;
			state._raw3dReady = true;
			hide3DLoading();
			if (!window.isTraining && state.viewDims === 3) hideRawBusySoon(120);
		}
		var result = null;
		try {
			result = typeof window.tmPlotlyReactSafe === "function"
				? window.tmPlotlyReactSafe(host, traces, layout, config)
				: window.Plotly.react(host, traces, layout, config);
		} catch (e) {
			finish3D();
		}
		if (result && typeof result.then === "function") {
			result.then(function () { requestAnimationFrame(finish3D); }, finish3D);
		} else if (!finished) {
			requestAnimationFrame(function () { requestAnimationFrame(finish3D); });
		}
		setTimeout(finish3D, 5000);
		if (typeof host.on === "function" && !host._tmRawClickBound) {
			host._tmRawClickBound = true;
			host.on("plotly_click", function (ev) {
				var pt = ev && ev.points && ev.points[0];
				if (!pt) return;
				var idx = pt.customdata;
				if (typeof idx === "number" && isFinite(idx)) selectToken(idx, true);
			});
		}
	}

	function renderGridMode(data) {
		var grid = byId("tm-raw-grid");
		var canvas2d = byId("tm-raw-canvas-2d");
		var plot3d = byId("tm-raw-plot-3d");
		var dimSelect = byId("tm-raw-dimselect");
		var zLabel = byId("tm-raw-dim-z-label");
		var legend = byId("tm-raw-legend");
		var view = state.viewDims || (data.d >= 3 ? 3 : 2);
		var show3dDims = view === 3 && data.d > 3;
		var hint = byId("tm-raw-view-hint");
		if (hint) {
			hint.textContent = view === 2
				? (DE() ? "Zeiger zeigt den nächsten Anker; Token anklicken zum Auswählen." : "Hover to read the nearest anchor; click a token to select it.")
				: (DE() ? "Ziehen dreht, Scrollen zoomt; Token anklicken zum Auswählen." : "Drag to rotate, scroll to zoom; click a token to select it.");
		}
		if (grid) grid.hidden = false;
		if (view === 2) {
			if (canvas2d) canvas2d.hidden = false;
			if (plot3d) plot3d.hidden = true;
			if (dimSelect) dimSelect.hidden = false;
			if (zLabel) zLabel.hidden = true;
			if (legend) legend.hidden = false;
			hide3DLoading();
		} else {
			if (canvas2d) canvas2d.hidden = true;
			if (plot3d) plot3d.hidden = false;
			if (dimSelect) dimSelect.hidden = !show3dDims;
			if (zLabel) zLabel.hidden = !show3dDims;
			if (legend) legend.hidden = true;
		}
	}

	function renderRawDimButtons(data) {
		var view = state.viewDims || (data && data.d >= 3 ? 3 : 2);
		document.querySelectorAll("[data-raw-set-dim]").forEach(function (btn) {
			var d = parseInt(btn.getAttribute("data-raw-set-dim"), 10);
			var disabled = !data || data.d < d;
			btn.disabled = disabled;
			btn.classList.toggle("is-active", !disabled && view === d);
			btn.setAttribute("aria-pressed", !disabled && view === d ? "true" : "false");
			btn.title = disabled ? (DE() ? "Braucht d_model = 3" : "Needs d_model = 3") : "";
		});
	}

	function populateDimSelects(data) {
		var xSel = byId("tm-raw-dim-x");
		var ySel = byId("tm-raw-dim-y");
		var zSel = byId("tm-raw-dim-z");
		if (!xSel || !ySel || !data) return;
		normalizeProjectionDims(data);
		var ix = state.dimX, iy = state.dimY, iz = state.dimZ;
		function fill(sel, value, disabled) {
			if (!sel) return;
			if (sel.options.length !== data.d) {
				var html = "";
				for (var d = 0; d < data.d; d++) html += '<option value="' + d + '">d' + d + '</option>';
				sel.innerHTML = html;
			}
			sel.value = String(value);
			sel.disabled = !!disabled;
		}
		fill(xSel, ix, data.d <= 2);
		fill(ySel, iy, data.d <= 2);
		fill(zSel, iz, data.d <= 3);
	}

	function updateMusicProgress() {
		var play = state.music.playing;
		if (!play) return;
		var elapsed = (performance.now() - play.wallStart) / 1000;
		var progress = clamp(elapsed / Math.max(0.001, play.payload.durationSec), 0, 1);
		var layerNow = Math.min(play.payload.layers.length, Math.max(0, Math.floor(progress * play.payload.layers.length)));
		if (layerNow !== state.layer) {
			state.layer = layerNow;
			refreshLayerOnly();
		}
		if (progress >= 1 || elapsed > play.payload.durationSec + 0.12) {
			var last = play.payload.layers.length;
			state.layer = last;
			refreshLayerOnly();
			stopMusic();
			return;
		}
		state.music.raf = requestAnimationFrame(updateMusicProgress);
	}

	function playMusic() {
		var data = state.data || readData();
		if (!data) return;
		ensureSelected(data);
		var speedEl = byId("tm-music-speed");
		var options = {
			source: state.source || "both",
			layerMs: speedEl ? parseFloat(speedEl.value) : 400
		};
		var payload;
		try { payload = buildMusicPayload(state.selectedToken, options); }
		catch (e) { showMusicError(e); return; }
		if (!payload) return;
		var ctx = audioContext();
		if (!ctx) {
			var statusEl = byId("tm-music-status");
			if (statusEl) statusEl.textContent = DE() ? "Web Audio ist hier nicht verfügbar." : "Web Audio is unavailable here.";
			return;
		}
		if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) { /* ignore */ } }
		stopMusic(true);
		var request = ++state.music.request;
		state.music.status = "rendering";
		var statusEl2 = byId("tm-music-status");
		if (statusEl2) statusEl2.textContent = DE() ? "♪ Melodie wird gerendert …" : "♪ rendering melody…";
		var playBtn = byId("tm-music-play");
		if (playBtn) { playBtn.disabled = true; playBtn.textContent = DE() ? "… rendert" : "… rendering"; }
		renderAudio(payload).then(function (buffer) {
			if (request !== state.music.request) return;
			var start = ctx.currentTime + 0.04;
			var src = ctx.createBufferSource();
			src.buffer = buffer;
			src.connect(ctx.destination);
			var play = {
				payload: payload,
				source: src,
				start: start,
				wallStart: performance.now() + 40,
				duration: payload.durationSec
			};
			src.onended = function () {
				if (state.music.playing !== play) return;
				state.layer = payload.layers.length;
				syncLayerControl();
				stopMusic();
				scheduleRefresh(true);
			};
			state.music.playing = play;
			state.music.source = src;
			state.music.status = "playing";
			state.layer = 0;
			syncLayerControl();
			state.music.raf = requestAnimationFrame(updateMusicProgress);
			if (statusEl2) {
				statusEl2.textContent = (DE() ? "♪ spielt · " : "♪ playing · ") + payload.tokenLabel + " · " +
					payload.layers.length + (DE() ? " Schichten" : " layers");
			}
			var stopBtn = byId("tm-music-stop");
			if (stopBtn) stopBtn.hidden = false;
			if (playBtn) { playBtn.setAttribute("aria-pressed", "true"); playBtn.textContent = DE() ? "♪ spielt" : "♪ playing"; }
			try { src.start(start); } catch (e) { showMusicError(e); }
			scheduleRefresh(true);
		}).catch(function (e) {
			if (request !== state.music.request) return;
			showMusicError(e);
		});
	}

	function showMusicError(err) {
		stopMusic(true);
		var statusEl = byId("tm-music-status");
		if (statusEl) statusEl.textContent = DE() ? "Audio-Fehler: " + (err && err.message ? err.message : err) : "audio error: " + (err && err.message ? err.message : err);
	}

	function renderMusicActive() {
		if (!state.data) return;
		var layer = clamp(state.layer, 0, state.data.L);
		document.querySelectorAll("[data-residual-layer]").forEach(function (btn) {
			var active = Number(btn.getAttribute("data-residual-layer")) === layer;
			btn.classList.toggle("is-active", active);
			btn.setAttribute("aria-pressed", active ? "true" : "false");
		});
		if (state.platforms.residualEoy) state.platforms.residualEoy.request();
	}

	function refreshLayerOnly() {
		if (!state.data) return;
		ensureSelected(state.data);
		syncLayerControl();
		renderSpaceHeader(state.data);
		updateReadout(state.data);
		if (state.viewDims === 2) renderRaw2D(state.data);
		else renderRaw3D(state.data);
		var range = byId("tm-residual-layer-range");
		var out = byId("tm-residual-layer-out");
		if (range) range.value = String(clamp(state.layer, 0, state.data.L));
		if (out) out.textContent = clamp(state.layer, 0, state.data.L) === 0 ? "h₀" : String(clamp(state.layer, 0, state.data.L));
		updateResidualDisplay("residualEoy", state.data, clamp(state.layer, 0, state.data.L),
			state.source || "both", !!state.diffOnly && (state.source || "both") === "both");
		if (state.platforms.residualEoy) state.platforms.residualEoy.request();
		updateResidualReadout(state.data, state.residualMeta);
		renderMusicActive();
	}

	/* ── controls and refresh ─────────────────────────────────── */

	function syncLayerControl() {
		if (!state.data) return;
		var L = state.data.L;
		var layer = clamp(state.layer, 0, L);
		[["tm-raw-layer", "tm-raw-layer-out"], ["tm-residual-layer-range", "tm-residual-layer-out"]].forEach(function (pair) {
			var slider = byId(pair[0]);
			var out = byId(pair[1]);
			if (slider) {
				slider.max = String(L);
				slider.value = String(layer);
			}
			if (out) out.textContent = layer === 0 ? "h₀" : String(layer);
		});
	}

	function refreshRawAfterViewChange() {
		var data = state.data;
		if (!data || data.d < 2) return;
		if (!styleVisible(state.node)) {
			state.node.setAttribute("data-raw-dirty", "1");
			return;
		}
		normalizeProjectionDims(data);
		state.projectionMode = state.viewDims === 2 ? "voronoi2d" : "voronoi3d";
		populateDimSelects(data);
		renderRawDimButtons(data);
		renderGridMode(data);
		renderSpaceHeader(data);
		if (state.viewDims === 2) {
			updateRaw2DDisplay(data);
			renderRaw2D(data);
			renderLegend(data);
		} else {
			renderRaw3D(data);
		}
		updateReadout(data);
	}

	function bindDimButtons(root) {
		if (!root) return;
		root.querySelectorAll("[data-raw-set-dim]").forEach(function (btn) {
			if (btn._tmRawBound) return;
			btn._tmRawBound = true;
			btn.addEventListener("click", function () {
				var target = parseInt(btn.getAttribute("data-raw-set-dim"), 10);
				var data = state.data;
				if ((target !== 2 && target !== 3) || !data || data.d < target) return;
				if (state.viewDims === target) return;
				state.viewDims = target;
				normalizeProjectionDims(data);
				renderRawDimButtons(data);
				if (target === 3) {
					state._raw3dShowLoading = true;
					show3DLoading(DE() ? "Baue 3D-Voronoi-Blasen in d" + state.dimX + " × d" + state.dimY + " × d" + state.dimZ + "…" : "Building 3D Voronoi bubbles in d" + state.dimX + " × d" + state.dimY + " × d" + state.dimZ + "…");
				} else {
					state._raw3dToken = (state._raw3dToken || 0) + 1;
					hide3DLoading();
				}
				showRawBusy(target === 2
					? (DE() ? "Berechne 2D-Voronoi in d" + state.dimX + " × d" + state.dimY + "…" : "Computing 2D Voronoi in d" + state.dimX + " × d" + state.dimY + "…")
					: (DE() ? "Baue 3D-Voronoi-Blasen…" : "Building 3D Voronoi bubbles…"));
				requestAnimationFrame(function () {
					refreshRawAfterViewChange();
					if (target === 2) hideRawBusySoon(220);
				});
			});
		});
	}

	function bindControls() {
		var rawSlider = byId("tm-raw-layer");
		if (rawSlider && !rawSlider._tmRawBound) {
			rawSlider._tmRawBound = true;
			rawSlider.addEventListener("input", function () {
				state.layer = parseInt(rawSlider.value, 10) || 0;
				stopMusic(true);
				refreshLayerOnly();
			});
		}
		var resRange = byId("tm-residual-layer-range");
		if (resRange && !resRange._tmRawBound) {
			resRange._tmRawBound = true;
			resRange.addEventListener("input", function () {
				state.layer = parseInt(resRange.value, 10) || 0;
				stopMusic(true);
				refreshLayerOnly();
			});
		}
		var trails = byId("tm-raw-trails");
		if (trails && !trails._tmRawBound) {
			trails._tmRawBound = true;
			trails.addEventListener("change", function () {
				state.showTrails = !!trails.checked;
				refreshNow(true);
			});
		}
		var labels = byId("tm-raw-labels");
		if (labels && !labels._tmRawBound) {
			labels._tmRawBound = true;
			labels.addEventListener("change", function () {
				state.showLabels = !!labels.checked;
				refreshNow(true);
			});
		}
		var canvas = byId("tm-raw-canvas-2d");
		if (canvas && !canvas._tmRawBound) {
			canvas._tmRawBound = true;
			canvas.addEventListener("pointermove", function (event) {
				var d = state.data;
				if (!d || d.d < 2) return;
				var ix = clamp(state.dimX, 0, d.d - 1), iy = clamp(state.dimY, 0, d.d - 1);
				if (iy === ix) iy = (ix + 1) % d.d;
				var bounds = boundsForPair(d, ix, iy);
				var rect = canvas.getBoundingClientRect();
				if (!rect.width || !rect.height) return;
				var map = mapper(rect.width, rect.height, bounds, 24);
				var pt = map.toData(event.clientX - rect.left, event.clientY - rect.top);
				state.hover = { point: [pt[0], pt[1]], ix: ix, iy: iy };
				updateReadout(d);
				if (state.platforms.main2d) state.platforms.main2d.request();
			});
			canvas.addEventListener("pointerleave", function () {
				state.hover = null;
				if (state.data) updateReadout(state.data);
				if (state.platforms.main2d) state.platforms.main2d.request();
			});
			canvas.addEventListener("click", function (event) {
				var d = state.data;
				if (!d || d.d < 2) return;
				var ix = clamp(state.dimX, 0, d.d - 1), iy = clamp(state.dimY, 0, d.d - 1);
				if (iy === ix) iy = (ix + 1) % d.d;
				var bounds = boundsForPair(d, ix, iy);
				var rect = canvas.getBoundingClientRect();
				var map = mapper(rect.width, rect.height, bounds, 24);
				var mx = event.clientX - rect.left, my = event.clientY - rect.top;
				var best = -1, bestDist = 22;
				var P = state.raw2dDisplay ? state.raw2dDisplay.paths : d.paths;
				for (var t = 0; t < d.tokens.length; t++) {
					var pathT = P[t] || [];
					var pt = pathT[clamp(state.layer, 0, pathT.length - 1)] || [0, 0];
					var p = map.toPx(pt[0], pt[1]);
					var dist = Math.hypot(p[0] - mx, p[1] - my);
					if (dist < bestDist) { bestDist = dist; best = t; }
				}
				if (best >= 0) selectToken(best, true);
			});
		}
		var xSel = byId("tm-raw-dim-x");
		var ySel = byId("tm-raw-dim-y");
		var zSel = byId("tm-raw-dim-z");
		function applyDimChange(axis, rawValue) {
			var data = state.data;
			if (!data || data.d < 2) return;
			var value = parseInt(rawValue, 10);
			if (!isFinite(value)) value = 0;
			value = clamp(value, 0, data.d - 1);
			var key = "dim" + axis.toUpperCase();
			var previous = state[key];
			state[key] = value;
			["x", "y", "z"].forEach(function (other) {
				if (other === axis) return;
				var otherKey = "dim" + other.toUpperCase();
				if (state[otherKey] === value) state[otherKey] = previous;
			});
			normalizeProjectionDims(data);
			populateDimSelects(data);
			renderSpaceHeader(data);
			if (state.viewDims === 2) {
				state.raw2dDisplay = null;
				showRawBusy(DE() ? "Berechne 2D-Voronoi in d" + state.dimX + " × d" + state.dimY + "…" : "Computing 2D Voronoi in d" + state.dimX + " × d" + state.dimY + "…");
			} else {
				state._raw3dShowLoading = true;
				show3DLoading(DE() ? "Baue 3D-Voronoi-Blasen in d" + state.dimX + " × d" + state.dimY + " × d" + state.dimZ + "…" : "Building 3D Voronoi bubbles in d" + state.dimX + " × d" + state.dimY + " × d" + state.dimZ + "…");
				showRawBusy(DE() ? "Baue 3D-Voronoi-Blasen…" : "Building 3D Voronoi bubbles…");
			}
			requestAnimationFrame(function () {
				if (!state.data) { hide3DLoading(); hideRawBusy(); return; }
				populateDimSelects(state.data);
				renderSpaceHeader(state.data);
				if (state.viewDims === 2) {
					updateRaw2DDisplay(state.data);
					renderRaw2D(state.data);
					updateReadout(state.data);
					hideRawBusySoon(220);
				} else {
					renderRaw3D(state.data);
				}
			});
		}
		[[xSel, "x"], [ySel, "y"], [zSel, "z"]].forEach(function (pair) {
			var sel = pair[0], axis = pair[1];
			if (!sel || sel._tmRawBound) return;
			sel._tmRawBound = true;
			sel.addEventListener("change", function () { applyDimChange(axis, sel.value); });
		});
		var playBtn = byId("tm-music-play");
		if (playBtn && !playBtn._tmRawBound) {
			playBtn._tmRawBound = true;
			playBtn.addEventListener("click", playMusic);
		}
		var stopBtn = byId("tm-music-stop");
		if (stopBtn && !stopBtn._tmRawBound) {
			stopBtn._tmRawBound = true;
			stopBtn.addEventListener("click", function () { stopMusic(); });
		}
		var speedEl = byId("tm-music-speed");
		if (speedEl && !speedEl._tmRawBound) {
			speedEl._tmRawBound = true;
			speedEl.addEventListener("change", function () {
				stopMusic(true);
				if (state.data) renderResidualEOY(state.data);
			});
		}
		var diffBox = byId("tm-residual-diff");
		if (diffBox && !diffBox._tmRawBound) {
			diffBox._tmRawBound = true;
			diffBox.addEventListener("change", function () {
				state.diffOnly = !!diffBox.checked;
				stopMusic(true);
				if (state.data) refreshNow(true);
			});
		}
		var sessionRoot = byId("tm-residual-music");
		if (sessionRoot && !sessionRoot._tmRawBound) {
			sessionRoot._tmRawBound = true;
			sessionRoot.addEventListener("click", function (event) {
				var src = event.target.closest ? event.target.closest("[data-residual-source]") : null;
				if (src) {
					var next = src.getAttribute("data-residual-source");
					if (next === state.source) return;
					state.source = next;
					stopMusic(true);
					renderResidualEOY(state.data);
					return;
				}
				var layerBtn = event.target.closest ? event.target.closest("[data-residual-layer]") : null;
				if (layerBtn) {
					state.layer = parseInt(layerBtn.getAttribute("data-residual-layer"), 10) || 0;
					stopMusic(true);
					refreshLayerOnly();
				}
			});
		}
		var dimSlider = byId("transformer-dimension-model");
		if (dimSlider && !dimSlider._tmRawBound) {
			dimSlider._tmRawBound = true;
			dimSlider.addEventListener("input", function () {
				setTimeout(function () { scheduleRefresh(true); }, 450);
			});
		}
		bindDimButtons(document.getElementById("tm-raw-lab"));
	}

	function rawBusyEl() {
		return { el: byId("tm-raw-busy"), text: byId("tm-raw-busy-text") };
	}

	function showRawBusy(text) {
		var b = rawBusyEl();
		if (!b.el) return;
		if (b.text) b.text.textContent = text || "";
		b.el.hidden = false;
		state.rawBusy = { text: text || "", shownAt: performance.now() };
	}

	function hideRawBusy() {
		var b = rawBusyEl();
		if (b.el) b.el.hidden = true;
		state.rawBusy = null;
	}

	function hideRawBusySoon(ms) {
		if (window.isTraining) return;
		var shown = state.rawBusy ? state.rawBusy.shownAt : performance.now();
		var wait = Math.max(0, (ms || 160) - (performance.now() - shown));
		clearTimeout(state._rawBusyTimer);
		state._rawBusyTimer = setTimeout(function () {
			if (!window.isTraining) hideRawBusy();
		}, wait);
	}

	/* ── EOY-style residual stream view (shared by the global panel and
	      the per-layer cards) ─────────────────────────────────── */

	function residualStateVector(data, tokenIndex, layer) {
		if (layer <= 0) return (data.trace[0].h_in[tokenIndex] || []).slice();
		var l = Math.min(data.L, layer);
		return (data.trace[l - 1].h_out[tokenIndex] || []).slice();
	}

	function subVec(a, b) {
		var out = new Array(Math.max(a.length, b.length)).fill(0);
		for (var i = 0; i < out.length; i++) out[i] = (a[i] || 0) - (b[i] || 0);
		return out;
	}

	function residualPair(data, tokenIndex, layer, source, diffOnly) {
		var zero = new Array(data.d).fill(0);
		if (source === "attn" || source === "ffn") {
			function updateAt(l) {
				if (l <= 0) return zero.slice();
				var tr = data.trace[Math.min(data.L, l) - 1];
				var hIn = tr.h_in[tokenIndex] || [];
				var hAttn = tr.h_attn[tokenIndex] || [];
				var hOut = tr.h_out[tokenIndex] || [];
				return source === "attn" ? subVec(hAttn, hIn) : subVec(hOut, hAttn);
			}
			return { cur: updateAt(layer), prev: updateAt(layer - 1) };
		}
		var curState = residualStateVector(data, tokenIndex, layer);
		if (diffOnly && layer > 0) {
			var prevState = residualStateVector(data, tokenIndex, layer - 1);
			return {
				cur: subVec(curState, prevState),
				prev: layer > 1 ? subVec(prevState, residualStateVector(data, tokenIndex, layer - 2)) : zero.slice()
			};
		}
		return {
			cur: curState,
			prev: layer > 0 ? residualStateVector(data, tokenIndex, layer - 1) : zero.slice()
		};
	}

	function cloneMatrix(m) {
		return m.map(function (row) { return row.slice(); });
	}

	function residualMatrices(data, layer, source, diff) {
		var cur = [], prev = [];
		for (var t = 0; t < data.tokens.length; t++) {
			var pair = residualPair(data, t, layer, source, diff);
			cur.push(pair.cur.slice(0, data.d));
			prev.push(pair.prev.slice(0, data.d));
		}
		return { cur: cur, prev: prev };
	}

	function updateResidualDisplay(key, data, layer, source, diff, animate) {
		if (!data) return null;
		var target = residualMatrices(data, layer, source, diff);
		var T = data.tokens.length, D = data.d;
		var sig = [data.version || 0, layer, source, diff ? 1 : 0, D, T, data.anchors.length || 0].join("|");
		var disp = state.residualDisplays[key];
		if (!disp || disp.T !== T || disp.D !== D) {
			disp = {
				key: key, T: T, D: D,
				cur: cloneMatrix(target.cur),
				prev: cloneMatrix(target.prev),
				fromCur: cloneMatrix(target.cur),
				fromPrev: cloneMatrix(target.prev),
				toCur: target.cur,
				toPrev: target.prev,
				start: 0, duration: 0, sig: sig, raf: 0
			};
			state.residualDisplays[key] = disp;
			return disp;
		}
		if (disp.sig === sig) return disp;
		disp.fromCur = cloneMatrix(disp.cur);
		disp.fromPrev = cloneMatrix(disp.prev);
		disp.toCur = target.cur;
		disp.toPrev = target.prev;
		disp.sig = sig;
		disp.start = performance.now();
		disp.duration = animate === false ? 0 : (window.isTraining ? 360 : 240);
		if (disp.duration <= 0) {
			disp.cur = cloneMatrix(target.cur);
			disp.prev = cloneMatrix(target.prev);
			disp.fromCur = cloneMatrix(target.cur);
			disp.fromPrev = cloneMatrix(target.prev);
			disp.raf = 0;
			return disp;
		}
		if (!disp.raf) disp.raf = requestAnimationFrame(function () { stepResidualDisplay(key); });
		return disp;
	}

	function stepResidualDisplay(key) {
		var disp = state.residualDisplays[key];
		if (!disp) return;
		disp.raf = 0;
		var t = disp.duration > 0 ? clamp((performance.now() - disp.start) / disp.duration, 0, 1) : 1;
		var e = smoothstep(t);
		var cur = [], prev = [];
		for (var i = 0; i < disp.T; i++) {
			var rowC = new Array(disp.D), rowP = new Array(disp.D);
			for (var j = 0; j < disp.D; j++) {
				var ac = disp.fromCur[i] && disp.fromCur[i][j] || 0;
				var bc = disp.toCur[i] && disp.toCur[i][j] || 0;
				var ap = disp.fromPrev[i] && disp.fromPrev[i][j] || 0;
				var bp = disp.toPrev[i] && disp.toPrev[i][j] || 0;
				rowC[j] = ac + (bc - ac) * e;
				rowP[j] = ap + (bp - ap) * e;
			}
			cur.push(rowC);
			prev.push(rowP);
		}
		disp.cur = cur;
		disp.prev = prev;
		var platform = state.platforms[key];
		if (platform) {
			if (typeof platform.paint === "function") platform.paint();
			else platform.request();
		}
		if (t < 1) disp.raf = requestAnimationFrame(function () { stepResidualDisplay(key); });
	}

	function cloneAnchors(a) {
		return a.map(function (p) { return [p[0], p[1]]; });
	}

	function clonePaths(paths) {
		return paths.map(function (path) { return path.map(function (p) { return [p[0], p[1]]; }); });
	}

	function updateRaw2DDisplay(data) {
		if (!data || data.d < 2) return;
		var ix = clamp(state.dimX, 0, data.d - 1);
		var iy = clamp(state.dimY, 0, data.d - 1);
		if (iy === ix) iy = (ix + 1) % data.d;
		state.dimX = ix; state.dimY = iy;
		var targetA = data.anchors.map(function (a) { return [a.full[ix] || 0, a.full[iy] || 0]; });
		var targetP = data.paths.map(function (path) { return path.map(function (p) { return [p[ix] || 0, p[iy] || 0]; }); });
		var sig = [data.version || 0, data.d, ix, iy, data.anchors.length, data.tokens.length,
			targetP.length, targetP[0] ? targetP[0].length : 0].join("|");
		var disp = state.raw2dDisplay;
		var shapeOk = disp && disp.anchors.length === targetA.length &&
			disp.paths.length === targetP.length &&
			disp.paths.every(function (path, i) { return path.length === targetP[i].length; });
		if (!shapeOk) {
			state.raw2dDisplay = {
				anchors: cloneAnchors(targetA),
				paths: clonePaths(targetP),
				fromA: cloneAnchors(targetA),
				fromP: clonePaths(targetP),
				toA: targetA,
				toP: targetP,
				start: 0, duration: 0, sig: sig, raf: 0
			};
			return;
		}
		if (disp.sig === sig) return;
		disp.fromA = cloneAnchors(disp.anchors);
		disp.fromP = clonePaths(disp.paths);
		disp.toA = targetA;
		disp.toP = targetP;
		disp.sig = sig;
		disp.start = performance.now();
		disp.duration = window.isTraining ? 360 : 240;
		if (!disp.raf) disp.raf = requestAnimationFrame(stepRaw2DDisplay);
	}

	function stepRaw2DDisplay() {
		var disp = state.raw2dDisplay;
		if (!disp) return;
		disp.raf = 0;
		var t = disp.duration > 0 ? clamp((performance.now() - disp.start) / disp.duration, 0, 1) : 1;
		var e = smoothstep(t);
		disp.anchors = disp.fromA.map(function (p, i) {
			var q = disp.toA[i] || p;
			return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e];
		});
		disp.paths = disp.fromP.map(function (path, i) {
			var target = disp.toP[i] || path;
			return path.map(function (p, j) {
				var q = target[j] || p;
				return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e];
			});
		});
		var platform = state.platforms.main2d;
		if (platform) {
			if (typeof platform.paint === "function") platform.paint();
			else platform.request();
		}
		if (t < 1) disp.raf = requestAnimationFrame(stepRaw2DDisplay);
	}

	function roundRectPath(ctx, x, y, w, h, r) {
		if (w < 0) { x += w; w = -w; }
		if (h < 0) { y += h; h = -h; }
		r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
		ctx.beginPath();
		if (ctx.roundRect) {
			ctx.roundRect(x, y, w, h, r);
			return;
		}
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	function residualCanvasLayout(w, h, data, opts) {
		var rows = data.tokens.length;
		var compact = opts && opts.fixedLayer != null;
		var padL = compact ? 72 : 94;
		var padR = 14;
		var padT = compact ? 20 : 26;
		var padB = 24;
		var gap = rows > 26 ? 1 : 2;
		var rowH = (h - padT - padB - gap * Math.max(0, rows - 1)) / Math.max(1, rows);
		rowH = Math.max(6, Math.min(compact ? 18 : 26, rowH));
		var topOffset = 0;
		var used = padT + padB + rows * rowH + gap * Math.max(0, rows - 1);
		if (used < h) topOffset = Math.min(10, (h - used) * 0.35);
		return {
			padL: padL, padR: padR, padT: padT + topOffset, padB: padB,
			rows: rows, gap: gap, rowH: rowH,
			plotX: padL, plotW: Math.max(20, w - padL - padR),
			slot: Math.max(1, (w - padL - padR) / Math.max(1, data.d)),
			height: h, width: w, compact: compact
		};
	}

	function residualHoverEntry(data, opts) {
		if (opts && opts.hoverKey) return state.layerHover[opts.hoverKey] || null;
		return state.residualHover || null;
	}

	function drawResidualEOYCanvas(ctx, w, h, data, opts) {
		opts = opts || {};
		var pal = palette();
		var layer = opts.fixedLayer != null ? opts.fixedLayer : clamp(state.layer, 0, data.L);
		var source = state.source || "both";
		var diff = !!state.diffOnly && source === "both";
		var L = residualCanvasLayout(w, h, data, opts);
		var rows = L.rows;
		var D = data.d;
		ctx.clearRect(0, 0, w, h);
		if (!rows) return;
		var key = opts.hoverKey || "residualEoy";
		var disp = state.residualDisplays[key];
		var colors = source === "attn" ? [pal.green, pal.gold] : source === "ffn" ? [pal.gold, pal.lilac] : [pal.blue, pal.lilac];
		var hover = residualHoverEntry(data, opts);
		var playingToken = state.music.playing ? state.selectedToken : -1;
		var barW = D <= 4 ? Math.min(40, Math.max(10, L.slot * 0.34)) : Math.max(1.2, Math.min(9, L.slot * 0.62));
		var amp = Math.max(3, L.rowH * 0.36);
		var labelSize = Math.max(8, Math.min(13, L.rowH * 0.44));

		// Dimension guides and labels.
		ctx.textAlign = "center";
		ctx.textBaseline = "alphabetic";
		var tickStep = D <= 16 ? 1 : Math.max(1, Math.ceil(D / 12));
		for (var d = 0; d < D; d++) {
			var cx0 = L.plotX + L.slot * (d + 0.5);
			if (D > 4) {
				ctx.strokeStyle = pal.line;
				ctx.globalAlpha = 0.32;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(cx0, L.padT - 7);
				ctx.lineTo(cx0, h - L.padB + 2);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			if (d % tickStep === 0 || d === D - 1) {
				ctx.fillStyle = pal.muted;
				ctx.font = "600 " + (L.compact ? 7.5 : 8.5) + "px 'Open Sans', system-ui, sans-serif";
				ctx.fillText("d" + d, cx0, L.padT - 9);
			}
		}

		for (var t = 0; t < rows; t++) {
			var y0 = L.padT + t * (L.rowH + L.gap);
			var yMid = y0 + L.rowH * 0.52;
			var pair = residualPair(data, t, layer, source, diff);
			var cur = disp && disp.cur[t] ? disp.cur[t] : pair.cur;
			var prev = disp && disp.prev[t] ? disp.prev[t] : pair.prev;
			var mean = 0, k;
			for (k = 0; k < D; k++) mean += (cur[k] || 0);
			mean /= Math.max(1, D);
			var variance = 0;
			for (k = 0; k < D; k++) variance += Math.pow((cur[k] || 0) - mean, 2);
			var std = Math.max(0.0001, Math.sqrt(variance / Math.max(1, D)));
			var curN = new Array(D);
			var prevN = new Array(D);
			for (k = 0; k < D; k++) {
				curN[k] = clamp(((cur[k] || 0) - mean) / std, -3.2, 3.2);
				prevN[k] = clamp(((prev[k] || 0) - mean) / std, -3.2, 3.2);
			}
			var isSel = t === state.selectedToken;
			var isAudio = t === playingToken;
			var isHover = hover && hover.token === t;

			// Rounded row band.
			roundRectPath(ctx, 3, y0 - (L.gap ? 0.5 : 0), w - 6, L.rowH + (L.gap ? 0.5 : 0), 5);
			if (isAudio) {
				ctx.fillStyle = pal.gold;
				ctx.globalAlpha = 0.17;
			} else if (isSel) {
				ctx.fillStyle = pal.gold;
				ctx.globalAlpha = 0.10;
			} else if (isHover) {
				ctx.fillStyle = pal.gold;
				ctx.globalAlpha = 0.06;
			} else {
				ctx.fillStyle = t % 2 ? pal.paper2 : pal.paper;
				ctx.globalAlpha = t % 2 ? 0.62 : 0.28;
			}
			ctx.fill();
			ctx.globalAlpha = 1;
			if (isAudio || isSel) {
				roundRectPath(ctx, 3, y0 + 1, 3, Math.max(2, L.rowH - 2), 1.5);
				ctx.fillStyle = pal.gold;
				ctx.globalAlpha = isAudio ? 1 : 0.55;
				ctx.fill();
				ctx.globalAlpha = 1;
			}

			// Token label with position colour dot.
			var dotColor = tokenColor(t, rows - 1, 1);
			ctx.beginPath();
			ctx.arc(12, yMid, Math.max(2.2, Math.min(3.4, L.rowH * 0.18)), 0, Math.PI * 2);
			ctx.fillStyle = dotColor;
			ctx.fill();
			var label = display(data.tokens[t]);
			if (label.length > 13) label = label.slice(0, 12) + "…";
			if (isAudio) label += " ♪";
			ctx.fillStyle = isAudio || isSel ? pal.ink : pal.muted;
			ctx.font = (isAudio || isSel ? "700 " : "600 ") + labelSize + "px 'Open Sans', system-ui, sans-serif";
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText(label, 19, yMid);

			// Baseline.
			ctx.strokeStyle = pal.line;
			ctx.globalAlpha = L.rowH < 11 ? 0.22 : 0.38;
			ctx.lineWidth = 1;
			ctx.setLineDash([2, 3]);
			ctx.beginPath();
			ctx.moveTo(L.plotX, yMid);
			ctx.lineTo(w - L.padR, yMid);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.globalAlpha = 1;

			var points = [];
			for (var d2 = 0; d2 < D; d2++) {
				var cx = L.plotX + L.slot * (d2 + 0.5);
				var bx = cx - barW / 2;
				if (hover && hover.token === t && hover.dim === d2) {
					roundRectPath(ctx, L.plotX + L.slot * d2 + 1, y0, Math.max(2, L.slot - 2), L.rowH, 3);
					ctx.fillStyle = pal.ink;
					ctx.globalAlpha = 0.10;
					ctx.fill();
					ctx.globalAlpha = 1;
				}
				var py = yMid - (prevN[d2] / 3.2) * amp;
				var cy = yMid - (curN[d2] / 3.2) * amp;
				if (!diff && layer > 0) {
					var ghostW = Math.max(1.4, barW * 0.62);
					var ghostH = Math.max(1.2, Math.abs(py - yMid));
					ctx.fillStyle = pal.sky;
					ctx.globalAlpha = 0.30;
					roundRectPath(ctx, cx - ghostW / 2, Math.min(yMid, py), ghostW, ghostH, Math.min(2.5, ghostW / 2));
					ctx.fill();
					ctx.globalAlpha = 1;
				}
				var bh = Math.max(1.6, Math.abs(cy - yMid));
				ctx.fillStyle = curN[d2] >= 0 ? colors[0] : colors[1];
				ctx.globalAlpha = isSel || isAudio ? 0.98 : isHover ? 0.92 : 0.84;
				roundRectPath(ctx, bx, Math.min(yMid, cy), barW, bh, Math.min(barW * 0.38, 3.2));
				ctx.fill();
				ctx.globalAlpha = 1;
				if (bh > 4 && barW >= 3) {
					ctx.fillStyle = pal.paper;
					ctx.globalAlpha = isSel || isAudio ? 0.22 : 0.14;
					roundRectPath(ctx, bx + barW * 0.16, Math.min(yMid, cy) + 0.8, barW * 0.68, Math.min(1.8, bh * 0.3), 1);
					ctx.fill();
					ctx.globalAlpha = 1;
				}
				if (!diff && source === "both" && layer > 0) {
					ctx.strokeStyle = pal.gold;
					ctx.globalAlpha = isSel || isAudio ? 0.85 : 0.32;
					ctx.lineWidth = isSel || isAudio ? 1.25 : 1;
					ctx.beginPath();
					ctx.moveTo(cx, py);
					ctx.lineTo(cx, cy);
					ctx.stroke();
					ctx.globalAlpha = 1;
				}
				points.push([cx, cy]);
			}
			if (points.length > 1) {
				ctx.strokeStyle = pal.teal;
				ctx.globalAlpha = isSel || isAudio ? 0.45 : 0.20;
				ctx.lineWidth = isSel || isAudio ? 1.6 : 1.1;
				ctx.beginPath();
				ctx.moveTo(points[0][0], points[0][1]);
				for (var li = 1; li < points.length - 1; li++) {
					var xc = (points[li][0] + points[li + 1][0]) / 2;
					var yc = (points[li][1] + points[li + 1][1]) / 2;
					ctx.quadraticCurveTo(points[li][0], points[li][1], xc, yc);
				}
				var last = points[points.length - 1];
				ctx.lineTo(last[0], last[1]);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
		}

		ctx.fillStyle = pal.muted;
		ctx.font = "600 8px 'Open Sans', system-ui, sans-serif";
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.fillText((DE() ? "Dimensionen " : "dimensions ") + D + (D > 4 ? (DE() ? " · alle Spalten" : " · all columns") : ""), 4, h - 6);
		ctx.textAlign = "right";
		var rightText = layer === 0 ? (DE() ? "Einbettung" : "embedding") : (DE() ? "Layer " : "layer ") + layer + " / " + data.L;
		ctx.fillText(rightText, w - L.padR, h - 6);
	}

	function residualProfile(data, source, diff) {
		var vals = new Array(data.L + 1).fill(0);
		for (var l = 0; l <= data.L; l++) {
			var max = 0;
			if (l === 0) {
				if (source === "both") {
					for (var t0 = 0; t0 < data.tokens.length; t0++) {
						var v0 = residualStateVector(data, t0, 0);
						for (var d0 = 0; d0 < v0.length; d0++) max = Math.max(max, Math.abs(v0[d0] || 0));
					}
				}
			} else {
				var tr = data.trace[l - 1];
				for (var t = 0; t < tr.h_in.length; t++) {
					var hIn = tr.h_in[t] || [];
					var hAttn = tr.h_attn[t] || [];
					var hOut = tr.h_out[t] || [];
					for (var k = 0; k < data.d; k++) {
						var val;
						if (source === "attn") val = (hAttn[k] || 0) - (hIn[k] || 0);
						else if (source === "ffn") val = (hOut[k] || 0) - (hAttn[k] || 0);
						else val = diff ? (hOut[k] || 0) - (hIn[k] || 0) : (hOut[k] || 0);
						if (Math.abs(val) > max) max = Math.abs(val);
					}
				}
			}
			vals[l] = max;
		}
		return vals;
	}

	function renderResidualProfile(data, meta) {
		var host = byId("tm-residual-layer-profile");
		if (!host) return;
		var vals = residualProfile(data, state.source, state.diffOnly);
		var maxV = 1;
		vals.forEach(function (v) { if (v > maxV) maxV = v; });
		var needed = data.L + 1;
		if (host.children.length !== needed) {
			var initial = "";
			for (var l0 = 0; l0 <= data.L; l0++) {
				initial += '<button type="button" class="tm-residual-layer-btn" data-residual-layer="' + l0 + '" aria-pressed="false">' +
					'<span class="tm-residual-layer-bar"><i style="height:4px"></i></span>' +
					'<b>' + (l0 === 0 ? "L0" : "L" + l0) + '</b></button>';
			}
			host.innerHTML = initial;
		}
		for (var l = 0; l <= data.L; l++) {
			var btn = host.children[l];
			if (!btn) continue;
			var active = clamp(state.layer, 0, data.L) === l;
			var hh = Math.max(4, Math.round((vals[l] / maxV) * 22));
			var bar = btn.querySelector(".tm-residual-layer-bar i");
			if (bar) bar.style.height = hh + "px";
			var note = meta && l > 0 && meta.layers[l - 1] ? meta.layers[l - 1].topLabel : "";
			btn.title = "L" + l + " · max |x| " + vals[l].toFixed(3) + (note ? " · " + note : "");
			btn.classList.toggle("is-active", active);
			btn.setAttribute("aria-pressed", active ? "true" : "false");
		}
	}

	function renderResidualLens(meta, data) {
		var host = byId("tm-residual-lens");
		if (!host) return;
		if (!meta || !meta.layers.length) {
			if (host.children.length) host.innerHTML = "";
			return;
		}
		var required = meta.layers.length;
		if (host.children.length !== required) {
			var mark = "";
			for (var i0 = 0; i0 < required; i0++) {
				mark += '<button type="button" class="tm-residual-lens-chip" data-residual-layer="' + (i0 + 1) + '" aria-pressed="false">' +
					'<span class="tm-residual-lens-word"></span><small></small></button>';
			}
			host.innerHTML = mark;
		}
		meta.layers.forEach(function (layer, i) {
			var l = i + 1;
			var btn = host.children[i];
			if (!btn) return;
			var active = clamp(state.layer, 0, data.L) === l;
			var wordEl = btn.querySelector(".tm-residual-lens-word");
			var smallEl = btn.querySelector("small");
			if (wordEl) wordEl.textContent = layer.topLabel;
			if (smallEl) smallEl.textContent = "L" + l + " · " + Math.round((layer.topProb || 0) * 100) + "%";
			btn.title = "Layer " + l + ": " + (layer.top5 || []).map(function (row) {
				return display(row.word) + " " + Math.round((row.prob || 0) * 100) + "%";
			}).join(" · ");
			btn.classList.toggle("is-active", active);
			btn.setAttribute("aria-pressed", active ? "true" : "false");
		});
	}

	function updateResidualReadout(data, meta) {
		var host = byId("tm-residual-eoy-readout");
		if (!host || !data) return;
		var layer = clamp(state.layer, 0, data.L);
		var tokenIdx = state.selectedToken;
		var stateVec = residualStateVector(data, tokenIdx, layer);
		var top = computeLogitScores(stateVec, data.anchors, data.temperature).slice(0, 4);
		var label = display(data.tokens[tokenIdx]);
		var sourceLabel = state.source === "attn" ? (DE() ? "Attention" : "Attention") :
			state.source === "ffn" ? "FFN" : (DE() ? "Residual" : "Residual");
		var html = '<div class="tm-residual-eoy-line"><b>' + esc(label) + '</b><span>' + esc(layerName(layer)) + ' · ' + sourceLabel +
			(state.diffOnly && state.source === "both" ? ' · Δ' : '') + '</span></div>';
		if (layer > 0) {
			var tr = data.trace[layer - 1];
			var hIn = tr.h_in[tokenIdx] || [];
			var hAttn = tr.h_attn[tokenIdx] || [];
			var hOut = tr.h_out[tokenIdx] || [];
			var upA = subVec(hAttn, hIn);
			var upF = subVec(hOut, hAttn);
			html += '<div class="tm-residual-eoy-line tm-residual-eoy-norms"><span>‖attn‖ ' + vecNorm(upA).toFixed(3) + '</span><span>‖ffn‖ ' + vecNorm(upF).toFixed(3) + '</span><span>‖Δh‖ ' + vecSub(hOut, hIn).toFixed(3) + '</span></div>';
		}
		html += '<div class="tm-residual-eoy-preds"><span class="tm-residual-eoy-label">' + (DE() ? "Top predictions at this layer" : "Top predictions at this layer") + '</span>';
		top.forEach(function (row) {
			var pct = Math.round(row.prob * 100);
			html += '<span class="tm-residual-pred"><b>' + esc(display(row.word)) + '</b><i><b style="width:' + pct + '%"></b></i><em>' + pct + '%</em></span>';
		});
		html += '</div>';
		host.innerHTML = html;
		var readout = byId("tm-music-readout");
		if (readout && meta && meta.layers.length) {
			var totalNorm = meta.layers.reduce(function (s, l) { return s + l.updateNorm; }, 0);
			readout.textContent = label + " · " + meta.layers.length + (DE() ? " layers · Σ‖Δh‖=" : " layers · Σ‖Δh‖=") + totalNorm.toFixed(2);
		}
	}

	function residualHitFromEvent(canvas, event, data, opts) {
		var rect = canvas.getBoundingClientRect();
		var L = residualCanvasLayout(rect.width, rect.height, data, opts);
		var x = event.clientX - rect.left;
		var y = event.clientY - rect.top;
		if (x < 0 || y < L.padT || y > L.height - L.padB || x > L.width - L.padR) return null;
		var row = Math.floor((y - L.padT) / (L.rowH + L.gap));
		if (row < 0 || row >= L.rows) return null;
		var relY = y - L.padT - row * (L.rowH + L.gap);
		if (relY > L.rowH) return null;
		var dim = Math.floor((x - L.plotX) / L.slot);
		if (x < L.plotX || dim < 0 || dim >= data.d) dim = -1;
		return { token: row, dim: dim };
	}

	function updateResidualHoverText(data, opts, hit) {
		var hoverKey = opts && opts.hoverKey;
		var host = hoverKey
			? document.querySelector('.tm-layer-eoy-hover[data-eoy-hover="' + hoverKey.replace("layer-eoy-", "") + '"]')
			: byId("tm-residual-eoy-hover");
		if (!host) return;
		if (!hit) { host.textContent = ""; return; }
		var layer = opts && opts.fixedLayer != null ? opts.fixedLayer : clamp(state.layer, 0, data.L);
		var source = state.source || "both";
		var diff = !!state.diffOnly && source === "both";
		var pair = residualPair(data, hit.token, layer, source, diff);
		var raw = pair.cur[hit.dim];
		var prev = pair.prev[hit.dim];
		var token = display(data.tokens[hit.token]);
		if (hit.dim >= 0) {
			host.textContent = token + " · d" + hit.dim + " · " + (DE() ? "Wert " : "value ") + formatCoord(raw) +
				" · " + (DE() ? "vorher " : "prev ") + formatCoord(prev) +
				" · Δ " + formatCoord((raw || 0) - (prev || 0));
		} else {
			host.textContent = token + " · " + layerName(layer) + " · " + formatVecInline(pair.cur, 8);
		}
	}

	function formatVecInline(vec, maxN) {
		var n = Math.min(vec.length, maxN || 8);
		var parts = [];
		for (var i = 0; i < n; i++) parts.push(formatCoord(vec[i]));
		if (vec.length > n) parts.push("…");
		return "[" + parts.join(", ") + "]";
	}

	function bindResidualCanvasEvents(canvas, getOpts, platformKey) {
		if (!canvas || canvas._tmResidualBound) return;
		canvas._tmResidualBound = true;
		canvas.addEventListener("pointermove", function (event) {
			var data = state.data;
			if (!data) return;
			var opts = getOpts ? getOpts() : {};
			var hit = residualHitFromEvent(canvas, event, data, opts);
			if (opts.hoverKey) {
				if (hit) state.layerHover[opts.hoverKey] = hit;
				else delete state.layerHover[opts.hoverKey];
			} else {
				state.residualHover = hit;
			}
			updateResidualHoverText(data, opts, hit);
			var platform = state.platforms[platformKey];
			if (platform) platform.request();
		});
		canvas.addEventListener("pointerleave", function () {
			var opts = getOpts ? getOpts() : {};
			if (opts.hoverKey) delete state.layerHover[opts.hoverKey];
			else state.residualHover = null;
			updateResidualHoverText(state.data, opts, null);
			var platform = state.platforms[platformKey];
			if (platform) platform.request();
		});
		canvas.addEventListener("click", function (event) {
			var data = state.data;
			if (!data) return;
			var opts = getOpts ? getOpts() : {};
			var hit = residualHitFromEvent(canvas, event, data, opts);
			if (!hit) return;
			if (opts.fixedLayer != null) state.layer = opts.fixedLayer;
			selectToken(hit.token, true);
			playMusic();
		});
	}

	function renderResidualEOY(data) {
		if (!data) return;
		ensureSelected(data);
		var canvas = byId("tm-residual-eoy-canvas");
		if (canvas) {
			var targetH = Math.max(380, Math.min(780, 44 + data.tokens.length * 22));
			var heightPx = targetH + "px";
			if (canvas.style.height !== heightPx) canvas.style.height = heightPx;
		}
		if (canvas && (!state.platforms.residualEoy || state.platforms.residualEoy.canvas !== canvas)) {
			state.platforms.residualEoy = setupCanvas(canvas, function (ctx, w, h) {
				if (state.data) drawResidualEOYCanvas(ctx, w, h, state.data, {});
			});
			state.platforms.residualEoy.canvas = canvas;
			bindResidualCanvasEvents(canvas, function () { return {}; }, "residualEoy");
		}
		updateResidualDisplay("residualEoy", data, clamp(state.layer, 0, data.L), state.source || "both",
			!!state.diffOnly && (state.source || "both") === "both");
		var speedEl = byId("tm-music-speed");
		var meta = null;
		try {
			meta = buildMusicMeta(state.selectedToken, {
				source: state.source,
				layerMs: speedEl ? parseFloat(speedEl.value) : 400
			});
		} catch (e) { meta = null; }
		state.residualMeta = meta;
		var range = byId("tm-residual-layer-range");
		var out = byId("tm-residual-layer-out");
		if (range) {
			range.max = String(data.L);
			range.value = String(clamp(state.layer, 0, data.L));
		}
		if (out) out.textContent = clamp(state.layer, 0, data.L) === 0 ? "h₀" : String(clamp(state.layer, 0, data.L));
		document.querySelectorAll("[data-residual-source]").forEach(function (btn) {
			var active = btn.getAttribute("data-residual-source") === state.source;
			btn.classList.toggle("is-active", active);
			btn.setAttribute("aria-pressed", active ? "true" : "false");
		});
		var diffBox = byId("tm-residual-diff");
		if (diffBox) {
			diffBox.checked = !!state.diffOnly;
			diffBox.disabled = state.source !== "both";
		}
		renderResidualProfile(data, meta);
		renderResidualLens(meta, data);
		updateResidualReadout(data, meta);
		if (state.platforms.residualEoy) state.platforms.residualEoy.request();
		refreshOpenLayerEoy();
	}

	function ensureLayerEoyPlots(data) {
		var cards = document.querySelectorAll(".tm-layer-card[data-layer-idx]");
		var isDe = DE();
		for (var i = 0; i < cards.length; i++) {
			var card = cards[i];
			if (card.classList.contains("tm-layer-card--invalid")) continue;
			var idx = parseInt(card.getAttribute("data-layer-idx"), 10);
			if (isNaN(idx)) continue;
			if (card.querySelector(".tm-layer-eoy-subbox")) continue;
			var stack = card.querySelector(".tm-layer-subbox-stack") || card.querySelector(".tm-layer-body");
			if (!stack) continue;
			var details = document.createElement("details");
			details.className = "tm-layer-subbox tm-layer-eoy-subbox";
			details.setAttribute("data-sub", "residual-eoy");
			details.innerHTML = "<summary>" + (isDe ? "Residual-Stream · Schicht " : "Residual stream · layer ") + (idx + 1) + "</summary>" +
				"<div class=\"tm-layer-subbox-body\">" +
				"<p class=\"tm-level-text\">" + (isDe
					? "Dieselbe EOY-Ansicht für diese Schicht: Jede Zeile ist ein Token, jede Spalte eine Dimension; blass ist die vorherige Schicht, gold der Zuwachs. Ein Klick auf eine Zeile spielt die Melodie des Tokens."
					: "The same EOY view for this layer: each row is a token, each column is a dimension; faint is the previous layer, gold is the update. Click a row to play that token's melody.") + "</p>" +
				"<canvas class=\"tm-layer-eoy-canvas\" data-layer-idx=\"" + idx + "\" aria-label=\"" + (isDe ? "Residual-Stream dieser Schicht" : "Residual stream of this layer") + "\"></canvas>" +
				"<div class=\"tm-layer-eoy-hover\" data-eoy-hover=\"" + idx + "\"></div>" +
				"</div>";
			var migration = stack.querySelector('.tm-layer-subbox[data-sub="migration"]');
			if (migration && migration.nextSibling) stack.insertBefore(details, migration.nextSibling);
			else stack.appendChild(details);
			if (card.classList.contains('is-open')) details.open = true;
			(function (layerIdx, det) {
				det.addEventListener("toggle", function () {
					if (!det.open) return;
					if (styleVisible(det)) renderLayerEoy(layerIdx);
					else det._tmEoyDirty = true;
					setTimeout(function () { if (det.open && styleVisible(det)) renderLayerEoy(layerIdx); }, 60);
				});
				if (window.IntersectionObserver) {
					var eoyIo = new IntersectionObserver(function (entries) {
						if (entries.some(function (e) { return e.isIntersecting; }) && det.open) {
							renderLayerEoy(layerIdx);
						}
					}, { rootMargin: "240px" });
					eoyIo.observe(det);
				}
			})(idx, details);
		}
	}

	function renderLayerEoy(idx) {
		var canvas = document.querySelector('.tm-layer-eoy-canvas[data-layer-idx="' + idx + '"]');
		if (!canvas || !state.data) return;
		var key = "layer-eoy-" + idx;
		var targetH = Math.max(220, Math.min(580, 34 + state.data.tokens.length * 16));
		var heightPx = targetH + "px";
		if (canvas.style.height !== heightPx) canvas.style.height = heightPx;
		if (!state.platforms[key] || state.platforms[key].canvas !== canvas) {
			var fixedLayer = idx + 1;
			state.platforms[key] = setupCanvas(canvas, function (ctx, w, h) {
				if (state.data) drawResidualEOYCanvas(ctx, w, h, state.data, { fixedLayer: fixedLayer, hoverKey: key });
			});
			state.platforms[key].canvas = canvas;
			bindResidualCanvasEvents(canvas, function () {
				return { fixedLayer: fixedLayer, hoverKey: key };
			}, key);
		}
		updateResidualDisplay(key, state.data, idx + 1, state.source || "both",
			!!state.diffOnly && (state.source || "both") === "both");
		state.platforms[key].request();
		var readout = document.querySelector('.tm-layer-eoy-hover[data-eoy-hover="' + idx + '"]');
		if (readout && !readout.textContent && state.residualMeta && state.residualMeta.layers[idx]) {
			var ml = state.residualMeta.layers[idx];
			readout.textContent = (DE() ? "Top-Wort nach dieser Schicht: " : "top word after this layer: ") + ml.topLabel + " (" + Math.round((ml.topProb || 0) * 100) + "%)";
		}
	}

	function refreshOpenLayerEoy() {
		document.querySelectorAll(".tm-layer-eoy-subbox[open]").forEach(function (det) {
			if (!styleVisible(det)) {
				det._tmEoyDirty = true;
				return;
			}
			det._tmEoyDirty = false;
			var card = det.closest(".tm-layer-card");
			if (!card) return;
			var idx = parseInt(card.getAttribute("data-layer-idx"), 10);
			if (!isNaN(idx)) renderLayerEoy(idx);
		});
	}

	/* ── residual-stream music ────────────────────────────────── */

	var MUSIC = {
		sr: 44100,
		table: 4096,
		baseMidi: 48,
		scale: [0, 2, 4, 7, 9],
		ampDepth: 0.7,
		drive: 1.2,
		reverbSecs: 2,
		reverbWet: 0.35,
		volume: 0.8,
		fadeInMs: 20,
		fadeOutMs: 350
	};

	function fft(re, im, inverse) {
		var n = re.length;
		var i, j, k, len, half, ang, wlenr, wleni, wr, wi, ur, ui, vr, vi, nwr;
		for (i = 1, j = 0; i < n; i++) {
			var bit = n >> 1;
			for (; j & bit; bit >>= 1) j ^= bit;
			j ^= bit;
			if (i < j) {
				var tr = re[i]; re[i] = re[j]; re[j] = tr;
				var ti = im[i]; im[i] = im[j]; im[j] = ti;
			}
		}
		for (len = 2; len <= n; len <<= 1) {
			half = len >> 1;
			ang = (inverse ? 2 : -2) * Math.PI / len;
			wlenr = Math.cos(ang);
			wleni = Math.sin(ang);
			for (i = 0; i < n; i += len) {
				wr = 1; wi = 0;
				for (k = 0; k < half; k++) {
					ur = re[i + k]; ui = im[i + k];
					vr = re[i + k + half] * wr - im[i + k + half] * wi;
					vi = re[i + k + half] * wi + im[i + k + half] * wr;
					re[i + k] = ur + vr; im[i + k] = ui + vi;
					re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
					nwr = wr * wlenr - wi * wleni;
					wi = wr * wleni + wi * wlenr;
					wr = nwr;
				}
			}
		}
		if (inverse) {
			for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
		}
	}

	function dftReal(x) {
		var N = x.length;
		var M = 1;
		while (M < 2 * N - 1) M <<= 1;
		var ar = new Float64Array(M), ai = new Float64Array(M);
		var br = new Float64Array(M), bi = new Float64Array(M);
		var n, m, nn, mm, angle, c, s;
		for (n = 0; n < N; n++) {
			nn = (n * n) % (2 * N);
			angle = -Math.PI * nn / N;
			c = Math.cos(angle); s = Math.sin(angle);
			ar[n] = x[n] * c;
			ai[n] = x[n] * s;
		}
		br[0] = 1; bi[0] = 0;
		for (m = 1; m < N; m++) {
			mm = (m * m) % (2 * N);
			angle = Math.PI * mm / N;
			c = Math.cos(angle); s = Math.sin(angle);
			br[m] = c; bi[m] = s;
			br[M - m] = c; bi[M - m] = s;
		}
		fft(ar, ai, false);
		fft(br, bi, false);
		for (n = 0; n < M; n++) {
			var rr = ar[n] * br[n] - ai[n] * bi[n];
			var ii = ar[n] * bi[n] + ai[n] * br[n];
			ar[n] = rr; ai[n] = ii;
		}
		fft(ar, ai, true);
		var outR = new Float64Array(N), outI = new Float64Array(N);
		for (n = 0; n < N; n++) {
			nn = (n * n) % (2 * N);
			angle = -Math.PI * nn / N;
			c = Math.cos(angle); s = Math.sin(angle);
			outR[n] = c * ar[n] - s * ai[n];
			outI[n] = c * ai[n] + s * ar[n];
		}
		return { re: outR, im: outI };
	}

	function inverseReal(specR, specI, size) {
		var re = new Float64Array(size);
		var im = new Float64Array(size);
		var half = size >> 1;
		for (var k = 1; k < half; k++) {
			re[k] = specR[k]; im[k] = specI[k];
			re[size - k] = specR[k]; im[size - k] = -specI[k];
		}
		re[half] = specR[half] || 0;
		fft(re, im, true);
		return re;
	}

	function peak(table) {
		var best = 0;
		for (var i = 0; i < table.length; i++) {
			var v = Math.abs(table[i]);
			if (v > best) best = v;
		}
		if (best > 1e-9) {
			for (var j = 0; j < table.length; j++) table[j] /= best;
		}
		return table;
	}

	function binRow(values, maxN) {
		if (values.length <= maxN) return values;
		var out = new Array(maxN);
		for (var i = 0; i < maxN; i++) {
			var a = Math.floor(i * values.length / maxN);
			var b = Math.max(a + 1, Math.floor((i + 1) * values.length / maxN));
			var s = 0;
			for (var k = a; k < b; k++) s += values[k];
			out[i] = s / (b - a);
		}
		return out;
	}

	function cyclesFromRows(rows, fmax, bright) {
		var L = rows.length;
		if (!L || !rows[0] || !rows[0].length) return [];
		var D = rows[0].length;
		var km = Math.max(1, Math.min(
			Math.floor(0.45 * MUSIC.sr / Math.max(1, fmax)),
			MUSIC.table / 2 - 1,
			Math.floor(D / 2),
			1000
		));
		var out = [];
		for (var l = 0; l < L; l++) {
			var row = rows[l];
			var mean = 0;
			for (var d = 0; d < D; d++) mean += row[d];
			mean /= D;
			var centered = new Float64Array(D);
			for (var j = 0; j < D; j++) centered[j] = row[j] - mean;
			var f = dftReal(centered);
			var specR = new Float64Array(MUSIC.table / 2 + 1);
			var specI = new Float64Array(MUSIC.table / 2 + 1);
			var expo = 1 + (bright[l] || 0);
			for (var k = 1; k <= km; k++) {
				var scale = Math.pow(k, -expo);
				specR[k] = f.re[k] * scale;
				specI[k] = f.im[k] * scale;
			}
			out.push(peak(inverseReal(specR, specI, MUSIC.table)));
		}
		return out;
	}

	function audioContext() {
		if (state.music.ctx) return state.music.ctx;
		var Ctor = window.AudioContext || window.webkitAudioContext;
		if (!Ctor) return null;
		try { state.music.ctx = new Ctor(); } catch (e) { state.music.ctx = null; }
		return state.music.ctx;
	}

	function musicSourceDelta(layer, source) {
		var out = [];
		var T = layer.h_in ? layer.h_in.length : 0;
		for (var t = 0; t < T; t++) {
			var a = layer.h_in[t] || [];
			var b = layer.h_attn[t] || [];
			var c = layer.h_out[t] || [];
			var row = [];
			for (var k = 0; k < Math.max(a.length, b.length, c.length); k++) {
				var v = 0;
				if (source === "attn") v = (b[k] || 0) - (a[k] || 0);
				else if (source === "ffn") v = (c[k] || 0) - (b[k] || 0);
				else v = (c[k] || 0) - (a[k] || 0);
				row.push(v);
			}
			out.push(row);
		}
		return out;
	}

	function buildMusicMeta(tokenIndex, options) {
		var data = state.data || readData();
		if (!data || tokenIndex == null || tokenIndex < 0 || tokenIndex >= data.tokens.length) return null;
		options = options || {};
		var source = options.source || state.source || "both";
		var layerMs = Math.max(120, Number(options.layerMs) || 400);
		var forAudio = !!options.forAudio;
		var L = data.L;
		var anchors = data.anchors;
		var stats = [];
		var norms = [];
		for (var l = 0; l < L; l++) {
			var tr = data.trace[l];
			var hIn = (tr.h_in[tokenIndex] || []);
			var hAttn = (tr.h_attn[tokenIndex] || []);
			var hOut = (tr.h_out[tokenIndex] || []);
			var delta = [];
			for (var k = 0; k < data.d; k++) {
				var v = 0;
				if (source === "attn") v = (hAttn[k] || 0) - (hIn[k] || 0);
				else if (source === "ffn") v = (hOut[k] || 0) - (hAttn[k] || 0);
				else v = (hOut[k] || 0) - (hIn[k] || 0);
				delta.push(v);
			}
			var norm = vecNorm(delta);
			var row = null, flat = null;
			if (forAudio) {
				row = musicSourceDelta(tr, source);
				flat = [];
				for (var t = 0; t < row.length; t++) {
					for (var q = 0; q < row[t].length; q++) flat.push(row[t][q]);
				}
			}
			var lens = computeLogitScores(hOut, anchors, 1);
			var top = lens[0] || { word: "", prob: 0, logit: 0 };
			var sumExp = 0;
			var maxLogit = -Infinity;
			for (var li = 0; li < lens.length; li++) if (lens[li].logit > maxLogit) maxLogit = lens[li].logit;
			var probs = lens.map(function (rowL) {
				var p = Math.exp(rowL.logit - maxLogit);
				sumExp += p;
				return p;
			});
			var entropy = 0;
			if (probs.length > 1 && sumExp > 0) {
				for (var pi = 0; pi < probs.length; pi++) {
					var pr = probs[pi] / sumExp;
					if (pr > 1e-12) entropy -= pr * Math.log(pr);
				}
				entropy /= Math.log(probs.length);
			}
			stats.push({
				layer: l,
				layerLabel: "L" + (l + 1),
				updateNorm: norm,
				logNorm: Math.log1p(norm),
				topWord: top.word || "",
				topLabel: display(top.word || ""),
				topProb: top.prob || 0,
				top5: lens.slice(0, 5).map(function (rowT) {
					return { word: rowT.word, prob: rowT.prob };
				}),
				entropy: clamp(entropy, 0, 1),
				flat: flat || [],
				delta: delta
			});
			norms.push(Math.log1p(norm));
		}
		var sorted = norms.slice().sort(function (a, b) { return a - b; });
		var lo = percentile(sorted, 5);
		var hi = percentile(sorted, 95);
		var maxSemi = 0;
		for (var s = 0; s < stats.length; s++) {
			stats[s].loudness = clamp((stats[s].logNorm - lo) / (hi - lo + 1e-9), 0, 1);
			if (!isFinite(stats[s].loudness)) stats[s].loudness = 0.5;
			var h = hashText((stats[s].topWord || "") + "|" + (s + 1));
			stats[s].semitone = MUSIC.scale[(h >>> 8) % MUSIC.scale.length];
			if (stats[s].semitone > maxSemi) maxSemi = stats[s].semitone;
			stats[s].row = forAudio ? binRow(stats[s].flat, 256) : [];
		}
		if (forAudio) {
			var rowLen = 0;
			for (var ri = 0; ri < stats.length; ri++) rowLen = Math.max(rowLen, stats[ri].row.length);
			for (var rj = 0; rj < stats.length; rj++) {
				while (stats[rj].row.length < rowLen) stats[rj].row.push(0);
			}
		}
		return {
			data: data,
			tokenIndex: tokenIndex,
			tokenLabel: display(data.tokens[tokenIndex]),
			source: source,
			layerMs: layerMs,
			layers: stats,
			f0: 440 * Math.pow(2, (MUSIC.baseMidi - 69) / 12),
			maxSemitone: maxSemi
		};
	}

	function synthDry(meta) {
		if (!meta || !meta.layers.length) return null;
		var layers = meta.layers;
		var L = layers.length;
		var f0 = meta.f0;
		var fmax = f0 * Math.pow(2, meta.maxSemitone / 12);
		var bright = layers.map(function (l) { return l.entropy; });
		var rows = layers.map(function (l) { return l.row; });
		var cycles = cyclesFromRows(rows, fmax, bright);
		var step = Math.max(1, Math.round(MUSIC.sr * meta.layerMs / 1000));
		var total = step * L;
		var left = new Float32Array(total);
		var right = new Float32Array(total);
		var phase = 0;
		var tb = MUSIC.table;
		var T = meta.data.tokens.length;
		var panPos = T > 1 ? (meta.tokenIndex / (T - 1)) * 2 - 1 : 0;
		var pan = panPos * 0.35;
		var gl = Math.cos((0.5 + pan * 0.5) * Math.PI / 2);
		var gr = Math.sin((0.5 + pan * 0.5) * Math.PI / 2);
		for (var i = 0; i < total; i++) {
			var pos = i / step;
			var l0 = Math.min(L - 1, Math.floor(pos));
			var l1 = Math.min(L - 1, l0 + 1);
			var frac = pos - Math.floor(pos);
			var w = smoothstep(frac);
			var semiMix = layers[l0].semitone * (1 - w) + layers[l1].semitone * w;
			var amp0 = (1 - MUSIC.ampDepth) + MUSIC.ampDepth * Math.pow(layers[l0].loudness, 0.7);
			var amp1 = (1 - MUSIC.ampDepth) + MUSIC.ampDepth * Math.pow(layers[l1].loudness, 0.7);
			var amp = amp0 * (1 - w) + amp1 * w;
			phase += f0 * Math.pow(2, semiMix / 12) / MUSIC.sr;
			phase -= Math.floor(phase);
			var ph = phase * tb;
			var i0 = Math.floor(ph) % tb;
			var i1 = (i0 + 1) % tb;
			var fq = ph - Math.floor(ph);
			var c0 = cycles[l0] || cycles[0];
			var c1 = cycles[l1] || cycles[0];
			var s0 = c0[i0] * (1 - fq) + c0[i1] * fq;
			var s1 = c1[i0] * (1 - fq) + c1[i1] * fq;
			var y = (s0 * (1 - w) + s1 * w) * amp;
			left[i] = y * gl;
			right[i] = y * gr;
		}
		var fi = Math.min(total, Math.round(MUSIC.sr * MUSIC.fadeInMs / 1000));
		var fo = Math.min(total, Math.round(MUSIC.sr * MUSIC.fadeOutMs / 1000));
		for (var j = 0; j < fi; j++) {
			var inGain = fi === 1 ? 1 : j / (fi - 1);
			left[j] *= inGain; right[j] *= inGain;
		}
		for (var k = 0; k < fo; k++) {
			var outGain = fo === 1 ? 0 : (fo - 1 - k) / (fo - 1);
			left[total - fo + k] *= outGain;
			right[total - fo + k] *= outGain;
		}
		var peakV = 0;
		for (var p = 0; p < total; p++) {
			peakV = Math.max(peakV, Math.abs(left[p]), Math.abs(right[p]));
		}
		var inv = peakV > 1e-9 ? 1 / peakV : 1;
		var dr = MUSIC.drive;
		var denom = Math.tanh(dr) || 1;
		var gain = 0.9 * MUSIC.volume;
		for (var q = 0; q < total; q++) {
			left[q] = Math.tanh(left[q] * inv * dr) / denom * gain;
			right[q] = Math.tanh(right[q] * inv * dr) / denom * gain;
		}
		return { left: left, right: right, durationSec: total / MUSIC.sr, sampleRate: MUSIC.sr };
	}

	function buildMusicPayload(tokenIndex, options) {
		var audioOpts = Object.assign({}, options || {}, { forAudio: true });
		var meta = buildMusicMeta(tokenIndex, audioOpts);
		if (!meta) return null;
		var dry = synthDry(meta);
		if (!dry) return null;
		return {
			tokenIndex: meta.tokenIndex,
			tokenLabel: meta.tokenLabel,
			source: meta.source,
			layerMs: meta.layerMs,
			layers: meta.layers.map(function (l) {
				return {
					layer: l.layer,
					layerLabel: l.layerLabel,
					updateNorm: l.updateNorm,
					loudness: l.loudness,
					semitone: l.semitone,
					topWord: l.topWord,
					topProb: l.topProb,
					entropy: l.entropy
				};
			}),
			left: dry.left,
			right: dry.right,
			durationSec: dry.durationSec,
			sampleRate: dry.sampleRate
		};
	}

	function makeImpulse(ctx, n) {
		var buf = ctx.createBuffer(2, n, MUSIC.sr);
		var seed = 1;
		function rnd() {
			seed |= 0;
			seed = (seed + 0x6D2B79F5) | 0;
			var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		}
		function gauss() {
			var u = 0, v = 0;
			while (u === 0) u = rnd();
			while (v === 0) v = rnd();
			return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
		}
		for (var c = 0; c < 2; c++) {
			var data = buf.getChannelData(c);
			var sm = new Float32Array(n);
			var sumSq = 0;
			for (var i = 0; i < n; i++) {
				var t = i / MUSIC.sr;
				sm[i] = gauss() * Math.exp(-6.9 * t / MUSIC.reverbSecs);
			}
			for (var j = 0; j < n; j++) {
				var acc = 0, cnt = 0;
				for (var q = -2; q <= 3; q++) {
					var idx = j + q;
					if (idx >= 0 && idx < n) { acc += sm[idx]; cnt++; }
				}
				sm[j] = cnt ? acc / cnt : 0;
				sumSq += sm[j] * sm[j];
			}
			var norm = Math.sqrt(sumSq) + 1e-9;
			for (var w = 0; w < n; w++) data[w] = sm[w] / norm;
		}
		return buf;
	}

	function makeBuffer(ctx, left, right) {
		var buf = ctx.createBuffer(2, left.length, MUSIC.sr);
		buf.copyToChannel(left, 0);
		buf.copyToChannel(right, 1);
		return buf;
	}

	function renderAudio(payload) {
		var ctx = audioContext();
		if (!ctx) return Promise.reject(new Error("Web Audio unavailable"));
		var OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
		if (!OfflineCtor) return Promise.resolve(makeBuffer(ctx, payload.left, payload.right));
		var revN = Math.round(MUSIC.sr * MUSIC.reverbSecs);
		var offline = null;
		try { offline = new OfflineCtor(2, payload.left.length + revN, MUSIC.sr); }
		catch (e) { offline = null; }
		if (!offline) return Promise.resolve(makeBuffer(ctx, payload.left, payload.right));
		var dry = makeBuffer(offline, payload.left, payload.right);
		var src = offline.createBufferSource();
		src.buffer = dry;
		var dryGain = offline.createGain();
		dryGain.gain.value = 1 - MUSIC.reverbWet;
		var conv = offline.createConvolver();
		conv.normalize = false;
		conv.buffer = makeImpulse(offline, revN);
		var wetGain = offline.createGain();
		wetGain.gain.value = MUSIC.reverbWet * 2;
		src.connect(dryGain);
		dryGain.connect(offline.destination);
		src.connect(conv);
		conv.connect(wetGain);
		wetGain.connect(offline.destination);
		src.start(0);
		var fallback = function () { return makeBuffer(ctx, payload.left, payload.right); };
		return new Promise(function (resolve) {
			var settled = false;
			var timer = setTimeout(function () {
				if (settled) return;
				settled = true;
				resolve(fallback());
			}, 1400);
			offline.startRendering().then(function (buffer) {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				resolve(buffer);
			}, function () {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				resolve(fallback());
			});
		});
	}

	function stopMusic(keepStatus) {
		state.music.request++;
		if (state.music.source) {
			try { state.music.source.onended = null; state.music.source.stop(0); } catch (e) { /* already stopped */ }
			try { state.music.source.disconnect(); } catch (e2) { /* ignore */ }
			state.music.source = null;
		}
		if (state.music.raf) {
			cancelAnimationFrame(state.music.raf);
			state.music.raf = 0;
		}
		state.music.playing = null;
		state.music.status = "idle";
		var statusEl = byId("tm-music-status");
		if (!keepStatus && statusEl) statusEl.textContent = DE() ? "Bereit: Token wählen, dann Play." : "Ready: choose a token, then Play.";
		renderMusicActive();
	}

	function selectToken(index, redraw) {
		if (!state.data) return;
		if (index < 0 || index >= state.data.tokens.length) return;
		if (state.selectedToken !== index) stopMusic(true);
		state.selectedToken = index;
		state.highlightWord = state.data.tokens[index];
		syncLayerControl();
		if (redraw !== false) refreshNow(true);
	}

	function refreshNow(force) {
		if (!state.node) return;
		var data = readData();
		if (!data) return;
		state.data = data;
		ensureSelected(data);
		syncLayerControl();
		var dims = data.d;
		var modelChanged = state.lastModelD !== dims;
		if (modelChanged) {
			state.lastModelD = dims;
			state.viewDims = dims === 2 ? 2 : 3;
			state.dimX = 0;
			state.dimY = 1;
			state.dimZ = 2;
			state.raw2dDisplay = null;
			state.cells = null;
			state.bubbles = null;
			state._bubbleKey = "";
			state._raw3dCache = null;
			state._bubbleData = null;
			state._raw3dReady = false;
			state._raw3dShowLoading = true;
			state._raw3dToken = (state._raw3dToken || 0) + 1;
			state.boundsCache = {};
			hide3DLoading();
		}
		if (dims < 2) {
			state.node.hidden = true;
			state.node.removeAttribute("data-raw-ready");
			clearTimeout(state._rawBusyTimer);
			state._raw3dToken = (state._raw3dToken || 0) + 1;
			hide3DLoading();
			hideRawBusy();
		} else {
			state.node.hidden = false;
			if (!state.viewDims) state.viewDims = dims === 2 ? 2 : 3;
			if (state.viewDims > dims) state.viewDims = dims === 2 ? 2 : 3;
			normalizeProjectionDims(data);
			if (styleVisible(state.node)) {
				var busyText = window.isTraining
					? (DE() ? "Training · aktualisiere Voronoi…" : "Training · updating Voronoi…")
					: (state.viewDims === 2
						? (DE() ? "Berechne 2D-Voronoi in d" + state.dimX + " × d" + state.dimY + "…" : "Computing 2D Voronoi in d" + state.dimX + " × d" + state.dimY + "…")
						: (DE() ? "Baue 3D-Voronoi-Blasen…" : "Building 3D Voronoi bubbles…"));
				showRawBusy(busyText);
				state.projectionMode = state.viewDims === 2 ? "voronoi2d" : "voronoi3d";
				populateDimSelects(data);
				renderRawDimButtons(data);
				renderGridMode(data);
				renderSpaceHeader(data);
				if (state.viewDims === 2) {
					updateRaw2DDisplay(data);
					renderRaw2D(data);
					renderLegend(data);
				} else {
					renderRaw3D(data);
				}
				updateReadout(data);
				state.node.removeAttribute("data-raw-dirty");
				state.node.setAttribute("data-raw-ready", "1");
				if (!window.isTraining && state.viewDims === 2) hideRawBusySoon(180);
			} else {
				state.node.setAttribute("data-raw-dirty", "1");
			}
		}
		if (isResidualVisible() || state.music.playing) {
			renderResidualEOY(data);
		} else {
			updateResidualDisplay("residualEoy", data, clamp(state.layer, 0, data.L),
				state.source || "both", !!state.diffOnly && (state.source || "both") === "both");
		}
		ensureLayerEoyPlots(data);
		if (force) state.lastRefresh = performance.now();
	}

	function buildLightTrace(pending) {
		if (!pending || !pending.weights || !pending.weights.length) return false;
		if (typeof window.forwardOneLayer !== "function" || typeof window.embedTokensWithPE !== "function") return false;
		var tokens = pending.knownTokens;
		if (!tokens || !tokens.length) return false;
		try {
			var h = (pending.h0 || pending.tokensWithPositional || []).map(function (row) { return row.slice(); });
			if (!h.length) h = window.embedTokensWithPE(tokens, pending.d_model);
			var trace = [];
			var prevCollect = window.__tmCollectLayerTrace;
			window.__tmCollectLayerTrace = false;
			try {
				for (var l = 0; l < pending.n_layers; l++) {
					var layer = pending.weights[l];
					if (!layer) return false;
					var hIn = h.map(function (row) { return row.slice(); });
					var res = window.forwardOneLayer(h, layer, pending.d_model, pending.n_heads, tokens, null, null);
					trace.push({
						h_in: hIn,
						h_attn: res.h_attn,
						h_out: res.h_out,
						headData: res.headData,
						tokenStrings: tokens,
						normH: res.normH,
						concat: res.concat,
						projected: res.projected,
						Wo: layer.attention.output,
						gamma: layer.gamma,
						beta: layer.beta,
						ffn: null
					});
					h = res.h_out;
				}
			} finally {
				window.__tmCollectLayerTrace = prevCollect;
			}
			window.__tmLayerTrace = trace;
			return true;
		} catch (e) { return false; }
	}

	function ensurePendingVisualization(force) {
		if (state._runningPending) return false;
		if (!state.node || (!isAnyVisible() && !force)) return false;
		var pending = window.__tmFullVizPending;
		if (!pending) return false;
		var pendingD = pending.d_model;
		var traceD = (window.__tmLayerTrace && window.__tmLayerTrace[0] &&
			window.__tmLayerTrace[0].h_in && window.__tmLayerTrace[0].h_in[0])
			? window.__tmLayerTrace[0].h_in[0].length : 0;
		var notRun = pending !== window.__tmFullVizLastPayload;
		var stale = notRun && (!traceD || Number(traceD) !== Number(pendingD) || !!window.isTraining);
		if (!stale) return false;
		state._runningPending = true;
		try {
			if (buildLightTrace(pending)) {
				state._lightTracePayload = pending;
				return true;
			}
			if (typeof window._runFullTransformerVisualization === "function") {
				window._runFullTransformerVisualization(pending);
				return true;
			}
			if (typeof window.ensureFullTransformerVisualization === "function") {
				window.ensureFullTransformerVisualization(true);
				return true;
			}
		} catch (e) { /* ignore */ } finally {
			state._runningPending = false;
		}
		return false;
	}

	function scheduleRefresh(force) {
		if (!state.node) return;
		if (window.__tmPlotDragging) return;
		if (ensurePendingVisualization(force)) { /* a fresh trace is ready now */ }
		var now = performance.now();
		if (!force && window.isTraining && now - state.lastRefresh < 200) {
			state.refreshPending = true;
			if (!state._pendingTimer) {
				state._pendingTimer = setTimeout(function () {
					state._pendingTimer = 0;
					if (state.refreshPending) {
						state.refreshPending = false;
						if (isAnyVisible()) refreshNow(false);
					}
				}, 220);
			}
			return;
		}
		if (!force && state.refreshPending) return;
		state.refreshPending = true;
		requestAnimationFrame(function () {
			state.refreshPending = false;
			if (!isAnyVisible() && !force) {
				state.node.setAttribute("data-raw-dirty", "1");
				return;
			}
			state.node.removeAttribute("data-raw-dirty");
			refreshNow(force);
		});
	}

	function init() {
		if (state.ready) return;
		var node = byId("tm-raw-lab");
		if (!node) return;
		state.node = node;
		state.ready = true;
		bindControls();
		var layerHost = byId("ffn-equations-container");
		if (layerHost && window.MutationObserver && !state._layerObserver) {
			var pendingEnsure = 0;
			state._layerObserver = new MutationObserver(function () {
				if (pendingEnsure) return;
				pendingEnsure = setTimeout(function () {
					pendingEnsure = 0;
					if (state.data) {
						ensureLayerEoyPlots(state.data);
						refreshOpenLayerEoy();
					}
				}, 80);
			});
			state._layerObserver.observe(layerHost, { childList: true, subtree: false });
		}
		setTimeout(function () {
			if (state.data) {
				ensureLayerEoyPlots(state.data);
				refreshOpenLayerEoy();
			}
		}, 900);
		setTimeout(function () {
			if (state.data) {
				ensureLayerEoyPlots(state.data);
				refreshOpenLayerEoy();
			}
		}, 2200);
		if (window.IntersectionObserver) {
			var visObserver = new IntersectionObserver(function (entries) {
				if (entries.some(function (e) { return e.isIntersecting; })) scheduleRefresh(true);
			}, { rootMargin: "240px" });
			visObserver.observe(node);
			var resNode = byId("tm-residual-music");
			if (resNode) visObserver.observe(resNode);
		}
		window.addEventListener("tm:transformer-data", function () {
			ensurePendingVisualization();
			scheduleRefresh(false);
			setTimeout(function () {
				if (state.data) {
					ensureLayerEoyPlots(state.data);
					refreshOpenLayerEoy();
				}
			}, 350);
		});
		window.addEventListener("tm:training-tick", function () { scheduleRefresh(false); });
		window.addEventListener("tm:training-end", function () {
			state.boundsCache = {};
			hideRawBusy();
			scheduleRefresh(true);
		});
		window.addEventListener("tm:theme", function () { scheduleRefresh(true); });
		if (window.__MN_DARK && window.__MN_DARK.onChange) {
			window.__MN_DARK.onChange(function () { scheduleRefresh(true); });
		}
		window.addEventListener("resize", function () { scheduleRefresh(true); });
		setInterval(function () {
			if (window.isTraining || state.music.playing) return;
			if (!isAnyVisible()) return;
			if (ensurePendingVisualization()) {
				state._lastSig = "";
				return;
			}
			var data = readData();
			if (!data) return;
			var sig = data.d + "|" + data.version + "|" + data.L + "|" + data.tokens.length + "|" + data.anchors.length;
			if (sig !== state._lastSig) {
				state._lastSig = sig;
				scheduleRefresh(false);
			}
		}, 1600);
		if (isAnyVisible()) ensurePendingVisualization(false);
		var data = readData();
		if (data) {
			if (isAnyVisible()) refreshNow(true);
			else scheduleRefresh(false);
		} else if (isAnyVisible() && typeof window.ensureFullTransformerVisualization === "function") {
			try { window.ensureFullTransformerVisualization(false); } catch (e) { /* ignore */ }
		}
	}

	window.TMRawLab = {
		init: init,
		refresh: function () { scheduleRefresh(true); },
		refreshLayerEoy: function () {
			if (!state.data) return;
			ensureLayerEoyPlots(state.data);
			refreshOpenLayerEoy();
		},
		state: state,
		readData: readData,
		computeVoronoiCells: computeVoronoiCells,
		computeVoronoiCells3D: computeVoronoiCells3D,
		computeLogitScores: computeLogitScores,
		fitBounds: fitBounds,
		residualLayout: residualCanvasLayout,
		residualPair: residualPair,
		residualMatrices: residualMatrices,
		residualStateVector: residualStateVector,
		buildMusicMeta: function (tokenIndex, options) { return buildMusicMeta(tokenIndex, options); },
		buildMusicPayload: function (tokenIndex, options) { return buildMusicPayload(tokenIndex, options); },
		playMusic: playMusic,
		stopMusic: stopMusic,
		selectToken: function (index) { selectToken(index, true); },
		debugSnapshot: function () {
			var d = state.data;
			if (!d) return null;
			return {
				d_model: d.d,
				layers: d.L,
				tokens: d.tokens.slice(),
				anchors: d.anchors.map(function (a) { return { word: a.word, vec: a.vec.slice(0, Math.min(3, d.d)) }; }),
				selectedToken: state.selectedToken,
				layer: state.layer,
				viewDims: state.viewDims,
				dimX: state.dimX,
				dimY: state.dimY,
				dimZ: state.dimZ,
				rawHidden: !!state.node && state.node.hidden,
				loading3d: (function () { var el = byId("tm-raw-3d-loading"); return !!(el && !el.hidden); })(),
				source: state.source,
				diffOnly: state.diffOnly,
				projection: state.projectionMode,
				bubbles: state.bubbles ? state.bubbles.map(function (c) { return { word: c.word, faces: c.faces.length, empty: c.empty }; }) : null,
				bounds: state.boundsCache,
				cells: state.cells ? state.cells.map(function (c) { return { word: c.word, points: c.polygon.length, empty: c.empty }; }) : null,
				residualLayers: document.querySelectorAll("[data-residual-layer]").length,
				layerEoySubboxes: document.querySelectorAll(".tm-layer-eoy-subbox").length,
				residualDisplay: (function () {
					var disp = state.residualDisplays.residualEoy;
					return disp ? { tokens: disp.T, dims: disp.D, animating: !!disp.raf, duration: disp.duration, start: disp.start, sig: disp.sig } : null;
				})(),
				playing: !!state.music.playing
			};
		}
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 0); });
	} else {
		setTimeout(init, 0);
	}
})();
