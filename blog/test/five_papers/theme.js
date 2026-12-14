const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function initChrome() {
  const bar = $(".progress span");
  if (bar) {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((el) => io.observe(el));
}

function setupCanvas(cv, fixedH) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const rect = cv.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = fixedH || Math.max(1, rect.height);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function mixRGB(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function heatColor(v, max = 10) {
  const stops = [
    [0.0, [10, 14, 28]],
    [0.16, [18, 46, 70]],
    [0.36, [26, 132, 160]],
    [0.58, [255, 110, 169]],
    [0.8, [170, 140, 255]],
    [1.0, [255, 228, 168]],
  ];
  let t = Math.max(0, Math.min(1, v / max));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const c = mixRGB(c0, c1, (t - t0) / (t1 - t0));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  return "rgb(255,228,168)";
}

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rand) {
  let u = 0, v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function dot2(a, b) { return a[0] * b[0] + a[1] * b[1]; }
function norm2(a) { return Math.hypot(a[0], a[1]); }
function unit2(a) { const n = norm2(a) || 1; return [a[0] / n, a[1] / n]; }
function mat2mul(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]]; }
function det2(M) { return M[0][0] * M[1][1] - M[0][1] * M[1][0]; }
function inv2(M) {
  const d = det2(M) || 1e-9;
  return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]];
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 2, head = 8) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
}

function softmax(logits) {
  const m = Math.max(...logits);
  const ex = logits.map((x) => Math.exp(x - m));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((x) => x / s);
}

function makeTooltip() {
  const el = document.createElement("div");
  el.className = "tooltip";
  document.body.appendChild(el);
  return {
    show(x, y, html) {
      el.innerHTML = html;
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.classList.add("show");
    },
    hide() { el.classList.remove("show"); },
  };
}

function initFacts() {
  const btn = $("[data-cycle]");
  if (!btn) return;
  const facts = [
    ["The Eiffel Tower is in the city of", "Paris"],
    ["The Colosseum is in the city of", "Rome"],
    ["The Great Wall is in the country of", "China"],
    ["The Nile flows through the country of", "Egypt"],
  ];
  let i = 0;
  btn.addEventListener("click", () => {
    i = (i + 1) % facts.length;
    const p = $("[data-fact-prompt]");
    const o = $("[data-fact-obj]");
    if (p) p.textContent = facts[i][0];
    if (o) o.textContent = facts[i][1];
  });
}

addEventListener("DOMContentLoaded", () => {
  initChrome();
  initFacts();
});
