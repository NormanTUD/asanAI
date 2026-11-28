(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  var SURF_N = 19;
  var TRAIN_N = 11;
  var BATCH = 32;
  var ROW_N = 9;
  var ROW_X_N = 41;

  function waitTf(asset) {
    if (window.tf) return window.tf.ready ? window.tf.ready().then(function () { return window.tf; }) : Promise.resolve(window.tf);
    if (window.__deep3dTfPromise) return window.__deep3dTfPromise;
    window.__deep3dTfPromise = new Promise(function (resolve, reject) {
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
    window.__deep3dTfPromise.catch(function () { window.__deep3dTfPromise = null; });
    return window.__deep3dTfPromise;
  }

  function mix(a, b, t) {
    function rgb(h) { h = String(h).replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var A = rgb(a), B = rgb(b);
    t = Math.max(0, Math.min(1, t));
    return "rgb(" + Math.round(A[0] + (B[0] - A[0]) * t) + "," + Math.round(A[1] + (B[1] - A[1]) * t) + "," + Math.round(A[2] + (B[2] - A[2]) * t) + ")";
  }

  function fitCached(cv, host) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var r = (host || cv).getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var h = Math.max(1, Math.round(r.height));
    if (cv._w !== w || cv._h !== h || cv._dpr !== dpr) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv._w = w; cv._h = h; cv._dpr = dpr;
    }
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx };
  }

  function targetFn(x, y) {
    return 0.45 * Math.sin(2.6 * x) * Math.cos(2.2 * y) + 0.28 * Math.cos(3.2 * (x - y)) - 0.04;
  }

  function deep3dScene(root, api) {
    var DE = api.lang === "de";
    function L(de, en) { return DE ? de : en; }
    var el = document.createElement("div");
    el.className = "ls-d3";
    el.innerHTML =
      '<div class="ls-d3-stage">' +
        '<canvas class="ls-d3-canvas" role="img" aria-label="' + L("3D-Landschaft: zwei Eingaben, eine gelernte Fläche und die versteckten Neuronen.", "3D landscape: two inputs, a learned surface, and the hidden neurons.") + '"></canvas>' +
      '</div>' +
      '<aside class="ls-d3-side">' +
        '<button type="button" class="ls-d3-formula-teaser" aria-label="' + L("Volle Formeln ansehen", "View full formulas") + '">' +
          '<canvas class="ls-d3-formula-canvas" aria-hidden="true"></canvas>' +
          '<span class="ls-d3-formula-teaser-label">' + L("Formeln ansehen", "View formulas") + '<small>' + L("Heatmaps · 2 Zahlen + Heatmap", "Heatmaps · 2 numbers + heatmap") + '</small></span>' +
        '</button>' +
        '<div class="ls-d3-net"><canvas class="ls-d3-net-canvas" role="img" aria-label="' + L("Netzwerk mit zwei Eingaben, zwei versteckten Schichten und einer Ausgabe. Blau ist hohe Aktivierung, Gold niedrige.", "Network with two inputs, two hidden layers, and one output. Blue is high activation, gold is low.") + '"></canvas></div>' +
        '<div class="ls-d3-loss"><canvas class="ls-d3-loss-canvas" role="img" aria-label="' + L("Loss-Plot mit beschrifteten Achsen. Fahre darüber für genaue Werte.", "Loss plot with labelled axes. Hover for exact values.") + '"></canvas><div class="ls-d3-loss-tip">' + L("Fahre über den Plot für Werte", "Hover the plot for values") + '</div></div>' +
        '<div class="ls-d3-readout"></div>' +
      '</aside>' +
      '<div class="ls-d3-controls">' +
        '<button type="button" class="ls-btn ls-btn--primary ls-btn--tiny ls-d3-toggle">' + L("Training pausieren", "Pause training") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-d3-autorotate">' + L("Auto-Drehung: an", "Auto-rotate: on") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-d3-rotate">' + L("Drehen & trainieren", "Rotate & train") + '</button>' +
        '<label class="ls-d3-rowx" hidden>x <input type="range" class="ls-d3-rowx-input" min="-1" max="1" step="0.01" value="0"><output class="ls-d3-rowx-out">0,00</output></label>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-d3-reset">' + L("Neu starten", "Restart") + '</button>' +
        '<span class="ls-d3-status" aria-live="polite">' + L("Netz wird vorbereitet …", "Preparing network …") + '</span>' +
      '</div>' +
      '<details class="ls-d3-hyper">' +
        '<summary>' + L("Hyperparameter (optional)", "Hyperparameters (optional)") + '</summary>' +
        '<div class="ls-d3-hyper-body">' +
          '<label>' + L("Lernrate", "Learning rate") + ' <input type="range" class="ls-d3-lr" min="0.001" max="0.08" step="0.001" value="0.02"><output class="ls-d3-lr-out">0,020</output></label>' +
          '<label>' + L("Neuronen 1", "Neurons 1") + ' <input type="range" class="ls-d3-h1" min="2" max="16" step="1" value="8"><output class="ls-d3-h1-out">8</output></label>' +
          '<label>' + L("Neuronen 2", "Neurons 2") + ' <input type="range" class="ls-d3-h2" min="2" max="16" step="1" value="8"><output class="ls-d3-h2-out">8</output></label>' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-d3-apply">' + L("Übernehmen & neu starten", "Apply & restart") + '</button>' +
        '</div>' +
      '</details>' +
      '<div class="ls-d3-formula-modal" hidden>' +
        '<div class="ls-d3-formula-modal-panel" role="dialog" aria-modal="true" aria-label="' + L("Formeln", "Formulas") + '">' +
          '<div class="ls-d3-formula-modal-head"><b>' + L("Formeln · die drei Layer live", "Formulas · the three layers live") + '</b><span class="ls-d3-formula-actions"><button type="button" class="ls-btn ls-btn--tiny ls-d3-formula-restart">' + L("Training neu starten", "Restart training") + '</button><button type="button" class="ls-d3-formula-close" aria-label="' + L("Schließen", "Close") + '">×</button></span></div>' +
          '<div class="ls-d3-formula-math"></div>' +
          '<div class="ls-d3-formula-caption"></div>' +
        '</div>' +
      '</div>';
    root.appendChild(el);

    var stage = el.querySelector(".ls-d3-stage");
    var canvas = el.querySelector(".ls-d3-canvas");
    var netCanvas = el.querySelector(".ls-d3-net-canvas");
    var readout = el.querySelector(".ls-d3-readout");
    var statusEl = el.querySelector(".ls-d3-status");
    var toggleBtn = el.querySelector(".ls-d3-toggle");
    var resetBtn = el.querySelector(".ls-d3-reset");
    var autoBtn = el.querySelector(".ls-d3-autorotate");
    var rotateBtn = el.querySelector(".ls-d3-rotate");
    var rowXControl = el.querySelector(".ls-d3-rowx");
    var rowXInput = el.querySelector(".ls-d3-rowx-input");
    var rowXOut = el.querySelector(".ls-d3-rowx-out");
    var applyBtn = el.querySelector(".ls-d3-apply");
    var lrInput = el.querySelector(".ls-d3-lr");
    var lrOut = el.querySelector(".ls-d3-lr-out");
    var h1Input = el.querySelector(".ls-d3-h1");
    var h1Out = el.querySelector(".ls-d3-h1-out");
    var h2Input = el.querySelector(".ls-d3-h2");
    var h2Out = el.querySelector(".ls-d3-h2-out");
    var formulaMath = el.querySelector(".ls-d3-formula-math");
    var formulaCaption = el.querySelector(".ls-d3-formula-caption");
    var formulaTeaser = el.querySelector(".ls-d3-formula-teaser");
    var formulaCanvas = el.querySelector(".ls-d3-formula-canvas");
    var formulaTeaserSmall = el.querySelector(".ls-d3-formula-teaser-label small");
    var formulaModal = el.querySelector(".ls-d3-formula-modal");
    var formulaClose = el.querySelector(".ls-d3-formula-close");
    var formulaRestart = el.querySelector(".ls-d3-formula-restart");
    var lossCanvas = el.querySelector(".ls-d3-loss-canvas");
    var lossTip = el.querySelector(".ls-d3-loss-tip");
    var C = api.colors();
    var DE_NUM = function (v, d) { var s = Number(v).toFixed(d == null ? 2 : d); return DE ? s.replace(".", ",") : s; };

    var rowYVals = [];
    for (var ry = 0; ry < ROW_N; ry++) rowYVals.push(-1 + 2 * ry / (ROW_N - 1));

    var st = {
      dead: false,
      ready: false,
      running: false,
      visible: true,
      model: null,
      opt: null,
      xTrain: null,
      yTrain: null,
      gridIn: new Float32Array(SURF_N * SURF_N * 2),
      target: new Float32Array(SURF_N * SURF_N),
      surf: new Float32Array(SURF_N * SURF_N),
      loss: NaN,
      step: 0,
      probe: { x: 0, y: 0, out: 0 },
      act: { a1: new Array(8).fill(0), a2: new Array(8).fill(0) },
      live: null,
      hparams: { lr: 0.02, h1: 8, h2: 8 },
      mode: "surface",
      rowY: rowYVals,
      rowX: 0,
      rowPred: null,
      rowTarget: null,
      rowXTrain: null,
      rowYTrain: null,
      lastFormula: 0,
      history: [],
      lossGeom: null,
      lastLossDraw: 0,
      autoClock: -7.14,
      yaw: 0.7904,
      pitch: 1.28,
      zoom: 1,
      drag: null,
      autoRotate: true,
      raf: 0,
      lastPred: 0,
      lastNet: 0,
      gen: 0,
      reduced: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    };

    for (var gi = 0; gi < SURF_N; gi++) {
      for (var gj = 0; gj < SURF_N; gj++) {
        var gx = -1 + 2 * gi / (SURF_N - 1);
        var gy = -1 + 2 * gj / (SURF_N - 1);
        var k = gi * SURF_N + gj;
        st.gridIn[k * 2] = gx;
        st.gridIn[k * 2 + 1] = gy;
        st.target[k] = targetFn(gx, gy);
      }
    }

    function makeModel(seed) {
      var model = tf.sequential();
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var isRow = st.mode === "row";
      model.add(tf.layers.dense({
        inputShape: [isRow ? 1 : 2], units: h1, activation: "tanh",
        kernelInitializer: tf.initializers.glorotUniform({ seed: seed >>> 0 }),
        biasInitializer: "zeros"
      }));
      model.add(tf.layers.dense({
        units: h2, activation: "tanh",
        kernelInitializer: tf.initializers.glorotUniform({ seed: (seed + 7919) >>> 0 }),
        biasInitializer: "zeros"
      }));
      model.add(tf.layers.dense({
        units: isRow ? ROW_N : 1, activation: "linear",
        kernelInitializer: tf.initializers.glorotUniform({ seed: (seed + 104729) >>> 0 }),
        biasInitializer: "zeros"
      }));
      return model;
    }

    function buildData() {
      var n = TRAIN_N * TRAIN_N;
      var xs = new Float32Array(n * 2);
      var ys = new Float32Array(n);
      var o = 0;
      for (var i = 0; i < TRAIN_N; i++) {
        for (var j = 0; j < TRAIN_N; j++) {
          var x = -1 + 2 * i / (TRAIN_N - 1);
          var y = -1 + 2 * j / (TRAIN_N - 1);
          xs[o * 2] = x;
          xs[o * 2 + 1] = y;
          ys[o] = targetFn(x, y);
          o++;
        }
      }
      if (st.xTrain) st.xTrain.dispose();
      if (st.yTrain) st.yTrain.dispose();
      st.xTrain = tf.tensor2d(xs, [n, 2]);
      st.yTrain = tf.tensor2d(ys, [n, 1]);
    }

    function buildRowData() {
      var xs = new Float32Array(ROW_X_N);
      var ys = new Float32Array(ROW_X_N * ROW_N);
      for (var i = 0; i < ROW_X_N; i++) {
        var x = -1 + 2 * i / (ROW_X_N - 1);
        xs[i] = x;
        for (var j = 0; j < ROW_N; j++) ys[i * ROW_N + j] = targetFn(x, rowYVals[j]);
      }
      if (st.rowXTrain) st.rowXTrain.dispose();
      if (st.rowYTrain) st.rowYTrain.dispose();
      st.rowXTrain = tf.tensor2d(xs, [ROW_X_N, 1]);
      st.rowYTrain = tf.tensor2d(ys, [ROW_X_N, ROW_N]);
    }

    function makeOptimizer() {
      if (st.opt) st.opt.dispose();
      st.opt = tf.train.adam(st.hparams.lr);
    }

    function resetNetwork(seed) {
      if (!st.ready || st.dead) return;
      st.gen++;
      var old = st.model;
      st.model = makeModel(seed == null ? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) : seed);
      makeOptimizer();
      if (old) setTimeout(function () { try { old.dispose(); } catch (e) {} }, 1500);
      st.step = 0;
      st.loss = NaN;
      st.history = [];
      st.lossGeom = null;
      st.lastLossDraw = 0;
      st.surf = new Float32Array(SURF_N * SURF_N);
      st.act = { a1: new Array(st.hparams.h1).fill(0), a2: new Array(st.hparams.h2).fill(0) };
      st.rowPred = null;
      st.rowTarget = null;
      st.lastFormula = 0;
      st.running = true;
      st.lastPred = 0;
      st.lastNet = 0;
      updateUi();
      updateSurface();
      updateNetwork();
    }

    function trainStep() {
      if (!st.model || !st.opt) return;
      var isRow = st.mode === "row";
      var xt = isRow ? st.rowXTrain : st.xTrain;
      var yt = isRow ? st.rowYTrain : st.yTrain;
      if (!xt || !yt) return;
      var n = xt.shape[0];
      var idx = new Int32Array(BATCH);
      for (var i = 0; i < BATCH; i++) idx[i] = (Math.random() * n) | 0;
      var lossVal = 0;
      tf.tidy(function () {
        var idxT = tf.tensor1d(idx, "int32");
        var xb = tf.gather(xt, idxT);
        var yb = tf.gather(yt, idxT);
        var vars = st.model.trainableWeights.map(function (w) { return w.val; });
        var lossT = st.opt.minimize(function () {
          var pred = st.model.apply(xb);
          return tf.mean(tf.square(pred.sub(yb)));
        }, true, vars);
        lossVal = lossT.dataSync()[0];
      });
      st.step++;
      st.loss = isFinite(st.loss) ? st.loss * 0.9 + lossVal * 0.1 : lossVal;
      if (st.step % 5 === 0 && isFinite(st.loss)) {
        st.history.push({ s: st.step, l: st.loss });
        if (st.history.length > 420) st.history.splice(0, st.history.length - 420);
      }
    }

    function updateSurface() {
      if (!st.model || st.mode === "row") return;
      var out = tf.tidy(function () {
        var input = tf.tensor2d(st.gridIn, [SURF_N * SURF_N, 2]);
        return st.model.apply(input).dataSync();
      });
      st.surf = out;
    }

    function updateNetwork() {
      if (!st.model) return;
      var isRow = st.mode === "row";
      var res = tf.tidy(function () {
        var input = isRow ? tf.tensor2d([[st.rowX]], [1, 1]) : tf.tensor2d([[0, 0]], [1, 2]);
        var h1 = st.model.layers[0].apply(input);
        var h2 = st.model.layers[1].apply(h1);
        var out = st.model.layers[2].apply(h2);
        return { a1: Array.from(h1.dataSync()), a2: Array.from(h2.dataSync()), outVec: Array.from(out.dataSync()) };
      });
      st.act = { a1: res.a1, a2: res.a2, outVec: res.outVec };
      st.probe.out = res.outVec[0];
      if (isRow) {
        st.rowPred = res.outVec;
        st.rowTarget = rowYVals.map(function (y) { return targetFn(st.rowX, y); });
      } else {
        st.rowPred = null;
        st.rowTarget = null;
      }
      var k1 = st.model.layers[0].getWeights()[0].dataSync();
      var b1 = st.model.layers[0].getWeights()[1].dataSync();
      var k2 = st.model.layers[1].getWeights()[0].dataSync();
      var b2 = st.model.layers[1].getWeights()[1].dataSync();
      var k3 = st.model.layers[2].getWeights()[0].dataSync();
      var b3 = st.model.layers[2].getWeights()[1].dataSync();
      var h1n = st.hparams.h1, h2n = st.hparams.h2;
      var inDim = isRow ? 1 : 2;
      var outDim = isRow ? ROW_N : 1;
      var w1rows = [];
      for (var j = 0; j < h1n; j++) {
        var row1 = [];
        for (var i = 0; i < inDim; i++) row1.push(k1[i * h1n + j]);
        w1rows.push(row1);
      }
      var w2mat = [];
      for (var i2 = 0; i2 < h1n; i2++) {
        var row2 = [];
        for (var j2 = 0; j2 < h2n; j2++) row2.push(k2[i2 * h2n + j2]);
        w2mat.push(row2);
      }
      var w3mat = null, w3 = null;
      if (isRow) {
        w3mat = [];
        for (var r = 0; r < ROW_N; r++) {
          var row3 = [];
          for (var c = 0; c < h2n; c++) row3.push(k3[c * ROW_N + r]);
          w3mat.push(row3);
        }
      } else {
        w3 = Array.from(k3);
      }
      st.live = {
        mode: st.mode, inDim: inDim, outDim: outDim,
        w1: w1rows, b1: Array.from(b1),
        w2mat: w2mat, b2: Array.from(b2),
        w3: w3, w3mat: w3mat, b3: Array.from(b3),
        k1: Array.from(k1), k2: Array.from(k2), k3: Array.from(k3)
      };
      drawFormulaTeaser();
      renderLiveFormula();
      updateUi();
    }

    function project(x, y, z, f) {
      var cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
      var cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
      var rx = x * cy - y * sy;
      var ry = x * sy + y * cy;
      var py = ry * cp - z * sp;
      var depth = ry * sp + z * cp;
      var s = Math.min(f.w * 0.27, f.h * 0.30) * st.zoom;
      return { x: f.w * 0.5 + rx * s, y: f.h * 0.54 + py * s, z: depth };
    }

    function errorColor(t) {
      t = Math.max(0, Math.min(1, t));
      return mix(C.green || "#63a44b", "#b3261e", t);
    }

    function drawSurface() {
      var f = fitCached(canvas, stage);
      if (!f || !f.w) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var grad = ctx.createLinearGradient(0, 0, 0, f.h);
      grad.addColorStop(0, C.paper2 || C.paper || "#f7f9f8");
      grad.addColorStop(1, C.paper || "#ffffff");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, f.w, f.h);

      var ZFLOOR = -1.15;
      ctx.save();
      ctx.strokeStyle = C.line || "#dbe3e0";
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1;
      for (var a = -1; a <= 1.001; a += 0.25) {
        var p0 = project(a, -1, ZFLOOR, f), p1 = project(a, 1, ZFLOOR, f);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        var q0 = project(-1, a, ZFLOOR, f), q1 = project(1, a, ZFLOOR, f);
        ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      }
      ctx.restore();

      // target wireframe, blue and very transparent
      ctx.save();
      ctx.strokeStyle = C.blue || "#1275ac";
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      for (var i = 0; i < SURF_N; i++) {
        for (var j = 0; j < SURF_N; j++) {
          var k = i * SURF_N + j;
          var p = project(st.gridIn[k * 2], st.gridIn[k * 2 + 1], st.target[k], f);
          if (i < SURF_N - 1) {
            var kx = (i + 1) * SURF_N + j;
            var px = project(st.gridIn[kx * 2], st.gridIn[kx * 2 + 1], st.target[kx], f);
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(px.x, px.y); ctx.stroke();
          }
          if (j < SURF_N - 1) {
            var ky = i * SURF_N + (j + 1);
            var py = project(st.gridIn[ky * 2], st.gridIn[ky * 2 + 1], st.target[ky], f);
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(py.x, py.y); ctx.stroke();
          }
        }
      }
      ctx.restore();

      var zmin = -1.2, zmax = 1.2;
      if (st.mode !== "row") {
        var cells = [];
        for (var i2 = 0; i2 < SURF_N - 1; i2++) {
          for (var j2 = 0; j2 < SURF_N - 1; j2++) {
            var k00 = i2 * SURF_N + j2;
            var k10 = (i2 + 1) * SURF_N + j2;
            var k11 = (i2 + 1) * SURF_N + j2 + 1;
            var k01 = i2 * SURF_N + j2 + 1;
            var z00 = Math.max(zmin, Math.min(zmax, st.surf[k00]));
            var z10 = Math.max(zmin, Math.min(zmax, st.surf[k10]));
            var z11 = Math.max(zmin, Math.min(zmax, st.surf[k11]));
            var z01 = Math.max(zmin, Math.min(zmax, st.surf[k01]));
            var p00 = project(st.gridIn[k00 * 2], st.gridIn[k00 * 2 + 1], z00, f);
            var p10 = project(st.gridIn[k10 * 2], st.gridIn[k10 * 2 + 1], z10, f);
            var p11 = project(st.gridIn[k11 * 2], st.gridIn[k11 * 2 + 1], z11, f);
            var p01 = project(st.gridIn[k01 * 2], st.gridIn[k01 * 2 + 1], z01, f);
            var ht = (st.target[k00] + st.target[k10] + st.target[k11] + st.target[k01]) / 4;
            var hl = (st.surf[k00] + st.surf[k10] + st.surf[k11] + st.surf[k01]) / 4;
            cells.push({
              p: [p00, p10, p11, p01],
              z: (p00.z + p10.z + p11.z + p01.z) / 4,
              e: Math.abs(hl - ht)
            });
          }
        }
        cells.sort(function (a, b) { return a.z - b.z; });
        var maxErr = 1e-5;
        for (var ce = 0; ce < cells.length; ce++) maxErr = Math.max(maxErr, cells[ce].e);
        var errorScale = Math.max(0.25, maxErr);
        for (var c = 0; c < cells.length; c++) {
          var cell = cells[c];
          ctx.beginPath();
          ctx.moveTo(cell.p[0].x, cell.p[0].y);
          ctx.lineTo(cell.p[1].x, cell.p[1].y);
          ctx.lineTo(cell.p[2].x, cell.p[2].y);
          ctx.lineTo(cell.p[3].x, cell.p[3].y);
          ctx.closePath();
          ctx.fillStyle = errorColor(cell.e / errorScale);
          ctx.globalAlpha = 0.58;
          ctx.fill();
          ctx.globalAlpha = 0.14;
          ctx.strokeStyle = C.paper || "#fff";
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // a faint second target pass on top
      ctx.save();
      ctx.strokeStyle = C.blue || "#1275ac";
      ctx.globalAlpha = 0.10;
      ctx.lineWidth = 0.9;
      for (var wi = 0; wi < SURF_N; wi++) {
        for (var wj = 0; wj < SURF_N; wj++) {
          var wk = wi * SURF_N + wj;
          var wp = project(st.gridIn[wk * 2], st.gridIn[wk * 2 + 1], st.target[wk], f);
          if (wi < SURF_N - 1) {
            var wkx = (wi + 1) * SURF_N + wj;
            var wpx = project(st.gridIn[wkx * 2], st.gridIn[wkx * 2 + 1], st.target[wkx], f);
            ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wpx.x, wpx.y); ctx.stroke();
          }
          if (wj < SURF_N - 1) {
            var wky = wi * SURF_N + (wj + 1);
            var wpy = project(st.gridIn[wky * 2], st.gridIn[wky * 2 + 1], st.target[wky], f);
            ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wpy.x, wpy.y); ctx.stroke();
          }
        }
      }
      ctx.restore();

      // training points, blue
      ctx.save();
      ctx.fillStyle = C.blue || "#1275ac";
      ctx.globalAlpha = 0.58;
      ctx.strokeStyle = C.paper || "#fff";
      ctx.lineWidth = 1;
      for (var ti = 0; ti < TRAIN_N; ti += 2) {
        for (var tj = 0; tj < TRAIN_N; tj += 2) {
          var x = -1 + 2 * ti / (TRAIN_N - 1);
          var y = -1 + 2 * tj / (TRAIN_N - 1);
          var pt = project(x, y, targetFn(x, y), f);
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();

      if (st.mode === "row" && st.rowPred && st.rowTarget) {
        var rowMax = 1e-5;
        for (var rj = 0; rj < ROW_N; rj++) rowMax = Math.max(rowMax, Math.abs(st.rowPred[rj] - st.rowTarget[rj]));
        var rowScale = Math.max(0.25, rowMax);
        ctx.save();
        ctx.strokeStyle = C.blue || "#1275ac";
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (var rj2 = 0; rj2 < ROW_N; rj2++) {
          var tp = project(st.rowX, rowYVals[rj2], st.rowTarget[rj2], f);
          if (rj2 === 0) ctx.moveTo(tp.x, tp.y); else ctx.lineTo(tp.x, tp.y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        for (var rj3 = 0; rj3 < ROW_N - 1; rj3++) {
          var e1 = Math.abs(st.rowPred[rj3] - st.rowTarget[rj3]);
          var e2 = Math.abs(st.rowPred[rj3 + 1] - st.rowTarget[rj3 + 1]);
          var pp1 = project(st.rowX, rowYVals[rj3], st.rowPred[rj3], f);
          var pp2 = project(st.rowX, rowYVals[rj3 + 1], st.rowPred[rj3 + 1], f);
          ctx.strokeStyle = errorColor(((e1 + e2) / 2) / rowScale);
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(pp1.x, pp1.y); ctx.lineTo(pp2.x, pp2.y); ctx.stroke();
        }
        for (var rj4 = 0; rj4 < ROW_N; rj4++) {
          var tp2 = project(st.rowX, rowYVals[rj4], st.rowTarget[rj4], f);
          var pp3 = project(st.rowX, rowYVals[rj4], st.rowPred[rj4], f);
          ctx.beginPath(); ctx.arc(tp2.x, tp2.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = C.blue || "#1275ac"; ctx.fill();
          ctx.strokeStyle = C.paper || "#fff"; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.beginPath(); ctx.arc(pp3.x, pp3.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = errorColor(Math.abs(st.rowPred[rj4] - st.rowTarget[rj4]) / rowScale); ctx.fill();
          ctx.strokeStyle = C.paper || "#fff"; ctx.stroke();
        }
        ctx.fillStyle = C.petrol || "#004b6f";
        ctx.font = '700 9px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        var labelPoint = project(st.rowX, rowYVals[0], st.rowTarget[0], f);
        ctx.fillText(L("Reihe bei x = ", "row at x = ") + DE_NUM(st.rowX, 2), labelPoint.x + 8, labelPoint.y - 10);
        ctx.restore();
      }

      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("x₁", project(1.08, -1, ZFLOOR, f).x - 10, project(1.08, -1, ZFLOOR, f).y + 14);
      ctx.fillText("x₂", project(-1, 1.08, ZFLOOR, f).x - 12, project(-1, 1.08, ZFLOOR, f).y + 14);
      ctx.fillText("f(x, y)", project(-1, -1, 1.08, f).x - 28, project(-1, -1, 1.08, f).y - 8);

      var lx = f.w - 18, ly = f.h * 0.20, lh = f.h * 0.48;
      var hg = ctx.createLinearGradient(0, ly + lh, 0, ly);
      hg.addColorStop(0, errorColor(0));
      hg.addColorStop(1, errorColor(1));
      ctx.fillStyle = hg;
      ctx.fillRect(lx, ly, 6, lh);
      ctx.strokeStyle = C.line || "#dbe3e0";
      ctx.lineWidth = 1;
      ctx.strokeRect(lx + 0.5, ly + 0.5, 5, lh - 1);
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 8px "Open Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(L("falsch", "wrong"), lx - 3, ly + 4);
      ctx.fillText(L("exakt", "exact"), lx - 3, ly + lh - 4);
    }

    function drawNet() {
      var f = fitCached(netCanvas, netCanvas.parentElement);
      if (!f || !f.w) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var isRow = st.mode === "row";
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var inDim = isRow ? 1 : 2, outDim = isRow ? ROW_N : 1;
      var layers = [inDim, h1, h2, outDim];
      var xs = [0.12, 0.40, 0.66, 0.90];
      var top = 0.30, bottom = 0.72;
      function pos(li, ni) {
        var n = layers[li];
        var y = n === 1 ? (top + bottom) / 2 : top + (bottom - top) * ni / (n - 1);
        return { x: xs[li] * f.w, y: y * f.h };
      }
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.font = '700 12px "Barlow", "Open Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isRow ? L("Neuronen · x = ", "neurons · x = ") + DE_NUM(st.rowX, 2) : L("Neuronen · Punkt (0,0)", "neurons · point (0,0)"), f.w * 0.5, 13);
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 8.5px "Open Sans", sans-serif';
      ctx.fillText(L("Knoten und Linien: gold = niedrig, blau = hoch", "nodes and lines: gold = low, blue = high"), f.w * 0.5, 27);
      var labels = [L("Eingabe", "input"), L("versteckt 1", "hidden 1"), L("versteckt 2", "hidden 2"), L("Ausgabe", "output")];
      for (var li = 0; li < 4; li++) {
        ctx.fillStyle = C.muted || "#627476";
        ctx.font = '700 10.5px "Open Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(labels[li], xs[li] * f.w, top * f.h - 14);
      }
      if (st.live) {
        ctx.save();
        function drawEdges(w, inN, outN, layer) {
          var maxAbs = 1e-6;
          for (var q = 0; q < w.length; q++) maxAbs = Math.max(maxAbs, Math.abs(w[q]));
          for (var i = 0; i < inN; i++) {
            for (var j = 0; j < outN; j++) {
              var wv = w[i * outN + j];
              var t = Math.max(0, Math.min(1, Math.abs(wv) / maxAbs));
              var p0 = pos(layer, i), p1 = pos(layer + 1, j);
              ctx.strokeStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", t);
              ctx.globalAlpha = 0.07 + 0.42 * t;
              ctx.lineWidth = 0.35 + 1.1 * t;
              ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
            }
          }
        }
        drawEdges(st.live.k1, inDim, h1, 0);
        drawEdges(st.live.k2, h1, h2, 1);
        drawEdges(st.live.k3, h2, outDim, 2);
        ctx.restore();
      }
      function nodeColor(v) {
        var t = Math.max(0, Math.min(1, (Number(v) + 1) / 2));
        return mix(C.gold || "#9f9700", C.blue || "#1275ac", t);
      }
      function node(li, ni, v, radius) {
        var p = pos(li, ni);
        var col = nodeColor(v);
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = C.paper || "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
      }
      var hiddenR = Math.max(2.4, Math.min(5.2, 46 / Math.max(1, Math.max(h1, h2, outDim))));
      if (isRow) {
        node(0, 0, st.rowX, 6.2);
      } else {
        node(0, 0, 0, 6.2);
        node(0, 1, 0, 6.2);
      }
      for (var h = 0; h < h1; h++) node(1, h, st.act.a1[h] || 0, hiddenR);
      for (var h2i = 0; h2i < h2; h2i++) node(2, h2i, st.act.a2[h2i] || 0, hiddenR);
      if (isRow) {
        for (var o = 0; o < ROW_N; o++) node(3, o, (st.act.outVec && st.act.outVec[o]) || 0, hiddenR);
      } else {
        node(3, 0, st.probe.out, 7.5);
      }
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(String(inDim), xs[0] * f.w, bottom * f.h + 12);
      ctx.fillText(String(h1), xs[1] * f.w, bottom * f.h + 12);
      ctx.fillText(String(h2), xs[2] * f.w, bottom * f.h + 12);
      ctx.fillText(String(outDim), xs[3] * f.w, bottom * f.h + 12);
      var lx = f.w * 0.15, lw = f.w * 0.70, ly = f.h - 8;
      var g = ctx.createLinearGradient(lx, 0, lx + lw, 0);
      g.addColorStop(0, C.gold || "#9f9700");
      g.addColorStop(1, C.blue || "#1275ac");
      ctx.fillStyle = g;
      ctx.fillRect(lx, ly - 5, lw, 5);
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 9px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(L("niedrig", "low"), lx, ly - 8);
      ctx.textAlign = "right";
      ctx.fillText(L("hoch", "high"), lx + lw, ly - 8);
    }

    function percentColor(v, maxAbs) {
      var t = Math.max(0, Math.min(1, Math.abs(v) / (maxAbs || 1)));
      return mix(C.gold || "#9f9700", C.blue || "#1275ac", t);
    }

    function drawFormulaTeaser() {
      if (!formulaCanvas) return;
      var f = fitCached(formulaCanvas, formulaCanvas);
      if (!f || !f.w) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var isRow = st.mode === "row";
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var inCols = isRow ? 1 : 2;
      var outCols = isRow ? ROW_N : 1;
      var cell = Math.max(2.0, Math.min(3.8, (f.h - 18) / Math.max(8, h1, h2, ROW_N), (f.w - 90) / (inCols + 2 * Math.max(8, h2))));
      var w1W = inCols * cell, w1H = h1 * cell;
      var w2W = h2 * cell, w2H = h1 * cell;
      var w3W = h2 * cell, w3H = (isRow ? ROW_N : 1) * cell;
      var outW = isRow ? cell : 8;
      var outH = isRow ? ROW_N * cell : 8;
      var gap = 10;
      var totalW = 12 + gap + w1W + gap + w2W + gap + w3W + gap + outW;
      var x = Math.max(4, (f.w - totalW) / 2);
      var cy = f.h / 2;
      var max1 = 1e-6, max2 = 1e-6, max3 = 1e-6;
      if (st.live) {
        st.live.w1.forEach(function (r) { r.forEach(function (v) { max1 = Math.max(max1, Math.abs(v)); }); });
        st.live.w2mat.forEach(function (r) { r.forEach(function (v) { max2 = Math.max(max2, Math.abs(v)); }); });
        var w3data = isRow ? st.live.w3mat : [st.live.w3];
        w3data.forEach(function (r) { r.forEach(function (v) { max3 = Math.max(max3, Math.abs(v)); }); });
      }
      ctx.font = '600 7px "Open Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      function cells(px, py, rows, cols, values, maxAbs) {
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cols; c++) {
            var v = values ? values[r][c] : 0;
            ctx.fillStyle = values ? percentColor(v, maxAbs) : (C.line || "#dbe3e0");
            ctx.fillRect(px + c * cell, py + r * cell, cell - 0.4, cell - 0.4);
          }
        }
      }
      var ix = x;
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.fillText(isRow ? "x" : "x,y", ix + 4, cy - 7 * cell - 7);
      if (isRow) {
        ctx.fillStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", (st.rowX + 1) / 2);
        ctx.fillRect(ix, cy - 4, 7, 7);
      } else {
        ctx.fillStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", (st.probe.x + 1) / 2);
        ctx.fillRect(ix, cy - 5, 6, 6);
        ctx.fillStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", (st.probe.y + 1) / 2);
        ctx.fillRect(ix, cy + 2, 6, 6);
      }
      var x1 = ix + 12 + gap;
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.fillText("W₁", x1 + w1W / 2, cy - w1H / 2 - 8);
      cells(x1, cy - w1H / 2, h1, inCols, st.live ? st.live.w1 : null, max1);
      var x2 = x1 + w1W + gap;
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.fillText("W₂", x2 + w2W / 2, cy - w2H / 2 - 8);
      cells(x2, cy - w2H / 2, h1, h2, st.live ? st.live.w2mat : null, max2);
      var x3 = x2 + w2W + gap;
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.fillText("W₃", x3 + w3W / 2, cy - w3H / 2 - 8);
      cells(x3, cy - w3H / 2, isRow ? ROW_N : 1, h2, st.live ? (isRow ? st.live.w3mat : [st.live.w3]) : null, max3);
      var xo = x3 + w3W + gap;
      ctx.fillStyle = C.petrol || "#004b6f";
      ctx.fillText(isRow ? "f(x)" : "z", xo + (isRow ? cell / 2 : 5), cy - outH / 2 - 8);
      if (isRow) {
        for (var o = 0; o < ROW_N; o++) {
          var v = (st.act.outVec && st.act.outVec[o]) || 0;
          ctx.fillStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", (v + 1) / 2);
          ctx.fillRect(xo, cy - outH / 2 + o * cell, cell - 0.4, cell - 0.4);
        }
      } else {
        ctx.fillStyle = mix(C.gold || "#9f9700", C.blue || "#1275ac", (st.probe.out + 1) / 2);
        ctx.fillRect(xo, cy - 3, 8, 8);
      }
      ctx.fillStyle = C.muted || "#627476";
      ctx.textAlign = "left";
      ctx.fillText("→", x1 + w1W + 2, cy - 3);
      ctx.fillText("→", x2 + w2W + 2, cy - 3);
      ctx.fillText("→", x3 + w3W + 2, cy - 3);
    }

    function drawLossChart() {
      if (!lossCanvas) return;
      var f = fitCached(lossCanvas, lossCanvas);
      if (!f || !f.w) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var x0 = 26, x1 = f.w - 8, y0 = 8, y1 = f.h - 16;
      ctx.strokeStyle = C.line || "#dbe3e0";
      ctx.lineWidth = 1;
      for (var i = 1; i < 4; i++) {
        var gy = Math.round(y0 + (i / 4) * (y1 - y0)) + 0.5;
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(x0 + 0.5, y0); ctx.lineTo(x0 + 0.5, y1); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(L("Schritt", "step"), (x0 + x1) / 2, f.h - 9);
      ctx.save();
      ctx.translate(6, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Loss", 0, 0);
      ctx.restore();
      var hist = st.history;
      if (hist.length < 2) {
        st.lossGeom = null;
        ctx.fillStyle = C.muted || "#627476";
        ctx.font = '600 9px "Open Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(L("warte auf Loss …", "waiting for loss …"), (x0 + x1) / 2, (y0 + y1) / 2);
        return;
      }
      var min = Infinity, max = -Infinity;
      for (var j = 0; j < hist.length; j++) { min = Math.min(min, hist[j].l); max = Math.max(max, hist[j].l); }
      if (!isFinite(min) || !isFinite(max)) return;
      var span = max - min;
      if (span < 1e-9) span = Math.max(1e-6, Math.abs(max) * 0.1);
      min -= span * 0.12;
      max += span * 0.12;
      var s0 = hist[0].s, s1 = hist[hist.length - 1].s;
      if (s1 === s0) s1 = s0 + 1;
      st.lossGeom = { x0: x0, x1: x1, y0: y0, y1: y1, s0: s0, s1: s1, min: min, max: max };
      function px(s) { return x0 + ((s - s0) / (s1 - s0)) * (x1 - x0); }
      function py(l) { return y1 - ((l - min) / (max - min)) * (y1 - y0); }
      ctx.beginPath();
      ctx.moveTo(px(hist[0].s), py(hist[0].l));
      for (var k = 1; k < hist.length; k++) ctx.lineTo(px(hist[k].s), py(hist[k].l));
      ctx.lineTo(px(hist[hist.length - 1].s), y1);
      ctx.lineTo(px(hist[0].s), y1);
      ctx.closePath();
      ctx.globalAlpha = 0.10;
      ctx.fillStyle = C.blue || "#1275ac";
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(px(hist[0].s), py(hist[0].l));
      for (var m = 1; m < hist.length; m++) ctx.lineTo(px(hist[m].s), py(hist[m].l));
      ctx.strokeStyle = C.blue || "#1275ac";
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      var last = hist[hist.length - 1];
      ctx.beginPath(); ctx.arc(px(last.s), py(last.l), 3, 0, Math.PI * 2); ctx.fillStyle = C.blue || "#1275ac"; ctx.fill();
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(max.toFixed(4), x0 - 3, y0 + 1);
      ctx.fillText(min.toFixed(4), x0 - 3, y1 - 1);
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(L("Schritt ", "step ") + last.s, x1, y0 - 2);
    }

    function texNum(v) { var s = Number(v).toFixed(3); return DE ? s.replace(".", "{,}") : s; }
    function texMatrix(rows) {
      return '\\begin{pmatrix}' + rows.map(function (row) {
        return row.map(texNum).join(' & ');
      }).join(' \\\\ ') + '\\end{pmatrix}';
    }
    function texVector(arr) { return texMatrix(arr.map(function (v) { return [v]; })); }
    function texRow(arr) { return texMatrix([arr]); }

    function renderLiveFormula(force) {
      if (!formulaMath) return;
      if (!force && formulaModal && formulaModal.hidden) return;
      var now = performance.now();
      if (!force && st.live && now - st.lastFormula < 500) return;
      st.lastFormula = now;
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var isRow = st.mode === "row";
      var NL = ' \\\\ ';
      var abstractTex, layerTex;

      if (isRow) {
        var xVal = texNum(st.rowX);
        var w1Mat = st.live ? texMatrix(st.live.w1) : '\\cdots';
        var b1Vec = st.live ? texVector(st.live.b1) : '\\cdots';
        var h1Vec = texVector(st.act.a1);
        var w2Mat = st.live ? texMatrix(st.live.w2mat) : '\\cdots';
        var b2Vec = st.live ? texVector(st.live.b2) : '\\cdots';
        var h2Vec = texVector(st.act.a2);
        var w3Mat = st.live ? texMatrix(st.live.w3mat) : '\\cdots';
        var b3Vec = st.live ? texVector(st.live.b3) : '\\cdots';
        var outVec = texVector(st.act.outVec);
        var outSym = '\\begin{pmatrix}z(y_1) ' + NL + ' \\vdots ' + NL + ' z(y_{' + ROW_N + '})\\end{pmatrix}';
        abstractTex =
          '\\underbrace{' + outSym + '}_{\\text{' + (DE ? 'ganze Reihe' : 'whole row') + '}} = ' +
          '\\text{layer}_3\\!\\left(\\text{layer}_2\\!\\left(\\text{layer}_1(x)\\right)\\right) = ' +
          '\\underbrace{W_3}_{\\text{Layer 3}}\\operatorname{tanh}\\!\\left(' +
          '\\underbrace{W_2}_{\\text{Layer 2}}\\operatorname{tanh}\\!\\left(' +
          '\\underbrace{W_1}_{\\text{Layer 1}} x + \\underbrace{b_1}_{\\text{Bias}}\\right) + \\underbrace{b_2}_{\\text{Bias}}\\right) + \\underbrace{b_3}_{\\text{Bias}}';
        layerTex =
          '\\begin{aligned}' +
          '\\text{layer}_1(x) &= \\tanh\\left(' +
            '\\underbrace{' + w1Mat + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_1\\ (' + h1 + '\\times1)}' +
            '\\underbrace{' + xVal + '}_{\\text{' + (DE ? 'Eingabe' : 'input') + ' }x}' +
            '+ \\underbrace{' + b1Vec + '}_{\\text{Bias }b_1\\ (' + h1 + ')}' +
          '\\right) = \\underbrace{' + h1Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_1\\ (' + h1 + ')}' + NL +
          '\\text{layer}_2(h_1) &= \\tanh\\left(' +
            '\\underbrace{' + w2Mat + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_2\\ (' + h1 + '\\times' + h2 + ')}' +
            '\\underbrace{' + h1Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_1}' +
            '+ \\underbrace{' + b2Vec + '}_{\\text{Bias }b_2\\ (' + h2 + ')}' +
          '\\right) = \\underbrace{' + h2Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_2\\ (' + h2 + ')}' + NL +
          '\\text{layer}_3(h_2) &= ' +
            '\\underbrace{' + w3Mat + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_3\\ (' + ROW_N + '\\times' + h2 + ')}' +
            '\\underbrace{' + h2Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_2}' +
            '+ \\underbrace{' + b3Vec + '}_{\\text{Bias }b_3\\ (' + ROW_N + ')}' +
          '= \\underbrace{' + outVec + '}_{\\text{' + (DE ? 'ganze Reihe' : 'whole row') + '}}' +
          '\\end{aligned}';
      } else {
        var xSym = '\\begin{pmatrix}x ' + NL + ' y\\end{pmatrix}';
        var xVec = texMatrix([[st.probe.x], [st.probe.y]]);
        var w1Mat = st.live ? texMatrix(st.live.w1) : '\\cdots';
        var b1Vec = st.live ? texVector(st.live.b1) : '\\cdots';
        var h1Vec = texVector(st.act.a1);
        var w2Mat = st.live ? texMatrix(st.live.w2mat) : '\\cdots';
        var b2Vec = st.live ? texVector(st.live.b2) : '\\cdots';
        var h2Vec = texVector(st.act.a2);
        var w3Row = st.live ? texRow(st.live.w3) : '\\cdots';
        var b3Val = st.live ? texNum(st.live.b3[0]) : '\\cdots';
        var zVal = texNum(st.probe.out);
        abstractTex =
          '\\underbrace{z}_{\\text{' + (DE ? 'Ausgabe' : 'output') + '}} = ' +
          '\\text{layer}_3\\!\\left(\\text{layer}_2\\!\\left(\\text{layer}_1(x,y)\\right)\\right) = ' +
          '\\underbrace{W_3}_{\\text{Layer 3}}\\operatorname{tanh}\\!\\left(' +
          '\\underbrace{W_2}_{\\text{Layer 2}}\\operatorname{tanh}\\!\\left(' +
          '\\underbrace{W_1}_{\\text{Layer 1}}\\underbrace{' + xSym + '}_{\\text{' + (DE ? 'Eingabe' : 'input') + ' }(x,y)} + ' +
          '\\underbrace{b_1}_{\\text{Bias}}\\right) + \\underbrace{b_2}_{\\text{Bias}}\\right) + \\underbrace{b_3}_{\\text{Bias}}';
        layerTex =
          '\\begin{aligned}' +
          '\\text{layer}_1(x,y) &= \\tanh\\left(' +
            '\\underbrace{' + w1Mat + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_1\\ (' + h1 + '\\times2)}' +
            '\\underbrace{' + xVec + '}_{\\text{' + (DE ? 'Eingabe' : 'input') + ' }(x,y)}' +
            '+ \\underbrace{' + b1Vec + '}_{\\text{Bias }b_1\\ (' + h1 + ')}' +
          '\\right) = \\underbrace{' + h1Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_1\\ (' + h1 + ')}' + NL +
          '\\text{layer}_2(h_1) &= \\tanh\\left(' +
            '\\underbrace{' + w2Mat + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_2\\ (' + h1 + '\\times' + h2 + ')}' +
            '\\underbrace{' + h1Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_1}' +
            '+ \\underbrace{' + b2Vec + '}_{\\text{Bias }b_2\\ (' + h2 + ')}' +
          '\\right) = \\underbrace{' + h2Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_2\\ (' + h2 + ')}' + NL +
          '\\text{layer}_3(h_2) &= ' +
            '\\underbrace{' + w3Row + '}_{\\text{' + (DE ? 'Gewichte' : 'weights') + ' }W_3\\ (1\\times' + h2 + ')}' +
            '\\underbrace{' + h2Vec + '}_{\\text{' + (DE ? 'Aktivierung' : 'activation') + ' }h_2}' +
            '+ \\underbrace{' + b3Val + '}_{\\text{Bias}}' +
          '= \\underbrace{' + zVal + '}_{\\text{' + (DE ? 'Ausgabe' : 'output') + '}}' +
          '\\end{aligned}';
      }

      var scrollTop = formulaMath.scrollTop, scrollLeft = formulaMath.scrollLeft;
      formulaMath.innerHTML =
        '<div class="ls-d3-formula-block"><div class="ls-d3-formula-kicker">' + (DE ? 'abstrakt' : 'abstract') + '</div><div class="ls-math" data-tex="' + api.esc(abstractTex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(abstractTex) + '</code></div></div>' +
        '<div class="ls-d3-formula-block"><div class="ls-d3-formula-kicker">' + (DE ? 'die drei Layer live' : 'the three layers live') + '</div><div class="ls-math" data-tex="' + api.esc(layerTex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(layerTex) + '</code></div></div>';
      if (api.typeset) { try { api.typeset(formulaMath); } catch (e) {} }
      formulaMath.scrollTop = scrollTop;
      formulaMath.scrollLeft = scrollLeft;
      if (formulaCaption) {
        var params = isRow
          ? (2 * h1 + h1 * h2 + h2 + ROW_N * h2 + ROW_N)
          : (3 * h1 + h1 * h2 + 2 * h2 + 1);
        formulaCaption.innerHTML = DE
          ? 'live · ' + (isRow ? '1 → ' + h1 + ' → ' + h2 + ' → ' + ROW_N : '2 → ' + h1 + ' → ' + h2 + ' → 1') + ' · <b>' + params + ' Zahlen</b> · ' + (isRow ? 'eine Eingabe, eine ganze Reihe' : 'jede W₁-Zeile ist ein Vektor mit zwei Einträgen') + ' · dasselbe Prinzip in höheren Dimensionen.'
          : 'live · ' + (isRow ? '1 → ' + h1 + ' → ' + h2 + ' → ' + ROW_N : '2 → ' + h1 + ' → ' + h2 + ' → 1') + ' · <b>' + params + ' numbers</b> · ' + (isRow ? 'one input, a whole row' : 'every W₁ row is a vector with two entries') + ' · the same principle in higher dimensions.';
      }
    }

    function updateUi() {
      if (!toggleBtn) return;
      var isRow = st.mode === "row";
      toggleBtn.textContent = st.running ? L("Training pausieren", "Pause training") : L("Training starten", "Start training");
      toggleBtn.classList.toggle("is-stop", st.running);
      toggleBtn.classList.toggle("is-start", !st.running);
      if (autoBtn) {
        autoBtn.textContent = st.autoRotate ? L("Auto-Drehung: an", "Auto-rotate: on") : L("Auto-Drehung: aus", "Auto-rotate: off");
        autoBtn.classList.toggle("is-on", st.autoRotate);
      }
      if (rotateBtn) {
        rotateBtn.textContent = isRow ? L("Drehen: (x,y)→z", "Rotate: (x,y)→z") : L("Drehen: x→(y,z)", "Rotate: x→(y,z)");
      }
      if (formulaTeaserSmall) {
        formulaTeaserSmall.textContent = isRow
          ? L("Heatmaps · 1 Zahl + Reihe", "Heatmaps · 1 number + row")
          : L("Heatmaps · 2 Zahlen + Heatmap", "Heatmaps · 2 numbers + heatmap");
      }
      if (rowXControl) {
        rowXControl.hidden = !isRow;
        rowXControl.style.display = isRow ? "inline-flex" : "none";
      }
      if (rowXOut) rowXOut.textContent = DE_NUM(st.rowX, 2);
      if (statusEl) {
        var shape = isRow
          ? "1 → " + st.hparams.h1 + " → " + st.hparams.h2 + " → " + ROW_N
          : "2 → " + st.hparams.h1 + " → " + st.hparams.h2 + " → 1";
        statusEl.textContent = !st.ready
          ? L("Netz wird vorbereitet …", "Preparing network …")
          : (st.running ? L("Trainiert · " + shape, "Training · " + shape) : L("Pausiert.", "Paused."));
      }
      if (readout) {
        var lossTxt = isFinite(st.loss) ? DE_NUM(st.loss, 4) : "–";
        var outTxt = isFinite(st.probe.out) ? DE_NUM(st.probe.out, 3) : "–";
        readout.innerHTML = '<span><b>' + L("Loss", "loss") + '</b> ' + lossTxt + '</span><span><b>' + L("Schritt", "step") + '</b> ' + st.step + '</span><span><b>lr</b> ' + DE_NUM(st.hparams.lr, 3) + '</span><span><b>cam</b> ' + DE_NUM(st.yaw, 2) + ' / ' + DE_NUM(st.pitch, 2) + ' / ' + DE_NUM(st.zoom, 2) + '</span><span><b>' + (isRow ? 'f(x)' : 'f(0,0)') + '</b> ' + outTxt + '</span>';
      }
    }

    function frame(ts) {
      if (st.dead) return;
      st.raf = requestAnimationFrame(frame);
      if (!st.visible) return;
      var now = ts || performance.now();
      if (st.ready && st.running) {
        trainStep();
        if (!st.lastPred || now - st.lastPred > 320) {
          st.lastPred = now;
          updateSurface();
        }
        if (!st.lastNet || now - st.lastNet > 110) {
          st.lastNet = now;
          updateNetwork();
        }
      }
      if (!st.drag && st.autoRotate) {
        st.autoClock += 0.02;
        var autoPhase = st.autoClock * 0.22;
        st.yaw = 2.7384 + 1.948 * Math.sin(autoPhase);
        st.pitch = 0.73 - 0.55 * Math.sin(autoPhase);
      }
      drawSurface();
      drawNet();
      if (!st.lastLossDraw || now - st.lastLossDraw > 250) {
        st.lastLossDraw = now;
        drawLossChart();
      }
    }

    function boot() {
      if (st.dead) return;
      waitTf(api.asset("assets/tf.min.js")).then(function (tf) {
        if (st.dead) return;
        buildData();
        buildRowData();
        st.ready = true;
        resetNetwork(11);
        st.autoRotate = true;
        updateUi();
        if (!st.raf) st.raf = requestAnimationFrame(frame);
      }).catch(function () {
        if (statusEl) statusEl.textContent = L("TF.js konnte nicht geladen werden.", "TF.js could not be loaded.");
      });
    }

    toggleBtn.addEventListener("click", function () {
      if (!st.ready) return;
      st.running = !st.running;
      st.lastPred = 0;
      st.lastNet = 0;
      updateUi();
    });
    resetBtn.addEventListener("click", function () {
      if (!st.ready) return;
      st.autoRotate = true;
      resetNetwork();
    });
    if (rotateBtn) rotateBtn.addEventListener("click", function () {
      if (!st.ready) return;
      st.mode = st.mode === "row" ? "surface" : "row";
      st.lastFormula = 0;
      st.lastLossDraw = 0;
      st.lastPred = 0;
      st.lastNet = 0;
      resetNetwork();
      if (formulaModal && !formulaModal.hidden) renderLiveFormula(true);
      updateUi();
    });
    if (rowXInput) rowXInput.addEventListener("input", function () {
      st.rowX = Math.max(-1, Math.min(1, Number(rowXInput.value) || 0));
      st.lastFormula = 0;
      updateNetwork();
      if (formulaModal && !formulaModal.hidden) renderLiveFormula(true);
      drawSurface();
      updateUi();
    });
    if (autoBtn) autoBtn.addEventListener("click", function () {
      st.autoRotate = !st.autoRotate;
      if (st.autoRotate) {
        var phase = Math.max(-1, Math.min(1, (0.73 - st.pitch) / 0.55));
        st.autoClock = Math.asin(phase) / 0.22;
      }
      updateUi();
    });
    if (lrInput) lrInput.addEventListener("input", function () { if (lrOut) lrOut.textContent = DE_NUM(lrInput.value, 3); });
    if (h1Input) h1Input.addEventListener("input", function () { if (h1Out) h1Out.textContent = h1Input.value; });
    if (h2Input) h2Input.addEventListener("input", function () { if (h2Out) h2Out.textContent = h2Input.value; });
    if (applyBtn) applyBtn.addEventListener("click", function () {
      st.hparams.lr = Math.max(0.001, Math.min(0.08, Number(lrInput && lrInput.value) || 0.02));
      st.hparams.h1 = Math.max(2, Math.min(16, Math.round(Number(h1Input && h1Input.value) || 8)));
      st.hparams.h2 = Math.max(2, Math.min(16, Math.round(Number(h2Input && h2Input.value) || 8)));
      if (lrOut) lrOut.textContent = DE_NUM(st.hparams.lr, 3);
      if (h1Out) h1Out.textContent = String(st.hparams.h1);
      if (h2Out) h2Out.textContent = String(st.hparams.h2);
      st.lastFormula = 0;
      if (!st.ready) return;
      resetNetwork();
      renderLiveFormula(true);
    });
    canvas.addEventListener("pointerdown", function (e) {
      st.drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, id: e.pointerId };
      st.autoRotate = false;
      updateUi();
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
      canvas.classList.add("is-dragging");
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!st.drag) return;
      st.yaw = st.drag.yaw + (e.clientX - st.drag.x) * 0.008;
      st.pitch = Math.max(0.18, Math.min(1.28, st.drag.pitch + (e.clientY - st.drag.y) * 0.006));
    });
    function endDrag() {
      var id = st.drag && st.drag.id;
      st.drag = null;
      canvas.classList.remove("is-dragging");
      if (id != null && canvas.hasPointerCapture && canvas.hasPointerCapture(id)) { try { canvas.releasePointerCapture(id); } catch (err) {} }
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", endDrag);
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      st.zoom = Math.max(0.65, Math.min(1.8, st.zoom * (e.deltaY > 0 ? 0.94 : 1.06)));
    }, { passive: false });
    canvas.addEventListener("dblclick", function () {
      st.yaw = 0.7904; st.pitch = 1.28; st.zoom = 1; st.autoClock = -7.14; st.autoRotate = true; updateUi();
    });
    if (lossCanvas) {
      lossCanvas.addEventListener("pointermove", function (e) {
        if (!st.lossGeom || st.history.length < 2 || !lossTip) return;
        var r = lossCanvas.getBoundingClientRect();
        var x = e.clientX - r.left;
        var g = st.lossGeom;
        if (x < g.x0 - 2 || x > g.x1 + 2) {
          lossTip.textContent = L("Fahre über den Plot für Werte", "Hover the plot for values");
          return;
        }
        var s = g.s0 + ((Math.max(g.x0, Math.min(g.x1, x)) - g.x0) / (g.x1 - g.x0)) * (g.s1 - g.s0);
        var best = st.history[0], dist = Infinity;
        for (var i = 0; i < st.history.length; i++) {
          var d = Math.abs(st.history[i].s - s);
          if (d < dist) { dist = d; best = st.history[i]; }
        }
        lossTip.textContent = L("Schritt ", "step ") + best.s + " · Loss " + best.l.toFixed(5);
      });
      lossCanvas.addEventListener("pointerleave", function () {
        if (lossTip) lossTip.textContent = L("Fahre über den Plot für Werte", "Hover the plot for values");
      });
    }
    function openFormulaModal() {
      if (!formulaModal) return;
      formulaModal.hidden = false;
      st.lastFormula = 0;
      renderLiveFormula(true);
      if (formulaClose) formulaClose.focus();
    }
    function closeFormulaModal() {
      if (formulaModal) formulaModal.hidden = true;
    }
    if (formulaTeaser) formulaTeaser.addEventListener("click", openFormulaModal);
    if (formulaClose) formulaClose.addEventListener("click", closeFormulaModal);
    if (formulaRestart) formulaRestart.addEventListener("click", function () {
      if (!st.ready) return;
      st.autoRotate = true;
      st.lastFormula = 0;
      resetNetwork();
      renderLiveFormula(true);
    });
    if (formulaModal) formulaModal.addEventListener("click", function (e) {
      if (e.target === formulaModal) closeFormulaModal();
    });
    function onKeyDown(e) {
      if (e.key === "Escape") closeFormulaModal();
    }
    document.addEventListener("keydown", onKeyDown);
    function onTheme() { C = api.colors(); }
    window.addEventListener("tm:theme", onTheme);
    function onVis() { if (document.hidden) { if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; } else if (!st.raf && !st.dead) { st.raf = requestAnimationFrame(frame); } }
    document.addEventListener("visibilitychange", onVis);

    updateUi();
    drawFormulaTeaser();
    boot();

    return {
      update: function () {},
      resume: function () { st.visible = true; if (!st.raf && !st.dead) st.raf = requestAnimationFrame(frame); },
      pause: function () { st.visible = false; },
      resize: function () { if (st.raf) { st.lastPred = 0; st.lastNet = 0; } },
      destroy: function () {
        st.dead = true;
        if (st.raf) cancelAnimationFrame(st.raf);
        st.raf = 0;
        document.removeEventListener("visibilitychange", onVis);
        document.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("tm:theme", onTheme);
        if (st.model) { try { st.model.dispose(); } catch (e) {} st.model = null; }
        if (st.opt) { try { st.opt.dispose(); } catch (e) {} st.opt = null; }
        if (st.xTrain) { try { st.xTrain.dispose(); } catch (e) {} st.xTrain = null; }
        if (st.yTrain) { try { st.yTrain.dispose(); } catch (e) {} st.yTrain = null; }
        if (st.rowXTrain) { try { st.rowXTrain.dispose(); } catch (e) {} st.rowXTrain = null; }
        if (st.rowYTrain) { try { st.rowYTrain.dispose(); } catch (e) {} st.rowYTrain = null; }
        el.remove();
      }
    };
  }

  core.register("deep3d", deep3dScene);
})();
