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
      '<div class="ls-d3-equation">' +
        '<div class="ls-d3-equation-math" aria-live="polite"></div>' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-d3-equation-open">' + L("Volle Formeln ansehen", "View full formulas") + '</button>' +
      '</div>' +
      '<div class="ls-d3-stage">' +
        '<canvas class="ls-d3-canvas" role="img" aria-label="' + L("3D-Landschaft: zwei Eingaben, eine gelernte Fläche und die versteckten Neuronen.", "3D landscape: two inputs, a learned surface, and the hidden neurons.") + '"></canvas>' +
      '</div>' +
      '<aside class="ls-d3-side">' +
        '<div class="ls-d3-net"><canvas class="ls-d3-net-canvas" role="img" aria-label="' + L("Netzwerk mit zwei Eingaben, zwei versteckten Schichten und einer Ausgabe. Blau ist hohe Aktivierung, Gold niedrige.", "Network with two inputs, two hidden layers, and one output. Blue is high activation, gold is low.") + '"></canvas></div>' +
        '<div class="ls-d3-loss"><canvas class="ls-d3-loss-canvas" role="img" aria-label="' + L("Loss-Plot mit beschrifteten Achsen; unten stehen Epoche und Loss live.", "Loss plot with labelled axes; epoch and loss are shown live below.") + '"></canvas><div class="ls-d3-loss-tip">' + L("Epoche 0 · Loss –", "Epoch 0 · Loss –") + '</div></div>' +
        '<div class="ls-d3-readout"></div>' +
      '</aside>' +
      '<div class="ls-d3-controls">' +
        '<button type="button" class="ls-btn ls-btn--primary ls-btn--tiny ls-d3-toggle">' + L("Training pausieren", "Pause training") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-d3-autorotate">' + L("Auto-Drehung: an", "Auto-rotate: on") + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-d3-rotate">' + L("Drehen & trainieren", "Rotate & train") + '</button>' +
        '<label class="ls-d3-num ls-d3-xnum">x <input type="number" class="ls-d3-xvalue" min="-1" max="1" step="0.05" value="0"></label>' +
        '<label class="ls-d3-num ls-d3-ynum">y <input type="number" class="ls-d3-yvalue" min="-1" max="1" step="0.05" value="0"></label>' +
        '<label class="ls-d3-num">L1 <input type="number" class="ls-d3-h1-live" min="2" max="16" step="1" value="8"></label>' +
        '<label class="ls-d3-num">L2 <input type="number" class="ls-d3-h2-live" min="2" max="16" step="1" value="8"></label>' +
        '<button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-d3-reset">' + L("Neu starten", "Restart") + '</button>' +
        '<span class="ls-d3-status" aria-live="polite">' + L("Netz wird vorbereitet …", "Preparing network …") + '</span>' +
      '</div>' +
      '<details class="ls-d3-hyper">' +
        '<summary>' + L("Hyperparameter & Daten (optional)", "Hyperparameters & data (optional)") + '</summary>' +
        '<div class="ls-d3-hyper-body">' +
          '<label>' + L("Optimizer", "Optimizer") + ' <select class="ls-d3-optimizer"><option value="adam">Adam</option><option value="sgd">SGD</option><option value="momentum">Momentum</option><option value="rmsprop">RMSProp</option><option value="adagrad">Adagrad</option><option value="adamax">Adamax</option></select></label>' +
          '<label>' + L("Datensatz", "Dataset") + ' <select class="ls-d3-dataset"><option value="wave">' + L("Welle", "Wave") + '</option><option value="saddle">' + L("Sattel", "Saddle") + '</option><option value="bowl">' + L("Schüssel", "Bowl") + '</option><option value="ridge">' + L("Grat", "Ridge") + '</option><option value="random">' + L("Zufall", "Random") + '</option><option value="custom">' + L("Eigenes …", "Custom …") + '</option></select></label>' +
          '<label>' + L("Lernrate", "Learning rate") + ' <input type="range" class="ls-d3-lr" min="0.001" max="0.08" step="0.001" value="0.02"><output class="ls-d3-lr-out">0,020</output></label>' +
          '<label>' + L("Neuronen 1", "Neurons 1") + ' <input type="range" class="ls-d3-h1" min="2" max="16" step="1" value="8"><output class="ls-d3-h1-out">8</output></label>' +
          '<label>' + L("Neuronen 2", "Neurons 2") + ' <input type="range" class="ls-d3-h2" min="2" max="16" step="1" value="8"><output class="ls-d3-h2-out">8</output></label>' +
          '<label>' + L("Rauschen", "Noise") + ' <input type="range" class="ls-d3-noise" min="0" max="0.15" step="0.005" value="0"><output class="ls-d3-noise-out">0,000</output></label>' +
          '<label>' + L("Trainingspunkte", "Training points") + ' <input type="range" class="ls-d3-trainn" min="5" max="15" step="1" value="11"><output class="ls-d3-trainn-out">11</output></label>' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-d3-apply">' + L("Übernehmen & neu starten", "Apply & restart") + '</button>' +
        '</div>' +
        '<div class="ls-d3-custom" hidden>' +
          '<label class="ls-d3-customexpr-label">' + L("f(x,y) =", "f(x,y) =") + ' <input type="text" class="ls-d3-customexpr" spellcheck="false" placeholder="sin(2*x) * cos(2*y)"></label>' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-d3-customapply">' + L("Übernehmen", "Apply") + '</button>' +
          '<span class="ls-d3-customstatus" aria-live="polite"></span>' +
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
    var xValueInput = el.querySelector(".ls-d3-xvalue");
    var yValueInput = el.querySelector(".ls-d3-yvalue");
    var xValueLabel = el.querySelector(".ls-d3-xnum");
    var yValueLabel = el.querySelector(".ls-d3-ynum");
    var h1LiveInput = el.querySelector(".ls-d3-h1-live");
    var h2LiveInput = el.querySelector(".ls-d3-h2-live");
    var applyBtn = el.querySelector(".ls-d3-apply");
    var lrInput = el.querySelector(".ls-d3-lr");
    var lrOut = el.querySelector(".ls-d3-lr-out");
    var h1Input = el.querySelector(".ls-d3-h1");
    var h1Out = el.querySelector(".ls-d3-h1-out");
    var h2Input = el.querySelector(".ls-d3-h2");
    var h2Out = el.querySelector(".ls-d3-h2-out");
    var optimizerSelect = el.querySelector(".ls-d3-optimizer");
    var datasetSelect = el.querySelector(".ls-d3-dataset");
    var noiseInput = el.querySelector(".ls-d3-noise");
    var noiseOut = el.querySelector(".ls-d3-noise-out");
    var trainNInput = el.querySelector(".ls-d3-trainn");
    var trainNOut = el.querySelector(".ls-d3-trainn-out");
    var customPanel = el.querySelector(".ls-d3-custom");
    var customExpr = el.querySelector(".ls-d3-customexpr");
    var customApply = el.querySelector(".ls-d3-customapply");
    var customStatus = el.querySelector(".ls-d3-customstatus");

    function setCustomStatus(msg, state) {
      if (!customStatus) return;
      customStatus.textContent = msg || "";
      customStatus.classList.toggle("is-error", state === "error");
      customStatus.classList.toggle("is-ok", state === "ok");
      customStatus.classList.toggle("is-pending", state === "pending");
    }

    function customErrorMessage(err) {
      var text = String(err || "");
      if (text.indexOf("not finite") >= 0) {
        return L("Die Funktion liefert an mindestens einer Stelle keinen endlichen Wert (z. B. Division durch 0).", "The function returns a non-finite value somewhere (e.g. division by zero).");
      }
      if (text === "timeout") return L("Die Prüfung hat zu lange gedauert.", "The check took too long.");
      if (text === "worker error") return L("Die Funktion konnte nicht geprüft werden.", "The function could not be checked.");
      return text;
    }
    var formulaMath = el.querySelector(".ls-d3-formula-math");
    var formulaCaption = el.querySelector(".ls-d3-formula-caption");
    var equationOpen = el.querySelector(".ls-d3-equation-open");
    var equationMath = el.querySelector(".ls-d3-equation-math");
    var formulaModal = el.querySelector(".ls-d3-formula-modal");
    var formulaClose = el.querySelector(".ls-d3-formula-close");
    var formulaRestart = el.querySelector(".ls-d3-formula-restart");
    var lossCanvas = el.querySelector(".ls-d3-loss-canvas");
    var lossTip = el.querySelector(".ls-d3-loss-tip");
    var C = api.colors();
    var eqTip = document.createElement("div");
    eqTip.className = "ls-d3-eq-tip";
    eqTip.hidden = true;
    document.body.appendChild(eqTip);
    var eqTipKey = null, eqTipX = 0, eqTipY = 0;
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
      lastEquation: 0,
      lastEquationTex: "",
      hparams: { lr: 0.02, h1: 8, h2: 8, optimizer: "adam", noise: 0, trainN: TRAIN_N },
      dataset: "wave",
      datasetFn: targetFn,
      customValues: null,
      trainPoints: null,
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

    function targetAt(x, y) {
      var fx = (x + 1) * 0.5 * (SURF_N - 1);
      var fy = (y + 1) * 0.5 * (SURF_N - 1);
      var i0 = Math.max(0, Math.min(SURF_N - 1, Math.floor(fx)));
      var j0 = Math.max(0, Math.min(SURF_N - 1, Math.floor(fy)));
      var i1 = Math.min(SURF_N - 1, i0 + 1);
      var j1 = Math.min(SURF_N - 1, j0 + 1);
      var tx = fx - i0, ty = fy - j0;
      var v00 = st.target[i0 * SURF_N + j0];
      var v10 = st.target[i1 * SURF_N + j0];
      var v01 = st.target[i0 * SURF_N + j1];
      var v11 = st.target[i1 * SURF_N + j1];
      return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
    }

    function makeRandomFn() {
      var modes = [];
      for (var k = 0; k < 4; k++) {
        modes.push({
          fx: 1 + Math.random() * 3,
          fy: 1 + Math.random() * 3,
          ph: Math.random() * Math.PI * 2,
          amp: 0.10 + Math.random() * 0.22
        });
      }
      return function (x, y) {
        var z = 0;
        for (var i = 0; i < modes.length; i++) {
          var m = modes[i];
          z += m.amp * Math.sin(m.fx * x + m.fy * y + m.ph);
        }
        return z;
      };
    }

    function datasetFnFor(name) {
      if (name === "saddle") return function (x, y) { return 0.55 * (x * x - y * y); };
      if (name === "bowl") return function (x, y) { return 0.45 * (x * x + y * y) - 0.35; };
      if (name === "ridge") return function (x, y) { return 0.5 * Math.exp(-2.5 * (x * x + y * y)) - 0.1; };
      if (name === "random") return makeRandomFn();
      return targetFn;
    }

    function rebuildTarget() {
      if (st.dataset === "custom" && st.customValues) {
        st.target.set(st.customValues);
        return;
      }
      var fn = st.datasetFn || targetFn;
      for (var gi = 0; gi < SURF_N; gi++) {
        for (var gj = 0; gj < SURF_N; gj++) {
          var gx = -1 + 2 * gi / (SURF_N - 1);
          var gy = -1 + 2 * gj / (SURF_N - 1);
          st.target[gi * SURF_N + gj] = fn(gx, gy);
        }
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
      var nGrid = st.hparams.trainN;
      var n = nGrid * nGrid;
      var xs = new Float32Array(n * 2);
      var ys = new Float32Array(n);
      var pts = [];
      var o = 0;
      for (var i = 0; i < nGrid; i++) {
        for (var j = 0; j < nGrid; j++) {
          var x = -1 + 2 * i / (nGrid - 1);
          var y = -1 + 2 * j / (nGrid - 1);
          var z = targetAt(x, y);
          if (st.hparams.noise > 0) z += (Math.random() * 2 - 1) * st.hparams.noise;
          xs[o * 2] = x;
          xs[o * 2 + 1] = y;
          ys[o] = z;
          pts.push({ x: x, y: y, z: z });
          o++;
        }
      }
      if (st.xTrain) st.xTrain.dispose();
      if (st.yTrain) st.yTrain.dispose();
      st.xTrain = tf.tensor2d(xs, [n, 2]);
      st.yTrain = tf.tensor2d(ys, [n, 1]);
      st.trainPoints = pts;
    }

    function buildRowData() {
      var xs = new Float32Array(ROW_X_N);
      var ys = new Float32Array(ROW_X_N * ROW_N);
      for (var i = 0; i < ROW_X_N; i++) {
        var x = -1 + 2 * i / (ROW_X_N - 1);
        xs[i] = x;
        for (var j = 0; j < ROW_N; j++) {
          var z = targetAt(x, rowYVals[j]);
          if (st.hparams.noise > 0) z += (Math.random() * 2 - 1) * st.hparams.noise;
          ys[i * ROW_N + j] = z;
        }
      }
      if (st.rowXTrain) st.rowXTrain.dispose();
      if (st.rowYTrain) st.rowYTrain.dispose();
      st.rowXTrain = tf.tensor2d(xs, [ROW_X_N, 1]);
      st.rowYTrain = tf.tensor2d(ys, [ROW_X_N, ROW_N]);
    }

    function makeOptimizer() {
      if (st.opt) st.opt.dispose();
      var lr = st.hparams.lr;
      var opt = st.hparams.optimizer;
      if (opt === "sgd") st.opt = tf.train.sgd(lr);
      else if (opt === "momentum") st.opt = tf.train.momentum(lr, 0.9);
      else if (opt === "rmsprop") st.opt = tf.train.rmsprop(lr);
      else if (opt === "adagrad") st.opt = tf.train.adagrad(lr);
      else if (opt === "adamax") st.opt = tf.train.adamax(lr);
      else st.opt = tf.train.adam(lr);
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
      if (!st.model) return;
      if (st.mode === "row") {
        var xs = new Float32Array(SURF_N);
        for (var xi = 0; xi < SURF_N; xi++) xs[xi] = -1 + 2 * xi / (SURF_N - 1);
        var rows = tf.tidy(function () {
          var input = tf.tensor2d(xs, [SURF_N, 1]);
          return st.model.apply(input).arraySync();
        });
        var surf = new Float32Array(SURF_N * SURF_N);
        for (var i = 0; i < SURF_N; i++) {
          for (var j = 0; j < SURF_N; j++) {
            var y = -1 + 2 * j / (SURF_N - 1);
            var pos = (y + 1) * 0.5 * (ROW_N - 1);
            var j0 = Math.max(0, Math.min(ROW_N - 1, Math.floor(pos)));
            var j1 = Math.min(ROW_N - 1, j0 + 1);
            var u = pos - j0;
            surf[i * SURF_N + j] = rows[i][j0] * (1 - u) + rows[i][j1] * u;
          }
        }
        st.surf = surf;
        return;
      }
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
        var input = isRow ? tf.tensor2d([[st.rowX]], [1, 1]) : tf.tensor2d([[st.probe.x, st.probe.y]], [1, 2]);
        var h1 = st.model.layers[0].apply(input);
        var h2 = st.model.layers[1].apply(h1);
        var out = st.model.layers[2].apply(h2);
        return { a1: Array.from(h1.dataSync()), a2: Array.from(h2.dataSync()), outVec: Array.from(out.dataSync()) };
      });
      st.act = { a1: res.a1, a2: res.a2, outVec: res.outVec };
      st.probe.out = res.outVec[0];
      if (isRow) {
        st.rowPred = res.outVec;
        st.rowTarget = rowYVals.map(function (y) { return targetAt(st.rowX, y); });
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
      renderEquationTeaser();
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
      {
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
      if (st.mode !== "row" && st.trainPoints) {
        for (var tp = 0; tp < st.trainPoints.length; tp++) {
          var point = st.trainPoints[tp];
          var pt = project(point.x, point.y, point.z, f);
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
      ctx.fillText(L("rot · weit weg", "red · far"), lx - 3, ly + 4);
      ctx.fillText(L("grün · nah dran", "green · close"), lx - 3, ly + lh - 4);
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

    function valueColor(v) {
      return mix(C.gold || "#9f9700", C.blue || "#1275ac", (Math.max(-1, Math.min(1, Number(v) || 0)) + 1) / 2);
    }

    function mixHex(a, b, t) {
      function rgb2(h) { h = String(h).replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
      var A = rgb2(a), B = rgb2(b);
      t = Math.max(0, Math.min(1, t));
      function hx(v) { var s = Math.round(v).toString(16); return s.length < 2 ? "0" + s : s; }
      return "#" + hx(A[0] + (B[0] - A[0]) * t) + hx(A[1] + (B[1] - A[1]) * t) + hx(A[2] + (B[2] - A[2]) * t);
    }

    function heatColor(v, maxAbs, useValue) {
      var t = useValue
        ? (Math.max(-1, Math.min(1, Number(v) || 0)) + 1) / 2
        : Math.min(1, Math.abs(Number(v) || 0) / (maxAbs || 1));
      return mixHex(C.gold || "#9f9700", C.blue || "#1275ac", t);
    }

    function heatMatrix(rows, opts) {
      if (!rows || !rows.length) return "\\cdots";
      var maxAbs = 1e-6;
      for (var r = 0; r < rows.length; r++) {
        for (var c = 0; c < rows[r].length; c++) maxAbs = Math.max(maxAbs, Math.abs(Number(rows[r][c]) || 0));
      }
      var body = rows.map(function (row) {
        return row.map(function (v) {
          return "\\colorbox{" + heatColor(v, maxAbs, opts && opts.value) + "}{\\phantom{0}}";
        }).join(" & ");
      }).join(" \\\\ ");
      return "\\begin{pmatrix}" + body + "\\end{pmatrix}";
    }

    function under(tex, label) {
      return "\\underbrace{" + tex + "}_{\\text{" + label + "}}";
    }

    function texNum(v) { var s = Number(v).toFixed(3); return DE ? s.replace(".", "{,}") : s; }
    function texMatrix(rows) {
      return "\\begin{pmatrix}" + rows.map(function (row) {
        return row.map(texNum).join(" & ");
      }).join(" \\\\ ") + "\\end{pmatrix}";
    }
    function texVector(arr) { return texMatrix(arr.map(function (v) { return [v]; })); }
    function texRow(arr) { return texMatrix([arr]); }

    function liveFormulaTex(isRow) {
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var inDim = isRow ? 1 : 2;
      var outDim = isRow ? ROW_N : 1;
      var xVec = isRow ? "x" : "\\begin{pmatrix}x \\\\ y\\end{pmatrix}";
      var w1 = st.live ? heatMatrix(st.live.w1) : "\\cdots";
      var b1 = st.live ? heatMatrix(st.live.b1.map(function (v) { return [v]; })) : "\\cdots";
      var w2 = st.live ? heatMatrix(st.live.w2mat) : "\\cdots";
      var b2 = st.live ? heatMatrix(st.live.b2.map(function (v) { return [v]; })) : "\\cdots";
      var w3 = st.live ? heatMatrix(isRow ? st.live.w3mat : [st.live.w3]) : "\\cdots";
      var b3 = st.live ? heatMatrix(isRow ? st.live.b3.map(function (v) { return [v]; }) : [[st.live.b3[0]]]) : "\\cdots";
      var z = isRow ? heatMatrix((st.act.outVec || []).map(function (v) { return [v]; }), { value: true }) : heatMatrix([[st.probe.out]], { value: true });
      var layer1 = "\\tanh\\!\\left(" +
        under(w1, "W1 (" + h1 + "×" + inDim + ")") +
        under(xVec, "Eingabe " + (isRow ? "x" : "(x,y)") + " (" + inDim + "×1)") +
        "+" + under(b1, "b1 (" + h1 + ")") +
        "\\right)";
      var h1b = under(layer1, "Layer 1");
      var layer2 = "\\tanh\\!\\left(" +
        under(w2, "W2 (" + h2 + "×" + h1 + ")") +
        h1b +
        "+" + under(b2, "b2 (" + h2 + ")") +
        "\\right)";
      var h2b = under(layer2, "Layer 2");
      var out = under(w3, "W3 (" + outDim + "×" + h2 + ")") +
        h2b +
        "+" + under(b3, "b3 (" + outDim + ")");
      return under(out, "Layer 3") + " = " + under(z, "Ausgabe " + (isRow ? "z(y)" : "z") + " (" + outDim + "×1)");
    }

    function abstractFormulaTex(isRow) {
      var x = isRow ? "x" : "\\begin{pmatrix}x \\\\ y\\end{pmatrix}";
      var out = isRow ? "z(y)" : "z";
      return under(
        under("W_3", "Layer 3") + "\\tanh\\!\\left(" +
        under("W_2", "Layer 2") + "\\tanh\\!\\left(" +
        under("W_1", "Layer 1") + under(x, "Eingabe") + "+" + under("b_1", "Bias") +
        "\\right)+" + under("b_2", "Bias") +
        "\\right)+" + under("b_3", "Bias"),
        "Ausgabe " + out
      );
    }

    function numericFormulaTex(isRow) {
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var NL = " \\\\ ";
      if (isRow) {
        var xVal = texNum(st.rowX);
        var w1Mat = st.live ? texMatrix(st.live.w1) : "\\cdots";
        var b1Vec = st.live ? texVector(st.live.b1) : "\\cdots";
        var h1Vec = texVector(st.act.a1 || []);
        var w2Mat = st.live ? texMatrix(st.live.w2mat) : "\\cdots";
        var b2Vec = st.live ? texVector(st.live.b2) : "\\cdots";
        var h2Vec = texVector(st.act.a2 || []);
        var w3Mat = st.live ? texMatrix(st.live.w3mat) : "\\cdots";
        var b3Vec = st.live ? texVector(st.live.b3) : "\\cdots";
        var outVec = texVector(st.act.outVec || []);
        return "\\begin{aligned}" +
          "\\text{layer}_1(x) &= \\tanh\\left(" +
            "\\underbrace{" + w1Mat + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_1\\ (" + h1 + "\\times1)}" +
            "\\underbrace{" + xVal + "}_{\\text{" + (DE ? "Eingabe" : "input") + " }x}" +
            "+ \\underbrace{" + b1Vec + "}_{\\text{Bias }b_1\\ (" + h1 + ")}" +
          "\\right) = \\underbrace{" + h1Vec + "}_{\\text{Layer 1}}" + NL +
          "\\text{layer}_2(h_1) &= \\tanh\\left(" +
            "\\underbrace{" + w2Mat + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_2\\ (" + h1 + "\\times" + h2 + ")}" +
            "\\underbrace{" + h1Vec + "}_{\\text{" + (DE ? "Aktivierung" : "activation") + " }h_1}" +
            "+ \\underbrace{" + b2Vec + "}_{\\text{Bias }b_2\\ (" + h2 + ")}" +
          "\\right) = \\underbrace{" + h2Vec + "}_{\\text{Layer 2}}" + NL +
          "\\text{layer}_3(h_2) &= " +
            "\\underbrace{" + w3Mat + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_3\\ (" + ROW_N + "\\times" + h2 + ")}" +
            "\\underbrace{" + h2Vec + "}_{\\text{" + (DE ? "Aktivierung" : "activation") + " }h_2}" +
            "+ \\underbrace{" + b3Vec + "}_{\\text{Bias }b_3\\ (" + ROW_N + ")}" +
          "= \\underbrace{" + outVec + "}_{\\text{Layer 3}}" +
          "\\end{aligned}";
      }
      var xVec = texMatrix([[st.probe.x], [st.probe.y]]);
      var w1Mat = st.live ? texMatrix(st.live.w1) : "\\cdots";
      var b1Vec = st.live ? texVector(st.live.b1) : "\\cdots";
      var h1Vec = texVector(st.act.a1 || []);
      var w2Mat = st.live ? texMatrix(st.live.w2mat) : "\\cdots";
      var b2Vec = st.live ? texVector(st.live.b2) : "\\cdots";
      var h2Vec = texVector(st.act.a2 || []);
      var w3Row = st.live ? texRow(st.live.w3) : "\\cdots";
      var b3Val = st.live ? texNum(st.live.b3[0]) : "\\cdots";
      var zVal = texNum(st.probe.out);
      return "\\begin{aligned}" +
        "\\text{layer}_1(x,y) &= \\tanh\\left(" +
          "\\underbrace{" + w1Mat + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_1\\ (" + h1 + "\\times2)}" +
          "\\underbrace{" + xVec + "}_{\\text{" + (DE ? "Eingabe" : "input") + " }(x,y)}" +
          "+ \\underbrace{" + b1Vec + "}_{\\text{Bias }b_1\\ (" + h1 + ")}" +
        "\\right) = \\underbrace{" + h1Vec + "}_{\\text{Layer 1}}" + NL +
        "\\text{layer}_2(h_1) &= \\tanh\\left(" +
          "\\underbrace{" + w2Mat + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_2\\ (" + h1 + "\\times" + h2 + ")}" +
          "\\underbrace{" + h1Vec + "}_{\\text{" + (DE ? "Aktivierung" : "activation") + " }h_1}" +
          "+ \\underbrace{" + b2Vec + "}_{\\text{Bias }b_2\\ (" + h2 + ")}" +
        "\\right) = \\underbrace{" + h2Vec + "}_{\\text{Layer 2}}" + NL +
        "\\text{layer}_3(h_2) &= " +
          "\\underbrace{" + w3Row + "}_{\\text{" + (DE ? "Gewichte" : "weights") + " }W_3\\ (1\\times" + h2 + ")}" +
          "\\underbrace{" + h2Vec + "}_{\\text{" + (DE ? "Aktivierung" : "activation") + " }h_2}" +
          "+ \\underbrace{" + b3Val + "}_{\\text{Bias}}" +
        "= \\underbrace{" + zVal + "}_{\\text{Layer 3}}" +
        "\\end{aligned}";
    }

    function tightenHeatmaps(scope) {
      if (!scope) return;
      var tables = scope.querySelectorAll("mtable");
      for (var i = 0; i < tables.length; i++) {
        tables[i].setAttribute("columnspacing", "0em");
        tables[i].setAttribute("rowspacing", "0em");
      }
      var cells = scope.querySelectorAll("mtd");
      for (var j = 0; j < cells.length; j++) cells[j].style.padding = "0";
      var boxes = scope.querySelectorAll("mrow[mathbackground]");
      for (var k = 0; k < boxes.length; k++) boxes[k].style.padding = "0";
    }

    function columnValues(arr) { return (arr || []).map(function (v) { return [v]; }); }

    function equationNum(v) {
      var s = Number(v).toFixed(3);
      return DE ? s.replace(".", ",") : s;
    }

    function matrixText(rows) {
      if (!rows || !rows.length) return "…";
      return rows.map(function (row) {
        return row.map(equationNum).join("  ");
      }).join("\n");
    }

    function vectorText(values) {
      if (!values || !values.length) return "…";
      return values.map(function (v, i) { return (i + 1) + ": " + equationNum(v); }).join("\n");
    }

    function equationHeatData(isRow) {
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var inDim = isRow ? 1 : 2;
      var outDim = isRow ? ROW_N : 1;
      var outRows = isRow ? columnValues(st.act.outVec) : [[st.probe.out]];
      return {
        W1: { label: "W₁ · " + h1 + "×" + inDim, text: matrixText(st.live ? st.live.w1 : null), tex: st.live ? texMatrix(st.live.w1) : "\\cdots" },
        input: {
          label: isRow ? "Eingabe x" : "Eingabe (x,y)",
          text: isRow ? "x = " + equationNum(st.rowX) : "x = " + equationNum(st.probe.x) + "\ny = " + equationNum(st.probe.y),
          tex: isRow ? "x = " + texNum(st.rowX) : "\\begin{pmatrix}x\\\\y\\end{pmatrix} = \\begin{pmatrix}" + texNum(st.probe.x) + "\\\\" + texNum(st.probe.y) + "\\end{pmatrix}"
        },
        b1: { label: "b₁ · " + h1, text: vectorText(st.live ? st.live.b1 : null), tex: st.live ? texVector(st.live.b1) : "\\cdots" },
        W2: { label: "W₂ · " + h2 + "×" + h1, text: matrixText(st.live ? st.live.w2mat : null), tex: st.live ? texMatrix(st.live.w2mat) : "\\cdots" },
        b2: { label: "b₂ · " + h2, text: vectorText(st.live ? st.live.b2 : null), tex: st.live ? texVector(st.live.b2) : "\\cdots" },
        W3: { label: "W₃ · " + outDim + "×" + h2, text: matrixText(st.live ? (isRow ? st.live.w3mat : [st.live.w3]) : null), tex: st.live ? texMatrix(isRow ? st.live.w3mat : [st.live.w3]) : "\\cdots" },
        b3: { label: "b₃ · " + outDim, text: vectorText(st.live ? st.live.b3 : null), tex: st.live ? texVector(st.live.b3) : "\\cdots" },
        z: { label: "Ausgabe z · " + outDim + "×1", text: matrixText(outRows), tex: texMatrix(outRows) },
        layer1: { label: "Layer 1 · h₁ · " + h1, text: vectorText(st.act.a1), tex: texVector(st.act.a1) },
        layer2: { label: "Layer 2 · h₂ · " + h2, text: vectorText(st.act.a2), tex: texVector(st.act.a2) },
        layer3: { label: "Layer 3 · Ausgabe · " + outDim, text: matrixText(outRows), tex: texMatrix(outRows) }
      };
    }

    function decorateUnderbraceLabels(scope) {
      if (!scope) return;
      var texts = scope.querySelectorAll("mtext");
      for (var i = 0; i < texts.length; i++) {
        var textEl = texts[i];
        var text = textEl.textContent.replace(/\s+/g, " ").trim();
        if (/^Layer\s*[123]$/i.test(text)) textEl.classList.add("ls-d3-layer-label");
        else if (/^(Ausgabe|Eingabe)/i.test(text)) textEl.classList.add("ls-d3-eq-label");
      }
    }

    function decorateEquation(scope, data) {
      if (!scope) return;
      scope._heatData = data;
      function directUnderLabel(munder) {
        for (var child = munder.firstElementChild; child; child = child.nextElementSibling) {
          if (child.tagName && child.tagName.toLowerCase() === "mtext") return child;
        }
        return null;
      }
      var tables = scope.querySelectorAll("mtable");
      for (var i = 0; i < tables.length; i++) {
        var table = tables[i];
        var munder = null, labelEl = null, scan = table;
        while (scan && scan !== scope) {
          if (scan.tagName && scan.tagName.toLowerCase() === "munder") {
            var candidate = directUnderLabel(scan);
            if (candidate) { munder = scan; labelEl = candidate; break; }
          }
          scan = scan.parentElement;
        }
        var label = labelEl ? labelEl.textContent.replace(/\s+/g, " ").trim() : "";
        var key = "";
        if (/^W1/i.test(label)) key = "W1";
        else if (/^W2/i.test(label)) key = "W2";
        else if (/^W3/i.test(label)) key = "W3";
        else if (/^b1/i.test(label)) key = "b1";
        else if (/^b2/i.test(label)) key = "b2";
        else if (/^b3/i.test(label)) key = "b3";
        else if (/^Eingabe/i.test(label)) key = "input";
        else if (/^Ausgabe/i.test(label)) key = "z";
        if (key) {
          table.setAttribute("data-eq-tip", key);
          if (munder) munder.setAttribute("data-eq-tip", key);
        }
      }
      var texts = scope.querySelectorAll("mtext");
      for (var j = 0; j < texts.length; j++) {
        var textEl = texts[j];
        var text = textEl.textContent.replace(/\s+/g, " ").trim();
        var layerMatch = /^Layer\s*([123])$/i.exec(text);
        if (layerMatch) {
          textEl.classList.add("ls-d3-layer-label");
          var layerUnder = textEl.closest ? textEl.closest("munder") : null;
          if (layerUnder) layerUnder.setAttribute("data-eq-tip", "layer" + layerMatch[1]);
        } else if (/^(Ausgabe|Eingabe)/i.test(text)) {
          textEl.classList.add("ls-d3-eq-label");
          var labelUnder = textEl.closest ? textEl.closest("munder") : null;
          if (labelUnder) labelUnder.setAttribute("data-eq-tip", /^Eingabe/i.test(text) ? "input" : "z");
        }
      }
    }

    function placeEquationTip(x, y) {
      if (!eqTip || eqTip.hidden) return;
      var pad = 14;
      var w = eqTip.offsetWidth, h = eqTip.offsetHeight;
      var left = x + pad, top = y + pad;
      if (left + w > window.innerWidth - 8) left = x - w - pad;
      if (top + h > window.innerHeight - 8) top = y - h - pad;
      eqTip.style.left = Math.max(8, left) + "px";
      eqTip.style.top = Math.max(8, top) + "px";
    }

    function hideEquationTip() {
      eqTipKey = null;
      if (eqTip) eqTip.hidden = true;
    }

    function fillEquationTip(data) {
      if (!data || !eqTip) return;
      eqTip.innerHTML = '<div class="ls-d3-tip-label">' + api.esc(data.label) + '</div>' +
        '<div class="ls-math" data-tex="' + api.esc(data.tex || "") + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(data.tex || "") + '</code></div>';
      if (api.typeset) { try { api.typeset(eqTip); } catch (e) {} }
      tightenHeatmaps(eqTip);
    }
    function showEquationTip(key, x, y) {
      var data = equationMath && equationMath._heatData ? equationMath._heatData[key] : null;
      if (!data || !eqTip) { hideEquationTip(); return; }
      eqTipKey = key;
      eqTipX = x;
      eqTipY = y;
      fillEquationTip(data);
      eqTip.hidden = false;
      placeEquationTip(x, y);
    }

    function onEquationPointerMove(e) {
      var node = e.target && e.target.closest ? e.target.closest("[data-eq-tip]") : null;
      if (!node || !equationMath || !equationMath.contains(node)) { hideEquationTip(); return; }
      showEquationTip(node.getAttribute("data-eq-tip"), e.clientX, e.clientY);
    }

    function refreshEquationTip() {
      if (!eqTip || eqTip.hidden || !eqTipKey) return;
      var data = equationMath && equationMath._heatData ? equationMath._heatData[eqTipKey] : null;
      if (!data) { hideEquationTip(); return; }
      fillEquationTip(data);
      placeEquationTip(eqTipX, eqTipY);
    }

    function renderEquationTeaser(force) {
      if (!equationMath) return;
      if (formulaModal && !formulaModal.hidden) return;
      var tex = liveFormulaTex(st.mode === "row");
      if (!force && tex === st.lastEquationTex) return;
      var now = performance.now();
      if (!force && now - st.lastEquation < 450) return;
      st.lastEquation = now;
      st.lastEquationTex = tex;
      equationMath.innerHTML = '<div class="ls-math" data-tex="' + api.esc(tex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(tex) + '</code></div>';
      if (api.typeset) { try { api.typeset(equationMath); } catch (e) {} }
      tightenHeatmaps(equationMath);
      decorateEquation(equationMath, equationHeatData(st.mode === "row"));
      refreshEquationTip();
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
        if (lossTip) lossTip.textContent = L("Epoche 0 · Loss –", "Epoch 0 · Loss –");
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
      var epoch = Math.floor((last.s * BATCH) / (st.mode === "row" ? ROW_X_N : st.hparams.trainN * st.hparams.trainN));
      if (lossTip) lossTip.textContent = L("Epoche ", "Epoch ") + epoch + " · Loss " + last.l.toFixed(5);
    }

    function renderLiveFormula(force) {
      if (!formulaMath) return;
      if (!force && formulaModal && formulaModal.hidden) return;
      var now = performance.now();
      if (!force && st.live && now - st.lastFormula < 500) return;
      st.lastFormula = now;
      var h1 = st.hparams.h1, h2 = st.hparams.h2;
      var isRow = st.mode === "row";
      var abstractTex = abstractFormulaTex(isRow);
      var layerTex = numericFormulaTex(isRow);
      var scrollTop = formulaMath.scrollTop, scrollLeft = formulaMath.scrollLeft;
      formulaMath.innerHTML =
        '<div class="ls-d3-formula-block"><div class="ls-d3-formula-kicker">' + (DE ? 'abstrakt' : 'abstract') + '</div><div class="ls-math" data-tex="' + api.esc(abstractTex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(abstractTex) + '</code></div></div>' +
        '<div class="ls-d3-formula-block"><div class="ls-d3-formula-kicker">' + (DE ? 'die drei Layer live · Zahlen' : 'the three layers live · numbers') + '</div><div class="ls-math" data-tex="' + api.esc(layerTex) + '" data-tex-display="true"><code class="ls-tex-source">' + api.esc(layerTex) + '</code></div></div>';
      if (api.typeset) { try { api.typeset(formulaMath); } catch (e) {} }
      decorateUnderbraceLabels(formulaMath);
      formulaMath.scrollTop = scrollTop;
      formulaMath.scrollLeft = scrollLeft;
      if (formulaCaption) {
        var params = isRow
          ? (2 * h1 + h1 * h2 + h2 + ROW_N * h2 + ROW_N)
          : (3 * h1 + h1 * h2 + 2 * h2 + 1);
        formulaCaption.innerHTML = DE
          ? 'live · ' + (isRow ? '1 → ' + h1 + ' → ' + h2 + ' → ' + ROW_N + ' · 1D→2D-Fläche exportiert' : '2 → ' + h1 + ' → ' + h2 + ' → 1') + ' · <b>' + params + ' Zahlen</b> · die volle Formel zeigt die aktuellen Werte; die Kurzform auf der Seite nutzt Heatmaps.'
          : 'live · ' + (isRow ? '1 → ' + h1 + ' → ' + h2 + ' → ' + ROW_N + ' · 1D→2D surface exported' : '2 → ' + h1 + ' → ' + h2 + ' → 1') + ' · <b>' + params + ' numbers</b> · the full formula shows the current values; the short form on the page uses heatmaps.';
      }
      renderEquationTeaser(force);
    }

    function surfacePointArrays() {
      var n = SURF_N * SURF_N;
      var xs = new Float32Array(n);
      var ys = new Float32Array(n);
      for (var gi = 0; gi < SURF_N; gi++) {
        for (var gj = 0; gj < SURF_N; gj++) {
          var k = gi * SURF_N + gj;
          xs[k] = -1 + 2 * gi / (SURF_N - 1);
          ys[k] = -1 + 2 * gj / (SURF_N - 1);
        }
      }
      return { xs: xs, ys: ys };
    }

    function validateExpression(expr) {
      var text = String(expr || "").trim();
      if (!text) return "empty";
      if (text.length > 240) return "too long";
      var allowed = { x: 1, y: 1, sin: 1, cos: 1, tan: 1, abs: 1, sqrt: 1, exp: 1, log: 1, pow: 1, min: 1, max: 1, floor: 1, ceil: 1, round: 1, PI: 1, E: 1 };
      var ids = text.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
      for (var i = 0; i < ids.length; i++) if (!allowed[ids[i]]) return "identifier " + ids[i];
      var rest = text.replace(/[A-Za-z_][A-Za-z0-9_]*/g, "");
      if (/[^0-9+\-*/().,\s^]/.test(rest)) return "character";
      return null;
    }

    function evaluateCustomExpression(expr, callback) {
      var pts = surfacePointArrays();
      var workerCode = [
        "self.onmessage = function (e) {",
        "  try {",
        "    var expr = String(e.data.expr || '').replace(/\\^/g, '**');",
        "    var fn = new Function('x', 'y', 'with (Math) { return (' + expr + '); }');",
        "    var xs = e.data.xs, ys = e.data.ys, out = new Float32Array(xs.length);",
        "    for (var i = 0; i < xs.length; i++) {",
        "      var v = fn(xs[i], ys[i]);",
        "      if (!isFinite(v)) throw new Error('not finite');",
        "      out[i] = v;",
        "    }",
        "    self.postMessage({ ok: true, values: out }, [out.buffer]);",
        "  } catch (err) { self.postMessage({ ok: false, error: String(err && err.message || err) }); }",
        "};"
      ].join("\n");
      var url = URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" }));
      var worker = new Worker(url);
      var finished = false;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        worker.terminate();
        URL.revokeObjectURL(url);
        callback("timeout");
      }, 2500);
      worker.onmessage = function (e) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        if (e.data && e.data.ok) callback(null, e.data.values);
        else callback(e.data && e.data.error || "error");
      };
      worker.onerror = function () {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        callback("worker error");
      };
      worker.postMessage({ expr: expr, xs: pts.xs, ys: pts.ys });
    }

    function applyDataset(name) {
      st.dataset = name;
      st.datasetFn = datasetFnFor(name);
      st.customValues = null;
      rebuildTarget();
      buildData();
      buildRowData();
      resetNetwork();
      updateUi();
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
      if (xValueInput) xValueInput.value = (isRow ? st.rowX : st.probe.x).toFixed(2);
      if (yValueLabel) yValueLabel.style.display = isRow ? "none" : "";
      if (yValueInput) yValueInput.value = st.probe.y.toFixed(2);
      if (h1LiveInput) h1LiveInput.value = String(st.hparams.h1);
      if (h2LiveInput) h2LiveInput.value = String(st.hparams.h2);
      if (statusEl) {
        var shape = isRow
          ? "1 → " + st.hparams.h1 + " → " + st.hparams.h2 + " → " + ROW_N + " · 1D→2D"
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
    function applyTopology() {
      if (!st.ready) return;
      st.hparams.h1 = Math.max(2, Math.min(16, Math.round(Number(h1LiveInput && h1LiveInput.value) || st.hparams.h1)));
      st.hparams.h2 = Math.max(2, Math.min(16, Math.round(Number(h2LiveInput && h2LiveInput.value) || st.hparams.h2)));
      if (h1Input) h1Input.value = String(st.hparams.h1);
      if (h2Input) h2Input.value = String(st.hparams.h2);
      st.lastFormula = 0;
      buildData();
      buildRowData();
      resetNetwork();
      renderLiveFormula(true);
      updateUi();
    }
    if (xValueInput) xValueInput.addEventListener("input", function () {
      var v = Math.max(-1, Math.min(1, Number(xValueInput.value) || 0));
      if (st.mode === "row") st.rowX = v;
      else st.probe.x = v;
      st.lastFormula = 0;
      updateNetwork();
      if (formulaModal && !formulaModal.hidden) renderLiveFormula(true);
      else renderEquationTeaser(true);
      updateUi();
    });
    if (yValueInput) yValueInput.addEventListener("input", function () {
      st.probe.y = Math.max(-1, Math.min(1, Number(yValueInput.value) || 0));
      st.lastFormula = 0;
      updateNetwork();
      if (formulaModal && !formulaModal.hidden) renderLiveFormula(true);
      else renderEquationTeaser(true);
      updateUi();
    });
    if (h1LiveInput) h1LiveInput.addEventListener("change", applyTopology);
    if (h2LiveInput) h2LiveInput.addEventListener("change", applyTopology);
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
    if (noiseInput) noiseInput.addEventListener("input", function () { if (noiseOut) noiseOut.textContent = DE_NUM(noiseInput.value, 3); });
    if (trainNInput) trainNInput.addEventListener("input", function () { if (trainNOut) trainNOut.textContent = trainNInput.value; });
    if (datasetSelect) datasetSelect.addEventListener("change", function () {
      var name = datasetSelect.value;
      if (name === "custom") {
        if (customPanel) customPanel.hidden = false;
        setCustomStatus("", "");
        return;
      }
      if (customPanel) customPanel.hidden = true;
      if (!st.ready) return;
      applyDataset(name);
    });
    if (customExpr) customExpr.addEventListener("input", function () {
      if (customApply) customApply.disabled = false;
      setCustomStatus("", "");
    });
    if (customApply) customApply.addEventListener("click", function () {
      if (!st.ready || !customExpr) return;
      var expr = customExpr.value.trim();
      var invalid = validateExpression(expr);
      if (invalid) {
        setCustomStatus(L("Ungültige Funktion: ", "Invalid function: ") + invalid, "error");
        return;
      }
      customApply.disabled = true;
      setCustomStatus(L("Prüfe Funktion …", "Checking function …"), "pending");
      evaluateCustomExpression(expr, function (err, values) {
        customApply.disabled = false;
        if (err) {
          setCustomStatus(L("Fehler: ", "Error: ") + customErrorMessage(err), "error");
          return;
        }
        st.customValues = values;
        st.dataset = "custom";
        st.datasetFn = null;
        rebuildTarget();
        buildData();
        buildRowData();
        resetNetwork();
        updateUi();
        setCustomStatus(L("Übernommen.", "Applied."), "ok");
      });
    });
    if (applyBtn) applyBtn.addEventListener("click", function () {
      st.hparams.lr = Math.max(0.001, Math.min(0.08, Number(lrInput && lrInput.value) || 0.02));
      st.hparams.h1 = Math.max(2, Math.min(16, Math.round(Number(h1Input && h1Input.value) || 8)));
      st.hparams.h2 = Math.max(2, Math.min(16, Math.round(Number(h2Input && h2Input.value) || 8)));
      st.hparams.optimizer = optimizerSelect ? optimizerSelect.value : "adam";
      st.hparams.noise = Math.max(0, Math.min(0.15, Number(noiseInput && noiseInput.value) || 0));
      st.hparams.trainN = Math.max(5, Math.min(15, Math.round(Number(trainNInput && trainNInput.value) || TRAIN_N)));
      if (lrOut) lrOut.textContent = DE_NUM(st.hparams.lr, 3);
      if (h1Out) h1Out.textContent = String(st.hparams.h1);
      if (h2Out) h2Out.textContent = String(st.hparams.h2);
      if (noiseOut) noiseOut.textContent = DE_NUM(st.hparams.noise, 3);
      if (trainNOut) trainNOut.textContent = String(st.hparams.trainN);
      st.lastFormula = 0;
      if (!st.ready) return;
      buildData();
      buildRowData();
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
    function openFormulaModal() {
      if (!formulaModal) return;
      hideEquationTip();
      formulaModal.hidden = false;
      st.lastFormula = 0;
      renderLiveFormula(true);
      if (formulaClose) formulaClose.focus();
    }
    function closeFormulaModal() {
      if (formulaModal) formulaModal.hidden = true;
      renderEquationTeaser(true);
    }
    if (equationOpen) equationOpen.addEventListener("click", openFormulaModal);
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
    if (equationMath) {
      equationMath.addEventListener("pointermove", onEquationPointerMove);
      equationMath.addEventListener("pointerleave", hideEquationTip);
      equationMath.addEventListener("pointerdown", hideEquationTip);
      equationMath.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest("[data-eq-tip]")) openFormulaModal();
      });
    }
    function onTheme() {
      C = api.colors();
      st.lastEquationTex = "";
      renderEquationTeaser(true);
      if (formulaModal && !formulaModal.hidden) renderLiveFormula(true);
    }
    window.addEventListener("tm:theme", onTheme);
    function onVis() { if (document.hidden || !st.visible) { if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; } else if (!st.raf && !st.dead) { st.raf = requestAnimationFrame(frame); } }
    document.addEventListener("visibilitychange", onVis);

    if (optimizerSelect) optimizerSelect.value = st.hparams.optimizer;
    if (datasetSelect) datasetSelect.value = st.dataset;
    if (noiseInput) noiseInput.value = String(st.hparams.noise);
    if (noiseOut) noiseOut.textContent = DE_NUM(st.hparams.noise, 3);
    if (trainNInput) trainNInput.value = String(st.hparams.trainN);
    if (trainNOut) trainNOut.textContent = String(st.hparams.trainN);
    updateUi();
    renderEquationTeaser(true);
    boot();

    return {
      update: function () {},
      resume: function () { st.visible = true; if (!st.raf && !st.dead) st.raf = requestAnimationFrame(frame); },
      pause: function () { st.visible = false; if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; },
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
        if (eqTip && eqTip.parentNode) eqTip.parentNode.removeChild(eqTip);
        el.remove();
      }
    };
  }

  core.register("deep3d", deep3dScene);
})();
