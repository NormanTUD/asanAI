(function () {
	"use strict";

	var STRINGS = {
		de: {
			step: "Schritt",
			next: "weiter →",
			slide: "Folie",
			quotes: "Zitate I",
			search: "Folien durchsuchen…",
			noResults: "Keine Treffer",
			title: "HISTORY · Eine kurze Geschichte der künstlichen Intelligenz"
		},
		en: {
			step: "Step",
			next: "next →",
			slide: "Slide",
			quotes: "Quotes I",
			search: "Search slides…",
			noResults: "No results",
			title: "HISTORY · A short history of artificial intelligence"
		}
	};

	var lang = "de";

	function readLang() {
		var param = new URLSearchParams(window.location.search).get("lang");
		if (param === "de" || param === "en") return param;
		try {
			var stored = localStorage.getItem("history_lang");
			return stored === "en" ? "en" : "de";
		} catch (e) {
			return "de";
		}
	}

	function t(key) {
		return (STRINGS[lang] && STRINGS[lang][key]) || key;
	}

	function slideTitle(slide) {
		if (!slide) return "";
		if (lang === "en") return slide.getAttribute("data-title-en") || slide.getAttribute("data-title") || "";
		return slide.getAttribute("data-title") || "";
	}

	function apply(language, persist) {
		lang = language === "en" ? "en" : "de";
		document.documentElement.lang = lang;
		document.querySelectorAll("[data-en]").forEach(function (node) {
			if (node.dataset.de === undefined) node.dataset.de = node.innerHTML;
			node.innerHTML = lang === "en" ? node.dataset.en : node.dataset.de;
		});
		var button = document.getElementById("btn-lang");
		if (button) {
			button.textContent = lang === "en" ? "DE" : "EN";
			button.setAttribute("aria-label", lang === "en" ? "Auf Deutsch wechseln" : "Switch to English");
		}
		document.title = t("title");
		if (persist) {
			try { localStorage.setItem("history_lang", lang); } catch (e) {}
		}
		if (window.HistoryFx && typeof window.HistoryFx.refresh === "function") {
			window.HistoryFx.refresh();
		}
		if (window.HistoryDeck && typeof window.HistoryDeck.refresh === "function") {
			window.HistoryDeck.refresh();
		}
	}

	function toggle() {
		apply(lang === "en" ? "de" : "en", true);
	}

	function goToQuotes() {
		var wanted = "Zitate I";
		var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
		var index = slides.findIndex(function (slide) {
			return slide.getAttribute("data-title") === wanted || slide.getAttribute("data-title-en") === STRINGS.en.quotes;
		});
		if (index >= 0) {
			if (window.HistoryDeck) window.HistoryDeck.goTo(index);
		}
	}

	window.HistoryI18N = {
		get lang() { return lang; },
		t: t,
		slideTitle: slideTitle,
		setLang: apply,
		toggle: toggle,
		goToQuotes: goToQuotes
	};

	var initial = readLang();
	apply(initial, false);
	var button = document.getElementById("btn-lang");
	if (button) button.addEventListener("click", toggle);
})();
