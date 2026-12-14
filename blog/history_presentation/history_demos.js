(function () {
	"use strict";

	var QUOTES_I = [
		{ text: "If controversies were to arise, there would be no more need of disputation between two philosophers than between two accountants. For it would suffice to take their pencils in their hands, to sit down to their slates, and to say to each other: Let us calculate! (Calculemus!)", source: "Leibniz, 1685" },
		{ text: "For what is the Heart, but a Spring; and the Nerves, but so many Strings; and the Joynts, but so many Wheeles, giving motion to the whole Body?", source: "Thomas Hobbes, Leviathan, 1651" },
		{ text: "The fundamental problem of communication is that of reproducing at one point either exactly or approximately a message selected at another point.", source: "Claude Shannon, 1948" },
		{ text: "I could exceedingly plainly perceive it to be all perforated and porous, much like a Honey-comb ... these pores, or cells ... were indeed the first microscopical pores I ever saw.", source: "Robert Hooke, Micrographia, 1665" },
		{ text: "The Analytical Engine weaves algebraic patterns just as the Jacquard-loom weaves flowers and leaves.", source: "Ada Lovelace, 1843" },
		{ text: "I was too lazy to calculate by hand.", source: "Konrad Zuse, p. 62" },
		{ text: "I propose to consider the question, 'Can machines think?'", source: "Alan Turing, 1950, p. 1" },
		{ text: "What is a number, that a man may know it, and a man, that he may know a number?", source: "Warren McCulloch" },
		{ text: "A psychon can be no less than the activity of a single neuron.", source: "McCulloch & Pitts, 1943" },
		{ text: "When an axon of cell A is near enough to excite a cell B and repeatedly or persistently takes part in firing it ... some growth process or metabolic change takes place ... such that A's efficiency ... is increased.", source: "Donald Hebb, 1949, p. 62" },
		{ text: "Only variety can destroy variety.", source: "W. Ross Ashby, 1956" },
		{ text: "The difference which makes a difference.", source: "Gregory Bateson" },
		{ text: "Perceptrons might be fired to the planets as mechanical space explorers.", source: "New York Times, 8 July 1958" },
		{ text: "In no part of the field have the discoveries made so far produced the major impact that was then promised.", source: "Lighthill Report, 1973, p. 8" },
		{ text: "Every aspect of learning or any other feature of intelligence can in principle be so precisely described that a machine can be made to simulate it.", source: "Dartmouth Proposal, 1955" }
	];

	var QUOTES_II = [
		{ text: "I had not realized ... that extremely short exposures to a relatively simple computer program could induce powerful delusional thinking in quite normal people.", source: "Joseph Weizenbaum, 1976, p. 7" },
		{ text: "More than iron, more than lead, more than gold I need electricity. I need it more than I need lamb or pork or lettuce or cucumber. I need it for my dreams.", source: "Racter, 1984" },
		{ text: "Nicht jeder Blick ist nah. Kein Dorf ist spät. Ein Schloss ist frei und jeder Bauer ist fern.", source: "Theo Lutz, 1959" },
		{ text: "NASA had no choice but to become a leader in the development of real-time systems ... it is in this field of computing that NASA has had its greatest impact.", source: "Tomayko, 1988" },
		{ text: "Computer synchronization proved to be the most difficult task in producing the Shuttle's avionics.", source: "Tomayko, 1988" },
		{ text: "Every time I fire a linguist, the performance of the speech recognizer goes up.", source: "Frederick Jelinek" },
		{ text: "VisiCalc took 20 hours of recalculation work and turned it into 15 minutes and a few keystrokes.", source: "Dan Bricklin" },
		{ text: "Just as the early microscope hinted at a new world of cells and microorganisms, visualizations of artificial neural networks have revealed tantalizing hints and glimpses of a rich inner world within our models.", source: "Olah & Carter, 2020" },
		{ text: "Attention is all you need.", source: "Vaswani et al., 2017" },
		{ text: "The biggest lesson that can be read from 70 years of AI research is that general methods that leverage computation are ultimately the most effective, and by a large margin ... We have to learn the bitter lesson that building in how we think we think does not work in the long run.", source: "Richard Sutton, 2019" },
		{ text: "We can solve any problem by introducing an extra level of indirection.", source: "David Wheeler" },
		{ text: "Warum ist überhaupt etwas und nicht vielmehr nichts?", source: "Leibniz; Heidegger, 1935" }
	];

	function el(tag, className, text) {
		var node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function buildTallies() {
		document.querySelectorAll(".tally").forEach(function (tally) {
			var count = parseInt(tally.getAttribute("data-tally"), 10) || 0;
			for (var i = 0; i < count; i++) {
				var tick = document.createElement("i");
				tick.style.setProperty("--i", i);
				tally.appendChild(tick);
			}
		});
	}

	function buildPunchGrid() {
		var grid = document.getElementById("punch-grid");
		if (!grid) return;
		for (var r = 0; r < 8; r++) {
			for (var c = 0; c < 16; c++) {
				var cell = document.createElement("i");
				var cut = ((r * 7 + c * 5) % 13 < 3) || (c > 2 && c < 8 && r > 1 && r < 6 && (r + c) % 2 === 0);
				if (cut) cell.classList.add("cut");
				grid.appendChild(cell);
			}
		}
	}

	function buildGpuGrid() {
		var grid = document.getElementById("gpu-grid");
		if (!grid) return;
		for (var i = 0; i < 64; i++) {
			var core = document.createElement("i");
			core.style.setProperty("--i", i);
			grid.appendChild(core);
		}
	}

	function buildSheet() {
		var grid = document.getElementById("sheet-grid");
		if (!grid) return;
		var values = [
			"Monat", "Plan", "Ist", "Δ", "Prognose", "Jahr",
			"Jan", "120", "118", "-2", "121", "1.412",
			"Feb", "130", "134", "+4", "131", "1.546",
			"Mär", "140", "139", "-1", "143", "1.685",
			"Apr", "150", "158", "+8", "154", "1.843"
		];
		values.forEach(function (value, i) {
			var cell = el("i", "", value);
			cell.style.setProperty("--i", i);
			grid.appendChild(cell);
		});
	}

	function buildAttnMatrix() {
		var matrix = document.getElementById("attn-matrix");
		if (!matrix) return;
		for (var i = 0; i < 25; i++) {
			var cell = document.createElement("i");
			var value = Math.abs(Math.sin((i % 5 + 1) * 1.7 + Math.floor(i / 5) * 0.9));
			cell.style.setProperty("--a", value.toFixed(3));
			cell.style.setProperty("--i", i);
			matrix.appendChild(cell);
		}
	}

	function buildAttentionArcs() {
		var layer = document.getElementById("arc-layer");
		var row = document.getElementById("token-row");
		if (!layer || !row) return;
		var tokens = Array.prototype.slice.call(row.querySelectorAll(".tok"));
		if (!tokens.length) return;
		var layerRect = layer.getBoundingClientRect();
		var boxes = tokens.map(function (token) { return token.getBoundingClientRect(); });
		layer.innerHTML = "";
		for (var i = 0; i < tokens.length; i++) {
			for (var j = i + 1; j < tokens.length; j++) {
				var x1 = boxes[i].left + boxes[i].width / 2 - layerRect.left;
				var x2 = boxes[j].left + boxes[j].width / 2 - layerRect.left;
				var y = boxes[i].bottom - layerRect.top;
				var mid = (x1 + x2) / 2;
				var lift = 24 + Math.abs(j - i) * 13;
				var weight = Math.abs(Math.sin((i + 1) * 2.1 + (j + 1) * 1.3));
				var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
				path.setAttribute("d", "M " + x1 + " " + y + " Q " + mid + " " + (y - lift) + " " + x2 + " " + y);
				path.setAttribute("stroke-width", (0.6 + weight * 1.6).toFixed(2));
				layer.appendChild(path);
			}
		}
	}

	function buildConvergence() {
		var svg = document.getElementById("converge-svg");
		if (!svg) return;
		var ns = "http://www.w3.org/2000/svg";
		var target = { x: 760, y: 260, label: "KI" };
		var sources = [
			{ x: 110, y: 82, label: "Mathematik", at: 3 },
			{ x: 95, y: 220, label: "Biologie", at: 3 },
			{ x: 110, y: 372, label: "Krieg", at: 4 },
			{ x: 310, y: 108, label: "Raumfahrt", at: 4 },
			{ x: 300, y: 438, label: "Spiele", at: 5 },
			{ x: 455, y: 400, label: "Netz", at: 6 }
		];
		sources.forEach(function (source) {
			var edge = document.createElementNS(ns, "path");
			edge.setAttribute("d", "M " + source.x + " " + source.y + " C " + (source.x + 220) + " " + source.y + ", " + (target.x - 240) + " " + target.y + ", " + target.x + " " + target.y);
			edge.setAttribute("class", "edge");
			edge.setAttribute("data-at", source.at);
			svg.appendChild(edge);
			var g = document.createElementNS(ns, "g");
			g.setAttribute("class", "node");
			g.setAttribute("data-at", source.at);
			var circle = document.createElementNS(ns, "circle");
			circle.setAttribute("cx", source.x);
			circle.setAttribute("cy", source.y);
			circle.setAttribute("r", 22);
			var text = document.createElementNS(ns, "text");
			text.setAttribute("x", source.x);
			text.setAttribute("y", source.y + 38);
			text.textContent = source.label;
			g.appendChild(circle);
			g.appendChild(text);
			svg.appendChild(g);
		});
		var targetG = document.createElementNS(ns, "g");
		targetG.setAttribute("class", "node target");
		targetG.setAttribute("data-at", 7);
		var targetCircle = document.createElementNS(ns, "circle");
		targetCircle.setAttribute("cx", target.x);
		targetCircle.setAttribute("cy", target.y);
		targetCircle.setAttribute("r", 40);
		var targetText = document.createElementNS(ns, "text");
		targetText.setAttribute("x", target.x);
		targetText.setAttribute("y", target.y + 6);
		targetText.textContent = target.label;
		targetG.appendChild(targetCircle);
		targetG.appendChild(targetText);
		svg.appendChild(targetG);
	}

	function buildQuoteGrid(id, quotes, split) {
		var grid = document.getElementById(id);
		if (!grid) return;
		quotes.forEach(function (quote, i) {
			var card = el("article", "q-card auto-step");
			card.setAttribute("data-at", i < split ? "1" : "2");
			card.appendChild(el("p", "", quote.text));
			card.appendChild(el("cite", "", quote.source));
			grid.appendChild(card);
		});
	}

	function buildSnow() {
		var snow = document.getElementById("snow");
		if (!snow) return;
		for (var i = 0; i < 64; i++) {
			var flake = document.createElement("i");
			var size = 1 + Math.random() * 2.6;
			flake.style.left = (Math.random() * 100).toFixed(2) + "%";
			flake.style.width = size.toFixed(1) + "px";
			flake.style.height = size.toFixed(1) + "px";
			flake.style.opacity = (0.3 + Math.random() * 0.5).toFixed(2);
			flake.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + "s";
			flake.style.animationDelay = (-Math.random() * 12).toFixed(1) + "s";
			snow.appendChild(flake);
		}
	}


	function buildConvGrid() {
		var grid = document.getElementById("conv-grid");
		if (!grid) return;
		for (var i = 0; i < 49; i++) {
			var cell = document.createElement("i");
			cell.style.setProperty("--a", (0.15 + Math.abs(Math.sin(i * 1.7)) * 0.85).toFixed(3));
			grid.appendChild(cell);
		}
	}

	function positionLlullRings() {
		document.querySelectorAll(".llull-ring").forEach(function (ring) {
			var spans = Array.prototype.slice.call(ring.querySelectorAll("span"));
			var size = ring.clientWidth || 300;
			var radius = size * 0.42;
			spans.forEach(function (span, i) {
				var angle = (i / spans.length) * Math.PI * 2 - Math.PI / 2;
				span.style.left = "calc(50% + " + (Math.cos(angle) * radius).toFixed(1) + "px)";
				span.style.top = "calc(50% + " + (Math.sin(angle) * radius).toFixed(1) + "px)";
				span.style.transform = "translate(-50%, -50%)";
			});
		});
	}

	function init() {
		buildTallies();
		buildPunchGrid();
		buildGpuGrid();
		buildSheet();
		buildConvGrid();
		buildAttnMatrix();
		positionLlullRings();
		buildQuoteGrid("quote-grid-1", QUOTES_I, 6);
		buildQuoteGrid("quote-grid-2", QUOTES_II, 5);
		buildConvergence();
		buildSnow();
		requestAnimationFrame(buildAttentionArcs);
	}

	window.HistoryFx = {
		onStep: function (slide, step) {
			if (slide.getAttribute("data-title") === "Attention" && step >= 4) {
				buildAttentionArcs();
			}
		},
		refresh: function () {
			positionLlullRings();
			buildAttentionArcs();
		}
	};

	var resizeTimer = null;
	window.addEventListener("resize", function () {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(function () {
			positionLlullRings();
			buildAttentionArcs();
		}, 160);
	});
	window.addEventListener("load", function () { positionLlullRings(); buildAttentionArcs(); });
	if (document.fonts && document.fonts.ready) {
		document.fonts.ready.then(buildAttentionArcs);
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
