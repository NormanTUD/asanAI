(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (v, d = 2) => Number(v).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtSigned = (v, d = 3) => (v < 0 ? "−" : "") + fmt(Math.abs(v), d);
  const pct = (v, d = 1) => fmt(v * 100, d) + "%";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const N = 12;

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const angles = Array.from({ length: N }, (_, i) => (TAU * i) / N);
  const angleDistance = (i, j) => {
    const d = Math.abs(angles[i] - angles[j]);
    return Math.min(d, TAU - d);
  };

  const profileDefs = [
    { id: "structured", label: "Strukturiert", gap: 0.06, trainAcc: 0.92, seed: 1, color: "#63e6ff", shape: (d) => 0.97 * Math.exp(-Math.pow(d / 1.0, 4)) + 0.02 },
    { id: "ring", label: "Ring", gap: 0.07, trainAcc: 0.93, seed: 4, color: "#8fd8ff", shape: (d) => 0.96 * Math.exp(-Math.pow(d / 1.0, 4)) + 0.01 },
    { id: "broad", label: "Breit", gap: 0.11, trainAcc: 0.93, seed: 6, color: "#ffc46b", shape: (d) => 0.6 * Math.exp(-Math.pow(d / 1.2, 2)) + 0.04 },
    { id: "noisy", label: "Verrauscht", gap: 0.12, trainAcc: 0.9, seed: 5, color: "#ff9a7a", shape: (d, r) => 0.3 + 0.6 * r() },
    { id: "overfit", label: "Überfit", gap: 0.19, trainAcc: 0.96, seed: 3, color: "#ff6ec7", shape: (d, r) => 0.5 * Math.exp(-Math.pow(d / 0.6, 2)) + 0.42 * r() + 0.03 },
    { id: "sparse", label: "Sparsam", gap: 0.06, trainAcc: 0.91, seed: 2, color: "#b6f36b", shape: (d) => 0.99 * Math.exp(-Math.pow(d / 0.85, 4)) + 0.01 },
    { id: "collapsed", label: "Kollabiert", gap: 0.15, trainAcc: 0.88, seed: 7, color: "#a78bfa", shape: (d, r) => 0.94 + 0.05 * r() }
  ];

  const pipeCopy = [
    {
      index: "01",
      title: "Aktivierungen sammeln",
      text: "Schicke die Trainingsdaten durch das Netz. Für jeden Knoten bleibt eine Zahlenreihe: wie stark er auf jedes Beispiel reagiert.",
      eq: "A ∈ ℝⁿˣˢ · n Knoten, s Samples"
    },
    {
      index: "02",
      title: "Korrelationen bilden",
      text: "Vergleiche alle Knotenpaare über die Trainingsdaten. Hohe Korrelation heißt: Sie tragen gemeinsam, auch ohne direkte Kante im Netz.",
      eq: "νₚq = corr(aₚ, a_q)"
    },
    {
      index: "03",
      title: "Filtrieren",
      text: "Setze eine Schwelle ε. Verbinde, was näher als ε ist. Zähle die Löcher, die entstehen, und die, die wieder verschwinden.",
      eq: "VR(A, ν) → persistente Homologie"
    },
    {
      index: "04",
      title: "Die Lücke schätzen",
      text: "Fasse die Löcher zu λ und μ zusammen. Eine lineare Abbildung schätzt daraus den Gap. Der Testfehler folgt aus Trainingsfehler plus Gap.",
      eq: "ĝ = c₁λ + c₂μ + c₃"
    }
  ];

  function h1Intervals(corr) {
    const n = corr.length;
    const key = (arr) => arr.join("|");
    const simplices = [];
    for (let i = 0; i < n; i++) simplices.push({ v: [i], dim: 0, f: 0 });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) simplices.push({ v: [i, j], dim: 1, f: 1 - corr[i][j] });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      simplices.push({ v: [i, j, k], dim: 2, f: Math.max(1 - corr[i][j], 1 - corr[i][k], 1 - corr[j][k]) });
    }
    simplices.sort((a, b) => a.f - b.f || a.dim - b.dim || key(a.v).localeCompare(key(b.v)));

    const index = new Map();
    simplices.forEach((s, i) => index.set(key(s.v), i));
    const cols = simplices.map((s) => {
      if (s.dim === 0) return new Set();
      if (s.dim === 1) return new Set(s.v.map((v) => index.get(key([v]))));
      const [i, j, k] = s.v;
      return new Set([index.get(key([i, j])), index.get(key([i, k])), index.get(key([j, k]))]);
    });

    const lowToCol = new Map();
    const pairs = [];
    for (let j = 0; j < simplices.length; j++) {
      const col = cols[j];
      while (col.size) {
        const low = Math.max(...col);
        if (!lowToCol.has(low)) {
          lowToCol.set(low, j);
          break;
        }
        const other = cols[lowToCol.get(low)];
        for (const r of other) {
          if (col.has(r)) col.delete(r);
          else col.add(r);
        }
      }
      if (col.size) {
        const low = Math.max(...col);
        if (simplices[low].dim === simplices[j].dim - 1) pairs.push([low, j]);
      }
    }

    const births = new Set(pairs.map((p) => p[0]));
    const deaths = new Set(pairs.map((p) => p[1]));
    const intervals = [];
    for (const [b, d] of pairs) {
      if (simplices[b].dim !== 1) continue;
      const life = simplices[d].f - simplices[b].f;
      if (life > 1e-4) intervals.push([simplices[b].f, simplices[d].f]);
    }
    for (let i = 0; i < simplices.length; i++) {
      if (simplices[i].dim === 1 && !births.has(i) && !deaths.has(i)) intervals.push([simplices[i].f, 1]);
    }
    return intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  function buildModel(def) {
    const rnd = rng(def.seed);
    const corr = Array.from({ length: N }, () => Array(N).fill(0));
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const c = clamp(def.shape(angleDistance(i, j), rnd), 0.01, 0.99);
      corr[i][j] = c;
      corr[j][i] = c;
    }
    const intervals = h1Intervals(corr);
    const C = intervals.length;
    const lambda = C ? intervals.reduce((s, [b, d]) => s + d - b, 0) / C : 0;
    const mu = C ? intervals.reduce((s, [b, d]) => s + (d + b) / 2, 0) / C : 0;
    return {
      ...def,
      corr,
      intervals,
      C,
      lambda,
      mu,
      trainError: 1 - def.trainAcc,
      predGap: 0,
      estTestError: 0,
      actualTestError: 0
    };
  }

  function solve3(A, b) {
    const m = A.length;
    for (let i = 0; i < m; i++) {
      let p = i;
      for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < m; r++) {
        const f = A[r][i] / A[i][i];
        for (let c = i; c < m; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = Array(m).fill(0);
    for (let i = m - 1; i >= 0; i--) {
      let s = b[i];
      for (let c = i + 1; c < m; c++) s -= A[i][c] * x[c];
      x[i] = s / A[i][i];
    }
    return x;
  }

  function fitModels(models) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const b = [0, 0, 0];
    for (const model of models) {
      const v = [model.lambda, model.mu, 1];
      for (let i = 0; i < 3; i++) {
        b[i] += v[i] * model.gap;
        for (let j = 0; j < 3; j++) A[i][j] += v[i] * v[j];
      }
    }
    const c = solve3(A, b);
    const mean = models.reduce((s, m) => s + m.gap, 0) / models.length;
    let ssTot = 0;
    let ssRes = 0;
    for (const model of models) {
      model.predGap = clamp(c[0] * model.lambda + c[1] * model.mu + c[2], 0.005, 0.35);
      model.estTestError = model.trainError + model.predGap;
      model.actualTestError = model.trainError + model.gap;
      ssTot += Math.pow(model.gap - mean, 2);
      ssRes += Math.pow(model.gap - model.predGap, 2);
    }
    return { c, r2: ssTot ? 1 - ssRes / ssTot : 0 };
  }

  const models = profileDefs.map(buildModel);
  const fit = fitModels(models);

  const state = {
    selected: models[0],
    threshold: 0.62,
    revealed: false,
    playing: false,
    playTimer: 0,
    pipeStep: 0,
    pipeTimer: 0,
    pipeVisible: false,
    zooPoints: []
  };

  const el = {};

  function fitCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(rect.width * dpr);
    const ph = Math.round(rect.height * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function nodePositions(w, h, radius = 0.33) {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * radius;
    return {
      cx,
      cy,
      r,
      points: angles.map((a) => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }))
    };
  }

  function activeIntervals(model, t) {
    return model.intervals.filter(([b, d]) => b <= t && t < d);
  }

  function drawGraph(ctx, w, h, model, t, opts = {}) {
    const { cx, cy, r, points } = nodePositions(w, h, opts.radius || 0.33);
    const alphaScale = opts.alpha ?? 1;
    const edgeWidth = opts.edgeWidth ?? 1;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const active = activeIntervals(model, t);
    if (active.length) {
      const glow = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 0.82);
      glow.addColorStop(0, `rgba(99,230,255,${0.13 * alphaScale})`);
      glow.addColorStop(0.55, `rgba(99,230,255,${0.05 * alphaScale})`);
      glow.addColorStop(1, "rgba(99,230,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = `rgba(99,230,255,${0.22 * alphaScale})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const weight = 1 - model.corr[i][j];
      if (weight > t) continue;
      const age = (t - weight) / Math.max(0.001, 1 - weight);
      const alpha = clamp((0.18 + 0.62 * (1 - age)) * alphaScale, 0.06, 0.9);
      const hue = 198 - 166 * weight;
      ctx.strokeStyle = `hsla(${hue},95%,66%,${alpha})`;
      ctx.lineWidth = edgeWidth * (0.55 + 0.9 * (1 - weight));
      if (t - weight < 0.035) {
        ctx.shadowBlur = 12;
        ctx.shadowColor = `hsla(${hue},95%,66%,.8)`;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[j].x, points[j].y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    for (let i = 0; i < N; i++) {
      const p = points[i];
      const nodeGlow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 17);
      nodeGlow.addColorStop(0, model.color);
      nodeGlow.addColorStop(0.25, model.color);
      nodeGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.25 * alphaScale;
      ctx.fillStyle = nodeGlow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 17, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#f4f9ff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, opts.nodeRadius || 4.4, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = model.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (opts.nodeRadius || 4.4) + 2.2, 0, TAU);
      ctx.stroke();
    }

    if (opts.ring) {
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.16, 0, TAU);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHero(now) {
    const view = fitCanvas(el.heroCanvas);
    if (!view) return;
    const { ctx, w, h } = view;
    ctx.clearRect(0, 0, w, h);

    const t = reduced ? 0.52 : 0.43 + 0.16 * Math.sin(now * 0.00036);
    const model = models[0];

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(reduced ? 0 : now * 0.000025);
    ctx.translate(-w / 2, -h / 2);
    drawGraph(ctx, w, h, model, t, { alpha: 0.62, radius: 0.34, edgeWidth: 1.1, ring: true });
    ctx.restore();

    if (!reduced) {
      const { cx, cy, r } = nodePositions(w, h, 0.43);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU + now * 0.00008;
        const rr = r * (0.9 + 0.32 * Math.sin(i * 2.1 + now * 0.0004));
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        ctx.fillStyle = `rgba(99,230,255,${0.12 + 0.12 * Math.sin(i + now * 0.001)})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, TAU);
        ctx.fill();
      }
    }
  }

  function drawTopology() {
    const view = fitCanvas(el.topoCanvas);
    if (!view) return;
    const { ctx, w, h } = view;
    ctx.clearRect(0, 0, w, h);

    const { cx, cy, r } = nodePositions(w, h, 0.33);
    ctx.strokeStyle = "rgba(255,255,255,.05)";
    ctx.lineWidth = 1;
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.42 * k), 0, TAU);
      ctx.stroke();
    }

    drawGraph(ctx, w, h, state.selected, state.threshold, { radius: 0.33, edgeWidth: 1.25, ring: true });

    const active = activeIntervals(state.selected, state.threshold).length;
    el.stageBadge.textContent = active === 1 ? "1 Loch aktiv" : `${active} Löcher aktiv`;
    el.stageBadge.classList.toggle("zero", active === 0);
  }

  function drawBarcode() {
    const view = fitCanvas(el.barcodeCanvas);
    if (!view) return;
    const { ctx, w, h } = view;
    ctx.clearRect(0, 0, w, h);
    const left = 22;
    const right = 10;
    const top = 8;
    const bottom = 18;
    const plotW = Math.max(1, w - left - right);
    const plotH = Math.max(1, h - top - bottom);
    const x = (v) => left + clamp(v, 0, 1) * plotW;

    ctx.font = "9px ui-monospace, monospace";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      const px = x(v);
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, top + plotH);
      ctx.stroke();
      ctx.fillStyle = "rgba(154,168,196,.7)";
      ctx.textAlign = i === 0 ? "left" : i === 4 ? "right" : "center";
      ctx.fillText(fmt(v, 2), px, h - 8);
    }

    const intervals = state.selected.intervals;
    if (!intervals.length) {
      ctx.fillStyle = "rgba(154,168,196,.8)";
      ctx.textAlign = "center";
      ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("keine stabilen Löcher", w / 2, top + plotH / 2);
    } else {
      const barH = clamp(plotH / Math.max(intervals.length, 4) - 4, 4, 9);
      const gap = (plotH - intervals.length * barH) / Math.max(intervals.length, 1);
      intervals.forEach(([b, d], i) => {
        const y = top + i * (barH + gap) + gap / 2;
        const active = b <= state.threshold && state.threshold < d;
        const dead = state.threshold >= d;
        const alpha = active ? 1 : dead ? 0.26 : 0.13;
        const grad = ctx.createLinearGradient(x(b), y, x(d), y);
        grad.addColorStop(0, `rgba(99,230,255,${alpha})`);
        grad.addColorStop(1, `rgba(255,110,199,${alpha})`);
        ctx.fillStyle = grad;
        if (active) {
          ctx.shadowBlur = 12;
          ctx.shadowColor = "rgba(99,230,255,.8)";
        } else {
          ctx.shadowBlur = 0;
        }
        const bw = Math.max(2, x(d) - x(b));
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(x(b), y, bw, barH, barH / 2);
          ctx.fill();
        } else {
          ctx.fillRect(x(b), y, bw, barH);
        }
      });
      ctx.shadowBlur = 0;
    }

    const tx = x(state.threshold);
    ctx.strokeStyle = "rgba(255,196,107,.9)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(tx, top - 2);
    ctx.lineTo(tx, top + plotH + 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,196,107,.95)";
    ctx.beginPath();
    ctx.arc(tx, top + plotH + 1, 2.4, 0, TAU);
    ctx.fill();
  }

  function drawPipe() {
    if (!el.pipeCanvas) return;
    const view = fitCanvas(el.pipeCanvas);
    if (!view) return;
    const { ctx, w, h } = view;
    ctx.clearRect(0, 0, w, h);
    const model = models[0];
    drawGraph(ctx, w, h, model, 0.62, { radius: 0.31, edgeWidth: 1.1, ring: true });
  }

  function drawZoo() {
    const view = fitCanvas(el.zooCanvas);
    if (!view) return;
    const { ctx, w, h } = view;
    ctx.clearRect(0, 0, w, h);
    const left = 46;
    const right = 16;
    const top = 18;
    const bottom = 34;
    const plotW = Math.max(1, w - left - right);
    const plotH = Math.max(1, h - top - bottom);
    const maxGap = Math.max(0.22, ...models.map((m) => Math.max(m.predGap, m.gap))) * 1.12;
    const sx = (v) => left + clamp(v / maxGap, 0, 1) * plotW;
    const sy = (v) => top + plotH - clamp(v / maxGap, 0, 1) * plotH;

    ctx.font = "9px ui-monospace, monospace";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const v = (i / 4) * maxGap;
      const px = sx(v);
      const py = sy(v);
      ctx.strokeStyle = "rgba(255,255,255,.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, top + plotH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(left, py);
      ctx.lineTo(left + plotW, py);
      ctx.stroke();
      ctx.fillStyle = "rgba(154,168,196,.62)";
      ctx.textAlign = "center";
      ctx.fillText(fmt(v * 100, 0) + "%", px, h - 12);
      ctx.textAlign = "right";
      ctx.fillText(fmt(v * 100, 0) + "%", left - 8, py);
    }

    ctx.strokeStyle = "rgba(255,255,255,.2)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(sx(0), sy(0));
    ctx.lineTo(sx(maxGap), sy(maxGap));
    ctx.stroke();
    ctx.setLineDash([]);

    const p0 = { x: sx(0), y: sy(0) };
    const p1 = { x: sx(maxGap), y: sy(maxGap) };
    ctx.strokeStyle = "rgba(99,230,255,.4)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    state.zooPoints = models.map((model) => ({
      x: sx(model.predGap),
      y: sy(model.gap),
      model
    }));

    for (const point of state.zooPoints) {
      const selected = point.model === state.selected;
      if (selected) {
        ctx.strokeStyle = point.model.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 11, 0, TAU);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 14);
      glow.addColorStop(0, point.model.color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 14, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = point.model.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, selected ? 5.6 : 4.5, 0, TAU);
      ctx.fill();
      if (selected) {
        ctx.fillStyle = "rgba(234,241,255,.92)";
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(point.model.label, point.x + 13, point.y - 9);
      }
    }

    ctx.fillStyle = "rgba(234,241,255,.8)";
    ctx.font = "9px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("geschätzt", left, top + plotH + 22);
    ctx.save();
    ctx.translate(13, top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("tatsächlich", 0, 0);
    ctx.restore();
  }

  function animateNumber(node, to, formatter, duration = 650) {
    if (!node) return;
    const from = Number(node.dataset.value ?? to);
    node.dataset.value = to;
    node.textContent = formatter(to);
    if (reduced || duration <= 0) return;
    clearInterval(node._timer || 0);
    const token = (node._token || 0) + 1;
    node._token = token;
    const start = performance.now();
    const tick = () => {
      if (node._token !== token) return;
      const p = clamp((performance.now() - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = formatter(lerp(from, to, eased));
      if (p >= 1) {
        clearInterval(node._timer);
        node._timer = 0;
        node.textContent = formatter(to);
      }
    };
    node._timer = setInterval(tick, 16);
    tick();
  }

  function setThreshold(value) {
    state.threshold = clamp(Number(value), 0, 1);
    el.epsRange.value = String(state.threshold);
    el.epsOut.textContent = fmt(state.threshold, 2);
    el.stageEps.textContent = fmt(state.threshold, 2);
    drawTopology();
    drawBarcode();
  }

  function stopPlayback() {
    state.playing = false;
    clearInterval(state.playTimer);
    el.playBtn.textContent = "Filtration abspielen";
  }

  function startPlayback() {
    if (reduced) {
      setThreshold(0.62);
      return;
    }
    stopPlayback();
    state.playing = true;
    el.playBtn.textContent = "Pause";
    setThreshold(0);
    const start = performance.now();
    const duration = 6400;
    state.playTimer = setInterval(() => {
      if (!state.playing) return;
      const p = clamp((performance.now() - start) / duration, 0, 1);
      setThreshold(p);
      if (p >= 1) {
        state.playing = false;
        clearInterval(state.playTimer);
        state.playTimer = 0;
        el.playBtn.textContent = "Nochmal abspielen";
      }
    }, 16);
  }

  function updateTruth() {
    const m = state.selected;
    el.truth.classList.toggle("open", state.revealed);
    el.revealBtn.setAttribute("aria-expanded", String(state.revealed));
    el.revealBtn.textContent = state.revealed ? "Testset schließen" : "Testset öffnen";
    if (state.revealed) {
      el.actualGap.textContent = pct(m.gap);
      el.actualTest.textContent = pct(m.actualTestError);
      const err = Math.abs(m.actualTestError - m.estTestError) * 100;
      el.truthNote.textContent = `Schätzfehler: ${fmt(err, 1)} Prozentpunkte. Das Testset war versiegelt.`;
    } else {
      el.actualGap.textContent = "? ? ?";
      el.actualTest.textContent = "? ? ?";
      el.truthNote.textContent = "Das Testset bleibt zu. Die Schätzung steht.";
    }
  }

  function updateUI() {
    const m = state.selected;
    el.stageModel.textContent = m.label;
    for (const btn of $$(".model-tabs button")) {
      const on = btn.dataset.model === m.id;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-selected", String(on));
    }
    animateNumber(el.metricLam, m.lambda, (v) => fmt(v, 2));
    animateNumber(el.metricMu, m.mu, (v) => fmt(v, 2));
    animateNumber(el.metricC, m.C, (v) => String(Math.round(v)), 400);
    animateNumber(el.predGap, m.predGap, (v) => pct(v), 500);
    animateNumber(el.trainError, m.trainError, (v) => pct(v), 500);
    animateNumber(el.estTest, m.estTestError, (v) => pct(v), 650);
    animateNumber(el.sealedAcc, 1 - m.actualTestError, (v) => pct(v, 1), 650);
    animateNumber(el.sealedErr, m.actualTestError, (v) => pct(v, 1), 650);
    animateNumber(el.pipeTestEstimate, m.estTestError, (v) => pct(v), 650);
    animateNumber(el.heroEstimate, m.estTestError, (v) => fmt(v * 100, 1), 650);
    el.heroTrack.style.width = clamp((m.estTestError / 0.3) * 100, 0, 100) + "%";
    el.coef1.textContent = fmtSigned(fit.c[0], 3);
    el.coef2.textContent = fmtSigned(fit.c[1], 3);
    el.coef3.textContent = fmtSigned(fit.c[2], 3);
    el.fitR2.textContent = fmt(fit.r2, 2);
    updateTruth();
    drawBarcode();
    drawZoo();
    drawPipe();
  }

  function selectModel(id, opts = {}) {
    const next = models.find((m) => m.id === id);
    if (!next) return;
    state.selected = next;
    state.revealed = false;
    state.threshold = 0;
    updateUI();
    setThreshold(0);
    if (!reduced) startPlayback();
    else setThreshold(0.62);
  }

  function populateModels() {
    el.modelTabs.innerHTML = "";
    for (const model of models) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.model = model.id;
      btn.textContent = model.label;
      btn.style.setProperty("--mc", model.color);
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", "false");
      btn.addEventListener("click", () => selectModel(model.id));
      el.modelTabs.append(btn);
    }
  }

  function populatePipeline() {
    const act = $("#activationGrid");
    const corr = $("#corrGrid");
    act.innerHTML = "";
    corr.innerHTML = "";
    const r = rng(42);
    for (let i = 0; i < 96; i++) {
      const cell = document.createElement("span");
      const v = 0.12 + 0.7 * Math.pow(r(), 1.7);
      cell.style.background = `hsla(${190 - 60 * v}, 92%, ${38 + 30 * v}%, ${0.25 + 0.65 * v})`;
      act.append(cell);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const cell = document.createElement("span");
      const v = i === j ? 1 : models[0].corr[i][j];
      cell.style.background = `hsla(${198 - 168 * (1 - v)}, 92%, 62%, ${0.08 + 0.72 * v})`;
      corr.append(cell);
    }
  }

  function setPipeStep(index, manual = false) {
    state.pipeStep = (index + 4) % 4;
    $$(".pipe-step").forEach((b, i) => b.classList.toggle("active", i === state.pipeStep));
    $$(".pipe-panel").forEach((p, i) => p.classList.toggle("active", i === state.pipeStep));
    const copy = pipeCopy[state.pipeStep];
    el.pipeIndex.textContent = copy.index;
    el.pipeTitle.textContent = copy.title;
    el.pipeText.textContent = copy.text;
    el.pipeEq.textContent = copy.eq;
    el.pipeLineFill.style.width = `${(state.pipeStep / 3) * 100}%`;
    if (state.pipeStep === 2) drawPipe();
    if (manual) startPipeTimer();
  }

  function startPipeTimer() {
    clearInterval(state.pipeTimer);
    if (reduced || !state.pipeVisible) return;
    state.pipeTimer = setInterval(() => setPipeStep(state.pipeStep + 1), 3800);
  }

  function observeSections() {
    const links = $$(".rail a");
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    if (!sections.length) return;
    const obs = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + visible.target.id));
    }, { rootMargin: "-36% 0px -52% 0px", threshold: [0, 0.15, 0.4] });
    sections.forEach((s) => obs.observe(s));
  }

  function observeReveals() {
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });
    $$(".reveal").forEach((node) => obs.observe(node));
  }

  function observeCounts() {
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        $$("[data-count]", entry.target).forEach((node) => {
          const to = Number(node.dataset.count);
          animateNumber(node, to, (v) => fmt(v, 2), 900);
        });
        obs.unobserve(entry.target);
      }
    }, { threshold: 0.3 });
    $$(".results-grid").forEach((node) => obs.observe(node));
  }

  function initEvents() {
    el.epsRange.addEventListener("input", () => {
      stopPlayback();
      setThreshold(el.epsRange.value);
    });
    el.playBtn.addEventListener("click", () => {
      if (state.playing) stopPlayback();
      else startPlayback();
    });
    el.revealBtn.addEventListener("click", () => {
      state.revealed = !state.revealed;
      updateTruth();
    });
    $$(".pipe-step").forEach((btn) => btn.addEventListener("click", () => setPipeStep(Number(btn.dataset.step), true)));
    el.zooCanvas.addEventListener("click", (event) => {
      const rect = el.zooCanvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      let best = null;
      let bestD = 22;
      for (const point of state.zooPoints) {
        const d = Math.hypot(point.x - x, point.y - y);
        if (d < bestD) {
          best = point;
          bestD = d;
        }
      }
      if (best) selectModel(best.model.id);
    });
    el.zooCanvas.addEventListener("mousemove", (event) => {
      const rect = el.zooCanvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const near = state.zooPoints.some((point) => Math.hypot(point.x - x, point.y - y) < 22);
      el.zooCanvas.style.cursor = near ? "pointer" : "crosshair";
    });
    window.addEventListener("scroll", () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      $("#progress").style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    }, { passive: true });
    window.addEventListener("resize", () => {
      clearTimeout(window._mnResize);
      window._mnResize = setTimeout(() => {
        drawTopology();
        drawBarcode();
        drawZoo();
        drawPipe();
      }, 120);
    });
  }

  function init() {
    el.heroCanvas = $("#heroCanvas");
    el.topoCanvas = $("#topoCanvas");
    el.barcodeCanvas = $("#barcodeCanvas");
    el.zooCanvas = $("#zooCanvas");
    el.pipeCanvas = $("#pipeCanvas");
    el.heroEstimate = $("#heroEstimate");
    el.heroTrack = $("#heroTrack");
    el.stageModel = $("#stageModel");
    el.stageEps = $("#stageEps");
    el.stageBadge = $("#stageBadge");
    el.epsRange = $("#epsRange");
    el.epsOut = $("#epsOut");
    el.playBtn = $("#playBtn");
    el.metricLam = $("#metricLam");
    el.metricMu = $("#metricMu");
    el.metricC = $("#metricC");
    el.predGap = $("#predGap");
    el.trainError = $("#trainError");
    el.estTest = $("#estTest");
    el.sealedAcc = $("#sealedAcc");
    el.sealedErr = $("#sealedErr");
    el.pipeTestEstimate = $("#pipeTestEstimate");
    el.revealBtn = $("#revealBtn");
    el.truth = $("#truth");
    el.actualGap = $("#actualGap");
    el.actualTest = $("#actualTest");
    el.truthNote = $("#truthNote");
    el.modelTabs = $("#modelTabs");
    el.coef1 = $("#coef1");
    el.coef2 = $("#coef2");
    el.coef3 = $("#coef3");
    el.fitR2 = $("#fitR2");
    el.pipeIndex = $("#pipeIndex");
    el.pipeTitle = $("#pipeTitle");
    el.pipeText = $("#pipeText");
    el.pipeEq = $("#pipeEq");
    el.pipeLineFill = $("#pipeLineFill");

    populateModels();
    populatePipeline();
    initEvents();
    observeReveals();
    observeSections();
    observeCounts();
    setPipeStep(0);
    updateUI();
    setThreshold(0.62);

    const pipeSection = $("#idee");
    if (pipeSection) {
      const pipeObs = new IntersectionObserver((entries) => {
        state.pipeVisible = entries[0].isIntersecting;
        if (state.pipeVisible) startPipeTimer();
        else clearInterval(state.pipeTimer);
      }, { threshold: 0.25 });
      pipeObs.observe(pipeSection);
    }

    if (!reduced) {
      const heroLoop = (now) => {
        if (!document.hidden) drawHero(now);
        requestAnimationFrame(heroLoop);
      };
      requestAnimationFrame(heroLoop);
    } else {
      drawHero(0);
    }

    drawTopology();
    drawBarcode();
    drawZoo();
    drawPipe();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
