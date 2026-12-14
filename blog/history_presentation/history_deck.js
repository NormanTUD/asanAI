(function () {
	"use strict";

	var slides = [];
	var current = 0;
	var steps = [];
	var maxima = [];
	var autoTimer = null;
	var touchStart = null;
	var transitionUntil = 0;

	function slideMax(slide) {
		var max = 0;
		slide.querySelectorAll("[data-at]").forEach(function (node) {
			var value = parseInt(node.getAttribute("data-at"), 10) || 0;
			if (value > max) max = value;
		});
		return max;
	}

	function applyStep(index) {
		var slide = slides[index];
		if (!slide) return;
		var step = steps[index];
		slide.setAttribute("data-step", String(step));
		slide.querySelectorAll("[data-at]").forEach(function (node) {
			var at = parseInt(node.getAttribute("data-at"), 10) || 0;
			node.classList.toggle("on", at > 0 && at <= step);
		});
		if (window.HistoryFx && typeof window.HistoryFx.onStep === "function") {
			window.HistoryFx.onStep(slide, step);
		}
		updateHint();
	}

	function updateHint() {
		var hint = document.getElementById("demo-hint");
		if (!hint) return;
		var max = maxima[current];
		var step = steps[current];
		var i18n = window.HistoryI18N;
		if (max > 1 && step < max) {
			hint.textContent = (i18n ? i18n.t("step") : "Schritt") + " " + step + "/" + max;
		} else {
			hint.textContent = i18n ? i18n.t("next") : "weiter →";
		}
	}

	function updateChrome() {
		var counter = document.getElementById("slide-counter");
		if (counter) counter.textContent = (current + 1) + " / " + slides.length;
		var progress = document.getElementById("progress-bar");
		if (progress) progress.style.width = (slides.length > 1 ? (current / (slides.length - 1)) * 100 : 100) + "%";
		document.querySelectorAll(".overview-thumb").forEach(function (thumb, i) {
			thumb.classList.toggle("current", i === current);
		});
	}

	function setSlide(index, revealAll) {
		if (index < 0 || index >= slides.length) return;
		clearJump();
		var old = slides[current];
		if (old && old !== slides[index]) old.classList.remove("active", "leaving");
		current = index;
		var slide = slides[current];
		slide.classList.add("active");
		document.body.classList.toggle("at-end", current === slides.length - 1);
		steps[current] = revealAll ? maxima[current] : Math.min(1, maxima[current]);
		applyStep(current);
		updateChrome();
		closeOverview();
		if (window.location.hash !== "#" + (current + 1)) {
			try { history.replaceState(null, "", "#" + (current + 1)); } catch (e) {}
		}
		transitionUntil = Date.now() + 320;
	}

	function next() {
		clearJump();
		if (Date.now() < transitionUntil) return;
		if (steps[current] < maxima[current]) {
			steps[current]++;
			applyStep(current);
			return;
		}
		if (current < slides.length - 1) setSlide(current + 1, false);
	}

	function prev() {
		clearJump();
		if (Date.now() < transitionUntil) return;
		if (steps[current] > 1) {
			steps[current]--;
			applyStep(current);
			return;
		}
		if (current > 0) setSlide(current - 1, true);
	}

	function slideText(slide) {
		return (slide.textContent || "").replace(/\s+/g, " ").trim();
	}

	function makeSnippet(text, query) {
		var lower = text.toLowerCase();
		var at = lower.indexOf(query);
		if (at < 0) return "";
		var start = Math.max(0, at - 42);
		var end = Math.min(text.length, at + query.length + 62);
		var out = text.slice(start, end).replace(/\s+/g, " ").trim();
		return (start > 0 ? "… " : "") + out + (end < text.length ? " …" : "");
	}

	function buildOverview() {
		var grid = document.getElementById("overview-grid");
		if (!grid) return;
		var input = document.getElementById("overview-search");
		var countEl = document.getElementById("overview-count");
		var i18n = window.HistoryI18N;
		if (input) input.placeholder = i18n ? i18n.t("search") : "Folien durchsuchen…";
		var query = input ? input.value.trim().toLowerCase() : "";
		grid.innerHTML = "";
		var shown = 0;
		slides.forEach(function (slide, i) {
			var titleText = i18n ? i18n.slideTitle(slide) : (slide.getAttribute("data-title") || ("Folie " + (i + 1)));
			var body = slideText(slide);
			var haystack = (titleText + " " + slide.getAttribute("data-title") + " " + slide.getAttribute("data-title-en") + " " + body).toLowerCase();
			if (query && haystack.indexOf(query) === -1) return;
			shown++;
			var thumb = document.createElement("button");
			thumb.type = "button";
			thumb.className = "overview-thumb" + (i === current ? " current" : "");
			var number = document.createElement("b");
			number.textContent = String(i + 1).padStart(2, "0");
			var title = document.createElement("span");
			title.textContent = titleText;
			thumb.appendChild(number);
			thumb.appendChild(title);
			if (query && titleText.toLowerCase().indexOf(query) === -1) {
				var snippet = makeSnippet(body, query);
				if (snippet) {
					var sn = document.createElement("span");
					sn.className = "thumb-snippet";
					sn.textContent = snippet;
					thumb.appendChild(sn);
				}
			}
			thumb.addEventListener("click", function () { setSlide(i, false); });
			grid.appendChild(thumb);
		});
		if (countEl) countEl.textContent = query ? shown + " / " + slides.length : "";
		if (!shown) {
			var empty = document.createElement("div");
			empty.className = "overview-empty";
			empty.textContent = i18n ? i18n.t("noResults") : "Keine Treffer";
			grid.appendChild(empty);
		}
	}

	function openOverview() {
		var overlay = document.getElementById("overview");
		if (!overlay) return;
		var input = document.getElementById("overview-search");
		if (input) input.value = "";
		buildOverview();
		overlay.classList.add("visible");
		overlay.setAttribute("aria-hidden", "false");
		if (input && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
			setTimeout(function () { input.focus(); }, 80);
		}
	}

	function closeOverview() {
		var overlay = document.getElementById("overview");
		if (!overlay) return;
		var input = document.getElementById("overview-search");
		if (input && document.activeElement === input) input.blur();
		overlay.classList.remove("visible");
		overlay.setAttribute("aria-hidden", "true");
	}

	function toggleOverview() {
		var overlay = document.getElementById("overview");
		if (!overlay) return;
		if (overlay.classList.contains("visible")) closeOverview();
		else openOverview();
	}

	function toggleFullscreen() {
		if (!document.fullscreenElement) {
			if (document.documentElement.requestFullscreen) {
				document.documentElement.requestFullscreen().catch(function () {});
			}
		} else if (document.exitFullscreen) {
			document.exitFullscreen().catch(function () {});
		}
	}

	function toggleAuto() {
		var button = document.getElementById("btn-auto");
		if (autoTimer) {
			clearInterval(autoTimer);
			autoTimer = null;
			if (button) button.classList.remove("is-on");
			return;
		}
		autoTimer = setInterval(next, 7600);
		if (button) button.classList.add("is-on");
	}

	function jumpToTitle(title) {
		var index = slides.findIndex(function (slide) {
			return slide.getAttribute("data-title") === title || slide.getAttribute("data-title-en") === title;
		});
		if (index >= 0) setSlide(index, false);
	}

	function goToQuotes() {
		if (window.HistoryI18N && window.HistoryI18N.goToQuotes) window.HistoryI18N.goToQuotes();
		else jumpToTitle("Zitate I");
	}

	function refresh() {
		updateHint();
		buildOverview();
	}

	var jumpBuffer = "";
	var jumpTimer = null;

	function jumpBadge() {
		return document.getElementById("jump-badge");
	}

	function showJumpBadge(text) {
		var badge = jumpBadge();
		if (!badge) return;
		badge.textContent = text;
		badge.classList.add("visible");
	}

	function clearJump() {
		clearTimeout(jumpTimer);
		jumpTimer = null;
		jumpBuffer = "";
		var badge = jumpBadge();
		if (badge) badge.classList.remove("visible");
	}

	function commitJump() {
		var raw = jumpBuffer;
		clearJump();
		var number = parseInt(raw, 10);
		if (!isNaN(number) && number >= 1 && number <= slides.length) {
			setSlide(number - 1, false);
			showJumpBadge(String(number));
			setTimeout(function () {
				var badge = jumpBadge();
				if (badge) badge.classList.remove("visible");
			}, 680);
		}
	}

	function handleDigit(digit) {
		jumpBuffer += digit;
		showJumpBadge(jumpBuffer);
		clearTimeout(jumpTimer);
		jumpTimer = setTimeout(commitJump, 500);
	}

	function onKeydown(event) {
		var tag = event.target && event.target.tagName;
		if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
		if (/^[0-9]$/.test(event.key)) {
			event.preventDefault();
			handleDigit(event.key);
			return;
		}
		if (jumpBuffer) {
			if (event.key === "Enter") {
				event.preventDefault();
				commitJump();
				return;
			}
			if (event.key === "Escape") {
				event.preventDefault();
				clearJump();
				return;
			}
			clearJump();
		}
		var navNext = ["ArrowRight", " ", "Enter", "PageDown", "ArrowDown"];
		var navPrev = ["ArrowLeft", "Backspace", "PageUp", "ArrowUp"];
		if (navNext.indexOf(event.key) !== -1) {
			event.preventDefault();
			next();
			return;
		}
		if (navPrev.indexOf(event.key) !== -1) {
			event.preventDefault();
			prev();
			return;
		}
		if (event.key === "o" || event.key === "O") { event.preventDefault(); toggleOverview(); return; }
		if (event.key === "f" || event.key === "F") { event.preventDefault(); toggleFullscreen(); return; }
		if (event.key === "z" || event.key === "Z") { event.preventDefault(); goToQuotes(); return; }
		if (event.key === "a" || event.key === "A") { event.preventDefault(); toggleAuto(); return; }
		if (event.key === "Home") { event.preventDefault(); setSlide(0, true); return; }
		if (event.key === "End") { event.preventDefault(); setSlide(slides.length - 1, true); return; }
		if (event.key === "Escape") { closeOverview(); }
	}

	function onTouchStart(event) {
		if (!event.touches || event.touches.length !== 1) return;
		touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
	}

	function onTouchEnd(event) {
		if (!touchStart || !event.changedTouches || event.changedTouches.length !== 1) return;
		var dx = event.changedTouches[0].clientX - touchStart.x;
		var dy = event.changedTouches[0].clientY - touchStart.y;
		touchStart = null;
		if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy)) return;
		if (dx < 0) next();
		else prev();
	}

	function hideLoader() {
		var loader = document.getElementById("loader");
		if (!loader) return;
		loader.classList.add("done");
		setTimeout(function () { loader.style.display = "none"; }, 900);
	}

	function bind() {
		var nextBtn = document.getElementById("btn-next");
		var prevBtn = document.getElementById("btn-prev");
		if (nextBtn) nextBtn.addEventListener("click", next);
		if (prevBtn) prevBtn.addEventListener("click", prev);
		var overviewBtn = document.getElementById("btn-overview");
		if (overviewBtn) overviewBtn.addEventListener("click", toggleOverview);
		var closeBtn = document.getElementById("btn-overview-close");
		if (closeBtn) closeBtn.addEventListener("click", closeOverview);
		var fullBtn = document.getElementById("btn-full");
		if (fullBtn) fullBtn.addEventListener("click", toggleFullscreen);
		var autoBtn = document.getElementById("btn-auto");
		if (autoBtn) autoBtn.addEventListener("click", toggleAuto);
		var quotesBtn = document.getElementById("btn-quotes");
		if (quotesBtn) quotesBtn.addEventListener("click", goToQuotes);
		var restartBtn = document.getElementById("btn-restart");
		if (restartBtn) restartBtn.addEventListener("click", function () { setSlide(0, true); });
		var searchInput = document.getElementById("overview-search");
		if (searchInput) {
			searchInput.addEventListener("input", buildOverview);
			searchInput.addEventListener("keydown", function (event) {
				if (event.key === "Escape") {
					event.preventDefault();
					event.stopPropagation();
					closeOverview();
				} else if (event.key === "Enter") {
					event.preventDefault();
					var first = document.querySelector("#overview-grid .overview-thumb");
					if (first) first.click();
				}
			});
		}
		document.addEventListener("keydown", onKeydown);
		document.addEventListener("touchstart", onTouchStart, { passive: true });
		document.addEventListener("touchend", onTouchEnd, { passive: true });
		window.addEventListener("hashchange", function () {
			var parsed = parseInt(window.location.hash.replace("#", ""), 10);
			if (!isNaN(parsed)) setSlide(Math.max(0, Math.min(slides.length - 1, parsed - 1)), false);
		});
		window.addEventListener("load", function () { setTimeout(hideLoader, 1900); });
		setTimeout(hideLoader, 4200);
	}

	function setStep(value) {
		var max = maxima[current];
		steps[current] = Math.max(1, Math.min(max, value));
		applyStep(current);
	}

	function init() {
		slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
		slides.forEach(function (slide, i) {
			maxima[i] = slideMax(slide);
			steps[i] = Math.min(1, maxima[i]);
		});
		buildOverview();
		bind();
		var params = new URLSearchParams(window.location.search);
		var hashIndex = parseInt(window.location.hash.replace("#", ""), 10);
		var queryIndex = parseInt(params.get("slide"), 10);
		var start = !isNaN(queryIndex) ? queryIndex - 1 : (isNaN(hashIndex) ? 0 : hashIndex - 1);
		start = Math.max(0, Math.min(slides.length - 1, start));
		slides.forEach(function (slide) { slide.classList.remove("active"); });
		setSlide(start, start === 0);
		var queryStep = parseInt(params.get("step"), 10);
		if (!isNaN(queryStep)) setStep(queryStep);
	}

	window.HistoryDeck = {
		next: next,
		prev: prev,
		goTo: function (index) { setSlide(index, false); },
		setStep: setStep,
		maxStep: function () { return maxima[current]; },
		refresh: refresh,
		goToQuotes: goToQuotes,
		openOverview: openOverview,
		toggleAuto: toggleAuto
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
