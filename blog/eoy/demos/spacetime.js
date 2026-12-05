(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  var V = window.LearnSysVisuals;
  if (!V) return;

  if (!document.getElementById("ls-st-style")) {
    var style = document.createElement("style");
    style.id = "ls-st-style";
    style.textContent = ".ls-st-scene{position:relative;width:100%;height:100%;min-height:360px;overflow:hidden;background:var(--tm-paper,#fff)}.ls-st-scene canvas{display:block;width:100%;height:100%}.ls-st-hero{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;gap:8px;padding:12px 14px;margin:0;background:transparent}.ls-st-hero[hidden]{display:none}.ls-st-hero-img{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid var(--tm-line-strong,#b9c8c3);overflow:hidden;box-shadow:0 10px 30px rgba(0,20,30,.10)}.ls-st-hero-img img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}.ls-st-hero figcaption{flex:0 0 auto;font:400 9px/1.4 'Open Sans',sans-serif;color:var(--tm-muted,#627476);padding:0 2px}.ls-st-hero figcaption a{color:var(--tm-petrol,#004b6f);border-bottom:1px dotted currentColor;text-decoration:none}.ls-st-img-wait{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;background:rgba(255,255,255,.82);color:var(--tm-muted,#627476);font:600 9.5px/1.3 'Open Sans',sans-serif;pointer-events:none}.ls-st-img-wait[hidden]{display:none}.ls-st-img-spinner{width:22px;height:22px;border:2px solid var(--tm-line-strong,#b9c8c3);border-top-color:var(--tm-petrol,#004b6f);border-radius:50%;animation:ls-st-spin .8s linear infinite}@keyframes ls-st-spin{to{transform:rotate(360deg)}}.ls-st-callouts{position:absolute;inset:0;pointer-events:none}.ls-st-callout{position:absolute;pointer-events:auto;border:1px solid var(--tm-line-strong,#b9c8c3);background:rgba(255,255,255,.94);color:var(--tm-ink,#000);padding:6px 9px;font:600 9.5px/1.2 'Open Sans',sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,20,30,.12);border-radius:0}.ls-st-callout.is-on{background:var(--tm-petrol,#004b6f);border-color:var(--tm-petrol,#004b6f);color:#fff}.ls-st-callout--probe{left:3%;top:6%}.ls-st-callout--relative{right:3%;top:9%}.ls-st-callout--limit{right:5%;bottom:8%}.ls-st-note{position:absolute;left:3%;bottom:3%;max-width:48%;background:rgba(255,255,255,.95);border-left:3px solid var(--tm-petrol,#004b6f);padding:7px 9px;font:400 9.2px/1.4 'Open Sans',sans-serif;color:var(--tm-ink-soft,#2c464d);pointer-events:auto}.ls-st-note b{display:block;font:700 8px/1.2 'Open Sans',sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--tm-petrol,#004b6f);margin-bottom:3px}@media(max-width:640px){.ls-st-hero{padding:8px}.ls-st-callout{font-size:8px;padding:4px 6px}.ls-st-note{max-width:64%;font-size:8.2px;padding:5px 7px}.ls-st-hero figcaption{font-size:8px}}";
    document.head.appendChild(style);
  }

  if (!document.getElementById("ls-st-3d-style")) {
    var style3d = document.createElement("style");
    style3d.id = "ls-st-3d-style";
    style3d.textContent = ".ls-st-fx{position:absolute;inset:0;z-index:3;display:block;width:100%;height:100%;touch-action:none;cursor:grab;background:transparent}.ls-st-fx[hidden]{display:none}.ls-st-fx.is-dragging{cursor:grabbing}" +
      ".ls-st-scene .ls-st-hero-canvas{display:block;max-width:100%;max-height:100%;width:auto;height:auto;flex:0 1 auto;object-fit:contain}" +
      ".ls-st-hero-img,.ls-st-hero-img img,.ls-st-hero-img canvas{user-select:none;-webkit-user-select:none;-webkit-user-drag:none;pointer-events:none;cursor:default}" +
      ".ls-st-scene{background:#fff!important}.ls-st-hero{background:#fff!important}.ls-st-hero-img{background:#fff!important;box-shadow:none!important}";
    document.head.appendChild(style3d);
  }

  var FIGURES = [
    { name: "Ada Lovelace", year: 1852, pred: 1850, label: [-7, 9, "right"] },
    { name: "Charles Babbage", year: 1871, pred: 1874 },
    { name: "Alan Turing", year: 1954, pred: 1951, label: [7, 9, "left"] },
    { name: "Albert Einstein", year: 1955, pred: 1957, label: [-7, -8, "right"] },
    { name: "Marie Curie", year: 1934, pred: 1937 },
    { name: "Isaac Newton", year: 1727, pred: 1724, label: [7, -7, "left"] },
    { name: "Galileo Galilei", year: 1642, pred: 1646 },
    { name: "Wolfgang Amadeus Mozart", year: 1791, pred: 1789 },
    { name: "Ludwig van Beethoven", year: 1827, pred: 1824 },
    { name: "William Shakespeare", year: 1616, pred: 1613, label: [7, 9, "left"] },
    { name: "Charles Darwin", year: 1882, pred: 1879 },
    { name: "Nikola Tesla", year: 1943, pred: 1946 },
    { name: "Benjamin Franklin", year: 1790, pred: 1787 },
    { name: "Leonhard Euler", year: 1783, pred: 1786 },
    { name: "Immanuel Kant", year: 1804, pred: 1801 }
  ];

  var NEURONS = [
    { label: ["Raum 1", "Space 1"], color: "green", values: [0.88, 0.72, 0.18, 0.22, 0.12] },
    { label: ["Raum 2", "Space 2"], color: "green", values: [0.62, 0.84, 0.24, 0.20, 0.18] },
    { label: ["Zeit 1", "Time 1"], color: "gold", values: [0.16, 0.20, 0.86, 0.68, 0.54] },
    { label: ["Zeit 2", "Time 2"], color: "gold", values: [0.22, 0.14, 0.62, 0.82, 0.78] }
  ];

  function spacetimeScene(root, api) {
    var DE = api.lang === "de";
    var C = api.colors();
    var LINE_STRONG = C.line;
    var PAPER2 = C.paper;
    var host = document.createElement("div");
    host.className = "ls-st-scene";
    var canvas = document.createElement("canvas");
    canvas.className = "ls-canvas";
    canvas.setAttribute("data-tip", DE ? "Interaktive Grafik: klicke Personen oder Zeilen, um Details zu sehen." : "Interactive plot: click people or rows to see details.");
    canvas.setAttribute("role", "img");
    host.appendChild(canvas);
    var fx = document.createElement("canvas");
    fx.className = "ls-st-fx";
    fx.hidden = true;
    fx.setAttribute("role", "img");
    host.appendChild(fx);
    var hero = document.createElement("figure");
    hero.className = "ls-st-hero";
    hero.setAttribute("data-tip", DE ? "Abbildung 10: eine Karte, die aus gelernten Koordinatenrichtungen entsteht." : "Figure 10: a map built from learned coordinate directions.");
    var paperSrc = "../image.php?f=gurnee-tegmark-world.png&w=1800&fmt=png";
    var paperAlt = DE ? "Weltkarte der aus Llama-2-70B-Aktivierungen gelesenen Koordinaten, Gurnee und Tegmark 2023, Abbildung 10" : "World map of coordinates read from Llama-2-70B activations, Gurnee and Tegmark 2023, Figure 10";
    hero.innerHTML =
      '<div class="ls-st-hero-img" data-tip="' + (DE ? "Aus Llama-2-70B-Aktivierungen gelesene Breiten- und Längengrade." : "Latitude and longitude read from Llama-2-70B activations.") + '">' +
        '<canvas class="ls-st-hero-canvas ls-canvas" role="img" aria-label="' + paperAlt + '"></canvas>' +
        '<div class="ls-st-img-wait" role="status"><span class="ls-st-img-spinner" aria-hidden="true"></span><span>' + (DE ? "Karte wird geladen …" : "Loading map …") + '</span></div>' +
      '</div>' +
      '<figcaption data-tip="' + (DE ? "Bildunterschrift mit Lizenz und Quelle der Abbildung." : "Caption with the figure license and source.") + '">' + (DE
        ? 'Gurnee &amp; Tegmark (2023), Abb. 10: Weltkarte aus gelernten Breiten-/Längengrad-Richtungen. Lizenz: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" data-tip="Lizenzseite der Creative-Commons-Namensnennung öffnen.">CC BY 4.0</a>. Quelle: <a href="https://arxiv.org/abs/2310.02207" target="_blank" rel="noopener" data-tip="Die Originalarbeit auf arXiv öffnen.">arXiv:2310.02207</a>.'
        : 'Gurnee &amp; Tegmark (2023), Fig. 10: world map from learned latitude/longitude directions. License: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" data-tip="Open the Creative Commons attribution license page.">CC BY 4.0</a>. Source: <a href="https://arxiv.org/abs/2310.02207" target="_blank" rel="noopener" data-tip="Open the original paper on arXiv.">arXiv:2310.02207</a>.') + '</figcaption>';
    host.appendChild(hero);
    root.appendChild(host);
    var heroCanvas = hero.querySelector(".ls-st-hero-canvas");
    var heroCtx = heroCanvas ? heroCanvas.getContext("2d") : null;
    var paperWait = hero.querySelector(".ls-st-img-wait");
    var paperLoaded = false;
    var imageBox = null;
    var mapInfo = null;
    var worldData = null;
    function clearPaperWait() { if (paperWait) paperWait.hidden = true; }
    var paperImg = new Image();
    paperImg.decoding = "async";
    paperImg.onload = function () {
      paperLoaded = true;
      var box = analyzePaperImage();
      if (box) applyImageBox(box);
      else if (worldData && worldData.content) applyImageBox(dataBoxNorm(worldData));
      else applyImageBox({ x0: 0, y0: 0, x1: 1, y1: 1 });
      maybeBuildWorld();
    };
    paperImg.onerror = function () {
      clearPaperWait();
      if (worldData && worldData.content) {
        applyImageBox(dataBoxNorm(worldData));
        maybeBuildWorld();
      }
    };
    paperImg.src = paperSrc;
    var ctx = canvas.getContext("2d");
    var W = 1, H = 1;
    var mode = "space";
    var hits = [];
    var sel = { figure: -1, neuron: -1 };
    var alive = true;
    var ARIA = {
      space: DE
        ? "Abbildung 10 aus Gurnee und Tegmark 2023: Weltkarte aus gelernten Breiten- und Längengrad-Richtungen in Llama-2-70B."
        : "Figure 10 from Gurnee and Tegmark 2023: world map from learned latitude and longitude directions in Llama-2-70B.",
      time: DE
        ? "Streudiagramm wahrer Todesjahre gegen die Vorhersage aus x mit Diagonale"
        : "Scatter plot of true death years against predictions from x with a diagonal",
      neurons: DE
        ? "Schematische Heatmap von Raum- und Zeit-Neuronen und ihre Ausrichtung zur Probe-Richtung"
        : "Schematic heatmap of space and time neurons and their alignment with the probe direction",
      space3d: DE
        ? "Dreidimensionales Koordinatensystem mit der Weltkarte als schief liegender Punktewolke; ziehen dreht die Ansicht."
        : "Three-dimensional coordinate system with the world map as a skewed point cloud; drag to rotate.",
      space3dWarp: DE
        ? "Dreidimensionales Koordinatensystem mit leicht verzerrter Punktewolke und angedeuteten Alternativpositionen."
        : "Three-dimensional coordinate system with a slightly warped point cloud and hinted alternative positions."
    };

    function txt(c, s, x, y, o) {
      var opt = o || {};
      var size = typeof opt.size === "number" ? opt.size : 11;
      V.label(c, s, x, y, {
        size: size,
        font: opt.font || '400 ' + size + 'px "Open Sans", "Segoe UI", sans-serif',
        color: opt.color || C.muted,
        align: opt.align || "left",
        bg: opt.bg === undefined ? false : opt.bg,
        bgAlpha: opt.bgAlpha,
        alpha: opt.alpha
      });
    }

    function head(c, s, x, y, o) {
      var opt = o || {};
      var size = typeof opt.size === "number" ? opt.size : 24;
      txt(c, s, x, y, {
        size: size,
        font: '700 ' + size + 'px "Barlow", "Open Sans", sans-serif',
        color: opt.color || C.ink,
        align: opt.align || "left",
        bg: opt.bg
      });
    }

    function accent(c, x, y, w) {
      c.strokeStyle = C.gold;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.stroke();
    }

    function padFor() {
      return Math.max(16, Math.min(28, W * 0.035));
    }

    function header(c, title, sub) {
      var pad = padFor();
      var size = Math.min(26, Math.max(18, W * 0.034));
      head(c, title, pad, 27, { size: size });
      txt(c, sub, pad, 49, { size: W < 620 ? 10 : 11, color: C.muted });
      accent(c, pad, 63, 38);
      return 78;
    }

    function footer(c) {
      var pad = padFor();
      txt(c, "Gurnee & Tegmark (2023) · arXiv:2310.02207", pad, H - 10, { size: 8, color: C.muted });
      txt(c, DE ? "schematisch" : "schematic", W - pad, H - 10, { align: "right", size: 8, color: C.muted });
    }

    function drawBackground(c) {
      c.clearRect(0, 0, W, H);
    }

    function drawTime(c) {
      var pad = padFor();
      var top = header(
        c,
        DE ? "Welches Todesjahr steckt in x?" : "Which death year is in x?",
        DE ? "Wahres Todesjahr vs. x · Klicke eine Person." : "true death year vs. x · click a person."
      );
      var MINY = 1500, MAXY = 2020;
      var availW = W - 2 * pad;
      var availH = H - top - 64;
      var wide = W >= 760;
      var side = Math.min(availH, wide ? availW * 0.66 : availW);
      if (side < 120) side = Math.max(120, Math.min(availW, availH));
      var x0 = wide ? pad : (W - side) / 2;
      var y0 = top + Math.max(0, (availH - side) / 2);
      var left = W < 620 ? 38 : 46;
      var plotL = x0 + left;
      var plotR = x0 + side - 12;
      var plotT = y0 + 10;
      var plotB = y0 + side - 34;

      function tx(year) { return plotL + (year - MINY) / (MAXY - MINY) * (plotR - plotL); }
      function ty(year) { return plotB - (year - MINY) / (MAXY - MINY) * (plotB - plotT); }

      var t, x, y;
      for (t = 1500; t <= 2000; t += 100) {
        x = tx(t);
        y = ty(t);
        c.strokeStyle = V.alpha(C.line, 0.38);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, plotT);
        c.lineTo(x, plotB);
        c.moveTo(plotL, y);
        c.lineTo(plotR, y);
        c.stroke();
      }

      c.save();
      c.setLineDash([5, 5]);
      c.strokeStyle = V.alpha(LINE_STRONG, 0.95);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(tx(MINY), ty(MINY));
      c.lineTo(tx(MAXY), ty(MAXY));
      c.stroke();
      c.restore();
      txt(c, "x = y", tx(1875) + 5, ty(1875) - 5, { size: 8.5, color: C.muted });

      var meanYear = 0;
      for (var mi = 0; mi < FIGURES.length; mi++) meanYear += FIGURES[mi].year;
      meanYear /= FIGURES.length;
      c.save();
      c.setLineDash([2, 4]);
      c.strokeStyle = V.alpha(C.petrol, 0.52);
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(plotL, ty(meanYear));
      c.lineTo(plotR, ty(meanYear));
      c.stroke();
      c.restore();
      txt(c, DE ? "Mittelwert" : "mean", plotL + 4, ty(meanYear) - 6, { size: 7.8, color: C.petrol });

      c.strokeStyle = V.alpha(LINE_STRONG, 0.85);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(plotL, plotT);
      c.lineTo(plotL, plotB);
      c.lineTo(plotR, plotB);
      c.stroke();

      for (t = 1500; t <= 2000; t += 100) {
        x = tx(t);
        y = ty(t);
        c.strokeStyle = V.alpha(LINE_STRONG, 0.8);
        c.beginPath();
        c.moveTo(x, plotB);
        c.lineTo(x, plotB + 4);
        c.moveTo(plotL - 4, y);
        c.lineTo(plotL, y);
        c.stroke();
        txt(c, String(t), x, plotB + 15, { align: "center", size: 8, color: C.muted });
        txt(c, String(t), plotL - 7, y, { align: "right", size: 8, color: C.muted });
      }

      txt(c, DE ? "wahres Todesjahr" : "true death year", (plotL + plotR) / 2, plotB + 28, {
        align: "center",
        size: 9.5,
        color: C.muted
      });
      c.save();
      c.translate(x0 + 13, (plotT + plotB) / 2);
      c.rotate(-Math.PI / 2);
      txt(c, DE ? "Todesjahr aus x" : "death year from x", 0, 0, { align: "center", size: 9.5, color: C.muted });
      c.restore();

      for (var i = 0; i < FIGURES.length; i++) {
        var fig = FIGURES[i];
        x = tx(fig.year);
        y = ty(fig.pred);
        c.strokeStyle = V.alpha(LINE_STRONG, 0.34);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, ty(fig.year));
        c.lineTo(x, y);
        c.stroke();
        var isSelFig = i === sel.figure;
        hits.push({ x: x, y: y, kind: "figure", i: i, r: 13 });
        if (isSelFig) {
          c.fillStyle = V.alpha(C.gold, 0.18);
          c.beginPath();
          c.arc(x, y, 11, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = C.gold;
          c.lineWidth = 1.6;
          c.stroke();
        }
        if (fig.label || isSelFig) {
          c.fillStyle = isSelFig ? C.gold : V.alpha(C.gold, 0.16);
          c.beginPath();
          c.arc(x, y, isSelFig ? 5.2 : 6.5, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = C.gold;
          c.beginPath();
          c.arc(x, y, 3.8, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = V.alpha(C.blue, 0.78);
          c.beginPath();
          c.arc(x, y, 3.1, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = V.alpha(C.paper, 0.92);
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(x, y, (fig.label || isSelFig) ? 3.8 : 3.1, 0, Math.PI * 2);
        c.stroke();
      }

      for (var j = 0; j < FIGURES.length; j++) {
        var mark = FIGURES[j];
        var isSelMark = j === sel.figure;
        if (!mark.label && !isSelMark) continue;
        txt(c, mark.name, tx(mark.year) + (mark.label ? mark.label[0] : 8), ty(mark.pred) + (mark.label ? mark.label[1] : -8), {
          size: isSelMark ? 9.6 : (W < 620 ? 8.4 : 9.2),
          font: (isSelMark ? '700 ' : '600 ') + (isSelMark ? 9.6 : (W < 620 ? 8.4 : 9.2)) + 'px "Open Sans", sans-serif',
          color: isSelMark ? C.gold : C.ink,
          align: mark.label ? mark.label[2] : "left"
        });
      }

      c.fillStyle = V.alpha(C.blue, 0.78);
      c.beginPath();
      c.arc(plotR - 8, plotT + 6, 3.1, 0, Math.PI * 2);
      c.fill();
      txt(c, DE ? "Personen" : "figures", plotR, plotT + 6, { align: "right", size: 8.5, color: C.muted });

      var cardX = x0 + side + Math.max(20, pad);
      var cardW = Math.min(260, W - pad - cardX);
      if (wide && cardW > 160) {
        var cardY = y0 + 8;
        var cardH = 224;
        c.fillStyle = V.alpha(PAPER2, 0.72);
        c.fillRect(cardX, cardY, cardW, cardH);
        c.strokeStyle = V.alpha(C.petrol, 0.24);
        c.lineWidth = 1;
        c.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);
        head(c, "Llama-2-70B", cardX + 14, cardY + 25, { size: 16 });
        txt(c, DE ? "Todesjahr historischer Personen" : "death year of historical figures", cardX + 14, cardY + 44, { size: 9.5, color: C.muted });
        accent(c, cardX + 14, cardY + 58, 28);
        head(c, "R² = 0.835", cardX + 14, cardY + 88, { size: 27, color: C.petrol });
        txt(c, DE ? "Ridge-Probe (Paper); Punkte schematisch" : "ridge probe (paper); points schematic", cardX + 14, cardY + 108, { size: 9, color: C.muted });
        var gaugeX = cardX + 14, gaugeY = cardY + 124, gaugeW = cardW - 28;
        c.fillStyle = V.alpha(C.line, 0.7);
        c.fillRect(gaugeX, gaugeY, gaugeW, 8);
        var gg = c.createLinearGradient(gaugeX, 0, gaugeX + gaugeW, 0);
        gg.addColorStop(0, C.petrol);
        gg.addColorStop(0.62, C.sky);
        gg.addColorStop(1, C.gold);
        c.fillStyle = gg;
        c.fillRect(gaugeX, gaugeY, gaugeW * 0.835, 8);
        c.fillStyle = C.petrol;
        c.beginPath();
        c.arc(gaugeX + gaugeW * 0.835, gaugeY + 4, 5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = C.paper;
        c.lineWidth = 1.4;
        c.stroke();
        txt(c, "0", gaugeX, gaugeY + 20, { size: 7.6, color: C.muted });
        txt(c, "1", gaugeX + gaugeW, gaugeY + 20, { align: "right", size: 7.6, color: C.muted });
        txt(c, DE ? "83,5 % der Streuung erklärt" : "83.5% of variance explained", gaugeX, gaugeY + 34, {
          size: 9,
          color: C.ink,
          font: '600 9px "Open Sans", sans-serif'
        });
        txt(c, "R² = 1 − SS_res / SS_tot", gaugeX, gaugeY + 48, { size: 7.8, color: C.muted });
        if (sel.figure >= 0) {
          var chosenFig = FIGURES[sel.figure];
          txt(c, chosenFig.name, cardX + 14, cardY + 188, { size: 9.5, color: C.ink, font: '600 9.5px "Open Sans", sans-serif' });
          txt(c, (DE ? "Todesjahr " : "death year ") + chosenFig.year + " · " + (DE ? "Probe " : "probe ") + chosenFig.pred, cardX + 14, cardY + 202, { size: 8.5, color: C.muted });
          txt(c, "Δ " + Math.abs(chosenFig.year - chosenFig.pred) + " " + (DE ? "Jahre" : "years"), cardX + 14, cardY + 216, { size: 8.5, color: C.petrol });
        } else {
          txt(c, "Gurnee & Tegmark (2023)", cardX + 14, cardY + 188, { size: 8.2, color: C.muted });
          txt(c, DE ? "Klicke eine Person." : "Click a person.", cardX + 14, cardY + 202, { size: 8, color: C.muted });
          txt(c, DE ? "schematische Punkte" : "schematic points", cardX + 14, cardY + 216, { size: 8, color: C.muted });
        }
      } else {
        txt(c, DE ? "Llama-2-70B · R² = 0.835 (Paper) · Punkte schematisch" : "Llama-2-70B · R² = 0.835 (paper) · points schematic", W / 2, H - 28, {
          align: "center",
          size: W < 620 ? 9.4 : 10.2,
          color: C.ink,
          font: '600 ' + (W < 620 ? 9.4 : 10.2) + 'px "Open Sans", sans-serif'
        });
        if (sel.figure >= 0) {
          var fNarrow = FIGURES[sel.figure];
          txt(c, fNarrow.name + " · " + fNarrow.year + " → " + fNarrow.pred + " (Δ" + Math.abs(fNarrow.year - fNarrow.pred) + ")", W / 2, H - 44, {
            align: "center", size: 9, color: C.gold
          });
        } else {
          txt(c, DE ? "Klicke eine Person." : "Click a person.", W / 2, H - 44, { align: "center", size: 9, color: C.muted });
        }
        var ngx = pad, ngw = W - 2 * pad, ngy = H - 70;
        c.fillStyle = V.alpha(C.line, 0.7);
        c.fillRect(ngx, ngy, ngw, 6);
        c.fillStyle = C.petrol;
        c.fillRect(ngx, ngy, ngw * 0.835, 6);
        txt(c, DE ? "R²: 0 = Mittelwert, 1 = perfekt" : "R²: 0 = mean, 1 = perfect", ngx, ngy - 8, { size: 7.8, color: C.muted });
      }
      footer(c);
    }

    function drawNeurons(c) {
      var pad = padFor();
      var top = header(
        c,
        DE ? "Eine Richtung für alle?" : "One direction for all?",
        DE ? "Raum/Zeit-Neuronen · Klicke eine Zeile." : "space/time neurons · click a row."
      );
      var cols = DE ? ["Städte", "Landmarken", "Personen", "Kunst", "Schlagzeilen"] : ["Cities", "Landmarks", "People", "Art", "Headlines"];
      var availW = W - 2 * pad;
      var availH = H - top - 64;
      var wide = W >= 680;
      var heatW = wide ? Math.min(W * 0.55, 520) : availW;
      var heatH = wide ? Math.min(availH, 232) : Math.min(availH * 0.44, 196);
      var hx = pad;
      var hy = top + (wide ? Math.max(0, (availH - heatH) / 2 - 6) : 0);
      var gutter = W < 620 ? 48 : 58;
      var headH = 24;
      var gx = hx + gutter;
      var gy = hy + headH;
      var cellW = (heatW - gutter) / cols.length;
      var cellH = Math.max(18, (heatH - headH) / NEURONS.length);

      for (var cix = 0; cix < cols.length; cix++) {
        txt(c, cols[cix], gx + cellW * (cix + 0.5), gy - 10, {
          align: "center",
          size: W < 620 ? 7.6 : 8.4,
          color: C.muted
        });
      }

      for (var r = 0; r < NEURONS.length; r++) {
        var row = NEURONS[r];
        var rowColor = row.color === "green" ? C.green : C.gold;
        var isSelRow = r === sel.neuron;
        hits.push({ x: gx, y: gy + r * cellH, w: cellW * cols.length, h: cellH, kind: "neuron", i: r, rect: true });
        txt(c, DE ? row.label[0] : row.label[1], gx - 8, gy + cellH * (r + 0.5), {
          align: "right",
          size: W < 620 ? 8 : 8.8,
          color: isSelRow ? C.gold : C.muted
        });
        var maxCol = 0;
        for (var m = 1; m < row.values.length; m++) {
          if (row.values[m] > row.values[maxCol]) maxCol = m;
        }
        for (var col = 0; col < row.values.length; col++) {
          var v = row.values[col];
          c.fillStyle = V.mix(C.paper, rowColor, 0.08 + 0.82 * v);
          c.fillRect(gx + col * cellW, gy + r * cellH, cellW + 0.4, cellH + 0.4);
          c.strokeStyle = V.alpha(C.paper, 0.55);
          c.lineWidth = 0.5;
          c.strokeRect(gx + col * cellW + 0.25, gy + r * cellH + 0.25, cellW - 0.5, cellH - 0.5);
          if (col === maxCol) {
            c.strokeStyle = V.alpha(C.ink, 0.78);
            c.lineWidth = 1.4;
            c.strokeRect(gx + col * cellW + 1, gy + r * cellH + 1, cellW - 2, cellH - 2);
          }
        }
        if (isSelRow) {
          c.strokeStyle = C.gold;
          c.lineWidth = 2;
          c.strokeRect(gx - 1, gy + r * cellH - 1, cellW * cols.length + 2, cellH + 2);
        }
      }

      c.strokeStyle = V.alpha(LINE_STRONG, 0.8);
      c.lineWidth = 1;
      c.strokeRect(gx + 0.5, gy + 0.5, cellW * cols.length - 1, cellH * NEURONS.length - 1);

      var ax, ay, aw, ah, cx, cy, R;
      if (wide) {
        ax = pad + heatW + 26;
        aw = W - pad - ax;
        ah = Math.min(availH, 280);
        ay = top + Math.max(0, (availH - ah) / 2);
        cx = ax + aw / 2;
        cy = ay + ah * 0.40;
        R = Math.max(0, Math.min(aw * 0.34, ah * 0.34, 92));
      } else {
        ax = pad;
        aw = availW;
        ay = hy + heatH + 14;
        ah = Math.max(96, H - 64 - ay);
        cx = ax + aw / 2;
        cy = ay + ah * 0.34;
        R = Math.max(0, Math.min(aw * 0.24, ah * 0.34, 76));
      }

      if (!isFinite(R) || R < 2) {
        footer(c);
        return;
      }

      var ox = cx - R * 0.62;
      var oy = cy + R * 0.44;
      var angle = -0.58;
      var probeLen = R * 1.52;
      var offsets = [-0.20, -0.09, 0.08, 0.18];
      var lengths = [0.92, 0.86, 0.94, 0.88];
      var neuronColors = [C.green, C.green, C.gold, C.gold];

      c.save();
      c.setLineDash([3, 5]);
      c.strokeStyle = V.alpha(C.line, 0.72);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(ox, oy, probeLen * 0.92, angle - 0.45, angle + 0.42);
      c.stroke();
      c.restore();

      for (var n = 0; n < offsets.length; n++) {
        var a = angle + offsets[n];
        var len = probeLen * lengths[n];
        var ex = ox + Math.cos(a) * len;
        var ey = oy + Math.sin(a) * len;
        V.arrow(c, ox, oy, ex, ey, V.alpha(neuronColors[n], 0.55), 1.2, 4.5);
        c.fillStyle = V.alpha(neuronColors[n], 0.78);
        c.beginPath();
        c.arc(ex, ey, 2.2, 0, Math.PI * 2);
        c.fill();
      }

      var px = ox + Math.cos(angle) * probeLen;
      var py = oy + Math.sin(angle) * probeLen;
      V.arrow(c, ox, oy, px, py, C.petrol, 2.4, 9);
      txt(c, "w", px + 5, py - 7, {
        size: 12,
        font: '700 12px "Barlow", "Open Sans", sans-serif',
        color: C.petrol
      });

      var noteY = oy + R * 0.75;
      if (noteY > ay + ah - 34) noteY = ay + ah - 34;
      if (noteY < oy + 18) noteY = oy + 18;
      txt(c, DE ? "einzelne Neuronen zeigen in dieselbe Richtung" : "individual neurons point in the same direction", cx, noteY, {
        align: "center",
        size: W < 620 ? 9.6 : 10.6,
        font: '700 ' + (W < 620 ? 9.6 : 10.6) + 'px "Barlow", "Open Sans", sans-serif',
        color: C.ink
      });
      txt(c, DE ? "untere Schranke · dekodierbar ≠ kausal genutzt" : "lower bound · decodable ≠ causally used", cx, noteY + 15, {
        align: "center",
        size: 8.4,
        color: C.muted
      });
      footer(c);
    }

    // ---------------------------------------------------------------------
    // 3D embedding view: the figure's coloured place points become a point
    // cloud inside a coordinate system.  The map texture is projected onto a
    // sheet first, then dissolves into the points.  A second state shears and
    // bends the sheet to show that another dimensionality reduction moves the
    // points slightly while the coarse geometry survives.
    // ---------------------------------------------------------------------
    var fxctx = fx.getContext("2d");
    var FW = 1, FH = 1;
    var world = null;
    var worldLoading = false;
    var worldTried = false;
    var glowSprites = {};
    var ASPECT = 2850 / 1215;
    var reduced = !!api.reducedMotion;
    var POINT_URL = "demos/spacetime-points.json";

    var V3 = {
      active: false,
      view: 0,
      viewFrom: 0,
      viewTarget: 0,
      viewStart: 0,
      viewDur: 3000,
      warp: 0,
      warpFrom: 0,
      warpTarget: 0,
      warpStart: 0,
      warpDur: 2200,
      calib: null,
      raf: 0,
      returnToMap: false,
      drag: null,
      yawOff: 0,
      pitchOff: 0,
      autoStarted: 0,
      userTookOver: false,
      lastAutoYaw: 0,
      lastAutoPitch: 0
    };

    function hash01(n) {
      var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    }

    function smooth01(a, b, x) {
      var t = V.clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    }

    function rgba(hex, a) {
      var c = V.rgb(hex);
      return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
    }

    function makeGlow(hex) {
      var c = document.createElement("canvas");
      c.width = c.height = 64;
      var g = c.getContext("2d");
      var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, rgba(hex, 0.92));
      grad.addColorStop(0.18, rgba(hex, 0.55));
      grad.addColorStop(0.48, rgba(hex, 0.18));
      grad.addColorStop(1, rgba(hex, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    }

    function dataBoxNorm(data) {
      var c = data && data.content;
      if (c && c.x1 > c.x0 && c.y1 > c.y0) {
        return { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 };
      }
      return { x0: 0, y0: 0, x1: 1, y1: 1 };
    }

    function analyzePaperImage() {
      if (!paperImg || !paperImg.naturalWidth || !paperImg.naturalHeight) return null;
      try {
        var nw = paperImg.naturalWidth;
        var nh = paperImg.naturalHeight;
        var scale = Math.min(1, 1000 / nw);
        var aw = Math.max(1, Math.round(nw * scale));
        var ah = Math.max(1, Math.round(nh * scale));
        var probe = document.createElement("canvas");
        probe.width = aw;
        probe.height = ah;
        var g = probe.getContext("2d", { willReadFrequently: true });
        g.drawImage(paperImg, 0, 0, aw, ah);
        var px = g.getImageData(0, 0, aw, ah).data;
        var minX = aw, maxX = -1, minY = ah, maxY = -1;
        for (var y = 0; y < ah; y++) {
          for (var x = 0; x < aw; x++) {
            var i = (y * aw + x) * 4;
            var r = px[i], gg = px[i + 1], b = px[i + 2], a = px[i + 3];
            if (a < 24) continue;
            var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
            if (mx > 70 && mx - mn > 34) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0 || maxY < 0) return null;
        return {
          x0: minX / aw,
          y0: minY / ah,
          x1: Math.min(1, (maxX + 1) / aw),
          y1: Math.min(1, (maxY + 1) / ah)
        };
      } catch (e) {
        return null;
      }
    }

    function buildMapTexture(box) {
      if (!paperLoaded || !paperImg.naturalWidth || !paperImg.naturalHeight) return null;
      var nw = paperImg.naturalWidth, nh = paperImg.naturalHeight;
      var sx = V.clamp(box.x0, 0, 1) * nw;
      var sy = V.clamp(box.y0, 0, 1) * nh;
      var sw = Math.max(1, (V.clamp(box.x1, 0, 1) - V.clamp(box.x0, 0, 1)) * nw);
      var sh = Math.max(1, (V.clamp(box.y1, 0, 1) - V.clamp(box.y0, 0, 1)) * nh);
      var tw = Math.min(1800, Math.max(1, Math.round(sw)));
      var th = Math.max(1, Math.round(sh * tw / sw));
      var tex = document.createElement("canvas");
      tex.width = tw;
      tex.height = th;
      var tg = tex.getContext("2d");
      tg.imageSmoothingEnabled = true;
      if (tg.imageSmoothingQuality) tg.imageSmoothingQuality = "high";
      tg.drawImage(paperImg, sx, sy, sw, sh, 0, 0, tw, th);
      return { tex: tex, w: tw, h: th, aspect: tw / th, box: box };
    }

    function renderHeroMap() {
      if (!heroCanvas || !heroCtx) return;
      if (!mapInfo || !mapInfo.tex) return;
      heroCanvas.width = mapInfo.tex.width;
      heroCanvas.height = mapInfo.tex.height;
      heroCtx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
      heroCtx.drawImage(mapInfo.tex, 0, 0);
      clearPaperWait();
    }

    function applyImageBox(box) {
      var x0 = V.clamp(box.x0, 0, 0.99);
      var y0 = V.clamp(box.y0, 0, 0.99);
      var x1 = V.clamp(box.x1, x0 + 0.001, 1);
      var y1 = V.clamp(box.y1, y0 + 0.001, 1);
      var natW = paperLoaded && paperImg.naturalWidth ? paperImg.naturalWidth : (worldData && worldData.width ? worldData.width : 2850);
      var natH = paperLoaded && paperImg.naturalHeight ? paperImg.naturalHeight : (worldData && worldData.height ? worldData.height : 1215);
      imageBox = {
        x0: x0,
        y0: y0,
        x1: x1,
        y1: y1,
        aspect: ((x1 - x0) * natW) / Math.max(1, (y1 - y0) * natH)
      };
      ASPECT = imageBox.aspect;
      mapInfo = buildMapTexture(imageBox);
      renderHeroMap();
    }

    function maybeBuildWorld() {
      if (!worldData || !imageBox) return;
      world = prepareWorld(worldData);
      if (world && V3.active && !V3.raf) startLoop();
    }

    function prepareWorld(data) {
      if (!data || !data.x || !data.x.length) return null;
      var n = data.x.length;
      var box = imageBox || dataBoxNorm(data);
      var bw = Math.max(0.0001, box.x1 - box.x0);
      var bh = Math.max(0.0001, box.y1 - box.y0);
      var natW = data.width || 2850;
      var natH = data.height || 1215;
      ASPECT = box.aspect || (bw * natW) / Math.max(1, bh * natH);
      var contentPx = Math.max(1, bw * natW);
      var pts = {
        n: n,
        width: natW,
        height: natH,
        contentPx: contentPx,
        u: new Float32Array(n),
        v: new Float32Array(n),
        c: new Uint8Array(n),
        r: new Float32Array(n),
        k: new Uint8Array(n),
        jx: new Float32Array(n),
        jy: new Float32Array(n),
        jz: new Float32Array(n),
        delay: new Float32Array(n),
        sx: new Float32Array(n),
        sy: new Float32Array(n),
        sz: new Float32Array(n),
        palette: data.palette && data.palette.length ? data.palette.slice() : ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#e377c2"],
        order: new Array(n),
        samples: []
      };
      for (var i = 0; i < n; i++) {
        var xn = data.x[i] / 10000;
        var yn = data.y[i] / 10000;
        var un = V.clamp((xn - box.x0) / bw, 0, 1);
        var vn = V.clamp((yn - box.y0) / bh, 0, 1);
        pts.u[i] = un - 0.5;
        pts.v[i] = vn - 0.5;
        pts.c[i] = data.c[i] || 0;
        pts.r[i] = data.r[i] || 4;
        pts.k[i] = data.k[i] ? 1 : 0;
        var ang = hash01(i * 1.732 + 11.3) * Math.PI * 2;
        var mag = 0.008 + 0.016 * hash01(i * 4.117 + 9.7);
        pts.jx[i] = Math.cos(ang) * mag;
        pts.jy[i] = Math.sin(ang) * mag;
        pts.jz[i] = (hash01(i * 2.917 + 3.1) * 2 - 1) * mag * 2.2;
        pts.delay[i] = 0.012 + 0.15 * un + 0.035 * hash01(i * 5.31 + 2.7);
        pts.order[i] = i;
        if (hash01(i * 7.77 + 4.2) < 0.11) pts.samples.push(i);
      }
      return pts;
    }

    function loadWorld() {
      if (worldData || worldLoading || worldTried) return;
      worldTried = true;
      if (window.SPACETIME_WORLD) {
        worldData = window.SPACETIME_WORLD;
        if (!imageBox && worldData.content) applyImageBox(dataBoxNorm(worldData));
        maybeBuildWorld();
        return;
      }
      worldLoading = true;
      var url = api.asset ? api.asset(POINT_URL) : POINT_URL;
      if (!window.fetch) { worldLoading = false; return; }
      fetch(url, { credentials: "omit" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          worldLoading = false;
          if (!data) return;
          worldData = data;
          if (!imageBox && data.content) applyImageBox(dataBoxNorm(data));
          maybeBuildWorld();
        })
        .catch(function () { worldLoading = false; });
    }

    function defaultCalibNorm() {
      var padX = Math.max(16, Math.min(28, FW * 0.035));
      var maxW = Math.max(40, FW - padX * 2);
      var maxH = Math.max(40, FH - 58);
      var w = Math.min(maxW, maxH * ASPECT);
      return { cx: 0.5, cy: 0.5, w: w / Math.max(1, FW) };
    }

    function captureCalib() {
      var fr = fx.getBoundingClientRect();
      if (heroCanvas && !hero.hidden) {
        var r = heroCanvas.getBoundingClientRect();
        if (r.width > 8 && r.height > 8) {
          return {
            cx: (r.left - fr.left + r.width / 2) / Math.max(1, FW),
            cy: (r.top - fr.top + r.height / 2) / Math.max(1, FH),
            w: r.width / Math.max(1, FW)
          };
        }
      }
      return defaultCalibNorm();
    }

    function fitFx() {
      var r = api.fit(fx, host);
      FW = r.w;
      FH = r.h;
      fxctx = r.ctx;
    }

    function planePoint(u, v, view, warp) {
      var ax = u * ASPECT;
      // Image y grows downwards; the projected math axis grows upwards.
      var ay = -v;
      var tiltX = (0.23 + 0.15 * warp) * view;
      var tiltZ = (-0.20 - 0.15 * warp) * view;
      var cx = Math.cos(tiltX), sx = Math.sin(tiltX);
      var cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
      var y1 = ay * cx;
      var z1 = ay * sx;
      var x2 = ax * cz - y1 * sz;
      var y2 = ax * sz + y1 * cz;
      var z2 = z1;
      var wv = warp * view;
      if (wv > 0.0001) {
        var ru = u * 2, rv = v * 2;
        var radius = Math.sqrt(ru * ru + rv * rv);
        var rim = Math.max(0, Math.min(1.25, radius) - 0.38) / 0.82;
        var curl = rim * rim;
        x2 += wv * (0.026 * Math.sin(rv * 6.8 * Math.PI + u * 2.4) + 0.036 * ru * curl);
        y2 += wv * (0.020 * Math.cos(ru * 5.6 * Math.PI - v * 2.1) + 0.032 * rv * curl);
        z2 += wv * (0.16 * curl +
                    0.072 * Math.sin((u * 4.1 + 0.7) * Math.PI) * Math.cos((v * 4.7 - 0.3) * Math.PI) +
                    0.030 * Math.sin((u * 9.0 - v * 7.0) * Math.PI + 1.3));
      }
      return [x2, y2, z2];
    }

    function fitPose(yaw, pitch) {
      var bx = ASPECT * 0.55 + 0.10;
      var by = 0.62;
      var bz = 0.44;
      var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      var xs = [-bx, bx], ys = [-by, by], zs = [-bz, bz];
      for (var i = 0; i < 2; i++) {
        for (var j = 0; j < 2; j++) {
          for (var k = 0; k < 2; k++) {
            var p = V.project([xs[i], ys[j], zs[k]], yaw, pitch, 1, 0, 0);
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }
        }
      }
      var extX = Math.max(0.001, maxX - minX);
      var extY = Math.max(0.001, maxY - minY);
      var scale = Math.min(FW * 0.80 / extX, FH * 0.76 / extY);
      return {
        scale: scale,
        cx: FW * 0.50 - (minX + maxX) * 0.5 * scale,
        cy: FH * 0.505 - (minY + maxY) * 0.5 * scale
      };
    }

    function wrapAngle(a) {
      var t = Math.PI * 2;
      return ((a + Math.PI) % t + t) % t - Math.PI;
    }

    function clampPitchOff(v) {
      var base = 1.38 + 0.02 * V3.warp;
      return V.clamp(v, -base, Math.PI - base);
    }

    function autoOffsets(now) {
      var settled = V3.view >= 0.995;
      if (reduced || V3.userTookOver || V3.returnToMap || !settled) {
        V3.autoStarted = 0;
        V3.lastAutoYaw = 0;
        V3.lastAutoPitch = 0;
        return { yaw: 0, pitch: 0 };
      }
      if (!V3.autoStarted) V3.autoStarted = now;
      var age = Math.max(0, now - V3.autoStarted);
      var ramp = smooth01(0, 1500, age);
      var off = {
        yaw: Math.sin(age * 0.00026) * 0.18 * ramp,
        pitch: Math.sin(age * 0.00019 + 1.35) * 0.040 * ramp
      };
      V3.lastAutoYaw = off.yaw;
      V3.lastAutoPitch = off.pitch;
      return off;
    }

    function poseFor(now, spaceMix) {
      var e = spaceMix;
      var warp = V3.warp;
      var auto = autoOffsets(now);
      var yawTarget = -1.50 - 0.03 * warp + V3.yawOff + auto.yaw;
      var pitchTarget = 1.38 + 0.02 * warp + V3.pitchOff + auto.pitch;
      var yaw = yawTarget * e;
      var pitch = pitchTarget * e;
      var fit = fitPose(yaw, pitch);
      var cal = V3.calib || defaultCalibNorm();
      return {
        yaw: yaw,
        pitch: pitch,
        scale: ((cal.w * FW) / Math.max(0.001, ASPECT)) * (1 - e) + fit.scale * e,
        cx: (cal.cx * FW) * (1 - e) + fit.cx * e,
        cy: (cal.cy * FH) * (1 - e) + fit.cy * e
      };
    }

    function startView(target, delay) {
      var now = performance.now();
      if (V3.viewTarget === target && now < V3.viewStart + V3.viewDur + 60) return;
      V3.viewFrom = V3.view;
      V3.viewTarget = target;
      V3.viewStart = now + (delay || 0);
      V3.viewDur = reduced ? 1 : (target > 0.5 ? 3000 : 1100);
    }

    function startWarp(target, delay) {
      var now = performance.now();
      if (V3.warpTarget === target && now < V3.warpStart + V3.warpDur + 60) return;
      V3.warpFrom = V3.warp;
      V3.warpTarget = target;
      V3.warpStart = now + (delay || 0);
      V3.warpDur = reduced ? 1 : 2200;
    }

    function stepAnims(now) {
      var pv = V3.viewDur > 0 ? V.clamp((now - V3.viewStart) / V3.viewDur, 0, 1) : 1;
      V3.view = V3.viewFrom + (V3.viewTarget - V3.viewFrom) * V.ease(pv);
      var pw = V3.warpDur > 0 ? V.clamp((now - V3.warpStart) / V3.warpDur, 0, 1) : 1;
      V3.warp = V3.warpFrom + (V3.warpTarget - V3.warpFrom) * V.ease(pw);
    }

    function stopLoop() {
      if (V3.raf) cancelAnimationFrame(V3.raf);
      V3.raf = 0;
    }

    function stop3d() {
      stopLoop();
      V3.active = false;
      V3.returnToMap = false;
      V3.autoStarted = 0;
      V3.userTookOver = false;
      V3.lastAutoYaw = 0;
      V3.lastAutoPitch = 0;
      V3.drag = null;
      fx.hidden = true;
      fx.style.opacity = "";
      fx.style.transition = "";
      fx.classList.remove("is-dragging");
    }

    function startLoop() {
      if (!V3.active || V3.raf) return;
      V3.raf = requestAnimationFrame(loop3d);
    }

    function loop3d(now) {
      V3.raf = 0;
      if (!alive || !V3.active) return;
      stepAnims(now);
      if (V3.returnToMap && V3.view <= 0.003) {
        V3.view = 0;
        V3.warp = 0;
        render3d(now);
        finishToMap();
        return;
      }
      render3d(now);
      V3.raf = requestAnimationFrame(loop3d);
    }

    function finishToMap() {
      stop3d();
      hero.hidden = false;
      hero.style.opacity = "";
      hero.style.transition = "";
      canvas.style.display = "none";
    }

    function leave3dToMap() {
      V3.returnToMap = true;
      V3.warpTarget = 0;
      V3.warpFrom = V3.warp;
      V3.warpStart = performance.now();
      V3.warpDur = reduced ? 1 : 700;
      startView(0, 0);
      if (reduced) {
        V3.view = 0;
        V3.warp = 0;
        render3d(performance.now());
        finishToMap();
        return;
      }
      startLoop();
    }

    function fadeOut3d() {
      fx.style.transition = "opacity 190ms ease";
      fx.style.opacity = "0";
      setTimeout(function () {
        if (mode !== "space3d" && mode !== "space3dWarp") {
          stop3d();
        }
      }, 220);
    }

    function enter3d(m, prev) {
      loadWorld();
      var was3d = prev === "space3d" || prev === "space3dWarp";
      if (V3.active) {
        if (m === "space3dWarp") startWarp(1, 40);
        else startWarp(0, 0);
        if (V3.view < 0.995) startView(1, 0);
        return;
      }
      V3.active = true;
      V3.returnToMap = false;
      V3.userTookOver = false;
      V3.autoStarted = 0;
      canvas.style.display = "none";
      fx.hidden = false;
      fx.style.transition = "";
      fx.style.opacity = "1";
      fx.classList.remove("is-dragging");
      fitFx();

      var canUseHero = prev === "space" && !hero.hidden && !!mapInfo;
      V3.calib = canUseHero ? captureCalib() : defaultCalibNorm();
      V3.view = was3d ? 1 : 0;
      V3.viewFrom = V3.view;
      V3.viewTarget = 1;
      V3.viewStart = performance.now() + (was3d ? 0 : 170);
      V3.viewDur = reduced ? 1 : 3000;
      V3.warp = was3d ? V3.warp : 0;
      V3.warpFrom = V3.warp;
      V3.warpTarget = m === "space3dWarp" ? 1 : 0;
      V3.warpStart = performance.now() + (m === "space3dWarp" ? (was3d ? 30 : 900) : 0);
      V3.warpDur = reduced ? 1 : 2200;

      if (!was3d) {
        hero.style.transition = "opacity 160ms ease";
        hero.style.opacity = "0";
        setTimeout(function () {
          if (V3.active) {
            hero.hidden = true;
            hero.style.opacity = "";
            hero.style.transition = "";
          }
        }, 180);
      } else {
        hero.hidden = true;
      }
      if (reduced) {
        V3.view = 1;
        V3.warp = V3.warpTarget;
      }
      startLoop();
    }

    function drawBackdrop() {
      fxctx.fillStyle = "#fff";
      fxctx.fillRect(0, 0, FW, FH);
    }

    function drawSpaceFrame(pose, e) {
      if (e <= 0.01) return;
      var bx = ASPECT * 0.55 + 0.08;
      var by = 0.60;
      var bz = 0.42;
      function pr(p) { return V.project(p, pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy); }
      fxctx.save();
      fxctx.lineWidth = 0.65;
      fxctx.strokeStyle = V.alpha(C.lineStrong || C.line, 0.20 * e);
      fxctx.beginPath();
      var i, p1, p2;
      for (i = 0; i <= 8; i++) {
        var x = -bx + 2 * bx * i / 8;
        p1 = pr([x, -by, -bz]);
        p2 = pr([x, by, -bz]);
        fxctx.moveTo(p1.x, p1.y);
        fxctx.lineTo(p2.x, p2.y);
      }
      for (i = 0; i <= 6; i++) {
        var y = -by + 2 * by * i / 6;
        p1 = pr([-bx, y, -bz]);
        p2 = pr([bx, y, -bz]);
        fxctx.moveTo(p1.x, p1.y);
        fxctx.lineTo(p2.x, p2.y);
      }
      fxctx.stroke();

      fxctx.strokeStyle = V.alpha(C.lineStrong || C.line, 0.12 * e);
      fxctx.beginPath();
      var corners = [[-bx, -by], [bx, -by], [bx, by], [-bx, by]];
      for (i = 0; i < corners.length; i++) {
        p1 = pr([corners[i][0], corners[i][1], -bz]);
        p2 = pr([corners[i][0], corners[i][1], bz]);
        fxctx.moveTo(p1.x, p1.y);
        fxctx.lineTo(p2.x, p2.y);
      }
      fxctx.stroke();

      var o = [-bx, -by, -bz];
      var op = pr(o);
      function axis(end, color, label) {
        var ep = pr(end);
        V.arrow(fxctx, op.x, op.y, ep.x, ep.y, V.alpha(color, 0.62 * e), 1.25, 6);
        txt(fxctx, label, ep.x + 5, ep.y - 6, {
          size: 10,
          font: '700 10px "Barlow", "Open Sans", sans-serif',
          color: color,
          align: "left",
          bg: true,
          bgAlpha: 0.72 * e,
          alpha: e
        });
      }
      axis([bx, -by, -bz], C.petrol, "x");
      axis([-bx, by, -bz], C.green, "y");
      axis([-bx, -by, bz], C.gold, "z");
      fxctx.beginPath();
      fxctx.fillStyle = V.alpha(C.ink, 0.62 * e);
      fxctx.arc(op.x, op.y, 2.1, 0, Math.PI * 2);
      fxctx.fill();
      fxctx.restore();
    }

    function drawTexturedTriangle(sx0, sy0, sx1, sy1, sx2, sy2, tx0, ty0, tx1, ty1, tx2, ty2) {
      var dx1 = sx1 - sx0, dy1 = sy1 - sy0;
      var dx2 = sx2 - sx0, dy2 = sy2 - sy0;
      var det = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(det) < 1e-7) return;
      var a = (dy2 * (tx1 - tx0) - dy1 * (tx2 - tx0)) / det;
      var b = (dy2 * (ty1 - ty0) - dy1 * (ty2 - ty0)) / det;
      var c = (dx1 * (tx2 - tx0) - dx2 * (tx1 - tx0)) / det;
      var d = (dx1 * (ty2 - ty0) - dx2 * (ty1 - ty0)) / det;
      var e = tx0 - a * sx0 - c * sy0;
      var f = ty0 - b * sx0 - d * sy0;
      fxctx.save();
      fxctx.beginPath();
      fxctx.moveTo(sx0, sy0);
      fxctx.lineTo(sx1, sy1);
      fxctx.lineTo(sx2, sy2);
      fxctx.closePath();
      fxctx.clip();
      fxctx.transform(a, b, c, d, e, f);
      fxctx.drawImage(mapInfo.tex, 0, 0);
      fxctx.restore();
    }

    function drawSparkle(x, y, size, color, alpha) {
      if (alpha <= 0.01) return;
      fxctx.save();
      fxctx.globalAlpha = Math.min(1, alpha);
      fxctx.strokeStyle = color;
      fxctx.lineWidth = 1.15;
      fxctx.lineCap = "round";
      fxctx.beginPath();
      fxctx.moveTo(x - size, y);
      fxctx.lineTo(x + size, y);
      fxctx.moveTo(x, y - size);
      fxctx.lineTo(x, y + size);
      fxctx.stroke();
      fxctx.fillStyle = "#fff";
      fxctx.beginPath();
      fxctx.arc(x, y, Math.max(0.8, size * 0.20), 0, Math.PI * 2);
      fxctx.fill();
      fxctx.restore();
    }

    function drawWarpPulse(pose, spaceMix) {
      var target = V3.warpTarget;
      var p = V3.warp;
      var animating = target > 0.5 ? p < 0.995 : p > 0.005;
      if (!animating) return;
      var q = target > 0.5 ? p : 1 - p;
      if (q <= 0.002 || q >= 0.998) return;
      var a = Math.sin(Math.PI * q);
      if (a <= 0.01) return;
      var rad = 0.10 + 1.16 * V.ease(q);
      var segments = 96;
      fxctx.save();
      fxctx.lineCap = "round";
      for (var pass = 0; pass < 2; pass++) {
        fxctx.beginPath();
        for (var i = 0; i <= segments; i++) {
          var ang = i / segments * Math.PI * 2;
          var pt = V.project(planePoint(Math.cos(ang) * rad, Math.sin(ang) * rad, spaceMix, 0),
            pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
          if (i === 0) fxctx.moveTo(pt.x, pt.y);
          else fxctx.lineTo(pt.x, pt.y);
        }
        fxctx.closePath();
        if (pass === 0) {
          fxctx.strokeStyle = rgba(C.petrol, 0.09 * a);
          fxctx.lineWidth = 10;
        } else {
          fxctx.strokeStyle = rgba(C.gold, 0.60 * a);
          fxctx.lineWidth = 1.8;
        }
        fxctx.stroke();
      }
      for (var k = 0; k < 12; k++) {
        var ang2 = k / 12 * Math.PI * 2 + q * 1.8;
        var pt2 = V.project(planePoint(Math.cos(ang2) * rad, Math.sin(ang2) * rad, spaceMix, 0),
          pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
        drawSparkle(pt2.x, pt2.y, 2.0 + 3.2 * a, k % 3 === 0 ? C.gold : C.sky, a * 0.72);
      }
      fxctx.restore();
    }

    function drawMagicRing(pose, spaceMix, e) {
      var p = V.clamp((e - 0.335) / (0.70 - 0.335), 0, 1);
      if (p <= 0 || p >= 1) return;
      var a = Math.sin(Math.PI * p);
      if (a <= 0.01) return;
      var rad = 0.035 + 0.74 * V.ease(p);
      var segments = 84;
      fxctx.save();
      for (var pass = 0; pass < 2; pass++) {
        fxctx.beginPath();
        for (var i = 0; i <= segments; i++) {
          var ang = i / segments * Math.PI * 2;
          var pt = V.project(planePoint(Math.cos(ang) * rad, Math.sin(ang) * rad, spaceMix, 0),
            pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
          if (i === 0) fxctx.moveTo(pt.x, pt.y);
          else fxctx.lineTo(pt.x, pt.y);
        }
        fxctx.closePath();
        if (pass === 0) {
          fxctx.strokeStyle = rgba(C.gold, 0.10 * a);
          fxctx.lineWidth = 9;
        } else {
          fxctx.strokeStyle = rgba(C.sky, 0.38 * a);
          fxctx.lineWidth = 1.7;
        }
        fxctx.stroke();
      }
      fxctx.restore();
    }

    function drawMapTexture(pose, e, spaceMix, warp, alpha) {
      if (!mapInfo || !mapInfo.tex || alpha <= 0.012) return;
      var cal = V3.calib || defaultCalibNorm();
      if (spaceMix <= 0.003) {
        var sw = cal.w * FW;
        var sh = sw / Math.max(0.001, ASPECT);
        fxctx.save();
        fxctx.globalAlpha = alpha;
        fxctx.drawImage(mapInfo.tex,
          cal.cx * FW - sw / 2,
          cal.cy * FH - sh / 2,
          sw, sh);
        fxctx.restore();
        return;
      }
      var imgW = mapInfo.tex.width;
      var imgH = mapInfo.tex.height;
      var cols = FW < 560 ? 16 : 22;
      var rows = Math.max(5, Math.round(cols / ASPECT));
      var dissolve = smooth01(0.36, 0.80, e);
      var recede = smooth01(0.42, 0.84, e);
      function pr(u, v) {
        var pp = planePoint(u, v, spaceMix, warp);
        pp[0] -= 0.10 * recede;
        return V.project(pp, pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
      }
      fxctx.save();
      fxctx.imageSmoothingEnabled = true;
      if (fxctx.imageSmoothingQuality) fxctx.imageSmoothingQuality = "high";
      var sparkles = [];
      for (var iy = 0; iy < rows; iy++) {
        for (var ix = 0; ix < cols; ix++) {
          var u0 = ix / cols - 0.5, u1 = (ix + 1) / cols - 0.5;
          var v0 = iy / rows - 0.5, v1 = (iy + 1) / rows - 0.5;
          var tx = (ix + 0.5) / cols;
          var ty = (iy + 0.5) / rows;
          var d = 0.04 + 0.44 * (0.35 * tx + 0.65 * (1 - ty)) + 0.14 * hash01(ix * 13.1 + iy * 7.7 + 1.3);
          var local = smooth01(d, d + 0.18, dissolve);
          var cellAlpha = alpha * (1 - local);
          var p00 = pr(u0, v0);
          var p10 = pr(u1, v0);
          var p11 = pr(u1, v1);
          var p01 = pr(u0, v1);
          var tx0 = ix / cols * imgW, tx1 = (ix + 1) / cols * imgW;
          var ty0 = iy / rows * imgH, ty1 = (iy + 1) / rows * imgH;
          if (cellAlpha > 0.008) {
            fxctx.globalAlpha = Math.min(1, cellAlpha);
            drawTexturedTriangle(p00.x, p00.y, p10.x, p10.y, p11.x, p11.y, tx0, ty0, tx1, ty0, tx1, ty1);
            drawTexturedTriangle(p00.x, p00.y, p11.x, p11.y, p01.x, p01.y, tx0, ty0, tx1, ty1, tx0, ty1);
          }
          var twinkle = local > 0.01 && local < 0.99 ? Math.sin(local * Math.PI) : 0;
          if (twinkle > 0.02) {
            sparkles.push({
              x: (p00.x + p10.x + p11.x + p01.x) / 4,
              y: (p00.y + p10.y + p11.y + p01.y) / 4,
              s: 2.0 + 4.2 * twinkle,
              color: (ix * 3 + iy * 5) % 4 === 0 ? C.gold : C.sky,
              a: twinkle * alpha * 0.82
            });
          }
        }
      }
      for (var si = 0; si < sparkles.length; si++) {
        var sp = sparkles[si];
        drawSparkle(sp.x, sp.y, sp.s, sp.color, sp.a);
      }
      fxctx.restore();
    }

    function drawPointCloud(pose, e, spaceMix, warp) {
      if (!world) return;
      if (e <= 0.008) return;
      var wv = warp * spaceMix;
      var pxPerImg = (pose.scale * ASPECT) / Math.max(1, world.contentPx);
      var cols = world.palette;
      var i, p, pr;
      for (i = 0; i < world.n; i++) {
        var uu = world.u[i] + world.jx[i] * wv;
        var vv = world.v[i] + world.jy[i] * wv;
        p = planePoint(uu, vv, spaceMix, warp);
        p[2] += world.jz[i] * wv;
        pr = V.project(p, pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
        world.sx[i] = pr.x;
        world.sy[i] = pr.y;
        world.sz[i] = pr.z;
      }
      world.order.sort(function (a, b) { return world.sz[b] - world.sz[a]; });

      if (warp > 0.025) {
        fxctx.save();
        fxctx.lineWidth = 0.65;
        for (var li = 0; li < world.samples.length; li++) {
          i = world.samples[li];
          var b = V.project(planePoint(world.u[i], world.v[i], spaceMix, 0), pose.yaw, pose.pitch, pose.scale, pose.cx, pose.cy);
          var shadeLine = V.clamp(0.12 * wv, 0, 0.22);
          fxctx.strokeStyle = rgba(cols[world.c[i] % cols.length], shadeLine);
          fxctx.beginPath();
          fxctx.moveTo(b.x, b.y);
          fxctx.lineTo(world.sx[i], world.sy[i]);
          fxctx.stroke();
        }
        fxctx.restore();
      }

      for (var oi = 0; oi < world.n; oi++) {
        i = world.order[oi];
        var ci = world.c[i] % cols.length;
        var rr = world.r[i] * pxPerImg * 1.55;
        if (world.k[i]) rr = Math.max(rr, 1.35);
        rr = V.clamp(rr * (1 + 0.14 * wv), 1.0, 3.35);
        var pa = smooth01(world.delay[i], world.delay[i] + 0.14, e);
        if (pa <= 0.008) continue;
        var shade = V.clamp(0.94 - world.sz[i] * 0.20, 0.58, 1.08);
        var a = pa * shade;
        if (world.k[i]) {
          fxctx.globalAlpha = Math.min(1, a * 0.90);
          fxctx.fillStyle = cols[ci];
          fxctx.fillRect(world.sx[i] - rr, world.sy[i] - rr, rr * 2, rr * 2);
        } else {
          var sp = glowSprites[cols[ci]];
          if (!sp) sp = glowSprites[cols[ci]] = makeGlow(cols[ci]);
          var gr = Math.max(5, rr * 6.2);
          fxctx.globalAlpha = Math.min(1, a * 0.26);
          fxctx.drawImage(sp, world.sx[i] - gr / 2, world.sy[i] - gr / 2, gr, gr);
          fxctx.globalAlpha = Math.min(1, a);
          fxctx.fillStyle = cols[ci];
          fxctx.beginPath();
          fxctx.arc(world.sx[i], world.sy[i], rr, 0, Math.PI * 2);
          fxctx.fill();
          if (rr > 1.25) {
            fxctx.globalAlpha = Math.min(1, a * 0.62);
            fxctx.fillStyle = "#fff";
            fxctx.beginPath();
            fxctx.arc(world.sx[i] - rr * 0.24, world.sy[i] - rr * 0.24, rr * 0.32, 0, Math.PI * 2);
            fxctx.fill();
          }
        }
      }
      fxctx.globalAlpha = 1;
    }

    function drawHud(pose, e, warp, roomAlpha) {
      if (roomAlpha <= 0.05) return;
      var pad = Math.max(14, Math.min(26, FW * 0.03));
      fxctx.save();
      fxctx.globalAlpha = roomAlpha;
      txt(fxctx, DE ? "3D-Einbettung · Punkte aus Abb. 10" : "3D embedding · points from Fig. 10", pad, FH - 12, {
        size: 8,
        color: C.muted,
        align: "left"
      });
      txt(fxctx, DE ? "Punkte: wahre Kontinente · Legende entfernt" : "points: true continents · legend removed", FW - pad, FH - 12, {
        size: 8,
        color: C.muted,
        align: "right"
      });
      fxctx.restore();
      if (warp > 0.02) {
        fxctx.save();
        fxctx.globalAlpha = smooth01(0.02, 0.7, warp) * smooth01(0.4, 0.9, e);
        txt(fxctx, DE ? "andere Dimensionsreduktion" : "another dimensionality reduction", FW - pad, pad + 6, {
          size: 10,
          font: '700 10px "Barlow", "Open Sans", sans-serif',
          color: C.petrol,
          align: "right",
          bg: true,
          bgAlpha: 0.78
        });
        fxctx.restore();
      }
    }

    function render3d(now) {
      if (!FW || !FH) return;
      var e = V3.view;
      // The order is deliberate: the points light up first, then the map
      // disappears, and only afterwards does the coordinate space appear.
      var spaceMix = smooth01(0.56, 0.98, e);
      var texAlpha = 1 - smooth01(0.74, 0.86, e);
      var roomAlpha = smooth01(0.80, 0.998, e);
      var pose = poseFor(now, spaceMix);
      fxctx.clearRect(0, 0, FW, FH);
      drawBackdrop();
      drawSpaceFrame(pose, roomAlpha);
      drawMapTexture(pose, e, spaceMix, V3.warp, texAlpha);
      drawMagicRing(pose, spaceMix, e);
      drawWarpPulse(pose, spaceMix);
      drawPointCloud(pose, e, spaceMix, V3.warp);
      drawHud(pose, e, V3.warp, roomAlpha);
    }

    fx.addEventListener("pointerdown", function (ev) {
      if (!V3.active) return;
      if (V3.autoStarted) {
        V3.yawOff = wrapAngle(V3.yawOff + V3.lastAutoYaw);
        V3.pitchOff = clampPitchOff(V3.pitchOff + V3.lastAutoPitch);
      }
      V3.userTookOver = true;
      V3.autoStarted = 0;
      V3.lastAutoYaw = 0;
      V3.lastAutoPitch = 0;
      V3.drag = {
        x: ev.clientX,
        y: ev.clientY,
        yaw: V3.yawOff,
        pitch: V3.pitchOff
      };
      fx.classList.add("is-dragging");
      if (fx.setPointerCapture) { try { fx.setPointerCapture(ev.pointerId); } catch (e) {} }
    });
    fx.addEventListener("pointermove", function (ev) {
      if (!V3.drag || !V3.active) return;
      V3.yawOff = wrapAngle(V3.drag.yaw + (ev.clientX - V3.drag.x) * 0.0065);
      V3.pitchOff = clampPitchOff(V3.drag.pitch + (ev.clientY - V3.drag.y) * 0.0055);
    });
    function endDrag() {
      V3.drag = null;
      fx.classList.remove("is-dragging");
    }
    fx.addEventListener("pointerup", endDrag);
    fx.addEventListener("pointercancel", endDrag);
    fx.addEventListener("pointerleave", function () { if (V3.drag) endDrag(); });

    function draw() {
      if (!W || !H || !alive || (mode !== "time" && mode !== "neurons")) return;
      hits = [];
      C = api.colors();
      LINE_STRONG = C.lineStrong || C.line;
      PAPER2 = C.paper2 || C.paper;
      ctx.clearRect(0, 0, W, H);
      drawBackground(ctx);
      if (mode === "time") drawTime(ctx);
      else drawNeurons(ctx);
    }

    function fit() {
      var r = api.fit(canvas, host);
      W = r.w;
      H = r.h;
      ctx = r.ctx;
      if (V3.active) {
        fitFx();
        if (!V3.raf) startLoop();
      }
      draw();
    }

    function setMode(next, meta) {
      var m = next === "time" || next === "neurons" || next === "space" || next === "space3d" || next === "space3dWarp"
        ? next : "space";
      if (m === mode && canvas.getAttribute("aria-label")) return;
      var prev = mode;
      mode = m;
      canvas.setAttribute("aria-label", ARIA[mode] || ARIA.space);
      fx.setAttribute("aria-label", ARIA[mode] || ARIA.space);
      if (m === "space3d" || m === "space3dWarp") {
        enter3d(m, prev);
        return;
      }
      if (m === "space") {
        if (prev === "space3d" || prev === "space3dWarp") {
          leave3dToMap();
          return;
        }
        stop3d();
        hero.hidden = false;
        canvas.style.display = "none";
        return;
      }
      var was3d = prev === "space3d" || prev === "space3dWarp";
      hero.hidden = true;
      canvas.style.display = "block";
      if (was3d) {
        fit();
        fadeOut3d();
      } else {
        fx.hidden = true;
        fit();
      }
    }

    function onTheme() {
      C = api.colors();
      draw();
      if (V3.active && !V3.raf) startLoop();
    }

    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { fit(); });
      ro.observe(host);
    }
    window.addEventListener("resize", fit);
    window.addEventListener("tm:theme", onTheme);
    canvas.setAttribute("aria-label", ARIA[mode]);

    function hitAt(x, y) {
      var best = null, bestD = 1e9;
      for (var i = 0; i < hits.length; i++) {
        var h = hits[i];
        if (h.rect) {
          if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
        } else {
          var d = Math.hypot(h.x - x, h.y - y);
          if (d < bestD) { bestD = d; best = h; }
        }
      }
      if (best && bestD <= (best.r || 14)) return best;
      return null;
    }

    core.canvasTip(canvas, function (x, y) {
      var h = hitAt(x, y);
      if (!h) return "";
      if (h.kind === "figure") {
        var fig = FIGURES[h.i], err = fig.pred - fig.year;
        return fig.name + ": gestorben " + fig.year + ", aus x vorhergesagt " + fig.pred + ". " +
          (DE ? "Fehler " : "Error ") + (err > 0 ? "+" : "") + err + (DE ? " Jahre. Klicken hebt die Person hervor." : " years. Click to highlight the person.");
      }
      if (h.kind === "neuron") {
        var row = NEURONS[h.i], max = 0;
        for (var j = 1; j < row.values.length; j++) if (row.values[j] > row.values[max]) max = j;
        var cols = DE ? ["Städte", "Landmarken", "Personen", "Kunst", "Schlagzeilen"] : ["Cities", "Landmarks", "People", "Art", "Headlines"];
        return (DE ? row.label[0] : row.label[1]) + ": stärkste Ausrichtung " + cols[max] + " (" + row.values[max].toFixed(2) + "). " +
          (DE ? "Klicken hebt die Zeile hervor." : "Click to highlight the row.");
      }
      return DE ? "Punkte sind Personen oder Neuronen. Fahre über einen Punkt für Jahr, Vorhersage oder Ausrichtung; klicken hebt ihn hervor." : "Points are people or neurons. Hover a point for year, prediction, or alignment; click to highlight.";
    });
    canvas.addEventListener("click", function (e) {
      var r = canvas.getBoundingClientRect();
      var h = hitAt(e.clientX - r.left, e.clientY - r.top);
      if (!h) return;
      sel[h.kind] = sel[h.kind] === h.i ? -1 : h.i;
      draw();
    });

    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      canvas.style.cursor = hitAt(e.clientX - r.left, e.clientY - r.top) ? "pointer" : "";
    });

    canvas.style.display = "none";
    hero.hidden = false;
    canvas.setAttribute("aria-label", ARIA.space);
    fx.setAttribute("aria-label", ARIA.space3d);
    fit();
    loadWorld();

    return {
      update: function (state, meta) {
        setMode(state && state.mode ? state.mode : "space", meta);
      },
      resize: fit,
      busy: function () {
        return !!(V3.active && (V3.returnToMap || V3.view < 0.995 || Math.abs(V3.warp - V3.warpTarget) > 0.01));
      },
      speedUp: function () {
        if (!V3.active) return;
        V3.view = V3.viewTarget;
        V3.warp = V3.warpTarget;
        if (V3.returnToMap) {
          V3.view = 0;
          V3.warp = 0;
          render3d(performance.now());
          finishToMap();
        }
      },
      pause: function () { if (V3.active) stopLoop(); },
      resume: function () { if (V3.active) startLoop(); },
      destroy: function () {
        alive = false;
        stop3d();
        window.removeEventListener("resize", fit);
        window.removeEventListener("tm:theme", onTheme);
        if (window.ResizeObserver && ro) ro.disconnect();
        host.remove();
      }
    };
  }

  core.register("spacetime", spacetimeScene);
})();
