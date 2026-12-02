(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  var V = window.LearnSysVisuals;

  if (!document.getElementById("ls-induction-style")) {
    var st = document.createElement("style");
    st.id = "ls-induction-style";
    st.textContent = '.ls-ind-scene{position:relative;width:100%;height:100%;min-height:360px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:transparent}.ls-ind-scene .ls-ind-canvas{display:block;width:100%;height:100%;min-height:360px}.ls-ind-tip{position:absolute;z-index:20;max-width:260px;padding:6px 8px;border:1px solid var(--tm-line-strong,#b9c8c3);background:var(--ls-canvas-bg,var(--tm-paper,#fff));color:var(--ls-ink,var(--tm-ink,#000));font:13px/1.45 "Open Sans",sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.12);pointer-events:none;opacity:0;transition:opacity .12s;border-radius:4px}.ls-ind-tip.is-on{opacity:1}.ls-ind-heat{position:absolute;z-index:21;width:270px;padding:6px;border:1px solid var(--tm-line-strong,#b9c8c3);background:var(--tm-paper,#fff);box-shadow:0 4px 16px rgba(0,0,0,.14);pointer-events:none;opacity:0;transition:opacity .12s;border-radius:4px}.ls-ind-heat.is-on{opacity:1}.ls-ind-heat canvas{display:block;width:270px;height:200px}';
    document.head.appendChild(st);
  }

  function inductionScene(root, api) {
    var DE = api.lang === "de";
    var C = api.colors();
    var host = document.createElement("div");
    host.className = "ls-ind-scene";
    host.setAttribute("data-tip", DE ? "Induktionskopf: das Muster früher sehen und daraus das nächste Token vorhersagen." : "Induction head: see the pattern earlier and predict the next token from it.");
    var canvas = document.createElement("canvas");
    canvas.className = "ls-ind-canvas";
    canvas.setAttribute("data-tip", DE ? "Interaktive Grafik: fahre über Elemente für Details, klicke Zeilen oder Karten an." : "Interactive graphic: hover elements for details, click rows or cards.");
    canvas.setAttribute("role", "img");
    host.appendChild(canvas);
    var tipEl = document.createElement("div");
    tipEl.className = "ls-ind-tip";
    host.appendChild(tipEl);
    var heatEl = document.createElement("div");
    heatEl.className = "ls-ind-heat";
    var heatCanvas = document.createElement("canvas");
    heatCanvas.width = 270;
    heatCanvas.height = 200;
    heatEl.appendChild(heatCanvas);
    host.appendChild(heatEl);
    var heatCtx = heatCanvas.getContext("2d");
    root.appendChild(host);
    var ctx = canvas.getContext("2d");
    var W = 1, H = 1;
    var mode = "sequence";
    var counter = false;
    var current = 6;
    var seqGeo = { xs: [], chipW: 0, chipH: 0, cy: 0 };
    var headsSel = 0;
    var hoverHits = [];
    var matrixHits = [];
    var headsHits = [];
    var copyStep = 2;
    var copyHits = [];
    var ARIA = {
      sequence: DE
        ? "Echter Beispieltext mit Hund und bellt. Links der Text; rechts drei Panels: Schicht 1 merkt den Vorgänger, Schicht 2 ohne Schicht 1 findet nur das frühere Hund, zusammen trifft die Query den Key und kopiert bellt."
        : "Real example text with dog and barks. On the left the text; on the right three panels: layer 1 remembers the predecessor, layer 2 without layer 1 finds only the earlier dog, together the query hits the key and copies barks.",
      copy: DE
        ? "Drei Schritte des Kopierens: Vorgänger merken, Stelle finden, kopieren."
        : "Three copying steps: remember the predecessor, find the place, copy.",
      circuit: DE
        ? "Unten liegen die Token-Embeddings. Darüber Transformer-Layer 1 und 2. Jeder Layer hat zwei Sublayer: Attention und FFN. Die Attention in Layer 1 liest das Token davor und schreibt den Vorgänger in den Residualstrom. Die Attention in Layer 2 bildet den Key daraus und trifft mit der Query des aktuellen Auto die Stelle fährt; OV schreibt fährt lokal dorthin. Die FFN-Sublayer prüfen den bisherigen Chat und die gelernten Trainingsmuster: Passt das Muster? Dann verstärken sie das Signal, sonst schwächen sie es. Oben rechts zeigt das Unembedding die nächsten Token; fährt hat den höchsten Score. Spätere Layer können den Effekt erneut zeigen; die konkreten Layer sind modellabhängig."
        : "The token embeddings sit at the bottom. Above them are Transformer-Layer 1 and 2. Each layer has two sublayers: attention and FFN. Attention in layer 1 reads the previous token and writes the predecessor into the residual stream. Attention in layer 2 builds the key from it and uses the current car's query to hit the drives position; OV writes drives locally there. The FFN sublayers read the previous chat and the learned training patterns: does the pattern fit? Then they strengthen the signal; otherwise they weaken it. At the top right, unembedding shows the next tokens; drives has the highest score. Later layers can show this effect again; the concrete layers depend on the model.",
      circuitCounter: DE
        ? "Gleicher Aufbau, anderer Kontext: Früher war die Ampel grün und das Auto fuhr. Jetzt ist die Ampel rot. Der Induktionskopf findet weiter die frühere Stelle und schlägt fährt vor, aber die FFN-Sublayer lesen rot und schwächen das Kopiersignal. Das Unembedding wählt deshalb hält statt fährt. Beide Transformer-Layer haben Attention und FFN als Sublayer; die Architektur bleibt gleich."
        : "Same layout, different context: earlier the light was green and the car drove. Now the light is red. The induction head still finds the earlier position and proposes drives, but the FFN sublayers read red and weaken the copy signal. Unembedding therefore chooses stops instead of drives. Both transformer layers have attention and FFN as sublayers; the architecture stays the same.",
      heads: DE
        ? "Vier Attention-Head-Typen: Induktion, Duplicate, Successor und Name-Mover."
        : "Four attention-head types: induction, duplicate, successor, and name-mover.",
      emergence: DE
        ? "Schematischer Trainingsverlauf mit drei Kurven und einem Phasenfenster zwischen 2,5 und 5 Milliarden Tokens. x ist die Trainingsdatenmenge in Tokens auf log-Skala; y ist Score, ICL beziehungsweise Loss in nats. Fahre über die Kurven für Werte und Erklärungen."
        : "Schematic training curves with three curves and a phase window between 2.5 and 5 billion tokens. x is the amount of training data in tokens on a log scale; y is score, ICL, or loss in nats. Hover the curves for values and explanations."
    };

    function txt(c, s, x, y, o) {
      var opt = o || {};
      var size = typeof opt.size === "number" ? opt.size : 11;
      V.label(c, s, x, y, {
        size: size,
        font: opt.font || '400 ' + size + 'px "Open Sans", "Segoe UI", sans-serif',
        color: opt.color || C.soft,
        align: opt.align || "left",
        baseline: opt.baseline || "middle",
        alpha: typeof opt.alpha === "number" ? opt.alpha : 1,
        bg: opt.bg === undefined ? false : opt.bg,
        bgAlpha: opt.bgAlpha
      });
    }

    function rotLabel(c, s, x, y, o) {
      c.save();
      c.translate(x, y);
      c.rotate(-Math.PI / 2);
      txt(c, s, 0, 0, o);
      c.restore();
    }

    function head(c, s, x, y, o) {
      var opt = o || {};
      var size = typeof opt.size === "number" ? opt.size : 22;
      txt(c, s, x, y, {
        size: size,
        font: '700 ' + size + 'px "Barlow", "Open Sans", sans-serif',
        color: opt.color || C.ink,
        align: opt.align || "left"
      });
    }

    function accent(c, x, y, w) {
      c.save();
      c.strokeStyle = C.gold;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.stroke();
      c.restore();
    }

    function arrowHead(c, x, y, dx, dy, size, color) {
      var len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      var px = -uy, py = ux;
      c.save();
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - ux * size + px * size * 0.46, y - uy * size + py * size * 0.46);
      c.lineTo(x - ux * size - px * size * 0.46, y - uy * size - py * size * 0.46);
      c.closePath();
      c.fill();
      c.restore();
    }

    function curveArrow(c, pts, color, width, dashed) {
      c.save();
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = "round";
      if (dashed) c.setLineDash([5, 5]);
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      c.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
      c.stroke();
      c.restore();
      arrowHead(c, pts[3][0], pts[3][1], pts[3][0] - pts[2][0], pts[3][1] - pts[2][1], 7, color);
    }

    function chipBox(c, text, cx, cy, w, h, color, filled, fontSize) {
      c.save();
      c.fillStyle = filled ? V.alpha(color, 0.12) : C.paper;
      c.fillRect(cx - w / 2, cy - h / 2, w, h);
      c.strokeStyle = filled ? color : V.alpha(C.lineStrong, 0.9);
      c.lineWidth = filled ? 1.8 : 1;
      c.strokeRect(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1);
      c.fillStyle = C.ink;
      var fs = fontSize || h * 0.5;
      c.font = '700 ' + Math.round(fs) + 'px "Barlow", "Open Sans", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, cx, cy + 1);
      c.restore();
    }

    function pillWidth(c, text, size) {
      c.save();
      c.font = '700 ' + size + 'px "Barlow", "Open Sans", sans-serif';
      var w = c.measureText(text).width + size * 1.5;
      c.restore();
      return w;
    }

    function textPill(c, text, cx, cy, color, filled, size) {
      var sz = size || 10;
      var w = pillWidth(c, text, sz);
      var h = sz * 1.9;
      c.save();
      c.fillStyle = filled ? V.alpha(color, 0.15) : C.paper;
      c.fillRect(cx - w / 2, cy - h / 2, w, h);
      c.strokeStyle = color;
      c.lineWidth = filled ? 1.6 : 1;
      c.strokeRect(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1);
      c.fillStyle = filled ? C.ink : C.soft;
      c.font = '700 ' + sz + 'px "Barlow", "Open Sans", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, cx, cy + 1);
      c.restore();
      return w;
    }

    function glowNode(c, x, y, r, color) {
      var g = c.createRadialGradient(x, y, r * 0.25, x, y, r * 2.7);
      g.addColorStop(0, V.alpha(color, 0.32));
      g.addColorStop(0.55, V.alpha(color, 0.10));
      g.addColorStop(1, V.alpha(color, 0));
      c.save();
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r * 2.7, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = C.paper;
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.arc(x, y, r * 0.24, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.restore();
    }

    function drawPassage(c, segs, x, y, maxW, size, lineH) {
      var lx = x, ly = y + size;
      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        var bold = !!seg.c;
        var font = (bold ? '700 ' : '400 ') + size + 'px "Open Sans", "Segoe UI", sans-serif';
        c.save();
        c.font = font;
        var w = c.measureText(seg.t).width;
        var sp = c.measureText(" ").width;
        c.restore();
        var need = (lx > x ? sp : 0) + w;
        if (lx > x && lx + need > x + maxW) {
          ly += lineH;
          lx = x;
        } else if (lx > x) {
          lx += sp;
        }
        if (bold) {
          c.save();
          c.fillStyle = V.alpha(seg.c, 0.16);
          c.fillRect(lx - 1.5, ly - size * 0.92, w + 3, size * 1.2);
          c.restore();
        }
        c.save();
        c.font = font;
        c.fillStyle = bold ? seg.c : C.ink;
        c.textAlign = "left";
        c.textBaseline = "alphabetic";
        c.fillText(seg.t, lx, ly);
        c.restore();
        lx += w;
      }
      return ly + lineH * 0.3;
    }

    function drawLegend(c, x, y, small) {
      var items = [
        [C.green, DE ? "früheres Vorkommen" : "earlier occurrence"],
        [C.lilac, DE ? "was danach kam" : "what followed"],
        [C.gold, DE ? "aktuelles Vorkommen" : "current occurrence"]
      ];
      var cx = x;
      var size = small ? 9 : 10;
      for (var i = 0; i < items.length; i++) {
        c.save();
        c.fillStyle = items[i][0];
        c.beginPath();
        c.arc(cx + 4, y, 3.6, 0, Math.PI * 2);
        c.fill();
        c.restore();
        c.save();
        c.font = '600 ' + size + 'px "Open Sans", sans-serif';
        var tw = c.measureText(items[i][1]).width;
        c.restore();
        txt(c, items[i][1], cx + 11, y, { size: size, color: C.soft, font: '600 ' + size + 'px "Open Sans", sans-serif' });
        cx += 11 + tw + (small ? 10 : 16);
      }
    }

    function drawPatternRow(c, x, w, y, tok, pred, small) {
      var sz = small ? 9 : 10;
      var tokW = pillWidth(c, tok, sz);
      var predW = pillWidth(c, pred, sz);
      var arrowW = 18;
      var gap = 6;
      var ellW = 12;
      var total = 2 * tokW + 2 * predW + 2 * arrowW + ellW + 4 * gap;
      var cx = x + (w - total) / 2;
      function chip(text, width, color, filled, tip) {
        textPill(c, text, cx + width / 2, y, color, filled, sz);
        addHover(cx, y - sz - 3, width, sz * 2 + 6, tip);
        cx += width;
      }
      chip(tok, tokW, C.green, true, DE ? "Früheres „" + tok + "“: Danach kam „" + pred + "“." : "Earlier “" + tok + "”: it was followed by “" + pred + "”.");
      cx += gap;
      var ax0 = cx;
      cx += arrowW;
      V.arrow(c, ax0, y, cx - 2, y, V.alpha(C.green, 0.85), 1.3, 5);
      cx += gap;
      chip(pred, predW, C.lilac, true, DE ? "„" + pred + "“ folgte auf das frühere „" + tok + "“." : "“" + pred + "” followed the earlier “" + tok + "”.");
      cx += gap;
      addHover(cx, y - sz - 3, ellW, sz * 2 + 6, DE ? "Ausgelassene Wörter. Das Muster wiederholt sich." : "Omitted words. The pattern repeats.");
      txt(c, "…", cx + ellW / 2, y, { align: "center", size: sz + 1, color: C.muted });
      cx += ellW + gap;
      chip(tok, tokW, C.gold, true, DE ? "Aktuelles „" + tok + "“." : "Current “" + tok + "”.");
      cx += gap;
      ax0 = cx;
      cx += arrowW;
      V.arrow(c, ax0, y, cx - 2, y, V.alpha(C.gold, 0.85), 1.3, 5);
      cx += gap;
      chip(pred, predW, C.lilac, false, DE ? "Vorhersage: „" + pred + "“, weil das Muster sich wiederholt." : "Prediction: “" + pred + "”, because the pattern repeats.");
      txt(c, DE ? "Muster" : "pattern", x, y - 14, {
        size: small ? 8 : 9, color: C.petrol,
        font: '700 ' + (small ? 8 : 9) + 'px "Open Sans", sans-serif'
      });
    }

    function drawExampleCard(c, x, y, w, h, tok, pred, small) {
      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.9);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(C.line, 0.95);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.restore();
      var yOff = small ? 0 : Math.max(0, (h - 200) / 2);
      txt(c, DE ? "Beispieltext" : "Example text", x + 12, y + yOff + 18, {
        size: small ? 11 : 12.5, color: C.petrol,
        font: '700 ' + (small ? 11 : 12.5) + 'px "Barlow", "Open Sans", sans-serif'
      });
      txt(c, DE ? "Vervollständige diesen Kontext." : "Complete this context.", x + 12, y + yOff + 34, {
        size: small ? 9 : 10.5, color: C.petrol,
        font: '600 ' + (small ? 9 : 10.5) + 'px "Open Sans", sans-serif'
      });
      addHover(x + 12, y + yOff + 26, w - 24, 16, DE ? "Aufgabe: Vervollständige diesen Kontext." : "Task: complete this context.");

      var segs = DE ? [
        { t: "Auf" }, { t: "dem" }, { t: "Hof" }, { t: "ist" }, { t: "es" }, { t: "ruhig." },
        { t: "Der" }, { t: "Hund", c: C.green }, { t: "bellt,", c: C.lilac },
        { t: "sobald" }, { t: "die" }, { t: "Katze" }, { t: "den" }, { t: "Hof" }, { t: "betritt." },
        { t: "Die" }, { t: "Katze" }, { t: "erschrickt" }, { t: "und" }, { t: "läuft" }, { t: "davon." },
        { t: "Am" }, { t: "nächsten" }, { t: "Tag" }, { t: "kommt" }, { t: "die" }, { t: "Katze" }, { t: "wieder," },
        { t: "und" }, { t: "der" }, { t: "Hund", c: C.gold }, { t: "…" }
      ] : [
        { t: "The" }, { t: "yard" }, { t: "is" }, { t: "quiet." },
        { t: "The" }, { t: "dog", c: C.green }, { t: "barks", c: C.lilac },
        { t: "whenever" }, { t: "the" }, { t: "cat" }, { t: "enters" }, { t: "the" }, { t: "yard." },
        { t: "The" }, { t: "cat" }, { t: "gets" }, { t: "scared" }, { t: "and" }, { t: "runs" }, { t: "away." },
        { t: "The" }, { t: "next" }, { t: "day" }, { t: "the" }, { t: "cat" }, { t: "comes" }, { t: "back," },
        { t: "and" }, { t: "the" }, { t: "dog", c: C.gold }, { t: "…" }
      ];
      var size = small ? 10 : 13.5;
      var lineH = size * 1.5;
      var textEnd = drawPassage(c, segs, x + 12, y + yOff + 56, w - 24, size, lineH);
      drawLegend(c, x + 12, textEnd + 12, small);
      var py = textEnd + (small ? 30 : 38);
      var nextText = (DE ? "Nächstes Token: " : "next token: ") + pred;
      var nextW = pillWidth(c, nextText, small ? 10.5 : 13) + 8;
      textPill(c, nextText, x + w / 2, py, C.gold, true, small ? 10.5 : 13);
      addHover(x + w / 2 - nextW / 2, py - 12, nextW, 24, DE ? "Vorhersage: „" + pred + "“, weil das Muster sich wiederholt." : "Prediction: “" + pred + "”, because the pattern repeats.");
      addHover(x + 12, y + yOff + 48, w - 24, textEnd - (y + yOff + 48), DE ? "Der Text enthält das Muster: früheres „" + tok + "“ → „" + pred + "“, später wieder „" + tok + "“." : "The text contains the pattern: earlier “" + tok + "” → “" + pred + "”, later “" + tok + "” again.");
      drawPatternRow(c, x + 12, w - 24, py + (small ? 26 : 34), tok, pred, small);
    }

    function drawPurposeCard(c, x, y, w, h) {
      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.65);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(C.line, 0.95);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.restore();
      var yOff = Math.max(0, (h - 110) / 2);
      txt(c, DE ? "Wofür überhaupt?" : "Why at all?", x + 12, y + yOff + 18, {
        size: 13, color: C.petrol,
        font: '700 13px "Barlow", "Open Sans", sans-serif'
      });
      wrapText(c, DE
        ? "In-Context-Learning: auf früher im Chat Gesagtes verweisen und daraus lernen, ohne die Gewichte neu zu trainieren. Nicht nur Wörter wiederholen, sondern früher genannte Konzepte wieder aufgreifen; der Name ist nur der offensichtlichste Fall."
        : "In-context learning: refer back to what was said earlier in the chat and learn from it without retraining the weights. Not just repeating words, but picking up concepts mentioned earlier; the name is only the most obvious case.",
        x + 12, y + yOff + 38, w - 24, 16, { size: 11, color: C.soft });
    }

    function infoPanel(c, x, y, w, h, title, sub, color, small) {
      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.85);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(C.line, 0.9);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.fillStyle = color;
      c.fillRect(x, y, w, 3);
      c.restore();
      txt(c, title, x + 10, y + 16, {
        size: small ? 11 : 12.5, color: C.petrol,
        font: '700 ' + (small ? 11 : 12.5) + 'px "Barlow", "Open Sans", sans-serif'
      });
      if (sub) {
        txt(c, sub, x + w - 10, y + 16, {
          align: "right", size: small ? 8 : 9, color: color,
          font: '700 ' + (small ? 8 : 9) + 'px "Open Sans", sans-serif'
        });
      }
      return y + (small ? 28 : 32);
    }

    function attnArc(c, x1, y1, x2, y2, color, label, small, bow) {
      var midx = (x1 + x2) / 2;
      var midy = Math.max(y1, y2) + (bow || 20);
      c.save();
      c.strokeStyle = color;
      c.lineWidth = 1.6;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(midx, midy, x2, y2);
      c.stroke();
      c.restore();
      arrowHead(c, x2, y2, x2 - midx, y2 - midy, 6, color);
      if (label) {
        txt(c, label, midx, midy + 11, {
          align: "center", size: small ? 8.5 : 9.5, color: color,
          font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif',
          bg: C.paper2, bgAlpha: 0.9
        });
      }
    }

    function drawSequence(c) {
      var pad = Math.max(16, Math.min(28, W * 0.04));
      var small = W < 680;
      var tok = DE ? "Hund" : "dog";
      var pred = DE ? "bellt" : "barks";
      seqGeo = { xs: [], chipW: 0, chipH: 0, cy: 0 };

      head(c, DE ? "Induktion" : "Induction", pad, 26, { size: small ? 18 : 22 });
      var qkvSize = small ? 9.5 : 11;
      var qText = (DE ? "Query: " : "query: ") + tok;
      var kText = (DE ? "Key: davor " : "key: before ") + tok;
      var vText = (DE ? "Value: " : "value: ") + pred;
      var qW = pillWidth(c, qText, qkvSize);
      var kW = pillWidth(c, kText, qkvSize);
      var vW = pillWidth(c, vText, qkvSize);
      var qGap = small ? 8 : 12;
      var qTotal = qW + kW + vW + 2 * qGap;
      var qx = (W - qTotal) / 2;
      var qy = 50;
      textPill(c, qText, qx + qW / 2, qy, C.gold, true, qkvSize);
      textPill(c, kText, qx + qW + qGap + kW / 2, qy, C.sky, true, qkvSize);
      textPill(c, vText, qx + qW + kW + 2 * qGap + vW / 2, qy, C.lilac, true, qkvSize);
      txt(c, DE ? "1 Vorgänger merken  →  2 Query trifft Key  →  3 B kopieren" : "1 remember predecessor  →  2 query meets key  →  3 copy B", pad, 66, { size: small ? 9 : 10.5, color: C.petrol });
      addHover(qx, qy - 11, qW, 22, DE ? "Query (Frage): Was sucht das aktuelle Token? Hier fragt „" + tok + "“." : "Query (question): what does the current token look for? Here “" + tok + "” asks.");
      addHover(qx + qW + qGap, qy - 11, kW, 22, DE ? "Key (Angebot): Was steht an einer Stelle? An der „" + pred + "“-Stelle: davor " + tok + "." : "Key (offer): what does a position hold? At “" + pred + "”: before " + tok + ".");
      addHover(qx + qW + kW + 2 * qGap, qy - 11, vW, 22, DE ? "Value (Inhalt): Was wird bei einem Treffer kopiert? Hier „" + pred + "“." : "Value (content): what is copied on a match? Here “" + pred + "”.");
      addHover(pad, 58, W - 2 * pad, 16, DE ? "Query fragt, Key bietet, Value wird kopiert. QK wählt die Stelle, OV übernimmt den Inhalt." : "Query asks, key offers, value is copied. QK picks the place, OV takes the content.");
      txt(c, DE ? "Hover für Details" : "hover for details", W - pad, 30, { align: "right", size: small ? 8 : 9, color: C.muted });
      accent(c, pad, 80, 38);

      var contentTop = 94;
      var contentBottom = H - 16;
      var gap = small ? 10 : 16;
      if (small) {
        var ph = (contentBottom - contentTop - 2 * gap) / 3;
        drawLayer1Panel(c, pad, contentTop, W - 2 * pad, ph, tok, pred, true);
        drawLayer2PanelAlone(c, pad, contentTop + ph + gap, W - 2 * pad, ph, tok, pred, true);
        drawTogetherPanel(c, pad, contentTop + 2 * (ph + gap), W - 2 * pad, ph, tok, pred, true);
      } else {
        var leftW = (W - 2 * pad - gap) * 0.44;
        var rightX = pad + leftW + gap;
        var rightW = W - 2 * pad - gap - leftW;
        var leftH = contentBottom - contentTop;
        var exH = Math.min(300, leftH * 0.56);
        drawExampleCard(c, pad, contentTop, leftW, exH, tok, pred, false);
        drawPurposeCard(c, pad, contentTop + exH + gap, leftW, leftH - exH - gap);
        var panelH = (contentBottom - contentTop - 2 * gap) / 3;
        drawLayer1Panel(c, rightX, contentTop, rightW, panelH, tok, pred, false);
        drawLayer2PanelAlone(c, rightX, contentTop + panelH + gap, rightW, panelH, tok, pred, false);
        drawTogetherPanel(c, rightX, contentTop + 2 * (panelH + gap), rightW, panelH, tok, pred, false);
      }
    }

    function drawLayer1Panel(c, x, y, w, h, tok, pred, small) {
      var top = infoPanel(c, x, y, w, h, DE ? "1 · Schicht 1 allein" : "1 · Layer 1 alone", "Previous-Token-Head", C.blue, small);
      addHover(x, y, w, 30, DE ? "Schicht 1: Previous-Token-Head. Sie merkt sich für jede Stelle, welches Token davor kam." : "Layer 1: previous-token head. It records, for each position, which token came before it.");
      wrapText(c, DE ? "Der Head schaut auf das Token davor und schreibt die Vorgängerinfo an die nächste Stelle." : "The head looks at the token before it and writes the predecessor information to the next position.", x + 10, top + 8, w - 20, small ? 11 : 12, { size: small ? 9.5 : 10.5, color: C.soft });
      addHover(x + 10, top + 2, w - 20, 26, DE ? "Sie liest das Token davor und schreibt die Vorgängerinfo an die nächste Stelle. Der Key von Schicht 2 liest diese Info später." : "It reads the previous token and writes the predecessor information to the next position. Layer 2's key reads this information later.");
      var rowY = y + h * 0.54;
      var size = small ? 10.5 : 12;
      var tw = pillWidth(c, tok, size);
      var pw = pillWidth(c, pred, size);
      var gap = Math.max(34, w * 0.18);
      var pairW = tw + pw + gap;
      var tx = x + (w - pairW) / 2 + tw / 2;
      var px = tx + tw / 2 + gap + pw / 2;
      var chipH = size * 1.9;
      textPill(c, tok, tx, rowY, C.green, true, size);
      textPill(c, pred, px, rowY, C.lilac, true, size);
      addHover(tx - tw / 2, rowY - chipH / 2, tw, chipH, DE ? "Früheres " + tok + ": das Token davor." : "Earlier " + tok + ": the token before.");
      addHover(px - pw / 2, rowY - chipH / 2, pw, chipH, DE ? "Stelle von „" + pred + "“. Hier entsteht die Vorgängerinfo." : "Position of “" + pred + "”. The predecessor information is created here.");
      var keyText = (DE ? "Vorgänger: " : "predecessor: ") + tok;
      var keySize = small ? 9 : 10;
      var keyW = pillWidth(c, keyText, keySize) + 4;
      textPill(c, keyText, px, rowY - chipH / 2 - 12, C.sky, false, keySize);
      addHover(px - keyW / 2, rowY - chipH / 2 - 12 - keySize * 0.95 - 2, keyW, keySize * 2, DE ? "Vorgängerinfo = gelernte Info, kein Text: „Mein Vorgänger war " + tok + "“." : "Predecessor information = learned info, not text: “my predecessor was " + tok + "”.");
      attnArc(c, px, rowY + chipH / 2, tx, rowY + chipH / 2, C.blue, pred + " → " + tok, small, small ? 16 : 22);
      addHover(Math.min(tx, px), rowY + chipH / 2, Math.abs(px - tx), 38, DE ? "Attention der Schicht 1: „" + pred + "“ liest das Token davor, „" + tok + "“." : "Layer-1 attention: “" + pred + "” reads the previous token, “" + tok + "”.");
      txt(c, DE ? "Vorgängerinfo = gelernte Info, kein Text. Sie steht an „" + pred + "“." : "Predecessor information = learned info, not text. It sits at “" + pred + "”.", x + 10, y + h - 10, {
        size: small ? 8.5 : 9.5, color: C.muted
      });
    }

    function drawLayer2PanelAlone(c, x, y, w, h, tok, pred, small) {
      var top = infoPanel(c, x, y, w, h, DE ? "2 · Schicht 2 ohne Schicht 1" : "2 · Layer 2 without layer 1", "Induction-Head", C.gold, small);
      addHover(x, y, w, 30, DE ? "Schicht 2 ohne Schicht 1: Der Key enthält nur das Token an der Stelle selbst. Die Query findet deshalb nicht die Stelle von „" + pred + "“." : "Layer 2 without layer 1: the key contains only the token at that position. The query therefore does not find the position of “" + pred + "”.");
      txt(c, DE ? "Key = Token selbst. Query „" + tok + "“ trifft das frühere „" + tok + "“, nicht „" + pred + "“." : "Key = the token itself. Query “" + tok + "” hits the earlier “" + tok + "”, not “" + pred + "”.", x + 10, top + 8, {
        size: small ? 9.5 : 10.5, color: C.soft
      });
      addHover(x + 10, top + 2, w - 20, 24, DE ? "Ohne Schicht 1 fehlt der Vorgänger im Key. Damit kann die Query „" + tok + "“ die Stelle „" + pred + "“ nicht finden." : "Without layer 1 the predecessor is missing from the key. The query “" + tok + "” therefore cannot find the “" + pred + "” position.");
      var tokens = [tok, pred, "…", DE ? "der" : "the", tok];
      var keys = [tok, pred, "…", DE ? "der" : "the", tok];
      var weights = [0.72, 0.05, 0.07, 0.06, 0.10];
      var n = tokens.length;
      var colW = Math.min(78, (w - 20) / n);
      var startX = x + (w - n * colW) / 2;
      var tokenY = y + h * 0.46;
      var keyY = y + h * 0.62;
      var weightY = y + h * 0.80;
      var chipSize = small ? 9.5 : 10.5;
      var cx4 = startX + 4 * colW + colW / 2;
      for (var i = 0; i < n; i++) {
        var cx = startX + i * colW + colW / 2;
        var col = i === 4 ? C.gold : i === 1 ? C.lilac : i === 0 ? C.green : C.lineStrong;
        textPill(c, tokens[i], cx, tokenY, col, i === 0 || i === 1 || i === 4, chipSize);
        var ttip = i === 4 ? (DE ? "Aktuelles " + tok + ": seine Query fragt nach dem früheren Vorkommen." : "Current " + tok + ": its query asks for the earlier occurrence.")
          : i === 1 ? (DE ? pred + ": das Token, das auf das frühere " + tok + " folgte." : pred + ": the token that followed the earlier " + tok + ".")
          : i === 0 ? (DE ? "Früheres " + tok + "." : "Earlier " + tok + ".")
          : i === 2 ? (DE ? "Ausgelassene Tokens: Der Kontext läuft zwischen dem Muster und dem aktuellen Vorkommen weiter." : "Omitted tokens: the context continues between the pattern and the current occurrence.")
          : (DE ? "„" + tokens[i] + "“: ein Füllwort im Kontext, ohne Rolle im Muster." : "“" + tokens[i] + "”: a filler word in the context, with no role in the pattern.");
        addHover(cx - colW / 2, tokenY - chipSize * 0.95, colW, chipSize * 1.9, ttip);
      }
      txt(c, "Key", x + 10, keyY - 9, {
        size: small ? 8 : 9, color: C.sky,
        font: '700 ' + (small ? 8 : 9) + 'px "Open Sans", sans-serif'
      });
      for (var i = 0; i < n; i++) {
        var cx = startX + i * colW + colW / 2;
        txt(c, keys[i], cx, keyY, {
          align: "center", size: small ? 8.5 : 9.5, color: C.muted,
          font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif'
        });
        addHover(cx - colW / 2, keyY - 9, colW, 18, DE ? "Key ohne Schicht 1: nur das Token an dieser Stelle, kein Vorgängerwissen." : "Key without layer 1: only the token at this position, no predecessor information.");
      }
      txt(c, "Gewicht", x + 10, weightY - 9, {
        size: small ? 8 : 9, color: C.muted,
        font: '700 ' + (small ? 8 : 9) + 'px "Open Sans", sans-serif'
      });
      for (var i = 0; i < n; i++) {
        var cx = startX + i * colW + colW / 2;
        var pct = Math.round(weights[i] * 100) + "%";
        txt(c, pct, cx, weightY, {
          align: "center", size: small ? 8.5 : 9.5, color: i === 0 ? C.gold : C.muted,
          font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif'
        });
        addHover(cx - colW / 2, weightY - 9, colW, 18, i === 0
          ? (DE ? "Attention landet beim früheren „" + tok + "“: " + pct + ". Das würde „" + tok + "“ kopieren, nicht „" + pred + "“." : "Attention lands on the earlier “" + tok + "”: " + pct + ". That would copy “" + tok + "”, not “" + pred + "”.")
          : (DE ? "Attention-Gewicht an dieser Stelle: " + pct + " (illustrativ)." : "Attention weight at this position: " + pct + " (illustrative)."));
      }
      txt(c, (DE ? "Query: " : "query: ") + tok, cx4, tokenY - chipSize * 0.95 - 9, {
        align: "center", size: small ? 8.5 : 9.5, color: C.gold,
        font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif', bg: C.paper2, bgAlpha: 0.85
      });
      addHover(cx4 - 44, tokenY - chipSize * 0.95 - 20, 88, 18, DE ? "Query des aktuellen „" + tok + "“." : "Query of the current “" + tok + "”.");
      txt(c, DE ? "Ohne Schicht 1: falsches Ziel. Die Query findet „" + pred + "“ nicht (illustrativ)." : "Without layer 1: wrong target. The query does not find “" + pred + "” (illustrative).", x + 10, y + h - 10, {
        size: small ? 8.5 : 9.5, color: C.muted
      });
      addHover(x + 10, y + h - 20, w - 20, 18, DE ? "Die Zahlen sind illustrativ. Der Punkt: Ohne den Vorgänger im Key bleibt die Attention beim früheren Token hängen." : "The numbers are illustrative. The point: without the predecessor in the key, attention stays on the earlier token.");
    }

    function drawTogetherPanel(c, x, y, w, h, tok, pred, small) {
      var top = infoPanel(c, x, y, w, h, DE ? "3 · Schicht 1 + Schicht 2" : "3 · Layer 1 + layer 2", DE ? "Warum " + pred + "?" : "why " + pred + "?", C.petrol, small);
      addHover(x, y, w, 30, DE ? "Zusammen: Schicht 1 verschiebt den Key, Schicht 2 findet mit der Query die Stelle „" + pred + "“, OV kopiert den Inhalt." : "Together: layer 1 shifts the key, layer 2 uses the query to find the “" + pred + "” position, OV copies the content.");
      txt(c, DE
        ? "Key an „" + pred + "“: Vorgänger „" + tok + "“. Query „" + tok + "“ passt. OV kopiert „" + pred + "“."
        : "Key at “" + pred + "”: predecessor “" + tok + "”. Query “" + tok + "” matches. OV copies “" + pred + "”.",
        x + 10, top + 8, { size: small ? 9.2 : 10.2, color: C.soft });
      addHover(x + 10, top + 2, w - 20, 34, DE ? "Der Key an „" + pred + "“ enthält wegen Schicht 1 den Vorgänger „" + tok + "“. Deshalb passt die Query." : "Because of layer 1, the key at “" + pred + "” contains the predecessor “" + tok + "”. That is why the query matches.");
      var tokens = [tok, pred, "…", DE ? "der" : "the", tok];
      var n = tokens.length;
      var colW = Math.min(78, (w - 20) / n);
      var startX = x + (w - n * colW) / 2;
      var tokenY = y + h * 0.52;
      var chipSize = small ? 9.5 : 10.5;
      var cx1 = startX + 1 * colW + colW / 2;
      var cx4 = startX + 4 * colW + colW / 2;
      for (var i = 0; i < n; i++) {
        var cx = startX + i * colW + colW / 2;
        var col = i === 4 ? C.gold : i === 1 ? C.lilac : i === 0 ? C.green : C.lineStrong;
        textPill(c, tokens[i], cx, tokenY, col, i === 0 || i === 1 || i === 4, chipSize);
      }
      addHover(cx1 - colW / 2, tokenY - chipSize * 0.95, colW, chipSize * 1.9, DE ? "Key an „" + pred + "“: davor stand „" + tok + "“. Die Query des aktuellen „" + tok + "“ passt darauf." : "Key at “" + pred + "”: before it stood “" + tok + "”. The query of the current “" + tok + "” matches it.");
      addHover(cx4 - colW / 2, tokenY - chipSize * 0.95, colW, chipSize * 1.9, DE ? "Query des aktuellen „" + tok + "“. Hier kommt der kopierte Wert „" + pred + "“ an." : "Query of the current “" + tok + "”. The copied value “" + pred + "” arrives here.");
      txt(c, "Key: davor " + tok, cx1, tokenY - chipSize * 0.95 - 9, {
        align: "center", size: small ? 8.5 : 9.5, color: C.sky,
        font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif'
      });
      txt(c, (DE ? "Query: " : "query: ") + tok, cx4, tokenY - chipSize * 0.95 - 9, {
        align: "center", size: small ? 8.5 : 9.5, color: C.gold,
        font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif'
      });
      attnArc(c, cx1, tokenY + chipSize * 0.95, cx4, tokenY + chipSize * 0.95, C.lilac, DE ? "OV addiert den Wert" : "OV adds the value", small, small ? 16 : 22);
      addHover(Math.min(cx1, cx4), tokenY + chipSize * 0.95, Math.abs(cx4 - cx1), 40, DE ? "OV addiert den Value „" + pred + "“ zum aktuellen Vektor. Dadurch steigt die Wahrscheinlichkeit für „" + pred + "“." : "OV adds the value “" + pred + "” to the current vector. That raises the probability of “" + pred + "”.");
      txt(c, DE ? "Nächstes Token: " + pred : "next token: " + pred, x + w / 2, y + h - 12, {
        align: "center", size: small ? 12 : 14, color: C.petrol,
        font: '700 ' + (small ? 12 : 14) + 'px "Barlow", "Open Sans", sans-serif'
      });
      addHover(x + 20, y + h - 28, w - 40, 24, DE ? "Nächstes Token: „" + pred + "“. Der kopierte Value macht dieses Token wahrscheinlicher." : "Next token: “" + pred + "”. The copied value makes this token more likely.");
    }

    function drawStage(c) {
      c.clearRect(0, 0, W, H);
    }

    function wrapText(c, text, x, y, maxW, lineH, opt) {
      var o = opt || {};
      var words = String(text || "").split(/\s+/);
      var line = "";
      var yy = y;
      c.save();
      c.font = o.font || ('400 ' + (o.size || 10) + 'px "Open Sans", sans-serif');
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + " " + words[i] : words[i];
        if (line && c.measureText(test).width > maxW) {
          c.restore();
          txt(c, line, x, yy, o);
          c.save();
          c.font = o.font || ('400 ' + (o.size || 10) + 'px "Open Sans", sans-serif');
          line = words[i];
          yy += lineH;
        } else {
          line = test;
        }
      }
      c.restore();
      if (line) txt(c, line, x, yy, o);
      return yy + lineH;
    }

    function drawMiniTokens(c, tokens, cx, cy, color, from, to, outText, maxW) {
      var gap = 4;
      var avail = maxW || (W * 0.22);
      var cap = maxW ? 72 : 34;
      var cw = Math.max(22, Math.min(cap, (avail - (tokens.length - 1) * gap) / Math.max(1, tokens.length)));
      var ch = Math.round(cw * 0.94);
      var total = tokens.length * cw + (tokens.length - 1) * gap;
      var x0 = cx - total / 2;
      var xs = [];
      for (var i = 0; i < tokens.length; i++) {
        var x = x0 + i * (cw + gap) + cw / 2;
        xs.push(x);
        var on = i === from || i === to;
        var fs = Math.min(ch * 0.5, (cw - 6) / (Math.max(2, tokens[i].length) * 0.6));
        chipBox(c, tokens[i], x, cy, cw, ch, on ? color : C.lineStrong, on, fs);
      }
      if (from >= 0 && to >= 0 && xs[from] != null && xs[to] != null) {
        var ax = xs[from], bx = xs[to], ay = cy - ch / 2 - 3, by = ay;
        c.save();
        c.strokeStyle = V.alpha(color, 0.9);
        c.lineWidth = 1.4;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(ax, ay);
        c.bezierCurveTo(ax, ay - 20, bx, by - 20, bx, by);
        c.stroke();
        c.restore();
        arrowHead(c, bx, by, bx - ax, 0, 5.5, color);
        if (outText) {
          txt(c, outText, (ax + bx) / 2, ay - 24, {
            align: "center",
            size: 8.4,
            color: C.petrol,
            font: '700 8.4px "Barlow", "Open Sans", sans-serif'
          });
        }
      }
    }

    function drawCopy(c) {
      var pad = Math.max(16, Math.min(28, W * 0.04));
      var small = W < 620;
      head(c, DE ? "Der Kopiervorgang" : "The copy operation", pad, 30, { size: small ? 18 : 22 });
      txt(c, DE ? "Drei Schritte, drei gelernte Matrizen" : "Three steps, three learned matrices", pad, 50, { size: 10.5, color: C.muted });
      accent(c, pad, 64, 38);

      var tokens = ["A", "B", "C", "A", "B", "C", "A"];
      var gap = Math.max(4, Math.min(9, W * 0.012));
      var cw = Math.min(38, (W - 2 * pad - 6 * gap) / 7);
      cw = Math.max(22, cw);
      var ch = Math.round(cw * 1.02);
      var total = 7 * cw + 6 * gap;
      var start = (W - total) / 2;
      var cy = 104;
      var xs = [];
      for (var i = 0; i < tokens.length; i++) {
        var cx = start + i * (cw + gap) + cw / 2;
        xs.push(cx);
        var on = i === 3 || i === 4 || i === 6;
        var col = i === 6 ? C.gold : i === 4 ? C.sky : i === 3 ? C.green : C.lineStrong;
        chipBox(c, tokens[i], cx, cy, cw, ch, col, on);
      }
      txt(c, DE ? "früheres A" : "earlier A", xs[3], cy - ch / 2 - 10, { align: "center", size: 8.2, color: C.green });
      txt(c, "B", xs[4], cy - ch / 2 - 10, { align: "center", size: 8.2, color: C.sky });
      txt(c, DE ? "aktuell" : "current", xs[6], cy - ch / 2 - 10, { align: "center", size: 8.2, color: C.gold });

      var rowY = cy + ch / 2 + 18;
      var rowH = Math.max(52, (H - rowY - 30) / 3);
      copyHits = [];
      var rows = [
        {
          n: "1",
          title: DE ? "Vorgänger merken" : "Remember predecessor",
          body: DE ? "Ein Hilfskopf merkt sich: Vor diesem Token kam A." : "A helper head remembers: before this token came A.",
          color: C.green,
          matrix: "W_K",
          from: 3, to: 4
        },
        {
          n: "2",
          title: DE ? "Stelle finden" : "Find the place",
          body: DE ? "Der Induktionskopf findet das frühere A und schaut auf B." : "The induction head finds the earlier A and looks at B.",
          color: C.gold,
          matrix: "W_Q^T W_K",
          from: 6, to: 4
        },
        {
          n: "3",
          title: DE ? "Kopieren" : "Copy",
          body: DE ? "Die OV-Matrix kopiert B an die neue Stelle. Der Logit von B steigt." : "The OV matrix copies B to the new place. B's logit rises.",
          color: C.sky,
          matrix: "W_O W_V",
          mini: ["B", "B"],
          miniFrom: 0, miniTo: 0
        }
      ];
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        var y = rowY + r * rowH;
        var isSel = r === copyStep;
        copyHits.push({ x: pad, y: y, w: W - 2 * pad, h: rowH - 6, i: r });
        c.save();
        c.fillStyle = V.alpha(row.color, isSel ? 0.11 : 0.045);
        c.fillRect(pad, y, W - 2 * pad, rowH - 6);
        c.strokeStyle = V.alpha(row.color, isSel ? 0.62 : 0.22);
        c.lineWidth = isSel ? 1.6 : 1;
        c.strokeRect(pad + 0.5, y + 0.5, W - 2 * pad - 1, rowH - 7);
        c.restore();
        c.fillStyle = isSel ? row.color : V.alpha(row.color, 0.55);
        c.beginPath();
        c.arc(pad + 18, y + 18, 10, 0, Math.PI * 2);
        c.fill();
        txt(c, row.n, pad + 18, y + 18, {
          align: "center",
          size: 10,
          font: '700 10px "Barlow", "Open Sans", sans-serif',
          color: "#fff"
        });
        txt(c, row.title, pad + 36, y + 15, {
          size: small ? 10.5 : 12,
          font: '700 ' + (small ? 10.5 : 12) + 'px "Barlow", "Open Sans", sans-serif',
          color: C.petrol
        });
        wrapText(c, row.body, pad + 36, y + 32, W - pad - (small ? 106 : 168) - (pad + 36), small ? 10 : 11, {
          size: small ? 7.6 : 9.0,
          color: C.soft
        });
        var miniX = W - pad - (small ? 96 : 132);
        drawMiniTokens(c, row.mini || ["A", "B"], miniX, y + rowH - 30, row.color,
          typeof row.miniFrom === "number" ? row.miniFrom : (row.from === 4 ? 1 : 0),
          typeof row.miniTo === "number" ? row.miniTo : (row.to === 4 ? 1 : 0),
          "");
        txt(c, row.matrix, W - pad - 4, y + rowH - 42, {
          align: "right",
          size: small ? 8.5 : 9.5,
          color: C.petrol,
          font: '700 ' + (small ? 8.5 : 9.5) + 'px "Open Sans", sans-serif'
        });
      }
      txt(c, DE
        ? "Kein Schritt liest eine Tabelle: Jeder Schritt ist eine Matrix auf Vektoren."
        : "No step reads a table: every step is a matrix on vectors.",
        pad, H - 18, { size: 8.6, color: C.muted });
    }

    function drawHeadCard(c, x, y, w, h, item, selected) {
      c.save();
      c.fillStyle = selected ? V.alpha(item.color, 0.12) : V.alpha(C.paper, 0.72);
      c.fillRect(x, y, w, h);
      c.strokeStyle = selected ? item.color : V.alpha(C.lineStrong, 0.9);
      c.lineWidth = selected ? 1.8 : 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.restore();
      if (selected) {
        c.fillStyle = item.color;
        c.fillRect(x, y, w, 3);
      }
      var ts = w < 230 ? 14 : 15.5;
      txt(c, item.title, x + 10, y + h * 0.36, {
        size: ts,
        font: '700 ' + ts + 'px "Barlow", "Open Sans", sans-serif',
        color: C.ink
      });
      var ss = w < 230 ? 10 : 11;
      wrapText(c, item.sub, x + 10, y + h * 0.60, w - 20, ss * 1.3, {
        size: ss, color: C.muted
      });
    }

    function drawHeads(c) {
      var pad = Math.max(16, Math.min(28, W * 0.04));
      var small = W < 620;
      head(c, DE ? "Vier Köpfe, vier Regeln" : "Four heads, four rules", pad, 30, { size: small ? 18 : 22 });
      txt(c, DE ? "Attention wählt die Quelle, OV schreibt den Inhalt." : "Attention selects the source, OV writes the content.", pad, 50, { size: 10.5, color: C.muted });
      addHover(pad, 4, W - 2 * pad, 64, DE ? "Die Folie stellt vier Attention-Heads gegenüber: Induktion, Duplicate, Successor und Name-Mover. Jeder Kopf wählt eine andere Quelle und schreibt deren Inhalt weiter." : "The slide compares four attention heads: induction, duplicate, successor, and name-mover. Each selects a different source and writes its content onward.");
      accent(c, pad, 64, 38);
      var items = [
        {
          title: "Induction",
          sub: DE ? "Hund bellt … Hund → bellt" : "dog barks … dog → barks",
          color: C.gold,
          tokens: [DE ? "Hund" : "dog", DE ? "bellt" : "barks", "…", DE ? "Hund" : "dog"],
          from: 3, to: 1, out: "",
          pred: DE ? "bellt" : "barks",
          qkv: DE ? "Query: Hund · Key: davor Hund bei bellt · Value: bellt" : "Query: dog · Key: before dog at barks · Value: barks",
          body: DE ? "Sucht ein früheres Hund und schaut auf das bellt danach. Das ist ein Sequenzmuster, kein Faktenwissen." : "Finds an earlier dog and looks at the barks that followed. This is a sequence pattern, not factual knowledge."
        },
        {
          title: DE ? "Duplicate" : "Duplicate",
          sub: DE ? "Lena … Lena → Position" : "Lena … Lena → position",
          color: C.green,
          tokens: ["Lena", "…", "Lena"],
          from: 2, to: 0, out: DE ? "Position" : "position",
          qkv: DE ? "Query: Lena · Key: Lena · Value: Position des früheren Lena" : "Query: Lena · Key: Lena · Value: position of the earlier Lena",
          body: DE ? "Schaut auf ein früheres Vorkommen desselben Tokens und gibt dessen Position weiter. Im IOI-Schaltkreis signalisiert das einen wiederholten Namen." : "Looks at an earlier occurrence of the same token and passes on its position. In the IOI circuit this signals that a name was repeated."
        },
        {
          title: "Successor",
          sub: DE ? "Montag → Dienstag" : "Monday → Tuesday",
          color: C.sky,
          tokens: [DE ? "Mo" : "Mon", DE ? "Di" : "Tue"],
          from: 0, to: 1, out: "+1",
          qkv: DE ? "Query: Montag · Key/Value: gelernte Ordnung +1 → Dienstag" : "Query: Monday · Key/Value: learned order +1 → Tuesday",
          body: DE ? "Erhöht ein geordnetes Token über eine gelernte Richtung. Die Ordnung steht nicht im Text; sie ist im Gewicht gelernt. Bei Zahlen, Monaten und Wochentagen funktioniert dieselbe Struktur." : "Increments an ordered token through a learned direction. The order is not in the text; it is learned in the weights. The same structure works for numbers, months, and weekdays."
        },
        {
          title: "Name-Mover",
          sub: "Mary … John … Mary → Mary",
          color: C.petrol,
          tokens: ["Mary", "John", "Mary"],
          from: 2, to: 0, out: "Mary",
          qkv: DE ? "Query: Frage nach Mary · Key: Mary im Text · Value: Mary" : "Query: question about Mary · Key: Mary in the text · Value: Mary",
          body: DE ? "Im IOI-Satz schaut der Name-Mover-Head auf Mary und kopiert sie in die Antwort. S-Inhibition-Heads unterdrücken den wiederholten John. Das ist faktenbezogenes Kopieren, kein Sequenzmuster." : "In the IOI sentence the name-mover head looks at Mary and copies her into the answer. S-inhibition heads suppress the repeated John. This is fact-like copying, not a sequence pattern."
        }
      ];
      var gap = 10;
      var top = 88;
      var detailH = small ? 98 : 112;
      var cardH = Math.max(72, Math.min(102, (H - top - detailH - 26 - gap) / 2));
      var cardW = (W - 2 * pad - gap) / 2;
      headsHits = [];
      for (var i = 0; i < items.length; i++) {
        var col = i % 2;
        var row = Math.floor(i / 2);
        var x = pad + col * (cardW + gap);
        var y = top + row * (cardH + gap);
        headsHits.push({ x: x, y: y, w: cardW, h: cardH, i: i });
        addHover(x, y, cardW, cardH, items[i].title + ": " + items[i].sub + ". " + items[i].qkv);
        drawHeadCard(c, x, y, cardW, cardH, items[i], i === headsSel);
      }
      var detY = top + 2 * cardH + gap + 6;
      var detX = pad;
      var detW = W - 2 * pad;
      var item = items[headsSel];
      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.9);
      c.fillRect(detX, detY, detW, H - detY - 12);
      c.strokeStyle = V.alpha(item.color, 0.38);
      c.lineWidth = 1;
      c.strokeRect(detX + 0.5, detY + 0.5, detW - 1, H - detY - 13);
      c.restore();
      addHover(detX, detY, detW, H - detY - 12, item.title + ": " + item.body);
      var tsz = small ? 15 : 17;
      txt(c, item.title, detX + 12, detY + 24, {
        size: tsz,
        font: '700 ' + tsz + 'px "Barlow", "Open Sans", sans-serif',
        color: C.petrol
      });
      var qsz = small ? 10 : 11;
      var qkvEnd = wrapText(c, item.qkv, detX + 12, detY + 48, detW - 24, small ? 12 : 13, {
        size: qsz,
        color: item.color,
        font: '700 ' + qsz + 'px "Open Sans", sans-serif'
      });
      addHover(detX + 10, detY + 38, detW - 20, qkvEnd - detY - 38 + 8, item.qkv);
      var exY = qkvEnd + (small ? 66 : 70);
      var exMax = Math.min(detW - 40, 460);
      drawMiniTokens(c, item.tokens, detX + detW / 2, exY, item.color, item.from, item.to, item.out, exMax);
      var bodyY = exY + (small ? 48 : 54);
      if (item.pred) {
        var predY = exY + (small ? 52 : 56);
        textPill(c, (DE ? "Nächstes Token: " : "next token: ") + item.pred, detX + detW / 2, predY, C.gold, true, small ? 10.5 : 12);
        bodyY = predY + (small ? 26 : 30);
      }
      var bsz = small ? 11 : 12;
      wrapText(c, item.body, detX + 12, bodyY, detW - 24, small ? 13.5 : 14.5, {
        size: bsz, color: C.soft
      });
      txt(c, "Olsson et al. (2022) · Ferrando et al. (2024) · Gould et al. (2023) · Wang et al. (2022)",
        W - pad - 10, H - 18, {
          align: "right",
          size: 7.2,
          color: C.muted
        });
    }

    function drawLayerBand(c, x, y, w, h, color, title, sub, tooltip, right) {
      c.save();
      c.fillStyle = V.alpha(color, 0.045);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(color, 0.22);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.fillStyle = V.alpha(color, 0.16);
      c.fillRect(x, y, 4, h);
      c.fillStyle = color;
      c.font = '800 11px "Barlow", "Open Sans", sans-serif';
      c.textAlign = right ? "right" : "left";
      c.textBaseline = "top";
      c.fillText(title, right ? x + w - 12 : x + 12, y + 7);
      c.fillStyle = V.alpha(C.soft, 0.75);
      c.font = '600 7.5px "Open Sans", sans-serif';
      c.fillText(sub, right ? x + w - 12 : x + 12, y + 21);
      c.restore();
      addHover(right ? x + w - 158 : x + 8, y + 2, 150, 28, tooltip);
    }

    function drawCircuitRoles(c, x, y, w, h, small) {
      var modColor = C.teal || C.sky;
      var titleSize = small ? 8 : 8.8;
      var subSize = small ? 6.8 : 7.4;
      var gap = w * 0.4;
      var showGauge = w >= 560;
      var roleGain = counter ? 0.30 : 0.64;
      var dotY = y + (small ? 12 : 13);

      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.92);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(C.line, 0.95);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.restore();

      c.save();
      c.fillStyle = C.gold;
      c.beginPath();
      c.arc(x + 13, dotY, 3.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = modColor;
      c.beginPath();
      c.arc(x + gap + 13, dotY, 3.2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = V.alpha(C.line, 0.75);
      c.beginPath();
      c.moveTo(x + gap - 14, y + 8);
      c.lineTo(x + gap - 14, y + h - 8);
      c.stroke();
      c.restore();

      txt(c, DE ? "Rolle 1 · Kopieren" : "Role 1 · Copy", x + 21, dotY, {
        size: titleSize, color: C.gold, font: '800 ' + titleSize + 'px "Barlow", "Open Sans", sans-serif'
      });
      txt(c, DE ? "QK wählt · OV schreibt" : "QK selects · OV writes", x + 21, y + h - (small ? 9 : 11), {
        size: subSize, color: C.soft
      });
      txt(c, DE ? "Rolle 2 · FFN-Gate" : "Role 2 · FFN gate", x + gap + 21, dotY, {
        size: titleSize, color: modColor, font: '800 ' + titleSize + 'px "Barlow", "Open Sans", sans-serif'
      });
      txt(c, DE ? "Chat + Training: ± Kopiersignal" : "chat + training: ± copy signal", x + gap + 21, y + h - (small ? 9 : 11), {
        size: subSize, color: C.soft
      });

      if (showGauge) {
        var gx = x + w - 112;
        var gw = 70;
        var gy = y + h * 0.44;
        txt(c, DE ? "Kopiersignal" : "copy signal", gx + gw / 2, y + 9, {
          align: "center", size: 6.4, color: C.muted
        });
        txt(c, "−", gx - 7, gy, { align: "center", size: 10, color: C.muted });
        txt(c, "+", gx + gw + 7, gy, { align: "center", size: 10, color: C.muted });
        c.save();
        c.strokeStyle = V.alpha(C.lineStrong, 0.8);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(gx, gy);
        c.lineTo(gx + gw, gy);
        c.stroke();
        c.fillStyle = C.line;
        c.fillRect(gx, gy - 2.5, gw * roleGain, 5);
        c.fillStyle = modColor;
        c.beginPath();
        c.arc(gx + gw * roleGain, gy, 4, 0, Math.PI * 2);
        c.fill();
        c.restore();
        txt(c, DE ? "schwächer / stärker" : "weaker / stronger", gx + gw / 2, y + h - 8, {
          align: "center", size: 6.1, color: C.muted
        });
      }

      addHover(x, y, w, h, DE
        ? "Zwei Rollen: Die Attention kopiert (QK wählt die Quelle, OV schreibt den Inhalt). Das FFN-Gate liest den bisherigen Chat und die implizit in den Trainingsdaten gelernten Muster. Passt das Muster in diesem Kontext? Dann verstärkt es das Kopiersignal, sonst schwächt es. Attention-Gewicht und andere Heads modulieren mit; gelernte, verteilte Kontrolle, kein bewusster Schalter."
        : "Two roles: attention copies (QK selects the source, OV writes the content). The FFN gate reads the previous chat and the patterns learned implicitly from the training data. Does the pattern fit this context? Then it strengthens the copy signal, otherwise it weakens it. Attention weight and other heads modulate too; learned, distributed control, not a conscious switch.");
    }

    function drawFfnSublayer(c, x, y, w, h, layer, gate) {
      var modColor = C.teal || C.sky;
      var compact = h < 54;
      var gain = typeof gate === "number" ? Math.max(0.08, Math.min(0.92, gate)) : 0.62;
      var signal = layer === 2
        ? (DE ? "Kopiersignal" : "copy signal")
        : (DE ? "Vorgänger-Signal" : "predecessor signal");
      var titleSize = compact ? 7.2 : 8.2;

      c.save();
      c.fillStyle = V.alpha(C.paper2, 0.94);
      c.fillRect(x, y, w, h);
      c.strokeStyle = V.alpha(modColor, 0.45);
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      c.fillStyle = V.alpha(modColor, 0.14);
      c.fillRect(x, y, 3, h);
      c.restore();

      txt(c, "FFN", x + 8, y + 9, {
        size: titleSize, color: modColor, font: '800 ' + titleSize + 'px "Barlow", "Open Sans", sans-serif'
      });
      if (!compact) {
        txt(c, DE ? "Kontext-Gate" : "context gate", x + w - 6, y + 9, {
          align: "right", size: 6.2, color: C.muted
        });
        txt(c, DE ? "Chat + Training" : "chat + training", x + 8, y + 20, {
          size: 6.4, color: C.soft
        });
        txt(c, DE ? "passt? + / −" : "match? + / −", x + 8, y + 32, {
          size: 6.4, color: C.soft
        });
      }

      var gy = y + h - (compact ? 13 : 22);
      var gx = x + 15;
      var gw = Math.max(22, w - 34);
      txt(c, "−", gx - 6, gy, { align: "center", size: compact ? 8 : 10, color: C.muted });
      txt(c, "+", gx + gw + 6, gy, { align: "center", size: compact ? 8 : 10, color: C.muted });
      c.save();
      c.strokeStyle = V.alpha(C.lineStrong, 0.8);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(gx, gy);
      c.lineTo(gx + gw, gy);
      c.stroke();
      c.fillStyle = C.line;
      c.fillRect(gx, gy - 2.5, gw * gain, 5);
      c.fillStyle = modColor;
      c.beginPath();
      c.arc(gx + gw * gain, gy, compact ? 3 : 4, 0, Math.PI * 2);
      c.fill();
      c.restore();
      txt(c, (gain < 0.5 ? "− " : "+ ") + signal, x + w / 2, y + h - 5, {
        align: "center", size: compact ? 5.6 : 6.0, color: gain < 0.5 ? C.lilac : C.muted
      });

      addHover(x, y, w, h, DE
        ? "FFN in Transformer-Layer " + layer + ": liest den bisherigen Chat und die implizit in den Trainingsdaten gelernten Muster. Passt das Muster in diesem Kontext? Dann verstärkt es das " + signal + "; sonst schwächt es. Vereinfachte Lesart; Attention-Gewicht und andere Heads modulieren mit."
        : "FFN in Transformer-Layer " + layer + ": reads the previous chat and the patterns learned implicitly from the training data. Does the pattern fit this context? Then it strengthens the " + signal + "; otherwise it weakens it. A simplified reading; attention weight and other heads modulate too.");
    }

    function drawAttnHeat(c, layer) {
      var mw = 270, mh = 200;
      var color = layer === 2 ? C.gold : C.blue;
      var head = layer === 2
        ? (DE ? "Induction-Head" : "induction head")
        : (DE ? "Previous-Token-Head" : "previous-token head");
      var hTok = DE ? "Auto" : "car";
      var hPred = DE ? "fährt" : "drives";
      var colLabels = [hTok, hPred, "⋯", hTok];
      var rowLabels = [hTok, hPred, "⋮", hTok];
      var values = layer === 2
        ? [[0.10, 0.10, 0.10, 0.10], [0.10, 0.10, 0.10, 0.10], [0.10, 0.10, 0.10, 0.10], [0.10, 0.86, 0.10, 0.10]]
        : [[0.12, 0.12, 0.12, 0.12], [0.86, 0.12, 0.12, 0.12], [0.12, 0.86, 0.12, 0.12], [0.12, 0.12, 0.86, 0.12]];
      var x0 = 58, y0 = 58, cell = 24;
      c.clearRect(0, 0, mw, mh);
      txt(c, DE ? "Attention-Matrix" : "Attention matrix", 10, 13, {
        size: 9, color: C.petrol, font: '800 9px "Barlow", "Open Sans", sans-serif'
      });
      txt(c, "Transformer-Layer " + layer + " · " + head, 10, 27, {
        size: 6.6, color: color, font: '700 6.6px "Open Sans", sans-serif'
      });
      for (var r = 0; r < 4; r++) {
        for (var q = 0; q < 4; q++) {
          c.save();
          c.fillStyle = V.alpha(C.line, 0.18);
          c.fillRect(x0 + q * cell, y0 + r * cell, cell - 2, cell - 2);
          c.fillStyle = V.alpha(color, 0.08 + values[r][q] * 0.82);
          c.fillRect(x0 + q * cell + 1, y0 + r * cell + 1, cell - 4, cell - 4);
          c.restore();
        }
      }
      var hi = layer === 2 ? [3, 1] : [1, 0];
      c.save();
      c.strokeStyle = V.alpha(C.paper, 0.95);
      c.lineWidth = 2;
      c.strokeRect(x0 + hi[1] * cell - 1, y0 + hi[0] * cell - 1, cell, cell);
      c.restore();
      for (var i = 0; i < 4; i++) {
        txt(c, colLabels[i], x0 + i * cell + (cell - 2) / 2, y0 - 9, {
          align: "center", size: 6.3, color: C.soft, font: '600 6.3px "Open Sans", sans-serif'
        });
        txt(c, rowLabels[i], x0 - 8, y0 + i * cell + (cell - 2) / 2, {
          align: "right", size: 6.3, color: C.soft, font: '600 6.3px "Open Sans", sans-serif'
        });
      }
      txt(c, DE ? "Key" : "key", x0 + 2 * cell, y0 + 4 * cell + 12, { align: "center", size: 6, color: C.muted });
      txt(c, DE ? "Query" : "query", x0 - 26, y0 + 2 * cell, { align: "center", size: 6, color: C.muted });

      var gx = 183, gy = 174, gw = 66;
      c.save();
      for (var g = 0; g < 12; g++) {
        c.fillStyle = V.alpha(color, 0.08 + g / 11 * 0.82);
        c.fillRect(gx + g * (gw / 12), gy, gw / 12, 6);
      }
      c.restore();
      txt(c, DE ? "wenig" : "low", gx - 2, gy + 15, { size: 5.8, color: C.muted });
      txt(c, DE ? "viel" : "high", gx + gw + 2, gy + 15, { align: "right", size: 5.8, color: C.muted });

      var note = layer === 2
        ? (counter
          ? (DE ? "Ampel rot · Head: fährt · FFN-Gate: −" : "light red · head: drives · FFN gate: −")
          : (DE ? "Head schlägt „fährt“ vor · FFN-Gate: +" : "head proposes “drives” · FFN gate: +"))
        : (counter
          ? (DE ? "Ampel rot · Previous-Token · FFN-Gate: −" : "light red · previous token · FFN gate: −")
          : (DE ? "Previous-Token: Vorgänger · FFN-Gate: +" : "previous token: predecessor · FFN gate: +"));
      txt(c, note, 10, 188, { size: 6.2, color: layer === 2 ? color : C.soft });
      txt(c, DE ? "illustrativ" : "illustrative", mw - 10, 188, { align: "right", size: 5.8, color: C.muted });
    }

    function showAttnHeat(x, y, layer) {
      tipEl.classList.remove("is-on");
      drawAttnHeat(heatCtx, layer);
      heatEl.classList.add("is-on");
      var sy = host.scrollTop || 0;
      var left = Math.max(8, Math.min(x + 14, W - 292));
      var top = Math.max(8, Math.min(y - sy + 14, H - 222));
      heatEl.style.left = left + "px";
      heatEl.style.top = top + "px";
    }

    function drawCircuit(c) {
      var pad = Math.max(16, Math.min(28, W * 0.04));
      var small = W < 680;
      var tok = DE ? "Auto" : "car";
      var pred = DE ? "fährt" : "drives";
      var outTok = counter ? (DE ? "hält" : "stops") : pred;
      var gates = counter ? [0.38, 0.24] : [0.56, 0.72];
      head(c, DE ? "Zwei Transformer-Layer" : "Two transformer layers", pad, 30, { size: small ? 16 : 20 });
      var subtitle = counter
        ? (DE ? "Gleicher Aufbau, anderer Kontext: Ampel rot, Auto … Head: fährt, FFN: −, Ausgabe: hält." : "Same layout, other context: light red, car … Head: drives, FFN: −, output: stops.")
        : (small
          ? (DE ? "Beide Layer: Attention kopiert, FFN prüft den Kontext und regelt das Signal." : "Both layers: attention copies, FFN checks context and scales the signal.")
          : (DE ? "Layer 1 schreibt den Vorgänger, Layer 2 kopiert. Beide FFNs prüfen den Kontext: passt? + verstärken, sonst − schwächen." : "Layer 1 writes the predecessor, layer 2 copies. Both FFNs check context: fit? + strengthen, else − weaken."));
      txt(c, subtitle, pad, 50, { size: small ? 8.6 : 9.2, color: C.muted });
      var contextLine = counter
        ? (DE ? "Früher: Ampel grün, Auto fährt. Jetzt: Ampel rot, Auto …" : "Earlier: light green, car drives. Now: light red, car …")
        : (DE ? "Ampel grün, Auto fährt. Später wieder grün: Auto …" : "Light green, car drives. Later green again: car …");
      var contextRight = H >= 540 && W >= 700 ? Math.min(270, W * 0.34) + 20 : 0;
      wrapText(c, contextLine, pad, 78, W - 2 * pad - contextRight, 10, { size: small ? 7.6 : 8.2, color: C.soft });
      accent(c, pad, 64, 38);

      var yTok = H * 0.62;
      var tw = small ? 34 : 40, th = small ? 30 : 34;
      var x0 = W * (small ? 0.23 : 0.15), x1 = W * 0.36, x2 = W * 0.55, x3 = W * (small ? 0.74 : 0.77);
      var ffnX = x3 + (small ? 18 : 30);
      var badgeSize = small ? 8 : 9.2;
      var badgeText = (DE ? "Vorgänger: " : "predecessor: ") + tok;
      var bw = pillWidth(c, badgeText, badgeSize);
      var badgeX = x1;
      var badgeY = yTok - th / 2 - (small ? 36 : 46);
      var badgeCenterY = badgeY + 14;
      var keyY = badgeY - 18;
      var keyText = DE ? "Key: " + pred + " + Vorg. " + tok : "key: " + pred + " + prev. " + tok;
      var keyW = pillWidth(c, keyText, badgeSize);
      var layer2Top = badgeY - (small ? 66 : 82);
      var embTop = yTok - th / 2 - 4;
      var embBottom = yTok + th / 2 + 20;
      var layer1Bottom = embTop;
      var layer2ArcY = layer2Top + (badgeY - layer2Top) * 0.52;
      var layer1ArcY = badgeCenterY + Math.min(16, Math.max(8, (layer1Bottom - badgeCenterY) * 0.45));
      var labelSize = small ? 7.8 : 8.8;

      drawLayerBand(c, pad, layer2Top, W - 2 * pad, badgeY - layer2Top, C.gold,
        DE ? "Transformer-Layer 2" : "Transformer-Layer 2",
        small ? (DE ? "Attention · Induction" : "attention · induction") : (DE ? "Attention · Induction-Head" : "attention · induction head"),
        null);
      drawLayerBand(c, pad, badgeY, W - 2 * pad, layer1Bottom - badgeY, C.blue,
        DE ? "Transformer-Layer 1" : "Transformer-Layer 1",
        small ? (DE ? "Attention · Previous" : "attention · previous") : (DE ? "Attention · Previous-Token-Head" : "attention · previous-token head"),
        null);
      drawLayerBand(c, pad, embTop, W - 2 * pad, embBottom - embTop, C.teal || C.sky,
        small ? (DE ? "Embed" : "Embed") : (DE ? "Embedding" : "Embedding"), small ? (DE ? "Tokens" : "tokens") : (DE ? "Token-Vektoren" : "token vectors"),
        DE ? "Embedding-Layer: Hier liegen die Token-Vektoren für " + tok + ", " + pred + ", …, " + tok + " an ihren Positionen." : "Embedding layer: the token vectors for " + tok + ", " + pred + ", …, " + tok + " sit here at their positions.");

      c.save();
      c.strokeStyle = V.alpha(C.line, 0.65);
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(ffnX, layer2Top + 4);
      c.lineTo(ffnX, badgeY - 4);
      c.moveTo(ffnX, badgeY + 4);
      c.lineTo(ffnX, layer1Bottom - 4);
      c.stroke();
      c.restore();
      txt(c, "→", ffnX - 8, layer2Top + 21, { align: "center", size: 9, color: C.muted });
      txt(c, "→", ffnX - 8, badgeY + 21, { align: "center", size: 9, color: C.muted });
      addMatrixHover(pad, layer2Top, ffnX - pad - 4, badgeY - layer2Top, 2);
      addMatrixHover(pad, badgeY, ffnX - pad - 4, layer1Bottom - badgeY, 1);

      drawFfnSublayer(c, ffnX + 6, layer2Top + 6, W - pad - ffnX - 18, badgeY - layer2Top - 12, 2, gates[1]);
      drawFfnSublayer(c, ffnX + 6, badgeY + 4, W - pad - ffnX - 18, layer1Bottom - badgeY - 8, 1, gates[0]);

      // Layer 2: query at position 4 travels up into the layer and meets the key at the boundary.
      curveArrow(c, [
        [x3, yTok - th / 2 - 2],
        [x3, layer2ArcY],
        [badgeX + keyW / 2 + 48, layer2ArcY],
        [badgeX + keyW / 2 + 4, keyY]
      ], V.alpha(C.gold, 0.88), 1.5, false);
      // Layer 1: reads position 1 and writes the predecessor into the shared boundary.
      curveArrow(c, [
        [x0, yTok - th / 2 - 2],
        [x0, layer1ArcY],
        [badgeX - bw / 2 - 48, layer1ArcY],
        [badgeX - bw / 2 - 4, badgeCenterY]
      ], V.alpha(C.blue, 0.88), 1.5, false);
      // OV belongs to the induction head in layer 2; it copies from position 2 to position 4.
      var yCopy = embBottom + (small ? 22 : 28);
      curveArrow(c, [
        [x1, yTok + th / 2 + 2],
        [x1, yCopy],
        [x3, yCopy],
        [x3, yTok + th / 2 + 2]
      ], V.alpha(C.sky, 0.82), 1.3, true);

      // Token row.
      chipBox(c, tok, x0, yTok, tw, th, C.green, true);
      chipBox(c, pred, x1, yTok, tw, th, C.sky, true);
      chipBox(c, "…", x2, yTok, tw, th, C.lineStrong, false);
      chipBox(c, tok, x3, yTok, tw, th, C.gold, true);
      var xs = [x0, x1, x2, x3];
      for (var i = 0; i < xs.length; i++) {
        txt(c, String(i + 1), xs[i], yTok + th / 2 + 10, { align: "center", size: 7.6, color: C.muted });
      }
      addHover(x0 - tw / 2, yTok - th / 2, tw, th, DE ? "Früheres „" + tok + "“ (Position 1)." : "Earlier “" + tok + "” (position 1).");
      addHover(x1 - tw / 2, yTok - th / 2, tw, th, DE ? "„" + pred + "“ (Position 2). Es folgte auf das frühere „" + tok + "“." : "“" + pred + "” (position 2). It followed the earlier “" + tok + "”.");
      addHover(x2 - tw / 2, yTok - th / 2, tw, th, counter
        ? (DE ? "Anderer Kontext: Die Ampel ist rot, deshalb passt „fährt“ nicht." : "Different context: the light is red, so “drives” does not fit.")
        : (DE ? "Dazwischen liegt Kontext." : "Context lies in between."));
      addHover(x3 - tw / 2, yTok - th / 2, tw, th, DE ? "Aktuelles „" + tok + "“ (Position 4). Seine Query sucht ein früheres Vorkommen." : "Current “" + tok + "” (position 4). Its query looks for an earlier occurrence.");

      // Layer 1 writes the predecessor; the residual is handed to the key in layer 2.
      var badgeW = textPill(c, badgeText, badgeX, badgeCenterY, C.blue, true, badgeSize);
      addHover(badgeX - badgeW / 2, badgeCenterY - badgeSize, badgeW, badgeSize * 2, DE ? "Ausgabe von Schicht 1: „Vorgänger: " + tok + "“. Diese Information wird als Residual an Schicht 2 weitergegeben." : "Layer 1 output: “predecessor: " + tok + "”. This information is passed to layer 2 as a residual.");
      var keyBoxW = textPill(c, keyText, badgeX, keyY, C.gold, true, badgeSize);
      addHover(badgeX - keyBoxW / 2, keyY - badgeSize, keyBoxW, badgeSize * 2, DE ? "Key in Schicht 2 an Position 2: Er enthält das Token „" + pred + "“ und den Vorgänger „" + tok + "“. Die Query des aktuellen „" + tok + "“ trifft diesen Key." : "Layer-2 key at position 2: it contains the token “" + pred + "” and the predecessor “" + tok + "”. The current “" + tok + "” query matches this key.");
      V.arrow(c, badgeX, badgeCenterY - badgeSize, badgeX, keyY + badgeSize, V.alpha(C.muted, 0.9), 1.2, 4);
      txt(c, DE ? "Residual" : "residual", badgeX + 6, (badgeCenterY + keyY) / 2, { size: 6.8, color: C.muted, bg: C.paper, bgAlpha: 0.9 });
      var writeText = DE ? "Previous-Token: schreibt Vorgänger" : "previous token: writes predecessor";
      var writeW = pillWidth(c, writeText, small ? 7.6 : 8.4);
      var writeX = (x0 + badgeX - bw / 2) / 2 + 14;
      var writeY = layer1ArcY - 14;
      textPill(c, writeText, writeX, writeY, C.blue, true, small ? 7.6 : 8.4);
      addHover(writeX - writeW / 2, writeY - 10, writeW, 20, DE ? "Previous-Token-Head: liest Position 1 und schreibt den Vorgänger an Position 2 in den Residualstrom." : "Previous-token head: reads position 1 and writes the predecessor to position 2 in the residual stream.");

      var matchText = DE ? "Query „" + tok + "“ trifft Key" : "query “" + tok + "” meets key";
      var matchW = pillWidth(c, matchText, small ? 8 : 9);
      var matchX = (badgeX + keyW / 2 + x3) / 2;
      var matchY = layer2ArcY - 16;
      textPill(c, matchText, matchX, matchY, C.gold, true, small ? 8 : 9);
      addHover(matchX - matchW / 2, matchY - 12, matchW, 24, DE ? "Query an Position 4: Das aktuelle „" + tok + "“ trifft den Key an Position 2, weil dieser den Vorgänger „" + tok + "“ enthält. Die Attention geht dorthin." : "Query at position 4: the current “" + tok + "” matches the key at position 2 because it contains the predecessor “" + tok + "”. Attention moves there.");

      var ovText = DE ? "Transformer-Layer 2 · OV kopiert " + pred : "Transformer-Layer 2 · OV copies " + pred;
      var ovW = pillWidth(c, ovText, labelSize);
      var ovX = (x1 + x3) / 2;
      textPill(c, ovText, ovX, yCopy, C.sky, true, labelSize);
      addHover(ovX - ovW / 2, yCopy - labelSize, ovW, labelSize * 2, DE ? "Der OV-Teil schreibt den Inhalt der Trefferstelle lokal in den Residualvektor der aktuellen Position. Dort ist danach mehr von „" + pred + "“ enthalten. Ob das für das nächste Token reicht, entscheiden FFN-Gates, andere Heads und das Unembedding." : "The OV part writes the content from the matched position locally into the residual vector at the current position. Afterwards more of “" + pred + "” is present there. Whether that is enough for the next token is decided by the FFN gates, other heads, and unembedding.");

      var showRoles = H >= 460 && W >= 520;
      if (showRoles) {
        var rolesH = small ? 38 : 44;
        var rolesY = Math.min(H - 38 - rolesH, yCopy + 28);
        drawCircuitRoles(c, pad, rolesY, W - 2 * pad, rolesH, small);
      }

      // Unembedding: after the layers, the residual becomes next-token scores.
      var outW = Math.min(270, W * 0.34);
      var outH = 112;
      var showOut = H >= 540 && W >= 700;
      if (showOut) {
        var outX = W - pad - outW;
        var outY = 64;
        var outCX = outX + outW / 2;
        V.arrow(c, outCX, layer2Top, outCX, outY + outH + 2, V.alpha(C.gold, 0.9), 1.5, 6);
        txt(c, DE ? "Logits" : "logits", outCX + 6, (layer2Top + outY + outH) / 2, {
          size: small ? 7 : 7.8, color: C.gold, bg: C.paper, bgAlpha: 0.9
        });
        c.save();
        c.fillStyle = V.alpha(C.paper, 0.94);
        c.fillRect(outX, outY, outW, outH);
        c.strokeStyle = V.alpha(C.lineStrong, 0.9);
        c.lineWidth = 1;
        c.strokeRect(outX + 0.5, outY + 0.5, outW - 1, outH - 1);
        c.restore();
        txt(c, DE ? "Unembedding" : "Unembedding", outX + 10, outY + 11, { size: 10, color: C.petrol, font: '800 10px "Barlow", "Open Sans", sans-serif' });
        txt(c, DE ? "illustrativ" : "illustrative", outX + outW - 10, outY + 11, { align: "right", size: 6.4, color: C.muted });
        var sourceLine = counter
          ? (DE ? "Ampel rot: Das FFN-Gate schwächt die Kopie; das Unembedding wählt „" + outTok + "“." : "Light red: the FFN gate weakens the copy; unembedding chooses “" + outTok + "”.")
          : (DE ? "Heads + FFN + Kontext: Die Kopie kommt durch → „" + pred + "“." : "Heads + FFN + context: the copy gets through → “" + pred + "”.");
        var sourceEnd = wrapText(c, sourceLine, outX + 10, outY + 25, outW - 20, 9, { size: 6.6, color: C.soft });
        var rowY = Math.max(outY + 55, sourceEnd + 4);
        var rows = counter ? [
          { t: outTok, p: 0.58, col: C.lilac, strong: true },
          { t: pred, p: 0.18, col: C.gold, strong: false },
          { t: tok, p: 0.14, col: C.sky, strong: false }
        ] : [
          { t: pred, p: 0.62, col: C.gold, strong: true },
          { t: tok, p: 0.18, col: C.sky, strong: false },
          { t: "…", p: 0.06, col: C.lineStrong, strong: false }
        ];
        var barX = outX + 58, barW = outW - 104;
        rows.forEach(function (r, ri) {
          var y = rowY + ri * 14;
          txt(c, r.t, outX + 10, y, { size: 7.6, color: r.strong ? C.gold : C.soft, font: (r.strong ? '700 ' : '600 ') + '7.6px "Open Sans", sans-serif' });
          c.save();
          c.fillStyle = V.alpha(C.line, 0.55);
          c.fillRect(barX, y - 2.5, barW, 5);
          c.fillStyle = r.col;
          c.fillRect(barX, y - 2.5, Math.max(2, barW * r.p), 5);
          c.restore();
          txt(c, Math.round(r.p * 100) + " %", outX + outW - 10, y, { align: "right", size: 7.2, color: r.strong ? r.col : C.muted });
        });
        addHover(outX, outY, outW, outH, counter
          ? (DE ? "Unembedding im Gegenbeispiel: Der Head schlägt „fährt“ vor, aber das FFN-Gate liest „Ampel rot“ und schwächt die Kopie. Das Unembedding wählt „hält“. Die Zahlen sind illustrativ." : "Unembedding in the counterexample: the head proposes “drives”, but the FFN gate reads “light red” and weakens the copy. Unembedding chooses “stops”. The numbers are illustrative.")
          : (DE ? "Unembedding: Der aktuelle „" + tok + "“ wurde durch beide Attention-Heads, die FFN-Gates und den Kontext kodiert; jetzt zeigt das Unembedding auf „" + pred + "“. Die Zahlen sind illustrativ." : "Unembedding: the current “" + tok + "” was encoded by both attention heads, the FFN gates, and the context; unembedding now points to “" + pred + "”. The numbers are illustrative."));
      } else {
        V.arrow(c, W - pad - 70, layer2Top, W - pad - 70, 88, V.alpha(C.gold, 0.9), 1.3, 5);
        txt(c, counter
          ? (DE ? "Ampel rot → FFN − → Unembedding: hält 58 %" : "light red → FFN − → unembedding: stops 58%")
          : (DE ? "Aus dem aktuellen „" + tok + "“ → Unembedding: " + pred + " 62 %" : "From the current “" + tok + "” → unembedding: " + pred + " 62%"), W - pad, 78, {
          align: "right", size: 7.2, color: counter ? C.lilac : C.gold, bg: C.paper, bgAlpha: 0.9
        });
      }

      txt(c, DE ? "Hier exemplarisch: Spätere Layer können das erneut zeigen, verteilt über mehrere Layer; modellabhängig." : "Exemplary here: later layers can show this again, spread across layers; model-dependent.",
        W / 2, H - 12, { align: "center", size: small ? 6.8 : 7.6, color: C.muted });
    }

    function tokenFrac(v) {
      return Math.log(v) / Math.log(10);
    }

    function sigmoid(x) {
      return 1 / (1 + Math.exp(-x));
    }

    function plotLine(c, values, color, width, x0, y0, pw, ph) {
      var n = values.length - 1;
      c.save();
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.beginPath();
      for (var i = 0; i <= n; i++) {
        var x = x0 + (i / n) * pw;
        var y = y0 + values[i] * ph;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();
    }

    function legendWidth(c, label, size) {
      c.save();
      c.font = '600 ' + size + 'px "Open Sans", "Segoe UI", sans-serif';
      var tw = c.measureText(label).width;
      c.restore();
      return tw + 30;
    }

    function legendItem(c, cx, cy, color, label, size) {
      c.save();
      c.font = '600 ' + size + 'px "Open Sans", "Segoe UI", sans-serif';
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + 13, cy);
      c.stroke();
      c.fillStyle = C.ink;
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(label, cx + 17, cy);
      c.restore();
    }

    function drawEmergence(c) {
      var pad = Math.max(16, Math.min(28, W * 0.04));
      var small = W < 620;
      head(c, DE ? "Emergenz" : "Emergence", pad, 30, { size: small ? 18 : 22 });
      txt(c, DE ? "Drei Signale, ein Fenster." : "Three signals, one window.", pad, 50, { size: small ? 9.5 : 10.5, color: C.muted });
      accent(c, pad, 64, 38);
      txt(c, DE ? "schematisch" : "schematic", W - pad, 30, { align: "right", size: 8.5, color: C.muted });
      txt(c, DE ? "Alle drei Signale ändern sich im selben Trainingsfenster." : "All three signals change in the same training window.", pad, 80, {
        size: small ? 9 : 10, color: C.soft
      });

      var x0 = pad + (small ? 40 : 54);
      var x1 = W - pad - 10;
      var yTop = 104;
      var yBottom = H - (small ? 88 : 96);
      var gap = small ? 8 : 12;
      var panelH = Math.max(64, (yBottom - yTop - 2 * gap) / 3);
      var pw = x1 - x0;
      var py = [yTop, yTop + panelH + gap, yTop + 2 * (panelH + gap)];
      var wa = x0 + tokenFrac(2.5) * pw;
      var wb = x0 + tokenFrac(5) * pw;
      var wc = (wa + wb) / 2;
      var N = 90;
      var induction = [], icl = [], loss = [], oneLoss = [];
      function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
      for (var i = 0; i <= N; i++) {
        var t = i / N;
        induction.push(0.10 + 0.70 * sigmoid((t - 0.50) / 0.055));
        icl.push(0.10 + 0.32 * sigmoid((t - 0.56) / 0.065));
        var base = 3.00 - 0.65 * smooth((t - 0.05) / 0.95);
        var flatten = 0.030 * Math.exp(-Math.pow((t - 0.49) / 0.045, 2));
        var steep = 0.050 * Math.exp(-Math.pow((t - 0.56) / 0.05, 2));
        var after = 0.045 * smooth((t - 0.54) / 0.12);
        loss.push(base + flatten - steep - after);
        oneLoss.push(base);
      }
      var lossBump = loss[Math.round(0.56 * N)];
      function panel(title, color, ticks, unit, py0) {
        c.save();
        c.fillStyle = V.alpha(C.paper2, 0.55);
        c.fillRect(x0, py0, pw, panelH);
        c.strokeStyle = V.alpha(C.line, 0.9);
        c.lineWidth = 1;
        c.strokeRect(x0 + 0.5, py0 + 0.5, pw - 1, panelH - 1);
        c.fillStyle = V.alpha(C.lilac, 0.12);
        c.fillRect(wa, py0, wb - wa, panelH);
        c.strokeStyle = V.alpha(C.lilac, 0.55);
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(wa, py0);
        c.lineTo(wa, py0 + panelH);
        c.moveTo(wb, py0);
        c.lineTo(wb, py0 + panelH);
        c.stroke();
        c.restore();
        for (var k = 0; k < ticks.length; k++) {
          var gy = py0 + panelH - (k / (ticks.length - 1)) * panelH;
          c.save();
          c.strokeStyle = V.alpha(C.line, 0.5);
          c.setLineDash([2, 5]);
          c.beginPath();
          c.moveTo(x0, gy);
          c.lineTo(x1, gy);
          c.stroke();
          c.restore();
          txt(c, ticks[k], x0 - 7, gy, { align: "right", size: small ? 7.6 : 8.6, color: C.muted });
        }
        txt(c, title, x0 + 8, py0 + 13, {
          size: small ? 9.5 : 11, color: color,
          font: '700 ' + (small ? 9.5 : 11) + 'px "Barlow", "Open Sans", sans-serif',
          bg: C.paper2, bgAlpha: 0.85
        });
        if (unit) txt(c, unit, x1 - 8, py0 + 13, { align: "right", size: small ? 8 : 9, color: C.muted, bg: C.paper2, bgAlpha: 0.85 });
      }
      function line(values, color, width, dashed, py0, min, max) {
        c.save();
        c.strokeStyle = color;
        c.lineWidth = width;
        if (dashed) c.setLineDash([4, 4]);
        c.lineJoin = "round";
        c.lineCap = "round";
        c.beginPath();
        for (var i = 0; i <= N; i++) {
          var x = x0 + (i / N) * pw;
          var v = (values[i] - min) / (max - min);
          var y = py0 + (1 - v) * panelH;
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
        c.restore();
      }
      panel(DE ? "Induktionskopf" : "Induction head", C.blue, ["0", DE ? "0,5" : "0.5", "1"], DE ? "Score" : "score", py[0]);
      line(induction, C.blue, 2.4, false, py[0], 0, 1);
      line(new Array(N + 1).fill(0.05), C.muted, 1.2, true, py[0], 0, 1);
      panel(DE ? "In-Context-Learning" : "In-context learning", C.gold, ["0", DE ? "0,25" : "0.25", DE ? "0,5" : "0.5"], "nats", py[1]);
      line(icl, C.gold, 2.4, false, py[1], 0, 0.5);
      line(new Array(N + 1).fill(0.12), C.muted, 1.2, true, py[1], 0, 0.5);
      panel(DE ? "Trainings-Loss" : "Training loss", C.green, [DE ? "2,2" : "2.2", DE ? "2,6" : "2.6", DE ? "3,0" : "3.0"], "nats", py[2]);
      line(loss, C.green, 2.4, false, py[2], 2.2, 3.0);
      line(oneLoss, C.muted, 1.2, true, py[2], 2.2, 3.0);

      var yLabelX = pad + (small ? 5 : 6);
      var yLabelOpt = { align: "center", size: small ? 7.6 : 8.6, color: C.muted };
      rotLabel(c, DE ? "y: Score" : "y: score", yLabelX, py[0] + panelH / 2, yLabelOpt);
      rotLabel(c, DE ? "y: ICL (nats)" : "y: ICL (nats)", yLabelX, py[1] + panelH / 2, yLabelOpt);
      rotLabel(c, DE ? "y: Loss (nats)" : "y: loss (nats)", yLabelX, py[2] + panelH / 2, yLabelOpt);

      txt(c, DE ? "Phase Change · ~2,5–5B Tokens" : "phase change · ~2.5–5B tokens", wc, yTop - 10, {
        align: "center", size: small ? 9 : 10.5, color: C.gold,
        font: '700 ' + (small ? 9 : 10.5) + 'px "Barlow", "Open Sans", sans-serif',
        bg: C.paper, bgAlpha: 0.9
      });
      txt(c, DE ? "< 0,15 nats" : "< 0.15 nats", x0 + 8, py[1] + panelH - (0.15 / 0.5) * panelH - 8, {
        size: small ? 7.6 : 8.6, color: C.gold
      });
      txt(c, DE ? "~0,4 nats" : "~0.4 nats", x1 - 8, py[1] + panelH - (0.40 / 0.5) * panelH - 8, {
        align: "right", size: small ? 7.6 : 8.6, color: C.gold
      });
      c.save();
      c.fillStyle = C.paper;
      c.strokeStyle = C.green;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(x0 + 0.56 * pw, py[2] + panelH - ((lossBump - 2.2) / 0.8) * panelH, 3.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();

      var baseY = py[2] + panelH;
      c.save();
      c.strokeStyle = V.alpha(C.lineStrong, 0.9);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x0, baseY + 4);
      c.lineTo(x1, baseY + 4);
      c.stroke();
      c.restore();
      var ticks = [{ v: 1, l: "1B" }, { v: 2.5, l: DE ? "2,5B" : "2.5B" }, { v: 5, l: "5B" }, { v: 10, l: "10B" }];
      for (var k = 0; k < ticks.length; k++) {
        var tx = x0 + tokenFrac(ticks[k].v) * pw;
        c.save();
        c.strokeStyle = V.alpha(C.lineStrong, 0.8);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(tx, baseY + 4);
        c.lineTo(tx, baseY + 8);
        c.stroke();
        c.restore();
        txt(c, ticks[k].l, tx, baseY + 18, { align: "center", size: small ? 7.6 : 8.4, color: C.muted });
      }
      txt(c, DE ? "x: Trainingsdaten (Tokens, log-Skala)" : "x: training data (tokens, log scale)", (x0 + x1) / 2, baseY + 33, {
        align: "center", size: small ? 7.6 : 8.6, color: C.muted
      });

      var ly = baseY + 50;
      var l1 = DE ? "mehrschichtiges Modell" : "multi-layer model";
      var l2 = DE ? "1-Schicht-Modell" : "1-layer model";
      var adv = legendWidth(c, l1, small ? 7.8 : 8.6);
      legendItem(c, x0, ly, C.soft, l1, small ? 7.8 : 8.6);
      var lx2 = x0 + adv + 8;
      c.save();
      c.strokeStyle = C.muted;
      c.lineWidth = 1.4;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.moveTo(lx2, ly);
      c.lineTo(lx2 + 13, ly);
      c.stroke();
      c.restore();
      txt(c, l2, lx2 + 17, ly, { size: small ? 7.8 : 8.6, color: C.soft });
      txt(c, DE
        ? "Vorher: ICL < 0,15 · Im Fenster: Induktionskopf, ICL-Sprung, Loss-Buckel · Nachher: ICL ~0,4 nats."
        : "Before: ICL < 0.15 · In the window: induction head, ICL jump, loss bump · After: ICL ~0.4 nats.",
        pad, ly + 18, { size: small ? 7.2 : 8.2, color: C.muted });
      txt(c, "Olsson et al. (2022), In-context Learning and Induction Heads", pad, H - 10, {
        size: small ? 7 : 7.8, color: C.muted
      });

      function num(v, digits) {
        var str = v.toFixed(digits);
        return DE ? str.replace(".", ",") : str;
      }
      function tokenText(t) {
        var v = Math.pow(10, t);
        return num(v, 1) + (DE ? " Mrd. Tokens" : "B tokens");
      }
      function addSeriesHovers(values, py0, min, max, textFn) {
        for (var i = 0; i <= N; i += 3) {
          var x = x0 + (i / N) * pw;
          var v = (values[i] - min) / (max - min);
          var y = py0 + (1 - v) * panelH;
          addHover(x - 13, y - 9, 26, 18, textFn(values[i], i / N));
        }
      }
      var windowText = DE
        ? "Phase-Change-Fenster: etwa 2,5–5 Mrd. Tokens. Hier bilden sich Induktionsköpfe, der ICL-Score springt und die Loss-Steigung ändert sich."
        : "Phase-change window: about 2.5–5B tokens. Induction heads form, the ICL score jumps, and the loss slope changes.";
      var bumpText = DE
        ? "Buckel: In diesem Fenster verbessert sich der Loss kurz sichtbar stärker. Olsson et al. (2022) nennen das die einzige nicht-konvexe Stelle der Loss-Kurve. Ein lokales Minimum ist es nicht: Die Kurve mittelt über viele Tokens, von denen einige besser und andere schlechter werden."
        : "Bump: in this window the loss improves visibly faster for a short time. Olsson et al. (2022) call it the only non-convex place in the loss curve. It is not a local minimum: the curve averages over many tokens, some getting better and some worse.";

      addHover(x0, py[0], pw, panelH, DE
        ? "Induktionskopf: schematischer Score dafür, wie stark der Kopf an der Vorhersage beteiligt ist. Grau gestrichelt: 1-Schicht-Modell ohne Induktionsköpfe."
        : "Induction head: schematic score for how much the head contributes to prediction. Grey dashed: one-layer model without induction heads.");
      addHover(x0, py[1], pw, panelH, DE
        ? "In-Context-Learning-Score: Loss-Unterschied zwischen frühen und späten Tokens im selben Kontext. Unter 0,15 nats vor dem Fenster, etwa 0,4 nats danach. nats sind Einheiten im natürlichen Logarithmus: 1 nat ≈ 1,44 Bit; höher heißt besser."
        : "In-context-learning score: loss difference between early and late tokens in the same context. Below 0.15 nats before the window, about 0.4 nats after. nats are natural-log units: 1 nat ≈ 1.44 bits; higher is better.");
      addHover(x0, py[2], pw, panelH, DE
        ? "Trainings-Loss in nats, gemittelt über viele Tokens. Grün: mehrschichtiges Modell. Grau gestrichelt: 1-Schicht-Modell. Im Fenster verbessert sich der Loss kurz sichtbar stärker. nats sind Einheiten im natürlichen Logarithmus: 1 nat ≈ 1,44 Bit; niedriger heißt besser."
        : "Training loss in nats, averaged over many tokens. Green: multi-layer model. Grey dashed: one-layer model. In the window the loss improves visibly faster for a short time. nats are natural-log units: 1 nat ≈ 1.44 bits; lower is better.");
      addHover(wa, yTop, wb - wa, yBottom - yTop, windowText);
      addHover(wc - 95, yTop - 24, 190, 22, windowText);
      addHover(x0 + 0.43 * pw, py[2] + panelH * 0.08, 0.28 * pw, panelH * 0.62, bumpText);
      addHover(x0, py[2], pw, panelH, function (px) {
        var t = Math.max(0, Math.min(1, (px - x0) / pw));
        var idx = Math.round(t * N);
        return DE
          ? "Mehrschichtiges Modell: Loss " + num(loss[idx], 2) + " nats bei " + tokenText(idx / N) + ". 1-Schicht-Modell: " + num(oneLoss[idx], 2) + " nats."
          : "Multi-layer model: loss " + num(loss[idx], 2) + " nats at " + tokenText(idx / N) + ". One-layer model: " + num(oneLoss[idx], 2) + " nats.";
      });

      addSeriesHovers(new Array(N + 1).fill(0.05), py[0], 0, 1, function (v, t) {
        return DE ? "1-Schicht-Modell: Induktionskopf-Score bleibt bei " + num(v, 2) + " (" + tokenText(t) + ")."
                  : "One-layer model: induction-head score stays at " + num(v, 2) + " (" + tokenText(t) + ").";
      });
      addSeriesHovers(induction, py[0], 0, 1, function (v, t) {
        return DE ? "Induktionskopf-Score: " + num(v, 2) + " bei " + tokenText(t) + " (schematisch)."
                  : "Induction-head score: " + num(v, 2) + " at " + tokenText(t) + " (schematic).";
      });
      addSeriesHovers(new Array(N + 1).fill(0.12), py[1], 0, 0.5, function (v, t) {
        return DE ? "1-Schicht-Modell: ICL-Score bleibt bei " + num(v, 2) + " nats (" + tokenText(t) + ")."
                  : "One-layer model: ICL score stays at " + num(v, 2) + " nats (" + tokenText(t) + ").";
      });
      addSeriesHovers(icl, py[1], 0, 0.5, function (v, t) {
        return DE ? "ICL-Score: " + num(v, 2) + " nats bei " + tokenText(t) + "; höher heißt besser."
                  : "ICL score: " + num(v, 2) + " nats at " + tokenText(t) + "; higher is better.";
      });

      var bumpX = x0 + 0.56 * pw;
      var bumpY = py[2] + panelH - ((lossBump - 2.2) / 0.8) * panelH - 10;
      addHover(bumpX - 36, bumpY - 10, 72, 16, bumpText);
      for (var ti = 0; ti < ticks.length; ti++) {
        var tx = x0 + tokenFrac(ticks[ti].v) * pw;
        addHover(tx - 22, baseY + 10, 44, 14, DE
          ? "Trainingsdaten in Tokens (log-Skala): " + ticks[ti].l + "."
          : "Training data in tokens (log scale): " + ticks[ti].l + ".");
      }
      var axisTicks = [
        { py: py[0], labels: ["0", DE ? "0,5" : "0.5", "1"], text: DE ? "Induktionskopf-Score: 0 bis 1 (schematisch)." : "Induction-head score: 0 to 1 (schematic)." },
        { py: py[1], labels: ["0", DE ? "0,25" : "0.25", DE ? "0,5" : "0.5"], text: DE ? "ICL-Score in nats: 0 bis 0,5. 1 nat ≈ 1,44 Bit; höher heißt besser." : "ICL score in nats: 0 to 0.5. 1 nat ≈ 1.44 bits; higher is better." },
        { py: py[2], labels: [DE ? "2,2" : "2.2", DE ? "2,6" : "2.6", DE ? "3,0" : "3.0"], text: DE ? "Trainings-Loss in nats: 2,2 bis 3,0. 1 nat ≈ 1,44 Bit; niedriger heißt besser." : "Training loss in nats: 2.2 to 3.0. 1 nat ≈ 1.44 bits; lower is better." }
      ];
      axisTicks.forEach(function (axis) {
        axis.labels.forEach(function (label, i) {
          var gy = axis.py + panelH - (i / (axis.labels.length - 1)) * panelH;
          addHover(x0 - 34, gy - 7, 30, 14, axis.text + " " + label);
        });
      });
      addHover(x0, ly - 7, adv, 14, DE ? "Durchgezogene Linie: mehrschichtiges Modell mit Induktionsköpfen." : "Solid line: multi-layer model with induction heads.");
      addHover(lx2, ly - 7, 17 + legendWidth(c, l2, small ? 7.8 : 8.6), 14, DE ? "Gestrichelte Linie: 1-Schicht-Modell ohne Phase Change." : "Dashed line: one-layer model without a phase change.");
      addHover(pad, ly + 10, x1 - pad, 20, DE
        ? "Kurzfassung: Vor dem Fenster ICL < 0,15 nats; im Fenster Induktionskopf, ICL-Sprung und nicht-konvekter Loss; danach ICL ~0,4 nats."
        : "Summary: before the window ICL < 0.15 nats; in the window induction head, ICL jump, and non-convex loss; after it ICL ~0.4 nats.");
      addHover(pad, 70, x1 - pad, 18, DE
        ? "Die Kurven sind schematisch. Die Arbeit zeigt ähnliche Verläufe für kleine mehrschichtige Modelle; ein 1-Schicht-Modell zeigt den Sprung nicht."
        : "The curves are schematic. The paper shows similar behaviour for small multi-layer models; a one-layer model does not show the jump.");
    }
    function addHover(x, y, w, h, text) {
      if (typeof text === "function") {
        hoverHits.push({ x: x, y: y, w: w, h: h, resolve: text });
        return;
      }
      if (!text) return;
      hoverHits.push({ x: x, y: y, w: w, h: h, text: text });
    }

    function addMatrixHover(x, y, w, h, layer) {
      matrixHits.push({ x: x, y: y, w: w, h: h, layer: layer });
    }

    function updateTip(x, y) {
      var hit = null;
      for (var i = hoverHits.length - 1; i >= 0; i--) {
        var h = hoverHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
          if (h.resolve) {
            var resolved = h.resolve(x, y);
            if (!resolved) continue;
            hit = { text: resolved };
          } else {
            hit = h;
          }
          break;
        }
      }
      if (!hit) {
        tipEl.classList.remove("is-on");
        for (var m = matrixHits.length - 1; m >= 0; m--) {
          var mh = matrixHits[m];
          if (x >= mh.x && x <= mh.x + mh.w && y >= mh.y && y <= mh.y + mh.h) {
            showAttnHeat(x, y, mh.layer);
            return;
          }
        }
        heatEl.classList.remove("is-on");
        return;
      }
      heatEl.classList.remove("is-on");
      tipEl.textContent = hit.text;
      tipEl.classList.add("is-on");
      var sy = host.scrollTop || 0;
      var left = Math.max(8, Math.min(x + 14, W - 270));
      tipEl.style.left = left + "px";
      tipEl.style.top = "0px";
      var tipH = tipEl.offsetHeight || 0;
      var top = Math.max(8, Math.min(y - sy + 14, H - tipH - 8));
      tipEl.style.top = top + "px";
    }

    function draw() {
      if (!W || !H) return;
      hoverHits = [];
      matrixHits = [];
      drawStage(ctx);
      if (mode === "copy") drawCopy(ctx);
      else if (mode === "circuit") drawCircuit(ctx);
      else if (mode === "heads") drawHeads(ctx);
      else if (mode === "emergence") drawEmergence(ctx);
      else drawSequence(ctx);
    }

    function sceneNeededHeight(width, height) {
      var tight = width < 680 || height < 620;
      if (!tight) return Math.max(360, height);
      if (mode === "sequence") return Math.max(height, width < 680 ? 820 : 760);
      if (mode === "circuit") return Math.max(height, width < 520 ? 760 : 680);
      if (mode === "copy") return Math.max(height, 520);
      if (mode === "heads") return Math.max(height, 640);
      if (mode === "emergence") return Math.max(height, 560);
      return Math.max(360, height);
    }
    function fit() {
      var hr = host.getBoundingClientRect();
      var need = sceneNeededHeight(hr.width, hr.height);
      canvas.style.height = need + "px";
      var r = api.fit(canvas, canvas);
      W = r.w;
      H = r.h;
      ctx = r.ctx;
      draw();
    }

    function setAria() {
      var key = mode === "circuit" && counter ? "circuitCounter" : mode;
      canvas.setAttribute("aria-label", ARIA[key] || ARIA.sequence);
    }

    function setCanvasTip() {
      canvas.setAttribute("data-tip", mode === "copy"
        ? (DE ? "Drei Schritte des Kopierens: Vorgänger merken, Stelle finden, Inhalt kopieren." : "Three copying steps: remember the predecessor, find the place, copy the content.")
        : mode === "circuit"
          ? (counter
            ? (DE ? "Gleicher Aufbau, anderer Kontext: Die Ampel ist rot, das Auto soll nicht fahren. Die Attention schlägt fährt vor, die FFN-Gates schwächen die Kopie, das Unembedding wählt hält." : "Same layout, different context: the light is red, the car should not drive. Attention proposes drives, the FFN gates weaken the copy, unembedding chooses stops.")
            : (DE ? "Unten die Embeddings; darüber Transformer-Layer 1 und 2 mit Attention und FFN als Sublayer. Attention kopiert, FFN prüft Chat + Training und verstärkt oder schwächt das Signal; oben das Unembedding." : "Embeddings at the bottom; above them Transformer-Layer 1 and 2 with attention and FFN as sublayers. Attention copies, FFN checks chat + training and strengthens or weakens the signal; unembedding at the top."))
          : mode === "heads"
            ? (DE ? "Vier Attention-Head-Typen: klicke eine Karte für Query, Key, Value und Bedeutung." : "Four attention-head types: click a card for query, key, value, and meaning.")
            : mode === "emergence"
              ? (DE ? "Drei Trainingskurven und ein Phase-Change-Fenster zwischen 2,5 und 5 Milliarden Tokens." : "Three training curves and a phase-change window between 2.5 and 5 billion tokens.")
              : (DE ? "Text mit Muster: Schicht 1 merkt den Vorgänger, Schicht 2 findet die Stelle und kopiert." : "Text with a pattern: layer 1 remembers the predecessor, layer 2 finds the place and copies."));
    }

    function setMode(next) {
      if (next !== "sequence" && next !== "copy" && next !== "circuit" && next !== "circuitCounter" && next !== "heads" && next !== "emergence") return;
      var nextCounter = next === "circuitCounter";
      var nextMode = nextCounter ? "circuit" : next;
      if (nextMode === mode && nextCounter === counter) return;
      mode = nextMode;
      counter = nextCounter;
      setAria();
      setCanvasTip();
      fit();
    }

    function onTheme() {
      C = api.colors();
      draw();
    }

    window.addEventListener("tm:theme", onTheme);
    window.addEventListener("resize", fit);
    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { fit(); });
      ro.observe(host);
    }
    setAria();
    setCanvasTip();
    canvas.addEventListener("click", function (e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (mode === "copy") {
        for (var cs = 0; cs < copyHits.length; cs++) {
          var ch = copyHits[cs];
          if (x >= ch.x && x <= ch.x + ch.w && y >= ch.y && y <= ch.y + ch.h) {
            copyStep = ch.i;
            draw();
            return;
          }
        }
        return;
      }
      if (mode === "heads") {
        for (var h = 0; h < headsHits.length; h++) {
          var hit = headsHits[h];
          if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) {
            headsSel = hit.i;
            draw();
            return;
          }
        }
        return;
      }
      if (mode !== "sequence" || !seqGeo.xs.length) return;
      if (Math.abs(y - seqGeo.cy) > seqGeo.chipH * 0.7) return;
      var best = -1, bestD = 1e9;
      for (var i = 0; i < seqGeo.xs.length; i++) {
        var d = Math.abs(seqGeo.xs[i] - x);
        if (d < bestD) { bestD = d; best = i; }
      }
      if (best >= 0 && bestD <= seqGeo.chipW * 0.8) {
        current = best;
        draw();
      }
    });
    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (mode === "copy") {
        var overCopy = false;
        for (var cs = 0; cs < copyHits.length; cs++) {
          var ch = copyHits[cs];
          if (x >= ch.x && x <= ch.x + ch.w && y >= ch.y && y <= ch.y + ch.h) { overCopy = true; break; }
        }
        canvas.style.cursor = overCopy ? "pointer" : "";
        return;
      }
      if (mode === "heads") {
        var over = false;
        for (var h = 0; h < headsHits.length; h++) {
          var hit = headsHits[h];
          if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) { over = true; break; }
        }
        canvas.style.cursor = over ? "pointer" : "";
        return;
      }
      if (mode !== "sequence" || !seqGeo.xs.length) { canvas.style.cursor = ""; return; }
      var hit = Math.abs(y - seqGeo.cy) <= seqGeo.chipH * 0.7;
      if (hit) {
        hit = false;
        for (var i = 0; i < seqGeo.xs.length; i++) if (Math.abs(seqGeo.xs[i] - x) <= seqGeo.chipW * 0.8) { hit = true; break; }
      }
      canvas.style.cursor = hit ? "pointer" : "";
    });
    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      updateTip(e.clientX - r.left, e.clientY - r.top);
    });
    canvas.addEventListener("pointerleave", function () { tipEl.classList.remove("is-on"); heatEl.classList.remove("is-on"); });
    fit();

    return {
      update: function (s) {
        if (s && s.mode) setMode(s.mode);
      },
      next: function () {
        if (mode === "heads" && headsSel < 3) { headsSel += 1; draw(); return true; }
        return false;
      },
      prev: function () {
        if (mode === "heads" && headsSel > 0) { headsSel -= 1; draw(); return true; }
        return false;
      },
      hasNext: function () { return mode === "heads" && headsSel < 3; },
      hasPrev: function () { return mode === "heads" && headsSel > 0; },
      resize: fit,
      destroy: function () {
        window.removeEventListener("tm:theme", onTheme);
        window.removeEventListener("resize", fit);
        if (ro) ro.disconnect();
        host.remove();
      }
    };
  }

  core.register("induction", inductionScene);
})();
