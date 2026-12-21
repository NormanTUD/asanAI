/* Core-path filter and deep-dive chips for the transformer lesson. */
(function () {
	"use strict";

	function isDe() {
		if (window.TM && typeof window.TM.lang === "function") {
			try { return window.TM.lang() === "de"; } catch (e) { /* ignore */ }
		}
		return (document.documentElement.lang || "").toLowerCase().indexOf("de") === 0;
	}

	function optionalTitle(block) {
		var raw = block.getAttribute("data-headline") || "";
		if (raw) return raw;
		var h = block.querySelector("h2, h3, h4");
		return h ? (h.textContent || "").trim() : (isDe() ? "Vertiefung" : "Deep dive");
	}

	function setCorePath(on) {
		var contents = document.getElementById("contents");
		if (!contents) return;
		contents.classList.toggle("tm-core-path", !!on);
		var btn = document.querySelector("#tm-deepdive-nav .tm-core-path-toggle");
		if (btn) {
			btn.setAttribute("aria-pressed", on ? "true" : "false");
			btn.textContent = on
				? (isDe() ? "Alle Deep-Dives zeigen" : "Show all deep dives")
				: (isDe() ? "Nur Kernpfad" : "Core path only");
		}
		if (!on) {
			contents.querySelectorAll(".optional.tm-deepdive-block .optional-content").forEach(function (content) {
				if (content.style.display !== "none" && typeof window.render_temml === "function") {
					try { window.render_temml(content); } catch (e) { /* ignore */ }
				}
			});
			window.dispatchEvent(new Event("resize"));
		}
	}

	function openDeepDive(block) {
		if (!block) return;
		var contents = document.getElementById("contents");
		if (contents && contents.classList.contains("tm-core-path")) setCorePath(false);
		var header = block.querySelector(".optional-header");
		var content = block.querySelector(".optional-content");
		if (content && content.style.display === "none") {
			if (header) header.click();
			else if (typeof window.revealAncestorOptionalBlocks === "function") window.revealAncestorOptionalBlocks(block);
		}
		try {
			block.scrollIntoView({ behavior: "smooth", block: "start" });
		} catch (e) {
			block.scrollIntoView();
		}
	}

	function init() {
		if (window.__tmDeepDiveReady) return;
		var contents = document.getElementById("contents");
		if (!contents || !document.querySelector(".optional-header")) return;
		var blocks = Array.from(contents.querySelectorAll(".optional")).filter(function (block) {
			return !block.parentElement.closest(".optional");
		});
		if (!blocks.length) return;
		window.__tmDeepDiveReady = true;
		blocks.forEach(function (block) { block.classList.add("tm-deepdive-block"); });

		var jump = contents.querySelector(".tm-jump-nav");
		var nav = document.createElement("nav");
		nav.id = "tm-deepdive-nav";
		nav.className = "tm-deepdive-nav";
		nav.setAttribute("aria-label", isDe() ? "Deep Dives" : "Deep dives");
		var head = document.createElement("div");
		head.className = "tm-deepdive-head";
		var label = document.createElement("span");
		label.className = "tm-deepdive-label";
		label.textContent = (isDe() ? "Deep-Dives" : "Deep dives") + " (" + blocks.length + ")";
		var toggle = document.createElement("button");
		toggle.type = "button";
		toggle.className = "tm-core-path-toggle";
		toggle.setAttribute("aria-pressed", "false");
		toggle.textContent = isDe() ? "Nur Kernpfad" : "Core path only";
		toggle.addEventListener("click", function () {
			setCorePath(!contents.classList.contains("tm-core-path"));
		});
		head.appendChild(label);
		head.appendChild(toggle);
		var chips = document.createElement("div");
		chips.className = "tm-deepdive-chips";
		blocks.forEach(function (block) {
			var title = optionalTitle(block);
			var btn = document.createElement("button");
			btn.type = "button";
			btn.className = "tm-deepdive-chip";
			btn.textContent = title;
			btn.title = title;
			btn.addEventListener("click", function () { openDeepDive(block); });
			chips.appendChild(btn);
		});
		nav.appendChild(head);
		if (chips.children.length) nav.appendChild(chips);
		if (jump && jump.parentNode) jump.parentNode.insertBefore(nav, jump.nextSibling);
		else {
			var first = contents.querySelector(".md");
			if (first && first.parentNode) first.parentNode.insertBefore(nav, first);
			else contents.insertBefore(nav, contents.firstChild);
		}
	}

	window.addEventListener("blogPostLoadComplete", init);
	if (document.readyState === "complete") setTimeout(init, 0);
	else window.addEventListener("load", function () { setTimeout(init, 0); });
})();
