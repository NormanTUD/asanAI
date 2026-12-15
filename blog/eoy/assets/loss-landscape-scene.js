(function () {
  "use strict";

  function lossLandscapeWorker() {
    "use strict";

    var DATA = {
      xs: [-3, -2, -1, 0, 1, 2, 3],
      ys: [-1.25, -0.72, -0.18, 0.22, 0.58, 1.06, 1.48]
    };

    function loss(a, b) {
      var s = 0;
      for (var i = 0; i < DATA.xs.length; i++) {
        var d = a * DATA.xs[i] + b - DATA.ys[i];
        s += d * d;
      }
      return s / DATA.xs.length;
    }

    function grad(a, b) {
      var ga = 0, gb = 0, n = DATA.xs.length;
      for (var i = 0; i < n; i++) {
        var d = a * DATA.xs[i] + b - DATA.ys[i];
        ga += 2 * d * DATA.xs[i] / n;
        gb += 2 * d / n;
      }
      return { a: ga, b: gb };
    }

    function optimum() {
      var n = DATA.xs.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (var i = 0; i < n; i++) {
        var x = DATA.xs[i], y = DATA.ys[i];
        sx += x; sy += y; sxx += x * x; sxy += x * y;
      }
      var a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
      return { a: a, b: (sy - a * sx) / n };
    }

    function trajectory(opt, lr, startA, startB, steps) {
      var a = startA, b = startB;
      var va = 0, vb = 0, ma = 0, mb = 0, sa = 0, sb = 0;
      var out = [], stable = 0, last = loss(a, b);
      for (var k = 0; k <= steps; k++) {
        var currentLoss = loss(a, b);
        out.push({ a: a, b: b, loss: currentLoss });
        if (k > 0 && Math.abs(currentLoss - last) < 1e-6) stable += 1;
        else stable = 0;
        last = currentLoss;
        if (stable >= 12) break;
        var g = grad(a, b);
        if (opt === "sgd") {
          a -= lr * g.a;
          b -= lr * g.b;
        } else if (opt === "momentum") {
          va = 0.9 * va - lr * g.a;
          vb = 0.9 * vb - lr * g.b;
          a += va;
          b += vb;
        } else {
          ma = 0.9 * ma + 0.1 * g.a;
          mb = 0.9 * mb + 0.1 * g.b;
          sa = 0.999 * sa + 0.001 * g.a * g.a;
          sb = 0.999 * sb + 0.001 * g.b * g.b;
          var mha = ma / (1 - Math.pow(0.9, k + 1));
          var mhb = mb / (1 - Math.pow(0.9, k + 1));
          var vha = sa / (1 - Math.pow(0.999, k + 1));
          var vhb = sb / (1 - Math.pow(0.999, k + 1));
          a -= lr * 1.8 * mha / (Math.sqrt(vha) + 1e-8);
          b -= lr * 1.8 * mhb / (Math.sqrt(vhb) + 1e-8);
        }
      }
      return out;
    }

    function surface(n, a0, a1, b0, b1) {
      var z = [];
      for (var i = 0; i < n; i++) {
        var row = [], b = b0 + (b1 - b0) * i / (n - 1);
        for (var j = 0; j < n; j++) {
          var a = a0 + (a1 - a0) * j / (n - 1);
          row.push(loss(a, b));
        }
        z.push(row);
      }
      return z;
    }

    self.onmessage = function (e) {
      if (!e.data || e.data.cmd !== "train") return;
      if (e.data.points && e.data.points.length) {
        DATA = {
          xs: e.data.points.map(function (p) { return p.x; }),
          ys: e.data.points.map(function (p) { return p.y; })
        };
      }
      var lr = Math.max(0.01, Math.min(0.3, Number(e.data.lr) || 0.08));
      var startA = -2.10, startB = -2.10, steps = 900;
      var sgd = trajectory("sgd", lr, startA, startB, steps);
      var adam = trajectory("adam", lr, startA, startB, steps);
      var momentum = trajectory("momentum", lr, startA, startB, steps);
      var opt = optimum();
      var range = { a0: -2.8, a1: 2.8, b0: -2.2, b1: 2.2 };
      range.a0 = Math.min(range.a0, opt.a - 0.4);
      range.a1 = Math.max(range.a1, opt.a + 0.4);
      range.b0 = Math.min(range.b0, opt.b - 0.4);
      range.b1 = Math.max(range.b1, opt.b + 0.4);
      [sgd, adam, momentum].forEach(function (tr) {
        tr.forEach(function (p) {
          range.a0 = Math.min(range.a0, p.a - 0.35);
          range.a1 = Math.max(range.a1, p.a + 0.35);
          range.b0 = Math.min(range.b0, p.b - 0.35);
          range.b1 = Math.max(range.b1, p.b + 0.35);
        });
      });
      var z = surface(25, range.a0, range.a1, range.b0, range.b1);
      self.postMessage({
        lr: lr,
        examples: DATA,
        optimum: opt,
        range: range,
        z: z,
        trajectories: { sgd: sgd, adam: adam, momentum: momentum }
      });
    };
  }

  window.LossLandscapeScene = function (root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-loss-scene";
    el.innerHTML =
      '<div class="ls-loss-stage"><canvas class="ls-canvas" role="img"></canvas><div class="ls-loss-loader" role="status"><span class="ls-spinner" aria-hidden="true"></span><span>' + (DE ? "Loss-Fläche wird berechnet …" : "Computing the loss surface …") + '</span></div></div>' +
      '<div class="ls-loss-side"><div class="ls-loss-data-wrap"><div class="ls-loss-data-title">' + (DE ? "Daten + aktuelle Gerade · hover für x, y, f(x)" : "data + current line · hover for x, y, f(x)") + '</div><canvas class="ls-loss-data"></canvas></div><div class="ls-loss-examples"><div class="ls-loss-side-title">' + (DE ? "Ausgewähltes Beispiel" : "Selected example") + '</div><div class="ls-loss-table" aria-live="polite"></div></div><div class="ls-loss-status" aria-live="polite"></div></div>' +
      '<div class="ls-loss-formula"></div>' +
      '<div class="ls-loss-controls">' +
        '<div class="ls-loss-opts" role="group" aria-label="' + (DE ? "Optimierer" : "Optimizer") + '"><button type="button" class="ls-chip is-on" data-opt="sgd">SGD</button><button type="button" class="ls-chip" data-opt="adam">Adam</button><button type="button" class="ls-chip" data-opt="momentum">Momentum</button></div>' +
        '<label class="ls-range">' + (DE ? "Lernrate" : "Learning rate") + ' <input type="range" class="ls-loss-lr" min="0.01" max="0.25" step="0.01" value="0.08"><output>0.08</output></label>' +
        '<button type="button" class="ls-btn ls-btn--primary ls-btn--tiny ls-loss-train">' + (DE ? "Training starten" : "Start training") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-loss-pause">' + (DE ? "Pause" : "Pause") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-loss-reset">' + (DE ? "Zurücksetzen" : "Reset") + '</button>' +
      '</div>' +
      '<div class="ls-loss-readout" aria-live="polite"></div>';
    root.appendChild(el);
    var stage = el.querySelector(".ls-loss-stage");
    var loaderEl = el.querySelector(".ls-loss-loader");
    var canvas = el.querySelector("canvas");
    var dataCanvas = el.querySelector(".ls-loss-data");
    var tableEl = el.querySelector(".ls-loss-table");
    var formulaEl = el.querySelector(".ls-loss-formula");
    var statusEl = el.querySelector(".ls-loss-status");
    var readout = el.querySelector(".ls-loss-readout");
    var lrEl = el.querySelector(".ls-loss-lr");
    var lrOut = lrEl.nextElementSibling;
    var trainBtn = el.querySelector(".ls-loss-train");
    var pauseBtn = el.querySelector(".ls-loss-pause");
    var resetBtn = el.querySelector(".ls-loss-reset");
    var optEls = el.querySelectorAll("[data-opt]");
    var C = api.colors();
    var optOrder = ["sgd", "adam", "momentum"];
    var data = null, worker = null, workerUrl = null, workerFailed = false;
    var optimizer = "sgd", step = 0, playing = false, finished = false, visible = true, started = false, timer = 0, formulaKey = "";
    var selectedExample = 0;
    var yaw = 5.021592653589794, pitch = 1.234, zoom = 1, drag = null;
    function lossCamera(next) {
      if (next && typeof next === "object") {
        if (isFinite(next.yaw)) yaw = next.yaw;
        if (isFinite(next.pitch)) pitch = Math.max(0.25, Math.min(1.3, next.pitch));
        if (isFinite(next.zoom)) zoom = Math.max(0.6, Math.min(2.2, next.zoom));
        if (data) draw();
      }
      var state = { yaw: yaw, pitch: pitch, zoom: zoom };
      if (window.console && console.log) {
        console.log("[loss camera] yaw=" + state.yaw.toFixed(3) + " pitch=" + state.pitch.toFixed(3) + " zoom=" + state.zoom.toFixed(3));
        console.log("window.lossCamera(" + JSON.stringify(state) + ")");
      }
      return state;
    }
    window.lossCamera = lossCamera;
    var size = null, minL = 0, maxL = 1;

    function mix(a, b, t) {
      function rgb(h) { h = h.replace("#", ""); return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)]; }
      var A = rgb(a), B = rgb(b);
      return "rgb(" + Math.round(A[0] + (B[0]-A[0])*t) + "," + Math.round(A[1] + (B[1]-A[1])*t) + "," + Math.round(A[2] + (B[2]-A[2])*t) + ")";
    }
    function lossColor(t) {
      t = Math.max(0, Math.min(1, t));
      if (t <= 0.10) return C.green;
      if (t < 0.55) return mix(C.green, C.gold, (t - 0.10) / 0.45);
      return mix(C.gold, "#c95656", (t - 0.55) / 0.45);
    }
    function optColor(name) { return name === "adam" ? C.gold : name === "momentum" ? C.lime : C.blue; }
    function trajectory() { return data && data.trajectories ? data.trajectories[optimizer] : []; }
    function current() { var tr = trajectory(); return tr[Math.min(step, tr.length - 1)]; }
    function project(a, b, L) {
      var r = data.range;
      var x = (a - r.a0) / (r.a1 - r.a0) - 0.5;
      var y = (b - r.b0) / (r.b1 - r.b0) - 0.5;
      var z = (L - minL) / Math.max(1e-9, maxL - minL);
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x1 = x * cy - y * sy;
      var y1 = x * sy + y * cy;
      var y2 = y1 * cp + z * 0.9 * sp;
      var z2 = -y1 * sp + z * 0.9 * cp;
      var s = Math.min(size.w * 0.42, size.h * 0.44) * zoom / (1 + z2 * 0.18);
      return { x: size.w * 0.5 + x1 * s, y: size.h * 0.56 - y2 * s, z: z2 };
    }
    function projectSafe(a, b, L) {
      var p = project(a, b, L);
      p.x = Math.max(18, Math.min(size.w - 18, p.x));
      p.y = Math.max(24, Math.min(size.h - 28, p.y));
      return p;
    }
    function drawExamples() {
      if (!data) { tableEl.innerHTML = '<span>' + (DE ? "Lade Beispiele …" : "Loading examples …") + '</span>'; return; }
      var cur = current() || { a: 0, b: 0 };
      var i = Math.max(0, Math.min(data.examples.xs.length - 1, selectedExample));
      var x = data.examples.xs[i], y = data.examples.ys[i], yhat = cur.a * x + cur.b;
      tableEl.innerHTML = '<span class="ls-loss-example"><b>x</b><strong>' + x.toFixed(3) + '</strong></span>' +
        '<span class="ls-loss-example"><b>y</b><strong>' + y.toFixed(2) + '</strong></span>' +
        '<span class="ls-loss-example"><b>f(x)</b><strong>' + yhat.toFixed(2) + '</strong></span>' +
        '<small class="ls-loss-example-note">' + (DE ? "Beispiel " : "example ") + (i + 1) + ' / ' + data.examples.xs.length + ' · f(x) = w x + b</small>';
    }
    function drawData() {
      if (!data || !dataCanvas) return;
      var ds = api.fit(dataCanvas, dataCanvas.parentNode);
      if (!ds) return;
      var c = ds.ctx, w = ds.w, h = ds.h, pad = 8;
      c.clearRect(0, 0, w, h);
      c.fillStyle = C.paper; c.fillRect(0, 0, w, h);
      var xs = data.examples.xs, ys = data.examples.ys;
      var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      function X(x) { return pad + (x - minX) / (maxX - minX) * (w - 2 * pad); }
      function Y(y) { return h - pad - (y - minY) / (maxY - minY) * (h - 2 * pad); }
      c.strokeStyle = C.line; c.beginPath(); c.moveTo(pad, h - pad); c.lineTo(w - pad, h - pad); c.stroke();
      var cur = current();
      if (cur) {
        c.strokeStyle = C.blue; c.lineWidth = 2.6; c.beginPath();
        c.moveTo(X(minX), Y(cur.a * minX + cur.b)); c.lineTo(X(maxX), Y(cur.a * maxX + cur.b)); c.stroke();
        var i = Math.max(0, Math.min(xs.length - 1, selectedExample));
        var px = X(xs[i]), py = Y(ys[i]), ph = Y(cur.a * xs[i] + cur.b);
        c.save(); c.setLineDash([3, 3]); c.strokeStyle = C.gold; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px, ph); c.stroke(); c.restore();
        c.beginPath(); c.arc(px, py, 5.5, 0, Math.PI * 2); c.fillStyle = C.gold; c.fill();
        c.strokeStyle = C.paper; c.lineWidth = 2; c.stroke();
        c.beginPath(); c.arc(px, ph, 4.5, 0, Math.PI * 2); c.fillStyle = C.green; c.fill();
        c.strokeStyle = C.paper; c.lineWidth = 1.8; c.stroke();
      }
      xs.forEach(function (x, i) {
        if (i === selectedExample) return;
        c.beginPath(); c.arc(X(x), Y(ys[i]), 2.6, 0, Math.PI * 2); c.fillStyle = C.green; c.fill();
      });
    }
    function renderFormula() {
      if (!formulaEl || !data) return;
      var cur = current();
      if (!cur) return;
      var key = optimizer + "|" + step + "|" + cur.a.toFixed(4) + "|" + cur.b.toFixed(4);
      if (key === formulaKey) return;
      formulaKey = key;
      var wLabel = cur.a.toFixed(3), bLabel = cur.b.toFixed(3);
      var tex = '\\underbrace{\\hat y}_{\\text{' + (DE ? 'Ausgabe' : 'output') + '}} = \\underbrace{' + wLabel + 'x + ' + bLabel + '}_{\\text{' + (DE ? 'lineares Modell' : 'linear model') + '}}' +
        '\\qquad \\underbrace{L(w,b)}_{\\text{' + (DE ? 'Fehler' : 'loss') + '}} = \\underbrace{\\frac{1}{n}\\sum_i(\\hat y_i-y_i)^2}_{\\text{MSE}} = ' + cur.loss.toFixed(4);
      formulaEl.innerHTML = '<div class="ls-math" data-tex="' + api.esc(tex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(tex) + '</code></div>';
      if (api.typeset) { try { api.typeset(formulaEl); } catch (e) {} }
    }
    function draw() {
      if (!size || !data) return;
      var ctx = size.ctx, w = size.w, h = size.h;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = C.paper; ctx.fillRect(0, 0, w, h);
      var n = data.z.length;
      minL = Infinity; maxL = -Infinity;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { minL = Math.min(minL, data.z[i][j]); maxL = Math.max(maxL, data.z[i][j]); }
      var cells = [];
      for (var i2 = 0; i2 < n - 1; i2++) for (var j2 = 0; j2 < n - 1; j2++) {
        var a0 = data.range.a0 + (data.range.a1 - data.range.a0) * j2 / (n - 1);
        var a1 = data.range.a0 + (data.range.a1 - data.range.a0) * (j2 + 1) / (n - 1);
        var b0 = data.range.b0 + (data.range.b1 - data.range.b0) * i2 / (n - 1);
        var b1 = data.range.b0 + (data.range.b1 - data.range.b0) * (i2 + 1) / (n - 1);
        var p0 = project(a0, b0, data.z[i2][j2]), p1 = project(a1, b0, data.z[i2][j2 + 1]);
        var p2 = project(a1, b1, data.z[i2 + 1][j2 + 1]), p3 = project(a0, b1, data.z[i2 + 1][j2]);
        cells.push({ p: [p0, p1, p2, p3], z: (p0.z + p1.z + p2.z + p3.z) / 4, l: (data.z[i2][j2] + data.z[i2][j2 + 1] + data.z[i2 + 1][j2 + 1] + data.z[i2 + 1][j2]) / 4 });
      }
      cells.sort(function (a, b) { return a.z - b.z; });
      cells.forEach(function (c) {
        var t = (c.l - minL) / Math.max(1e-9, maxL - minL);
        ctx.fillStyle = lossColor(t); ctx.globalAlpha = 0.94;
        ctx.beginPath(); ctx.moveTo(c.p[0].x, c.p[0].y); ctx.lineTo(c.p[1].x, c.p[1].y); ctx.lineTo(c.p[2].x, c.p[2].y); ctx.lineTo(c.p[3].x, c.p[3].y); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.14; ctx.strokeStyle = C.paper; ctx.lineWidth = 0.6; ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(8, 30, w - 16, h - 58);
      ctx.clip();
      optOrder.forEach(function (name) {
        if (name === optimizer) return;
        var tr = data.trajectories[name] || [];
        if (tr.length < 2) return;
        ctx.beginPath(); tr.forEach(function (p, k) { var q = projectSafe(p.a, p.b, p.loss); if (k === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
        ctx.strokeStyle = optColor(name); ctx.globalAlpha = 0.18; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.globalAlpha = 1;
      var tr = trajectory();
      if (tr.length > 1) {
        ctx.beginPath(); for (var s = 0; s <= Math.min(step, tr.length - 1); s++) { var q = projectSafe(tr[s].a, tr[s].b, tr[s].loss); if (s === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); }
        ctx.strokeStyle = optColor(optimizer); ctx.lineWidth = 2.8; ctx.stroke();
      }
      var cur = current();
      if (cur) {
        var bp = projectSafe(cur.a, cur.b, cur.loss);
        ctx.beginPath(); ctx.arc(bp.x, bp.y + 5, 10, 0, Math.PI * 2); ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.fill();
        ctx.beginPath(); ctx.arc(bp.x, bp.y, 8, 0, Math.PI * 2); ctx.fillStyle = optColor(optimizer); ctx.fill(); ctx.strokeStyle = C.paper; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = '700 ' + api.font("canvas-sm") + 'px "Open Sans", sans-serif'; ctx.textAlign = "left";
        ctx.fillText(optimizer.toUpperCase() + " · L " + cur.loss.toFixed(4), bp.x + 12, bp.y - 10);
      }
      ctx.restore();
      var o = project(data.range.a0, data.range.b0, minL), ea = project(data.range.a1, data.range.b0, minL), eb = project(data.range.a0, data.range.b1, minL);
      ctx.strokeStyle = C.petrol; ctx.globalAlpha = .7; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(ea.x, ea.y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(eb.x, eb.y); ctx.stroke();
      ctx.fillStyle = C.petrol; ctx.font = '600 ' + api.font("canvas-sm") + 'px "Open Sans", sans-serif';
      ctx.fillText("w", ea.x + 4, ea.y); ctx.fillText("b", eb.x + 4, eb.y);
      ctx.fillStyle = C.muted; ctx.textAlign = "left"; ctx.fillText(DE ? "Loss" : "loss", 18, 20);
      ctx.fillStyle = C.green; ctx.fillRect(18, 27, 8, 8);
      ctx.fillStyle = C.muted; ctx.fillText(DE ? "niedrig" : "low", 30, 35);
      ctx.fillStyle = "#c95656"; ctx.fillRect(78, 27, 8, 8);
      ctx.fillStyle = C.muted; ctx.fillText(DE ? "hoch" : "high", 90, 35);
      ctx.textAlign = "right"; ctx.fillText(DE ? "Ziehen: drehen · Rad: zoomen" : "drag: rotate · wheel: zoom", size.w - 18, 20);
      updateReadout(); drawExamples(); drawData(); renderFormula();
    }
    function updateReadout() {
      if (!data) { readout.innerHTML = '<span>' + (DE ? "Training wird vorbereitet …" : "Preparing training …") + '</span>'; return; }
      var cur = current() || { a: 0, b: 0, loss: 0 };
      readout.innerHTML = '<span><b>w</b> ' + cur.a.toFixed(3) + '</span><span><b>b</b> ' + cur.b.toFixed(3) + '</span><span><b>Loss</b> ' + cur.loss.toFixed(4) + '</span><span><b>' + (DE ? "Optimierer" : "optimizer") + '</b> ' + optimizer.toUpperCase() + '</span><span><b>' + (DE ? "Schritt" : "step") + '</b> ' + step + ' / ' + (trajectory().length - 1) + '</span>';
    }
    function setStatus(text) { statusEl.textContent = text; }
    function setOpt(name) {
      optimizer = name; step = 0; started = false; finished = false;
      optEls.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-opt") === name); });
      formulaKey = ""; draw();
    }
    function startWorker(keepOptimizer) {
      var keep = keepOptimizer ? optimizer : "sgd";
      if (worker) { worker.terminate(); worker = null; }
      if (workerUrl) { URL.revokeObjectURL(workerUrl); workerUrl = null; }
      data = null; workerFailed = false; step = 0; playing = false; finished = false; started = false; clearTimeout(timer); timer = 0;
      if (loaderEl) loaderEl.hidden = false;
      setStatus(DE ? "Berechne die Loss-Fläche …" : "Computing the loss surface …");
      readout.innerHTML = '<span>' + (DE ? "Die Fläche wird im Hintergrund berechnet." : "The surface is computed in the background.") + '</span>';
      var workerSource = "(" + lossLandscapeWorker.toString() + ")();";
      workerUrl = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
      worker = new Worker(workerUrl);
      worker.onmessage = function (e) {
        data = e.data;
        started = false;
        finished = false;
        if (loaderEl) loaderEl.hidden = true;
        setStatus(DE ? "Bereit · Weiter startet " + keep.toUpperCase() + "." : "Ready · Next starts " + keep.toUpperCase() + ".");
        setOpt(keep);
        draw();
      };
      worker.onerror = function () { workerFailed = true; if (loaderEl) loaderEl.hidden = true; setStatus(DE ? "Worker-Fehler" : "Worker error"); };
      worker.postMessage({
        cmd: "train",
        lr: parseFloat(lrEl.value) || 0.08,
        points: (window.TM_SINUS_DATA && window.TM_SINUS_DATA.points) || []
      });
    }
    function tick() {
      if (!playing || !data) return;
      var tr = trajectory();
      if (step < tr.length - 1) { step++; draw(); timer = setTimeout(tick, 40); return; }
      playing = false;
      started = true;
      finished = optimizer === "momentum";
      var oi = optOrder.indexOf(optimizer);
      var nextName = oi < optOrder.length - 1 ? optOrder[oi + 1].toUpperCase() : null;
      setStatus(finished
        ? (DE ? "Fertig · SGD, Adam und Momentum." : "Done · SGD, Adam and Momentum.")
        : (DE ? optimizer.toUpperCase() + " fertig · Weiter für " + nextName + "." : optimizer.toUpperCase() + " done · Next for " + nextName + "."));
      pauseBtn.textContent = DE ? "Nochmal" : "Again";
    }
    function startTraining(restart) {
      if (!data) { startWorker(); return; }
      var tr = trajectory();
      if (restart || !started || finished || step >= tr.length - 1) {
        step = 0;
        formulaKey = "";
      }
      playing = true; finished = false; started = true; clearTimeout(timer); timer = 0;
      optEls.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-opt") === optimizer); });
      setStatus(DE ? "Training läuft: " + optimizer.toUpperCase() + "." : "Training: " + optimizer.toUpperCase() + ".");
      pauseBtn.textContent = DE ? "Pause" : "Pause";
      draw(); timer = setTimeout(tick, 140);
    }
    function pause() { playing = false; clearTimeout(timer); timer = 0; pauseBtn.textContent = DE ? "Weiter" : "Resume"; }
    function resumeTraining() {
      if (!data) { startWorker(); return; }
      if (finished || step >= trajectory().length - 1) { startTraining(true); return; }
      playing = true; clearTimeout(timer); timer = 0;
      pauseBtn.textContent = DE ? "Pause" : "Pause";
      timer = setTimeout(tick, 120);
    }
    function reset() {
      playing = false; finished = false; started = false; clearTimeout(timer); timer = 0;
      step = 0; formulaKey = "";
      optEls.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-opt") === optimizer); });
      pauseBtn.textContent = DE ? "Pause" : "Pause";
      setStatus(DE ? "Bereit · " + optimizer.toUpperCase() + " zurückgesetzt." : "Ready · " + optimizer.toUpperCase() + " reset.");
      if (data) draw();
    }
    trainBtn.addEventListener("click", function () { startTraining(false); });
    pauseBtn.addEventListener("click", function () {
      if (playing) { pause(); return; }
      if (!data) { startWorker(); return; }
      if (step >= trajectory().length - 1) { startTraining(true); return; }
      playing = true;
      pauseBtn.textContent = DE ? "Pause" : "Pause";
      timer = setTimeout(tick, 160);
    });
    resetBtn.addEventListener("click", reset);
    optEls.forEach(function (b) { b.addEventListener("click", function () { if (!data) return; pause(); setOpt(b.getAttribute("data-opt")); }); });
    var lrTimer = 0;
    lrEl.addEventListener("input", function () {
      lrOut.textContent = (parseFloat(lrEl.value) || 0.08).toFixed(2);
      clearTimeout(lrTimer);
      lrTimer = setTimeout(function () { startWorker(true); }, 260);
    });
    canvas.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY }; });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      yaw += (e.clientX - drag.x) * 0.008;
      pitch = Math.max(0.25, Math.min(1.3, pitch + (e.clientY - drag.y) * 0.006));
      drag.x = e.clientX; drag.y = e.clientY; draw();
    });
    window.addEventListener("pointerup", function () { drag = null; });
    canvas.addEventListener("wheel", function (e) {
      if (!data) return;
      e.preventDefault();
      zoom = Math.max(0.6, Math.min(2.2, zoom * Math.exp(-e.deltaY * 0.0012)));
      draw();
    }, { passive: false });
    if (dataCanvas) {
      dataCanvas.addEventListener("pointermove", function (e) {
        if (!data) return;
        var r = dataCanvas.getBoundingClientRect();
        var w = r.width, pad = 8;
        var xs = data.examples.xs;
        var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
        var mx = e.clientX - r.left;
        var best = selectedExample, bd = Infinity;
        xs.forEach(function (x, i) {
          var px = pad + (x - minX) / (maxX - minX) * (w - 2 * pad);
          var d = Math.abs(px - mx);
          if (d < bd) { bd = d; best = i; }
        });
        if (best !== selectedExample) { selectedExample = best; drawData(); drawExamples(); }
      });
    }
    if (window.LearnSysDemoCore && dataCanvas) {
      window.LearnSysDemoCore.canvasTip(dataCanvas, function (mx) {
        if (!data) return "";
        var r = dataCanvas.getBoundingClientRect();
        var w = r.width, pad = 8;
        var xs = data.examples.xs, ys = data.examples.ys;
        var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
        var best = -1, bd = Infinity;
        xs.forEach(function (x, i) {
          var px = pad + (x - minX) / (maxX - minX) * (w - 2 * pad);
          var d = Math.abs(px - mx);
          if (d < bd) { bd = d; best = i; }
        });
        if (best < 0) return DE ? "Datenpunkte und aktuelle Gerade: Fahre über Punkte oder Gerade für x, y und f(x)." : "Data points and current line: hover points or the line for x, y, and f(x).";
        var cur = current() || { a: 0, b: 0 };
        var xv = xs[best], yv = ys[best], yhat = cur.a * xv + cur.b;
        return (DE ? "Beispiel " : "Example ") + (best + 1) + ": x = " + xv.toFixed(2) + ", y = " + yv.toFixed(2) + ", f(x) = " + yhat.toFixed(2) + ". Fehler " + (yhat - yv).toFixed(2) + ". Klicken wählt das Beispiel.";
      });
    }
    function resize() { size = api.fit(canvas, stage); if (data) draw(); else drawData(); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) { return en.isIntersecting; });
        if (!visible) { pause(); return; }
        if (data) draw();
      }, { threshold: 0.05 }).observe(stage);
    }
    window.addEventListener("resize", resize);
    window.addEventListener("tm:theme", function () { C = api.colors(); if (data) draw(); });
    resize(); startWorker();
    return {
      update: function () {},
      busy: function () { return !data && !workerFailed; },
      finish: function () { if (!data) { /* loading: keep the reader here */ } },
      next: function () {
        if (!data) { startWorker(); return true; }
        if (playing) {
          pause();
          if (optimizer === "momentum") return false;
          var oi = optOrder.indexOf(optimizer);
          setOpt(optOrder[oi + 1]);
          startTraining(true);
          return true;
        }
        if (!started) { startTraining(true); return true; }
        if (optimizer === "momentum" && step >= trajectory().length - 1) return false;
        var ci = optOrder.indexOf(optimizer);
        if (ci < optOrder.length - 1) {
          setOpt(optOrder[ci + 1]);
          startTraining(true);
          return true;
        }
        return false;
      },
      prev: function () { return false; },
      hasNext: function () {
        if (!data) return true;
        if (playing) return optimizer !== "momentum";
        if (!started) return true;
        if (optimizer === "momentum" && step >= trajectory().length - 1) return false;
        return optOrder.indexOf(optimizer) < optOrder.length - 1;
      },
      hasPrev: function () { return false; },
      pause: pause,
      resume: function () { visible = true; if (data) draw(); },
      resize: resize,
      destroy: function () {
        playing = false;
        clearTimeout(timer);
        if (worker) worker.terminate();
        worker = null;
        if (window.lossCamera === lossCamera) { try { delete window.lossCamera; } catch (e) { window.lossCamera = null; } }
        window.removeEventListener("resize", resize);
        el.remove();
      }
    };
  };
})();
