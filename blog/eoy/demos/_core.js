(function () {
  "use strict";
  var SHARED = {
    loop: null
  };

  var TEMP = [
    { id: "freezing", value: 0, color: "sky", label: ["Gefrierpunkt", "Freezing"] },
    { id: "icecold", value: 5, color: "lilac", label: ["Eiskalt", "Ice cold"] },
    { id: "cold", value: 15, color: "blue", label: ["Kalt", "Cold"] },
    { id: "cool", value: 30, color: "petrol", label: ["Kühl", "Cool"] },
    { id: "lukewarm", value: 45, color: "green", label: ["Lauwarm", "Lukewarm"] },
    { id: "warm", value: 60, color: "lime", label: ["Warm", "Warm"] },
    { id: "hot", value: 100, color: "gold", label: ["Heiß", "Hot"] }
  ];

  var WORDS = {
    male: { v: [0, -20], z: 0, label: ["Männlich", "Male"], group: "gender" },
    female: { v: [0, 20], z: 0, label: ["Weiblich", "Female"], group: "gender" },
    man: { v: [5, -10], z: 0, label: ["Mann", "Man"], group: "power" },
    woman: { v: [5, 10], z: 0, label: ["Frau", "Woman"], group: "power" },
    prince: { v: [15, -10], z: 0, label: ["Prinz", "Prince"], group: "rank" },
    princess: { v: [15, 10], z: 0, label: ["Prinzessin", "Princess"], group: "rank" },
    king: { v: [25, -10], z: 0, label: ["König", "King"], group: "rank" },
    queen: { v: [25, 10], z: 0, label: ["Königin", "Queen"], group: "rank" },
    duke: { v: [20, -10], z: 0, label: ["Herzog", "Duke"], group: "rank", only3d: true },
    duchess: { v: [20, 10], z: 0, label: ["Herzogin", "Duchess"], group: "rank", only3d: true },
    power: { v: [10, 0], z: 0, label: ["Macht", "Power"], group: "power" },
    maleDog: { v: [5, -10], z: -1.0, label: ["Rüde", "Male dog"], group: "animal", only3d: true },
    femaleDog: { v: [5, 10], z: -1.0, label: ["Hündin", "Female dog"], group: "animal", only3d: true },
    maleCat: { v: [15, -10], z: -1.0, label: ["Kater", "Male cat"], group: "animal", only3d: true },
    femaleCat: { v: [15, 10], z: -1.0, label: ["Katze", "Female cat"], group: "animal", only3d: true },
    lion: { v: [25, -10], z: -1.0, label: ["Löwe", "Lion"], group: "animal", only3d: true },
    lioness: { v: [25, 10], z: -1.0, label: ["Löwin", "Lioness"], group: "animal", only3d: true },
    elf: { v: [5, -10], z: 1.0, label: ["Elb", "Elf"], group: "fiction", only3d: true },
    elven: { v: [5, 10], z: 1.0, label: ["Elbin", "Elf woman"], group: "fiction", only3d: true },
    wizard: { v: [15, -10], z: 1.0, label: ["Zauberer", "Wizard"], group: "fiction", only3d: true },
    sorceress: { v: [15, 10], z: 1.0, label: ["Zauberin", "Sorceress"], group: "fiction", only3d: true },
    fairyKing: { v: [25, -10], z: 1.0, label: ["Feenkönig", "Fairy king"], group: "fiction", only3d: true },
    fairyQueen: { v: [25, 10], z: 1.0, label: ["Feenkönigin", "Fairy queen"], group: "fiction", only3d: true }
  };
  var WORD_IDS = Object.keys(WORDS).filter(function (id) { return !WORDS[id].only3d; });
  var WORD_IDS_3D = Object.keys(WORDS).filter(function (id) { return WORDS[id].only3d; });

  var EXAMPLES = [
    { id: "king-man-woman", expr: "King - Man + Woman", label: ["König − Mann + Frau", "King − Man + Woman"] },
    { id: "man-power", expr: "Man + 2 * Power", label: ["Mann + 2 · Macht", "Man + 2 · Power"] },
    { id: "prince-power", expr: "Prince + Power", label: ["Prinz + Macht", "Prince + Power"] },
    { id: "gender", label: ["Geschlecht", "Gender"] },
    { id: "power-dir", label: ["Machtrichtung", "Power direction"] },
    { id: "directions", label: ["Paarrichtungen", "Pair directions"] },
    { id: "dog-gender", expr: "MaleDog - Man + Woman", label: ["Rüde − Mann + Frau", "Male dog − Man + Woman"], only3d: true }
  ];

  var PAIRS = [
    ["cold", "lukewarm"]
  ];

  function canvasTip(canvas, provider) {
    if (!canvas || typeof provider !== "function") return null;
    var tip = document.createElement("div");
    tip.className = "ls-eoy-tip ls-canvas-tip";
    tip.hidden = true;
    document.body.appendChild(tip);
    canvas.setAttribute("data-ls-canvas-tip", "1");
    function hide() { if (!tip.hidden) tip.hidden = true; }
    function place(x, y) {
      var w = tip.offsetWidth || 0, h = tip.offsetHeight || 0;
      var left = x + 14, top = y + 14;
      if (left + w > window.innerWidth - 8) left = x - w - 14;
      if (top + h > window.innerHeight - 8) top = y - h - 14;
      tip.style.left = Math.max(8, left) + "px";
      tip.style.top = Math.max(8, top) + "px";
    }
    function move(e) {
      var r = canvas.getBoundingClientRect();
      var text = provider(e.clientX - r.left, e.clientY - r.top, e);
      if (!text) { hide(); return; }
      if (tip.textContent !== text) tip.textContent = text;
      tip.hidden = false;
      place(e.clientX, e.clientY);
    }
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", hide);
    canvas.addEventListener("pointerdown", hide);
    return {
      hide: hide,
      destroy: function () {
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerleave", hide);
        canvas.removeEventListener("pointerdown", hide);
        if (tip.parentNode) tip.parentNode.removeChild(tip);
      }
    };
  }

  function esc(s) { return String(s == null ? "" : s); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  var tfPromise = null;
  function loadTf(asset) {
    if (window.tf) return Promise.resolve(window.tf);
    if (tfPromise) return tfPromise;
    var src = typeof asset === "function" ? asset("assets/tf.min.js") : (asset || "assets/tf.min.js");
    tfPromise = new Promise(function (resolve, reject) {
      var done = false;
      var poll = 0;
      function finish(ok) {
        if (done) return;
        done = true;
        if (poll) clearInterval(poll);
        if (!window.tf) {
          reject(new Error("tf"));
          return;
        }
        if (window.tf.ready) {
          window.tf.ready().then(function () { resolve(window.tf); }, function () { reject(new Error("tf")); });
        } else {
          resolve(window.tf);
        }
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
      script.src = src;
      script.async = true;
      script.onload = function () { finish(true); };
      script.onerror = function () { finish(false); };
      document.head.appendChild(script);
    });
    var promise = tfPromise;
    promise.catch(function () {
      if (tfPromise === promise) tfPromise = null;
      if (window.__eoyTfPromise === promise) window.__eoyTfPromise = null;
    });
    window.__eoyTfPromise = promise;
    return promise;
  }

  var scenes = {};
  function register(name, factory) { if (typeof name === "string" && typeof factory === "function") scenes[name] = factory; }
  function get(name) { return scenes[name] || null; }
  window.LearnSysDemoCore = { SHARED: SHARED, TEMP: TEMP, WORDS: WORDS, WORD_IDS: WORD_IDS, WORD_IDS_3D: WORD_IDS_3D, EXAMPLES: EXAMPLES, PAIRS: PAIRS, esc: esc, clamp: clamp, lerp: lerp, ease: ease, canvasTip: canvasTip, register: register, get: get, scenes: scenes, loadTf: loadTf };
})();
