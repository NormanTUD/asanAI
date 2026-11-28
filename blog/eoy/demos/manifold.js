(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  var esc = core.esc, clamp = core.clamp, lerp = core.lerp, ease = core.ease;

  function waitTf(asset) {
    if (window.tf) return window.tf.ready ? window.tf.ready().then(function () { return window.tf; }) : Promise.resolve(window.tf);
    if (window.__manifoldTfPromise) return window.__manifoldTfPromise;
    window.__manifoldTfPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = asset || "assets/tf.min.js";
      script.async = true;
      script.onload = function () {
        if (!window.tf) return reject(new Error("tf"));
        window.tf.ready().then(function () { resolve(window.tf); }).catch(reject);
      };
      script.onerror = function () { reject(new Error("tf")); };
      document.head.appendChild(script);
    });
    window.__manifoldTfPromise.catch(function () { window.__manifoldTfPromise = null; });
    return window.__manifoldTfPromise;
  }

  function manifoldScene(root, api) {
    var DE = api.lang === "de";
    var V = window.LearnSysVisuals;
    var DEFAULT_CAMERA = { yaw: 4.84, pitch: 0.11, zoom: 1 };
    var el = document.createElement("div");
    el.className = "ls-manifold-scene";
    el.innerHTML = '<div class="ls-manifold-main">' +
        '<aside class="ls-manifold-side">' +
          '<div class="ls-manifold-status"><span class="ls-manifold-dot"></span><div class="ls-manifold-status-copy"><b class="ls-manifold-state">' + (DE ? "Netz wird vorbereitet …" : "Preparing network …") + '</b><span class="ls-manifold-step"></span></div></div>' +
          '<div class="ls-manifold-loss-wrap"><canvas class="ls-manifold-loss-canvas" role="img" aria-label="' + (DE ? "Loss-Kurve: wie weit die beiden Mannigfaltigkeiten noch auseinanderliegen." : "Loss curve: how far the two manifolds are still apart.") + '"></canvas></div>' +
          '<p class="ls-manifold-loss-text"><b>Loss:</b> ' + (DE ? "Der Loss misst, wie weit die beiden Oberflächen für jeden einzelnen Punkt im Mittel auseinanderliegen. Wir verwenden den mittleren quadratischen Abstand (MSE). Klein heißt fast deckungsgleich." : "The loss measures how far the two surfaces are apart on average for each individual point. We use the mean squared distance (MSE). Small means almost identical.") + '</p>' +
          '<p class="ls-manifold-note">' + (DE ? "Ein neuronales Netz sucht die Übersetzung. Das kann einen kurzen Moment dauern: Der Computer optimiert ein kleines dichtes Netz mit Methoden, die wir später im Detail erklären." : "A neural network is looking for the translation. This can take a short moment: the computer optimises a small dense network with methods we explain in detail later.") + '</p>' +
          '<div class="ls-manifold-legend ls-manifold-legend--diff" style="opacity:0"><span>' + (DE ? "gut" : "good") + '</span><i class="is-diff"></i><span>' + (DE ? "schlecht" : "bad") + '</span></div>' +
        '</aside>' +
        '<div class="ls-dual-manifolds" data-tip="' + (DE ? "Zwei Gitternetze. Ein neuronales Netz verschiebt das obere auf das untere; ziehe zum Drehen und fahre über einen Punkt für sein Wort." : "Two grid meshes. A neural network moves the upper one onto the lower one; drag to rotate and hover a point for its word.") + '"><canvas class="ls-canvas" role="img" data-tip="' + (DE ? "Englisch und Deutsch. Die Färbung zeigt, wie unterschiedlich die Oberflächen trotz Verschiebung noch sind." : "English and German. The colour shows how different the surfaces still are despite the translation.") + '"></canvas></div>' +
      '</div>' +
      '<p class="ls-vr-note">' + (DE ? "Ein neuronales Netz verschiebt das obere Gitter live auf das untere. Rechts: Loss. Bei Überlappung zeigt die Fläche den Unterschied: Grün = nah, Rot = weit." : "A neural network moves the upper grid onto the lower one live. On the right: loss. As the surfaces overlap, the surface shows the difference: green = close, red = far.") + '</p>' +
      '<div class="ls-manifold-controls">' +
        '<button type="button" class="ls-btn ls-btn--primary ls-btn--tiny ls-manifold-find" data-tip="' + (DE ? "Startet das Training neu." : "Restart the training.") + '">' + (DE ? "Training neu starten" : "Restart training") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-manifold-autorotate">' + (DE ? "Auto-Drehung: an" : "Auto-rotate: on") + '</button>' +
      '</div>' +
      '<div class="ls-manifold-readout" aria-live="polite"></div>';
    root.appendChild(el);

    var stage = el.querySelector(".ls-dual-manifolds");
    var canvas = el.querySelector(".ls-dual-manifolds canvas");
    var lossCanvas = el.querySelector(".ls-manifold-loss-canvas");
    var lossWrap = el.querySelector(".ls-manifold-loss-wrap");
    var statusEl = el.querySelector(".ls-manifold-status");
    var stateEl = el.querySelector(".ls-manifold-state");
    var stepEl = el.querySelector(".ls-manifold-step");
    var noteEl = el.querySelector(".ls-manifold-note");
    var restartBtn = el.querySelector(".ls-manifold-find");
    var autoBtn = el.querySelector(".ls-manifold-autorotate");
    var diffLegend = el.querySelector(".ls-manifold-legend--diff");
    var readout = el.querySelector(".ls-manifold-readout");
    var C = api.colors();
    var size = null, ctx = null, lossSize = null, lossCtx = null;
    var yaw = DEFAULT_CAMERA.yaw, pitch = DEFAULT_CAMERA.pitch, zoom = DEFAULT_CAMERA.zoom, drag = null;
    var autoRotate = true;
    var hover = null;
    var active = true, ready = false, loadFailed = false, dead = false, done = false, started = false;
    var timer = 0, fast = false, move = 0, pendingStart = false, firstMotion = false;
    var steps = 0, maxSteps = 800;
    var model = null, optimizer = null, xs = null, weights = null;
    var sourceT = null, targetT = null;
    var gap = null, meanGap = [0, 0, 0], predParams = [0, 0, 0, 0, 0];
    var outlierMask = [], outlierOffset = [];
    var source0 = [], target0 = [], sourceCur = [], targetCur = [];
    var lossHistory = [], loss = NaN, visualLoss = 0, inlierLoss = 0, inlierMaxResidual = 0, meanResidual = 0, minResidual = 0, maxResidual = 1e-4, alignment = 0, heat = 0, meanShift = 0;
    var initialMean = 1;
    var perf = { tf: 0, build: 0, warmup: 0, build2: 0, start: 0, firstTick: 0, firstTrain: 0, firstMove: 0 };

    var N = 7, COUNT = N * N;
    var PAIRS = [
      ["bank", "Bank"], ["river", "Fluss"], ["money", "Geld"], ["water", "Wasser"], ["city", "Stadt"],
      ["cat", "Katze"], ["dog", "Hund"], ["bird", "Vogel"], ["fish", "Fisch"], ["horse", "Pferd"],
      ["cow", "Kuh"], ["tree", "Baum"], ["flower", "Blume"], ["fire", "Feuer"], ["earth", "Erde"],
      ["air", "Luft"], ["sun", "Sonne"], ["moon", "Mond"], ["star", "Stern"], ["sky", "Himmel"],
      ["sea", "Meer"], ["mountain", "Berg"], ["house", "Haus"], ["road", "Straße"], ["car", "Auto"],
      ["train", "Zug"], ["ship", "Schiff"], ["book", "Buch"], ["word", "Wort"], ["language", "Sprache"],
      ["friend", "Freund"], ["family", "Familie"], ["child", "Kind"], ["mother", "Mutter"], ["father", "Vater"],
      ["hand", "Hand"], ["eye", "Auge"], ["heart", "Herz"], ["bread", "Brot"], ["apple", "Apfel"],
      ["milk", "Milch"], ["tea", "Tee"], ["coffee", "Kaffee"], ["morning", "Morgen"], ["night", "Nacht"],
      ["day", "Tag"], ["year", "Jahr"], ["time", "Zeit"], ["light", "Licht"]
    ];
    var ANCHORS = [8, 14, 22, 30, 40];
    var WORDS = new Array(COUNT);
    ANCHORS.forEach(function (idx, k) { WORDS[idx] = PAIRS[k]; });
    var rest = PAIRS.slice(5), ri = 0;
    for (var wi = 0; wi < COUNT; wi++) if (!WORDS[wi]) WORDS[wi] = rest[ri++];

    function rng(seed) {
      return function () {
        seed |= 0; seed = seed + 0x6D2B79F5 | 0;
        var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }

    var base = [], sourceLocal = [], jitterS = [];
    (function build() {
      for (var iu = 0; iu < N; iu++) {
        for (var iv = 0; iv < N; iv++) {
          var u = -1 + 2 * iu / (N - 1), v = -1 + 2 * iv / (N - 1);
          base.push([u * 1.15, v * 0.88, 0.56 * (u * u - v * v) + 0.07 * Math.sin(2.2 * u + 0.4) * Math.cos(2.0 * v - 0.2)]);
        }
      }
      var rb = rng(73);
      base.forEach(function (p) {
        p[0] += (rb() - 0.5) * 0.16;
        p[1] += (rb() - 0.5) * 0.14;
        p[2] += (rb() - 0.5) * 0.10;
      });
      var rs = rng(17);
      base.forEach(function (p) {
        jitterS.push([(rs() - 0.5) * 0.07, (rs() - 0.5) * 0.07, (rs() - 0.5) * 0.09]);
      });
      base.forEach(function (p, i) {
        sourceLocal.push([p[0] + jitterS[i][0], p[1] + jitterS[i][1], p[2] + jitterS[i][2]]);
      });
    })();

    function rotateY(p, a) {
      var c = Math.cos(a), s = Math.sin(a);
      return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    }
    function rotateZ(p, a) {
      var c = Math.cos(a), s = Math.sin(a);
      return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
    }
    function applyRigid(p, params, m) {
      var q = rotateZ(p, params[0] * m);
      var r = rotateY(q, params[1] * m);
      return [r[0] + params[2] * m, r[1] + params[3] * m, r[2] + params[4] * m];
    }
    var INITIAL_ANGLE = 62, INITIAL_ROLL = 26, INITIAL_SHIFT = 1.8;
    source0 = sourceLocal.map(function (p) { return p.slice(); });
    var ta = INITIAL_ANGLE * Math.PI / 180, tr = INITIAL_ROLL * Math.PI / 180;
    target0 = source0.map(function (p) {
      var q = rotateY(rotateZ(p, tr), ta);
      return [q[0] + INITIAL_SHIFT, q[1], q[2]];
    });
    var ro = rng(97);
    for (var oi = 0; oi < COUNT; oi++) {
      var isOutlier = oi % 10 === 4;
      outlierMask.push(isOutlier);
      if (!isOutlier) { outlierOffset.push([0, 0, 0]); continue; }
      var dir = [ro() - 0.5, ro() - 0.5, ro() - 0.5];
      var dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      var mag = 0.16 + ro() * 0.08;
      var off = [dir[0] / dl * mag, dir[1] / dl * mag, dir[2] / dl * mag];
      outlierOffset.push(off);
      target0[oi][0] += off[0];
      target0[oi][1] += off[1];
      target0[oi][2] += off[2];
    }
    sourceCur = source0.map(function (p) { return p.slice(); });
    targetCur = target0.map(function (p) { return p.slice(); });
    gap = source0.map(function (p, i) {
      return [target0[i][0] - p[0], target0[i][1] - p[1], target0[i][2] - p[2]];
    });
    meanGap = [0, 0, 0];
    gap.forEach(function (p) { meanGap[0] += p[0] / COUNT; meanGap[1] += p[1] / COUNT; meanGap[2] += p[2] / COUNT; });

    function distance(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    initialMean = 0;
    for (var im = 0; im < COUNT; im++) initialMean += distance(source0[im], target0[im]) / COUNT;
    if (!isFinite(initialMean) || initialMean < 1e-6) initialMean = 1;

    var faces = [];
    for (var fu = 0; fu < N - 1; fu++) {
      for (var fv = 0; fv < N - 1; fv++) {
        faces.push([fu * N + fv, fu * N + fv + 1, (fu + 1) * N + fv + 1, (fu + 1) * N + fv]);
      }
    }

    var cam = [0, 0, 0];
    function centroid(pts) {
      var s = [0, 0, 0];
      pts.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
      return [s[0] / pts.length, s[1] / pts.length, s[2] / pts.length];
    }
    function project(p) {
      var q = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]];
      return V.project(q, yaw, pitch, Math.min(size.w * 0.19, size.h * 0.33) * zoom, size.w / 2, size.h / 2);
    }

    function computeCurrent() {
      if (!started) {
        sourceCur = source0.map(function (p) { return p.slice(); });
        targetCur = target0.map(function (p) { return p.slice(); });
        return;
      }
      sourceCur = source0.map(function (p) { return applyRigid(p, predParams, move); });
      targetCur = target0.map(function (p) { return p.slice(); });
    }

    function updateMetrics() {
      var sum = 0, sumSq = 0, min = Infinity, max = 0, inlierSq = 0, inlierCount = 0, inlierMax = 0;
      for (var i = 0; i < COUNT; i++) {
        var d = distance(sourceCur[i], targetCur[i]);
        sum += d;
        sumSq += d * d;
        if (d < min) min = d;
        if (d > max) max = d;
        if (!outlierMask[i]) {
          inlierSq += d * d;
          inlierCount++;
          if (d > inlierMax) inlierMax = d;
        }
      }
      meanResidual = sum / COUNT;
      visualLoss = sumSq / COUNT;
      inlierLoss = inlierCount ? inlierSq / inlierCount : visualLoss;
      inlierMaxResidual = inlierMax;
      minResidual = isFinite(min) ? min : 0;
      maxResidual = Math.max(minResidual + 1e-6, max);
      alignment = clamp(1 - meanResidual / initialMean, 0, 1);
      var h = clamp((alignment - 0.42) / 0.48, 0, 1);
      heat = h * h * (3 - 2 * h);
      meanShift = 0;
      for (var s = 0; s < COUNT; s++) meanShift += distance(source0[s], sourceCur[s]) / COUNT;
    }

    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      var max = Math.max(r, g, b), min = Math.min(r, g, b);
      var h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
      }
      return { h: h, s: s, l: l };
    }

    function hslToHex(h, s, l) {
      function hue(p, q, t) {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      }
      var r, g, b;
      if (s === 0) { r = g = b = l; }
      else {
        var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        var p = 2 * l - q;
        r = hue(p, q, h + 1 / 3);
        g = hue(p, q, h);
        b = hue(p, q, h - 1 / 3);
      }
      function hx(v) { var n = Math.round(v * 255).toString(16); return n.length < 2 ? "0" + n : n; }
      return "#" + hx(r) + hx(g) + hx(b);
    }

    function shadeColor(base, t) {
      var c = V.rgb(base);
      var hsl = rgbToHsl(c[0], c[1], c[2]);
      var near = Math.min(0.74, hsl.l + 0.30);
      var far = Math.max(0.22, hsl.l - 0.30);
      var l = t < 0.5 ? near + (hsl.l - near) * (t * 2) : hsl.l + (far - hsl.l) * ((t - 0.5) * 2);
      return hslToHex(hsl.h, Math.min(1, hsl.s + 0.06), l);
    }

    function mixHex(a, b, t) {
      function rgb(h) { h = String(h).replace("#", ""); return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; }
      var A = rgb(a), B = rgb(b);
      var u = Math.max(0, Math.min(1, t));
      function hx(v) { var s = Math.round(v).toString(16); return s.length < 2 ? "0" + s : s; }
      return "#" + hx(A[0] + (B[0] - A[0]) * u) + hx(A[1] + (B[1] - A[1]) * u) + hx(A[2] + (B[2] - A[2]) * u);
    }

    function alphaColor(col, a) {
      if (typeof col === "string" && col.indexOf("rgb(") === 0) return col.replace("rgb(", "rgba(").replace(")", "," + a + ")");
      return V.alpha(col, a);
    }

    function drawCloudGlow(pts, baseCol) {
      if (!pts.length) return;
      var qs = pts.map(function (p) { return project(p); });
      var cx = 0, cy = 0;
      qs.forEach(function (q) { cx += q.x / qs.length; cy += q.y / qs.length; });
      var radius = 0;
      qs.forEach(function (q) { radius = Math.max(radius, Math.hypot(q.x - cx, q.y - cy)); });
      radius = Math.max(36, radius * 1.25);
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      g.addColorStop(0, V.alpha(baseCol, 0.13));
      g.addColorStop(0.55, V.alpha(baseCol, 0.045));
      g.addColorStop(1, V.alpha(baseCol, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    function differenceColor(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? mixHex("#22c55e", "#eab308", t * 2) : mixHex("#eab308", "#ef4444", (t - 0.5) * 2);
    }

    function drawSurfaceFill(ctx, pts, faceList, resNorm) {
      var fs = faceList.map(function (f) {
        var q = f.map(function (i) { return project(pts[i]); });
        var res = (resNorm[f[0]] + resNorm[f[1]] + resNorm[f[2]] + resNorm[f[3]]) / 4;
        return { p: q, z: (q[0].z + q[1].z + q[2].z + q[3].z) / 4, res: res };
      }).sort(function (a, b) { return a.z - b.z; });
      fs.forEach(function (f) {
        ctx.fillStyle = alphaColor(differenceColor(f.res), 0.02 + heat * 0.34);
        ctx.beginPath();
        ctx.moveTo(f.p[0].x, f.p[0].y);
        ctx.lineTo(f.p[1].x, f.p[1].y);
        ctx.lineTo(f.p[2].x, f.p[2].y);
        ctx.lineTo(f.p[3].x, f.p[3].y);
        ctx.closePath();
        ctx.fill();
      });
    }

    function drawGrid(ctx, pts, faceList, resNorm, baseCol, alphaBase, alphaHeat) {
      var projected = pts.map(function (p) { return project(p); });
      var seen = {}, edges = [];
      faceList.forEach(function (f) {
        for (var k = 0; k < 4; k++) {
          var a = f[k], b = f[(k + 1) % 4];
          var key = Math.min(a, b) + ":" + Math.max(a, b);
          if (seen[key]) continue;
          seen[key] = 1;
          edges.push({
            a: projected[a], b: projected[b],
            z: (projected[a].z + projected[b].z) / 2,
            res: (resNorm[a] + resNorm[b]) / 2
          });
        }
      });
      edges.sort(function (a, b) { return a.z - b.z; });
      edges.forEach(function (e) {
        var col = V.mix(baseCol, shadeColor(baseCol, e.res), heat);
        var depth = Math.max(0, Math.min(1, 1 - (e.z + 1) / 2));
        ctx.strokeStyle = alphaColor(col, alphaBase + alphaHeat * depth);
        ctx.lineWidth = 0.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.b.x, e.b.y);
        ctx.stroke();
      });
    }

    function drawCloud(ctx, pts, resNorm, baseCol) {
      var projected = pts.map(function (p) { return project(p); });
      var ps = pts.map(function (p, i) { return { i: i, q: projected[i] }; }).sort(function (a, b) { return a.q.z - b.q.z; });
      ps.forEach(function (o) {
        var r = 2.7 + Math.max(0, 1 - (o.q.z + 1) / 2) * 1.3;
        var col = V.mix(baseCol, shadeColor(baseCol, resNorm[o.i]), heat);
        ctx.beginPath();
        ctx.arc(o.q.x, o.q.y, r * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = alphaColor(col, 0.10 + heat * 0.08);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(o.q.x, o.q.y, r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = C.paper;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });
      return projected;
    }

    function drawShiftArrows() {
      if (!started) return;
      for (var i = 0; i < COUNT; i++) {
        var a = project(sourceCur[i]), b = project(targetCur[i]);
        if (Math.hypot(a.x - b.x, a.y - b.y) < 3) continue;
        ctx.strokeStyle = V.alpha(C.gold, 0.06);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ANCHORS.forEach(function (idx) {
        var a = project(sourceCur[idx]), b = project(targetCur[idx]);
        if (Math.hypot(a.x - b.x, a.y - b.y) < 4) return;
        V.arrow(ctx, a.x, a.y, b.x, b.y, V.alpha(C.gold, 0.45 + 0.25 * (1 - alignment)), 1.15, 4.5);
      });
    }

    function drawLabelAt(pts, i, text, color, align, alpha) {
      var q = project(pts[i]);
      var dx = align === "right" ? -9 : 9;
      V.label(ctx, text, q.x + dx, q.y - 9, {
        font: '700 ' + Math.max(11, api.font("canvas-sm") + 1) + 'px "Open Sans", sans-serif',
        color: color, align: align, alpha: alpha, bg: C.paper, bgAlpha: 0.84
      });
    }

    function draw() {
      if (!size || !ctx) return;
      computeCurrent();
      updateMetrics();
      var w = size.w, h = size.h;
      var sc = centroid(sourceCur), tc = centroid(targetCur);
      cam = [(sc[0] + tc[0]) / 2, (sc[1] + tc[1]) / 2, (sc[2] + tc[2]) / 2];
      ctx.clearRect(0, 0, w, h);
      var bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, V.alpha(C.paper2, 0.94));
      bg.addColorStop(1, V.alpha(C.paper, 0));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      V.grid(ctx, w, h, C, 32, 0.13);
      var resNorm = [];
      var span = maxResidual - minResidual;
      for (var i = 0; i < COUNT; i++) {
        var d = distance(sourceCur[i], targetCur[i]);
        resNorm.push(span > 1e-6 ? clamp((d - minResidual) / span, 0, 1) : 0);
      }
      drawSurfaceFill(ctx, targetCur, faces, resNorm);
      drawGrid(ctx, targetCur, faces, resNorm, C.green, 0.12, 0.16);
      drawGrid(ctx, sourceCur, faces, resNorm, C.blue, 0.18, 0.22);
      drawShiftArrows();
      drawCloud(ctx, targetCur, resNorm, C.green);
      drawCloud(ctx, sourceCur, resNorm, C.blue);
      var combined = alignment > 0.72;
      ANCHORS.forEach(function (idx, ai) {
        if (hover && hover.index === idx) return;
        var pair = WORDS[idx];
        if (combined) {
          var a = project(sourceCur[idx]);
          var b = project(targetCur[idx]);
          V.tokenChip(ctx, pair[0] + " · " + pair[1], (a.x + b.x) / 2, (a.y + b.y) / 2 + (ai % 2 ? 9 : -9), C.gold, C, {
            size: Math.max(10, api.font("canvas-sm") + 1),
            align: "center",
            fill: V.alpha(C.gold, 0.12),
            width: 1.1
          });
        } else {
          drawLabelAt(sourceCur, idx, pair[0], C.blue, "right", 0.92);
          drawLabelAt(targetCur, idx, pair[1], C.green, "left", 0.92);
        }
      });
      if (hover) {
        var pair = WORDS[hover.index];
        var a = project(sourceCur[hover.index]), b = project(targetCur[hover.index]);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = V.alpha(C.gold, 0.85);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2;
        ctx.stroke();
        drawLabelAt(sourceCur, hover.index, pair[0], C.blue, "right", 1);
        drawLabelAt(targetCur, hover.index, pair[1], C.green, "left", 1);
      }
      V.label(ctx, DE ? "Englisch" : "English", 14, 16, { font: '700 10px "Barlow", sans-serif', color: C.muted, size: 10, align: "left", bg: C.paper, bgAlpha: 0.86, pad: 2 });
      V.label(ctx, DE ? "Deutsch" : "German", w - 14, 16, { font: '700 10px "Barlow", sans-serif', color: C.muted, size: 10, align: "right", bg: C.paper, bgAlpha: 0.86, pad: 2 });
      canvas.setAttribute("aria-label", DE
        ? "Zwei Gitternetze. Ein neuronales Netz verschiebt das obere auf das untere. Ausrichtung " + Math.round(alignment * 100) + " Prozent, Loss " + (isFinite(loss) ? V.fmt(loss, 4) : "noch offen") + "."
        : "Two grid meshes. A neural network moves the upper one onto the lower one. Alignment " + Math.round(alignment * 100) + " percent, loss " + (isFinite(loss) ? V.fmt(loss, 4) : "pending") + ".");
      updateReadout();
    }

    function drawLoss() {
      if (!lossSize || !lossCtx) return;
      var w = lossSize.w, h = lossSize.h;
      var c = lossCtx;
      c.clearRect(0, 0, w, h);
      var padL = 24, padR = 8, padT = 10, padB = 16;
      var x0 = padL, x1 = w - padR, y0 = h - padB, y1 = padT;
      c.strokeStyle = V.alpha(C.line, 0.9);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y0);
      c.moveTo(x0, y0);
      c.lineTo(x0, y1);
      c.stroke();
      c.font = '600 8px "Open Sans", sans-serif';
      c.fillStyle = C.muted;
      c.textAlign = "left";
      c.textBaseline = "top";
      c.fillText("Loss", 4, 3);
      c.textAlign = "right";
      c.fillText(isFinite(loss) ? V.fmt(loss, 4) : "–", x1, 3);
      c.textAlign = "right";
      c.textBaseline = "bottom";
      c.fillText(DE ? "Schritt" : "step", x1, h - 3);
      if (!lossHistory.length) {
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = C.muted;
        c.fillText(!started ? (DE ? "bereit · Weiter startet" : "ready · continue to start") : (DE ? "wartet auf das Netz …" : "waiting for the network …"), w / 2, (y0 + y1) / 2);
        return;
      }
      var max = Math.max.apply(null, lossHistory);
      var min = Math.min.apply(null, lossHistory);
      if (max - min < 1e-6) { max = min + 1e-4; }
      var n = lossHistory.length;
      function xAt(i) { return x0 + (x1 - x0) * (n <= 1 ? 0 : i / (n - 1)); }
      function yAt(v) { return y0 - (v - min) / (max - min) * (y0 - y1); }
      c.beginPath();
      c.moveTo(xAt(0), yAt(lossHistory[0]));
      for (var i = 1; i < n; i++) c.lineTo(xAt(i), yAt(lossHistory[i]));
      c.strokeStyle = C.blue;
      c.lineWidth = 1.4;
      c.stroke();
      c.lineTo(xAt(n - 1), y0);
      c.lineTo(xAt(0), y0);
      c.closePath();
      c.fillStyle = V.alpha(C.blue, 0.10);
      c.fill();
      var lx = xAt(n - 1), ly = yAt(lossHistory[n - 1]);
      c.beginPath();
      c.arc(lx, ly, 2.2, 0, Math.PI * 2);
      c.fillStyle = C.gold;
      c.fill();
    }

    function updateReadout() {
      var pair = hover ? WORDS[hover.index] : null;
      if (diffLegend) diffLegend.style.opacity = String(Math.max(0, Math.min(1, heat)));
      readout.innerHTML = '<span><b>' + (DE ? "Ausrichtung" : "alignment") + '</b> <span class="ls-manifold-value">' + Math.round(alignment * 100) + '%</span></span>' +
        '<span><b>Loss</b> <span class="ls-manifold-value">' + (isFinite(loss) ? V.fmt(loss, 4) : "–") + '</span></span>' +
        '<span><b>' + (DE ? "Abstand" : "gap") + '</b> <span class="ls-manifold-value">' + V.fmt(meanResidual, 3) + '</span></span>' +
        '<span><b>' + (DE ? "Verschiebung" : "shift") + '</b> <span class="ls-manifold-value">' + V.fmt(meanShift, 3) + '</span></span>' +
        '<span><b>' + (DE ? "Schritt" : "step") + '</b> <span class="ls-manifold-value">' + steps + '</span></span>' +
        (pair ? '<span class="ls-manifold-word"><b>' + (DE ? "Wort" : "word") + '</b> ' + esc(pair[0]) + ' · ' + esc(pair[1]) + '</span>' : '<span class="ls-manifold-hint">' + (DE ? "Fahre über einen Punkt." : "Hover a point.") + '</span>');
    }

    function updateStatus() {
      if (dead) return;
      var finished = done && move >= 1;
      statusEl.classList.toggle("is-done", finished);
      statusEl.classList.toggle("is-training", ready && started && !finished);
      stateEl.textContent = !ready
        ? (pendingStart ? (DE ? "Netz wird geladen · Training startet …" : "Loading network · training starts …") : (DE ? "Netz wird vorbereitet …" : "Preparing network …"))
        : !started
          ? (DE ? "Bereit · Weiter startet die Übersetzung" : "Ready · continue to start the translation")
          : finished
            ? ((alignment > 0.85 || loss < 0.0016) ? (DE ? "Übersetzung gefunden" : "Translation found") : (DE ? "Training beendet" : "Training finished"))
            : done
              ? (DE ? "Wolken werden zusammengelegt …" : "Laying the clouds together …")
              : (DE ? "Neuronales Netz sucht die Übersetzung …" : "Neural network is looking for the translation …");
      stepEl.textContent = "Schritt " + steps + " · Loss " + (isFinite(loss) ? V.fmt(loss, 4) : "–");
      restartBtn.textContent = pendingStart && !ready
        ? (DE ? "Startet …" : "Starting …")
        : !started
          ? (DE ? "Übersetzung lernen" : "Learn translation")
          : (DE ? "Training neu starten" : "Restart training");
      if (!started && ready) {
        noteEl.textContent = "";
      } else if (finished) {
        noteEl.textContent = "";
      } else if (ready) {
        noteEl.textContent = DE
          ? "Das echte kleine Dense-Netz mit Adam passt 90 % der Punkte exakt an; 10 % bleiben absichtlich ungefähr. Das kann einen kurzen Moment dauern: Der Computer optimiert das Netz mit Methoden, die wir später im Detail erklären."
          : "The real small dense network with Adam fits 90% of the points exactly; 10% remain approximate on purpose. This can take a short moment: the computer optimises the network with methods we explain in detail later.";
      }
    }

    function disposeModel() {
      if (optimizer && optimizer.dispose) { try { optimizer.dispose(); } catch (e) {} }
      optimizer = null;
      if (model) { try { model.dispose(); } catch (e) {} }
      model = null;
      if (xs) { try { xs.dispose(); } catch (e) {} }
      xs = null;
      if (sourceT) { try { sourceT.dispose(); } catch (e) {} }
      sourceT = null;
      if (targetT) { try { targetT.dispose(); } catch (e) {} }
      targetT = null;
      if (weights) { try { weights.dispose(); } catch (e) {} }
      weights = null;
    }

    function predict() {
      if (!model || !xs) return;
      var out = tf.tidy(function () { return model.apply(xs).arraySync()[0]; });
      predParams = [out[0], out[1], meanGap[0] + out[2], meanGap[1] + out[3], meanGap[2] + out[4]];
      computeCurrent();
    }

    function trainOptimizerStep() {
      if (!model || !optimizer || !window.tf) return false;
      var lossTensor = tf.tidy(function () {
        return optimizer.minimize(function () {
          var params = model.apply(xs);
          var rz = params.slice([0, 0], [1, 1]);
          var ry = params.slice([0, 1], [1, 1]);
          var tx = params.slice([0, 2], [1, 1]);
          var ty = params.slice([0, 3], [1, 1]);
          var tz = params.slice([0, 4], [1, 1]);
          var x = sourceT.slice([0, 0], [COUNT, 1]);
          var y = sourceT.slice([0, 1], [COUNT, 1]);
          var z = sourceT.slice([0, 2], [COUNT, 1]);
          var cz = tf.cos(rz), sz = tf.sin(rz);
          var x1 = tf.sub(tf.mul(x, cz), tf.mul(y, sz));
          var y1 = tf.add(tf.mul(x, sz), tf.mul(y, cz));
          var cy = tf.cos(ry), sy = tf.sin(ry);
          var x2 = tf.add(tf.mul(x1, cy), tf.mul(z, sy));
          var z2 = tf.add(tf.mul(x1, tf.neg(sy)), tf.mul(z, cy));
          var px = tf.add(x2, tf.add(tx, tf.scalar(meanGap[0])));
          var py = tf.add(y1, tf.add(ty, tf.scalar(meanGap[1])));
          var pz = tf.add(z2, tf.add(tz, tf.scalar(meanGap[2])));
          var pred = tf.concat([px, py, pz], 1);
          var diff = tf.sub(pred, targetT);
          return tf.mean(tf.mul(tf.square(diff), weights));
        }, true);
      });
      if (!lossTensor) return false;
      lossTensor.dispose();
      return true;
    }

    function trainStep() {
      if (!model || !optimizer || done || !window.tf) return;
      if (!trainOptimizerStep()) { done = true; updateStatus(); return; }
      steps++;
      predict();
      updateMetrics();
      loss = visualLoss;
      lossHistory.push(loss);
      if (lossHistory.length > 240) lossHistory.shift();
      if (steps >= maxSteps || (alignment >= 0.98 && inlierMaxResidual < 0.02 && steps > 18)) done = true;
      updateStatus();
    }

    function warmup() {
      if (!model || !optimizer) return;
      var t0 = performance.now();
      try {
        trainOptimizerStep();
        trainOptimizerStep();
      } catch (e) {}
      perf.warmup = performance.now() - t0;
    }

    function buildModel() {
      disposeModel();
      model = tf.sequential();
      model.add(tf.layers.dense({ units: 24, activation: "tanh", inputShape: [3] }));
      model.add(tf.layers.dense({ units: 24, activation: "tanh" }));
      model.add(tf.layers.dense({ units: 5, kernelInitializer: "zeros", biasInitializer: "zeros" }));
      optimizer = tf.train.adam(0.03);
      var center = centroid(source0);
      xs = tf.tensor2d([center], [1, 3]);
      sourceT = tf.tensor2d(source0);
      targetT = tf.tensor2d(target0);
      var weightData = new Float32Array(COUNT * 3);
      for (var wi = 0; wi < COUNT; wi++) {
        var w = outlierMask[wi] ? 0 : 1;
        weightData[wi * 3] = w; weightData[wi * 3 + 1] = w; weightData[wi * 3 + 2] = w;
      }
      weights = tf.tensor2d(weightData, [COUNT, 3]);
      predParams = [0, 0, meanGap[0], meanGap[1], meanGap[2]];
      steps = 0;
      done = false;
      fast = false;
      move = 0;
      firstMotion = false;
      loss = NaN;
      lossHistory = [];
      computeCurrent();
      updateMetrics();
      updateStatus();
      draw();
      drawLoss();
    }

    function loop() {
      if (dead || !active || document.hidden) return;
      if (autoRotate && ready && !drag) yaw += 0.0022;
      if (started && ready) {
        var was = move;
        if (!perf.firstTick) perf.firstTick = performance.now() - perf.start;
        var trainStart = performance.now();
        if (!done) {
          var n = fast ? 8 : 2;
          for (var i = 0; i < n && !done; i++) trainStep();
          drawLoss();
        }
        if (!perf.firstTrain) perf.firstTrain = performance.now() - trainStart;
        if (move < 1) move = Math.min(1, move + (fast ? 0.04 : 0.012));
        if (firstMotion) {
          move = Math.max(move, 0.06);
          firstMotion = false;
          perf.firstMove = performance.now() - perf.start;
        }
        if (was < 1 && move >= 1) updateStatus();
      }
      draw();
    }

    function startLoop() {
      if (timer || !active || document.hidden || dead) return;
      timer = setInterval(loop, 16);
      loop();
    }
    function stopLoop() {
      if (timer) clearInterval(timer);
      timer = 0;
    }

    function boot() {
      updateStatus();
      var t0 = performance.now();
      waitTf(api.asset("assets/tf.min.js")).then(function () {
        if (dead) return;
        perf.tf = performance.now() - t0;
        var tb = performance.now();
        buildModel();
        perf.build = performance.now() - tb;
        warmup();
        var tb2 = performance.now();
        buildModel();
        perf.build2 = performance.now() - tb2;
        ready = true;
        updateStatus();
        draw();
        drawLoss();
        updateAutoButton();
        startLoop();
        if (pendingStart) { pendingStart = false; startTraining(); }
      }).catch(function () {
        if (dead) return;
        loadFailed = true;
        stateEl.textContent = DE ? "Das Netz konnte nicht geladen werden." : "The network could not be loaded.";
        stepEl.textContent = "";
        noteEl.textContent = "";
      });
    }

    function startTraining() {
      if (dead) return;
      if (!ready) { pendingStart = true; updateStatus(); return; }
      pendingStart = false;
      if (!model) buildModel();
      started = true;
      perf.start = performance.now();
      perf.firstTick = 0;
      perf.firstTrain = 0;
      perf.firstMove = 0;
      predParams = [0, 0, meanGap[0], meanGap[1], meanGap[2]];
      move = 0;
      firstMotion = true;
      updateMetrics();
      updateStatus();
      draw();
      drawLoss();
      startLoop();
    }

    function restart() {
      if (!ready || dead) return;
      buildModel();
      startTraining();
    }

    function pointer(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function nearest(mx, my) {
      var best = null, bd = 16 * 16;
      function test(pts, side) {
        for (var i = 0; i < pts.length; i++) {
          var q = project(pts[i]);
          var d = (q.x - mx) * (q.x - mx) + (q.y - my) * (q.y - my);
          if (d < bd) { bd = d; best = { side: side, index: i }; }
        }
      }
      test(sourceCur, "en");
      test(targetCur, "jp");
      return best;
    }

    canvas.addEventListener("pointerdown", function (e) {
      setAutoRotate(false);
      drag = pointer(e);
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("pointermove", function (e) {
      var p = pointer(e);
      if (drag) {
        yaw += (p.x - drag.x) * 0.008;
        pitch = Math.max(-1.2, Math.min(1.2, pitch + (p.y - drag.y) * 0.006));
        drag = p;
        draw();
        return;
      }
      var h = nearest(p.x, p.y);
      if ((h && (!hover || h.side !== hover.side || h.index !== hover.index)) || (!h && hover)) {
        hover = h;
        canvas.style.cursor = h ? "pointer" : "grab";
        draw();
      }
    });
    canvas.addEventListener("pointerup", function () { drag = null; canvas.style.cursor = hover ? "pointer" : "grab"; });
    canvas.addEventListener("pointercancel", function () { drag = null; });
    canvas.addEventListener("pointerleave", function () { if (hover) { hover = null; draw(); } });
    core.canvasTip(canvas, function (x, y) {
      var h = nearest(x, y);
      if (!h) return DE ? "Zwei Punktwolken, die von einem kleinen Netz aufeinander zubewegt werden. Fahre über einen Punkt für das Wortpaar; ziehen dreht die Ansicht." : "Two point clouds moved toward each other by a small network. Hover a point for the word pair; drag to rotate.";
      var pair = WORDS[h.index];
      return (h.side === "en" ? (DE ? "Englisch: " : "English: ") + pair[0] : (DE ? "Deutsch: " : "German: ") + pair[1]) +
        " · " + (DE ? "Ausrichtung " : "alignment ") + Math.round(alignment * 100) + "% · Loss " + (isFinite(loss) ? V.fmt(loss, 4) : "–") + " · " + (DE ? "Abstand " : "gap ") + V.fmt(meanResidual, 3);
    });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoom = Math.max(0.62, Math.min(2.2, zoom * (e.deltaY > 0 ? 0.94 : 1.06)));
      draw();
    }, { passive: false });

    function resize() {
      size = api.fit(canvas, stage);
      ctx = size ? size.ctx : null;
      lossSize = api.fit(lossCanvas, lossWrap);
      lossCtx = lossSize ? lossSize.ctx : null;
      draw();
      drawLoss();
    }
    window.addEventListener("resize", resize);
    window.addEventListener("tm:theme", function () { C = api.colors(); draw(); drawLoss(); });

    function onVisibility() {
      if (document.hidden) stopLoop(); else startLoop();
    }
    document.addEventListener("visibilitychange", onVisibility);

    function updateAutoButton() {
      if (!autoBtn) return;
      autoBtn.textContent = autoRotate ? (DE ? "Auto-Drehung: an" : "Auto-rotate: on") : (DE ? "Auto-Drehung: aus" : "Auto-rotate: off");
      autoBtn.classList.toggle("is-on", autoRotate);
    }
    function setAutoRotate(v) {
      autoRotate = !!v;
      updateAutoButton();
    }
    function resetCamera() {
      yaw = DEFAULT_CAMERA.yaw;
      pitch = DEFAULT_CAMERA.pitch;
      zoom = DEFAULT_CAMERA.zoom;
    }
    if (autoBtn) autoBtn.addEventListener("click", function () {
      setAutoRotate(!autoRotate);
      if (autoRotate) startLoop();
    });

    restartBtn.addEventListener("click", function () { if (!started) startTraining(); else restart(); });

    function nextInternal() {
      if (!ready) { pendingStart = true; return true; }
      if (!started) { startTraining(); return true; }
      if (done && move < 1) { move = 1; updateStatus(); draw(); return true; }
      if (done) return false;
      fast = true;
      startLoop();
      return true;
    }
    function cameraAtStart() {
      return Math.abs(yaw - DEFAULT_CAMERA.yaw) < 0.03 && Math.abs(pitch - DEFAULT_CAMERA.pitch) < 0.03 && Math.abs(zoom - DEFAULT_CAMERA.zoom) < 0.03;
    }
    function atStartState() {
      return !started && steps === 0 && move < 0.001 && cameraAtStart();
    }

    function prevInternal() {
      if (atStartState()) return false;
      if (!started && steps === 0 && move < 0.001) {
        resetCamera();
        setAutoRotate(true);
        hover = null; drag = null;
        draw();
        return true;
      }
      stopLoop();
      started = false;
      buildModel();
      resetCamera();
      setAutoRotate(true);
      hover = null; drag = null;
      updateStatus();
      draw();
      drawLoss();
      startLoop();
      return true;
    }

    canvas.__lsManifold = {
      pairs: WORDS,
      point: function (side, i) { var pts = side === "jp" ? targetCur : sourceCur; var q = project(pts[i]); return { x: q.x, y: q.y }; },
      score: function () { return Math.round(alignment * 100); },
      get hover() { return hover; },
      get loss() { return loss; },
      get step() { return steps; },
      get heat() { return heat; },
      get done() { return done; },
      get finished() { return done && move >= 1; },
      get started() { return started; },
      get yaw() { return yaw; },
      get pitch() { return pitch; },
      get zoom() { return zoom; },
      get autoRotate() { return autoRotate; },
      get defaultCamera() { return DEFAULT_CAMERA; },
      get timings() { return perf; },
      get move() { return move; },
      get ready() { return ready; },
      get source() { return sourceCur; },
      get target() { return targetCur; }
    };

    updateStatus();
    resize();
    startLoop();
    boot();

    return {
      update: function () {},
      next: nextInternal,
      prev: prevInternal,
      hasNext: function () { return ready ? !(done && move >= 1) : true; },
      hasPrev: function () { return !atStartState(); },
      onKey: function (e) { return api.util && api.util.arrowKey ? api.util.arrowKey(e, nextInternal, prevInternal) : false; },
      resize: resize,
      loading: function () { return !ready && !loadFailed; },
      pause: function () { active = false; stopLoop(); },
      resume: function () { active = true; startLoop(); draw(); },
      destroy: function () {
        dead = true;
        stopLoop();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("resize", resize);
        disposeModel();
        el.remove();
      }
    };
  }

  core.register("manifold", manifoldScene);
})();
