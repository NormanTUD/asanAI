(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function topologyScene(root, api) {
    var DE = api.lang === "de";
    var V = window.LearnSysVisuals;
    var el = document.createElement("div");
    el.className = "ls-top-scene";
    el.innerHTML =
      '<div class="ls-top-stage" data-tip="' + (DE ? "Ziehen dreht die Punktwolke. Weiter entwirrt die beiden Ringe." : "Drag to rotate the point cloud. Next untangles the two rings.") + '">' +
        '<canvas class="ls-top-canvas" role="img" aria-label="' + (DE ? "Zwei verschlungene Tori aus Punkten werden zu zwei getrennten Wolken." : "Two linked tori made of points become two separate clouds.") + '"></canvas>' +
        '<div class="ls-top-hud"><span>' + (DE ? "3D-Schatten von 1000D" : "3D shadow of 1000D") + '</span><span class="ls-top-betti">β0 2 · β1 2</span></div>' +
        '<div class="ls-top-steprail">' + [0,1,2,3,4].map(function (i) { return '<i data-top-step="' + i + '"></i>'; }).join("") + '</div>' +
      '</div>' +
      '<aside class="ls-top-side">' +
        '<div class="ls-top-card"><span class="ls-top-kicker">' + (DE ? "Topologie" : "Topology") + '</span><b class="ls-top-title">' + (DE ? "Zwei Ringe, ein versteckter Raum" : "Two rings, one hidden space") + '</b><p class="ls-top-copy">' + (DE ? "In 3D sind zwei verschlungene Tori nicht zu trennen, ohne sie zu schneiden. Eine gelernte Transformation darf den Raum in Tausenden Dimensionen verbiegen; der Schatten hier ist nur eine Projektion." : "In 3D, two linked tori cannot be separated without cutting them. A learned transformation may bend the space in thousands of dimensions; the shadow here is only a projection.") + '</p></div>' +
        '<div class="ls-top-card ls-top-act"><span class="ls-top-kicker">' + (DE ? "Aktivierung" : "Activation") + '</span><div class="ls-top-actrow"><b>ReLU</b><span class="ls-top-chip is-relu">' + (DE ? "x < 0 → 0 · nicht homeomorph" : "x < 0 → 0 · not a homeomorphism") + '</span></div><svg class="ls-top-curve is-relu" viewBox="0 0 128 36" aria-hidden="true"><line x1="5" y1="30" x2="123" y2="30"/><line x1="64" y1="4" x2="64" y2="32"/><path d="M8 30H64L121 6"/><circle cx="64" cy="30" r="2.6"/></svg><p>' + (DE ? "Alle negativen Werte fallen auf 0. Dadurch kann ein Loch zuschnappen; Topologie geht verloren." : "All negative values collapse to 0. A hole can snap shut; topology is lost.") + '</p></div>' +
        '<div class="ls-top-card ls-top-act"><span class="ls-top-kicker">' + (DE ? "Aktivierung" : "Activation") + '</span><div class="ls-top-actrow"><b>tanh</b><span class="ls-top-chip is-tanh">' + (DE ? "reell: homeomorph" : "real: homeomorphism") + '</span></div><svg class="ls-top-curve is-tanh" viewBox="0 0 128 36" aria-hidden="true"><line x1="5" y1="30" x2="123" y2="30"/><line x1="64" y1="4" x2="64" y2="32"/><path d="M7 31C38 31 46 27 64 18C82 9 91 5 122 5"/></svg><p>' + (DE ? "Auf ℝ verbiegt tanh nur, ohne zu verkleben. In endlicher Float-Präzision können aber mehrere Werte auf dieselbe Zahl fallen; dann wird auch tanh numerisch nicht-injektiv." : "On ℝ, tanh bends without gluing. In finite float precision, however, different values can collapse onto the same number; then tanh becomes numerically non-injective too.") + '</p></div>' +
        '<div class="ls-top-note">' + (DE ? "Die Punktwolken sind eine didaktische Projektion, kein echtes Training. Die Trennung wird durch kleine Schritte sichtbar." : "The point clouds are a didactic projection, not real training. The separation becomes visible in small steps.") + '</div>' +
      '</aside>';

    root.appendChild(el);
    var stage = el.querySelector(".ls-top-stage");
    var canvas = el.querySelector(".ls-top-canvas");
    var ctx = canvas.getContext("2d");
    var bettiEl = el.querySelector(".ls-top-betti");
    var titleEl = el.querySelector(".ls-top-title");
    var copyEl = el.querySelector(".ls-top-copy");
    var rail = el.querySelectorAll("[data-top-step]");
    var size = null, raf = 0, yaw = 0.62, pitch = -0.18, drag = null;
    var phase = 0, targetPhase = 0, t = 0;
    var N = 360, seed = 4711;
    var A = [], B = [];
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function norm(v) { var l = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; }
    function mix(a, b, u) { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u }; }
    function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function rotY(v, a) { var c = Math.cos(a), s = Math.sin(a); return { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c }; }
    function rotX(v, a) { var c = Math.cos(a), s = Math.sin(a); return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }; }

    function makeTorus(sign) {
      var out = [];
      for (var i = 0; i < N; i++) {
        var u = rnd() * Math.PI * 2;
        var v = rnd() * Math.PI * 2;
        var R = 1.38, r = 0.34 + rnd() * 0.10;
        var p = { x: (R + r * Math.cos(v)) * Math.cos(u), y: (R + r * Math.cos(v)) * Math.sin(u), z: r * Math.sin(v) };
        if (sign < 0) p = rotY(p, Math.PI / 2);
        var target = { x: sign * (2.45 + rnd() * 0.75), y: (rnd() - 0.5) * 1.65, z: (rnd() - 0.5) * 1.65 };
        out.push({ base: p, target: target, phase: rnd() * Math.PI * 2 });
      }
      return out;
    }
    A = makeTorus(-1);
    B = makeTorus(1);

    function project(p, cx, cy, scale) {
      var q = rotY(p, yaw);
      q = rotX(q, pitch);
      var depth = 1 / (1 + 0.16 * q.z);
      return { x: cx + q.x * scale * depth, y: cy - q.y * scale * depth, z: q.z };
    }

    function pointAt(pt, u) {
      var p = mix(pt.base, pt.target, u);
      // A little high-dimensional "breathing" in the intermediate state.
      p.z += Math.sin(u * Math.PI) * 0.22 * Math.sin(pt.phase + u * 7);
      return p;
    }

    function drawTorusLine(c, sign, u, cx, cy, scale, color, alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = 1.15;
      c.shadowColor = color;
      c.shadowBlur = 8;
      c.beginPath();
      for (var i = 0; i <= 120; i++) {
        var a = i / 120 * Math.PI * 2;
        var p = { x: Math.cos(a) * 1.48, y: Math.sin(a) * 1.48, z: 0 };
        if (sign < 0) p = rotY(p, Math.PI / 2);
        var q = project(p, cx, cy, scale);
        if (i === 0) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y);
      }
      c.stroke();
      c.restore();
    }

    function draw() {
      if (!size) return;
      var C = api.colors();
      var w = size.w, h = size.h;
      ctx.clearRect(0, 0, w, h);
      var cx = w * 0.5, cy = h * 0.52, scale = Math.min(w, h) * 0.205;
      var u = ease(Math.max(0, Math.min(1, t)));
      drawTorusLine(ctx, -1, u, cx, cy, scale, C.green, (1 - u) * 0.34);
      drawTorusLine(ctx, 1, u, cx, cy, scale, C.lilac, (1 - u) * 0.34);

      var all = [];
      for (var i = 0; i < N; i++) {
        all.push({ p: pointAt(A[i], u), c: C.green, a: A[i] });
        all.push({ p: pointAt(B[i], u), c: C.lilac, a: B[i] });
      }
      all.forEach(function (item) { item.q = project(item.p, cx, cy, scale); });
      all.sort(function (a, b) { return a.q.z - b.q.z; });
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      all.forEach(function (item, i) {
        var q = item.q;
        var alpha = 0.42 + 0.40 * Math.max(0, Math.min(1, (q.z + 1.5) / 3));
        var rad = 1.25 + (1 - u) * 0.55;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = item.c;
        ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, Math.PI * 2); ctx.fill();
        if ((i % 9) === 0) {
          ctx.globalAlpha = alpha * 0.16;
          ctx.beginPath(); ctx.arc(q.x, q.y, rad * 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = alpha;
        }
      });
      ctx.restore();

      if (u > 0.55) {
        ctx.save();
        ctx.globalAlpha = (u - 0.55) * 0.55;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, 26); ctx.lineTo(cx, h - 26);
        ctx.stroke();
        ctx.restore();
      }
    }

    function syncHud() {
      var b1 = [2, 2, 1, 1, 0][phase] || 0;
      bettiEl.textContent = "β0 2 · β1 " + b1;
      rail.forEach(function (dot, i) { dot.classList.toggle("is-on", i <= phase); });
      titleEl.textContent = DE
        ? (phase === 0 ? "Zwei Ringe, ein versteckter Raum" : phase < 4 ? "Der Raum beginnt sich zu falten" : "Zwei getrennte Wolken")
        : (phase === 0 ? "Two rings, one hidden space" : phase < 4 ? "Space begins to fold" : "Two separate clouds");
      copyEl.textContent = DE
        ? (phase === 0 ? "In 3D sind zwei verschlungene Tori nicht zu trennen, ohne sie zu schneiden. Eine gelernte Transformation darf den Raum in Tausenden Dimensionen verbiegen; der Schatten hier ist nur eine Projektion."
          : phase < 4 ? "Die Punkte werden nicht im sichtbaren 3D-Raum auseinandergerissen. Eine Schicht verschiebt sie in einem viel höheren Raum; wir sehen nur den Schatten dieser Bewegung."
            : "Die beiden Wolken sind getrennt. Die sichtbare Schleife ist verschwunden; das ist der topologische Effekt, den eine nicht-homeomorphe Aktivierung begünstigt.")
        : (phase === 0 ? "In 3D, two linked tori cannot be separated without cutting them. A learned transformation may bend the space in thousands of dimensions; the shadow here is only a projection."
          : phase < 4 ? "The points are not torn apart in visible 3D. A layer moves them in a much higher space; we only see the shadow of that motion."
            : "The two clouds are separate. The visible loop is gone; that is the topological effect favoured by a non-homeomorphic activation.");
    }

    var lastFrame = 0;
    function frame(now) {
      if (!reduced && now - lastFrame < 32) { raf = requestAnimationFrame(frame); return; }
      lastFrame = now;
      var target = targetPhase / 4;
      t += (target - t) * (reduced ? 1 : 0.09);
      if (Math.abs(target - t) < 0.002) t = target;
      if (!drag && !reduced) yaw += 0.0026;
      draw();
      raf = requestAnimationFrame(frame);
    }

    function resize() {
      size = api.fit(canvas, stage);
      draw();
    }

    canvas.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, y: e.clientY };
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag) return;
      yaw += (e.clientX - drag.x) * 0.008;
      pitch = Math.max(-1.0, Math.min(1.0, pitch + (e.clientY - drag.y) * 0.006));
      drag.x = e.clientX; drag.y = e.clientY;
      draw();
    });
    window.addEventListener("pointerup", function () { drag = null; });
    window.addEventListener("resize", resize);
    window.addEventListener("tm:theme", draw);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    resize();
    syncHud();
    raf = requestAnimationFrame(frame);

    return {
      update: function () {},
      next: function () {
        if (phase >= 4) return false;
        phase++;
        targetPhase = phase;
        syncHud();
        return true;
      },
      prev: function () {
        if (phase <= 0) return false;
        phase--;
        targetPhase = phase;
        syncHud();
        return true;
      },
      hasNext: function () { return phase < 4; },
      hasPrev: function () { return phase > 0; },
      resize: resize,
      pause: function () { if (raf) cancelAnimationFrame(raf); raf = 0; },
      resume: function () { if (!raf) raf = requestAnimationFrame(frame); },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("tm:theme", draw);
        el.remove();
      }
    };
  }

  core.register("topology", topologyScene);
})();
