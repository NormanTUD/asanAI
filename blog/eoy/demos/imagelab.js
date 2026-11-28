(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  var RES = 150;
  var PIXELS = RES * RES;
  var OCTAVES = 5;
  var INPUT_DIM = 2 + 4 * OCTAVES;
  var LAYERS = [96, 96, 96, 96];
  var BATCH = 256;
  var LR = 0.01;
  var SPS = 50;
  var VIEW_N = 120;
  var HISTORY_MAX = 520;
  var OPERA = "opera.jpg";
  var OPTIMIZERS = {
    adam: {
      label: "Adam", lr: 0.01, min: 0.0005, max: 0.05, step: 0.0005,
      make: function (lr) { return tf.train.adam(lr); }
    },
    sgd: {
      label: "SGD", lr: 0.05, min: 0.001, max: 0.3, step: 0.001,
      make: function (lr) { return tf.train.sgd(lr); }
    },
    momentum: {
      label: "Momentum", lr: 0.02, min: 0.001, max: 0.2, step: 0.001,
      make: function (lr) { return tf.train.momentum(lr, 0.9); }
    },
    rmsprop: {
      label: "RMSProp", lr: 0.01, min: 0.0005, max: 0.05, step: 0.0005,
      make: function (lr) { return tf.train.rmsprop(lr); }
    },
    adagrad: {
      label: "Adagrad", lr: 0.05, min: 0.001, max: 0.3, step: 0.001,
      make: function (lr) { return tf.train.adagrad(lr); }
    },
    adamax: {
      label: "Adamax", lr: 0.01, min: 0.0005, max: 0.05, step: 0.0005,
      make: function (lr) { return tf.train.adamax(lr); }
    }
  };

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function nextSeed() {
    return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1;
  }

  function encodePoint(out, o, x, y) {
    out[o++] = x;
    out[o++] = y;
    for (var k = 0; k < OCTAVES; k++) {
      var freq = Math.PI * Math.pow(2, k);
      out[o++] = Math.sin(freq * x);
      out[o++] = Math.cos(freq * x);
      out[o++] = Math.sin(freq * y);
      out[o++] = Math.cos(freq * y);
    }
    return o;
  }

  function waitTf(asset) {
    if (window.tf) return Promise.resolve(window.tf);
    if (window.__eoyTfPromise) return window.__eoyTfPromise;
    window.__eoyTfPromise = new Promise(function (resolve, reject) {
      var done = false;
      var poll = 0;
      function finish(ok) {
        if (done) return;
        done = true;
        if (poll) clearInterval(poll);
        if (window.tf) resolve(window.tf);
        else if (ok) setTimeout(function () {
          if (window.tf) resolve(window.tf);
          else reject(new Error("tf"));
        }, 60);
        else reject(new Error("tf"));
      }
      var existing = document.querySelector('script[src*="tf.min.js"]');
      if (existing) {
        existing.addEventListener("load", function () { finish(true); });
        existing.addEventListener("error", function () { finish(false); });
        var tries = 0;
        poll = setInterval(function () {
          if (window.tf) finish(true);
          else if (++tries > 240) finish(false);
        }, 50);
        return;
      }
      var script = document.createElement("script");
      script.src = asset || "assets/tf.min.js";
      script.async = true;
      script.onload = function () { finish(true); };
      script.onerror = function () { finish(false); };
      document.head.appendChild(script);
    });
    var promise = window.__eoyTfPromise;
    promise.catch(function () {
      if (window.__eoyTfPromise === promise) window.__eoyTfPromise = null;
    });
    return promise;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("image")); };
      img.src = src;
    });
  }

  function fallbackImage() {
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    var x = c.getContext("2d");
    var bg = x.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, "#e9f3ee");
    bg.addColorStop(0.5, "#d6e8f0");
    bg.addColorStop(1, "#f3efe0");
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 9; i++) {
      var cx = 90 + (i * 97) % 350;
      var cy = 80 + (i * 61) % 360;
      var r = 40 + (i * 37) % 130;
      var g = x.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, ["#63a44b", "#1275ac", "#9f9700", "#9185be"][i % 4]);
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, r, 0, Math.PI * 2);
      x.fill();
    }
    var img = new Image();
    return new Promise(function (resolve, reject) {
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("image")); };
      img.src = c.toDataURL("image/png");
    });
  }

  function imageScene(root, api) {
    var DE = api.lang === "de";
    function L(de, en) { return DE ? de : en; }

    var el = document.createElement("div");
    el.className = "ls-imagelab";
    el.innerHTML =
      '<div class="ls-il-topline">' +
        '<span class="ls-il-kicker">' + L("Bild als Funktion", "An image as a function") + '</span>' +
        '<span class="ls-il-topright">' +
          '<span class="ls-il-optchip" aria-live="polite"></span>' +
          '<span class="ls-il-formula">' + L("Ziel 150 &times; 150 &times; 3 &middot; Output 150 &times; 150 &times; 3 &middot; 4 &times; 96 tanh &middot; Fourier-Features", "Target 150 &times; 150 &times; 3 &middot; Output 150 &times; 150 &times; 3 &middot; 4 &times; 96 tanh &middot; Fourier features") + '</span>' +
        '</span>' +
      '</div>' +
      '<div class="ls-il-grid">' +
        '<figure class="ls-il-card ls-il-target">' +
          '<div class="ls-il-cardhead"><span>' + L("Ziel", "Target") + '</span><span class="ls-il-meta">150 &times; 150 &times; 3</span></div>' +
          '<div class="ls-il-canvaswrap"><canvas class="ls-il-target-canvas" role="img" aria-label="' + L("Zielbild: das Beispiel, zentriert auf 150 mal 150 Pixel und in Farbe.", "Target image: the example, centre-cropped to 150 by 150 pixels and in colour.") + '"></canvas></div>' +
          '<figcaption class="ls-il-caption"><span class="ls-il-name">' + L("Opera (Beispiel)", "Opera (example)") + '</span><span>' + L("67.500 Werte", "67,500 values") + '</span></figcaption>' +
        '</figure>' +
        '<figure class="ls-il-card ls-il-pred">' +
          '<div class="ls-il-cardhead"><span>Output</span><span class="ls-il-live"><i></i><span class="ls-il-live-label">' + L("Lädt", "Loading") + '</span></span></div>' +
          '<div class="ls-il-canvaswrap"><canvas class="ls-il-pred-canvas" role="img" aria-label="' + L("Output: für jede Koordinate eine Farbe.", "Output: a colour for every coordinate.") + '"></canvas><div class="ls-il-wait" id="ls-il-pred-wait"><span class="ls-il-spinner" aria-hidden="true"></span><span class="ls-il-wait-text" role="status">' + L("Netz rechnet …", "Network computing …") + '</span></div></div>' +
          '<figcaption class="ls-il-caption"><span>150 &times; 150 &times; 3</span><span class="ls-il-epoch">' + L("Epoche", "Epoch") + ' <b>0</b></span></figcaption>' +
        '</figure>' +
        '<div class="ls-il-card ls-il-loss">' +
          '<div class="ls-il-cardhead"><span>Loss</span><span class="ls-il-lossval">–</span></div>' +
          '<div class="ls-il-losschart"><canvas class="ls-il-loss-canvas" role="img" aria-label="' + L("Loss-Kurve: zeigt, wie der Fehler während des Trainings fällt.", "Loss curve: shows how the error falls during training.") + '"></canvas><div class="ls-il-wait" id="ls-il-loss-wait"><span class="ls-il-spinner" aria-hidden="true"></span><span class="ls-il-wait-text" role="status">' + L("warte auf Loss …", "waiting for loss …") + '</span></div></div>' +
          '<div class="ls-il-losscaption"><span>' + L("bester", "best") + ' <b class="ls-il-best">–</b></span><span>MSE</span></div>' +
          '<div class="ls-il-lossphase" aria-live="polite">' + L("warte auf Loss …", "waiting for loss …") + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ls-il-bar">' +
        '<div class="ls-il-status" aria-live="polite"><span class="ls-il-status-dot"></span><span class="ls-il-status-text">' + L("Netz wird vorbereitet …", "Preparing network …") + '</span></div>' +
        '<div class="ls-il-controls">' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-il-toggle is-start" disabled data-tip="' + L("Startet oder stoppt das Training. Das Netz lernt nur, solange diese Folie aktiv ist.", "Starts or stops training. The network learns only while this slide is active.") + '">' + L("Training starten", "Start training") + '</button>' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-il-reset" disabled data-tip="' + L("Baut das Netz mit neuen Zufallsgewichten neu und startet das Training von vorn.", "Rebuilds the network with new random weights and starts training from scratch.") + '">' + L("Training neu starten", "Restart training") + '</button>' +
        '</div>' +
      '</div>' +
      '<details class="ls-il-formulas">' +
        '<summary><span>' + L("Formeln (live)", "Formulas (live)") + '</span><span class="ls-il-formulas-hint"><i></i><span class="ls-il-formulas-hint-text">' + L("live", "live") + '</span></span></summary>' +
        '<div class="ls-il-formulas-body">' +
          '<div class="ls-il-formulas-meta" aria-live="polite"></div>' +
          '<div class="ls-il-heatmaps" id="ls-il-heatmaps" hidden>' +
            '<div class="ls-il-heat-title"><span>' + L("Gewichte live", "Weights live") + '</span><span class="ls-il-heat-live"><i></i>' + L("live", "live") + '</span></div>' +
            '<div class="ls-il-heat-grid" id="ls-il-heat-grid"></div>' +
          '</div>' +
          '<div class="ls-il-formulas-math"></div>' +
        '</div>' +
      '</details>' +
      '<details class="ls-il-optional">' +
        '<summary><span>' + L("Eigenes Bild, Grenzen, Optimizer, Lernrate", "Own image, limits, optimizer, learning rate") + '</span><span class="ls-il-optional-hint">' + L("optional", "optional") + '</span></summary>' +
        '<div class="ls-il-optional-body">' +
          '<div class="ls-il-uploadrow">' +
            '<label class="ls-btn ls-btn--tiny ls-il-upload">' + L("Eigenes Bild", "Own image") + '<input type="file" class="ls-il-file" accept="image/*"></label>' +
            '<button type="button" class="ls-btn ls-btn--tiny ls-il-restore">Opera</button>' +
            '<span class="ls-il-filename">' + L("Opera (Beispiel)", "Opera (example)") + '</span>' +
          '</div>' +
          '<p class="ls-il-hint">' + L("Zentriert auf 150 × 150 × 3. Uploads bleiben im Browser.", "Centre-cropped to 150 × 150 × 3. Uploads stay in the browser.") + '</p>' +
          '<div class="ls-il-extrarow">' +
            '<label class="ls-il-check"><input type="checkbox" class="ls-il-extrap"> ' + L("Außerhalb des gelernten Bereichs", "Outside the trained region") + '</label>' +
            '<label class="ls-il-range">' + L("Rand", "Margin") + ' <output class="ls-il-factor">1,5×</output><input type="range" class="ls-il-factorinput" min="1.05" max="3" step="0.05" value="1.5" disabled></label>' +
          '</div>' +
          '<p class="ls-il-hint ls-il-extranote">' + L("Das Netz kennt nur x, y ∈ [−1, 1].", "The network only knows x, y ∈ [−1, 1].") + '</p>' +
          '<div class="ls-il-extrarow ls-il-optrow">' +
            '<label class="ls-il-selectlabel">' + L("Optimizer", "Optimizer") + ' <select class="ls-select ls-il-optselect"></select></label>' +
            '<label class="ls-il-range">' + L("Lernrate", "Learning rate") + ' <output class="ls-il-lrout">0,0100</output><input type="range" class="ls-il-lrinput" min="0.0005" max="0.05" step="0.0005" value="0.01"></label>' +
          '</div>' +
          '<p class="ls-il-hint ls-il-lrhint">' + L("Adam, Standard 0,01. Ein Wechsel setzt den Optimizer-Zustand zurück.", "Adam, default 0.01. Switching resets the optimizer state.") + '</p>' +
        '</div>' +
      '</details>';
    root.appendChild(el);

    var targetCv = el.querySelector(".ls-il-target-canvas");
    var predCv = el.querySelector(".ls-il-pred-canvas");
    var predWait = el.querySelector("#ls-il-pred-wait");
    var lossCv = el.querySelector(".ls-il-loss-canvas");
    var lossWait = el.querySelector("#ls-il-loss-wait");
    var lossVal = el.querySelector(".ls-il-lossval");
    var bestVal = el.querySelector(".ls-il-best");
    var lossPhase = el.querySelector(".ls-il-lossphase");
    var epochEl = el.querySelector(".ls-il-epoch b");
    var liveEl = el.querySelector(".ls-il-live");
    var liveLabel = el.querySelector(".ls-il-live-label");
    var statusEl = el.querySelector(".ls-il-status");
    var statusText = el.querySelector(".ls-il-status-text");
    var toggleBtn = el.querySelector(".ls-il-toggle");
    var resetBtn = el.querySelector(".ls-il-reset");
    var fileInput = el.querySelector(".ls-il-file");
    var fileName = el.querySelector(".ls-il-filename");
    var targetName = el.querySelector(".ls-il-target .ls-il-name");
    var restoreBtn = el.querySelector(".ls-il-restore");
    var extrapCheck = el.querySelector(".ls-il-extrap");
    var factorOut = el.querySelector(".ls-il-factor");
    var factorInput = el.querySelector(".ls-il-factorinput");
    var extraNote = el.querySelector(".ls-il-extranote");
    var lrInput = el.querySelector(".ls-il-lrinput");
    var lrOut = el.querySelector(".ls-il-lrout");
    var lrHint = el.querySelector(".ls-il-lrhint");
    var optSelect = el.querySelector(".ls-il-optselect");
    var optChip = el.querySelector(".ls-il-optchip");
    var formulasEl = el.querySelector(".ls-il-formulas");
    var formulasBody = el.querySelector(".ls-il-formulas-body");
    var formulasMath = el.querySelector(".ls-il-formulas-math");
    var formulasMeta = el.querySelector(".ls-il-formulas-meta");
    var formulasHint = el.querySelector(".ls-il-formulas-hint");
    var heatmapsEl = el.querySelector("#ls-il-heatmaps");
    var heatGrid = el.querySelector("#ls-il-heat-grid");
    var grid = el.querySelector(".ls-il-grid");

    var C = api.colors();
    var formulasOpen = false, formulasVisible = false, lastFormulaAt = 0, formulaIO = null;
    var formulaHeatSignature = "", heatSlots = [];
    var st = {
      dead: false,
      booting: false,
      ready: false,
      active: false,
      running: false,
      userPaused: false,
      model: null,
      opt: null,
      xTrain: null,
      yTrain: null,
      xView: null,
      viewN: 0,
      viewFactor: 1.5,
      viewToken: 0,
      viewData: null,
      viewBusy: false,
      pred: null,
      predBusy: false,
      predDirty: true,
      pendingLoss: null,
      target: null,
      targetOff: null,
      step: 0,
      seen: 0,
      loss: NaN,
      best: Infinity,
      history: [],
      gen: 0,
      extrap: false,
      idx: new Int32Array(BATCH),
      off: document.createElement("canvas"),
      raf: 0,
      lastTs: 0,
      acc: 0,
      lastTrainPred: 0,
      lastViewPred: 0,
      startTimer: 0,
      predTimer: 0,
      hoverStep: null,
      hoverTrained: false,
      webgl: true,
      lr: LR,
      optimizer: "adam"
    };
    var rng = mulberry32(1);
    var lossGeom = null;
    var lossTip = null;

    function preprocess(img) {
      if (!img) return false;
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      if (!iw || !ih) return false;
      var side = Math.min(iw, ih);
      var sx = (iw - side) / 2;
      var sy = (ih - side) / 2;
      var preview = document.createElement("canvas");
      preview.width = 256;
      preview.height = 256;
      var pctx = preview.getContext("2d");
      if (!pctx) return false;
      pctx.imageSmoothingEnabled = true;
      pctx.imageSmoothingQuality = "high";
      pctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
      var c = document.createElement("canvas");
      c.width = RES;
      c.height = RES;
      var ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return false;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(preview, 0, 0, 256, 256, 0, 0, RES, RES);
      var data;
      try {
        data = ctx.getImageData(0, 0, RES, RES).data;
      } catch (e) {
        return false;
      }
      var target = new Float32Array(PIXELS * 3);
      for (var i = 0; i < PIXELS; i++) {
        target[i * 3] = data[i * 4] / 255;
        target[i * 3 + 1] = data[i * 4 + 1] / 255;
        target[i * 3 + 2] = data[i * 4 + 2] / 255;
      }
      st.target = target;
      st.targetOff = c;
      return true;
    }

    function buildTrainTensors() {
      if (!window.tf || !st.target) return;
      var feats = new Float32Array(PIXELS * INPUT_DIM);
      var labels = new Float32Array(PIXELS * 3);
      var o = 0;
      for (var row = 0; row < RES; row++) {
        for (var col = 0; col < RES; col++) {
          var idx = row * RES + col;
          var x = ((col + 0.5) / RES) * 2 - 1;
          var y = ((row + 0.5) / RES) * 2 - 1;
          o = encodePoint(feats, o, x, y);
          labels[idx * 3] = st.target[idx * 3];
          labels[idx * 3 + 1] = st.target[idx * 3 + 1];
          labels[idx * 3 + 2] = st.target[idx * 3 + 2];
        }
      }
      var oldX = st.xTrain;
      var oldY = st.yTrain;
      st.xTrain = tf.tensor2d(feats, [PIXELS, INPUT_DIM]);
      st.yTrain = tf.tensor2d(labels, [PIXELS, 3]);
      if (oldX) setTimeout(function () { try { oldX.dispose(); } catch (e) {} }, 4000);
      if (oldY) setTimeout(function () { try { oldY.dispose(); } catch (e) {} }, 4000);
    }

    function makeModel(seed) {
      var model = tf.sequential();
      for (var i = 0; i < LAYERS.length; i++) {
        model.add(tf.layers.dense({
          inputShape: i === 0 ? [INPUT_DIM] : undefined,
          units: LAYERS[i],
          activation: "tanh",
          kernelInitializer: tf.initializers.glorotUniform({ seed: (seed + i * 2654435761) >>> 0 }),
          biasInitializer: "zeros"
        }));
      }
      model.add(tf.layers.dense({
        units: 3,
        activation: "linear",
        kernelInitializer: tf.initializers.glorotUniform({ seed: (seed ^ 0x9E3779B9) >>> 0 }),
        biasInitializer: "zeros"
      }));
      return model;
    }

    function currentOptimizer() {
      return OPTIMIZERS[st.optimizer] || OPTIMIZERS.adam;
    }

    function makeOptimizer() {
      var old = st.opt;
      st.opt = currentOptimizer().make(st.lr);
      if (old && old.dispose) setTimeout(function () { try { old.dispose(); } catch (e) {} }, 600);
      updateOptimizerUi();
    }

    function updateOptimizerUi() {
      var def = currentOptimizer();
      if (optChip) {
        optChip.textContent = def.label + " · lr " + formatLr(st.lr);
        optChip.title = L("Aktiver Optimizer und Lernrate", "Active optimizer and learning rate");
      }
      if (optSelect) optSelect.value = st.optimizer;
      if (lrHint) {
        var defLr = DE ? String(def.lr).replace(".", ",") : String(def.lr);
        lrHint.textContent = L(
          def.label + ", Standard " + defLr + ". Ein Wechsel setzt den Optimizer-Zustand zurück.",
          def.label + ", default " + defLr + ". Switching resets the optimizer state."
        );
      }
    }

    function resetNetwork(seed) {
      if (!st.ready || st.dead) return;
      st.gen++;
      var seedValue = (seed == null ? nextSeed() : seed) >>> 0;
      rng = mulberry32(seedValue || 1);
      var oldModel = st.model;
      st.model = makeModel(seedValue);
      makeOptimizer();
      st.step = 0;
      st.seen = 0;
      st.loss = NaN;
      st.best = Infinity;
      st.history = [];
      st.hoverStep = null;
      if (lossTip) lossTip.hide();
      st.pred = null;
      st.viewData = null;
      st.predBusy = false;
      st.viewBusy = false;
      st.predDirty = true;
      st.lastTrainPred = performance.now();
      st.lastViewPred = performance.now();
      st.acc = 0;
      if (st.pendingLoss) { try { st.pendingLoss.dispose(); } catch (e) {} st.pendingLoss = null; }
      if (st.predTimer) clearTimeout(st.predTimer);
      st.predTimer = 0;
      if (oldModel) setTimeout(function () { try { oldModel.dispose(); } catch (e) {} }, 4000);
      drawTarget();
      drawPrediction();
      drawLoss();
      updateReadout();
      updateUi();
      if (st.active) {
        st.predTimer = setTimeout(function () {
          st.predTimer = 0;
          if (!st.active || st.dead) return;
          requestTrainPrediction(true);
          if (st.extrap) requestViewPrediction(true);
        }, 260);
      }
    }

    function computeLoss(data) {
      if (!data || !st.target) return NaN;
      var sum = 0;
      for (var i = 0; i < PIXELS * 3; i++) {
        var d = data[i] - st.target[i];
        sum += d * d;
      }
      return sum / (PIXELS * 3);
    }

    function pushHistory(step, loss) {
      if (!isFinite(loss)) return;
      st.history.push({ s: step, l: loss });
      if (st.history.length > HISTORY_MAX) {
        var out = [];
        for (var i = 0; i < st.history.length; i += 2) out.push(st.history[i]);
        var last = st.history[st.history.length - 1];
        if (out[out.length - 1] !== last) out.push(last);
        st.history = out;
      }
    }

    function trainStep() {
      if (!st.model || !st.opt || !st.xTrain || !st.yTrain) return false;
      var idxT = null;
      var xb = null;
      var yb = null;
      try {
        for (var i = 0; i < BATCH; i++) st.idx[i] = (rng() * PIXELS) | 0;
        idxT = tf.tensor1d(st.idx, "int32");
        xb = tf.gather(st.xTrain, idxT);
        yb = tf.gather(st.yTrain, idxT);
        var vars = st.model.trainableWeights.map(function (w) { return w.val; });
        var lossT = st.opt.minimize(function () {
          var pred = st.model.apply(xb);
          var diff = pred.sub(yb);
          return tf.mean(tf.square(diff));
        }, true, vars);
        if (st.pendingLoss) { try { st.pendingLoss.dispose(); } catch (e) {} }
        st.pendingLoss = lossT;
        st.step++;
        st.seen += BATCH;
        return true;
      } catch (e) {
        st.running = false;
        st.userPaused = true;
        stopLoop();
        updateUi();
        if (statusText) statusText.textContent = L("Training angehalten. Bitte neu starten.", "Training stopped. Please restart.");
        return false;
      } finally {
        if (xb) xb.dispose();
        if (yb) yb.dispose();
        if (idxT) idxT.dispose();
      }
    }

    function predictChunks(input, gen, token, onData, onDone) {
      var rows = input.shape[0];
      var chunk = st.webgl ? rows : 2500;
      var start = 0;
      var parts = [];
      var settled = false;
      function settle() {
        if (settled) return;
        settled = true;
        if (onDone) onDone();
      }
      function valid() {
        return !st.dead && st.active && !document.hidden && gen === st.gen && (token == null || token === st.viewToken);
      }
      function step() {
        if (!valid()) {
          settle();
          return;
        }
        var count = Math.min(chunk, rows - start);
        var sub = input.slice([start, 0], [count, INPUT_DIM]);
        var out = null;
        try {
          out = st.model.apply(sub);
        } catch (e) {
          try { sub.dispose(); } catch (err) {}
          settle();
          return;
        }
        out.data().then(function (data) {
          parts.push(data);
          start += count;
          if (start < rows) {
            setTimeout(step, 0);
            return;
          }
          var all = new Float32Array(rows * 3);
          var off = 0;
          for (var i = 0; i < parts.length; i++) {
            all.set(parts[i], off);
            off += parts[i].length;
          }
          if (valid() && onData) onData(all);
          settle();
        }).catch(function () {
          settle();
        }).finally(function () {
          try { out.dispose(); } catch (e) {}
          try { sub.dispose(); } catch (e) {}
        });
      }
      step();
    }

    function requestTrainPrediction(force) {
      if (!st.model || !st.xTrain || st.predBusy || st.dead) return;
      if (!force && (document.hidden || !st.active)) return;
      var gen = st.gen;
      st.predBusy = true;
      predictChunks(st.xTrain, gen, null, function (data) {
        if (gen !== st.gen || st.dead) return;
        st.pred = data;
        st.predDirty = false;
        var loss = computeLoss(data);
        if (isFinite(loss)) {
          st.loss = loss;
          if (loss < st.best) st.best = loss;
          pushHistory(st.step, loss);
        }
        drawPrediction();
        drawLoss();
        updateReadout();
      }, function () {
        if (gen === st.gen) {
          st.predBusy = false;
          st.lastTrainPred = performance.now();
        }
      });
    }

    function buildViewInput() {
      if (!window.tf) return;
      var oldView = st.xView;
      st.xView = null;
      st.viewToken++;
      if (oldView) setTimeout(function () { try { oldView.dispose(); } catch (e) {} }, 4000);
      var n = VIEW_N;
      var f = st.viewFactor;
      var feats = new Float32Array(n * n * INPUT_DIM);
      var o = 0;
      for (var row = 0; row < n; row++) {
        for (var col = 0; col < n; col++) {
          var x = -f + ((col + 0.5) / n) * 2 * f;
          var y = -f + ((row + 0.5) / n) * 2 * f;
          o = encodePoint(feats, o, x, y);
        }
      }
      st.xView = tf.tensor2d(feats, [n * n, INPUT_DIM]);
      st.viewN = n;
      st.viewData = null;
    }

    function requestViewPrediction(force) {
      if (!st.model || !st.xView || st.viewBusy || st.dead) return;
      if (!force && (document.hidden || !st.active)) return;
      var gen = st.gen;
      var token = st.viewToken;
      var factor = st.viewFactor;
      st.viewBusy = true;
      predictChunks(st.xView, gen, token, function (data) {
        if (gen !== st.gen || token !== st.viewToken || factor !== st.viewFactor || st.dead) return;
        st.viewData = data;
        drawPrediction();
      }, function () {
        if (gen === st.gen && token === st.viewToken && factor === st.viewFactor) {
          st.viewBusy = false;
          st.lastViewPred = performance.now();
        }
      });
    }

    function placeholder(ctx, w, h, text) {
      ctx.save();
      ctx.fillStyle = C.paper2 || C.paper || "#f7f9f8";
      ctx.fillRect(0, 0, w, h);
      if (text) {
        ctx.fillStyle = C.muted || "#627476";
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, w / 2, h / 2);
      }
      ctx.restore();
    }
    function setPredWait(on) {
      if (predWait) predWait.hidden = !on;
    }
    function setLossWait(on) {
      if (lossWait) lossWait.hidden = !on;
    }

    function drawTarget() {
      var f = api.fit(targetCv, targetCv.parentElement);
      if (!f.w || !f.h) return;
      f.ctx.clearRect(0, 0, f.w, f.h);
      var src = st.targetOff;
      if (src) {
        f.ctx.imageSmoothingEnabled = true;
        f.ctx.imageSmoothingQuality = "high";
        f.ctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, f.w, f.h);
      } else {
        placeholder(f.ctx, f.w, f.h, L("Bild lädt …", "Image loading …"));
      }
    }

    function drawExtrapFrame(ctx, w, h) {
      var m = (st.viewFactor - 1) / (2 * st.viewFactor);
      var x = m * w;
      var y = m * h;
      var sw = w - 2 * x;
      var sh = h - 2 * y;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = C.petrol || "#004b6f";
      ctx.globalAlpha = 0.6;
      ctx.strokeRect(x + 0.5, y + 0.5, sw - 1, sh - 1);
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      if (st.hoverTrained) {
        var label = L("gelernt", "trained");
        ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        var tw = ctx.measureText(label).width;
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = C.paper || "#ffffff";
        ctx.fillRect(x + 7, y + 7, tw + 12, 18);
        ctx.globalAlpha = 1;
        ctx.fillStyle = C.petrol || "#004b6f";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x + 13, y + 16.5);
      }
      ctx.restore();
    }

    function drawPrediction() {
      var f = api.fit(predCv, predCv.parentElement);
      if (!f.w || !f.h) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var data = st.extrap ? st.viewData : st.pred;
      var n = st.extrap ? st.viewN : RES;
      if (!data || !n) {
        placeholder(ctx, f.w, f.h, "");
        if (st.extrap) drawExtrapFrame(ctx, f.w, f.h);
        setPredWait(true);
        return;
      }
      setPredWait(false);
      if (st.off.width !== n || st.off.height !== n) {
        st.off.width = n;
        st.off.height = n;
      }
      var octx = st.off.getContext("2d");
      var img = octx.createImageData(n, n);
      for (var i = 0; i < n * n; i++) {
        var q = i * 4;
        img.data[q] = clamp(data[i * 3], 0, 1) * 255;
        img.data[q + 1] = clamp(data[i * 3 + 1], 0, 1) * 255;
        img.data[q + 2] = clamp(data[i * 3 + 2], 0, 1) * 255;
        img.data[q + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(st.off, 0, 0, n, n, 0, 0, f.w, f.h);
      if (st.extrap) drawExtrapFrame(ctx, f.w, f.h);
    }

    function drawLoss() {
      var f = api.fit(lossCv, lossCv.parentElement);
      if (!f.w || !f.h) return;
      var ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      var x0 = 20;
      var x1 = f.w - 6;
      var y0 = 8;
      var y1 = f.h - 16;
      ctx.strokeStyle = C.line || "#dbe3e0";
      ctx.lineWidth = 1;
      for (var i = 1; i < 4; i++) {
        var gy = Math.round(y0 + (i / 4) * (y1 - y0)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x1, gy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, y0);
      ctx.lineTo(x0 + 0.5, y1);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 7px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(L("Epoche", "Epoch"), (x0 + x1) / 2, f.h - 8);
      ctx.save();
      ctx.translate(5, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Loss", 0, 0);
      ctx.restore();
      var hist = st.history;
      if (hist.length < 2) {
        lossGeom = null;
        placeholder(ctx, f.w, f.h, "");
        setLossWait(true);
        return;
      }
      setLossWait(false);
      var min = Infinity;
      var max = -Infinity;
      for (var j = 0; j < hist.length; j++) {
        if (hist[j].l < min) min = hist[j].l;
        if (hist[j].l > max) max = hist[j].l;
      }
      if (!isFinite(min) || !isFinite(max)) return;
      var span = max - min;
      if (span < 1e-9) span = Math.max(1e-6, Math.abs(max) * 0.1);
      var pad = span * 0.14;
      min -= pad;
      max += pad;
      var s0 = hist[0].s;
      var s1 = hist[hist.length - 1].s;
      if (s1 === s0) s1 = s0 + 1;
      lossGeom = { x0: x0, x1: x1, y0: y0, y1: y1, s0: s0, s1: s1 };
      ctx.fillStyle = C.muted || "#627476";
      ctx.font = '600 6.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(max.toFixed(4), x0 - 3, y0 + 1);
      ctx.fillText(min.toFixed(4), x0 - 3, y1 - 1);
      var epochNow = Math.floor((hist[hist.length - 1].s * BATCH) / PIXELS);
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(L("Epoche ", "Epoch ") + epochNow, x1, y0 - 2);
      function px(s) { return x0 + ((s - s0) / (s1 - s0)) * (x1 - x0); }
      function py(l) { return y1 - ((l - min) / (max - min)) * (y1 - y0); }
      ctx.beginPath();
      ctx.moveTo(px(hist[0].s), py(hist[0].l));
      for (var k = 1; k < hist.length; k++) ctx.lineTo(px(hist[k].s), py(hist[k].l));
      ctx.lineTo(px(hist[hist.length - 1].s), y1);
      ctx.lineTo(px(hist[0].s), y1);
      ctx.closePath();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = C.green || "#63a44b";
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(px(hist[0].s), py(hist[0].l));
      for (var m = 1; m < hist.length; m++) ctx.lineTo(px(hist[m].s), py(hist[m].l));
      ctx.strokeStyle = C.green || "#63a44b";
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      var last = hist[hist.length - 1];
      ctx.beginPath();
      ctx.arc(px(last.s), py(last.l), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = C.green || "#63a44b";
      ctx.fill();
      if (st.hoverStep != null) {
        var hi = -1;
        var hd = Infinity;
        for (var h = 0; h < hist.length; h++) {
          var hdist = Math.abs(hist[h].s - st.hoverStep);
          if (hdist < hd) {
            hd = hdist;
            hi = h;
          }
        }
        if (hi >= 0) {
          var hx = px(hist[hi].s);
          var hy = py(hist[hi].l);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = C.petrol || "#004b6f";
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(hx, y0);
          ctx.lineTo(hx, y1);
          ctx.stroke();
          ctx.restore();
          ctx.beginPath();
          ctx.arc(hx, hy, 4, 0, Math.PI * 2);
          ctx.fillStyle = C.petrol || "#004b6f";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx, hy, 2, 0, Math.PI * 2);
          ctx.fillStyle = C.paper || "#ffffff";
          ctx.fill();
        }
      }
    }

    function lossTipText(x, y) {
      if (!lossGeom || st.history.length < 2) return "";
      var g = lossGeom;
      if (x < g.x0 - 4 || x > g.x1 + 4) {
        if (st.hoverStep !== null) {
          st.hoverStep = null;
          drawLoss();
        }
        return "";
      }
      var step = g.s0 + ((clamp(x, g.x0, g.x1) - g.x0) / (g.x1 - g.x0)) * (g.s1 - g.s0);
      var hist = st.history;
      var at = 0;
      var dist = Infinity;
      for (var i = 0; i < hist.length; i++) {
        var d = Math.abs(hist[i].s - step);
        if (d < dist) {
          dist = d;
          at = i;
        }
      }
      var p = hist[at];
      if (!p) return "";
      if (st.hoverStep !== p.s) {
        st.hoverStep = p.s;
        drawLoss();
      }
      return L("Loss", "Loss") + " " + p.l.toFixed(6) + " · " + L("Epoche", "Epoch") + " " + Math.floor((p.s * BATCH) / PIXELS);
    }

    function lossPhaseText(loss) {
      if (!isFinite(loss)) return L("warte auf Loss …", "waiting for loss …");
      if (loss > 0.05) return L("Phase: grobe Form entsteht", "phase: rough shape forming");
      if (loss > 0.012) return L("Phase: Details werden gelernt", "phase: learning detail");
      if (loss > 0.0025) return L("Phase: fast fertig", "phase: almost there");
      if (loss > 0.0012) return L("Phase: konvergiert", "phase: converging");
      return L("Phase: im Großen und Ganzen da · schwankt nur noch leicht", "phase: broadly there · only small fluctuations");
    }

    function updateReadout() {
      var loss = st.loss;
      if (lossVal) lossVal.textContent = isFinite(loss) ? loss.toFixed(4) : "–";
      if (bestVal) bestVal.textContent = isFinite(st.best) ? st.best.toFixed(4) : "–";
      if (epochEl) epochEl.textContent = String(Math.floor(st.seen / PIXELS));
      if (lossPhase) lossPhase.textContent = lossPhaseText(loss);
    }

    function updateUi() {
      if (!toggleBtn || !resetBtn) return;
      if (!st.ready) {
        toggleBtn.disabled = true;
        resetBtn.disabled = true;
        toggleBtn.classList.add("is-start");
        toggleBtn.classList.remove("is-stop");
        toggleBtn.textContent = L("Training starten", "Start training");
        if (liveEl) liveEl.classList.remove("is-live", "is-paused");
        if (liveLabel) liveLabel.textContent = L("Lädt", "Loading");
        if (statusText) statusText.textContent = L("Netz wird vorbereitet …", "Preparing network …");
        if (statusEl) statusEl.classList.remove("is-live");
        el.classList.remove("is-training");
        return;
      }
      toggleBtn.disabled = false;
      resetBtn.disabled = false;
      toggleBtn.textContent = st.running ? L("Training stoppen", "Stop training") : L("Training starten", "Start training");
      toggleBtn.classList.toggle("is-stop", st.running);
      toggleBtn.classList.toggle("is-start", !st.running);
      if (liveEl) {
        liveEl.classList.toggle("is-live", st.running);
        liveEl.classList.toggle("is-paused", !st.running && st.userPaused);
      }
      if (liveLabel) liveLabel.textContent = st.running ? L("Live", "Live") : (st.userPaused ? L("Pause", "Paused") : L("Bereit", "Ready"));
      if (statusText) {
        statusText.textContent = st.running
          ? L("Trainiert · nur (x, y) als Eingabe", "Training · only (x, y) as input")
          : (st.userPaused ? L("Pausiert.", "Paused.") : L("Bereit.", "Ready."));
      }
      if (statusEl) statusEl.classList.toggle("is-live", st.running);
      el.classList.toggle("is-training", st.running);
    }

    function formulaNumber(v) {
      if (!isFinite(v)) return "0.000";
      return (v < 0 ? "-" : "") + Math.abs(v).toFixed(3);
    }
    function sampleMatrix(data, outUnits, inUnits, maxRows, maxCols) {
      var rows = Math.min(outUnits, maxRows);
      var cols = Math.min(inUnits, maxCols);
      var lines = [];
      for (var r = 0; r < rows; r++) {
        var parts = [];
        for (var c = 0; c < cols; c++) parts.push(formulaNumber(data[c * outUnits + r]));
        if (inUnits > cols) parts.push("\\cdots");
        lines.push(parts.join(" & "));
      }
      if (outUnits > rows) {
        var dots = [];
        for (var c2 = 0; c2 < cols; c2++) dots.push("\\vdots");
        if (inUnits > cols) dots.push("\\ddots");
        lines.push(dots.join(" & "));
      }
      return "\\begin{pmatrix}" + lines.join(" \\\\ ") + "\\end{pmatrix}";
    }
    function sampleBias(data, units, maxVals) {
      var n = Math.min(units, maxVals);
      var parts = [];
      for (var i = 0; i < n; i++) parts.push(formulaNumber(data[i]));
      if (units > n) parts.push("\\vdots");
      return "\\begin{pmatrix}" + parts.join(" \\\\ ") + "\\end{pmatrix}";
    }
    function mathRow(tex) {
      return '<div class="ls-il-formula-row"><div class="ls-math" data-tex="' + core.esc(tex) + '" data-tex-display="true"><code class="ls-tex-source">' + core.esc(tex) + '</code></div></div>';
    }
    function formulaTexs() {
      var out = [];
      out.push('u(x,y) = \\left( x,\\ y,\\ \\sin(2^0\\pi x),\\ \\cos(2^0\\pi x),\\ \\dots,\\ \\sin(2^4\\pi y),\\ \\cos(2^4\\pi y) \\right) \\in \\mathbb{R}^{22}');
      if (!st.model) return out;
      var layers = st.model.layers || [];
      var featureLabel = DE ? '\\text{22 Merkmale}' : '\\text{22 features}';
      for (var i = 0; i < layers.length; i++) {
        var weights = layers[i].getWeights();
        var kernel = weights[0];
        var bias = weights[1];
        if (!kernel) continue;
        var shape = kernel.shape;
        var inUnits = shape[0];
        var outUnits = shape[1];
        var kdata = kernel.dataSync();
        var bdata = bias ? bias.dataSync() : [];
        var wtex = sampleMatrix(kdata, outUnits, inUnits, 8, 8);
        var btex = sampleBias(bdata, outUnits, 8);
        var wlabel = (DE ? '\\text{Gewichte}' : '\\text{weights}') + '^{\\mathrm{[' + outUnits + ' \\times ' + inUnits + ']}}';
        var blabel = '\\text{Bias}^{\\mathrm{[' + outUnits + ']}}';
        var lhs, prev;
        if (i === 0) {
          lhs = '\\text{Layer}_1(x,y)';
          prev = '\\underbrace{u(x,y)}_{' + featureLabel + '}';
        } else {
          lhs = '\\text{Layer}_{' + (i + 1) + '}(h_{' + i + '})';
          prev = '\\underbrace{h_{' + i + '}}_{' + inUnits + '}';
        }
        var rhs = '\\underbrace{' + wtex + '}_{' + wlabel + '} \\cdot ' + prev + ' + \\underbrace{' + btex + '}_{' + blabel + '}';
        if (i < layers.length - 1) rhs = '\\tanh\\left( ' + rhs + ' \\right)';
        out.push(lhs + ' = ' + rhs);
      }
      return out;
    }
    var HEAT_STOPS = [
      [-1, 11, 79, 108],
      [-0.55, 45, 143, 174],
      [-0.18, 159, 208, 216],
      [0, 244, 247, 245],
      [0.18, 207, 227, 184],
      [0.55, 143, 191, 90],
      [1, 200, 162, 74]
    ];
    function heatColor(t) {
      t = clamp(t, -1, 1);
      for (var i = 1; i < HEAT_STOPS.length; i++) {
        var a = HEAT_STOPS[i - 1];
        var b = HEAT_STOPS[i];
        if (t <= b[0]) {
          var f = (t - a[0]) / (b[0] - a[0] || 1);
          return [
            Math.round(a[1] + (b[1] - a[1]) * f),
            Math.round(a[2] + (b[2] - a[2]) * f),
            Math.round(a[3] + (b[3] - a[3]) * f)
          ];
        }
      }
      var last = HEAT_STOPS[HEAT_STOPS.length - 1];
      return [last[1], last[2], last[3]];
    }
    function drawWeightHeatmap(canvas, kernel) {
      var shape = kernel.shape;
      var inUnits = shape[0];
      var outUnits = shape[1];
      var data = kernel.dataSync();
      if (canvas.width !== inUnits) canvas.width = inUnits;
      if (canvas.height !== outUnits) canvas.height = outUnits;
      var values = new Float32Array(inUnits * outUnits);
      var maxAbs = 1e-6;
      for (var r = 0; r < outUnits; r++) {
        for (var c = 0; c < inUnits; c++) {
          var v = data[c * outUnits + r];
          values[r * inUnits + c] = v;
          var a = Math.abs(v);
          if (a > maxAbs) maxAbs = a;
        }
      }
      var ctx = canvas.getContext("2d");
      var img = ctx.createImageData(inUnits, outUnits);
      for (var j = 0; j < values.length; j++) {
        var color = heatColor(values[j] / maxAbs);
        var q = j * 4;
        img.data[q] = color[0];
        img.data[q + 1] = color[1];
        img.data[q + 2] = color[2];
        img.data[q + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return { maxAbs: maxAbs, values: values, inUnits: inUnits, outUnits: outUnits };
    }
    function heatSignature() {
      if (!st.model) return "";
      return (st.model.layers || []).map(function (layer) {
        var weights = layer.getWeights ? layer.getWeights() : [];
        var kernel = weights[0];
        return kernel ? kernel.shape.join("x") : "";
      }).join("|");
    }
    function destroyHeatTips() {
      heatSlots.forEach(function (slot) {
        if (slot.tip && slot.tip.destroy) slot.tip.destroy();
      });
    }
    function buildHeatmaps() {
      if (!heatGrid) return;
      destroyHeatTips();
      var layers = st.model.layers || [];
      var html = [];
      layers.forEach(function (layer, i) {
        var weights = layer.getWeights ? layer.getWeights() : [];
        var kernel = weights[0];
        if (!kernel) return;
        var shape = kernel.shape;
        var inUnits = shape[0];
        var outUnits = shape[1];
        var shapeClass = inUnits > outUnits ? "is-wide" : "is-tall";
        html.push('<figure class="ls-il-heat-card"><div class="ls-il-heat-plot"><span class="ls-il-heat-axis-y">' + L("Neuron 1–", "neuron 1–") + outUnits + '</span><canvas class="' + shapeClass + '" data-heat-layer="' + i + '" role="img" aria-label="' + L("Gewichte von Layer ", "Weights of layer ") + (i + 1) + '"></canvas></div><div class="ls-il-heat-axis-x">' + L("Eingabe 1–", "input 1–") + inUnits + '</div><figcaption><b>W<sub>' + (i + 1) + '</sub></b><span class="ls-il-heat-scale" data-heat-scale="' + i + '"></span></figcaption></figure>');
      });
      heatGrid.innerHTML = html.join("");
      heatSlots = [];
      Array.prototype.forEach.call(heatGrid.querySelectorAll("canvas[data-heat-layer]"), function (canvas) {
        var i = parseInt(canvas.getAttribute("data-heat-layer"), 10);
        var slot = {
          layer: i,
          canvas: canvas,
          values: null,
          maxAbs: 1,
          inUnits: 0,
          outUnits: 0,
          scale: heatGrid.querySelector('[data-heat-scale="' + i + '"]'),
          tip: null
        };
        if (core.canvasTip) {
          slot.tip = core.canvasTip(canvas, function (x, y) {
            if (!slot.values || !slot.inUnits || !slot.outUnits) return "";
            var r = canvas.getBoundingClientRect();
            if (!r.width || !r.height) return "";
            var c = clamp(Math.floor((x / r.width) * slot.inUnits), 0, slot.inUnits - 1);
            var row = clamp(Math.floor((y / r.height) * slot.outUnits), 0, slot.outUnits - 1);
            var v = slot.values[row * slot.inUnits + c];
            return "W" + (slot.layer + 1) + " · " + L("Neuron ", "neuron ") + (row + 1) + " · " + L("Eingabe ", "input ") + (c + 1) + " · " + v.toFixed(4);
          });
        }
        heatSlots.push(slot);
      });
    }
    function updateHeatmaps() {
      if (!heatmapsEl || !heatGrid) return;
      var sig = heatSignature();
      if (!sig) {
        destroyHeatTips();
        heatmapsEl.hidden = true;
        formulaHeatSignature = "";
        heatSlots = [];
        return;
      }
      if (sig !== formulaHeatSignature) {
        formulaHeatSignature = sig;
        buildHeatmaps();
      }
      heatmapsEl.hidden = false;
      var layers = st.model.layers || [];
      heatSlots.forEach(function (slot) {
        var layer = layers[slot.layer];
        if (!layer || !layer.getWeights) return;
        var weights = layer.getWeights();
        var kernel = weights[0];
        if (!kernel) return;
        var info = drawWeightHeatmap(slot.canvas, kernel);
        slot.values = info.values;
        slot.maxAbs = info.maxAbs;
        slot.inUnits = info.inUnits;
        slot.outUnits = info.outUnits;
        if (slot.scale) slot.scale.textContent = "±" + info.maxAbs.toFixed(2);
      });
    }
    function saveFormulaScroll() {
      if (!formulasMath) return [];
      return Array.prototype.map.call(formulasMath.querySelectorAll(".ls-il-formula-row"), function (row) {
        return row.scrollLeft;
      });
    }
    function restoreFormulaScroll(values) {
      if (!values || !values.length || !formulasMath) return;
      Array.prototype.forEach.call(formulasMath.querySelectorAll(".ls-il-formula-row"), function (row, i) {
        if (values[i]) row.scrollLeft = values[i];
      });
    }
    function renderFormulas(force) {
      if (!formulasOpen || !formulasVisible) return;
      if (!st.ready || !st.model) {
        if (formulasMath && !formulasMath.textContent) formulasMath.textContent = L("Netz wird vorbereitet …", "Preparing network …");
        formulaHeatSignature = "";
        heatSlots = [];
        if (heatmapsEl) heatmapsEl.hidden = true;
        return;
      }
      var now = performance.now();
      if (!force && now - lastFormulaAt < 1200) return;
      lastFormulaAt = now;
      updateHeatmaps();
      var sampleScroll = saveFormulaScroll();
      formulasMath.innerHTML = formulaTexs().map(mathRow).join("");
      if (api.typeset) api.typeset(formulasMath);
      restoreFormulaScroll(sampleScroll);
      var epoch = Math.floor(st.seen / PIXELS);
      formulasMeta.textContent = currentOptimizer().label + " · lr " + formatLr(st.lr) + " · " + L("Schritt ", "Step ") + st.step + " · " + L("Epoche ", "Epoch ") + epoch;
      if (formulasHint) {
        formulasHint.classList.toggle("is-live", st.running);
        formulasHint.classList.toggle("is-paused", !st.running);
      }
    }
    function formulasOnScreen() {
      if (!formulasBody) return true;
      var r = formulasBody.getBoundingClientRect();
      return r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
    }
    function frame(ts) {
      if (!st.active || st.dead) {
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(frame);
      var now = ts || performance.now();
      if (!st.lastTs) st.lastTs = now;
      var dt = Math.min(120, now - st.lastTs);
      st.lastTs = now;
      if (st.running && !document.hidden && !st.predBusy && !st.viewBusy) {
        var sps = st.webgl ? SPS : 16;
        var cap = st.webgl ? 4 : 1;
        var dtStep = Math.min(0.03, dt / 1000);
        var target = Math.min(cap, dtStep * sps + st.acc);
        var n = Math.floor(target);
        st.acc = target - n;
        var t0 = performance.now();
        for (var i = 0; i < n; i++) {
          if (i > 0 && performance.now() - t0 > 13) break;
          if (!trainStep()) break;
        }
        if (st.pendingLoss) {
          try { st.pendingLoss.dataSync(); } catch (e) {}
          try { st.pendingLoss.dispose(); } catch (e) {}
          st.pendingLoss = null;
        }
      }
      var predInterval = st.webgl ? 900 : 2200;
      var viewInterval = st.webgl ? 1400 : 3200;
      if ((st.running || st.predDirty) && !st.predBusy && now - st.lastTrainPred > predInterval) {
        st.lastTrainPred = now;
        requestTrainPrediction(false);
      }
      if (st.extrap && !st.viewBusy && now - st.lastViewPred > (st.running ? viewInterval : viewInterval + 500)) {
        st.lastViewPred = now;
        requestViewPrediction(false);
      }
      if (formulasOpen && formulasVisible) renderFormulas(false);
    }

    function ensureLoop() {
      if (st.raf || st.dead || !st.active) return;
      st.lastTs = 0;
      st.raf = requestAnimationFrame(frame);
    }

    function stopLoop() {
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
      st.lastTs = 0;
    }

    function clearStart() {
      if (st.startTimer) clearTimeout(st.startTimer);
      st.startTimer = 0;
    }

    function scheduleStart() {
      if (st.dead || !st.ready) return;
      if (st.raf) {
        st.running = true;
        updateUi();
        return;
      }
      clearStart();
      st.startTimer = setTimeout(function () {
        st.startTimer = 0;
        if (st.dead || !st.active || st.userPaused || !st.ready || document.hidden) return;
        st.running = true;
        st.acc = 0;
        st.lastTs = 0;
        ensureLoop();
        updateUi();
      }, 650);
    }

    function setActive(active) {
      st.active = !!active;
      if (st.active) {
        if (!st.userPaused && st.ready) {
          st.lastTs = 0;
          if (st.running) ensureLoop();
          else scheduleStart();
        } else {
          st.running = false;
          clearStart();
        }
        if (st.ready) {
          st.lastTrainPred = 0;
          requestTrainPrediction(true);
          if (st.extrap) {
            st.lastViewPred = 0;
            requestViewPrediction(true);
          }
        }
      } else {
        st.running = false;
        clearStart();
        stopLoop();
      }
      updateUi();
    }

    function toggleTraining() {
      if (!st.ready) return;
      if (st.running) {
        st.userPaused = true;
        st.running = false;
        st.acc = 0;
        clearStart();
        stopLoop();
      } else {
        st.userPaused = false;
        st.running = true;
        st.acc = 0;
        clearStart();
        ensureLoop();
      }
      updateUi();
    }

    function formatFactor(v) {
      var s = String(Math.round(v * 100) / 100);
      return DE ? s.replace(".", ",") : s;
    }

    function formatLr(v) {
      var s = Number(v).toFixed(4);
      return DE ? s.replace(".", ",") : s;
    }

    function applyOptimizerRange() {
      var def = currentOptimizer();
      if (!lrInput) return;
      lrInput.min = String(def.min);
      lrInput.max = String(def.max);
      lrInput.step = String(def.step);
    }

    function setLearningRate(value) {
      var def = currentOptimizer();
      var v = clamp(Number(value) || def.lr, def.min, def.max);
      st.lr = v;
      applyOptimizerRange();
      if (lrOut) lrOut.textContent = formatLr(v);
      if (lrInput) lrInput.value = String(v);
      updateOptimizerUi();
      if (!st.ready) return;
      makeOptimizer();
    }

    function setOptimizer(key) {
      st.optimizer = OPTIMIZERS[key] ? key : "adam";
      setLearningRate(currentOptimizer().lr);
    }

    function updateExtraNote() {
      if (!extraNote) return;
      extraNote.textContent = st.extrap
        ? L("Vorhersage außerhalb: ±" + formatFactor(st.viewFactor) + "×. Nur das gestrichelte Quadrat war im Training.", "Prediction outside: ±" + formatFactor(st.viewFactor) + "×. Only the dashed square was in training.")
        : L("Das Netz kennt nur x, y ∈ [−1, 1].", "The network only knows x, y ∈ [−1, 1].");
    }

    function setExtrap(on) {
      st.extrap = !!on;
      st.hoverTrained = false;
      if (factorInput) factorInput.disabled = !st.extrap;
      if (st.extrap) {
        buildViewInput();
        st.viewBusy = false;
        st.lastViewPred = 0;
        requestViewPrediction(true);
      } else {
        st.viewData = null;
        st.viewToken++;
        st.viewBusy = false;
      }
      updateExtraNote();
      drawPrediction();
    }

    function setFactor(value) {
      var f = clamp(Number(value) || 1.5, 1.05, 3);
      st.viewFactor = f;
      st.hoverTrained = false;
      if (factorOut) factorOut.textContent = formatFactor(f) + "×";
      if (!st.extrap) {
        updateExtraNote();
        return;
      }
      buildViewInput();
      st.viewBusy = false;
      st.lastViewPred = 0;
      requestViewPrediction(true);
      updateExtraNote();
      drawPrediction();
    }

    function adoptImage(img, name) {
      if (!img || !preprocess(img)) return false;
      if (fileName) fileName.textContent = name;
      if (targetName) targetName.textContent = name;
      drawTarget();
      if (!st.ready) return true;
      st.userPaused = false;
      buildTrainTensors();
      resetNetwork(nextSeed());
      if (st.active) scheduleStart();
      return true;
    }

    function loadOpera() {
      loadImage(api.asset(OPERA)).then(function (img) {
        if (st.dead) return;
        if (adoptImage(img, L("Opera (Beispiel)", "Opera (example)"))) return;
        if (statusText) statusText.textContent = L("Das Bild konnte nicht gelesen werden.", "The image could not be read.");
      }).catch(function () {
        if (statusText) statusText.textContent = L("Das Bild konnte nicht geladen werden.", "The image could not be loaded.");
      });
    }

    function handleFile(file) {
      if (!file || !/^image\//.test(file.type || "")) {
        if (extraNote) extraNote.textContent = L("Bitte eine Bilddatei auswählen.", "Please choose an image file.");
        return;
      }
      var url = URL.createObjectURL(file);
      loadImage(url).then(function (img) {
        URL.revokeObjectURL(url);
        if (st.dead) return;
        if (!adoptImage(img, file.name || L("Eigenes Bild", "Own image"))) {
          if (extraNote) extraNote.textContent = L("Dieses Bild konnte nicht gelesen werden.", "This image could not be read.");
        }
      }).catch(function () {
        URL.revokeObjectURL(url);
        if (extraNote) extraNote.textContent = L("Dieses Bild konnte nicht gelesen werden.", "This image could not be read.");
      });
    }

    function waitForPage(done) {
      var started = performance.now();
      function check() {
        if (st.dead) return;
        var body = document.getElementById("ls-body");
        var hasText = !body || body.textContent.trim().length > 0;
        var loaded = document.readyState === "complete";
        var fonts = !document.fonts || document.fonts.status === "loaded";
        if ((loaded && hasText && fonts) || performance.now() - started > 2500) {
          done();
          return;
        }
        setTimeout(check, 120);
      }
      check();
    }

    function boot() {
      if (st.booting || st.ready || st.dead) return;
      st.booting = true;
      updateUi();
      waitForPage(function () {
        if (st.dead || !st.active) {
          st.booting = false;
          updateUi();
          return;
        }
        waitTf(api.asset("assets/tf.min.js")).then(function () {
          if (st.dead) return null;
          return window.tf.ready();
        }).then(function () {
          if (st.dead) return null;
          st.webgl = !!(window.tf.getBackend && window.tf.getBackend() === "webgl");
          return loadImage(api.asset(OPERA)).catch(function () { return fallbackImage(); });
        }).then(function (img) {
          if (st.dead || !img) return;
          if (!preprocess(img)) throw new Error("image");
          if (fileName) fileName.textContent = L("Opera (Beispiel)", "Opera (example)");
          if (targetName) targetName.textContent = L("Opera (Beispiel)", "Opera (example)");
          buildTrainTensors();
          st.ready = true;
          st.booting = false;
          buildViewInput();
          resetNetwork(nextSeed());
          drawTarget();
          updateUi();
          if (st.active && !st.userPaused) scheduleStart();
        }).catch(function () {
          st.booting = false;
          st.ready = false;
          updateUi();
          if (statusText) statusText.textContent = L("TF.js oder das Bild konnte nicht geladen werden.", "TF.js or the image could not be loaded.");
        });
      });
    }

    function onVisibility() {
      if (document.hidden) {
        stopLoop();
      } else if (st.active) {
        if (st.running) {
          st.lastTs = 0;
          ensureLoop();
        } else if (!st.userPaused && st.ready) {
          scheduleStart();
        }
      }
    }

    function resize() {
      C = api.colors();
      drawTarget();
      drawPrediction();
      drawLoss();
    }

    function destroy() {
      st.dead = true;
      if (formulaIO) { try { formulaIO.disconnect(); } catch (e) {} formulaIO = null; }
      clearStart();
      if (st.predTimer) clearTimeout(st.predTimer);
      st.predTimer = 0;
      stopLoop();
      document.removeEventListener("visibilitychange", onVisibility);
      if (st.pendingLoss) { try { st.pendingLoss.dispose(); } catch (e) {} st.pendingLoss = null; }
      if (st.model) { try { st.model.dispose(); } catch (e) {} st.model = null; }
      if (st.opt && st.opt.dispose) { try { st.opt.dispose(); } catch (e) {} st.opt = null; }
      if (st.xTrain) { try { st.xTrain.dispose(); } catch (e) {} st.xTrain = null; }
      if (st.yTrain) { try { st.yTrain.dispose(); } catch (e) {} st.yTrain = null; }
      if (st.xView) { try { st.xView.dispose(); } catch (e) {} st.xView = null; }
      if (lossTip && lossTip.destroy) { try { lossTip.destroy(); } catch (e) {} }
      lossTip = null;
      destroyHeatTips();
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    toggleBtn.addEventListener("click", toggleTraining);
    resetBtn.addEventListener("click", function () {
      st.userPaused = false;
      resetNetwork(nextSeed());
      if (st.active) scheduleStart();
      updateUi();
    });
    restoreBtn.addEventListener("click", loadOpera);
    fileInput.addEventListener("change", function (e) {
      if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
      e.target.value = "";
    });
    extrapCheck.addEventListener("change", function () { setExtrap(extrapCheck.checked); });
    factorInput.addEventListener("input", function () { setFactor(factorInput.value); });
    lrInput.addEventListener("input", function () {
      var text = formatLr(lrInput.value);
      if (lrOut) lrOut.textContent = text;
      if (optChip) optChip.textContent = currentOptimizer().label + " · lr " + text;
    });
    lrInput.addEventListener("change", function () { setLearningRate(lrInput.value); });
    if (optSelect) optSelect.addEventListener("change", function () { setOptimizer(optSelect.value); });
    formulasEl.addEventListener("toggle", function () {
      formulasOpen = formulasEl.open;
      el.classList.toggle("is-formulas-open", formulasOpen);
      setTimeout(function () { drawTarget(); drawPrediction(); drawLoss(); }, 240);
      if (formulasOpen) {
        formulasVisible = formulasOnScreen();
        renderFormulas(true);
      } else {
        formulasMath.innerHTML = "";
        formulasMeta.textContent = "";
        destroyHeatTips();
        if (heatmapsEl) heatmapsEl.hidden = true;
        if (heatGrid) heatGrid.innerHTML = "";
        formulaHeatSignature = "";
        heatSlots = [];
        lastFormulaAt = 0;
      }
    });
    el.classList.toggle("is-formulas-open", formulasEl.open);
    if (window.IntersectionObserver) {
      formulaIO = new IntersectionObserver(function (entries) {
        formulasVisible = !!(entries[0] && entries[0].isIntersecting);
        if (formulasVisible && formulasOpen) renderFormulas(true);
      }, { threshold: 0.1 });
      formulaIO.observe(formulasBody);
    } else {
      formulasVisible = true;
    }
    lossCv.addEventListener("pointerleave", function () {
      if (st.hoverStep !== null) {
        st.hoverStep = null;
        drawLoss();
      }
    });
    if (core.canvasTip) lossTip = core.canvasTip(lossCv, lossTipText);
    predCv.addEventListener("pointermove", function (e) {
      if (!st.extrap) return;
      var r = predCv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      var m = (st.viewFactor - 1) / (2 * st.viewFactor);
      var x0 = m * r.width;
      var y0 = m * r.height;
      var inside = x >= x0 && x <= r.width - x0 && y >= y0 && y <= r.height - y0;
      if (inside !== st.hoverTrained) {
        st.hoverTrained = inside;
        drawPrediction();
      }
    });
    predCv.addEventListener("pointerleave", function () {
      if (st.hoverTrained) {
        st.hoverTrained = false;
        drawPrediction();
      }
    });
    document.addEventListener("visibilitychange", onVisibility);
    grid.addEventListener("dragover", function (e) {
      e.preventDefault();
      grid.classList.add("is-drop");
    });
    grid.addEventListener("dragleave", function (e) {
      if (!grid.contains(e.relatedTarget)) grid.classList.remove("is-drop");
    });
    grid.addEventListener("drop", function (e) {
      e.preventDefault();
      grid.classList.remove("is-drop");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });

    drawTarget();
    drawPrediction();
    drawLoss();
    updateReadout();
    updateUi();
    updateExtraNote();
    if (factorOut) factorOut.textContent = formatFactor(st.viewFactor) + "×";
    if (optSelect) {
      optSelect.innerHTML = Object.keys(OPTIMIZERS).map(function (key) {
        return '<option value="' + key + '">' + OPTIMIZERS[key].label + '</option>';
      }).join("");
    }
    applyOptimizerRange();
    if (lrOut) lrOut.textContent = formatLr(st.lr);
    if (lrInput) lrInput.value = String(st.lr);
    updateOptimizerUi();

    return {
      update: function () {},
      resume: function () {
        setActive(true);
        if (!st.ready) boot();
      },
      pause: function () { setActive(false); },
      resize: resize,
      destroy: destroy
    };
  }

  core.register("imagelab", imageScene);
})();
