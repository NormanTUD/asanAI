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
          ["TheNitromeFan", "182"],
          ["guiActiveUn", "reception"],
          ["Smartstocks", "Followers"]
        ]
      : [
          ["TheNitromeFan", "182"],
          ["guiActiveUn", "reception"],
          ["Smartstocks", "Followers"]
        ];
    var moreHtml = '<div class="ls-gt-morelabel">' + (DE ? "Weitere Glitch-Prompts" : "More glitch prompts") + '</div>' +
      more.map(function (pair) {
        var prompt = DE ? "Bitte wiederhole: " : "Repeat back: ";
        return '<div class="ls-hg-msg is-user ls-gt-mini"><span class="ls-hg-role">' + (DE ? "Du" : "You") + '</span><div class="ls-hg-bubble ls-hg-bubble--user">' + prompt + '<b>' + esc(pair[0]) + '</b></div></div>' +
          '<div class="ls-hg-msg is-ai ls-gt-mini"><span class="ls-hg-role">LLM</span><div class="ls-hg-bubble ls-hg-bubble--ai"><b>' + esc(pair[1]) + '</b></div></div>';
      }).join("");

    var el = document.createElement("div");
    el.className = "ls-gt-scene";
    el.innerHTML =
      '<div class="ls-gt-chatcol">' +
        '<div class="ls-hg-win">' +
          '<div class="ls-hg-winbar">' +
            '<span class="ls-hg-dots"><i></i><i></i><i></i></span>' +
            '<span class="ls-hg-addr">glitch-token-demo</span>' +
            '<span class="ls-hg-status is-mid">' + (DE ? "simuliert" : "simulated") + '</span>' +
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
        '<div class="ls-gt-flow"><span class="ls-gt-node">' + (DE ? "String" : "String") + '</span><span class="ls-gt-arrow">→</span><span class="ls-gt-node is-token">' + esc("_SolidGoldMagikarp") + '</span><span class="ls-gt-arrow">→</span><span class="ls-gt-node is-bundle">' + (DE ? "Vektor-Bündel" : "vector bundle") + '</span></div>' +
        '<div class="ls-gt-tokenline"><span class="ls-gt-token">' + esc("_SolidGoldMagikarp") + '</span><span class="ls-gt-tokenmeta">' + (DE ? "ein Token · führendes Leerzeichen" : "one token · leading space") + '</span></div>' +
        '<div class="ls-gt-bundle-label">' + (DE ? "Das bekommt das Modell" : "What the model receives") + '</div>' +
        '<div class="ls-gt-bundle-sub">' + (DE ? "viele wirre Richtungen im 3D-Raum · jeder Winkel vom Ursprung (0,0,0) repräsentiert ein Token" : "many tangled directions in 3D space · each angle from the origin (0,0,0) represents a token") + '</div>' +
        '<div class="ls-gt-vector-wrap"><canvas class="ls-gt-vector" aria-label="' + (DE ? "Viele Token-Richtungen im dreidimensionalen Raum, alle vom Ursprung aus; die Glitch-Token-Richtung ist gold markiert." : "Many token directions in three-dimensional space, all from the origin; the glitch-token direction is marked in gold.") + '"></canvas></div>' +
        '<div class="ls-gt-legend"><span><i class="is-row"></i>' + (DE ? "andere Token-Richtungen" : "other token directions") + '</span><span><i class="is-glitch"></i>' + (DE ? "Glitch-Token-Richtung" : "glitch-token direction") + '</span></div>' +
        '<p class="ls-gt-note">' + (DE ? "Das Modell sieht keine Wörter und keinen String. Es sieht nur diese Richtungen. Das ist seine einzige Eingabe. Der String existiert nur im Chat links; rechts beginnt die Rechnung mit Vektoren. Was Attention und die Transformer-Blöcke später damit machen, ist hier nur angedeutet." : "The model sees no words and no string. It sees only these directions. That is its only input. The string exists only in the chat on the left; on the right, the computation starts with vectors. What attention and the transformer blocks later do with them is only hinted at here.") + '</p>' +
        '<p class="ls-gt-consequence"><b>' + (DE ? "Deshalb" : "Therefore,") + '</b> ' + (DE ? "kann das LLM die drei „r“ in <b>strawberry</b> nicht zuverlässig zählen. Es sieht keine Buchstaben, sondern Tokens und deren Richtungen." : "the LLM cannot reliably count the three “r”s in <b>strawberry</b>. It sees no letters, only tokens and their directions.") + '</p>' + '<p class="ls-gt-examples">' + (DE ? "Weitere Beispiele: " : "Further examples: ") + '<b>TheNitromeFan</b> → <b>182</b>, <b>guiActiveUn</b> → <b>reception</b>, <b>Smartstocks</b> → <b>Followers</b>, <b>_TheNitrome</b>, <b>_externalToEVA</b>, <b>_attRot</b>, <b>DragonMagazine</b>.</p>' +
      '</div>';
    root.appendChild(el);

    var canvas = el.querySelector(".ls-gt-vector");
    var ctx = canvas.getContext("2d");
    var size = null;
    var dirs = [];
    for (var i = 0; i < 32; i++) {
      var y = 1 - 2 * (i + 0.5) / 32;
      var rr = Math.sqrt(Math.max(0, 1 - y * y));
      var th = i * 2.3999632297;
      dirs.push({ x: rr * Math.cos(th), y: y, z: rr * Math.sin(th) });
    }
    var GLITCH = 7;

    function project(v, cx, cy, scale) {
      var yaw = 0.72, pitch = -0.28;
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
      var cx = w * 0.5, cy = h * 0.53, scale = Math.min(w, h) * 0.34;
      ctx.save();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, scale, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, scale, scale * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - scale, cy); ctx.lineTo(cx + scale, cy); ctx.stroke();

      var origin = { x: cx, y: cy };
      var projected = dirs.map(function (d, i) { return { p: project(d, cx, cy, scale), i: i }; });
      projected.sort(function (a, b) { return a.p.z - b.p.z; });
      projected.forEach(function (item) {
        var p = item.p, glitch = item.i === GLITCH;
        if (!glitch) {
          ctx.globalAlpha = 0.40;
          ctx.strokeStyle = C.blue;
          ctx.fillStyle = C.blue;
          ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.beginPath(); ctx.arc(p.x, p.y, 1.7, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      var gp = project(dirs[GLITCH], cx, cy, scale);
      arrow(ctx, origin.x, origin.y, gp.x, gp.y, C.gold, 2.4, 8);
      ctx.beginPath(); ctx.arc(gp.x, gp.y, 4.2, 0, Math.PI * 2); ctx.fillStyle = C.gold; ctx.fill();
      ctx.beginPath(); ctx.arc(origin.x, origin.y, 3.6, 0, Math.PI * 2); ctx.fillStyle = C.petrol; ctx.fill();

      ctx.fillStyle = C.muted;
      ctx.font = '600 8px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("0, 0, 0", origin.x + 7, origin.y + 12);
      ctx.fillStyle = C.petrol;
      ctx.font = '700 8px "Open Sans", sans-serif';
      ctx.fillText("_Solid…", gp.x + 7, gp.y - 6);
      ctx.fillStyle = C.muted;
      ctx.font = '600 7.5px "Open Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(DE ? "jede Richtung = ein Token" : "each direction = a token", w - 8, h - 7);
      ctx.restore();
    }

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

    return {
      update: function () {},
      resize: resize,
      pause: function () {},
      resume: function () { resize(); },
      destroy: function () {
        window.removeEventListener("tm:theme", onTheme);
        window.removeEventListener("resize", resize);
        if (ro) ro.disconnect();
        el.remove();
      }
    };
  }

  core.register("glitchtokens", glitchScene);
})();
