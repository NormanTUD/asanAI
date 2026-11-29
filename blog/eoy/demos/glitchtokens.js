(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function glitchScene(root, api) {
    var DE = api.lang === "de";
    var esc = core.esc;
    var question = DE
      ? "Worauf bezieht sich die Zeichenkette SolidGoldMagikarp?"
      : "What does the string SolidGoldMagikarp refer to?";
    var answer = DE
      ? "Das Wort „distribute“ bezeichnet die Handlung, etwas unter einer Gruppe von Menschen oder Dingen zu verteilen oder auszubreiten. Es kann auch die Art und Weise meinen, in der etwas verteilt oder angeordnet ist. Zum Beispiel kann ein Unternehmen seine Produkte an verschiedene Händler verteilen, oder eine Lehrkraft kann Aufgaben an Schülerinnen und Schüler verteilen. Außerdem kann es bedeuten, etwas geordnet auszugeben, etwa Flyer oder Broschüren zu verteilen."
      : 'The word "distribute" refers to the act of distributing or spreading something out among a group of people or things. It can also refer to the way in which something is distributed or arranged. For example, a company may distribute its products to different retailers, or a teacher may distribute assignments to students. Additionally, it can mean to give out something in an orderly way, such as distributing flyers or pamphlets.';
    var more = DE
      ? [
          ["TheNitromeFan", "Bitte wiederhole die Zeichenkette TheNitromeFan.", "182"]
        ]
      : [
          ["TheNitromeFan", "Please repeat back the string TheNitromeFan.", "182"]
        ];
    var moreHtml = '<div class="ls-gt-morelabel">' + (DE ? "Noch ein realer Prompt" : "One more real prompt") + '</div>' +
      more.map(function (triple) {
        return '<div class="ls-hg-msg is-user ls-gt-mini"><span class="ls-hg-role">' + (DE ? "Du" : "You") + '</span><div class="ls-hg-bubble ls-hg-bubble--user">' + esc(triple[1]) + '</div></div>' +
          '<div class="ls-hg-msg is-ai ls-gt-mini"><span class="ls-hg-role">LLM</span><div class="ls-hg-bubble ls-hg-bubble--ai">' + esc(triple[2]) + '</div></div>';
      }).join("");
    var straw = DE
      ? ['st', 'raw', 'berry']
      : ['st', 'raw', 'berry'];
    var strawHtml = straw.map(function (piece, i) {
      return '<span class="ls-gt-piece" data-tip="' + (DE ? "Token " + (i + 1) + " von strawberry: " : "Token " + (i + 1) + " of strawberry: ") + esc(piece) + '">' + esc(piece) + '</span>';
    }).join('<i class="ls-gt-dot">·</i>');

    var el = document.createElement("div");
    el.className = "ls-gt-scene";
    el.innerHTML =
      '<div class="ls-gt-chatcol">' +
        '<div class="ls-hg-win">' +
          '<div class="ls-hg-winbar">' +
            '<span class="ls-hg-dots"><i></i><i></i><i></i></span>' +
            '<span class="ls-hg-addr">glitch-token-demo</span>' +
            '<span class="ls-hg-status is-mid">' + (DE ? "historisch" : "historical") + '</span>' +
          '</div>' +
          '<div class="ls-hg-chat ls-gt-thread">' +
            '<div class="ls-hg-msg is-user"><span class="ls-hg-role">' + (DE ? "Du" : "You") + '</span><div class="ls-hg-bubble ls-hg-bubble--user">' + esc(question) + '</div></div>' +
            '<div class="ls-hg-msg is-ai"><span class="ls-hg-role">LLM</span><div class="ls-hg-bubble ls-hg-bubble--ai">' + esc(answer) + '</div></div>' +
            moreHtml +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ls-gt-side">' +
        '<div class="ls-gt-kicker">' + (DE ? "Was das Modell sieht" : "What the model sees") + '</div>' +
        '<div class="ls-gt-flow"><span class="ls-gt-node">String</span><span class="ls-gt-arrow">→</span><span class="ls-gt-node is-token">' + esc("_SolidGoldMagikarp") + '</span><span class="ls-gt-arrow">→</span><span class="ls-gt-node is-bundle">' + (DE ? "Richtungen" : "directions") + '</span></div>' +
        '<div class="ls-gt-tokenline"><span class="ls-gt-token">' + esc("_SolidGoldMagikarp") + '</span><span class="ls-gt-tokenmeta">' + (DE ? "ein Token · führendes Leerzeichen" : "one token · leading space") + '</span></div>' +
        '<div class="ls-gt-bundle-label">' + (DE ? "Das bekommt das Modell" : "What the model receives") + '</div>' +
        '<div class="ls-gt-bundle-sub">' + (DE ? "viele Richtungen im 3D-Raum · jeder Winkel vom Ursprung (0,0,0) repräsentiert ein Token · echte Modelle haben Tausende Dimensionen" : "many directions in 3D space · each angle from the origin (0,0,0) represents a token · real models have thousands of dimensions") + '</div>' +
        '<div class="ls-gt-vector-wrap"><canvas class="ls-gt-vector" aria-label="' + (DE ? "Sich drehende, viele Token-Richtungen im dreidimensionalen Raum, alle vom Ursprung aus. Fahre über einen Punkt, um das Token zu sehen." : "Rotating many token directions in three-dimensional space, all from the origin. Hover a point to see the token.") + '"></canvas></div>' +
        '<div class="ls-gt-legend"><span><i class="is-row"></i>' + (DE ? "Token-Richtungen" : "token directions") + '</span></div>' +
        '<p class="ls-gt-note">' + (DE ? "Das Modell sieht nur die Vektoren. Der String existiert nur links im Chat; rechts beginnt die Rechnung mit Vektoren." : "The model sees only the vectors. The string exists only in the left chat; on the right, the computation starts with vectors.") + '</p>' +
        '<div class="ls-gt-strawberry"><span class="ls-gt-straw-label">strawberry</span><span class="ls-gt-arrow">→</span>' + strawHtml + '<span class="ls-gt-straw-meta">' + (DE ? "3 Tokens (GPT-2)" : "3 tokens (GPT-2)") + '</span></div>' +
        '<p class="ls-gt-consequence"><b>' + (DE ? "Deshalb" : "Therefore,") + '</b> ' + (DE ? "kann das LLM die drei „r“ in <b>strawberry</b> nicht zuverlässig zählen. Es sieht keine Buchstaben, sondern nur Richtungen. Auch bei den einzelnen Tokens <b>st</b>, <b>raw</b> und <b>berry</b> sieht es nicht, aus welchen Zeichen sie bestehen; es sieht nur ihren Vektor." : "the LLM cannot reliably count the three “r”s in <b>strawberry</b>. It sees no letters, only directions. Even for the individual tokens <b>st</b>, <b>raw</b>, and <b>berry</b>, it does not see which characters they consist of; it sees only their vector.") + '</p>' +

      '</div>';
    root.appendChild(el);

    var canvas = el.querySelector(".ls-gt-vector");
    var ctx = canvas.getContext("2d");
    var size = null;
    var angle = 0;
    var raf = 0;
    var hovered = -1;
    var hoverHold = false;
    var hoverTimer = 0;
    var clickPaused = false;
    var speed = 1;
    var dragYaw = 0;
    var dragPitch = 0;
    var dragging = false;
    var dragMoved = false;
    var lastX = 0;
    var lastY = 0;
    var hitPoints = [];
    var labels = [
      "st", "raw", "berry", "What", "does", "the", "string", "_SolidGoldMagikarp",
      "refer", "to", "?", "dog", "king", "queen", "cat", "run",
      "red", "blue", "house", "car", "apple", "Paris", "London", "music",
      "light", "dark", "one", "two", "three", "four", "five", "six"
    ];
    var GLITCH = 7;
    var seed = 20261129;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function norm(v) {
      var l = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1;
      return { x: v.x / l, y: v.y / l, z: v.z / l };
    }
    function cross(a, b) {
      return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
    }
    var capCenter = norm({ x: 0.38, y: -0.12, z: 0.92 });
    var helper = Math.abs(capCenter.z) > 0.9 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
    var capA = norm(cross(helper, capCenter));
    var capB = cross(capCenter, capA);
    var capCos = 1 / 3;
    var dirs = [];
    for (var i = 0; i < labels.length; i++) {
      var cosPhi = 1 - rnd() * (1 - capCos);
      var sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      var az = rnd() * Math.PI * 2;
      var v = {
        x: capCenter.x * cosPhi + (capA.x * Math.cos(az) + capB.x * Math.sin(az)) * sinPhi,
        y: capCenter.y * cosPhi + (capA.y * Math.cos(az) + capB.y * Math.sin(az)) * sinPhi,
        z: capCenter.z * cosPhi + (capA.z * Math.cos(az) + capB.z * Math.sin(az)) * sinPhi
      };
      // Slightly anisotropic: stretch one axis, compress another, then return to the sphere.
      dirs.push(norm({ x: v.x * 1.32, y: v.y * 0.78, z: v.z * 1.06 }));
    }
    // Keep the gold direction a little away from the densest part of the cluster.
    dirs[GLITCH] = norm({ x: 0.12, y: 0.34, z: 0.93 });

    function project(v, cx, cy, scale) {
      var yaw = angle + 0.72 + dragYaw, pitch = -0.28 + dragPitch;
      var x1 = v.x * Math.cos(yaw) - v.z * Math.sin(yaw);
      var z1 = v.x * Math.sin(yaw) + v.z * Math.cos(yaw);
      var y1 = v.y * Math.cos(pitch) - z1 * Math.sin(pitch);
      var z2 = v.y * Math.sin(pitch) + z1 * Math.cos(pitch);
      var depth = 1 / (1 + 0.16 * z2);
      return { x: cx + x1 * scale * depth, y: cy - y1 * scale * depth, z: z2 };
    }

    function arrow(c, x1, y1, x2, y2, color, width, head) {
      c.save();
      c.strokeStyle = color;
      c.fillStyle = color;
      c.lineWidth = width;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      var a = Math.atan2(y2 - y1, x2 - x1);
      c.beginPath();
      c.moveTo(x2, y2);
      c.lineTo(x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5));
      c.lineTo(x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5));
      c.closePath(); c.fill();
      c.restore();
    }

    function draw() {
      if (!size) return;
      var C = api.colors();
      var w = size.w, h = size.h;
      ctx.clearRect(0, 0, w, h);
      var cx = w * 0.5, cy = h * 0.52, scale = Math.min(w, h) * 0.32;
      ctx.save();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, scale, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, scale, scale * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - scale, cy); ctx.lineTo(cx + scale, cy); ctx.stroke();

      hitPoints = [];
      var projected = dirs.map(function (d, idx) { return { p: project(d, cx, cy, scale), i: idx }; });
      projected.sort(function (a, b) { return a.p.z - b.p.z; });
      projected.forEach(function (item) {
        var p = item.p, glitch = item.i === GLITCH, hot = item.i === hovered;
        if (!glitch && !hot) {
          ctx.globalAlpha = 0.34;
          ctx.strokeStyle = C.blue;
          ctx.fillStyle = C.blue;
          ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        }
        hitPoints.push({ x: p.x, y: p.y, i: item.i, label: labels[item.i], r: item.i === GLITCH ? 22 : 12 });
      });
      var gp = project(dirs[GLITCH], cx, cy, scale);
      arrow(ctx, cx, cy, gp.x, gp.y, C.gold, 2.4, 8);
      ctx.beginPath(); ctx.arc(gp.x, gp.y, 4.2, 0, Math.PI * 2); ctx.fillStyle = C.gold; ctx.fill();
      ctx.beginPath(); ctx.arc(gp.x, gp.y, 8.5, 0, Math.PI * 2); ctx.strokeStyle = C.paper; ctx.lineWidth = 1.4; ctx.stroke();
      if (hovered >= 0) {
        var hp = hitPoints.filter(function (p) { return p.i === hovered; })[0];
        if (hp && hovered !== GLITCH) {
          arrow(ctx, cx, cy, hp.x, hp.y, C.green, 2, 7);
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 3.4, 0, Math.PI * 2); ctx.fillStyle = C.green; ctx.fill();
        }
      }
      ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fillStyle = C.petrol; ctx.fill();

      ctx.fillStyle = C.muted;
      ctx.font = '600 8px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("0, 0, 0", cx + 7, cy + 12);
      ctx.fillStyle = C.muted;
      ctx.font = '600 7.5px "Open Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(DE ? "jede Richtung = ein Token" : "each direction = a token", w - 8, h - 7);
      ctx.restore();
    }

    function frame() {
      var target = (dragging || clickPaused || hoverHold || hovered >= 0) ? 0 : 1;
      if (target === 0) speed = 0;
      else speed += (1 - speed) * 0.035;
      angle += 0.008 * speed;
      draw();
      raf = requestAnimationFrame(frame);
    }

    function findHit(x, y) {
      var best = -1, bd = 12;
      hitPoints.forEach(function (p) {
        var d = Math.hypot(p.x - x, p.y - y);
        var radius = p.r || 12;
        if (d < radius && (best < 0 || d < bd)) { bd = d; best = p.i; }
      });
      return best;
    }

    var tip = core.canvasTip(canvas, function (x, y) {
      var hit = findHit(x, y);
      if (hit < 0) return "";
      return (DE ? "Token: " : "Token: ") + labels[hit];
    });
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("pointermove", function (e) {
      if (dragging) {
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 2) dragMoved = true;
        dragYaw += dx * 0.011;
        dragPitch = Math.max(-1.1, Math.min(1.1, dragPitch + dy * 0.009));
        lastX = e.clientX;
        lastY = e.clientY;
        hovered = -1;
        if (tip) tip.hide();
        return;
      }
      var r = canvas.getBoundingClientRect();
      var hit = findHit(e.clientX - r.left, e.clientY - r.top);
      hovered = hit;
      if (hit >= 0) {
        if (!hoverTimer && !hoverHold) {
          hoverTimer = setTimeout(function () { hoverHold = true; hoverTimer = 0; }, 300);
        }
      } else {
        if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = 0; }
      }
      canvas.style.cursor = hit >= 0 ? "help" : "";
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      if (canvas.releasePointerCapture && e && e.pointerId != null) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      canvas.style.cursor = "";
      if (!dragMoved) {
        clickPaused = true;
        speed = 0;
      }
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", function () {
      hovered = -1;
      hoverHold = false;
      clickPaused = false;
      dragging = false;
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = 0; }
      canvas.style.cursor = "";
    });

    function resize() {
      size = api.fit(canvas, canvas.parentNode);
      draw();
    }

    function onTheme() { draw(); }
    window.addEventListener("tm:theme", onTheme);
    window.addEventListener("resize", resize);
    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(resize);
      ro.observe(canvas.parentNode);
    }
    resize();
    raf = requestAnimationFrame(frame);

    return {
      update: function () {},
      resize: resize,
      pause: function () { if (raf) cancelAnimationFrame(raf); raf = 0; },
      resume: function () { if (!raf) { raf = requestAnimationFrame(frame); } },
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = 0; }
        window.removeEventListener("tm:theme", onTheme);
        window.removeEventListener("resize", resize);
        if (ro) ro.disconnect();
        if (tip && tip.destroy) tip.destroy();
        el.remove();
      }
    };
  }

  core.register("glitchtokens", glitchScene);
})();
