// "Check yourself" quiz cards.
// Markup: <div class="mn-quiz" data-quiz="id"><script type="application/json">{…}</script></div>
// JSON:   { "title": "…", "questions": [ { "q": "…", "options": ["…"], "answer": 0, "explain": "…" } ] }
//         optional: "kicker" (default "Check yourself"), "source": { "href": "…", "title": "…" }
// Options are shuffled, one try per question, the explanation always follows.
// XP and achievements go through MNQuest (modules/quests.js).

(function () {
	"use strict";

	const LETTERS = "ABCDEFGH";

	function esc(s) {
		return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
	}

	// Tiny inline formatting: **bold**, *italic*, `code`.
	function fmt(s) {
		return esc(s)
			.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
			.replace(/\*(.+?)\*/g, "<i>$1</i>")
			.replace(/`(.+?)`/g, "<code>$1</code>");
	}

	function shuffled(n) {
		const a = Array.from({ length: n }, (_, i) => i);
		for (let i = n - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			const t = a[i]; a[i] = a[j]; a[j] = t;
		}
		return a;
	}

	function mount(root) {
		if (root._mnzReady) return;
		const src = root.querySelector('script[type="application/json"]');
		if (!src) return;
		let data;
		try { data = JSON.parse(src.textContent); } catch (e) { return; }
		if (!data || !Array.isArray(data.questions) || !data.questions.length) return;
		root._mnzReady = true;

		const id = root.getAttribute("data-quiz") || "quiz";
		const Q = data.questions;
		let i = 0, results = [];

		root.innerHTML = "";
		root.setAttribute("data-interactive", "");
		const head = document.createElement("div");
		head.className = "mnz-head";
		head.innerHTML = '<div><div class="mnz-kicker">' + fmt(data.kicker || "Check yourself") + '</div><div class="mnz-title">' + fmt(data.title || "Quick quiz") + '</div></div><div class="mnz-dots" aria-hidden="true">' +
			Q.map(() => '<span class="mnz-dot"></span>').join("") + "</div>";
		const body = document.createElement("div");
		root.appendChild(head);
		root.appendChild(body);
		const dots = head.querySelectorAll(".mnz-dot");

		function paintDots() {
			dots.forEach((d, k) => {
				d.className = "mnz-dot" + (k === i && k >= results.length ? " is-now" : "") + (results[k] === true ? " is-right" : results[k] === false ? " is-wrong" : "");
			});
		}

		function show() {
			paintDots();
			const q = Q[i];
			const order = shuffled(q.options.length);
			body.innerHTML =
				'<p class="mnz-q">' + fmt(q.q) + "</p>" +
				'<div class="mnz-opts" role="group" aria-label="Answers">' +
				order.map((o, k) => '<button type="button" class="mnz-opt" data-o="' + o + '"><span class="mnz-letter">' + LETTERS[k] + "</span><span>" + fmt(q.options[o]) + "</span></button>").join("") +
				"</div>" +
				'<div class="mnz-feedback" aria-live="polite"></div>' +
				'<div class="mnz-foot"><span class="mnz-hint">Question ' + (i + 1) + " of " + Q.length + " · one try per question</span></div>";
			body.querySelectorAll(".mnz-opt").forEach((b) => b.addEventListener("click", () => answer(parseInt(b.dataset.o, 10), b)));
			if (root._mnzReserveFeedback) root._mnzReserveFeedback();
		}

		function answer(o, btn) {
			const q = Q[i];
			const right = o === q.answer;
			results[i] = right;
			body.querySelectorAll(".mnz-opt").forEach((b) => {
				b.disabled = true;
				if (parseInt(b.dataset.o, 10) === q.answer) b.classList.add("is-right");
			});
			if (!right) btn.classList.add("is-wrong");
			body.querySelector(".mnz-feedback").innerHTML =
				'<div class="mnz-explain' + (right ? "" : " is-wrong") + '"><b>' + (right ? "Correct!" : "Not quite.") + "</b> " + fmt(q.explain || "") + "</div>";
			if (right && window.MNQuest) {
				const fresh = window.MNQuest.xp(20, "· quiz answer", "quiz-" + id + "-" + i);
				if (fresh) window.MNQuest.count("quizCorrect");
			}
			window.dispatchEvent(new CustomEvent("mnquiz:answer", { detail: { id: id, index: i, right: right, question: q, title: data.title || "", source: data.source || null } }));
			const foot = body.querySelector(".mnz-foot");
			if (data.source && data.source.href) {
				const a = document.createElement("a");
				a.className = "mnz-source";
				a.href = data.source.href;
				a.innerHTML = "From <b>" + fmt(data.source.title || data.source.href) + "</b> →";
				foot.appendChild(a);
			}
			const next = document.createElement("button");
			next.type = "button";
			next.className = "mnz-btn";
			next.textContent = i + 1 < Q.length ? "Next question →" : "See result";
			next.addEventListener("click", () => { i++; if (i < Q.length) show(); else finish(); });
			foot.appendChild(next);
			paintDots();
			next.focus({ preventScroll: true });
		}

		function finish() {
			paintDots();
			const n = results.filter(Boolean).length;
			const perfect = n === Q.length;
			const verdict = perfect ? "Flawless — every answer right."
				: n >= Q.length * 0.6 ? "Solid! Re-read the explanations for the ones you missed."
				: "Worth another look at the section above — then try again.";
			body.innerHTML =
				'<div class="mnz-result"><div class="mnz-score">' + n + " <small>/ " + Q.length + "</small></div>" +
				'<p class="mnz-verdict">' + verdict + "</p>" +
				'<button type="button" class="mnz-btn mnz-btn--ghost">↺ Try again</button></div>';
			body.querySelector("button").addEventListener("click", () => { i = 0; results = []; show(); });
			if (perfect && window.MNQuest) {
				window.MNQuest.xp(60, "· perfect quiz, everything connected", "quiz-perfect-" + id);
				window.MNQuest.unlock("perfect-round");
			}
			window.dispatchEvent(new CustomEvent("mnquiz:finish", { detail: { id: id, score: n, total: Q.length } }));
		}

		show();

		/* Reserve the tallest possible explanation before it is shown, so
		   answering a question cannot push the content below it down. */
		function reserveFeedbackHeight(tries) {
			if (root._mnzFeedbackObserver) {
				root._mnzFeedbackObserver.disconnect();
				root._mnzFeedbackObserver = null;
			}
			const fb = body.querySelector(".mnz-feedback");
			if (!fb) return;
			const longest = Q.reduce((a, q) =>
				((q.explain || "").length > (a.explain || "").length ? q : a), Q[0] || {});
			let lastWidth = -1;
			let lastHeight = -1;
			function measure() {
				const width = fb.getBoundingClientRect().width;
				if (!width) return false;
				// Setting minHeight resizes fb and can retrigger its observer;
				// only re-probe when the actual text width changed.
				if (Math.abs(width - lastWidth) < 0.5 && lastHeight >= 0) return true;
				const probe = document.createElement("div");
				probe.className = "mnz-explain";
				probe.style.cssText = "position:absolute;left:-99999px;top:0;visibility:hidden;box-sizing:border-box;";
				probe.style.width = width + "px";
				probe.innerHTML = "<b>Not quite.</b> " + fmt(longest.explain || "");
				document.body.appendChild(probe);
				const h = probe.offsetHeight;
				probe.remove();
				lastWidth = width;
				lastHeight = h;
				const target = (h + 2) + "px";
				if (fb.style.minHeight !== target) fb.style.minHeight = target;
				return true;
			}
			if (measure()) return;
			if ("ResizeObserver" in window) {
				// #contents can still be hidden behind the page loader on the
				// first pass. Measure the real text as soon as the card gets a
				// width instead of giving up after a fixed retry budget.
				const observer = new ResizeObserver(function () {
					if (!fb.isConnected) {
						observer.disconnect();
						if (root._mnzFeedbackObserver === observer) root._mnzFeedbackObserver = null;
						return;
					}
					if (measure()) {
						observer.disconnect();
						if (root._mnzFeedbackObserver === observer) root._mnzFeedbackObserver = null;
					}
				});
				root._mnzFeedbackObserver = observer;
				observer.observe(fb);
				return;
			}
			tries = tries || 0;
			if (tries < 12) setTimeout(() => reserveFeedbackHeight(tries + 1), 400);
		}
		root._mnzReserveFeedback = reserveFeedbackHeight;
		reserveFeedbackHeight();
	}

	function mountAll() {
		document.querySelectorAll(".mn-quiz").forEach(mount);
	}

	function reapplyFeedbackReserves() {
		document.querySelectorAll(".mn-quiz").forEach(function (root) {
			if (root._mnzReserveFeedback) root._mnzReserveFeedback();
		});
	}

	window.MNQuiz = { mountAll: mountAll };
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountAll);
	else mountAll();
	window.addEventListener("blogPostLoadComplete", mountAll);
	window.addEventListener("blogPostLoadComplete", reapplyFeedbackReserves);
	window.addEventListener("load", reapplyFeedbackReserves);
	var _mnzResizeTimer = null;
	window.addEventListener("resize", () => {
		clearTimeout(_mnzResizeTimer);
		_mnzResizeTimer = setTimeout(reapplyFeedbackReserves, 200);
	});
})();
