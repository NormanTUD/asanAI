(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  function residualScene(root, api) {
    var pageLang = "";
    try { pageLang = String(document.documentElement.getAttribute("lang") || "").toLowerCase(); } catch (err) {}
    var DE = pageLang ? pageLang === "de" : api.lang === "de";
    var V = api.visual || window.LearnSysVisuals;
    var ease = core.ease;
    var clamp = core.clamp;
    var esc = core.esc;
    function escAttr(value) {
      return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    var SENTENCE = DE ? "Die Katze saß auf der Matte weil sie müde war" : "The cat sat on the mat because she was tired";
    var SENTENCE_PAIRS = DE
      ? [["Die", ""], ["Katze", "att"], ["saß", "ffn"], ["auf", ""], ["der", ""], ["Matte", ""], ["weil", ""], ["sie", "att"], ["müde", "ffn"], ["war", ""]]
      : [["The", ""], ["cat", "att"], ["sat", "ffn"], ["on", ""], ["the", ""], ["mat", ""], ["because", ""], ["she", "att"], ["was", "ffn"], ["tired", ""]];
    var NOTE_LAYERS = [
      {
        name: DE ? "Schicht 1" : "Layer 1",
        desc: DE ? "Frühe Schichten (in einem 32-Schichten-Modell grob 1–10): reagieren auf konkrete Tokens und Positionen, filtern allgemeines Rauschen und bauen erste abstraktere Merkmale auf." : "Early layers (roughly 1–10 in a 32-layer model): react to concrete tokens and positions, filter general noise, and build first abstract features.",
        draw: function (g, r, col, C, fs) {
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (i) { underline(g, r, i, col, fs); });
          scribble(g, r, 2, col, DE ? "Token + Position" : "token + position", fs, -0.08);
          scribble(g, r, 6, col, DE ? "Rauschen filtern" : "filter noise", fs, 0.06);
          label(g, r, 0, DE ? "Token" : "token", col, fs);
          label(g, r, 9, DE ? "Position" : "position", col, fs);
        }
      },
      {
        name: DE ? "Schicht 2" : "Layer 2",
        desc: DE ? "Nächste Schichten (grob 11–20): kombinieren die Ausgaben der früheren Schichten zu größeren, komplexeren Bedeutungseinheiten; die Richtungen im abstrakten Raum haben oft keine menschliche Bezeichnung." : "Next layers (roughly 11–20): combine earlier outputs into larger, more complex meaning units; the directions in the abstract space often have no human label.",
        draw: function (g, r, col, C, fs) {
          bracket(g, r, 0, 1, col, DE ? "lokal kombiniert" : "locally combined", fs);
          bracket(g, r, 3, 5, col, DE ? "abstrakt" : "abstract", fs, 1);
          box(g, r, 6, 9, col, DE ? "komplexere Einheit" : "more complex unit", fs, 1);
          scribble(g, r, 2, col, DE ? "gelernte Richtung" : "learned direction", fs, -0.04);
          scribble(g, r, 6, col, DE ? "kein Label" : "no label", fs, 0.05);
        }
      },
      {
        name: DE ? "Schicht 3" : "Layer 3",
        desc: DE ? "Mittlere Schichten (grob 21–26): verfeinern zusammengesetzte Bedeutungen und Beziehungen; das sind gelernte Merkmalskombinationen, keine sauberen linguistischen Regeln." : "Middle layers (roughly 21–26): refine composed meanings and relations; these are learned feature combinations, not clean linguistic rules.",
        draw: function (g, r, col, C, fs) {
          highlight(g, r, 7, 7, col, 0.16, fs);
          box(g, r, 0, 9, col, DE ? "zusammengesetzte Bedeutung" : "composed meaning", fs, 1);
          scribble(g, r, 1, col, DE ? "abstrakt" : "abstract", fs, -0.05);
          scribble(g, r, 8, col, DE ? "Relation" : "relation", fs, 0.06);
        }
      },
      {
        name: DE ? "Schicht 4" : "Layer 4",
        desc: DE ? "Spätere Schichten (grob 27–30): richten die Repräsentation auf die Aufgabe aus, sammeln plausible Vorhersagen und unterdrücken irrelevante Merkmale." : "Later layers (roughly 27–30): align the representation with the task, gather plausible predictions, and suppress irrelevant features.",
        draw: function (g, r, col, C, fs) {
          highlight(g, r, 0, 9, col, 0.12, fs);
          box(g, r, 0, 9, col, DE ? "aufgabenrelevante Merkmale" : "task-relevant features", fs, 1);
          scribble(g, r, 2, col, DE ? "Rauschen unterdrücken" : "suppress noise", fs, 0.07);
          scribble(g, r, 8, col, DE ? "Vorhersage vorbereiten" : "prepare prediction", fs, -0.05);
        }
      },
      {
        name: DE ? "Schicht 5" : "Layer 5",
        desc: DE ? "Letzte Schichten (grob 31–32): schärfen die Ausgabeverteilung und bereiten die Vorhersage des nächsten Tokens vor." : "Final layers (roughly 31–32): sharpen the output distribution and prepare the next-token prediction.",
        draw: function (g, r, col, C, fs) {
          highlight(g, r, 8, 9, col, 0.18, fs);
          box(g, r, 8, 9, col, DE ? "Ausgabeverteilung" : "output distribution", fs, 1);
          scribble(g, r, 9, col, DE ? "nächster Token" : "next token", fs, -0.07);
          arrow(g, r, 9, 1, col, DE ? "Vorhersage" : "prediction", fs);
        }
      }
    ];
    var STREAM_LAYERS = [
      "Start",
      DE ? "Transformer-Block 1" : "Transformer block 1",
      DE ? "Transformer-Block 2" : "Transformer block 2",
      DE ? "Transformer-Block 3" : "Transformer block 3",
      DE ? "Transformer-Block 4" : "Transformer block 4",
      DE ? "Transformer-Block 5" : "Transformer block 5"
    ];
    var START_BASE = [0.46, 0.24, 0.34, 0.18, 0.56, 0.30];
    var LAYER_UPDATES = [
      {
        attn: [0.50, 0.20, 0.15, 0.30, 0.04, 0.25],
        ffn: [0.30, 0.10, 0.05, 0.20, 0.06, 0.15]
      },
      {
        attn: [0.25, 0.30, 0.18, 0.20, 0.35, 0.10],
        ffn: [0.15, 0.20, 0.12, 0.20, 0.25, 0.10]
      },
      {
        attn: [0.18, 0.12, 0.25, 0.10, 0.22, 0.30],
        ffn: [0.10, 0.15, 0.08, 0.18, 0.12, 0.20]
      },
      {
        attn: [0.12, 0.22, 0.10, 0.28, 0.15, 0.18],
        ffn: [0.08, 0.10, 0.16, 0.12, 0.20, 0.14]
      },
      {
        attn: [0.08, 0.15, 0.20, 0.12, 0.10, 0.25],
        ffn: [0.06, 0.08, 0.10, 0.16, 0.14, 0.12]
      }
    ];
    var el = document.createElement("div");
    el.className = "ls-res-scene";
    el.innerHTML =
      '<div class="ls-res-toolbar"><div class="ls-res-phases" role="group" aria-label="' + (DE ? "Ansicht" : "View") + '"></div><div class="ls-scene-row ls-res-layers"></div></div>' +
      '<div class="ls-res-stage"><div class="ls-res-gpt2-rail" hidden><div class="ls-res-gpt2-rail-body"><div class="ls-res-gpt2-rail-copy"><span class="ls-res-gpt2-rail-kicker">Layer 0–24</span><output class="ls-res-gpt2-layer">Start</output></div><div class="ls-res-gpt2-slider ls-res-gpt2-range" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="24" aria-valuenow="0" aria-orientation="vertical" aria-label="' + (DE ? "Layer im Residualstrom" : "Layer in the residual stream") + '"><span class="ls-res-gpt2-track" aria-hidden="true"></span><span class="ls-res-gpt2-fill" aria-hidden="true"></span><span class="ls-res-gpt2-ticks" aria-hidden="true"></span><span class="ls-res-gpt2-thumb" aria-hidden="true"></span></div></div><button type="button" class="ls-res-gpt2-stop">Stopp</button></div><canvas class="ls-canvas" role="img"></canvas></div>' +
      '<div class="ls-res-note" aria-live="polite" hidden></div>' +
      '<div class="ls-res-readout" aria-live="polite"></div>';
    root.appendChild(el);
    var stage = el.querySelector(".ls-res-stage");
    var canvas = el.querySelector("canvas");
    var phaseRow = el.querySelector(".ls-res-phases");
    var layerRow = el.querySelector(".ls-res-layers");
    var gpt2SliderRow = el.querySelector(".ls-res-gpt2-rail");
    var gpt2Range = el.querySelector(".ls-res-gpt2-range");
    var gpt2Output = el.querySelector(".ls-res-gpt2-layer");
    var gpt2Stop = el.querySelector(".ls-res-gpt2-stop");
    var readout = el.querySelector(".ls-res-readout");
    var streamNote = el.querySelector(".ls-res-note");
    function gpt2SliderValue(e) {
      var r = gpt2Range.getBoundingClientRect();
      var t = r.height ? clamp((e.clientY - r.top) / r.height, 0, 1) : 0;
      return (1 - t) * (GPT2_LAYERS.length - 1);
    }
    function setGpt2Layer(v) {
      if (!gpt2.data) return;
      qwenStopAudio(true);
      v = clamp(v, 0, GPT2_LAYERS.length - 1);
      gpt2.nextAt = 0;
      if (gpt2.sliding) {
        var snapped = Math.round(v);
        gpt2.target = snapped;
        gpt2.layer = snapped;
        gpt2.playing = false;
      } else {
        gpt2.target = Math.round(v);
        if (reduced) gpt2.layer = gpt2.target;
        pauseGpt2(60000);
      }
      syncGpt2Slider();
      scheduleQwenReadout();
      if (gpt2Output) gpt2Output.textContent = gpt2LayerText();
      draw();
      ensureLoop();
    }
    if (gpt2Range) {
      gpt2Range.addEventListener("pointerdown", function (e) {
        gpt2.sliding = true;
        pauseGpt2(60000);
        try { gpt2Range.setPointerCapture(e.pointerId); } catch (err) {}
        setGpt2Layer(gpt2SliderValue(e));
        e.preventDefault();
      });
      gpt2Range.addEventListener("pointermove", function (e) {
        if (!gpt2.sliding) return;
        setGpt2Layer(gpt2SliderValue(e));
        e.preventDefault();
      });
      gpt2Range.addEventListener("keydown", function (e) {
        var d = 0;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") d = 1;
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") d = -1;
        else if (e.key === "Home") d = -gpt2.target;
        else if (e.key === "End") d = (GPT2_LAYERS.length - 1) - gpt2.target;
        else return;
        e.preventDefault();
        setGpt2Layer(gpt2.target + d);
      });
      if (gpt2Stop) gpt2Stop.addEventListener("click", function () {
        qwenStopAudio(true);
        if (gpt2.userStopped) {
          gpt2.userStopped = false;
          gpt2.playing = true;
          gpt2.pauseUntil = 0;
          gpt2.target = Math.min(GPT2_LAYERS.length - 1, Math.floor(gpt2.layer) + 1);
          gpt2.nextAt = performance.now() + 800;
        } else {
          gpt2.userStopped = true;
          gpt2.playing = false;
          gpt2.pauseUntil = 0;
          if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
        }
        sync();
        draw();
        ensureLoop();
      });
      ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(function (ev) {
        gpt2Range.addEventListener(ev, function () {
          if (!gpt2.sliding) return;
          gpt2.sliding = false;
          if (phase === "gpt2") setGpt2Layer(gpt2.target);
        });
      });
    }
    var size = null;
    var stageResizeObserver = null;
    var phase = "notebook";
    var layer = 0;
    var streamLayer = 0;
    var separate = false;
    var noteStart = 0;
    var noteProgress = 1;
    var baseShown = START_BASE.slice(), attnShown = zeros(), ffnShown = zeros();
    var baseFrom = START_BASE.slice(), attnFrom = zeros(), ffnFrom = zeros();
    var baseTarget = START_BASE.slice(), attnTarget = zeros(), ffnTarget = zeros();
    var normStep = 0;
    var normShown = START_BASE.slice(), normFrom = START_BASE.slice(), normTarget = START_BASE.slice();
    var normStart = 0;
    var streamStart = 0;
    var hoverDim = -1;
    var barHits = [];
    var streamBoxHits = [];
    var running = true;
    var raf = 0;
    var reduced = !!api.reducedMotion;

    function zeros() { return [0, 0, 0, 0, 0, 0]; }
    function addInto(target, source) {
      for (var i = 0; i < 6; i++) target[i] += source[i];
      return target;
    }
    function layerNormDisplay(v) {
      var mean = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
      var centered = v.map(function (x) { return x - mean; });
      var variance = centered.reduce(function (a, b) { return a + b * b; }, 0) / v.length;
      var std = Math.sqrt(variance + 1e-5);
      return centered.map(function (x) { return x / std; });
    }
    var streamCache = null;
    function buildStreamStates() {
      if (streamCache) return streamCache;
      var states = [START_BASE.slice()];
      var raws = [START_BASE.slice()];
      for (var n = 1; n < STREAM_LAYERS.length; n++) {
        var base = states[n - 1];
        var u = LAYER_UPDATES[n - 1];
        var raw = base.map(function (v, j) { return v + u.attn[j] + u.ffn[j]; });
        raws[n] = raw;
        states[n] = layerNormDisplay(raw);
      }
      streamCache = { states: states, raws: raws };
      return streamCache;
    }
    function partsAt(n) {
      var S = buildStreamStates();
      if (n <= 0) {
        return { base: START_BASE.slice(), attn: zeros(), ffn: zeros(), raw: START_BASE.slice(), norm: START_BASE.slice() };
      }
      var u = LAYER_UPDATES[n - 1];
      return { base: S.states[n - 1].slice(), attn: u.attn.slice(), ffn: u.ffn.slice(), raw: S.raws[n].slice(), norm: S.states[n].slice() };
    }
    function maxAbsStream() {
      var S = buildStreamStates();
      var best = 1;
      for (var n = 0; n < STREAM_LAYERS.length; n++) {
        for (var j = 0; j < 6; j++) {
          best = Math.max(best, Math.abs(S.states[n][j]), Math.abs(S.raws[n][j]));
        }
      }
      for (var k = 0; k < LAYER_UPDATES.length; k++) {
        for (var j2 = 0; j2 < 6; j2++) {
          best = Math.max(best, Math.abs(LAYER_UPDATES[k].attn[j2]), Math.abs(LAYER_UPDATES[k].ffn[j2]));
        }
      }
      return best;
    }
    function noteColors(C) { return [C.green, C.blue, C.gold, C.lilac, C.sky]; }
    function streamColors(C) { return [C.sky, C.green, C.gold, C.lilac, C.blue, C.petrol]; }
    var GPT2_LAYERS = ["Start"];
    function rebuildGpt2Layers(n) {
      GPT2_LAYERS = ["Start"];
      for (var i = 1; i <= n; i++) GPT2_LAYERS.push("B" + i);
    }
    var gpt2 = {
      data: null,
      samples: null,
      sample: 0,
      hidden: 0,
      visible: 64,
      dimOffset: 0,
      mode: "residual",
      scrollTrack: null,
      loading: false,
      error: "",
      token: 0,
      fromToken: 0,
      tokenMix: 1,
      tokenStart: 0,
      layer: 0,
      target: 0,
      playing: true,
      nextAt: 0,
      pauseUntil: 0,
      maxAbs: 1,
      activity: [],
      hits: [],
      tokenHits: [],
      layerHits: [],
      hoverDim: -1,
      hoverToken: -1,
      hoverSample: -1,
      sliding: false,
      userStopped: false,
      diffOnly: false,
      diffMix: 0,
      diffTarget: 0,
      diffFrom: 0,
      diffStart: 0,
      diffLayerFrom: 0,
      diffLayerTo: 0,
      diffLayerMix: 1,
      diffLayerStart: 0,
      compare: -1,
      controlsMode: "",
      readoutRaf: 0,
      audioPlay: null,
      audioPending: false
    };
    var gpt2ResumeTimer = 0;

    var QWEN_AUDIO = {
      sr: 44100,
      table: 4096,
      layerMs: 400,
      baseMidi: 48,
      scale: [0, 2, 4, 7, 9],
      ampDepth: 0.7,
      brightAmt: 2.5,
      drive: 1.2,
      reverbSecs: 2,
      reverbWet: 0.35,
      volume: 0.8,
      fadeInMs: 20,
      fadeOutMs: 350
    };
    var qwenAudioCtx = null;
    var qwenAudioSource = null;
    var qwenAudioRequest = 0;
    var qwenAudioNorm = {};

    function qwenAudioContext() {
      if (qwenAudioCtx) return qwenAudioCtx;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { qwenAudioCtx = new Ctor(); } catch (e) { qwenAudioCtx = null; }
      return qwenAudioCtx;
    }
    function qwenStopAudio(cancelPending) {
      if (cancelPending !== false) qwenAudioRequest++;
      if (qwenAudioSource) {
        try { qwenAudioSource.onended = null; qwenAudioSource.stop(0); } catch (e) {}
        try { qwenAudioSource.disconnect(); } catch (e2) {}
        qwenAudioSource = null;
      }
      gpt2.audioPlay = null;
      gpt2.audioPending = false;
    }
    function qwenPauseAuto() {
      if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
      gpt2.pauseUntil = 0;
      gpt2.userStopped = true;
      gpt2.playing = false;
    }
    function qwenClamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
    function qwenPercentile(sorted, p) {
      if (!sorted.length) return 0;
      var idx = (sorted.length - 1) * p / 100;
      var lo = Math.floor(idx), hi = Math.ceil(idx);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
    }
    function qwenHashSeed(value) {
      var x = value >>> 0;
      x ^= x >>> 16; x = Math.imul(x, 0x7feb352d);
      x ^= x >>> 15; x = Math.imul(x, 0x846ca68b);
      x ^= x >>> 16;
      return x >>> 0;
    }
    function qwenHashText(text) {
      var h = 2166136261;
      text = String(text == null ? "" : text);
      for (var i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }
    function qwenFft(re, im, inverse) {
      var n = re.length, i, j, k, len, half, ang, wlenr, wleni, wr, wi, ur, ui, vr, vi, nwr;
      for (i = 1, j = 0; i < n; i++) {
        var bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
          var tr = re[i]; re[i] = re[j]; re[j] = tr;
          var ti = im[i]; im[i] = im[j]; im[j] = ti;
        }
      }
      for (len = 2; len <= n; len <<= 1) {
        half = len >> 1;
        ang = (inverse ? 2 : -2) * Math.PI / len;
        wlenr = Math.cos(ang);
        wleni = Math.sin(ang);
        for (i = 0; i < n; i += len) {
          wr = 1; wi = 0;
          for (k = 0; k < half; k++) {
            ur = re[i + k]; ui = im[i + k];
            vr = re[i + k + half] * wr - im[i + k + half] * wi;
            vi = re[i + k + half] * wi + im[i + k + half] * wr;
            re[i + k] = ur + vr; im[i + k] = ui + vi;
            re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
            nwr = wr * wlenr - wi * wleni;
            wi = wr * wleni + wi * wlenr;
            wr = nwr;
          }
        }
      }
      if (inverse) {
        for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
      }
    }
    function qwenDftReal(x) {
      var N = x.length, M = 1;
      while (M < 2 * N - 1) M <<= 1;
      var ar = new Float64Array(M), ai = new Float64Array(M);
      var br = new Float64Array(M), bi = new Float64Array(M);
      var n, m, nn, mm, angle, c, s;
      for (n = 0; n < N; n++) {
        nn = (n * n) % (2 * N);
        angle = -Math.PI * nn / N;
        c = Math.cos(angle); s = Math.sin(angle);
        ar[n] = x[n] * c;
        ai[n] = x[n] * s;
      }
      br[0] = 1; bi[0] = 0;
      for (m = 1; m < N; m++) {
        mm = (m * m) % (2 * N);
        angle = Math.PI * mm / N;
        c = Math.cos(angle); s = Math.sin(angle);
        br[m] = c; bi[m] = s;
        br[M - m] = c; bi[M - m] = s;
      }
      qwenFft(ar, ai, false);
      qwenFft(br, bi, false);
      for (n = 0; n < M; n++) {
        var rr = ar[n] * br[n] - ai[n] * bi[n];
        var ii = ar[n] * bi[n] + ai[n] * br[n];
        ar[n] = rr; ai[n] = ii;
      }
      qwenFft(ar, ai, true);
      var outR = new Float64Array(N), outI = new Float64Array(N);
      for (n = 0; n < N; n++) {
        nn = (n * n) % (2 * N);
        angle = -Math.PI * nn / N;
        c = Math.cos(angle); s = Math.sin(angle);
        outR[n] = c * ar[n] - s * ai[n];
        outI[n] = c * ai[n] + s * ar[n];
      }
      return { re: outR, im: outI };
    }
    function qwenInverseReal(specR, specI, size) {
      var re = new Float64Array(size), im = new Float64Array(size);
      var half = size >> 1;
      for (var k = 1; k < half; k++) {
        re[k] = specR[k]; im[k] = specI[k];
        re[size - k] = specR[k]; im[size - k] = -specI[k];
      }
      re[half] = specR[half] || 0;
      qwenFft(re, im, true);
      return re;
    }
    function qwenPeak(table) {
      var peak = 0;
      for (var i = 0; i < table.length; i++) {
        var v = Math.abs(table[i]);
        if (v > peak) peak = v;
      }
      if (peak > 1e-9) {
        for (var j = 0; j < table.length; j++) table[j] /= peak;
      }
      return table;
    }
    function qwenAudioStats(sampleIndex) {
      if (qwenAudioNorm[sampleIndex]) return qwenAudioNorm[sampleIndex];
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      if (!s || !s.attn_out || !s.ffn_out) return null;
      var att = s.attn_out, ffn = s.ffn_out;
      var L = att.length, T = att[0].length, D = gpt2.hidden;
      var sum = new Float64Array(D), sq = new Float64Array(D);
      for (var l = 0; l < L; l++) {
        for (var t = 0; t < T; t++) {
          var a = att[l][t], f = ffn[l][t];
          for (var d = 0; d < D; d++) {
            var v = (a[d] || 0) + (f[d] || 0);
            sum[d] += v;
            sq[d] += v * v;
          }
        }
      }
      var n = Math.max(1, L * T);
      var mean = new Float64Array(D), rms = new Float64Array(D);
      for (var e = 0; e < D; e++) {
        mean[e] = sum[e] / n;
        rms[e] = Math.sqrt(sq[e] / n + 1e-12);
      }
      qwenAudioNorm[sampleIndex] = { mean: mean, rms: rms };
      return qwenAudioNorm[sampleIndex];
    }
    function qwenLensEntropy(entry, vocab) {
      var ps = (entry || []).map(function (d) { return Math.max(0, d.prob || 0); });
      var sum = 0, H = 0, i;
      for (i = 0; i < ps.length; i++) sum += ps[i];
      for (i = 0; i < ps.length; i++) {
        if (ps[i] > 1e-9) H -= ps[i] * Math.log(ps[i]);
      }
      var tail = Math.max(0, 1 - sum);
      if (tail > 1e-9) H += tail * Math.log(Math.max(2, vocab - ps.length));
      return qwenClamp(H / Math.log(vocab), 0, 1);
    }
    function qwenActEntropy(values) {
      var sum = 0, i;
      for (i = 0; i < values.length; i++) sum += Math.abs(values[i]);
      if (sum < 1e-9) return 0;
      var H = 0;
      for (i = 0; i < values.length; i++) {
        var p = Math.abs(values[i]) / sum;
        if (p > 1e-9) H -= p * Math.log(p);
      }
      return qwenClamp(H / Math.log(values.length), 0, 1);
    }
    function qwenCycles(rows, fmax, bright) {
      var L = rows.length, D = rows[0].length;
      var km = Math.max(1, Math.min(
        Math.floor(0.45 * QWEN_AUDIO.sr / Math.max(1, fmax)),
        QWEN_AUDIO.table / 2 - 1,
        Math.floor(D / 2),
        1000
      ));
      var out = [];
      for (var l = 0; l < L; l++) {
        var row = rows[l];
        var mean = 0, d;
        for (d = 0; d < D; d++) mean += row[d];
        mean /= D;
        var centered = new Float64Array(D);
        for (d = 0; d < D; d++) centered[d] = row[d] - mean;
        var f = qwenDftReal(centered);
        var specR = new Float64Array(QWEN_AUDIO.table / 2 + 1);
        var specI = new Float64Array(QWEN_AUDIO.table / 2 + 1);
        var expo = 1 + (bright[l] || 0);
        for (var k = 1; k <= km; k++) {
          var scale = Math.pow(k, -expo);
          specR[k] = f.re[k] * scale;
          specI[k] = f.im[k] * scale;
        }
        out.push(qwenPeak(qwenInverseReal(specR, specI, QWEN_AUDIO.table)));
      }
      return out;
    }
    function qwenMakeImpulse(ctx, n) {
      var buf = ctx.createBuffer(2, n, QWEN_AUDIO.sr);
      var seed = 1;
      function rnd() {
        seed |= 0;
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function gauss() {
        var u = 0, v = 0;
        while (u === 0) u = rnd();
        while (v === 0) v = rnd();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      }
      for (var c = 0; c < 2; c++) {
        var data = buf.getChannelData(c);
        var sm = new Float32Array(n);
        var sumSq = 0;
        for (var i = 0; i < n; i++) {
          var t = i / QWEN_AUDIO.sr;
          sm[i] = gauss() * Math.exp(-6.9 * t / QWEN_AUDIO.reverbSecs);
        }
        for (var j = 0; j < n; j++) {
          var acc = 0, cnt = 0;
          for (var q = -2; q <= 3; q++) {
            var idx = j + q;
            if (idx >= 0 && idx < n) { acc += sm[idx]; cnt++; }
          }
          sm[j] = cnt ? acc / cnt : 0;
          sumSq += sm[j] * sm[j];
        }
        var norm = Math.sqrt(sumSq) + 1e-9;
        for (var w = 0; w < n; w++) data[w] = sm[w] / norm;
      }
      return buf;
    }
    function qwenFinalizeAudio(buffer) {
      var chans = [];
      var peak = 0, c, i;
      for (c = 0; c < buffer.numberOfChannels; c++) {
        var data = buffer.getChannelData(c);
        chans.push(data);
        for (i = 0; i < data.length; i++) {
          var a = Math.abs(data[i]);
          if (a > peak) peak = a;
        }
      }
      var inv = peak > 1e-9 ? 1 / peak : 1;
      var dr = QWEN_AUDIO.drive;
      var denom = Math.tanh(dr) || 1;
      var gain = 0.9 * QWEN_AUDIO.volume;
      for (c = 0; c < chans.length; c++) {
        var ch = chans[c];
        for (i = 0; i < ch.length; i++) {
          ch[i] = Math.tanh(ch[i] * inv * dr) / denom * gain;
        }
      }
      return buffer;
    }
    function qwenAudioPayload(sampleIndex, tokenIndex) {
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      var stats = qwenAudioStats(sampleIndex);
      if (!s || !s.attn_out || !s.ffn_out || !stats) return null;
      var L = s.attn_out.length, D = gpt2.hidden, T = s.tokens.length;
      var rows = [], rawNorms = new Float64Array(L);
      var l, d;
      for (l = 0; l < L; l++) {
        var att = s.attn_out[l][tokenIndex] || [];
        var ffn = s.ffn_out[l][tokenIndex] || [];
        var row = new Float64Array(D);
        var rawSq = 0;
        for (d = 0; d < D; d++) {
          var raw = (att[d] || 0) + (ffn[d] || 0);
          rawSq += raw * raw;
          row[d] = Math.tanh((raw - stats.mean[d]) / (stats.rms[d] * 2 + 1e-9));
        }
        rows.push(row);
        rawNorms[l] = Math.log1p(Math.sqrt(rawSq));
      }
      var sorted = Array.prototype.slice.call(rawNorms).sort(function (a, b) { return a - b; });
      var lo = qwenPercentile(sorted, 5), hi = qwenPercentile(sorted, 95);
      var loud = new Float64Array(L), bright = new Float64Array(L), semi = new Float64Array(L);
      var lens = s.lens || [];
      var vocab = 151936;
      var maxSemi = 0;
      var isLast = tokenIndex === T - 1;
      for (l = 0; l < L; l++) {
        loud[l] = qwenClamp((rawNorms[l] - lo) / (hi - lo + 1e-9), 0, 1);
        var h, entry;
        entry = lens[Math.min(lens.length - 1, l + 1)] || [];
        var lensEnt = qwenLensEntropy(entry, vocab);
        if (isLast) {
          bright[l] = lensEnt;
          h = qwenHashText(entry[0] ? entry[0].token : "");
        } else {
          bright[l] = qwenClamp(0.65 * lensEnt + 0.35 * qwenActEntropy(rows[l]) * 0.55, 0, 1);
          var best = 0, bestV = -1;
          for (d = 0; d < D; d++) {
            var av = Math.abs(rows[l][d]);
            if (av > bestV) { bestV = av; best = d; }
          }
          h = (Math.imul(best + 1, 2654435761) ^
               Math.imul(tokenIndex + 1, 2246822519) ^
               Math.imul(l + 1, 3266489917)) >>> 0;
        }
        semi[l] = QWEN_AUDIO.scale[(h >>> 8) % QWEN_AUDIO.scale.length];
        if (semi[l] > maxSemi) maxSemi = semi[l];
      }
      var f0 = 440 * Math.pow(2, (QWEN_AUDIO.baseMidi - 69) / 12);
      var fmax = f0 * Math.pow(2, maxSemi / 12);
      var cycles = qwenCycles(rows, fmax, bright);
      var step = Math.max(1, Math.round(QWEN_AUDIO.sr * QWEN_AUDIO.layerMs / 1000));
      var total = step * L;
      var left = new Float32Array(total), right = new Float32Array(total);
      var phase = 0, tb = QWEN_AUDIO.table;
      for (var i = 0; i < total; i++) {
        var pos = i / step;
        var l0 = Math.min(L - 1, Math.floor(pos));
        var l1 = Math.min(L - 1, l0 + 1);
        var frac = pos - Math.floor(pos);
        var w = frac * frac * (3 - 2 * frac);
        var semiMix = semi[l0] * (1 - w) + semi[l1] * w;
        var amp0 = (1 - QWEN_AUDIO.ampDepth) + QWEN_AUDIO.ampDepth * Math.pow(loud[l0], 0.7);
        var amp1 = (1 - QWEN_AUDIO.ampDepth) + QWEN_AUDIO.ampDepth * Math.pow(loud[l1], 0.7);
        var amp = amp0 * (1 - w) + amp1 * w;
        phase += f0 * Math.pow(2, semiMix / 12) / QWEN_AUDIO.sr;
        phase -= Math.floor(phase);
        var ph = phase * tb;
        var i0 = Math.floor(ph) % tb;
        var i1 = (i0 + 1) % tb;
        var fq = ph - Math.floor(ph);
        var c0 = cycles[l0], c1 = cycles[l1];
        var s0 = c0[i0] * (1 - fq) + c0[i1] * fq;
        var s1 = c1[i0] * (1 - fq) + c1[i1] * fq;
        var y = (s0 * (1 - w) + s1 * w) * amp;
        left[i] = y * 0.70710678;
        right[i] = y * 0.70710678;
      }
      var fi = Math.min(total, Math.round(QWEN_AUDIO.sr * QWEN_AUDIO.fadeInMs / 1000));
      var fo = Math.min(total, Math.round(QWEN_AUDIO.sr * QWEN_AUDIO.fadeOutMs / 1000));
      var j;
      if (fi > 0) {
        for (j = 0; j < fi; j++) {
          var inGain = fi === 1 ? 1 : j / (fi - 1);
          left[j] *= inGain; right[j] *= inGain;
        }
      }
      if (fo > 0) {
        for (j = 0; j < fo; j++) {
          var outGain = fo === 1 ? 0 : (fo - 1 - j) / (fo - 1);
          left[total - fo + j] *= outGain;
          right[total - fo + j] *= outGain;
        }
      }
      return {
        left: left,
        right: right,
        melodyDuration: L * QWEN_AUDIO.layerMs / 1000,
        layers: L
      };
    }
    function qwenDryBuffer(ctx, payload) {
      var buf = ctx.createBuffer(2, payload.left.length, QWEN_AUDIO.sr);
      buf.copyToChannel(payload.left, 0);
      buf.copyToChannel(payload.right, 1);
      return buf;
    }
    function qwenRenderAudio(payload) {
      var ctx = qwenAudioContext();
      var OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      var revN = Math.round(QWEN_AUDIO.sr * QWEN_AUDIO.reverbSecs);
      if (!ctx || !OfflineCtor) {
        var live = ctx || qwenAudioContext();
        if (!live) return Promise.reject(new Error("Web Audio unavailable"));
        return Promise.resolve({ buffer: qwenFinalizeAudio(qwenDryBuffer(live, payload)), melodyDuration: payload.melodyDuration });
      }
      var offline;
      try { offline = new OfflineCtor(2, payload.left.length + revN, QWEN_AUDIO.sr); }
      catch (e) { offline = null; }
      if (!offline) {
        return Promise.resolve({ buffer: qwenFinalizeAudio(qwenDryBuffer(ctx, payload)), melodyDuration: payload.melodyDuration });
      }
      var dry = offline.createBuffer(2, payload.left.length, QWEN_AUDIO.sr);
      dry.copyToChannel(payload.left, 0);
      dry.copyToChannel(payload.right, 1);
      var src = offline.createBufferSource();
      src.buffer = dry;
      var dryGain = offline.createGain();
      dryGain.gain.value = 1 - QWEN_AUDIO.reverbWet;
      var conv = offline.createConvolver();
      conv.normalize = false;
      conv.buffer = qwenMakeImpulse(offline, revN);
      var wetGain = offline.createGain();
      wetGain.gain.value = QWEN_AUDIO.reverbWet * 2;
      src.connect(dryGain);
      dryGain.connect(offline.destination);
      src.connect(conv);
      conv.connect(wetGain);
      wetGain.connect(offline.destination);
      src.start(0);
      var rendered = offline.startRendering().then(function (buffer) {
        return { buffer: qwenFinalizeAudio(buffer), melodyDuration: payload.melodyDuration };
      });
      return new Promise(function (resolve) {
        var settled = false;
        var fallback = qwenDryBuffer(ctx, payload);
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          resolve({ buffer: qwenFinalizeAudio(fallback), melodyDuration: payload.melodyDuration });
        }, 1400);
        rendered.then(function (out) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(out);
        }, function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve({ buffer: qwenFinalizeAudio(fallback), melodyDuration: payload.melodyDuration });
        });
      });
    }
    function qwenPlayTokenAudio(sampleIndex, tokenIndex) {
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      if (!s) return;
      if (!s.attn_out || !s.ffn_out) { loadQwenMatrix(sampleIndex); return; }
      var ctx = qwenAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
      qwenStopAudio(true);
      var request = ++qwenAudioRequest;
      gpt2.audioPending = true;
      gpt2.token = tokenIndex;
      gpt2.fromToken = tokenIndex;
      gpt2.tokenMix = 1;
      gpt2.layer = 0;
      gpt2.target = 0;
      gpt2.playing = true;
      gpt2.userStopped = false;
      gpt2.pauseUntil = 0;
      gpt2.nextAt = performance.now() + 1e9;
      if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
      sync();
      draw();
      ensureLoop();
      var payload;
      try { payload = qwenAudioPayload(sampleIndex, tokenIndex); }
      catch (err) { gpt2.audioPending = false; qlog("audio:error", String(err)); sync(); draw(); return; }
      if (!payload) { gpt2.audioPending = false; sync(); draw(); return; }
      qwenRenderAudio(payload).then(function (out) {
        if (request !== qwenAudioRequest) return;
        gpt2.audioPending = false;
        var start = ctx.currentTime + 0.04;
        var source = ctx.createBufferSource();
        source.buffer = out.buffer;
        source.connect(ctx.destination);
        var play = {
          sample: sampleIndex,
          token: tokenIndex,
          ctx: ctx,
          start: start,
          wallStart: performance.now() + 40,
          melodyDuration: out.melodyDuration,
          source: source,
          lastReadout: 0
        };
        source.onended = function () {
          if (gpt2.audioPlay !== play) return;
          gpt2.audioPlay = null;
          qwenAudioSource = null;
          gpt2.layer = GPT2_LAYERS.length - 1;
          gpt2.target = gpt2.layer;
          gpt2.playing = false;
          gpt2.userStopped = true;
          sync();
          draw();
        };
        gpt2.audioPlay = play;
        qwenAudioSource = source;
        gpt2.layer = 0;
        gpt2.target = 0;
        gpt2.playing = true;
        gpt2.userStopped = false;
        gpt2.pauseUntil = 0;
        gpt2.nextAt = performance.now() + 1e9;
        source.start(start);
        qlog("audio:play", { sample: sampleIndex, token: tokenIndex, seconds: Math.round(out.buffer.duration * 10) / 10 });
        sync();
        draw();
        ensureLoop();
      }).catch(function (err) {
        if (request !== qwenAudioRequest) return;
        gpt2.audioPending = false;
        qlog("audio:error", String(err));
        sync();
        draw();
      });
    }
    function qwenPredictionsAsset() {
      return api.asset ? api.asset("gpt2test/qwen_predictions.json") : "gpt2test/qwen_predictions.json";
    }
    function qwenMatrixAsset(i) {
      var p = "gpt2test/qwen_matrices/s" + i + ".bin";
      return api.asset ? api.asset(p) : p;
    }
    var qperf = window.__qwenPerf = window.__qwenPerf || {
      events: [],
      summary: function () { return this.events.slice(); }
    };
    function qlog(name, data) {
      var t = (window.performance && performance.now) ? performance.now() : Date.now();
      qperf.events.push({ t: Math.round(t * 10) / 10, name: name, data: data == null ? "" : data });
      try { console.debug("[qwen] " + name, data == null ? "" : data); } catch (e) {}
    }
    function gpt2Matrix() {
      if (!gpt2.samples || !gpt2.samples[gpt2.sample]) return null;
      var s = gpt2.samples[gpt2.sample];
      return gpt2.mode === "attn" ? s.attn_out : gpt2.mode === "ffn" ? s.ffn_out : s.residual;
    }
    function qwenMatrixOf(sampleIndex) {
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      if (!s) return null;
      return gpt2.mode === "attn" ? s.attn_out : gpt2.mode === "ffn" ? s.ffn_out : s.residual;
    }
    function qwenCompareActive() {
      return gpt2.compare >= 0 && gpt2.compare !== gpt2.sample &&
        !!gpt2Matrix() && !!qwenMatrixOf(gpt2.compare);
    }
    function qwenCmpValue(mat, li, token, dim) {
      var v = (mat[li] && mat[li][token] && mat[li][token][dim]) || 0;
      if (gpt2.diffOnly && gpt2.mode === "residual" && li > 0) {
        v -= (mat[li - 1] && mat[li - 1][token] && mat[li - 1][token][dim]) || 0;
      }
      return v;
    }
    function qwenLastToken(sampleIndex) {
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      return s && s.tokens ? s.tokens.length - 1 : 0;
    }
    var qwenRangeCache = { key: "", min: 0, max: 0 };
    function qwenMatrixRange(sampleIndex, mode, diffOnly) {
      var key = sampleIndex + "|" + mode + "|" + (diffOnly ? 1 : 0);
      if (qwenRangeCache.key === key) return qwenRangeCache;
      var mat = qwenMatrixOf(sampleIndex);
      if (!mat) return null;
      var min = Infinity, max = -Infinity;
      for (var l = 0; l < mat.length; l++) {
        var layer = mat[l] || [];
        var pm = diffOnly && l > 0 ? mat[l - 1] : null;
        for (var t = 0; t < layer.length; t++) {
          var row = layer[t] || [];
          var prow = pm ? (pm[t] || []) : null;
          for (var d = 0; d < row.length; d++) {
            var v = (row[d] || 0) - (prow ? (prow[d] || 0) : 0);
            if (v < min) min = v;
            if (v > max) max = v;
          }
        }
      }
      if (min === Infinity) return null;
      qwenRangeCache = { key: key, min: min, max: max };
      return qwenRangeCache;
    }
    function qwenMatrixRow(sampleIndex, tokenIndex, layerIndex, dims) {
      var src = qwenMatrixOf(sampleIndex);
      if (!src) return [];
      var li = Math.max(0, Math.min(src.length - 1, Math.floor(layerIndex)));
      var row = src[li][tokenIndex] || [];
      return dims ? row.slice(0, dims) : row;
    }
    function qwenTokenValueAt(sampleIndex, tokenIndex, layerPos, dims) {
      var src = qwenMatrixOf(sampleIndex);
      if (!src) return [];
      var lo = Math.floor(layerPos);
      var hi = Math.min(src.length - 1, lo + 1);
      var t = ease(clamp(layerPos - lo, 0, 1));
      var a = qwenMatrixRow(sampleIndex, tokenIndex, lo, dims);
      var b = qwenMatrixRow(sampleIndex, tokenIndex, hi, dims);
      return a.map(function (v, i) { return v + ((b[i] == null ? v : b[i]) - v) * t; });
    }
    function qwenDeltaRow(sampleIndex, tokenIndex, layerIndex, dims) {
      var src = qwenMatrixOf(sampleIndex);
      if (!src) return [];
      var li = Math.max(0, Math.min(src.length - 1, Math.floor(layerIndex)));
      var cur = qwenMatrixRow(sampleIndex, tokenIndex, li, dims);
      if (li === 0) return cur;
      var prev = qwenMatrixRow(sampleIndex, tokenIndex, li - 1, dims);
      return cur.map(function (v, i) { return v - (prev[i] || 0); });
    }
    function qwenDeltaAt(sampleIndex, tokenIndex, layerPos, dims) {
      var src = qwenMatrixOf(sampleIndex);
      if (!src) return [];
      var lo = Math.floor(layerPos);
      var hi = Math.min(src.length - 1, lo + 1);
      var t = clamp(layerPos - lo, 0, 1);
      var a = qwenDeltaRow(sampleIndex, tokenIndex, lo, dims);
      var b = qwenDeltaRow(sampleIndex, tokenIndex, hi, dims);
      return a.map(function (v, i) { return v + ((b[i] == null ? v : b[i]) - v) * t; });
    }
    function gpt2Row(tokenIndex, layerIndex, dims) {
      return qwenMatrixRow(gpt2.sample, tokenIndex, layerIndex, dims);
    }
    function gpt2BlendRow(layerIndex, dims) {
      if (!gpt2.data) return [];
      var a = gpt2Row(gpt2.fromToken, layerIndex, dims);
      var b = gpt2Row(gpt2.token, layerIndex, dims);
      if (gpt2.fromToken === gpt2.token || gpt2.tokenMix >= 1) return b;
      var t = ease(clamp(gpt2.tokenMix, 0, 1));
      return b.map(function (v, i) { return (a[i] == null ? v : a[i]) + (v - (a[i] == null ? v : a[i])) * t; });
    }
    function gpt2MaxAbs() {
      var src = gpt2Matrix();
      if (!src) return 1;
      var best = 1;
      for (var l = 0; l < src.length; l++) {
        for (var t = 0; t < src[l].length; t++) {
          var row = src[l][t];
          for (var d = 0; d < row.length; d++) best = Math.max(best, Math.abs(row[d]));
        }
      }
      return best;
    }
    function gpt2Activity() {
      if (!gpt2.samples) return [];
      var cap = Math.min(gpt2.hidden || 64, 128);
      return GPT2_LAYERS.map(function (_, i) {
        if (!i) return 0;
        var a = gpt2BlendRow(i, cap);
        var b = gpt2BlendRow(i - 1, cap);
        var sum = 0;
        for (var d = 0; d < Math.min(cap, a.length); d++) sum += Math.abs(a[d] - (b[d] == null ? a[d] : b[d]));
        return sum / Math.max(1, Math.min(cap, a.length));
      });
    }
    function setGpt2Token(index) {
      if (!gpt2.data || !gpt2.data[index] || index === gpt2.token) return;
      gpt2.fromToken = gpt2.token;
      gpt2.token = index;
      gpt2.tokenMix = reduced ? 1 : 0;
      gpt2.tokenStart = reduced ? 0 : performance.now();
      gpt2.layer = 0;
      gpt2.target = 0;
      gpt2.playing = true;
      gpt2.pauseUntil = 0;
      if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
      gpt2.maxAbs = gpt2MaxAbs();
      gpt2.activity = gpt2Activity();
      gpt2.nextAt = performance.now() + 1000;
      sync();
      draw();
      ensureLoop();
    }
    function gpt2LayerText(layerValue) {
      var n = Math.round(layerValue == null ? gpt2.target : layerValue);
      var total = GPT2_LAYERS.length - 1;
      return n === 0 ? "Embedding" : (DE ? "Transformer-Block " + n + " / " + total : "transformer block " + n + " / " + total);
    }
    function gpt2ReadoutHTML() {
      return '<span class="ls-res-phase-label">Qwen2-0.5B</span>' +
        '<b>' + (gpt2.data ? gpt2LayerText() : (DE ? "Lädt …" : "Loading …")) + '</b>' +
        '<span>' + (gpt2.data ? gpt2.data.length + (DE ? " Token-Streams" : " token streams") : "") + ' · ' + (DE ? "896 Dimensionen" : "896 dimensions") + ' · ' + (DE ? "pro Token normalisiert" : "normalised per token") + '</span>';
    }
    function buildGpt2Ticks() {
      if (!gpt2Range) return;
      var wrap = gpt2Range.querySelector(".ls-res-gpt2-ticks");
      if (!wrap) return;
      var total = GPT2_LAYERS.length;
      if (wrap.children.length === total) return;
      wrap.innerHTML = "";
      for (var i = 0; i < total; i++) {
        var tick = document.createElement("i");
        tick.style.bottom = (i / Math.max(1, total - 1) * 100).toFixed(3) + "%";
        tick.setAttribute("data-layer", String(i));
        tick.setAttribute("title", "Layer " + i);
        if (i % 5 === 0 || i === total - 1) tick.className = "is-major";
        wrap.appendChild(tick);
      }
    }
    function syncGpt2Slider() {
      buildGpt2Ticks();
      if (!gpt2SliderRow) return;
      gpt2SliderRow.hidden = phase !== "gpt2";
      if (phase !== "gpt2") return;
      if (gpt2Output) gpt2Output.textContent = gpt2.data ? gpt2LayerText() : (DE ? "Lädt …" : "Loading …");
      if (gpt2Stop) {
        gpt2Stop.textContent = gpt2.userStopped ? (DE ? "Weiter" : "Play") : (DE ? "Stopp" : "Stop");
        gpt2Stop.setAttribute("aria-pressed", gpt2.userStopped ? "false" : "true");
      }
      if (gpt2Range) {
        var max = Math.max(1, GPT2_LAYERS.length - 1);
        var snapped = Math.round(gpt2.target);
        var posValue;
        if (gpt2.audioPlay) posValue = Math.round(gpt2.layer);
        else if (gpt2.sliding || Math.abs(gpt2.target - gpt2.layer) > 0.002) posValue = gpt2.layer;
        else posValue = snapped;
        gpt2Range.style.setProperty("--pos", (clamp(posValue / max, 0, 1) * 100).toFixed(3) + "%");
        gpt2Range.setAttribute("aria-valuemax", String(GPT2_LAYERS.length - 1));
        gpt2Range.setAttribute("aria-valuenow", String(snapped));
        gpt2Range.setAttribute("aria-valuetext", gpt2LayerText(snapped));
      }
    }
    function pauseGpt2(ms) {
      if (gpt2ResumeTimer) clearTimeout(gpt2ResumeTimer);
      gpt2.playing = false;
      gpt2.pauseUntil = performance.now() + ms;
      gpt2ResumeTimer = setTimeout(function () {
        gpt2ResumeTimer = 0;
        if (phase !== "gpt2" || !gpt2.data || gpt2.userStopped) return;
        gpt2.pauseUntil = 0;
        gpt2.playing = true;
        gpt2.target = Math.min(GPT2_LAYERS.length - 1, Math.floor(gpt2.layer) + 1);
        gpt2.nextAt = performance.now() + 900;
        sync();
        draw();
        ensureLoop();
      }, ms);
    }
    function loadGpt2Data() {
      if (gpt2.samples || gpt2.loading) return;
      gpt2.loading = true;
      gpt2.error = "";
      var t0 = performance.now();
      qlog("predictions:start", qwenPredictionsAsset());
      prefetchQwenMatrix(0);
      fetch(qwenPredictionsAsset(), { cache: "no-cache" }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text().then(function (txt) {
          var t1 = performance.now();
          var data = JSON.parse(txt);
          qlog("predictions:parsed", { bytes: txt.length, fetchMs: Math.round(t1 - t0), parseMs: Math.round(performance.now() - t1) });
          return data;
        });
      }).then(function (data) {
        if (!data || !data.samples || !data.samples.length) throw new Error("empty data");
        gpt2.samples = data.samples.map(function (s) {
          s.residual = null;
          s.attn_out = null;
          s.ffn_out = null;
          s._loading = false;
          return s;
        });
        gpt2.hidden = data.meta.hidden_size;
        gpt2.nLayers = data.meta.num_hidden_layers;
        rebuildGpt2Layers(data.meta.num_hidden_layers);
        gpt2.loading = false;
        setQwenSample(0);
      }).catch(function (err) {
        gpt2.loading = false;
        gpt2.error = String(err && err.message ? err.message : err);
        qlog("predictions:error", gpt2.error);
        sync();
        draw();
      });
    }
    var qwenMatrixPending = {};
    function fetchQwenMatrix(index) {
      if (!qwenMatrixPending[index]) {
        var t0 = performance.now();
        qwenMatrixPending[index] = fetch(qwenMatrixAsset(index), { cache: "force-cache" }).then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.arrayBuffer();
        }).then(function (buf) {
          qlog("matrix:fetched", { sample: index, bytes: buf.byteLength, fetchMs: Math.round(performance.now() - t0) });
          return buf;
        });
      }
      return qwenMatrixPending[index];
    }
    function prefetchQwenMatrix(index) {
      var s = gpt2.samples && gpt2.samples[index];
      if (s && (s.residual || s._loading)) return;
      fetchQwenMatrix(index).catch(function () {});
    }
    function applyQwenMatrix(index, buf, fetchMs) {
      var s = gpt2.samples && gpt2.samples[index];
      if (!s) return;
      var t1 = performance.now();
      var D = gpt2.hidden;
      var T = s.tokens.length;
      var L = gpt2.nLayers || (GPT2_LAYERS.length - 1);
      var f32 = new Float32Array(buf);
      var oRes = (L + 1) * T * D;
      var oAtt = L * T * D;
      var oFfn = L * T * D;
      if (f32.length < oRes + oAtt + oFfn) {
        throw new Error("matrix too short: " + f32.length + " < " + (oRes + oAtt + oFfn));
      }
      function slice(off, layers) {
        var out = [];
        var p = off;
        for (var l = 0; l < layers; l++) {
          var layer = [];
          for (var t = 0; t < T; t++) {
            var row = new Array(D);
            for (var d = 0; d < D; d++) row[d] = f32[p++];
            layer.push(row);
          }
          out.push(layer);
        }
        return out;
      }
      s.residual = slice(0, L + 1);
      s.attn_out = slice(oRes, L);
      s.ffn_out = slice(oRes + oAtt, L);
      s._loading = false;
      delete qwenMatrixPending[index];
      qlog("matrix:decoded", {
        sample: index,
        bytes: buf.byteLength,
        fetchMs: fetchMs,
        decodeMs: Math.round(performance.now() - t1),
        values: f32.length
      });
      if (!qperf.readyLogged) {
        qperf.readyLogged = true;
        try {
          var first = qperf.events.length ? qperf.events[0].t : performance.now();
          var pred = qperf.events.filter(function (e) { return e.name === "predictions:parsed"; })[0];
          console.info("[qwen] ready", {
            predictionsBytes: pred ? pred.data.bytes : null,
            matrixBytes: buf.byteLength,
            fetchMs: fetchMs,
            decodeMs: Math.round(performance.now() - t1),
            totalMs: Math.round(performance.now() - first),
            tokens: T,
            dimensions: D,
            layers: L
          });
        } catch (e) {}
      }
      if (gpt2.sample === index) {
        gpt2.maxAbs = gpt2MaxAbs();
        gpt2.activity = gpt2Activity();
      }
      sync();
      draw();
      ensureLoop();
    }
    function loadQwenMatrix(index) {
      var s = gpt2.samples && gpt2.samples[index];
      if (!s || s.residual || s._loading) return;
      s._loading = true;
      var t0 = performance.now();
      qlog("matrix:start", { sample: index, url: qwenMatrixAsset(index) });
      fetchQwenMatrix(index).then(function (buf) {
        applyQwenMatrix(index, buf, Math.round(performance.now() - t0));
      }).catch(function (err) {
        s._loading = false;
        gpt2.error = String(err && err.message ? err.message : err);
        qlog("matrix:error", gpt2.error);
        sync();
        draw();
      });
    }
    function gpt2Current(dims, layerPos) {
      var lo = Math.floor(layerPos);
      var hi = Math.min(GPT2_LAYERS.length - 1, lo + 1);
      var t = ease(clamp(layerPos - lo, 0, 1));
      var a = gpt2BlendRow(lo, dims);
      var b = gpt2BlendRow(hi, dims);
      return a.map(function (v, i) { return v + ((b[i] == null ? v : b[i]) - v) * t; });
    }
    function gpt2Previous(dims, layerPos) {
      var lo = Math.floor(layerPos);
      var frac = layerPos - lo;
      var prevLayer = frac < 0.04 ? Math.max(0, lo - 1) : lo;
      return gpt2BlendRow(prevLayer, dims);
    }
    function gpt2TokenAt(tokenIndex, layerPos, dims) {
      return qwenTokenValueAt(gpt2.sample, tokenIndex, layerPos, dims);
    }
    function gpt2Mean(values) {
      return values.length ? values.reduce(function (a, b) { return a + b; }, 0) / values.length : 0;
    }
    function gpt2Std(values, mean) {
      if (!values.length) return 0;
      return Math.sqrt(values.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / values.length);
    }
    function pal() {
      var C = api.colors();
      return {
        paper: C.paper,
        paper2: C.paper2,
        ink: C.ink,
        soft: C.soft,
        muted: C.muted,
        line: C.line,
        lineStrong: C.lineStrong,
        petrol: C.petrol,
        green: C.green,
        blue: C.blue,
        sky: C.sky,
        gold: C.gold,
        lilac: C.lilac
      };
    }
    function rr(g, x, y, w, h, r) {
      var rad = Math.min(r || 0, Math.min(w, h) / 2);
      g.beginPath();
      g.moveTo(x + rad, y);
      g.lineTo(x + w - rad, y);
      g.quadraticCurveTo(x + w, y, x + w, y + rad);
      g.lineTo(x + w, y + h - rad);
      g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      g.lineTo(x + rad, y + h);
      g.quadraticCurveTo(x, y + h, x, y + h - rad);
      g.lineTo(x, y + rad);
      g.quadraticCurveTo(x, y, x + rad, y);
      g.closePath();
    }
    function wordRects(g, x0, yTop, maxWidth, fs, yBottom) {
      var words = SENTENCE.split(" ");
      var lineH = Math.max(fs * 1.7, 56);
      var space = g.measureText(" ").width;
      var lines = [];
      var line = { words: [], width: 0 };
      words.forEach(function (word) {
        var wordW = g.measureText(word).width;
        if (line.words.length && line.width + space + wordW > maxWidth) {
          lines.push(line);
          line = { words: [], width: 0 };
        }
        if (line.words.length) line.width += space;
        line.words.push({ word: word, w: wordW });
        line.width += wordW;
      });
      if (line.words.length) lines.push(line);
      var rects = [];
      var blockH = (lines.length - 1) * lineH + fs;
      var y = (yTop + yBottom) / 2 - blockH / 2 + fs * 0.8;
      lines.forEach(function (ln) {
        var x = x0 + Math.max(0, (maxWidth - ln.width) / 2);
        ln.words.forEach(function (item) {
          rects.push({ word: item.word, x: x, y: y, w: item.w, i: rects.length });
          x += item.w + space;
        });
        y += lineH;
      });
      return rects;
    }
    function underline(g, r, i, col, fs) {
      var q = r[i]; if (!q) return;
      g.strokeStyle = col; g.globalAlpha = 0.82; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(q.x, q.y + 5); g.lineTo(q.x + q.w, q.y + 5); g.stroke();
      g.globalAlpha = 1;
    }
    function label(g, r, i, text, col, fs) {
      var q = r[i]; if (!q) return;
      g.fillStyle = col; g.font = "600 " + Math.max(8, fs * 0.48) + "px 'Open Sans', sans-serif";
      g.textAlign = "center"; g.textBaseline = "bottom";
      g.fillText(text, q.x + q.w / 2, q.y - fs * 0.9);
      g.textAlign = "left"; g.textBaseline = "alphabetic";
    }
    function scribble(g, r, i, col, text, fs, rot) {
      var q = r[i]; if (!q) return;
      g.save();
      g.translate(q.x + q.w / 2, q.y - fs * 1.15);
      g.rotate(rot || 0);
      g.fillStyle = col; g.font = "italic 600 " + Math.max(8, fs * 0.52) + "px 'Courier New', monospace";
      g.textAlign = "center"; g.textBaseline = "bottom";
      g.fillText(text, 0, 0);
      g.restore();
      g.textAlign = "left"; g.textBaseline = "alphabetic";
    }
    function highlight(g, r, a, b, col, alpha, fs) {
      var q1 = r[a], q2 = r[b]; if (!q1 || !q2) return;
      g.fillStyle = col; g.globalAlpha = alpha;
      g.fillRect(q1.x - 3, q1.y - fs * 0.85, q2.x + q2.w - q1.x + 6, fs * 1.15);
      g.globalAlpha = 1;
    }
    function bracket(g, r, a, b, col, text, fs, below) {
      var q1 = r[a], q2 = r[b]; if (!q1 || !q2) return;
      var y = below ? q2.y + 14 : q1.y - fs * 0.95;
      g.strokeStyle = col; g.lineWidth = 1.3; g.globalAlpha = 0.8;
      g.beginPath();
      g.moveTo(q1.x, y + (below ? -5 : 5));
      g.lineTo(q1.x, y);
      g.lineTo(q2.x + q2.w, y);
      g.lineTo(q2.x + q2.w, y + (below ? -5 : 5));
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = col; g.font = "600 " + Math.max(8, fs * 0.5) + "px 'Open Sans', sans-serif";
      g.textAlign = "center"; g.textBaseline = below ? "top" : "bottom";
      g.fillText(text, (q1.x + q2.x + q2.w) / 2, y + (below ? 3 : -2));
      g.textAlign = "left"; g.textBaseline = "alphabetic";
    }
    function box(g, r, a, b, col, text, fs, below) {
      var q1 = r[a], q2 = r[b]; if (!q1 || !q2) return;
      var top = q1.y - fs * 0.95;
      var bottom = q2.y + 8;
      g.strokeStyle = col; g.lineWidth = 1.2; g.globalAlpha = 0.75;
      g.strokeRect(q1.x - 5, top, q2.x + q2.w - q1.x + 10, bottom - top);
      g.globalAlpha = 1;
      g.fillStyle = col; g.font = "600 " + Math.max(8, fs * 0.5) + "px 'Open Sans', sans-serif";
      g.textAlign = "center"; g.textBaseline = "bottom";
      g.fillText(text, (q1.x + q2.x + q2.w) / 2, top - 3);
      g.textAlign = "left"; g.textBaseline = "alphabetic";
    }
    function arrow(g, r, a, b, col, text, fs) {
      var q1 = r[a], q2 = r[b]; if (!q1 || !q2) return;
      var x1 = q1.x + q1.w / 2, y1 = q1.y - fs * 0.55;
      var x2 = q2.x + q2.w / 2, y2 = q2.y - fs * 0.55;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.4; g.globalAlpha = 0.85;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      var ang = Math.atan2(y2 - y1, x2 - x1);
      var ah = Math.max(5, fs * 0.28);
      g.beginPath();
      g.moveTo(x2, y2);
      g.lineTo(x2 - ah * Math.cos(ang - 0.42), y2 - ah * Math.sin(ang - 0.42));
      g.lineTo(x2 - ah * Math.cos(ang + 0.42), y2 - ah * Math.sin(ang + 0.42));
      g.closePath(); g.fill();
      g.globalAlpha = 1;
      g.font = "600 " + Math.max(8, fs * 0.48) + "px 'Open Sans', sans-serif";
      g.textAlign = "center"; g.textBaseline = "bottom";
      g.fillText(text, (x1 + x2) / 2, Math.min(y1, y2) - 4);
      g.textAlign = "left"; g.textBaseline = "alphabetic";
    }
    function strike(g, r, i, col, fs) {
      var q = r[i]; if (!q) return;
      g.strokeStyle = col; g.lineWidth = 1.5; g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(q.x - 2, q.y - fs * 0.3); g.lineTo(q.x + q.w + 2, q.y - fs * 0.3); g.stroke();
      g.globalAlpha = 1;
    }
    function circleWord(g, r, i, col, fs) {
      var q = r[i]; if (!q) return;
      g.strokeStyle = col; g.lineWidth = 1.3; g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(q.x + q.w / 2, q.y - fs * 0.28, q.w / 2 + 5, fs * 0.62, 0, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
    function drawBackdrop(C, w, h, g) {
      g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
      var bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, V.alpha(C.paper2, 0.95));
      bg.addColorStop(0.55, V.alpha(C.paper, 0.55));
      bg.addColorStop(1, V.alpha(C.paper2, 0.75));
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      var glow = g.createRadialGradient(w * 0.28, h * 0.15, 8, w * 0.28, h * 0.15, Math.max(w, h) * 0.7);
      glow.addColorStop(0, V.alpha(C.green, 0.045));
      glow.addColorStop(1, V.alpha(C.paper, 0));
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      V.grid(g, w, h, C, 28, 0.055);
    }
    function drawNotebook(C, w, h, g) {
      var pad = Math.max(10, Math.min(18, w * 0.022));
      var cardX = pad, cardY = pad, cardW = w - pad * 2, cardH = h - pad * 2;
      var colors = noteColors(C);
      g.save();
      g.shadowColor = "rgba(0,0,0,0.22)";
      g.shadowBlur = 26;
      g.shadowOffsetX = 2;
      g.shadowOffsetY = 10;
      g.fillStyle = C.paper;
      g.fillRect(cardX, cardY, cardW, cardH);
      g.restore();
      g.strokeStyle = V.alpha(C.lineStrong, 0.75);
      g.lineWidth = 1;
      g.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);
      g.save();
      g.beginPath();
      g.rect(cardX + 1, cardY + 1, cardW - 2, cardH - 2);
      g.clip();
      var paper = g.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
      paper.addColorStop(0, V.alpha(C.paper2, 0.7));
      paper.addColorStop(1, V.alpha(C.paper, 0.2));
      g.fillStyle = paper; g.fillRect(cardX, cardY, cardW, cardH);
      g.strokeStyle = V.alpha(C.lilac, 0.28);
      g.beginPath(); g.moveTo(cardX + 34, cardY + 14); g.lineTo(cardX + 34, cardY + cardH - 14); g.stroke();
      var titleSize = Math.max(13, Math.min(19, cardW * 0.024));
      g.fillStyle = C.ink;
      g.font = '700 ' + titleSize + 'px "Barlow", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText(DE ? "Das gemeinsame Notizbuch" : "The shared notebook", cardX + 48, cardY + 30);
      if (cardW > 420) {
        g.fillStyle = C.muted;
        g.font = '600 ' + Math.max(9, titleSize * 0.56) + 'px "Open Sans", sans-serif';
        g.fillText(DE ? "Jede Schicht liest den Stand und schreibt ihre Beobachtung dazu." : "Every layer reads the state and writes its observation into it.", cardX + 48, cardY + 47);
      }
      var fs = Math.max(15, Math.min(29, cardW * 0.038));
      g.font = '600 ' + fs + 'px Georgia, serif';
      var rects = wordRects(g, cardX + 50, cardY + 76, cardW - 100, fs, cardY + cardH - 40);
      var lineYs = [];
      rects.forEach(function (q) { if (lineYs.indexOf(q.y) === -1) lineYs.push(q.y); });
      lineYs.sort(function (a, b) { return a - b; });
      var ruleYs = [];
      if (lineYs.length) {
        var lineH = lineYs.length > 1 ? lineYs[1] - lineYs[0] : Math.max(fs * 1.7, 56);
        var lineOffset = fs * 0.36;
        var baseLine = lineYs[0] + lineOffset;
        g.strokeStyle = V.alpha(C.ink, 0.42);
        g.lineWidth = 1.15;
        function drawRule(yy) {
          g.beginPath(); g.moveTo(cardX + 1, yy); g.lineTo(cardX + cardW - 14, yy); g.stroke();
          ruleYs.push(yy);
        }
        for (var up = baseLine - lineH; up > cardY + 58; up -= lineH) drawRule(up);
        for (var down = baseLine; down < cardY + cardH - 34; down += lineH) drawRule(down);
        ruleYs.sort(function (a, b) { return a - b; });
      }
      g.fillStyle = C.ink;
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      rects.forEach(function (q) { g.fillText(q.word, q.x, q.y); });
      for (var i = 0; i < layer; i++) {
        var p = i === layer - 1 ? noteProgress : 1;
        g.save();
        g.globalAlpha = p;
        g.translate(0, (1 - p) * 5);
        if (i === layer - 1) {
          g.shadowColor = V.alpha(colors[i], 0.22);
          g.shadowBlur = 6;
        }
        NOTE_LAYERS[i].draw(g, rects, colors[i], C, fs);
        g.restore();
      }
      var hintY = cardY + cardH - 23;
      g.fillStyle = C.soft;
      g.font = 'italic ' + Math.max(9, fs * 0.45) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      var hint = layer === 0
        ? ""
        : layer < NOTE_LAYERS.length
          ? (DE ? "Weiter: Schicht " + (layer + 1) + " schreibt." : "Next: layer " + (layer + 1) + " writes.")
          : (DE ? "Weiter: aus dem Notizbuch wird der Stream." : "Next: the notebook becomes the stream.");
      if (hint) g.fillText(hint, cardX + 50, hintY);
      var holes = [];
      var gapMidpoints = [];
      for (var ri = 0; ri < ruleYs.length - 1; ri++) {
        gapMidpoints.push((ruleYs[ri] + ruleYs[ri + 1]) / 2);
      }
      if (gapMidpoints.length) {
        var holeCount = Math.min(7, gapMidpoints.length);
        for (var hi = 0; hi < holeCount; hi++) {
          var idx = holeCount === 1 ? 0 : Math.round(hi * (gapMidpoints.length - 1) / (holeCount - 1));
          holes.push({ x: cardX + 17, y: gapMidpoints[idx] });
        }
      } else {
        for (var hole = 0; hole < 7; hole++) {
          holes.push({ x: cardX + 17, y: cardY + 58 + hole * ((cardH - 90) / 7) });
        }
      }
      holes.forEach(function (h) {
        var grad = g.createRadialGradient(h.x + 1, h.y + 1, 1, h.x + 1, h.y + 1, 7);
        grad.addColorStop(0, "rgba(0,0,0,0.20)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.arc(h.x + 1, h.y + 1, 7, 0, Math.PI * 2);
        g.fill();
      });
      g.save();
      g.globalCompositeOperation = "destination-out";
      holes.forEach(function (h) {
        g.beginPath();
        g.arc(h.x, h.y, 2.6, 0, Math.PI * 2);
        g.fill();
      });
      g.restore();
      holes.forEach(function (h) {
        g.strokeStyle = V.alpha(C.lineStrong, 0.55);
        g.lineWidth = 0.8;
        g.beginPath();
        g.arc(h.x, h.y, 2.6, 0, Math.PI * 2);
        g.stroke();
      });
      g.restore();
    }
    function drawLegend(g, x, y, C, onPaper) {
      var items = [
        { col: C.blue, label: DE ? "vorherige Outputs" : "previous outputs" },
        { col: C.petrol, label: "Transformer-Block" },
        { col: C.green, label: "LayerNorm" }
      ];
      g.font = '600 ' + Math.max(8, Math.min(10, api.font("canvas-sm"))) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "middle";
      items.forEach(function (item, i) {
        var xx = x + i * 118;
        g.fillStyle = item.col;
        g.fillRect(xx, y - 4, 8, 8);
        g.fillStyle = onPaper ? C.ink : V.alpha(C.paper, 0.88);
        g.fillText(item.label, xx + 12, y + 0.5);
      });
    }
    function drawMiniBars(g, x, y, w, h, values, C) {
      var slot = w / 6;
      var barW = Math.max(2, slot * 0.5);
      var zero = y + h / 2;
      var maxAbs = Math.max.apply(null, values.map(function (v) { return Math.abs(v || 0); }).concat([1]));
      g.strokeStyle = V.alpha(C.lineStrong, 0.35);
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, zero); g.lineTo(x + w, zero); g.stroke();
      for (var j = 0; j < 6; j++) {
        var xx = x + slot * (j + 0.5) - barW / 2;
        var v = values[j] || 0;
        var bh = v / maxAbs * (h / 2 - 2);
        g.fillStyle = V.alpha(C.petrol, 0.82);
        g.fillRect(xx, Math.min(zero, zero - bh), barW, Math.max(1, Math.abs(bh)));
      }
    }
    function drawSentenceStrip(g, x, y, w, C, onDark) {
      g.font = '600 ' + Math.max(8, Math.min(11, w * 0.016)) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "middle";
      var xx = x;
      SENTENCE_PAIRS.forEach(function (pair) {
        var word = pair[0] + " ";
        var col = pair[1] === "att" ? C.green : pair[1] === "ffn" ? C.gold : onDark;
        g.fillStyle = col;
        g.fillText(word, xx, y);
        xx += g.measureText(word).width;
      });
    }
    function drawFlowGap(g, x1, x2, y, now, col, showLn) {
      g.strokeStyle = V.alpha(col, 0.45);
      g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x1, y); g.lineTo(x2 - 6, y); g.stroke();
      g.fillStyle = V.alpha(col, 0.65);
      g.beginPath();
      g.moveTo(x2, y);
      g.lineTo(x2 - 6, y - 3);
      g.lineTo(x2 - 6, y + 3);
      g.closePath();
      g.fill();
      if (showLn) {
        g.fillStyle = V.alpha(col, 0.82);
        g.font = '700 ' + Math.max(7, api.font("canvas-sm") - 2) + 'px "Barlow", sans-serif';
        g.textAlign = "center"; g.textBaseline = "bottom";
        g.fillText("LN", (x1 + x2) / 2, y - 5);
      }
    }
    function drawStream(C, w, h, g, now) {
      var pad = Math.max(10, Math.min(18, w * 0.022));
      var panelX = pad, panelY = pad, panelW = w - pad * 2;
      var riverH = Math.min(240, Math.max(120, h * 0.44));
      var barY = panelY + riverH + 10;
      var barH = h - barY - pad;
      var wide = w >= 560;
      var riverBg = V.mix(C.petrol, C.paper || "#ffffff", 0.86);
      var onDark = C.ink;
      var onDarkSoft = C.soft;
      var onDarkFaint = C.muted;
      g.save();
      g.shadowColor = V.alpha(C.petrol, 0.16);
      g.shadowBlur = 18;
      g.shadowOffsetY = 6;
      g.fillStyle = riverBg;
      g.fillRect(panelX, panelY, panelW, riverH);
      g.restore();
      g.strokeStyle = V.alpha(C.petrol, 0.16);
      g.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, riverH - 1);
      g.fillStyle = onDark;
      g.font = '700 ' + Math.max(12, Math.min(17, panelW * 0.022)) + 'px "Barlow", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText(DE ? "Residual Stream" : "Residual stream", panelX + 16, panelY + 23);
      g.fillStyle = onDarkSoft;
      g.font = '600 ' + Math.max(9, Math.min(12, panelW * 0.014)) + 'px "Open Sans", sans-serif';
      if (wide) drawSentenceStrip(g, panelX + 16, panelY + 42, panelW - 32, C, onDarkSoft);
      else g.fillText(DE ? "Derselbe Satz, jetzt als Stream." : "The same sentence, now as a stream.", panelX + 16, panelY + 38);
      var sx = panelX + 14;
      var sy = panelY + (wide ? 58 : 48);
      var gap = wide ? 16 : 10;
      var stages = STREAM_LAYERS.length;
      var sw = (panelW - 28 - gap * (stages - 1)) / stages;
      var sh = wide ? Math.max(64, riverH - sy + panelY - 10) : Math.max(48, riverH - sy + panelY - 8);
      var streamPalette = streamColors(C);
      streamBoxHits = [];
      for (var i = 0; i < STREAM_LAYERS.length; i++) {
        var x = sx + i * (sw + gap);
        var active = i === streamLayer;
        var col = streamPalette[i];
        g.fillStyle = active ? V.alpha(col, 0.10) : V.alpha(C.petrol, 0.035);
        g.fillRect(x, sy, sw, sh);
        g.strokeStyle = active ? V.alpha(col, 0.95) : V.alpha(C.petrol, 0.16);
        g.lineWidth = active ? 1.8 : 1;
        g.strokeRect(x + 0.5, sy + 0.5, sw - 1, sh - 1);
        if (active) {
          g.save();
          g.shadowColor = V.alpha(col, 0.6);
          g.shadowBlur = 12;
          g.strokeStyle = V.alpha(col, 0.55);
          g.strokeRect(x + 0.5, sy + 0.5, sw - 1, sh - 1);
          g.restore();
        }
        var label = i === 0 ? "Start" : "Block " + i;
        g.fillStyle = active ? onDark : onDarkSoft;
        g.font = '700 ' + Math.max(9, Math.min(12, sw * 0.052)) + 'px "Barlow", sans-serif';
        g.textAlign = "left"; g.textBaseline = "middle";
        g.fillText(label, x + 8, sy + 13);
        var p = partsAt(i);
        var miniVals = i === 0 ? START_BASE : p.norm;
        drawMiniBars(g, x + 8, sy + sh - Math.max(18, sh * 0.34), sw - 16, Math.max(12, sh * 0.28), miniVals, C);
        streamBoxHits.push({ x: x, y: sy, w: sw, h: sh, i: i });
      }
      for (var gi = 0; gi < STREAM_LAYERS.length - 1; gi++) {
        var gx1 = sx + gi * (sw + gap) + sw;
        var gx2 = sx + (gi + 1) * (sw + gap);
        drawFlowGap(g, gx1 + 2, gx2 - 2, sy + sh / 2, now, streamPalette[gi + 1], gi > 0);
      }
      g.save();
      g.shadowColor = V.alpha(C.petrol, 0.14);
      g.shadowBlur = 14;
      g.shadowOffsetY = 4;
      g.fillStyle = C.paper;
      g.fillRect(panelX, barY, panelW, barH);
      g.restore();
      g.strokeStyle = V.alpha(C.lineStrong, 0.8);
      g.strokeRect(panelX + 0.5, barY + 0.5, panelW - 1, barH - 1);
      g.fillStyle = C.ink;
      g.font = '700 ' + Math.max(11, Math.min(15, panelW * 0.019)) + 'px "Barlow", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText(DE ? "Sechs Dimensionen" : "Six dimensions", panelX + 16, barY + 24);
      g.fillStyle = C.soft;
      g.font = '600 ' + Math.max(8, Math.min(10, panelW * 0.0125)) + 'px "Open Sans", sans-serif';
      var layerText;
      if (streamLayer === 0) layerText = DE ? "Start: sechs konstruierte Dimensionen" : "Start: six constructed dimensions";
      else if (normStep === 0) layerText = DE ? "Block " + streamLayer + " · Schritt 1/2: Addition (vor LayerNorm)" : "Block " + streamLayer + " · step 1/2: addition (before LayerNorm)";
      else layerText = DE ? "Block " + streamLayer + " · Schritt 2/2: LayerNorm · Mittelwert 0, Std 1" : "Block " + streamLayer + " · step 2/2: LayerNorm · mean 0, std 1";
      g.fillText(layerText, panelX + 16, barY + 40);
      if (panelW > 430) drawLegend(g, panelX + panelW - 390, barY + 26, C, true);
      var plotX = panelX + 24;
      var plotW = panelW - 48;
      var plotTop = barY + (panelW > 430 ? 58 : 48);
      var plotBottom = barY + barH - 34;
      var plotH = Math.max(60, plotBottom - plotTop);
      var zeroY = plotTop + plotH / 2;
      var halfH = plotH / 2 - 8;
      var maxAbs = maxAbsStream();
      var scale = halfH / Math.max(maxAbs, 0.8);
      var slot = plotW / 6;
      barHits = [];
      function yFor(v) { return zeroY - v * scale; }
      function drawSeg(x, w, y1, y2, color, alpha) {
        var top = Math.min(y1, y2);
        var hh = Math.abs(y2 - y1);
        if (hh < 0.4) return;
        g.save();
        g.globalAlpha = alpha;
        g.fillStyle = color;
        g.fillRect(x, top, w, hh);
        g.restore();
      }
      g.strokeStyle = V.alpha(C.lineStrong, 0.55);
      g.setLineDash([3, 4]);
      g.beginPath(); g.moveTo(plotX, zeroY); g.lineTo(plotX + plotW, zeroY); g.stroke();
      g.setLineDash([]);
      g.fillStyle = C.muted;
      g.font = '600 ' + Math.max(8, Math.min(10, slot * 0.22)) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText("0", plotX - 12, zeroY);
      for (var d = 0; d < 6; d++) {
        var cx = plotX + slot * (d + 0.5);
        var bw = Math.min(46, slot * 0.54);
        var baseV = baseShown[d], attnV = attnShown[d], ffnV = ffnShown[d];
        var updV = attnV + ffnV;
        var rawV = baseV + updV;
        var y0 = zeroY, yb = yFor(baseV), yr = yFor(rawV);
        if (d === hoverDim) {
          g.fillStyle = V.alpha(C.line, 0.16);
          g.fillRect(plotX + slot * d, plotTop, slot, plotBottom - plotTop);
        }
        if (normStep === 0) {
          drawSeg(cx - bw / 2, bw, y0, yb, C.blue, 0.80);
          drawSeg(cx - bw / 2, bw, yb, yr, C.petrol, 0.88);
          g.strokeStyle = d === hoverDim ? C.petrol : V.alpha(C.lineStrong, 0.7);
          g.lineWidth = d === hoverDim ? 1.6 : 0.8;
          g.beginPath(); g.moveTo(cx - bw / 2 - 3, yr); g.lineTo(cx + bw / 2 + 3, yr); g.stroke();
          g.fillStyle = d === hoverDim ? C.petrol : C.soft;
          g.font = '700 ' + Math.max(8, Math.min(10, slot * 0.2)) + 'px "Open Sans", sans-serif';
          g.textAlign = "center"; g.textBaseline = "alphabetic";
          var ly = rawV >= 0 ? yr - 5 : yr + 12;
          ly = Math.max(plotTop + 10, Math.min(plotBottom - 4, ly));
          g.fillText(rawV.toFixed(2), cx, ly);
        } else {
          drawSeg(cx - bw / 2, bw, y0, yb, C.blue, 0.14);
          drawSeg(cx - bw / 2, bw, yb, yr, C.petrol, 0.14);
          var yn = yFor(normShown[d]);
          drawSeg(cx - bw / 2, bw, zeroY, yn, C.green, 0.90);
          g.strokeStyle = d === hoverDim ? C.green : V.alpha(C.lineStrong, 0.7);
          g.lineWidth = d === hoverDim ? 1.6 : 0.8;
          g.beginPath(); g.moveTo(cx - bw / 2 - 3, yn); g.lineTo(cx + bw / 2 + 3, yn); g.stroke();
          g.fillStyle = d === hoverDim ? C.green : C.soft;
          g.font = '700 ' + Math.max(8, Math.min(10, slot * 0.2)) + 'px "Open Sans", sans-serif';
          g.textAlign = "center"; g.textBaseline = "alphabetic";
          var ny = normShown[d] >= 0 ? yn - 5 : yn + 12;
          ny = Math.max(plotTop + 10, Math.min(plotBottom - 4, ny));
          g.fillText(normShown[d].toFixed(2), cx, ny);
        }
        g.fillStyle = d === hoverDim ? C.petrol : C.muted;
        g.font = '600 ' + Math.max(8, Math.min(10, slot * 0.22)) + 'px "Open Sans", sans-serif';
        g.textAlign = "center"; g.textBaseline = "alphabetic";
        g.fillText("d" + (d + 1), cx, plotBottom + 16);
        barHits.push({ x: plotX + slot * d, y: plotTop, w: slot, h: plotBottom - plotTop + 18, i: d });
      }
      g.strokeStyle = V.alpha(C.lineStrong, 0.9);
      g.beginPath(); g.moveTo(plotX, plotBottom); g.lineTo(plotX + plotW, plotBottom); g.stroke();
    }
    function drawGpt2(C, w, h, g, now) {
      var pad = Math.max(8, Math.min(16, w * 0.018));
      var railW = Math.max(90, Math.min(106, w * 0.18));
      var left = pad + railW;
      var right = w - pad;
      g.save();
      g.shadowColor = V.alpha(C.petrol, 0.12);
      g.shadowBlur = 16;
      g.shadowOffsetY = 5;
      g.fillStyle = C.paper;
      g.fillRect(pad, pad, w - pad * 2, h - pad * 2);
      g.restore();
      g.strokeStyle = V.alpha(C.lineStrong, 0.72);
      g.strokeRect(pad + 0.5, pad + 0.5, w - pad * 2 - 1, h - pad * 2 - 1);

      g.fillStyle = C.ink;
      g.font = '700 ' + Math.max(11, Math.min(16, w * 0.021)) + 'px "Barlow", sans-serif';
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillText(DE ? "GPT-2 Residualstrom · alle Token, ein gemeinsamer Weg" : "GPT-2 residual stream · all tokens, one shared path", left, pad + 22);
      g.fillStyle = C.soft;
      g.font = '600 ' + Math.max(7, Math.min(9.5, w * 0.012)) + 'px "Open Sans", sans-serif';
      g.fillText(DE ? "„Curiouser and curiouser!“ · Lewis Carroll, Alice im Wunderland (1865) · pro Token normalisiert" : "“Curiouser and curiouser!” · Lewis Carroll, Alice’s Adventures in Wonderland (1865) · normalised per token", left, pad + 38);

      if (!gpt2.data) {
        g.fillStyle = gpt2.error ? C.lilac : C.muted;
        g.font = '600 ' + Math.max(9, Math.min(12, w * 0.016)) + 'px "Open Sans", sans-serif';
        g.fillText(gpt2.error
          ? (DE ? "GPT-2-Daten konnten nicht geladen werden: " + gpt2.error : "Could not load GPT-2 data: " + gpt2.error)
          : (DE ? "Lade GPT-2-Aktivierungen …" : "Loading GPT-2 activations …"), left, pad + 62);
        return;
      }

      var top = pad + 52;
      var bottom = h - pad - 24;
      var gap = Math.max(2, Math.min(5, h * 0.009));
      var labelW = Math.min(74, Math.max(42, (right - left) * 0.16));
      var plotX = left + labelW + 6;
      var plotW = Math.max(80, right - plotX - 4);
      var dims = 50;
      var slot = plotW / dims;
      var barW = Math.max(1, Math.min(7, slot * 0.7));
      var activeLayer = Math.round(gpt2.layer);
      var prevLayer = gpt2.layer - activeLayer < 0.04 ? Math.max(0, activeLayer - 1) : activeLayer;
      gpt2.hits = [];
      gpt2.tokenHits = [];
      gpt2.layerHits = [];

      for (var t = 0; t < rows; t++) {
        var y0 = top + t * (rowH + gap);
        var yMid = y0 + rowH * 0.52;
        var half = Math.max(4, rowH * 0.34);
        var hoverRow = gpt2.hoverToken === t;
        g.fillStyle = hoverRow ? V.alpha(C.gold, 0.08) : (t % 2 ? V.alpha(C.paper2, 0.5) : V.alpha(C.paper, 0.18));
        g.fillRect(left, y0, right - left, rowH);
        g.strokeStyle = V.alpha(C.line, 0.45);
        g.beginPath(); g.moveTo(left, y0 + rowH); g.lineTo(right, y0 + rowH); g.stroke();

        var label = String(gpt2.data[t].token || "").replace(/^ /, "") || "␣";
        if (label.length > 10) label = label.slice(0, 9) + "…";
        g.fillStyle = hoverRow ? C.ink : C.petrol;
        g.font = '700 ' + Math.max(7, Math.min(11, rowH * 0.34)) + 'px "Open Sans", sans-serif';
        g.textAlign = "left"; g.textBaseline = "middle";
        g.fillText(label, left + 2, yMid - (rowH > 26 ? 3 : 0));
        if (rowH > 22) {
          g.fillStyle = C.muted;
          g.font = '600 ' + Math.max(6, Math.min(8, rowH * 0.24)) + 'px "Open Sans", sans-serif';
          g.fillText("#" + (t + 1), left + 2, yMid + Math.max(7, rowH * 0.22));
        }

        g.strokeStyle = V.alpha(C.lineStrong, 0.35);
        g.setLineDash([2, 3]);
        g.beginPath(); g.moveTo(plotX, yMid); g.lineTo(plotX + plotW, yMid); g.stroke();
        g.setLineDash([]);

        var cur = gpt2TokenAt(t, gpt2.layer, dims);
        var prev = gpt2Row(t, prevLayer, dims);
        var mean = gpt2Mean(cur);
        var std = Math.max(0.0001, gpt2Std(cur, mean));
        var curN = cur.map(function (v) { return clamp((v - mean) / std, -3.2, 3.2); });
        var prevN = prev.map(function (v) { return clamp((v - mean) / std, -3.2, 3.2); });
        var linePts = [];

        for (var d = 0; d < dims; d++) {
          var cx = plotX + slot * (d + 0.5);
          var x = cx - barW / 2;
          var pv = prevN[d] || 0;
          var cv = curN[d] || 0;
          var py = yMid - pv * half / 2.4;
          var cy = yMid - cv * half / 2.4;
          if (hoverRow && gpt2.hoverDim === d) {
            g.fillStyle = V.alpha(C.line, 0.14);
            g.fillRect(plotX + slot * d, y0, slot, rowH);
          }
          g.fillStyle = V.alpha(C.sky, 0.30);
          g.fillRect(x, Math.min(yMid, py), barW, Math.max(1, Math.abs(py - yMid)));
          g.fillStyle = cv >= 0 ? V.alpha(C.blue, 0.82) : V.alpha(C.lilac, 0.82);
          g.fillRect(x, Math.min(yMid, cy), barW, Math.max(1, Math.abs(cy - yMid)));
          if (activeLayer > 0) {
            g.strokeStyle = V.alpha(C.gold, 0.85);
            g.lineWidth = 1;
            g.beginPath(); g.moveTo(cx, py); g.lineTo(cx, cy); g.stroke();
          }
          linePts.push([cx, cy]);
          gpt2.hits.push({ token: t, dim: d, x: plotX + slot * d, y: y0, w: slot, h: rowH });
        }

        if (linePts.length > 1) {
          function traceSmooth() {
            g.beginPath();
            g.moveTo(linePts[0][0], linePts[0][1]);
            for (var i = 1; i < linePts.length - 1; i++) {
              var xc = (linePts[i][0] + linePts[i + 1][0]) / 2;
              var yc = (linePts[i][1] + linePts[i + 1][1]) / 2;
              g.quadraticCurveTo(linePts[i][0], linePts[i][1], xc, yc);
            }
            var last = linePts[linePts.length - 1];
            g.lineTo(last[0], last[1]);
          }
          g.save();
          g.shadowColor = V.alpha(C.petrol, 0.32);
          g.shadowBlur = 7;
          g.strokeStyle = V.alpha(C.petrol, 0.20);
          g.lineWidth = 1.5;
          traceSmooth();
          g.stroke();
          g.restore();
          g.strokeStyle = V.alpha(C.petrol, 0.34);
          g.lineWidth = 0.8;
          traceSmooth();
          g.stroke();
        }
      }

      g.fillStyle = C.muted;
      g.font = '600 ' + Math.max(7, Math.min(9, w * 0.011)) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText(DE ? "Gezeigt werden nur die ersten 50 der insgesamt 768 Dimensionen." : "Only the first 50 of 768 dimensions are shown.", left, h - pad - 7);
      g.textAlign = "right";
      g.fillText(activeLayer === 0 ? "Embedding" : (DE ? "Transformer-Block " + activeLayer + " / 12" : "transformer block " + activeLayer + " / 12"), right, h - pad - 7);
    }
    function setQwenSample(index) {
      if (!gpt2.samples || !gpt2.samples[index]) return;
      qwenStopAudio(true);
      var wasStopped = gpt2.userStopped;
      gpt2.sample = index;
      if (gpt2.compare === index) {
        gpt2.compare = -1;
        gpt2.controlsMode = "";
      }
      var s = gpt2.samples[index];
      gpt2.data = s.tokens.map(function (tok, i) { return { token: tok, token_id: i, layers: [] }; });
      gpt2.token = 0;
      gpt2.fromToken = 0;
      gpt2.tokenMix = 1;
      gpt2.hoverDim = -1;
      gpt2.hoverToken = -1;
      gpt2.hoverSample = -1;
      gpt2.dimOffset = 0;
      gpt2.layer = 0;
      gpt2.target = 0;
      gpt2.diffMix = gpt2.diffOnly ? 1 : 0;
      gpt2.diffTarget = gpt2.diffMix;
      gpt2.diffStart = 0;
      gpt2.diffLayerFrom = 0;
      gpt2.diffLayerTo = 0;
      gpt2.diffLayerMix = 1;
      gpt2.diffLayerStart = 0;
      gpt2.userStopped = wasStopped;
      gpt2.playing = !wasStopped && !reduced;
      gpt2.nextAt = performance.now() + 900;
      gpt2.maxAbs = 1;
      gpt2.activity = [];
      qlog("sample:switch", { index: index, text: s.text.trim(), stopped: wasStopped, cached: !!s.residual });
      loadQwenMatrix(index);
      sync();
      draw();
      ensureLoop();
    }
    function qwenAudioHintHTML() {
      var text = gpt2.audioPending
        ? (DE ? "♪ Klang wird berechnet …" : "♪ rendering melody …")
        : gpt2.audioPlay
          ? (DE ? "♪ spielt · Layer folgt der Melodie" : "♪ playing · layer follows the melody")
          : (DE ? "♪ Token anklicken = Melodie" : "♪ click a token = melody");
      return '<span class="ls-res-audio-hint" style="font:600 9px/1.2 \'Open Sans\',sans-serif;color:var(--ls-gold,#b8862b);white-space:nowrap">' + text + '</span>';
    }
    function qwenCompareReadoutHTML() {
      var sA = gpt2.samples[gpt2.sample];
      var sB = gpt2.samples[gpt2.compare];
      var matA = qwenMatrixOf(gpt2.sample);
      var matB = qwenMatrixOf(gpt2.compare);
      var modeLabel = gpt2.mode === "attn" ? "attention" : gpt2.mode === "ffn" ? "FFN" : (DE ? "Residual" : "residual");
      if (!sA || !sB || !matA || !matB) {
        return '<span class="ls-res-phase-label">Qwen2-0.5B · ' + "compare" + ' · ' + modeLabel + '</span><b>' + (DE ? "Lade Vergleichsmatrix …" : "Loading comparison matrix …") + '</b>';
      }
      var rows = Math.min(matA.length, matB.length);
      var lastA = sA.tokens.length - 1;
      var lastB = sB.tokens.length - 1;
      var li = Math.max(0, Math.min(rows - 1, Math.round(gpt2.target)));
      var similar = 0;
      var maxHere = 0;
      var top = [];
      for (var d = 0; d < gpt2.hidden; d++) {
        var a = qwenCmpValue(matA, li, lastA, d);
        var b = qwenCmpValue(matB, li, lastB, d);
        var dv = a - b;
        var ad = Math.abs(dv);
        if (ad <= 0.01 * Math.max(Math.abs(a), Math.abs(b), 1e-6)) similar++;
        if (ad > maxHere) maxHere = ad;
        top.push([d, a, b, dv, ad]);
      }
      top.sort(function (p, q) { return q[4] - p[4]; });
      var bestLayer = 0;
      var bestMean = -1;
      var bestDim = 0;
      var bestLayerDiff = 0;
      var bestLayerA = 0;
      var bestLayerB = 0;
      for (var l = 0; l < rows; l++) {
        var sum = 0;
        var lm = 0;
        var ldim = 0;
        var la = 0;
        var lb = 0;
        for (var dd = 0; dd < gpt2.hidden; dd++) {
          var av = qwenCmpValue(matA, l, lastA, dd);
          var bv = qwenCmpValue(matB, l, lastB, dd);
          var dvv = Math.abs(av - bv);
          sum += dvv;
          if (dvv > lm) { lm = dvv; ldim = dd; la = av; lb = bv; }
        }
        var mean = sum / gpt2.hidden;
        if (mean > bestMean) {
          bestMean = mean;
          bestLayer = l;
          bestDim = ldim;
          bestLayerDiff = lm;
          bestLayerA = la;
          bestLayerB = lb;
        }
      }
      function fmtV(v) {
        var a = Math.abs(v);
        return (v < 0 ? "−" : "") + (a >= 100 ? String(Math.round(a)) : a >= 10 ? a.toFixed(1) : a.toFixed(2));
      }
      function preds(s2, tag) {
        return (s2.top || []).slice(0, 3).map(function (p) {
          return '<span style="white-space:nowrap"><b style="font-weight:600">' + tag + '</b> ' + esc(String(p.token).replace(/^ /, "␣")) + ' <small style="color:var(--ls-muted,#758198)">' + (p.prob * 100).toFixed(1) + '%</small></span>';
        }).join(" ");
      }
      var topHere = top.slice(0, 5).map(function (p) {
        return '<span style="white-space:nowrap">d' + p[0] + ' <small style="color:var(--ls-muted,#758198)">A ' + fmtV(p[1]) + ' / B ' + fmtV(p[2]) + '</small> <b style="font-weight:600">Δ ' + (p[3] >= 0 ? "+" : "−") + fmtV(Math.abs(p[3])) + '</b></span>';
      }).join(" · ");
      var lensA = sA.lens || [], lensB = sB.lens || [];
      var lensCount = Math.max(lensA.length, lensB.length);
      function lensTitle(entry) {
        return (entry || []).slice(0, 5).map(function (d) {
          return String(d.token).replace(/^ /, "␣") + " " + (d.prob * 100).toFixed(1) + "%";
        }).join(" · ");
      }
      function lensLine(entry, tag, color) {
        var best = entry && entry[0];
        var tok = best ? escAttr(String(best.token).replace(/^ /, "␣")) : "–";
        var pct = best ? Math.round(best.prob * 100) : 0;
        var alpha = best ? Math.max(0.35, Math.min(1, best.prob * 2.2)) : 0.25;
        return '<span style="display:flex;gap:3px;align-items:baseline;max-width:100%;overflow:hidden;white-space:nowrap;color:' + color + '">' +
          '<b style="font-size:8px;font-weight:700">' + tag + '</b>' +
          '<span style="font-size:9px;overflow:hidden;text-overflow:ellipsis;opacity:' + alpha.toFixed(2) + '">' + tok + '</span>' +
          '<small style="font-size:8px;color:var(--ls-muted,#758198)">' + pct + '%</small></span>';
      }
      var lensCells = [];
      for (var ll = 0; ll < lensCount; ll++) {
        var ea = lensA[ll], eb = lensB[ll];
        if ((!ea || !ea.length) && (!eb || !eb.length)) continue;
        var lensCurrent = ll === Math.round(gpt2.target);
        var lensText = "Layer " + ll + " · A: " + lensTitle(ea) + " · B: " + lensTitle(eb);
        lensCells.push('<button type="button" data-qwen-layer="' + ll + '" title="' + escAttr(lensText) + '" style="' +
          'appearance:none;border:1px solid ' + (lensCurrent ? 'var(--ls-gold,#e7ad55)' : 'var(--ls-line,#d8d2c4)') + ';' +
          'background:' + (lensCurrent ? 'var(--ls-gold-soft,#f6e2bd)' : 'var(--ls-paper,#fffdf8)') + ';' +
          'font:600 9px/1.1 "Open Sans",sans-serif;letter-spacing:0;text-transform:none;padding:2px 5px;' +
          'min-width:78px;max-width:124px;border-radius:3px;cursor:pointer;text-align:left;' +
          'display:inline-flex;flex-direction:column;gap:1px">' +
          '<small style="font-size:8px;color:var(--ls-muted,#758198);font-weight:600">L' + ll + '</small>' +
          lensLine(ea, "A", "var(--ls-blue,#3f6fb3)") +
          lensLine(eb, "B", "var(--ls-petrol,#004b6f)") +
          '</button>');
      }
      var lensHTML = lensCells.length
        ? '<span style="color:var(--ls-muted,#758198);margin-top:2px">' + (DE ? "Logit-Linse pro Layer (letztes Token, A/B, Layer anklickbar):" : "Logit lens per layer (last token, A/B, click a layer):") + '</span>' +
          '<span style="display:flex;flex-wrap:wrap;gap:3px 4px">' + lensCells.join("") + '</span>'
        : "";
      return '<span class="ls-res-phase-label">Qwen2-0.5B · ' + "compare" + ' · ' + modeLabel + (gpt2.diffOnly && gpt2.mode === "residual" ? ' · Δ' : '') + '</span>' +
        qwenAudioHintHTML() +
        '<b>' + (DE ? "Letztes Token: A „" : "last token: A “") + esc(sA.text.trim()) + (DE ? "“ vs B „" : "” vs B “") + esc(sB.text.trim()) + (DE ? "“" : "”") + '</b>' +
        '<span>' + (DE ? "gleiche Werte in Layer " : "similar values in layer ") + li + ': ' + similar + ' / ' + gpt2.hidden + ' (' + (DE ? "≤1 % Abweichung" : "≤1% difference") + ')' +
          ' · ' + (DE ? "größtes Δ hier " : "largest Δ here ") + fmtV(maxHere) + '</span>' +
        '<span style="display:flex;flex-wrap:wrap;gap:3px 14px">' + preds(sA, "A") + preds(sB, "B") + '</span>' +
        lensHTML +
        '<span>' + (DE ? "Layer mit größtem mittleren Δ: " : "layer with largest mean Δ: ") + bestLayer + ' · d' + bestDim + ' · A ' + fmtV(bestLayerA) + ' / B ' + fmtV(bestLayerB) + ' · Δ ' + fmtV(bestLayerDiff) + '</span>' +
        '<span>' + (DE ? "größte Unterschiede: " : "largest differences: ") + topHere + '</span>' +
        '<span style="color:var(--ls-muted,#758198)">' + (DE ? "A oben, B unten · gleiche Layer und Dimensionen · pro Token normiert" : "A above, B below · same layer and dimensions · normalised per token") + '</span>';
    }
    function qwenReadoutHTML() {
      if (!gpt2.samples || !gpt2.samples[gpt2.sample] || !gpt2.data) {
        return '<span class="ls-res-phase-label">Qwen2-0.5B</span><b>' + (DE ? "Lädt …" : "Loading …") + '</b>';
      }
      if (gpt2.compare >= 0 && gpt2.compare !== gpt2.sample && gpt2.samples[gpt2.compare]) {
        return qwenCompareReadoutHTML();
      }
      var s = gpt2.samples[gpt2.sample];
      var modeLabel = gpt2.mode === "attn" ? "attention" : gpt2.mode === "ffn" ? "FFN" : (DE ? "Residual" : "residual");
      var statKey = gpt2.mode === "attn" ? "attn_max" : gpt2.mode === "ffn" ? "ffn_max" : "residual_max";
      var statArr = (s.stats && s.stats[statKey]) || [];
      var statIdx = Math.max(0, Math.min(statArr.length - 1, Math.round(gpt2.target)));
      var mx = statArr.length ? statArr[statIdx] : 0;
      function fmtAbs(v) {
        return v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
      }
      function fmtSigned(v) {
        return (v < 0 ? "−" : "") + fmtAbs(Math.abs(v));
      }
      function predBars(list, limit) {
        return (list || []).slice(0, limit).map(function (d) {
          var tw = Math.max(4, Math.min(54, d.prob * 150));
          return '<span style="display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums">' +
            '<i style="display:inline-block;height:7px;width:' + tw + 'px;border-radius:2px;background:var(--ls-gold,#e7ad55)"></i>' +
            '<b style="font-weight:600">' + esc(String(d.token).replace(/^ /, "␣")) + '</b>' +
            '<small style="color:var(--ls-muted,#758198)">' + (d.prob * 100).toFixed(1) + '%</small></span>';
        }).join("");
      }
      var topItems = predBars(s.top, 8);
      var lensList = s.lens || [];
      var viewLayer = Math.max(0, Math.min(lensList.length - 1, Math.round(gpt2.target)));
      var viewLensItems = predBars(lensList[viewLayer] || [], 5);
      var viewLensHTML = '<span class="ls-res-top5"' + (viewLensItems ? "" : ' aria-hidden="true"') + '>' +
        '<span class="ls-res-top5-label">' + (viewLensItems ? (DE ? "Top 5 Vorhersagen in Layer " + viewLayer + " (letztes Token):" : "Top 5 predictions at layer " + viewLayer + " (last token):") : "") + '</span>' +
        '<span class="ls-res-top5-items">' + viewLensItems + '</span>' +
        '</span>';
      var lens = lensList.map(function (entry, i) {
        var best = entry && entry[0];
        var tok = best ? escAttr(String(best.token).replace(/^ /, "␣")) : "–";
        var pct = best ? Math.round(best.prob * 100) : 0;
        var title = "Layer " + i + ": " + (entry || []).slice(0, 5).map(function (d) {
          return String(d.token).replace(/^ /, "␣") + " " + (d.prob * 100).toFixed(1) + "%";
        }).join(" · ");
        var current = i === Math.round(gpt2.target);
        var alpha = best ? Math.max(0.35, Math.min(1, best.prob * 2.2)) : 0.25;
        return '<button type="button" data-qwen-layer="' + i + '" title="' + escAttr(title) + '" style="' +
          'appearance:none;border:1px solid ' + (current ? 'var(--ls-gold,#e7ad55)' : 'var(--ls-line,#d8d2c4)') + ';' +
          'background:' + (current ? 'var(--ls-gold-soft,#f6e2bd)' : 'var(--ls-paper,#fffdf8)') + ';' +
          'color:var(--ls-petrol,#004b6f);font:600 9px/1.15 "Open Sans",sans-serif;letter-spacing:0;text-transform:none;' +
          'padding:2px 5px;min-width:52px;max-width:92px;border-radius:3px;cursor:pointer;text-align:left;' +
          'display:inline-flex;flex-direction:column;gap:1px">' +
          '<span style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:' + alpha.toFixed(2) + '">' + tok + '</span>' +
          '<small style="color:var(--ls-muted,#758198);font-size:8px;font-weight:600;letter-spacing:0;text-transform:none">L' + i + ' · ' + pct + '%</small>' +
          '</button>';
      }).join("");
      var lensHTML = lens
        ? '<span style="color:var(--ls-muted,#758198);margin-top:2px">' + (DE ? "Logit-Linse pro Layer (letztes Token, Layer anklickbar):" : "Logit lens per layer (last token, click a layer):") + '</span>' +
          '<span style="display:flex;flex-wrap:wrap;gap:3px 4px">' + lens + '</span>'
        : "";
      var isDiff = gpt2.diffOnly && gpt2.mode === "residual";
      var mat = gpt2Matrix();
      var prof = (s.stats && s.stats[statKey]) || [];
      if (isDiff && mat) {
        prof = mat.map(function (layer, li) {
          var pm = li > 0 ? mat[li - 1] : null;
          var m = 0;
          for (var t = 0; t < layer.length; t++) {
            for (var d = 0; d < gpt2.hidden; d++) {
              var av = Math.abs((layer[t][d] || 0) - (pm ? (pm[t][d] || 0) : 0));
              if (av > m) m = av;
            }
          }
          return m;
        });
      }
      var pmax = 1;
      prof.forEach(function (v) { if (v > pmax) pmax = v; });
      var layerNow = Math.round(gpt2.target);
      var bars = prof.map(function (v, i) {
        var hh = Math.max(2, Math.round(v / pmax * 16));
        return '<span data-qwen-layer="' + i + '" title="Layer ' + i + ' · ' + (isDiff ? "max |Δ| " : "max |x| ") + v.toFixed(1) + '" style="display:inline-block;width:5px;height:' + hh + 'px;background:' + (i === layerNow ? 'var(--ls-gold,#e7ad55)' : 'var(--ls-petrol,#004b6f)') + ';opacity:' + (i === layerNow ? '1' : '0.32') + ';border-radius:1px;cursor:pointer"></span>';
      }).join("");
      var topDims = "";
      var mxDiff = 0;
      if (mat) {
        var li = Math.max(0, Math.min(mat.length - 1, Math.round(gpt2.target)));
        var lm = mat[li];
        var pm = isDiff && li > 0 ? mat[li - 1] : null;
        var best = [];
        for (var d = 0; d < gpt2.hidden; d++) {
          var bv = 0;
          for (var t = 0; t < lm.length; t++) {
            var vv = Math.abs((lm[t][d] || 0) - (pm ? (pm[t][d] || 0) : 0));
            if (vv > bv) bv = vv;
          }
          if (bv > mxDiff) mxDiff = bv;
          best.push([d, bv]);
        }
        best.sort(function (a, b) { return b[1] - a[1]; });
        topDims = best.slice(0, 6).map(function (pair) {
          return '<span style="white-space:nowrap">d' + pair[0] + ' <b style="font-weight:600">' + fmtAbs(pair[1]) + '</b></span>';
        }).join(" · ");
      }
      if (mat) mx = mxDiff;
      var range = mat ? qwenMatrixRange(gpt2.sample, gpt2.mode, isDiff) : null;
      var numStyle = 'display:inline-block;text-align:right;font-variant-numeric:tabular-nums';
      var mxTxt = '<span style="' + numStyle + ';min-width:5ch">' + fmtAbs(mx) + '</span>';
      var rangeTxt = range
        ? (DE ? ", global Min/Max: " : ", global min/max: ") +
          '<span style="' + numStyle + ';min-width:6ch">' + fmtSigned(range.min) + '</span> / ' +
          '<span style="' + numStyle + ';min-width:6ch">' + fmtSigned(range.max) + '</span>'
        : "";
      return '<span class="ls-res-phase-label">Qwen2-0.5B · ' + modeLabel + (isDiff ? ' · Δ' : '') + '</span>' +
        qwenAudioHintHTML() +
        '<b>' + gpt2LayerText() + '</b>' +
        '<span style="font-variant-numeric:tabular-nums">' + s.tokens.length + (DE ? " Token · " : " tokens · ") + gpt2.hidden + (isDiff ? (DE ? " Dimensionen · max |Δ| (Schicht) " : " dimensions · max |Δ| (layer) ") : (DE ? " Dimensionen · max |x| (Schicht) " : " dimensions · max |x| (layer) ")) + mxTxt + rangeTxt + (s._loading ? (DE ? " · Matrix lädt …" : " · matrix loading …") : "") + '</span>' +
        '<span style="font-weight:600;color:var(--ls-ink,#17243a);margin-top:2px">' + (DE ? "Top 8 am Ende (Layer 24) für „" : "top 8 at the end (layer 24) for “") + esc(s.text.trim()) + (DE ? "“" : "”") + '</span>' +
        '<span style="display:flex;flex-wrap:wrap;gap:3px 12px">' + topItems + '</span>' +
        viewLensHTML +
        lensHTML +
        '<span style="display:flex;align-items:flex-end;gap:2px;height:18px;margin-top:4px" title="' + (isDiff ? (DE ? "Schichtprofil: max |Δ| pro Schicht" : "layer profile: max |Δ| per layer") : (DE ? "Schichtprofil: max |x| pro Schicht" : "layer profile: max |x| per layer")) + '">' + bars + '</span>' +
        '<span style="color:var(--ls-muted,#758198)">' + (isDiff ? (DE ? "Größte Updates in dieser Schicht: " : "largest updates this layer: ") : (DE ? "Größte Dimensionen in dieser Schicht: " : "largest dimensions this layer: ")) + topDims + '</span>';
    }
    function animateDiff(on) {
      gpt2.diffFrom = clamp(gpt2.diffMix, 0, 1);
      gpt2.diffTarget = on ? 1 : 0;
      if (reduced) {
        gpt2.diffMix = gpt2.diffTarget;
        gpt2.diffStart = 0;
      } else {
        gpt2.diffStart = performance.now();
      }
      if (on) {
        var moving = Math.abs(gpt2.target - gpt2.layer) > 0.002;
        gpt2.diffLayerFrom = gpt2.layer;
        gpt2.diffLayerTo = gpt2.target;
        gpt2.diffLayerMix = moving && !reduced ? 0 : 1;
        gpt2.diffLayerStart = moving && !reduced ? performance.now() : 0;
      }
    }
    function buildQwenControls() {
      if (!gpt2.samples) return;
      layerRow.innerHTML = "";
      gpt2.controlsMode = gpt2.mode;
      [{ id: "residual", label: "Residual" }, { id: "attn", label: "Attention" }, { id: "ffn", label: "FFN" }].forEach(function (m) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ls-chip" + (gpt2.mode === m.id ? " is-on" : "");
        b.textContent = m.label;
        b.setAttribute("aria-pressed", gpt2.mode === m.id ? "true" : "false");
        b.addEventListener("click", function () {
          qwenStopAudio(true);
          gpt2.mode = m.id;
          gpt2.maxAbs = gpt2MaxAbs();
          gpt2.activity = gpt2Activity();
          qlog("mode:switch", { mode: gpt2.mode });
          sync();
          draw();
        });
        layerRow.appendChild(b);
      });
      var sel = document.createElement("select");
      sel.className = "ls-res-sentence";
      sel.setAttribute("aria-label", DE ? "Satz wählen" : "Choose a sentence");
      gpt2.samples.forEach(function (s, i) {
        var o = document.createElement("option");
        o.value = String(i);
        o.textContent = (i + 1) + ". " + s.text.trim();
        if (i === gpt2.sample) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener("change", function () {
        setQwenSample(parseInt(sel.value, 10) || 0);
        sync();
        draw();
        ensureLoop();
      });
      layerRow.appendChild(sel);
      var cmp = document.createElement("select");
      cmp.className = "ls-res-compare";
      cmp.setAttribute("aria-label", "Compare with a sentence");
      var cmpOff = document.createElement("option");
      cmpOff.value = "-1";
      cmpOff.textContent = "— compare —";
      cmp.appendChild(cmpOff);
      gpt2.samples.forEach(function (s2, i) {
        var o = document.createElement("option");
        o.value = String(i);
        o.textContent = "vs. " + (i + 1) + ". " + s2.text.trim();
        if (i === gpt2.compare) o.selected = true;
        cmp.appendChild(o);
      });
      cmp.addEventListener("change", function () {
        var v = parseInt(cmp.value, 10);
        gpt2.compare = isNaN(v) ? -1 : v;
        gpt2.hoverDim = -1;
        gpt2.hoverToken = -1;
        gpt2.hoverSample = -1;
        if (gpt2.compare >= 0) loadQwenMatrix(gpt2.compare);
        qlog("compare:set", { sample: gpt2.sample, compare: gpt2.compare });
        sync();
        draw();
      });
      layerRow.appendChild(cmp);
      var diffLabel = document.createElement("label");
      diffLabel.className = "ls-res-diff";
      diffLabel.style.cssText = "display:inline-flex;align-items:center;gap:5px;font:600 11px 'Open Sans',sans-serif;color:var(--ls-muted);text-transform:none;letter-spacing:0;cursor:pointer;white-space:nowrap";
      diffLabel.setAttribute("data-tip", DE ? "Residual: zeigt nur das Update pro Schicht, nicht den vollen Wert." : "Residual: shows only the per-layer update, not the full value.");
      var diffBox = document.createElement("input");
      diffBox.type = "checkbox";
      diffBox.checked = !!gpt2.diffOnly;
      diffBox.addEventListener("change", function () {
        qwenStopAudio(true);
        gpt2.diffOnly = diffBox.checked;
        animateDiff(gpt2.diffOnly);
        qlog("diff:toggle", { on: gpt2.diffOnly, mode: gpt2.mode });
        sync(true);
        draw();
        ensureLoop();
      });
      diffLabel.appendChild(diffBox);
      diffLabel.appendChild(document.createTextNode(DE ? " nur Differenzen" : " only differences"));
      layerRow.appendChild(diffLabel);
    }
    function drawQwenRows(C, g, sampleIndex, areaTop, areaBottom, left, right, plotX, plotW, slot, offset, visible, barW, activeLayer, prevLayer, palette, gap) {
      var s = gpt2.samples && gpt2.samples[sampleIndex];
      var toks = sampleIndex === gpt2.sample && gpt2.data ? gpt2.data : (s ? s.tokens : []);
      var rows = toks.length;
      if (!rows) return;
      var rowH = (areaBottom - areaTop - gap * (rows - 1)) / rows;
      for (var t = 0; t < rows; t++) {
        var y0 = areaTop + t * (rowH + gap);
        var yMid = y0 + rowH * 0.52;
        var half = Math.max(4, rowH * 0.34);
        var hoverRow = gpt2.hoverToken === t && gpt2.hoverSample === sampleIndex;
        var audioRow = !!(gpt2.audioPlay && sampleIndex === gpt2.sample && gpt2.audioPlay.token === t);
        g.fillStyle = audioRow ? V.alpha(C.gold, 0.2) : hoverRow ? V.alpha(C.gold, 0.08) : (t % 2 ? V.alpha(C.paper2, 0.5) : V.alpha(C.paper, 0.18));
        g.fillRect(left, y0, right - left, rowH);
        if (audioRow) {
          g.fillStyle = V.alpha(C.gold, 0.9);
          g.fillRect(left, y0, 3, rowH);
        }
        g.strokeStyle = V.alpha(C.line, 0.45);
        g.beginPath(); g.moveTo(left, y0 + rowH); g.lineTo(right, y0 + rowH); g.stroke();

        var tk = toks[t];
        var label = String((tk && tk.token != null ? tk.token : tk) || "").replace(/^ /, "") || "␣";
        if (label.length > 12) label = label.slice(0, 11) + "…";
        if (audioRow) label = label + " ♪";
        g.fillStyle = audioRow ? C.gold : hoverRow ? C.ink : C.petrol;
        g.font = '700 ' + Math.max(9, Math.min(13, rowH * 0.42)) + 'px "Open Sans", sans-serif';
        g.textAlign = "left"; g.textBaseline = "middle";
        g.fillText(label, left + 2, yMid);
        if (sampleIndex === gpt2.sample) {
          gpt2.tokenHits.push({ i: t, sample: sampleIndex, x: left, y: y0, w: Math.max(8, plotX - left - 4), h: rowH });
        }

        g.strokeStyle = V.alpha(C.lineStrong, 0.35);
        g.setLineDash([2, 3]);
        g.beginPath(); g.moveTo(plotX, yMid); g.lineTo(plotX + plotW, yMid); g.stroke();
        g.setLineDash([]);

        var cur = qwenTokenValueAt(sampleIndex, t, gpt2.layer, gpt2.hidden);
        var prev = qwenMatrixRow(sampleIndex, t, prevLayer, gpt2.hidden);
        var diffMix = gpt2.mode === "residual" ? clamp(gpt2.diffMix, 0, 1) : 0;
        var curMean = gpt2Mean(cur);
        var curStd = Math.max(0.0001, gpt2Std(cur, curMean));
        var curN = cur.map(function (v) { return clamp((v - curMean) / curStd, -3.2, 3.2); });
        var prevN = prev.map(function (v) { return clamp((v - curMean) / curStd, -3.2, 3.2); });
        var rowN = curN;
        if (diffMix > 0) {
          var deltaN;
          if (gpt2.sliding) {
            var dv = qwenDeltaAt(sampleIndex, t, gpt2.layer, gpt2.hidden);
            var dvMean = gpt2Mean(dv);
            var dvStd = Math.max(0.0001, gpt2Std(dv, dvMean));
            deltaN = dv.map(function (v) { return clamp((v - dvMean) / dvStd, -3.2, 3.2); });
          } else {
            var da = qwenDeltaAt(sampleIndex, t, gpt2.diffLayerFrom, gpt2.hidden);
            var db = qwenDeltaAt(sampleIndex, t, gpt2.diffLayerTo, gpt2.hidden);
            var dm = clamp(gpt2.diffLayerMix, 0, 1);
            var daMean = gpt2Mean(da);
            var daStd = Math.max(0.0001, gpt2Std(da, daMean));
            var dbMean = gpt2Mean(db);
            var dbStd = Math.max(0.0001, gpt2Std(db, dbMean));
            deltaN = da.map(function (v, i) {
              var an = clamp((v - daMean) / daStd, -3.2, 3.2);
              var bn = clamp(((db[i] == null ? v : db[i]) - dbMean) / dbStd, -3.2, 3.2);
              return an + (bn - an) * dm;
            });
          }
          rowN = curN.map(function (v, i) { return v + ((deltaN[i] == null ? v : deltaN[i]) - v) * diffMix; });
        }
        var linePts = [];
        for (var d = 0; d < visible; d++) {
          var dim = offset + d;
          var cx = plotX + slot * (d + 0.5);
          var x = cx - barW / 2;
          var pv = prevN[dim] || 0;
          var cv = rowN[dim] || 0;
          var py = yMid - pv * half / 2.4;
          var cy = yMid - cv * half / 2.4;
          if (hoverRow && gpt2.hoverDim === dim) {
            g.fillStyle = V.alpha(C.line, 0.14);
            g.fillRect(plotX + slot * d, y0, slot, rowH);
          }
          if (diffMix < 0.999) {
            g.fillStyle = V.alpha(C.sky, 0.28 * (1 - diffMix));
            g.fillRect(x, Math.min(yMid, py), barW, Math.max(1, Math.abs(py - yMid)));
          }
          g.fillStyle = cv >= 0 ? V.alpha(palette[0], 0.82) : V.alpha(palette[1], 0.82);
          g.fillRect(x, Math.min(yMid, cy), barW, Math.max(1, Math.abs(cy - yMid)));
          if (diffMix < 0.999 && activeLayer > 0 && gpt2.mode === "residual") {
            g.strokeStyle = V.alpha(C.gold, 0.85 * (1 - diffMix));
            g.lineWidth = 1;
            g.beginPath(); g.moveTo(cx, py); g.lineTo(cx, cy); g.stroke();
          }
          linePts.push([cx, cy]);
          gpt2.hits.push({ sample: sampleIndex, token: t, dim: dim, x: plotX + slot * d, y: y0, w: slot, h: rowH });
        }
        if (linePts.length > 1) {
          g.save();
          g.shadowColor = V.alpha(C.petrol, 0.3);
          g.shadowBlur = 7;
          g.strokeStyle = V.alpha(C.petrol, 0.22);
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(linePts[0][0], linePts[0][1]);
          for (var li = 1; li < linePts.length - 1; li++) {
            var xc = (linePts[li][0] + linePts[li + 1][0]) / 2;
            var yc = (linePts[li][1] + linePts[li + 1][1]) / 2;
            g.quadraticCurveTo(linePts[li][0], linePts[li][1], xc, yc);
          }
          g.lineTo(linePts[linePts.length - 1][0], linePts[linePts.length - 1][1]);
          g.stroke();
          g.restore();
        }
      }
    }
    function drawQwen(C, w, h, g, now) {
      var tStart = performance.now();
      var pad = Math.max(8, Math.min(16, w * 0.018));
      var railW = Math.max(96, Math.min(120, w * 0.2));
      var left = pad + railW;
      var right = w - pad;
      g.save();
      g.shadowColor = V.alpha(C.petrol, 0.12);
      g.shadowBlur = 16;
      g.shadowOffsetY = 5;
      g.fillStyle = C.paper;
      g.fillRect(pad, pad, w - pad * 2, h - pad * 2);
      g.restore();
      g.strokeStyle = V.alpha(C.lineStrong, 0.72);
      g.strokeRect(pad + 0.5, pad + 0.5, w - pad * 2 - 1, h - pad * 2 - 1);

      g.fillStyle = C.ink;
      g.font = '700 ' + Math.max(11, Math.min(16, w * 0.021)) + 'px "Barlow", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.fillText("Qwen2-0.5B · residual stream · all layers", left, pad + 22);
      g.fillStyle = C.soft;
      g.font = '600 ' + Math.max(7, Math.min(9.5, w * 0.012)) + 'px "Open Sans", sans-serif';
      var s = gpt2.samples && gpt2.samples[gpt2.sample];
      if (s) {
        var subtitle = qwenCompareActive()
          ? "comparison: A above, B below"
          : ("“" + s.text.trim() + "”");
        g.fillText(subtitle + " · " + gpt2.hidden + (DE ? " Dimensionen" : " dimensions"), left, pad + 38);
      }

      if (!gpt2.samples || !gpt2.data || !gpt2.data.length || !gpt2Matrix()) {
        g.fillStyle = gpt2.error ? C.lilac : C.muted;
        g.font = '600 ' + Math.max(9, Math.min(12, w * 0.016)) + 'px "Open Sans", sans-serif';
        g.fillText(gpt2.error
          ? (DE ? "Qwen-Daten konnten nicht geladen werden: " + gpt2.error : "Could not load Qwen data: " + gpt2.error)
          : (gpt2.samples ? (DE ? "Lade Satz-Matrix …" : "Loading sentence matrix …") : (DE ? "Lade Qwen-Vorhersagen …" : "Loading Qwen predictions …")), left, pad + 62);
        return;
      }

      var top = pad + 52;
      var bottom = h - pad - 48;
      var rows = gpt2.data.length;
      var gap = Math.max(2, Math.min(5, h * 0.009));
      var rowH = (bottom - top - gap * (rows - 1)) / rows;
      var labelW = Math.min(86, Math.max(48, (right - left) * 0.16));
      var plotX = left + labelW + 6;
      var plotW = Math.max(80, right - plotX - 4);
      var slot = Math.max(2, Math.min(5, plotW / 240));
      var visible = Math.max(8, Math.floor(plotW / slot));
      gpt2.visible = Math.min(visible, gpt2.hidden);
      var maxOffset = Math.max(0, gpt2.hidden - gpt2.visible);
      gpt2.dimOffset = clamp(gpt2.dimOffset, 0, maxOffset);
      var offset = Math.round(gpt2.dimOffset);
      var barW = Math.max(1, Math.min(7, slot * 0.72));
      var activeLayer = Math.round(gpt2.layer);
      var prevLayer = Math.max(0, Math.ceil(gpt2.layer) - 1);
      if (gpt2.diffOnly && gpt2.mode === "residual") {
        if (gpt2.sliding) {
          gpt2.diffLayerFrom = gpt2.layer;
          gpt2.diffLayerTo = gpt2.layer;
          gpt2.diffLayerMix = 1;
          gpt2.diffLayerStart = 0;
        } else if (gpt2.diffLayerTo !== gpt2.target) {
          gpt2.diffLayerFrom = gpt2.diffLayerTo;
          gpt2.diffLayerTo = gpt2.target;
          gpt2.diffLayerMix = 0;
          gpt2.diffLayerStart = reduced ? 0 : now;
          if (reduced) gpt2.diffLayerMix = 1;
        }
      }
      gpt2.hits = [];
      gpt2.tokenHits = [];
      gpt2.layerHits = [];
      var palette = gpt2.mode === "attn" ? [C.green, C.gold] : gpt2.mode === "ffn" ? [C.gold, C.lilac] : [C.blue, C.lilac];

      var cmpActive = qwenCompareActive();
      if (cmpActive) {
        var headerH = Math.max(14, Math.min(22, (bottom - top) * 0.045));
        var divider = Math.max(10, Math.min(18, (bottom - top) * 0.035));
        var paneH = Math.max(10, (bottom - top - divider - headerH * 2) / 2);
        var aTop = top + headerH;
        var aBottom = aTop + paneH;
        var bTop = aBottom + divider + headerH;
        var bBottom = Math.min(bottom, bTop + paneH);
        var sA = gpt2.samples[gpt2.sample], sB = gpt2.samples[gpt2.compare];
        g.font = '700 ' + Math.max(9, Math.min(12, w * 0.015)) + 'px "Open Sans", sans-serif';
        g.textAlign = "left"; g.textBaseline = "alphabetic";
        g.fillStyle = C.blue;
        g.fillText("A · " + (sA ? sA.text.trim() : ""), left + 2, top + headerH - 4);
        g.fillStyle = C.petrol;
        g.fillText("B · " + (sB ? sB.text.trim() : ""), left + 2, aBottom + divider + headerH - 4);
        g.strokeStyle = V.alpha(C.lineStrong, 0.6);
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(left, aBottom + divider / 2); g.lineTo(right, aBottom + divider / 2); g.stroke();
        drawQwenRows(C, g, gpt2.sample, aTop, aBottom, left, right, plotX, plotW, slot, offset, gpt2.visible, barW, activeLayer, prevLayer, palette, gap);
        drawQwenRows(C, g, gpt2.compare, bTop, bBottom, left, right, plotX, plotW, slot, offset, gpt2.visible, barW, activeLayer, prevLayer, palette, gap);
      } else {
        drawQwenRows(C, g, gpt2.sample, top, bottom, left, right, plotX, plotW, slot, offset, gpt2.visible, barW, activeLayer, prevLayer, palette, gap);
      }

      g.fillStyle = C.muted;
      g.font = '600 ' + Math.max(7, Math.min(9, w * 0.011)) + 'px "Open Sans", sans-serif';
      g.textAlign = "center"; g.textBaseline = "alphabetic";
      var tickStep = slot < 5 ? 32 : 16;
      for (var dd = Math.ceil(offset / tickStep) * tickStep; dd < offset + gpt2.visible; dd += tickStep) {
        g.fillText("d" + dd, plotX + slot * (dd - offset + 0.5), bottom + 12);
      }

      var sbY = h - pad - 9;
      var sbX = plotX;
      var sbW = plotW;
      g.fillStyle = V.alpha(C.lineStrong, 0.25);
      rr(g, sbX, sbY, sbW, 4, 2); g.fill();
      var thumbW = Math.max(20, sbW * (gpt2.visible / gpt2.hidden));
      var thumbX = sbX + (sbW - thumbW) * (maxOffset ? gpt2.dimOffset / maxOffset : 0);
      g.fillStyle = V.alpha(C.petrol, 0.7);
      rr(g, thumbX, sbY, thumbW, 4, 2); g.fill();
      gpt2.scrollTrack = { x: sbX, y: sbY - 5, w: sbW, h: 14 };

      g.fillStyle = C.muted;
      g.font = '600 ' + Math.max(7, Math.min(9, w * 0.011)) + 'px "Open Sans", sans-serif';
      g.textAlign = "left"; g.textBaseline = "alphabetic";
      var leftTxt = (DE ? "Dimensionen " : "dimensions ") + offset + "–" + (offset + gpt2.visible - 1) + " / " + gpt2.hidden + " · " + (DE ? "waagrecht scrollen" : "scroll sideways");
      if (g.measureText(leftTxt).width > right - left) {
        leftTxt = (DE ? "Dimensionen " : "dimensions ") + offset + "–" + (offset + gpt2.visible - 1) + " / " + gpt2.hidden;
      }
      if (g.measureText(leftTxt).width > right - left) {
        leftTxt = offset + "–" + (offset + gpt2.visible - 1) + " / " + gpt2.hidden;
      }
      g.fillText(leftTxt, left, h - pad - 22);
      var targetLayer = Math.round(gpt2.target);
      var rightTxt = targetLayer === 0 ? "Embedding" : (DE ? "Transformer-Block " + targetLayer + " / " + (GPT2_LAYERS.length - 1) : "transformer block " + targetLayer + " / " + (GPT2_LAYERS.length - 1));
      var lw = g.measureText(leftTxt).width;
      var rw = g.measureText(rightTxt).width;
      if (right - rw > left + lw + 18) {
        g.textAlign = "right";
        g.fillText(rightTxt, right, h - pad - 22);
      }

      qperf.drawMs = Math.round((performance.now() - tStart) * 100) / 100;
      if (performance.now() - (qperf.lastDrawLog || 0) > 1000) {
        qperf.lastDrawLog = performance.now();
        qlog("draw", {
          ms: qperf.drawMs,
          layer: activeLayer,
          mode: gpt2.mode,
          sample: gpt2.sample,
          offset: offset,
          visible: gpt2.visible,
          tokens: rows
        });
      }
    }
    if (readout) readout.addEventListener("click", function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var sb = target.closest("[data-qwen-sample]");
      if (sb) {
        setQwenSample(parseInt(sb.getAttribute("data-qwen-sample"), 10) || 0);
        return;
      }
      var lb = target.closest("[data-qwen-layer]");
      if (lb) {
        qwenStopAudio(true);
        var li = parseInt(lb.getAttribute("data-qwen-layer"), 10) || 0;
        gpt2.target = li;
        gpt2.userStopped = true;
        gpt2.playing = false;
        gpt2.pauseUntil = 0;
        if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
        sync();
        draw();
        ensureLoop();
      }
    });
    canvas.addEventListener("wheel", function (e) {
      if (phase !== "gpt2") return;
      var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx || !gpt2.hidden) return;
      e.preventDefault();
      gpt2.dimOffset = clamp(gpt2.dimOffset + dx * 0.6, 0, Math.max(0, gpt2.hidden - gpt2.visible));
      draw();
    }, { passive: false });
    function draw(now) {
      if (!size) return;
      now = now || performance.now();
      var C = pal();
      var g = size.ctx;
      g.clearRect(0, 0, size.w, size.h);
      drawBackdrop(C, size.w, size.h, g);
      if (phase === "notebook") drawNotebook(C, size.w, size.h, g);
      else if (phase === "stream") drawStream(C, size.w, size.h, g, now);
      else drawQwen(C, size.w, size.h, g, now);
    }
    function equationHTML(n) {
      if (n === 0) return '<span class="ls-res-eq"><b class="is-x">x<sub>0</sub></b> = 0</span>';
      return '<span class="ls-res-eq"><b class="is-x">x<sub>' + n + '</sub></b> = <b class="is-base">x<sub>' + (n - 1) + '</sub></b> + <b class="is-att">Transformer-Block<sub>' + n + '</sub></b></span>';
    }
    function syncPhaseButtons(C) {
      phaseRow.innerHTML = "";
      phaseRow.hidden = separate;
      [
        { id: "notebook", label: DE ? "Notizbuch" : "Notebook" },
        { id: "gpt2", label: "Qwen" }
      ].forEach(function (p) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ls-res-phase" + (phase === p.id ? " is-on" : "");
        b.textContent = p.label;
        b.setAttribute("data-tip", p.id === "notebook"
          ? (DE ? "Wechselt zur Notizbuch-Ansicht." : "Switches to the notebook view.")
          : (DE ? "Zeigt echte Qwen2-0.5B-Aktivierungen durch 24 Blöcke." : "Shows real Qwen2-0.5B activations through 24 blocks."));
        b.setAttribute("aria-pressed", phase === p.id ? "true" : "false");
        b.addEventListener("click", function () { setPhase(p.id); });
        phaseRow.appendChild(b);
      });
    }
    function syncLayerButtons(C) {
      if (phase === "gpt2") return;
      layerRow.innerHTML = "";
      if (phase === "notebook") {
        var colors = noteColors(C);
        var startChip = document.createElement("button");
        startChip.type = "button";
        startChip.className = "ls-chip" + (layer === 0 ? " is-on" : "");
        startChip.textContent = DE ? "Tokens" : "Tokens";
        startChip.setAttribute("data-tip", DE ? "Zeigt nur die Tokens, bevor eine Schicht schreibt." : "Shows only the tokens before any layer writes.");
        startChip.style.borderLeft = "3px solid " + C.muted;
        startChip.setAttribute("aria-pressed", layer === 0 ? "true" : "false");
        startChip.addEventListener("click", function () {
          phase = "notebook";
          layer = 0;
          noteProgress = 1;
          noteStart = 0;
          sync();
          draw();
        });
        layerRow.appendChild(startChip);
        NOTE_LAYERS.forEach(function (l, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "ls-chip" + (i + 1 === layer ? " is-on" : i + 1 < layer ? " is-done" : "");
          b.textContent = l.name;
          b.setAttribute("data-tip", DE ? "Öffnet Schicht " + (i + 1) + " und zeigt, was sie im Notizbuch ergänzt." : "Opens layer " + (i + 1) + " and shows what it adds to the notebook.");
          b.style.borderLeft = "3px solid " + colors[i];
          b.setAttribute("aria-pressed", i + 1 === layer ? "true" : "false");
          b.addEventListener("click", function () {
            phase = "notebook";
            layer = i + 1;
            startNote();
            sync();
            draw();
          });
          layerRow.appendChild(b);
        });
      } else {
        var sc = streamColors(C);
        STREAM_LAYERS.forEach(function (l, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "ls-chip" + (i === streamLayer ? " is-on" : i < streamLayer ? " is-done" : "");
          b.textContent = l;
          b.setAttribute("data-tip", i === 0
            ? (DE ? "Zeigt den Ausgangszustand des Streams." : "Shows the initial state of the stream.")
            : (DE ? "Zeigt den Stream nach Transformer-Block " + i + "." : "Shows the stream after transformer block " + i + "."));
          b.style.borderLeft = "3px solid " + sc[i];
          b.setAttribute("aria-pressed", i === streamLayer ? "true" : "false");
          b.addEventListener("click", function () {
            phase = "stream";
            streamLayer = i;
            normStep = 0;
            setStreamTarget(i, true, 0);
            sync();
            draw();
            ensureLoop();
          });
          layerRow.appendChild(b);
        });
      }
    }
    function scheduleQwenReadout() {
      if (gpt2.readoutRaf) return;
      gpt2.readoutRaf = requestAnimationFrame(function () {
        gpt2.readoutRaf = 0;
        if (phase === "gpt2") renderQwenReadout(false);
      });
    }
    function renderQwenReadout(fade) {
      if (!readout) return;
      if (gpt2.readoutRaf) {
        cancelAnimationFrame(gpt2.readoutRaf);
        gpt2.readoutRaf = 0;
      }
      var html = qwenReadoutHTML();
      if (!fade || reduced) {
        readout.innerHTML = html;
        return;
      }
      var old = readout.cloneNode(true);
      old.removeAttribute("aria-live");
      old.setAttribute("aria-hidden", "true");
      Array.prototype.forEach.call(old.querySelectorAll('[aria-hidden="true"]'), function (node) {
        node.remove();
      });
      old.style.position = "absolute";
      old.style.left = "0";
      old.style.right = "0";
      old.style.top = "0";
      old.style.margin = "0";
      old.style.padding = "0";
      old.style.background = "var(--ls-paper,#fffdf8)";
      old.style.pointerEvents = "none";
      old.style.zIndex = "4";
      old.style.transition = "opacity 620ms ease";
      old.style.opacity = "1";
      readout.style.position = "relative";
      readout.innerHTML = html;
      readout.appendChild(old);
      requestAnimationFrame(function () { old.style.opacity = "0"; });
      setTimeout(function () {
        if (old.parentNode) old.parentNode.removeChild(old);
      }, 680);
    }
    function sync(fadeReadout) {
      var C = pal();
      syncPhaseButtons(C);
      syncLayerButtons(C);
      syncGpt2Slider();
      if (phase === "gpt2") {
        if (streamNote) {
          streamNote.hidden = true;
          streamNote.textContent = DE
            ? "Echte GPT-2-Aktivierungen für alle sieben Tokens aus „Curiouser and curiouser!“ (Lewis Carroll, Alice im Wunderland, 1865). Links wählst du mit dem vertikalen Slider das Embedding oder einen der 12 Transformer-Blöcke; rechts laufen alle Token-Streams gleichzeitig untereinander. Die Werte sind pro Token normiert, damit man sieht, was jeder Block addiert. Das Embedding ist der Keim; das goldene Update zeigt die Veränderung, und die Form wabert als Mannigfaltigkeit durch die 12 Blöcke. GPT-2 normalisiert vor Attention/FFN (Pre-LN); gezeigt werden die ersten 50 von 768 Dimensionen."
            : "Real GPT-2 activations for all seven tokens of “Curiouser and curiouser!” (Lewis Carroll, Alice’s Adventures in Wonderland, 1865). On the left, the vertical slider selects the embedding or one of the 12 transformer blocks; on the right, all token streams run simultaneously, one below the other. Values are normalised per token so you can see what each block adds. The embedding is the seed; the gold update shows the change, and the shape drifts through the 12 blocks as a manifold. GPT-2 normalises before attention/FFN (pre-LN); only the first 50 of 768 dimensions are shown.";
        }
        readout.hidden = false;
        if (typeof buildQwenControls === "function" && (!layerRow.querySelector(".ls-res-sentence") || gpt2.controlsMode !== gpt2.mode)) buildQwenControls();
        renderQwenReadout(fadeReadout);
        var gAria = gpt2.samples
          ? (DE ? "Qwen2-0.5B-Residualstrom: " + gpt2.data.length + " Tokens, " + gpt2LayerText() + ". " + gpt2.hidden + " Dimensionen, waagrecht scrollbar. Token anklicken spielt eine Melodie und bewegt den Layer-Regler." : "Qwen2-0.5B residual stream: " + gpt2.data.length + " tokens, " + gpt2LayerText() + ". " + gpt2.hidden + " dimensions, horizontally scrollable. Click a token to play a melody and move the layer slider.")
          : (DE ? "Qwen-Aktivierungen werden geladen." : "Qwen activations are loading.");
        canvas.setAttribute("aria-label", gAria);
        canvas.setAttribute("data-tip", DE ? "Qwen2-0.5B: alle Tokens durch 24 Blöcke; Token anklicken = Melodie; waagrecht scrollen zeigt alle 896 Dimensionen." : "Qwen2-0.5B: all tokens through 24 blocks; click a token = melody; scroll sideways to see all 896 dimensions.");
        return;
      }
      if (streamNote) {
        streamNote.hidden = phase !== "stream";
        streamNote.textContent = phase === "stream"
          ? (DE ? "Hellblau: vorherige Outputs. Dunkelblau: Transformer-Block. Grün: nach LayerNorm. Zwei Schritte pro Block: 1) Addition (bleibt additiv, auch mit negativen Werten), 2) LayerNorm: Mittelwert 0, Standardabweichung 1 (Werte können über ±1 hinausgehen). Post-LN hier; GPT-2/Pre-LN normalisiert die Kopie vor Attention/FFN und am Ende (Vaswani et al., 2017; Xiong et al., 2020)." : "Light blue: previous outputs. Dark blue: transformer block. Green: after LayerNorm. Two steps per block: 1) addition (still additive, even with negative values), 2) LayerNorm: mean 0, standard deviation 1 (values can go beyond ±1). Post-LN here; GPT-2/pre-LN normalizes the copy before attention/FFN and at the end (Vaswani et al., 2017; Xiong et al., 2020).")
          : "";
      }
      if (phase === "notebook") {
        readout.hidden = false;
        var colors = noteColors(C);
        var info = layer ? NOTE_LAYERS[layer - 1] : null;
        readout.innerHTML = '<span class="ls-res-phase-label">' + (DE ? "Notizbuch" : "Notebook") + '</span>' +
          '<b style="color:' + (info ? colors[layer - 1] : C.muted) + '">' + (info ? (DE ? "Schicht " : "Layer ") + layer + ' / 5' : (DE ? "Vereinfachung" : "Simplification")) + '</b>' +
          '<span>' + (info ? info.desc : (DE ? "Fünf didaktische Gruppen für die vielen Schichten eines echten Modells." : "Five didactic groups for the many layers of a real model.")) + '</span>';
      } else {
        readout.innerHTML = "";
        readout.hidden = true;
      }
      var aria = phase === "notebook"
        ? (layer ? (DE ? "Notizbuch mit fünf Schichten. Schicht " + layer + " von 5." : "Notebook with five layers. Layer " + layer + " of 5.") : (DE ? "Notizbuch mit den Tokens und fünf Schichten. Noch keine Schicht geöffnet." : "Notebook with the tokens and five layers. No layer opened yet."))
        : (DE ? "Residual Stream x " + streamLayer + " mit sechs Dimensionen: vorherige Outputs plus Transformer-Block." : "Residual stream x " + streamLayer + " with six dimensions: previous outputs plus transformer block.");
      canvas.setAttribute("aria-label", aria);
      canvas.setAttribute("data-tip", phase === "notebook"
        ? (DE ? "Notizbuch: jede Schicht schreibt ihre Erkenntnis dazu, ohne zu löschen." : "Notebook: every layer adds its insight without deleting.")
        : (DE ? "Stream: vorherige Outputs plus Transformer-Block-Update." : "Stream: previous outputs plus transformer block update."));
    }
    function startNote() {
      noteProgress = reduced ? 1 : 0;
      noteStart = reduced ? 0 : performance.now();
      if (phase === "notebook") ensureLoop();
    }
    function stepNote(now) {
      if (!noteStart) return;
      var t = clamp((now - noteStart) / 460, 0, 1);
      noteProgress = ease(t);
      if (t >= 1) noteStart = 0;
    }
    function setStreamTarget(n, animate, step) {
      var p = partsAt(n);
      baseFrom = baseShown.slice();
      attnFrom = attnShown.slice();
      ffnFrom = ffnShown.slice();
      baseTarget = p.base;
      attnTarget = p.attn;
      ffnTarget = p.ffn;
      if (step === 1) {
        normFrom = normShown.slice();
        normTarget = p.norm.slice();
        if (animate && !reduced) normStart = performance.now();
        else { normShown = normTarget.slice(); normStart = 0; }
      } else {
        normStep = 0;
        normShown = p.raw.slice();
        normFrom = normShown.slice();
        normTarget = normShown.slice();
        normStart = 0;
      }
      if (animate && !reduced) {
        streamStart = performance.now();
      } else {
        baseShown = baseTarget.slice();
        attnShown = attnTarget.slice();
        ffnShown = ffnTarget.slice();
        streamStart = 0;
      }
      if (phase === "stream") ensureLoop();
    }
    function stepStream(now) {
      if (streamStart) {
        var t = clamp((now - streamStart) / 420, 0, 1);
        var e = ease(t);
        for (var j = 0; j < 6; j++) {
          baseShown[j] = baseFrom[j] + (baseTarget[j] - baseFrom[j]) * e;
          attnShown[j] = attnFrom[j] + (attnTarget[j] - attnFrom[j]) * e;
          ffnShown[j] = ffnFrom[j] + (ffnTarget[j] - ffnFrom[j]) * e;
        }
        if (t >= 1) streamStart = 0;
      }
      if (normStart) {
        var tn = clamp((now - normStart) / 420, 0, 1);
        var en = ease(tn);
        for (var k = 0; k < 6; k++) normShown[k] = normFrom[k] + (normTarget[k] - normFrom[k]) * en;
        if (tn >= 1) normStart = 0;
      }
    }
    function stepGpt2(now) {
      if (gpt2.audioPlay) {
        var audio = gpt2.audioPlay;
        var elapsed = Math.max(0, now - audio.wallStart) / 1000;
        var progress = clamp(elapsed / Math.max(0.001, audio.melodyDuration), 0, 1);
        gpt2.layer = progress * (GPT2_LAYERS.length - 1);
        gpt2.target = gpt2.layer;
        if (!audio.lastReadout || now - audio.lastReadout > 90) {
          audio.lastReadout = now;
          scheduleQwenReadout();
        }
        if (progress >= 1) {
          gpt2.audioPlay = null;
          gpt2.layer = GPT2_LAYERS.length - 1;
          gpt2.target = gpt2.layer;
          gpt2.playing = false;
          gpt2.userStopped = true;
          sync();
          draw();
        }
        return;
      }
      if (gpt2.diffStart) {
        var dt = clamp((now - gpt2.diffStart) / 620, 0, 1);
        gpt2.diffMix = gpt2.diffFrom + (gpt2.diffTarget - gpt2.diffFrom) * ease(dt);
        if (dt >= 1) {
          gpt2.diffMix = gpt2.diffTarget;
          gpt2.diffStart = 0;
        }
      }
      if (gpt2.diffLayerStart) {
        var dl = clamp((now - gpt2.diffLayerStart) / 620, 0, 1);
        gpt2.diffLayerMix = ease(dl);
        if (dl >= 1) {
          gpt2.diffLayerMix = 1;
          gpt2.diffLayerStart = 0;
        }
      }
      if (!gpt2.data || reduced) return;
      if (gpt2.tokenStart) {
        gpt2.tokenMix = clamp((now - gpt2.tokenStart) / 620, 0, 1);
        gpt2.activity = gpt2Activity();
        if (gpt2.tokenMix >= 1) {
          gpt2.fromToken = gpt2.token;
          gpt2.tokenStart = 0;
        }
      }
      var delta = gpt2.target - gpt2.layer;
      if (Math.abs(delta) > 0.002) {
        var step = delta * 0.24 + (delta > 0 ? 0.008 : -0.008);
        if (Math.abs(step) > Math.abs(delta)) step = delta;
        gpt2.layer += step;
        if (Math.abs(gpt2.target - gpt2.layer) < 0.002) gpt2.layer = gpt2.target;
        return;
      }
      gpt2.layer = gpt2.target;
      if (gpt2.userStopped) return;
      if (!gpt2.playing) {
        if (gpt2.pauseUntil && now >= gpt2.pauseUntil) {
          gpt2.pauseUntil = 0;
          gpt2.playing = true;
          gpt2.target = Math.min(GPT2_LAYERS.length - 1, Math.floor(gpt2.layer) + 1);
          gpt2.nextAt = now + 900;
          sync();
        } else {
          return;
        }
      }
      if (now >= gpt2.nextAt) {
        gpt2.target = gpt2.target < GPT2_LAYERS.length - 1 ? gpt2.target + 1 : 0;
        if (gpt2.target === 0) gpt2.layer = 0;
        gpt2.nextAt = now + (gpt2.target === 0 ? 1500 : 900);
        sync();
      }
    }
    function ensureLoop() {
      if (raf || !running) return;
      if (reduced && !gpt2.audioPlay) return;
      raf = requestAnimationFrame(loop);
    }
    function loop(now) {
      raf = 0;
      stepNote(now);
      stepStream(now);
      stepGpt2(now);
      if (phase === "gpt2") syncGpt2Slider();
      draw(now);
      if (running && (!reduced || gpt2.audioPlay) && (phase === "stream" || noteStart ||
        (phase === "gpt2" && (gpt2.playing || gpt2.audioPlay || gpt2.diffStart || gpt2.diffLayerStart || Math.abs(gpt2.target - gpt2.layer) > 0.002)))) ensureLoop();
    }
    function resetStream() {
      baseShown = START_BASE.slice(); attnShown = zeros(); ffnShown = zeros();
      baseFrom = START_BASE.slice(); attnFrom = zeros(); ffnFrom = zeros();
      baseTarget = START_BASE.slice(); attnTarget = zeros(); ffnTarget = zeros();
      normStep = 0;
      normShown = START_BASE.slice(); normFrom = START_BASE.slice(); normTarget = START_BASE.slice();
      normStart = 0;
      streamStart = 0;
    }
    function setPhase(next) {
      if (separate || next === phase) return;
      qwenStopAudio(true);
      phase = next;
      if (phase === "notebook") {
        layer = NOTE_LAYERS.length;
        startNote();
      } else if (phase === "stream") {
        if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
        streamLayer = 0;
        normStep = 0;
        resetStream();
        setStreamTarget(0, false, 0);
        ensureLoop();
      } else {
        loadGpt2Data();
        gpt2.layer = 0;
        gpt2.target = 0;
        gpt2.userStopped = false;
        gpt2.playing = true;
        gpt2.nextAt = performance.now() + 1200;
        ensureLoop();
      }
      sync();
      draw();
    }
    function next() {
      if (phase === "gpt2") {
        qwenStopAudio(true);
        if (!gpt2.samples) { loadGpt2Data(); return true; }
        if (gpt2.target < GPT2_LAYERS.length - 1) {
          if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
          gpt2.pauseUntil = 0;
          gpt2.userStopped = false;
          gpt2.target++;
          gpt2.playing = true;
          gpt2.nextAt = performance.now() + 1400;
          sync();
          draw();
          ensureLoop();
          return true;
        }
        return false;
      }
      if (phase === "notebook") {
        if (layer < NOTE_LAYERS.length) {
          layer++;
          startNote();
          sync();
          draw();
          return true;
        }
        if (separate) return false;
        setPhase("gpt2");
        return true;
      }
      if (streamLayer === 0) {
        streamLayer = 1;
        normStep = 0;
        setStreamTarget(1, true, 0);
        sync();
        draw();
        return true;
      }
      if (normStep === 0) {
        normStep = 1;
        setStreamTarget(streamLayer, true, 1);
        sync();
        draw();
        return true;
      }
      if (streamLayer < STREAM_LAYERS.length - 1) {
        streamLayer++;
        normStep = 0;
        setStreamTarget(streamLayer, true, 0);
        sync();
        draw();
        return true;
      }
      return false;
    }
    function prev() {
      if (phase === "gpt2") {
        qwenStopAudio(true);
        if (gpt2.target > 0) {
          if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
          gpt2.pauseUntil = 0;
          gpt2.userStopped = false;
          gpt2.target--;
          gpt2.playing = true;
          gpt2.nextAt = performance.now() + 1400;
          sync();
          draw();
          ensureLoop();
          return true;
        }
        if (!separate) {
          if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
          gpt2.playing = false;
          phase = "notebook";
          layer = NOTE_LAYERS.length;
          startNote();
          sync();
          draw();
          ensureLoop();
          return true;
        }
        return false;
      }
      if (phase === "stream") {
        if (streamLayer > 0) {
          if (normStep === 1) {
            normStep = 0;
            setStreamTarget(streamLayer, false, 0);
          } else if (streamLayer === 1) {
            streamLayer = 0;
            normStep = 0;
            setStreamTarget(0, false, 0);
          } else {
            streamLayer--;
            normStep = 1;
            setStreamTarget(streamLayer, true, 1);
          }
          sync();
          draw();
          return true;
        }
        if (separate) return false;
        phase = "notebook";
        layer = NOTE_LAYERS.length;
        startNote();
        sync();
        draw();
        return true;
      }
      if (layer > 0) {
        layer--;
        startNote();
        sync();
        draw();
        return true;
      }
      return false;
    }
    function resize() { size = api.fit(canvas, canvas); draw(); }
    function pointerBar(e) {
      if (phase !== "stream") return -1;
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      for (var i = 0; i < barHits.length; i++) {
        var h = barHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.i;
      }
      return -1;
    }
    function pointerStreamBox(e) {
      if (phase !== "stream") return -1;
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      for (var i = 0; i < streamBoxHits.length; i++) {
        var h = streamBoxHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.i;
      }
      return -1;
    }
    function pointerGpt2(e) {
      if (phase !== "gpt2" || !gpt2.data) return null;
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      var groups = [["bar", gpt2.hits], ["layer", gpt2.layerHits], ["token", gpt2.tokenHits]];
      for (var gi = 0; gi < groups.length; gi++) {
        var hits = groups[gi][1];
        for (var i = 0; i < hits.length; i++) {
          var h = hits[i];
          if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return { kind: groups[gi][0], i: h.i, token: h.token, dim: h.dim, sample: h.sample };
        }
      }
      return null;
    }
    canvas.addEventListener("pointermove", function (e) {
      if (phase === "gpt2") {
        var gh = pointerGpt2(e);
        var gd = gh ? gh.dim : -1;
        var gt = gh ? gh.token : -1;
        var gs = gh && gh.sample != null ? gh.sample : -1;
        canvas.style.cursor = gh ? "pointer" : "default";
        if (gd !== gpt2.hoverDim || gt !== gpt2.hoverToken || gs !== gpt2.hoverSample) {
          gpt2.hoverDim = gd;
          gpt2.hoverToken = gt;
          gpt2.hoverSample = gs;
          draw();
        }
        return;
      }
      var box = pointerStreamBox(e);
      if (box >= 0) {
        canvas.style.cursor = "pointer";
        if (hoverDim !== -1) { hoverDim = -1; draw(); }
        return;
      }
      var hit = pointerBar(e);
      if (hit === hoverDim) { canvas.style.cursor = hit >= 0 ? "help" : "default"; return; }
      hoverDim = hit;
      canvas.style.cursor = hit >= 0 ? "help" : "default";
      draw();
    });
    core.canvasTip(canvas, function (x, y) {
      if (phase === "gpt2") {
        if (!gpt2.data) return gpt2.error ? (DE ? "Qwen-Daten fehlen: " + gpt2.error : "Qwen data missing: " + gpt2.error) : (DE ? "Qwen-Daten werden geladen." : "Loading Qwen data.");
        for (var li = 0; li < gpt2.layerHits.length; li++) {
          var lh = gpt2.layerHits[li];
          if (x >= lh.x && x <= lh.x + lh.w && y >= lh.y && y <= lh.y + lh.h) {
            var act = gpt2.activity[lh.i] || 0;
            return (lh.i === 0 ? (DE ? "Startzustand" : "start state") : (DE ? "Block " : "block ") + lh.i) +
              (DE ? " · mittlere absolute Änderung " : " · mean absolute change ") + act.toFixed(3) +
              (DE ? " (Aktivität)" : " (activity)");
          }
        }
        for (var ti = 0; ti < gpt2.tokenHits.length; ti++) {
          var th = gpt2.tokenHits[ti];
          if (x >= th.x && x <= th.x + th.w && y >= th.y && y <= th.y + th.h) {
            return (DE ? "Token " : "token ") + JSON.stringify(gpt2.data[th.i].token) + " · #" + (th.i + 1) + (DE ? " · anklicken = Melodie" : " · click = melody");
          }
        }
        for (var bi = 0; bi < gpt2.hits.length; bi++) {
          var bh = gpt2.hits[bi];
          if (x >= bh.x && x <= bh.x + bh.w && y >= bh.y && y <= bh.y + bh.h) {
            var sampleIndex = bh.sample == null ? gpt2.sample : bh.sample;
            var vals = qwenTokenValueAt(sampleIndex, bh.token, gpt2.layer, gpt2.hidden);
            var prev = qwenMatrixRow(sampleIndex, bh.token, Math.round(gpt2.layer) === 0 ? 0 : Math.round(gpt2.layer) - 1, gpt2.hidden);
            var delta = (vals[bh.dim] || 0) - (prev[bh.dim] || 0);
            var sampleTokens = gpt2.samples && gpt2.samples[sampleIndex] ? gpt2.samples[sampleIndex].tokens : [];
            var tokRaw = sampleIndex === gpt2.sample && gpt2.data[bh.token] ? gpt2.data[bh.token].token : sampleTokens[bh.token];
            var tok = String(tokRaw || "").replace(/^ /, "") || "␣";
            var tag = gpt2.compare >= 0 ? (sampleIndex === gpt2.sample ? "A · " : "B · ") : "";
            if (gpt2.diffOnly && gpt2.mode === "residual") {
              return tag + tok + " · d" + (bh.dim + 1) + " · Δ " + (delta >= 0 ? "+" : "") + delta.toFixed(3) + (DE ? " · Klick = Melodie" : " · click = melody");
            }
            return tag + tok + " · d" + (bh.dim + 1) + " · " + (DE ? "vorher " : "previous ") + (prev[bh.dim] || 0).toFixed(3) +
              (DE ? " → jetzt " : " → now ") + (vals[bh.dim] || 0).toFixed(3) +
              (DE ? " · Δ " : " · Δ ") + (delta >= 0 ? "+" : "") + delta.toFixed(3) + (DE ? " · Klick = Melodie" : " · click = melody");
          }
        }
        return "";
      }
      if (phase !== "stream") return "";
      for (var i = 0; i < barHits.length; i++) {
        var h = barHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
          var d = h.i;
          var base = baseShown[d] || 0, attn = attnShown[d] || 0, ffn = ffnShown[d] || 0;
          var n = streamLayer;
          var raw = base + attn + ffn;
          if (normStep === 1) {
            return "LN(x" + n + ") · d" + (d + 1) + ": " + raw.toFixed(2) + " → " + normShown[d].toFixed(2) + (DE ? " (Mittelwert 0, Std 1)" : " (mean 0, std 1)");
          }
          var eq = n === 0 ? "Start" : "x" + n + " = x" + (n - 1) + " + A" + n + " + F" + n;
          return eq + " · d" + (d + 1) + " " + base.toFixed(2) + " + " + attn.toFixed(2) + " + " + ffn.toFixed(2) + " = " + raw.toFixed(2);
        }
      }
      return "";
    });
    canvas.addEventListener("pointerleave", function () {
      if (hoverDim === -1 && gpt2.hoverDim === -1 && gpt2.hoverToken === -1 && gpt2.hoverSample === -1) return;
      hoverDim = -1;
      gpt2.hoverDim = -1;
      gpt2.hoverToken = -1;
      gpt2.hoverSample = -1;
      canvas.style.cursor = "default";
      draw();
    });
    canvas.addEventListener("click", function (e) {
      if (phase === "gpt2") {
        var gh = pointerGpt2(e);
        if (!gh) {
          if (gpt2.scrollTrack) {
            var srect = canvas.getBoundingClientRect();
            var sx = e.clientX - srect.left, sy = e.clientY - srect.top;
            var tr = gpt2.scrollTrack;
            if (sx >= tr.x && sx <= tr.x + tr.w && sy >= tr.y && sy <= tr.y + tr.h) {
              gpt2.dimOffset = clamp((sx - tr.x) / tr.w, 0, 1) * Math.max(0, gpt2.hidden - gpt2.visible);
              draw();
            }
          }
          return;
        }
        if (gh.sample != null && gh.sample !== gpt2.sample) return;
        if (gh.kind === "token" || gh.kind === "bar") {
          qwenPauseAuto();
          qwenPlayTokenAudio(gpt2.sample, gh.kind === "bar" ? gh.token : gh.i);
        } else if (gh.kind === "layer") {
          qwenPauseAuto();
          qwenStopAudio(true);
          gpt2.target = gh.i;
          if (gh.i === 0) gpt2.layer = 0;
          sync();
          draw();
          ensureLoop();
        }
        return;
      }
      var box = pointerStreamBox(e);
      if (box < 0 || phase !== "stream") return;
      streamLayer = box;
      normStep = 0;
      setStreamTarget(streamLayer, true, 0);
      sync();
      draw();
      ensureLoop();
    });
    window.addEventListener("resize", resize);
    window.addEventListener("tm:theme", function () { draw(); });
    if (window.ResizeObserver) {
      stageResizeObserver = new ResizeObserver(function () { resize(); });
      stageResizeObserver.observe(stage);
    }
    resize();
    sync();
    draw();
    return {
      update: function (s) {
        if (s && s.phase) {
          qwenStopAudio(true);
          var wasGpt2 = phase === "gpt2";
          separate = true;
          phase = s.phase === "stream" ? "stream" : s.phase === "gpt2" ? "gpt2" : "notebook";
          layer = 0;
          streamLayer = 0;
          resetStream();
          if (phase === "stream") { streamLayer = 0; normStep = 0; setStreamTarget(0, false, 0); }
          if (phase === "gpt2") {
            loadGpt2Data();
            if (!wasGpt2) {
              gpt2.layer = 0;
              gpt2.target = 0;
              gpt2.userStopped = false;
              gpt2.playing = true;
              gpt2.nextAt = performance.now() + 1200;
            } else {
              gpt2.playing = !gpt2.userStopped;
              if (gpt2.playing) gpt2.nextAt = Math.max(gpt2.nextAt || 0, performance.now() + 900);
            }
          }
          sync();
          draw();
          ensureLoop();
        }
      },
      next: next,
      prev: prev,
      hasNext: function () {
        if (phase === "gpt2") return !gpt2.samples || gpt2.target < GPT2_LAYERS.length - 1;
        if (phase === "notebook") return !separate || layer < NOTE_LAYERS.length;
        if (streamLayer === 0) return true;
        if (normStep === 0) return true;
        return streamLayer < STREAM_LAYERS.length - 1;
      },
      hasPrev: function () {
        if (phase === "gpt2") return gpt2.target > 0 || !separate;
        if (phase === "stream") return streamLayer > 0 || !separate;
        return layer > 0;
      },
      onKey: function (e) { return api.util.arrowKey(e, next, prev); },
      resize: resize,
      pause: function () {
        qwenStopAudio(true);
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
      },
      resume: function () {
        running = true;
        draw();
        if (phase === "stream" || noteStart ||
          (phase === "gpt2" && (gpt2.playing || gpt2.audioPlay || gpt2.diffStart || Math.abs(gpt2.target - gpt2.layer) > 0.002))) ensureLoop();
      },
      destroy: function () {
        qwenStopAudio(true);
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (gpt2ResumeTimer) { clearTimeout(gpt2ResumeTimer); gpt2ResumeTimer = 0; }
        window.removeEventListener("resize", resize);
        if (stageResizeObserver) stageResizeObserver.disconnect();
        el.remove();
      }
    };
  }
  core.register("residual", residualScene);
})();
