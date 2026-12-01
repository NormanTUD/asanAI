(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  var esc = core.esc, clamp = core.clamp, lerp = core.lerp, ease = core.ease;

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
      '<p class="ls-vr-note">' + (DE ? "Ein neuronales Netz verschiebt das obere Gitter live auf das untere. Beide Flächen sind von Anfang an grün bis rot eingefärbt; je näher sie kommen, desto fester werden sie, jede mit höchstens 35 % Deckkraft. Rechts: Loss." : "A neural network moves the upper grid onto the lower one live. Both surfaces are coloured green to red from the start; the closer they get, the firmer they become, each with at most 35% opacity. On the right: loss.") + '</p>' +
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
    var autoRotate = false;
    var hover = null;
    var active = true, ready = false, loadFailed = false, dead = false, done = false, started = false, userGesture = false;
    var timer = 0, fast = false, move = 0, pendingStart = false, firstMotion = false;
    var steps = 0, maxSteps = 800;
    var NET_H = 8, NET_IN = 3, NET_OUT = 5;
    var theta = null, adamM = null, adamV = null, adamT = 0, paramCount = 0, netCenter = [0, 0, 0];
    var gap = null, meanGap = [0, 0, 0], predParams = [0, 0, 0, 0, 0];
    var outlierMask = [], outlierOffset = [];
    var source0 = [], target0 = [], sourceCur = [], targetCur = [], sourceDraw = [];
    var lossHistory = [], loss = NaN, visualLoss = 0, inlierLoss = 0, inlierMaxResidual = 0, meanResidual = 0, minResidual = 0, maxResidual = 1e-4, alignment = 0, heat = 0, meanShift = 0;
    var initialMean = 1, visualGap = 0;
    var perf = { build: 0, start: 0, firstTick: 0, firstTrain: 0, firstMove: 0 };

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

    function viewPoint(p) {
      var x = p[0] - cam[0], y = p[1] - cam[1], z = p[2] - cam[2];
      var cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x1 = x * cyaw - y * syaw;
      var y1 = x * syaw + y * cyaw;
      return [x1, y1 * cp - z * sp, y1 * sp + z * cp];
    }

    function offsetScreenY(p, px) {
      if (!px) return p.slice();
      var sp = Math.sin(pitch), cp = Math.cos(pitch), syaw = Math.sin(yaw), cyaw = Math.cos(yaw);
      var scale = Math.min(size.w * 0.19, size.h * 0.33) * zoom;
      var v = viewPoint(p);
      var k = px * (1 + v[2] * 0.20) / scale;
      return [p[0] + syaw * cp * k, p[1] + cyaw * cp * k, p[2] - sp * k];
    }

    function faceLight(pts, f) {
      var a = viewPoint(pts[f[0]]), b = viewPoint(pts[f[1]]), d = viewPoint(pts[f[3]]);
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      var vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      var nx = uy * vz - uz * vy;
      var ny = uz * vx - ux * vz;
      var nz = ux * vy - uy * vx;
      var len = Math.hypot(nx, ny, nz);
      if (len < 1e-8) return 0.55;
      nx /= len; ny /= len; nz /= len;
      if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
      return clamp(0.5 + 0.5 * (nx * -0.38 + ny * 0.72 + nz * -0.58), 0, 1);
    }

    function shadeHex(hex, amount) {
      var c = V.rgb(hex);
      function channel(v) {
        return Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
      }
      return "rgb(" + channel(c[0]) + "," + channel(c[1]) + "," + channel(c[2]) + ")";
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
      function hx2(v) { var s = Math.round(v).toString(16); return s.length < 2 ? "0" + s : s; }
      return "#" + hx2(A[0] + (B[0] - A[0]) * u) + hx2(A[1] + (B[1] - A[1]) * u) + hx2(A[2] + (B[2] - A[2]) * u);
    }

    function alphaColor(col, a) {
      if (typeof col === "string" && col.indexOf("rgb(") === 0) return col.replace("rgb(", "rgba(").replace(")", "," + a + ")");
      return V.alpha(col, a);
    }

    function differenceColor(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? mixHex("#22c55e", "#eab308", t * 2) : mixHex("#eab308", "#ef4444", (t - 0.5) * 2);
    }

    function surfaceAlpha() {
      var t = clamp((alignment - 0.18) / 0.82, 0, 1);
      t = t * t * (3 - 2 * t);
      return 0.10 + 0.25 * t;
    }

    function traceSurface(ctx, surface, dx, dy) {
      surface.faceList.forEach(function (f) {
        var q = f.map(function (i) { return project(surface.pts[i]); });
        ctx.moveTo(q[0].x + dx, q[0].y + dy);
        ctx.lineTo(q[1].x + dx, q[1].y + dy);
        ctx.lineTo(q[2].x + dx, q[2].y + dy);
        ctx.lineTo(q[3].x + dx, q[3].y + dy);
        ctx.closePath();
      });
    }

    function drawSurfaceShadows(ctx, surfaces) {
      var strength = 0.10 + 0.05 * clamp(alignment, 0, 1);
      surfaces.forEach(function (surface, si) {
        ctx.save();
        if ("filter" in ctx) ctx.filter = "blur(10px)";
        ctx.beginPath();
        traceSurface(ctx, surface, si ? 7 : 6, si ? 11 : 9);
        ctx.fillStyle = V.alpha(C.petrol, strength);
        ctx.fill();
        ctx.restore();
      });
    }

    function drawSurfaceRim(ctx, surface, baseCol) {
      var edgeCount = {};
      surface.faceList.forEach(function (f) {
        for (var k = 0; k < 4; k++) {
          var a = f[k], b = f[(k + 1) % 4];
          var key = Math.min(a, b) + ":" + Math.max(a, b);
          edgeCount[key] = (edgeCount[key] || 0) + 1;
        }
      });
      var projected = surface.pts.map(function (p) { return project(p); });
      ctx.beginPath();
      Object.keys(edgeCount).forEach(function (key) {
        if (edgeCount[key] !== 1) return;
        var parts = key.split(":"), a = projected[+parts[0]], b = projected[+parts[1]];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      });
      ctx.lineJoin = "round";
      ctx.strokeStyle = alphaColor(V.mix(baseCol, C.ink, 0.34), 0.32 + 0.28 * clamp(alignment, 0, 1));
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    function drawSurfaceSheen(ctx, surface) {
      var projected = surface.pts.map(function (p) { return project(p); });
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      projected.forEach(function (q) {
        if (q.x < minX) minX = q.x;
        if (q.x > maxX) maxX = q.x;
        if (q.y < minY) minY = q.y;
        if (q.y > maxY) maxY = q.y;
      });
      if (!isFinite(minX) || maxX - minX < 1) return;
      ctx.save();
      ctx.beginPath();
      traceSurface(ctx, surface, 0, 0);
      ctx.clip();
      var g = ctx.createLinearGradient(minX, minY, maxX, maxY);
      g.addColorStop(0, V.alpha(C.paper, 0.10 + 0.10 * clamp(alignment, 0, 1)));
      g.addColorStop(0.5, V.alpha(C.paper, 0));
      g.addColorStop(1, V.alpha(C.petrol, 0.07 + 0.08 * clamp(alignment, 0, 1)));
      ctx.fillStyle = g;
      ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      ctx.restore();
    }

    function drawSurfaceFills(ctx, surfaces, resNorm) {
      var alpha = surfaceAlpha();
      var all = [];
      surfaces.forEach(function (surface) {
        surface.faceList.forEach(function (f) {
          var q = f.map(function (i) { return project(surface.pts[i]); });
          var res = (resNorm[f[0]] + resNorm[f[1]] + resNorm[f[2]] + resNorm[f[3]]) / 4;
          all.push({
            p: q,
            z: (q[0].z + q[1].z + q[2].z + q[3].z) / 4,
            col: shadeHex(mixHex(differenceColor(res), surface.tint, 0.22 + 0.18 * clamp(alignment, 0, 1)), clamp((faceLight(surface.pts, f) - 0.5) * 0.28, -0.14, 0.14))
          });
        });
      });
      all.sort(function (a, b) { return a.z - b.z; });
      all.forEach(function (f) {
        ctx.fillStyle = alphaColor(f.col, alpha);
        ctx.beginPath();
        ctx.moveTo(f.p[0].x, f.p[0].y);
        ctx.lineTo(f.p[1].x, f.p[1].y);
        ctx.lineTo(f.p[2].x, f.p[2].y);
        ctx.lineTo(f.p[3].x, f.p[3].y);
        ctx.closePath();
        ctx.fill();
      });
    }

    function drawGrid(ctx, pts, faceList, resNorm, baseCol, alphaBase, alphaHeat, dash) {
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
      if (dash) ctx.setLineDash(dash);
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
      if (dash) ctx.setLineDash([]);
    }

    function drawCloud(ctx, pts, resNorm, baseCol, hollow) {
      var projected = pts.map(function (p) { return project(p); });
      var ps = pts.map(function (p, i) { return { i: i, q: projected[i] }; }).sort(function (a, b) { return a.q.z - b.q.z; });
      ps.forEach(function (o) {
        var r = 2.7 + Math.max(0, 1 - (o.q.z + 1) / 2) * 1.3;
        var col = V.mix(baseCol, shadeColor(baseCol, resNorm[o.i]), heat);
        ctx.beginPath();
        ctx.arc(o.q.x, o.q.y, r * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = alphaColor(col, 0.10 + heat * 0.08);
        ctx.fill();
        if (hollow) {
          ctx.beginPath();
          ctx.arc(o.q.x, o.q.y, r + 0.8, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.45;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(o.q.x, o.q.y, r, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = C.paper;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });
      return projected;
    }

    function drawShiftArrows() {
      if (!started || visualGap > 2) return;
      for (var i = 0; i < COUNT; i++) {
        var a = project(sourceDraw[i] || sourceCur[i]), b = project(targetCur[i]);
        if (Math.hypot(a.x - b.x, a.y - b.y) < 3) continue;
        ctx.strokeStyle = V.alpha(C.gold, 0.06);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ANCHORS.forEach(function (idx) {
        var a = project(sourceDraw[idx] || sourceCur[idx]), b = project(targetCur[idx]);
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
      var gapT = clamp((alignment - 0.7) / 0.25, 0, 1);
      gapT = gapT * gapT * (3 - 2 * gapT);
      visualGap = Math.max(12, Math.min(24, size.h * 0.075)) * gapT;
      sourceDraw = sourceCur.map(function (p) { return offsetScreenY(p, visualGap); });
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
      var surfaces = [
        { pts: targetCur, faceList: faces, tint: C.green },
        { pts: sourceDraw, faceList: faces, tint: C.blue }
      ];
      drawSurfaceShadows(ctx, surfaces);
      drawSurfaceFills(ctx, surfaces, resNorm);
      drawSurfaceSheen(ctx, surfaces[0]);
      drawSurfaceSheen(ctx, surfaces[1]);
      drawSurfaceRim(ctx, surfaces[0], C.green);
      drawSurfaceRim(ctx, surfaces[1], C.blue);
      drawGrid(ctx, targetCur, faces, resNorm, C.green, 0.12, 0.16);
      drawGrid(ctx, sourceDraw, faces, resNorm, C.blue, 0.18, 0.22, alignment > 0.35 ? [5, 3] : null);
      drawShiftArrows();
      drawCloud(ctx, targetCur, resNorm, C.green, false);
      drawCloud(ctx, sourceDraw, resNorm, C.blue, true);
      var combined = alignment > 0.72;
      ANCHORS.forEach(function (idx, ai) {
        if (hover && hover.index === idx) return;
        var pair = WORDS[idx];
        if (combined) {
          var a = project(sourceDraw[idx]);
          var b = project(targetCur[idx]);
          V.tokenChip(ctx, pair[0] + " · " + pair[1], (a.x + b.x) / 2, (a.y + b.y) / 2 + (ai % 2 ? 9 : -9), C.gold, C, {
            size: Math.max(10, api.font("canvas-sm") + 1),
            align: "center",
            fill: V.alpha(C.gold, 0.12),
            width: 1.1
          });
        } else {
          drawLabelAt(sourceDraw, idx, pair[0], C.blue, "right", 0.92);
          drawLabelAt(targetCur, idx, pair[1], C.green, "left", 0.92);
        }
      });
      if (hover) {
        var pair = WORDS[hover.index];
        var a = project(sourceDraw[hover.index]), b = project(targetCur[hover.index]);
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
        drawLabelAt(sourceDraw, hover.index, pair[0], C.blue, "right", 1);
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
      if (diffLegend) diffLegend.style.opacity = String(0.35 + 0.65 * clamp(alignment, 0, 1));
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

    function netForward() {
      var h = new Float64Array(NET_H);
      var w1 = 0, b1 = NET_H * NET_IN, w2 = b1 + NET_H, b2 = w2 + NET_OUT * NET_H;
      for (var j = 0; j < NET_H; j++) {
        var s = theta[b1 + j];
        for (var k = 0; k < NET_IN; k++) s += theta[w1 + j * NET_IN + k] * netCenter[k];
        h[j] = Math.tanh(s);
      }
      var out = new Float64Array(NET_OUT);
      for (var m = 0; m < NET_OUT; m++) {
        var v = theta[b2 + m];
        for (var n = 0; n < NET_H; n++) v += theta[w2 + m * NET_H + n] * h[n];
        out[m] = v;
      }
      return out;
    }

    function paramsFromOut(out) {
      return [out[0], out[1], meanGap[0] + out[2], meanGap[1] + out[3], meanGap[2] + out[4]];
    }

    function lossForParams(params) {
      var sum = 0;
      for (var i = 0; i < COUNT; i++) {
        if (outlierMask[i]) continue;
        var p = applyRigid(source0[i], params, 1);
        var t = target0[i];
        var dx = p[0] - t[0], dy = p[1] - t[1], dz = p[2] - t[2];
        sum += dx * dx + dy * dy + dz * dz;
      }
      return sum / (COUNT * 3);
    }

    function netLoss() {
      return lossForParams(paramsFromOut(netForward()));
    }

    function netGradient() {
      var g = new Float64Array(paramCount);
      var eps = 0.0001;
      for (var i = 0; i < paramCount; i++) {
        var old = theta[i];
        theta[i] = old + eps;
        var plus = netLoss();
        theta[i] = old - eps;
        var minus = netLoss();
        theta[i] = old;
        g[i] = (plus - minus) / (2 * eps);
      }
      return g;
    }

    function netTrain() {
      var g = netGradient();
      adamT++;
      var lr = 0.03, beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
      var c1 = 1 - Math.pow(beta1, adamT);
      var c2 = 1 - Math.pow(beta2, adamT);
      for (var i = 0; i < paramCount; i++) {
        adamM[i] = beta1 * adamM[i] + (1 - beta1) * g[i];
        adamV[i] = beta2 * adamV[i] + (1 - beta2) * g[i] * g[i];
        var mh = adamM[i] / c1;
        var vh = adamV[i] / c2;
        theta[i] -= lr * mh / (Math.sqrt(vh) + eps);
      }
    }

    function disposeModel() {
      theta = null;
      adamM = null;
      adamV = null;
      adamT = 0;
      paramCount = 0;
    }

    function predict() {
      if (!theta) return;
      predParams = paramsFromOut(netForward());
      computeCurrent();
    }

    function trainStep() {
      if (!theta || done) return;
      netTrain();
      steps++;
      predict();
      updateMetrics();
      loss = visualLoss;
      lossHistory.push(loss);
      if (lossHistory.length > 240) lossHistory.shift();
      if (steps >= maxSteps || (alignment >= 0.98 && inlierMaxResidual < 0.02 && steps > 18)) done = true;
      updateStatus();
    }

    function buildModel() {
      disposeModel();
      paramCount = NET_H * NET_IN + NET_H + NET_OUT * NET_H + NET_OUT;
      theta = new Float64Array(paramCount);
      adamM = new Float64Array(paramCount);
      adamV = new Float64Array(paramCount);
      adamT = 0;
      for (var i = 0; i < NET_H * NET_IN; i++) theta[i] = (Math.random() * 2 - 1) * 0.6;
      netCenter = centroid(source0);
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
      var tb = performance.now();
      buildModel();
      perf.build = performance.now() - tb;
      ready = true;
      updateStatus();
      draw();
      drawLoss();
      updateAutoButton();
      if (autoRotate) startLoop();
      if (pendingStart) { pendingStart = false; startTraining(); }
    }

    function startTraining() {
      if (dead) return;
      if (!ready) { pendingStart = true; updateStatus(); return; }
      pendingStart = false;
      if (!theta) buildModel();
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
      test(sourceDraw.length ? sourceDraw : sourceCur, "en");
      test(targetCur, "jp");
      return best;
    }

    function markUserGesture() { userGesture = true; }
    document.addEventListener("pointerdown", markUserGesture, true);
    document.addEventListener("keydown", markUserGesture, true);
    document.addEventListener("touchstart", markUserGesture, true);
    document.addEventListener("click", markUserGesture, true);

    function userInitiated() {
      try {
        if (navigator.userActivation && typeof navigator.userActivation.isActive === "boolean") return navigator.userActivation.isActive;
      } catch (e) {}
      return userGesture;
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
      if (!h) return "";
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
      if (document.hidden) stopLoop();
      else if (started || autoRotate) startLoop();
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
      if (!ready) {
        if (!userInitiated()) return false;
        pendingStart = true;
        return true;
      }
      if (!started) {
        if (!userInitiated()) return false;
        startTraining();
        return true;
      }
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
        setAutoRotate(false);
        hover = null; drag = null;
        draw();
        return true;
      }
      stopLoop();
      started = false;
      buildModel();
      resetCamera();
      setAutoRotate(false);
      hover = null; drag = null;
      updateStatus();
      draw();
      drawLoss();
      return true;
    }

    canvas.__lsManifold = {
      pairs: WORDS,
      point: function (side, i) { var pts = side === "jp" ? targetCur : (sourceDraw.length ? sourceDraw : sourceCur); var q = project(pts[i]); return { x: q.x, y: q.y }; },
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
    boot();

    return {
      update: function () {},
      replayable: false,
      next: nextInternal,
      prev: prevInternal,
      hasNext: function () { return ready ? !(done && move >= 1) : true; },
      hasPrev: function () { return !atStartState(); },
      onKey: function (e) { return api.util && api.util.arrowKey ? api.util.arrowKey(e, nextInternal, prevInternal) : false; },
      resize: resize,
      loading: function () { return !ready && !loadFailed; },
      pause: function () { active = false; stopLoop(); },
      resume: function () { active = true; if (started || autoRotate) startLoop(); draw(); },
      destroy: function () {
        dead = true;
        stopLoop();
        document.removeEventListener("visibilitychange", onVisibility);
        document.removeEventListener("pointerdown", markUserGesture, true);
        document.removeEventListener("keydown", markUserGesture, true);
        document.removeEventListener("touchstart", markUserGesture, true);
        document.removeEventListener("click", markUserGesture, true);
        window.removeEventListener("resize", resize);
        disposeModel();
        el.remove();
      }
    };
  }

  core.register("manifold", manifoldScene);
})();
