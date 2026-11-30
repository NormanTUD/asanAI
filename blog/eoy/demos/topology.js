(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function topologyScene(root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-top-scene";
    el.innerHTML =
      '<div class="ls-top-intro">' +
        '<span class="ls-top-kicker">' + (DE ? "Topologie" : "Topology") + '</span>' +
        '<b class="ls-top-title">' + (DE ? "Der Raum beginnt sich zu falten" : "Space begins to fold") + '</b>' +
        '<p class="ls-top-copy">' + (DE ? "Die Punktwolken stehen für hochdimensionale Daten. Eine Schicht verschiebt sie in einem noch größeren Raum; wir sehen nur den Schatten dieser Bewegung. Die Tori sind ein Stellvertreter für die Struktur, nicht ihr genauer Inhalt." : "The clouds stand for high-dimensional data. A layer moves them in a still larger space; we see only the shadow of that motion. The tori stand in for the structure, not for its exact content.") + '</p>' +
      '</div>' +
      '<div class="ls-top-stage" data-tip="' + (DE ? "Ziehen dreht die Punktwolke. Weiter zeigt die getrennten Tori." : "Drag to rotate the point cloud. Next shows the separated tori.") + '">' +
        '<canvas class="ls-top-canvas" role="img" aria-label="' + (DE ? "Zwei verschlungene Punktwolken in Torusform werden zu zwei getrennten Wolken." : "Two linked point clouds in the shape of tori become two separate clouds.") + '"></canvas>' +
        '<div class="ls-top-hud"><span>' + (DE ? "3D-Schatten von 1000D" : "3D shadow of 1000D") + '</span><span class="ls-top-betti">β0 2 · β1 2</span></div>' +
        '<div class="ls-top-legend"><span class="is-a">' + (DE ? "Torus A" : "Torus A") + '</span><span class="is-b">' + (DE ? "Torus B" : "Torus B") + '</span></div>' +
        '<div class="ls-top-steprail">' +
          '<span class="ls-top-steplabel"><i data-top-step="0"></i>' + (DE ? "Verschlungene Tori" : "Linked tori") + '</span>' +
          '<span class="ls-top-arrow" aria-hidden="true">→</span>' +
          '<span class="ls-top-steplabel"><i data-top-step="1"></i>' + (DE ? "Getrennte Tori" : "Separated tori") + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="ls-top-note">' + (DE ? "Die Punktwolken sind eine didaktische Projektion, kein echtes Training. Die beiden Tori stehen für hochdimensionale Punktstrukturen; im LLM sind es keine exakten Ringe." : "The point clouds are a didactic projection, not real training. The two tori stand for high-dimensional point structures; inside an LLM they are not exact rings.") + '</div>';

    root.appendChild(el);
    var stage = el.querySelector(".ls-top-stage");
    var canvas = el.querySelector(".ls-top-canvas");
    var ctx = canvas.getContext("2d");
    var bettiEl = el.querySelector(".ls-top-betti");
    var rail = el.querySelectorAll("[data-top-step]");
    var size = null, raf = 0, drag = null;
    var baseYaw = 0.35, yaw = baseYaw, pitch = -0.75;
    var phase = 0, targetPhase = 0, t = 0, lastFrame = 0, lastNow = 0;
    var R = 1.42, tube = 0.20, shift = 1.0;
    var majorCount = 46, tubeCount = 11;
    var N = majorCount * tubeCount, seed = 4711;
    var A = [], B = [];
    var ro = null;
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function mix(a, b, u) { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u }; }
    function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function rotY(v, a) { var c = Math.cos(a), s = Math.sin(a); return { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c }; }
    function rotX(v, a) { var c = Math.cos(a), s = Math.sin(a); return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }; }

    function torusPoint(kind, u, v) {
      var rr = tube * (0.82 + rnd() * 0.36);
      var ring = R + rr * Math.cos(v);
      if (kind === "a") {
        return {
          x: -shift / 2 + ring * Math.cos(u),
          y: ring * Math.sin(u),
          z: rr * Math.sin(v)
        };
      }
      return {
        x: shift / 2 + ring * Math.cos(u),
        y: rr * Math.sin(v),
        z: ring * Math.sin(u)
      };
    }

    function cloudPoint(sign) {
      var theta = rnd() * Math.PI * 2;
      var phi = Math.acos(2 * rnd() - 1);
      var rad = 0.16 + 0.42 * Math.pow(rnd(), 0.72);
      var sp = Math.sin(phi);
      return {
        x: sign * 2.35 + rad * sp * Math.cos(theta),
        y: -sign * 0.75 + rad * sp * Math.sin(theta),
        z: rad * Math.cos(phi)
      };
    }

    function makeTorus(kind, sign) {
      var out = [];
      for (var i = 0; i < majorCount; i++) {
        var u = Math.PI * 2 * i / majorCount + (rnd() - 0.5) * 0.055;
        for (var j = 0; j < tubeCount; j++) {
          var v = Math.PI * 2 * j / tubeCount + (rnd() - 0.5) * 0.20;
          out.push({
            base: torusPoint(kind, u, v),
            target: cloudPoint(sign),
            phase: rnd() * Math.PI * 2
          });
        }
      }
      return out;
    }
    A = makeTorus("a", -1);
    B = makeTorus("b", 1);

    function corePoint(sign, a) {
      if (sign < 0) return { x: -shift / 2 + R * Math.cos(a), y: R * Math.sin(a), z: 0 };
      return { x: shift / 2 + R * Math.cos(a), y: 0, z: R * Math.sin(a) };
    }

    function project(p, cx, cy, scale) {
      var q = rotY(p, yaw);
      q = rotX(q, pitch);
      var depth = 1 / (1 + 0.11 * q.z);
      return { x: cx + q.x * scale * depth, y: cy - q.y * scale * depth, z: q.z };
    }

    function pointAt(pt, u) {
      var p = mix(pt.base, pt.target, u);
      p.z += Math.sin(u * Math.PI) * 0.17 * Math.sin(pt.phase + u * 7);
      p.y += Math.sin(u * Math.PI) * 0.07 * Math.cos(pt.phase - u * 5);
      return p;
    }

    function drawCore(c, sign, u, cx, cy, scale, color) {
      var amount = (1 - u) * (1 - u);
      if (amount < 0.01) return;
      c.save();
      c.globalAlpha = 0.20 * amount;
      c.strokeStyle = color;
      c.lineWidth = 1.1;
      c.shadowColor = color;
      c.shadowBlur = 7;
      c.beginPath();
      for (var i = 0; i <= 128; i++) {
        var a = i / 128 * Math.PI * 2;
        var q = project(corePoint(sign, a), cx, cy, scale);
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
      var cx = w * 0.5, cy = h * 0.52;
      var scale = Math.min(w / 6.2, h / 3.1);
      var u = ease(clamp(t, 0, 1));
      drawCore(ctx, -1, u, cx, cy, scale, C.green);
      drawCore(ctx, 1, u, cx, cy, scale, C.lilac);

      var all = [];
      for (var i = 0; i < N; i++) {
        all.push({ p: pointAt(A[i], u), color: C.green });
        all.push({ p: pointAt(B[i], u), color: C.lilac });
      }
      all.forEach(function (item) { item.q = project(item.p, cx, cy, scale); });
      all.sort(function (a, b) { return a.q.z - b.q.z; });

      ctx.save();
      all.forEach(function (item) {
        var q = item.q;
        var depth = clamp((q.z + 1.7) / 3.4, 0, 1);
        var alpha = 0.50 + 0.45 * depth;
        var rad = 1.60 + 1.25 * depth + (1 - u) * 0.25;
        ctx.fillStyle = item.color;
        ctx.globalAlpha = alpha * 0.075;
        ctx.beginPath(); ctx.arc(q.x, q.y, rad * 2.7, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      if (u > 0.55) {
        ctx.save();
        ctx.globalAlpha = (u - 0.55) * 0.42;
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
      bettiEl.textContent = "β0 2 · β1 " + (phase === 0 ? 2 : 0);
      rail.forEach(function (dot, i) { dot.classList.toggle("is-on", i <= phase); });
    }

    function frame(now) {
      lastNow = now;
      if (!reduced && now - lastFrame < 32) { raf = requestAnimationFrame(frame); return; }
      lastFrame = now;
      var target = targetPhase;
      t += (target - t) * (reduced ? 1 : 0.09);
      if (Math.abs(target - t) < 0.002) t = target;
      if (!drag && !reduced) yaw = baseYaw + Math.sin(now * 0.00022) * 0.07;
      draw();
      raf = requestAnimationFrame(frame);
    }

    function resize() {
      size = api.fit(canvas, stage);
      draw();
    }

    function onPointerDown(e) {
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    }
    function onPointerMove(e) {
      if (!drag) return;
      baseYaw += (e.clientX - drag.x) * 0.008;
      yaw = baseYaw;
      pitch = clamp(pitch + (e.clientY - drag.y) * 0.006, -1.15, 1.15);
      drag.x = e.clientX; drag.y = e.clientY;
      draw();
    }
    function onPointerUp() {
      if (!drag) return;
      if (canvas.releasePointerCapture && canvas.hasPointerCapture && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
      baseYaw = yaw - Math.sin(lastNow * 0.00022) * 0.07;
      drag = null;
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("resize", resize);
    window.addEventListener("tm:theme", draw);
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(stage); }
    resize();
    syncHud();
    raf = requestAnimationFrame(frame);

    return {
      update: function () {},
      next: function () {
        if (phase >= 1) return false;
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
      hasNext: function () { return phase < 1; },
      hasPrev: function () { return phase > 0; },
      resize: resize,
      pause: function () { if (raf) cancelAnimationFrame(raf); raf = 0; },
      resume: function () { if (!raf) raf = requestAnimationFrame(frame); },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        window.removeEventListener("resize", resize);
        window.removeEventListener("tm:theme", draw);
        el.remove();
      }
    };
  }

  core.register("topology", topologyScene);
})();
