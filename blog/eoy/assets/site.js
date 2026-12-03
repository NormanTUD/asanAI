/* TEN MINUTES — shared behaviour. No dependencies. */
(function () {
	"use strict";

	var TM = window.TM = window.TM || {};
	var storage = {
		get: function (key, fallback) {
			try {
				var raw = localStorage.getItem(key);
				return raw === null ? fallback : JSON.parse(raw);
			} catch (e) { return fallback; }
		},
		set: function (key, value) {
			try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
		},
		remove: function (key) {
			try { localStorage.removeItem(key); } catch (e) {}
		}
	};

	TM.storage = storage;

	function readLang() {
		var embedLang = (window.__ASANAI_EOY_LANG__ || "").toLowerCase();
		if (embedLang === "de" || embedLang === "en") return { lang: embedLang, source: "embed" };
		var params = new URLSearchParams(window.location.search);
		var requested = (params.get("lang") || "").toLowerCase();
		// Proxy URLs look like ?eoy/1?lang=de&height=1500, where URLSearchParams
		// sees the key "eoy/1?lang" instead of "lang". Pick that up as well.
		if (requested !== "de" && requested !== "en") {
			var nested = (window.location.search || "").match(/[?&]lang=(de|en)\b/i);
			if (nested) requested = nested[1].toLowerCase();
		}
		if (requested === "de" || requested === "en") return { lang: requested, source: "url" };
		var serverLang = (window.__ASANAI_SERVER_LANG__ || "").toLowerCase();
		if (serverLang === "de" || serverLang === "en") return { lang: serverLang, source: "server" };
		var choice = "";
		try { choice = (localStorage.getItem("tm_lang_choice") || "").toLowerCase(); } catch (e) {}
		if (choice === "de" || choice === "en") return { lang: choice, source: "stored" };
		var match = document.cookie.match(/(?:^|;\s*)tm_lang=(de|en)\b/);
		if (match) return { lang: match[1], source: "cookie" };
		return { lang: "en", source: "default" };
	}

	function syncLangPreference(source) {
		// A URL visit must stay overridable; only the switcher stores an explicit choice.
		if (source !== "default") {
			try { localStorage.setItem("tm_lang", currentLang); } catch (e) {}
			document.cookie = "tm_lang=" + currentLang + "; path=/; SameSite=Lax";
		}
		try {
			var url = new URL(window.location.href);
			// Nested proxy URLs (?eoy/1?lang=de) must not be rebuilt with
			// URLSearchParams, which would percent-encode the proxied path.
			if (/(^|[?&])eoy\//.test(url.search || "")) return;
			var requested = (url.searchParams.get("lang") || "").toLowerCase();
			if (currentLang === "de") {
				if (requested !== "de") url.searchParams.set("lang", "de");
			} else if (requested) {
				url.searchParams.delete("lang");
			}
			var next = url.pathname + url.search + url.hash;
			var current = window.location.pathname + window.location.search + window.location.hash;
			if (next !== current) window.history.replaceState(null, "", next);
		} catch (e) {}
	}

	var resolvedLang = readLang();
	var currentLang = resolvedLang.lang;
	syncLangPreference(resolvedLang.source);
	var inlineLangDemo = false;
	var langDetected = false;
	TM.lang = function () { return currentLang; };

	function hasInlineLangDemo() {
		return Array.prototype.some.call(document.querySelectorAll("script:not([src])"), function (script) {
			var type = (script.getAttribute("type") || "").toLowerCase();
			if (type && type !== "text/javascript" && type !== "module") return false;
			return /\bTM\.lang\s*\(/.test(script.textContent || "");
		});
	}

	function hasServerLangContent() {
		return document.body && document.body.getAttribute("data-tm-reload-lang") === "1";
	}

	function smoothReload() {
		try { sessionStorage.setItem("tm_scroll", String(window.scrollY)); } catch (e) {}
		window.location.reload();
	}

	function restoreScroll() {
		var raw = null;
		try { raw = sessionStorage.getItem("tm_scroll"); } catch (e) {}
		if (raw === null) return;
		var y = parseInt(raw, 10);
		if (isNaN(y)) return;
		function go() { window.scrollTo(0, y); }
		go();
		requestAnimationFrame(go);
		setTimeout(go, 250);
		setTimeout(go, 800);
		setTimeout(function () {
			try { sessionStorage.removeItem("tm_scroll"); } catch (e) {}
		}, 900);
	}

	function tmTocSetOpen(open) {
		var wrap = document.querySelector(".tm-toc__details");
		var summary = document.querySelector(".tm-toc__summary");
		var panel = document.querySelector(".tm-toc__panel");
		if (!wrap || !summary || !panel) return;
		open = !!open;
		wrap.classList.toggle("is-open", open);
		summary.setAttribute("aria-expanded", open ? "true" : "false");
		panel.hidden = !open;
	}

	function refreshChrome() {
		var toc = document.querySelector(".tm-toc");
		var tocDetails = toc && toc.querySelector(".tm-toc__details");
		var wasOpen = !!(tocDetails && tocDetails.classList.contains("is-open"));
		document.querySelectorAll(".tm-toc, .chapter-heading").forEach(function (node) {
			node.parentNode.removeChild(node);
		});
		document.body.classList.remove("has-toc");
		initTOC();
		if (wasOpen) tmTocSetOpen(true);
	}

	TM.setLang = function (lang) {
		lang = lang === "de" ? "de" : "en";
		if (lang === currentLang) return;
		if (!langDetected) {
			inlineLangDemo = hasInlineLangDemo();
			langDetected = true;
		}
		var previous = currentLang;
		currentLang = lang;
		try {
			localStorage.setItem("tm_lang_choice", lang);
			localStorage.setItem("tm_lang", lang);
		} catch (e) {}
		document.cookie = "tm_lang=" + lang + "; path=/; SameSite=Lax";
		try {
			var url = new URL(window.location.href);
			if (lang === "de") url.searchParams.set("lang", "de");
			else url.searchParams.delete("lang");
			window.history.replaceState(null, "", url.pathname + url.search + url.hash);
		} catch (e) {}
		if (hasServerLangContent() || (inlineLangDemo && !window.__tmLiveLang)) {
			smoothReload();
			return;
		}
		document.documentElement.lang = lang;
		window.dispatchEvent(new CustomEvent("tm:lang", { detail: { lang: lang, previous: previous } }));
		if (TM.i18n && TM.i18n.apply) TM.i18n.apply(lang);
		refreshChrome();
	};
	TM.done = function () { return storage.get("tm_done", []); };
	TM.isDone = function (slug) { return TM.done().indexOf(slug) !== -1; };
	TM.markDone = function (slug) {
		if (!slug) return;
		var list = TM.done();
		if (list.indexOf(slug) === -1) {
			list.push(slug);
			storage.set("tm_done", list);
		}
	};
	TM.markSeen = function (slug) {
		if (!slug) return;
		storage.set("tm_last", { slug: slug, title: document.title, at: Date.now() });
	};

	function parseDateParam(raw) {
		if (!raw) return null;
		var date = null;
		var match = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);
		if (match) {
			var year = parseInt(match[3], 10);
			if (year < 100) year += 2000;
			date = new Date(year, parseInt(match[2], 10) - 1, parseInt(match[1], 10));
			if (date.getFullYear() !== year || date.getMonth() !== parseInt(match[2], 10) - 1 || date.getDate() !== parseInt(match[1], 10)) {
				return null;
			}
		} else {
			match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
			if (match) {
				date = new Date(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10));
				if (date.getFullYear() !== parseInt(match[1], 10) || date.getMonth() !== parseInt(match[2], 10) - 1 || date.getDate() !== parseInt(match[3], 10)) {
					return null;
				}
			}
		}
		if (!date) {
			var parsed = Date.parse(raw);
			if (isNaN(parsed)) return null;
			date = new Date(parsed);
		}
		date.setHours(0, 0, 0, 0);
		return date;
	}

	TM.simDate = function () {
		var params = new URLSearchParams(window.location.search);
		var raw = params.get("date") || params.get("datum");
		return parseDateParam(raw) || new Date();
	};

	TM.prefersReduced = function () {
		return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	};

	TM.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
	TM.lerp = function (a, b, t) { return a + (b - a) * t; };
	TM.ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

	TM.ensureECharts = function (cb, err) {
		var state = window.__tmEchartsState;
		if (!state) state = window.__tmEchartsState = { ready: false, loading: false, queue: [] };
		if (state.ready) { cb(); return; }
		state.queue.push({ cb: cb, err: err });
		if (state.loading) return;
		state.loading = true;
		function finish(ok) {
			state.loading = false;
			state.ready = ok;
			var queue = state.queue.slice();
			state.queue = [];
			queue.forEach(function (item) {
				if (ok) item.cb();
				else if (item.err) item.err();
			});
		}
		function load(src, next, fail) {
			var s = document.createElement("script");
			s.src = src;
			s.onload = next;
			s.onerror = fail;
			document.head.appendChild(s);
		}
		function loadGl() {
			if (window.__tmEchartsGlReady) { finish(true); return; }
			load("../echarts-gl.min.js", function () {
				window.__tmEchartsGlReady = true;
				finish(true);
			}, function () { finish(false); });
		}
		if (window.echarts && window.echarts.init) loadGl();
		else load("../echarts.min.js", loadGl, function () { finish(false); });
	};

	TM.typesetMath = function (root) {
		var scope = root || document;
		var nodes = scope.querySelectorAll("[data-tex]:not(math)");
		if (!window.temml) {
			nodes.forEach(function (el) {
				if (el.getAttribute("data-tex-rendered") !== "1") el.setAttribute("data-tex-rendered", "error");
			});
			return;
		}
		nodes.forEach(function (el) {
			if (el.getAttribute("data-tex-rendered") === "1") return;
			var tex = el.getAttribute("data-tex");
			var displayMode = el.getAttribute("data-tex-display") !== "false";
			try {
				el.innerHTML = temml.renderToString(tex, { displayMode: displayMode });
				el.setAttribute("data-tex-rendered", "1");
			} catch (e) {
				el.textContent = tex;
				el.setAttribute("data-tex-rendered", "error");
			}
		});
	};

	TM.colors = function () {
		var css = getComputedStyle(document.documentElement);
		var pick = function (name, fallback) {
			var v = css.getPropertyValue(name);
			return v ? v.trim() : fallback;
		};
		var pick2 = function (ls, tm, fallback) { return pick(ls, pick(tm, fallback)); };
		return {
			ink: pick2("--ls-ink", "--tm-ink", "#000000"),
			inkSoft: pick2("--ls-soft", "--tm-ink-soft", "#2c464d"),
			muted: pick2("--ls-muted", "--tm-muted", "#627476"),
			faint: pick2("--ls-faint", "--tm-faint", "#92a19a"),
			petrol: pick2("--ls-petrol", "--tm-petrol", "#004b6f"),
			blue: pick2("--ls-blue", "--tm-blue", "#1275ac"),
			sky: pick2("--ls-sky", "--tm-sky", "#5c9baf"),
			green: pick2("--ls-green", "--tm-green", "#63a44b"),
			greenDeep: pick2("--ls-green-deep", "--tm-green-deep", "#004b6f"),
			lime: pick2("--ls-lime", "--tm-lime", "#869b55"),
			gold: pick2("--ls-gold", "--tm-gold", "#9f9700"),
			coral: pick2("--ls-lilac", "--tm-coral", "#9185be"),
			paper: pick2("--ls-canvas-bg", "--tm-paper", "#ffffff"),
			paper2: pick2("--ls-canvas-bg-2", "--tm-paper-2", "#ffffff"),
			card: pick2("--ls-canvas-bg", "--tm-card", "#ffffff"),
			line: pick2("--ls-line", "--tm-line", "rgba(0,75,111,.15)"),
			lineStrong: pick2("--ls-line-strong", "--tm-line-strong", "rgba(0,75,111,.28)"),
			dark: themeRoot().getAttribute("data-theme") === "dark"
		};
	};

	TM.asset = function (path) {
		if (!path || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.indexOf("//") === 0 || path.charAt(0) === "/" || path.charAt(0) === "#") {
			return path;
		}
		if (window.__ASANAI_EOY_PROXY__) {
			try {
				var cfg = window.__ASANAI_EOY_PROXY__;
				var embedded = new URL(path, "http://proxy.local/" + (cfg.dir || "eoy/"));
				return cfg.base + "?" + embedded.pathname.replace(/^\/+/, "") + embedded.search + embedded.hash;
			} catch (e) {}
		}
		var pathname = window.location.pathname;
		var match = pathname.match(/^(.*\/)?asanai_blog_proxy(?:\.php)?$/);
		if (!match) return path;
		var logical = window.location.search.replace(/^\?/, "").split("?")[0];
		if (!logical) return path;
		try {
			var resolved = new URL(path, "http://proxy.local/" + logical);
			return (match[1] || "/") + "asanai_blog_proxy?" +
				resolved.pathname.replace(/^\/+/, "") + resolved.search + resolved.hash;
		} catch (e) {
			return path;
		}
	};

	TM.initCanvas = function (canvas, draw, options) {
		options = options || {};
		var ctx = canvas.getContext("2d");
		var raf = null;
		var lastW = 0, lastH = 0, lastDpr = 0;
		var visible = false;
		var drawn = false;
		var dirty = true;
		var loading = false;
		var loaderRaf = null;
		var loaderStart = 0;
		var loaderUpdate = false;
		var pendingSpinner = true;
		var minLoader = options.minLoader == null ? 150 : options.minLoader;
		var rootMargin = options.rootMargin || "700px 0px";
		var margin = parseInt(rootMargin, 10) || 700;
		var reduce = TM.prefersReduced();
		var checkRaf = null;

		function measure() {
			var rect = canvas.getBoundingClientRect();
			if (!rect.width || !rect.height) return null;
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			if (rect.width !== lastW || rect.height !== lastH || dpr !== lastDpr) {
				canvas.width = Math.round(rect.width * dpr);
				canvas.height = Math.round(rect.height * dpr);
				lastW = rect.width;
				lastH = rect.height;
				lastDpr = dpr;
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			return rect;
		}
		function loaderLabel(update) {
			var de = TM.lang() === "de";
			if (update) return de ? "Wird aktualisiert …" : "Updating …";
			return de ? "Wird geladen …" : "Loading …";
		}
		function drawLoader(now) {
			var rect = measure();
			if (!rect) return;
			var c = TM.colors();
			var label = loaderLabel(loaderUpdate);
			ctx.clearRect(0, 0, rect.width, rect.height);
			ctx.font = "600 11px Barlow, system-ui, sans-serif";
			var tw = ctx.measureText(label).width;
			var r = 6;
			var padX = 12;
			var gap = 8;
			var pillW = padX * 2 + r * 2 + gap + tw;
			var pillH = 30;
			var x, y;
			if (loaderUpdate && drawn) {
				x = Math.max(8, rect.width - pillW - 10);
				y = 10;
			} else {
				x = Math.max(8, (rect.width - pillW) / 2);
				y = Math.max(8, (rect.height - pillH) / 2);
			}
			ctx.fillStyle = c.dark ? "rgba(4, 34, 46, 0.92)" : "rgba(255, 255, 255, 0.94)";
			ctx.strokeStyle = c.lineStrong;
			ctx.lineWidth = 1;
			TM.roundRect(ctx, x, y, pillW, pillH, 15);
			ctx.fill();
			ctx.stroke();
			var cx = x + padX + r;
			var cy = y + pillH / 2;
			var angle = (((now || performance.now()) - loaderStart) / 1000) * 5;
			ctx.strokeStyle = c.green;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(cx, cy, r, angle, angle + Math.PI * 1.4);
			ctx.stroke();
			ctx.fillStyle = c.muted;
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText(label, cx + r + gap, cy + 0.5);
			ctx.textBaseline = "alphabetic";
		}
		function loaderLoop(now) {
			if (!loading || !visible) {
				loaderRaf = null;
				return;
			}
			drawLoader(now);
			loaderRaf = requestAnimationFrame(loaderLoop);
		}
		function paintGraphic() {
			var rect = measure();
			if (!rect) return false;
			draw(ctx, rect.width, rect.height);
			return true;
		}
		function finishLoad() {
			loading = false;
			if (loaderRaf) {
				cancelAnimationFrame(loaderRaf);
				loaderRaf = null;
			}
			if (!visible) {
				dirty = true;
				return;
			}
			if (paintGraphic()) {
				drawn = true;
				dirty = false;
			}
		}
		function startLoad(update) {
			if (!visible) {
				dirty = true;
				return;
			}
			if (loading) {
				dirty = true;
				loaderUpdate = loaderUpdate || update;
				return;
			}
			if (!drawn) update = false;
			dirty = true;
			loading = true;
			loaderUpdate = update;
			loaderStart = performance.now();
			if (reduce) {
				finishLoad();
				return;
			}
			if (!loaderRaf) loaderRaf = requestAnimationFrame(loaderLoop);
			setTimeout(finishLoad, minLoader);
		}
		function request(opts) {
			opts = opts || {};
			var show = opts.spinner === true;
			if (!visible) {
				dirty = true;
				pendingSpinner = pendingSpinner || opts.spinner !== false;
				return;
			}
			if (loading) {
				dirty = true;
				return;
			}
			if (!drawn) {
				startLoad(false);
				return;
			}
			if (show) {
				startLoad(true);
				return;
			}
			dirty = true;
			if (raf === null) {
				raf = requestAnimationFrame(function () {
					raf = null;
					if (!visible) return;
					if (paintGraphic()) {
						drawn = true;
						dirty = false;
					}
				});
			}
		}
		function layout() {
			if (!visible) {
				dirty = true;
				pendingSpinner = true;
				return;
			}
			if (!drawn) startLoad(false);
			else request({ spinner: false });
		}
		function activate() {
			if (!visible) return;
			if (!drawn || dirty) {
				if (pendingSpinner || !drawn) startLoad(drawn);
				else request({ spinner: false });
			}
			pendingSpinner = false;
		}
		function setVisible(next) {
			if (visible === next) return;
			visible = next;
			if (visible) activate();
		}
		function inView() {
			var rect = canvas.getBoundingClientRect();
			return rect.bottom >= -margin && rect.top <= window.innerHeight + margin;
		}
		function check() {
			checkRaf = null;
			setVisible(inView());
		}
		function queueCheck() {
			if (checkRaf === null) checkRaf = requestAnimationFrame(check);
		}
		if (window.ResizeObserver) {
			canvas.__tmResizeObserver = new ResizeObserver(layout);
			canvas.__tmResizeObserver.observe(canvas);
		} else {
			window.addEventListener("resize", layout);
		}
		if ("IntersectionObserver" in window && !reduce) {
			canvas.__tmViewObserver = new IntersectionObserver(function (entries) {
				setVisible(entries.some(function (entry) { return entry.isIntersecting; }));
			}, { rootMargin: rootMargin });
			canvas.__tmViewObserver.observe(canvas);
			window.addEventListener("scroll", queueCheck, { passive: true });
			window.addEventListener("resize", queueCheck);
			setTimeout(check, 0);
		} else {
			visible = true;
			startLoad(false);
		}
		return { redraw: request, ctx: ctx };
	};

	TM.numberLine = function (canvas, opts) {
		if (!canvas) return null;
		opts = opts || {};
		var state = { highlight: opts.highlight || null };
		var api = TM.initCanvas(canvas, function (ctx, w, h) {
			var c = TM.colors();
			var points = opts.points || [];
			var ops = opts.ops || [];
			if (!points.length) return;
			var values = points.map(function (p) { return p.value; });
			var min = opts.min != null ? opts.min : Math.min.apply(null, values);
			var max = opts.max != null ? opts.max : Math.max.apply(null, values);
			if (min === max) { min -= 1; max += 1; }
			var padL = 42, padR = 42;
			var axisY = h * 0.64;
			function X(v) { return padL + (v - min) / (max - min) * (w - padL - padR); }
			ctx.clearRect(0, 0, w, h);
			ctx.strokeStyle = c.dark ? "rgba(238,247,244,.28)" : "rgba(0,75,111,.3)";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(padL - 10, axisY);
			ctx.lineTo(w - padR + 10, axisY);
			ctx.stroke();
			ctx.fillStyle = ctx.strokeStyle;
			ctx.beginPath(); ctx.moveTo(padL - 14, axisY - 5); ctx.lineTo(padL - 4, axisY); ctx.lineTo(padL - 14, axisY + 5); ctx.fill();
			ctx.beginPath(); ctx.moveTo(w - padR + 14, axisY - 5); ctx.lineTo(w - padR + 4, axisY); ctx.lineTo(w - padR + 14, axisY + 5); ctx.fill();
			points.forEach(function (p) {
				var x = X(p.value);
				ctx.strokeStyle = c.dark ? "rgba(238,247,244,.36)" : "rgba(0,75,111,.36)";
				ctx.lineWidth = 1;
				ctx.beginPath(); ctx.moveTo(x, axisY - 7); ctx.lineTo(x, axisY + 7); ctx.stroke();
				ctx.beginPath(); ctx.arc(x, axisY, 6, 0, Math.PI * 2);
				ctx.fillStyle = p.color || c.green;
				ctx.fill();
				ctx.lineWidth = 2; ctx.strokeStyle = c.paper; ctx.stroke();
				ctx.fillStyle = c.ink;
				ctx.font = "700 11px Barlow, system-ui, sans-serif";
				ctx.textAlign = "center";
				ctx.fillText(p.label, x, axisY - 18);
				ctx.fillStyle = c.muted;
				ctx.font = "600 10px Barlow, system-ui, sans-serif";
				ctx.fillText(String(p.value), x, axisY + 24);
			});
			ops.forEach(function (op, i) {
				var y = 20 + i * 26;
				var lo = Math.min(op.from, op.to), hi = Math.max(op.from, op.to);
				var x1 = X(lo), x2 = X(hi);
				var color = op.color || c.blue;
				var guideTop = y + 4, guideBottom = axisY - 30;
				if (guideBottom > guideTop) {
					ctx.save();
					ctx.globalAlpha = 0.45;
					ctx.setLineDash([3, 4]);
					ctx.strokeStyle = color;
					ctx.lineWidth = 1;
					ctx.beginPath(); ctx.moveTo(x1, guideTop); ctx.lineTo(x1, guideBottom); ctx.stroke();
					ctx.beginPath(); ctx.moveTo(x2, guideTop); ctx.lineTo(x2, guideBottom); ctx.stroke();
					ctx.restore();
				}
				ctx.strokeStyle = color;
				ctx.lineWidth = 1.6;
				ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.moveTo(x2, y); ctx.lineTo(x2 - 8, y - 4); ctx.lineTo(x2 - 8, y + 4); ctx.fill();
				ctx.font = "600 10px Barlow, system-ui, sans-serif";
				ctx.textAlign = "center";
				ctx.fillText(op.label, (x1 + x2) / 2, y - 6);
			});
			if (state.highlight && state.highlight.value != null) {
				var hv = Number(state.highlight.value);
				var hx = X(hv);
				var hc = state.highlight.color || c.green;
				ctx.save();
				ctx.strokeStyle = hc;
				ctx.lineWidth = 2;
				ctx.setLineDash([4, 3]);
				ctx.beginPath(); ctx.moveTo(hx, axisY - 34); ctx.lineTo(hx, axisY + 10); ctx.stroke();
				ctx.setLineDash([]);
				ctx.beginPath(); ctx.arc(hx, axisY, 11, 0, Math.PI * 2); ctx.stroke();
				ctx.fillStyle = hc;
				ctx.font = "700 11px Barlow, system-ui, sans-serif";
				ctx.textAlign = "center";
				ctx.fillText(state.highlight.label || "", hx, axisY - 44);
				ctx.fillStyle = c.muted;
				ctx.font = "600 10px Barlow, system-ui, sans-serif";
				ctx.fillText(hv.toFixed(1), hx, axisY + 40);
				if (state.highlight.showVector) {
					var vx0 = X(0);
					var vy = 22;
					ctx.strokeStyle = hc;
					ctx.lineWidth = 2;
					ctx.beginPath(); ctx.moveTo(vx0, vy); ctx.lineTo(hx, vy); ctx.stroke();
					var dir = hx >= vx0 ? 1 : -1;
					ctx.beginPath(); ctx.moveTo(hx, vy); ctx.lineTo(hx - dir * 8, vy - 4); ctx.lineTo(hx - dir * 8, vy + 4); ctx.closePath();
					ctx.fillStyle = hc;
					ctx.fill();
					ctx.font = "600 10px Barlow, system-ui, sans-serif";
					ctx.textAlign = "center";
					ctx.fillText(state.highlight.vectorLabel || "result", (vx0 + hx) / 2, vy - 6);
				}
				ctx.restore();
			}
		});
		api.setHighlight = function (highlight) {
			state.highlight = highlight || null;
			api.redraw();
		};
		window.addEventListener("tm:theme", function () { api.redraw(); });
		return api;
	};

	TM.roundRect = function (ctx, x, y, w, h, r) {
		if (!(w > 0) || !(h > 0)) return;
		var rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
		ctx.beginPath();
		ctx.moveTo(x + rr, y);
		ctx.arcTo(x + w, y, x + w, y + h, rr);
		ctx.arcTo(x + w, y + h, x, y + h, rr);
		ctx.arcTo(x, y + h, x, y, rr);
		ctx.arcTo(x, y, x + w, y, rr);
		ctx.closePath();
	};

	/* ── theme ─────────────────────────────────────────────── */

	function themeRoot() {
		return window.__ASANAI_EOY_ROOT__ || document.documentElement;
	}

	function applyTheme(theme) {
		themeRoot().setAttribute("data-theme", theme);
		if (!window.__ASANAI_EOY_EMBED__) {
			var meta = document.querySelector('meta[name="theme-color"]');
			if (meta) meta.setAttribute("content", theme === "dark" ? "#071a22" : "#ffffff");
		}
		themeRoot().querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
			btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
			btn.setAttribute("title", theme === "dark" ? "Light mode" : "Dark mode");
		});
	}

	function initTheme() {
		var saved = null;
		try { saved = localStorage.getItem("tm_theme"); } catch (e) {}
		var theme = saved === "dark" ? "dark" : "light";
		applyTheme(theme);
		themeRoot().querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
			btn.addEventListener("click", function () {
				var next = themeRoot().getAttribute("data-theme") === "dark" ? "light" : "dark";
				applyTheme(next);
				try { localStorage.setItem("tm_theme", next); } catch (e) {}
				window.dispatchEvent(new CustomEvent("tm:theme", { detail: { theme: next } }));
			});
		});
	}

	/* ── reading progress ──────────────────────────────────── */

	function initReadbar() {
		var bar = document.querySelector(".readbar span");
		if (!bar) return;
		var ticking = false;
		function update() {
			ticking = false;
			var doc = document.documentElement;
			var max = doc.scrollHeight - window.innerHeight;
			var pct = max > 0 ? TM.clamp(window.scrollY / max, 0, 1) : 0;
			bar.style.width = (pct * 100).toFixed(2) + "%";
		}
		window.addEventListener("scroll", function () {
			if (!ticking) { ticking = true; requestAnimationFrame(update); }
		}, { passive: true });
		update();
	}

	/* ── reveal ────────────────────────────────────────────── */

	function initReveal() {
		document.querySelectorAll(".demo").forEach(function (n) {
			n.classList.add("is-in");
		});
		var nodes = document.querySelectorAll("[data-reveal]");
		if (!nodes.length) return;
		if (TM.prefersReduced() || !("IntersectionObserver" in window)) {
			nodes.forEach(function (n) { n.classList.add("is-in"); });
			return;
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add("is-in");
					io.unobserve(entry.target);
				}
			});
		}, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
		nodes.forEach(function (n) { io.observe(n); });
	}

	/* ── section rail ──────────────────────────────────────── */

	function initRail() {
		var links = Array.prototype.slice.call(document.querySelectorAll(".rail-nav a[href^='#']"));
		if (!links.length || !("IntersectionObserver" in window)) return;
		var map = {};
		links.forEach(function (a) {
			var id = a.getAttribute("href").slice(1);
			var sec = document.getElementById(id);
			if (sec) map[id] = a;
		});
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				links.forEach(function (a) { a.classList.remove("is-active"); });
				var active = map[entry.target.id];
				if (active) active.classList.add("is-active");
			});
		}, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
		Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
	}

	/* ── completion ────────────────────────────────────────── */

	function initCompletion() {
		var slug = document.body.getAttribute("data-lesson");
		if (!slug) return;
		var marked = false;
		function check() {
			if (marked) return;
			var doc = document.documentElement;
			if (window.scrollY + window.innerHeight >= doc.scrollHeight - 260) {
				marked = true;
				TM.markDone(slug);
				window.removeEventListener("scroll", check);
			}
		}
		window.addEventListener("scroll", check, { passive: true });
		setTimeout(check, 400);
	}

	/* ── arrow-key navigation ──────────────────────────────── */

	function initArrowNav() {
		document.addEventListener("keydown", function (event) {
			if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
			var target = event.target;
			var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
			if (tag === "input" || tag === "textarea" || tag === "select" || (target && target.isContentEditable)) return;
			var navs = Array.prototype.slice.call(document.querySelectorAll("[data-arrow-nav]"));
			if (!navs.length) return;
			var viewport = window.innerHeight || document.documentElement.clientHeight || 0;
			var best = null, bestRatio = 0, bestTop = Infinity;
			navs.forEach(function (nav) {
				var rect = nav.getBoundingClientRect();
				var visible = Math.min(rect.bottom, viewport) - Math.max(rect.top, 0);
				if (visible <= 0) return;
				var ratio = visible / Math.min(rect.height || 1, viewport || 1);
				if (ratio > bestRatio + 0.001 || (Math.abs(ratio - bestRatio) <= 0.001 && rect.top < bestTop)) {
					best = nav;
					bestRatio = ratio;
					bestTop = rect.top;
				}
			});
			if (!best) return;
			var selector = event.key === "ArrowLeft" ? "[data-arrow-prev]" : "[data-arrow-next]";
			var button = best.querySelector(selector);
			if (!button || button.disabled) return;
			event.preventDefault();
			button.click();
		});
	}

	/* ── embedded page height ──────────────────────────────── */

	function initHeightBridge() {
		if (window.parent === window) return;
		var last = -1;
		var scheduled = false;
		function send() {
			scheduled = false;
			var body = document.body;
			var html = document.documentElement;
			if (!body) return;
			var height = Math.ceil(Math.max(
				body.scrollHeight, body.offsetHeight,
				html.clientHeight, html.scrollHeight, html.offsetHeight
			));
			if (Math.abs(height - last) < 1) return;
			last = height;
			try {
				window.parent.postMessage({ type: "height", val: height }, "*");
			} catch (e) {}
		}
		function schedule() {
			if (scheduled) return;
			scheduled = true;
			requestAnimationFrame(send);
		}
		window.addEventListener("load", schedule);
		window.addEventListener("resize", schedule);
		if (window.ResizeObserver) {
			new ResizeObserver(schedule).observe(document.body);
		} else {
			setInterval(schedule, 1000);
		}
		if (document.fonts && document.fonts.ready) {
			document.fonts.ready.then(schedule);
		}
		schedule();
	}

	var DEMO_TYPES = {
		sampling: "generative", decoding: "interactive", predict: "interactive",
		linefit: "canvas", perceptron: "canvas", gradient: "plot",
		optimizer: "compare", polyfit: "plot", activation: "plot",
		datamix: "compare", filter: "stepper", convolution: "canvas", pooling: "interactive",
		visionlayers: "canvas", receptive: "plot", vram: "calculator",
		budget: "calculator", retrieval: "compare", ragspace: "canvas",
		entropy: "plot", prompt: "generative", cot: "stepper",
		reasoning: "compare", timeline: "timeline", contamination: "plot",
		science: "plot", position: "canvas", trajectory: "canvas",
		bend: "canvas", headbudget: "plot", waveform: "canvas",
		align: "compare", preference: "compare", logitlens: "plot",
		residual: "plot", mary: "interactive", chinese: "interactive",
		ambiguity: "compare", verify: "calculator", citecheck: "compare",
		myths: "interactive", folds: "plot", negation: "compare", surprise: "canvas", refusal: "canvas", compression: "canvas", moe: "canvas"
	};
	var DEMO_TYPE_CLASS = /demo--(interactive|canvas|plot|stepper|timeline|calculator|compare|generative)/;

	function initDemoTypes() {
		document.querySelectorAll(".demo").forEach(function (n) {
			if (DEMO_TYPE_CLASS.test(n.className)) return;
			var type = n.getAttribute("data-demo-type");
			if (!type) {
				var slug = n.getAttribute("data-demo");
				if (slug && DEMO_TYPES[slug]) type = DEMO_TYPES[slug];
			}
			if (!type) {
				if (n.classList.contains("timeline-shell")) type = "timeline";
				else if (n.querySelector("canvas")) type = "canvas";
				else type = "interactive";
			}
			n.classList.add("demo--" + type);
		});
	}

	/* ── chapter contents ──────────────────────────────────── */

	function tmEscapeHTML(text) {
		return String(text).replace(/[&<>"']/g, function (c) {
			return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
		});
	}

	function tmCleanKicker(text) {
		if (!text) return "";
		return text
			.replace(/^(Step|Schritt)\s+\d+\s*[·:.\-–]?\s*/i, "")
			.replace(/^\d+\s*[·:.\-–]?\s*/, "")
			.replace(/\s+/g, " ")
			.trim();
	}

	function tmCleanText(text) {
		return String(text || "").replace(/\s+/g, " ").trim();
	}

	function initTOC() {
		if (document.body.getAttribute("data-page") !== "lesson") return;
		if (document.querySelector(".tm-toc")) return;
		var layout = document.querySelector(".lesson-layout");
		if (!layout || !layout.parentNode) return;
		var sections = Array.prototype.slice.call(layout.querySelectorAll(".lesson-main > .section-block"));
		if (!sections.length) {
			sections = Array.prototype.slice.call(layout.querySelectorAll(".lesson-main .section-block"));
		}
		if (sections.length < 2) return;

		var de = TM.lang() === "de";
		var h1 = document.querySelector(".hero--lesson h1, .hero h1, h1");
		var pageTitle = h1 ? tmCleanText(h1.textContent) : (de ? "Kapitel" : "Chapter");
		var groups = [];
		var groupByKey = {};
		var items = [];

		sections.forEach(function (section, index) {
			if (!section.id) section.id = "tm-section-" + (index + 1);
			var titleEl = section.querySelector(".section-title");
			var kickerEl = section.querySelector(".section-kicker");
			var title = titleEl ? tmCleanText(titleEl.textContent) : "";
			var kicker = kickerEl ? tmCleanText(kickerEl.textContent) : "";
			if (!title) title = (de ? "Abschnitt " : "Section ") + (index + 1);
			var chapterKey = section.getAttribute("data-chapter") || "__page__";
			var chapterTitle = section.getAttribute("data-chapter") || pageTitle;
			if (de) {
				var chapterDe = section.getAttribute("data-chapter-de");
				if (chapterDe) chapterTitle = chapterDe;
			}
			if (!groupByKey[chapterKey]) {
				groupByKey[chapterKey] = { key: chapterKey, title: chapterTitle, sections: [] };
				groups.push(groupByKey[chapterKey]);
			}
			var item = {
				id: section.id,
				title: title,
				kicker: tmCleanKicker(kicker),
				num: String(index + 1).padStart(2, "0"),
				subheadings: []
			};
			Array.prototype.forEach.call(section.querySelectorAll("h3, h4"), function (heading, headingIndex) {
				if (heading.closest(".demo, .traj-panel, .optional, .collapse-card, .activation-card, .tm-toc")) return;
				var headingText = tmCleanText(heading.textContent);
				if (!headingText || headingText.length > 90) return;
				if (!heading.id) heading.id = "tm-sub-" + section.id + "-" + (headingIndex + 1);
				item.subheadings.push({ id: heading.id, title: headingText });
			});
			groupByKey[chapterKey].sections.push(item);
			items.push(item);
		});

		var countText;
		if (groups.length > 1) {
			countText = groups.length + (de ? " Kapitel · " : " chapters · ") + items.length + (de ? " Abschnitte" : " sections");
		} else {
			countText = items.length + (de ? " Abschnitte" : " sections");
		}

		var nav = document.createElement("nav");
		nav.className = "tm-toc";
		nav.setAttribute("aria-label", de ? "Inhalt dieses Kapitels" : "Chapter contents");

		var details = document.createElement("div");
		details.className = "tm-toc__details";

		var summary = document.createElement("button");
		summary.type = "button";
		summary.className = "tm-toc__summary";
		summary.setAttribute("aria-expanded", "false");
		summary.innerHTML =
			'<span class="tm-toc__summary-main">' +
				'<span class="tm-toc__icon" aria-hidden="true"></span>' +
				'<span class="tm-toc__summary-copy">' +
					'<span class="tm-toc__eyebrow">' + (de ? "In diesem Kapitel" : "In this chapter") + '</span>' +
					'<span class="tm-toc__count">' + countText + '</span>' +
				'</span>' +
			'</span>' +
			'<span class="tm-toc__toggle">' +
				'<span class="tm-toc__toggle-label">' + (de ? "Inhalt" : "Contents") + '</span>' +
				'<span class="tm-toc__chevron" aria-hidden="true"></span>' +
			'</span>';

		var panel = document.createElement("div");
		panel.className = "tm-toc__panel";
		panel.id = "tm-toc-panel";
		panel.hidden = true;
		summary.setAttribute("aria-controls", "tm-toc-panel");
		summary.addEventListener("click", function () {
			tmTocSetOpen(summary.getAttribute("aria-expanded") !== "true");
		});

		groups.forEach(function (group, groupIndex) {
			var chapter = document.createElement("div");
			chapter.className = "tm-toc__chapter";
			var head = document.createElement("div");
			head.className = "tm-toc__chapter-head";
			head.innerHTML =
				'<span class="tm-toc__chapter-num">' + String(groupIndex + 1).padStart(2, "0") + '</span>' +
				'<span class="tm-toc__chapter-title">' + tmEscapeHTML(group.title) + '</span>';
			chapter.appendChild(head);

			var list = document.createElement("ol");
			list.className = "tm-toc__list";
			group.sections.forEach(function (item) {
				var li = document.createElement("li");
				li.className = "tm-toc__item";
				var link = document.createElement("a");
				link.className = "tm-toc__link";
				link.href = "#" + item.id;
				link.innerHTML =
					'<span class="tm-toc__num" aria-hidden="true">' + item.num + '</span>' +
					'<span class="tm-toc__text">' +
						(item.kicker ? '<span class="tm-toc__kicker">' + tmEscapeHTML(item.kicker) + '</span>' : '') +
						'<span class="tm-toc__title">' + tmEscapeHTML(item.title) + '</span>' +
					'</span>';
				link.addEventListener("click", function () { tmTocSetOpen(false); });
				li.appendChild(link);
				if (item.subheadings.length) {
					var sublist = document.createElement("ol");
					sublist.className = "tm-toc__sublist";
					item.subheadings.forEach(function (subheading) {
						var subitem = document.createElement("li");
						subitem.className = "tm-toc__subitem";
						var sublink = document.createElement("a");
						sublink.className = "tm-toc__sublink";
						sublink.href = "#" + subheading.id;
						sublink.textContent = subheading.title;
						sublink.addEventListener("click", function () { tmTocSetOpen(false); });
						subitem.appendChild(sublink);
						sublist.appendChild(subitem);
					});
					li.appendChild(sublist);
				}
				list.appendChild(li);
			});
			chapter.appendChild(list);
			panel.appendChild(chapter);
		});

		details.appendChild(summary);
		details.appendChild(panel);
		nav.appendChild(details);
		layout.parentNode.insertBefore(nav, layout);
		document.body.classList.add("has-toc");

		if (groups.length > 1) {
			groups.forEach(function (group, groupIndex) {
				var first = group.sections[0];
				var sectionEl = document.getElementById(first.id);
				if (!sectionEl) return;
				var heading = document.createElement("div");
				heading.className = "chapter-heading";
				heading.innerHTML =
					'<span class="chapter-heading__num">' + String(groupIndex + 1).padStart(2, "0") + '</span>' +
					'<span class="chapter-heading__copy">' +
						'<span class="chapter-heading__kicker">' + (de ? "Kapitel" : "Chapter") + '</span>' +
						'<span class="chapter-heading__title">' + tmEscapeHTML(group.title) + '</span>' +
					'</span>';
				sectionEl.parentNode.insertBefore(heading, sectionEl);
			});
		}

		var links = Array.prototype.slice.call(panel.querySelectorAll(".tm-toc__link, .tm-toc__sublink"));
		var targets = links.map(function (link) {
			var id = link.getAttribute("href").slice(1);
			return { link: link, el: document.getElementById(id) };
		}).filter(function (item) { return item.el; });

		var ticking = false;
		function updateCurrent() {
			ticking = false;
			var line = window.innerHeight * 0.32;
			var current = targets.length ? targets[0] : null;
			targets.forEach(function (item) {
				if (item.el.getBoundingClientRect().top <= line) current = item;
			});
			targets.forEach(function (item) {
				var on = item === current;
				item.link.classList.toggle("is-current", on);
				if (on) item.link.setAttribute("aria-current", "location");
				else item.link.removeAttribute("aria-current");
			});
		}
		window.addEventListener("scroll", function () {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(updateCurrent);
			}
		}, { passive: true });
		window.addEventListener("resize", updateCurrent);
		updateCurrent();
	}

	/* ── page chrome ───────────────────────────────────────── */

	function initPage() {
		inlineLangDemo = hasInlineLangDemo();
		langDetected = true;
		restoreScroll();
		initDemoTypes();
		initTheme();
		initReadbar();
		initReveal();
		initRail();
		initCompletion();
		TM.typesetMath();
		initArrowNav();
		initTOC();
		initHeightBridge();

		var slug = document.body.getAttribute("data-lesson");
		if (slug) TM.markSeen(slug);

		window.addEventListener("load", restoreScroll);
		document.querySelectorAll("[data-copy]").forEach(function (btn) {
			btn.addEventListener("click", function () {
				var target = document.querySelector(btn.getAttribute("data-copy"));
				if (!target) return;
				var text = target.value !== undefined ? target.value : target.textContent;
				if (navigator.clipboard) {
					navigator.clipboard.writeText(text).then(function () {
						var old = btn.textContent;
						btn.textContent = TM.lang() === "de" ? "Kopiert" : "Copied";
						setTimeout(function () { btn.textContent = old; }, 1400);
					});
				}
			});
		});

		var current = new URLSearchParams(location.search).get("day");
		if (current) {
			var el = document.getElementById("day-" + current);
			if (el) setTimeout(function () { el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 200);
		}
	}

	TM.initPage = initPage;
	if (window.__ASANAI_EOY_EMBED__) {
		return;
	}
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initPage);
	} else {
		initPage();
	}
})();
