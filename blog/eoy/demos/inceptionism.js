(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  if (!document.getElementById("ls-inc-style")) {
    var style = document.createElement("style");
    style.id = "ls-inc-style";
    style.textContent =
      ".ls-inc-scene{height:100%;min-height:0;display:grid;align-items:stretch;padding:6px 4px 2px;overflow:auto}" +
      ".ls-inc-frame{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(160px,.75fr);gap:12px;min-height:0}" +
      ".ls-inc-figure{margin:0;display:flex;flex-direction:column;min-height:0;padding:8px;border:1px solid var(--ls-line-strong);background:var(--ls-paper-2);box-shadow:0 10px 26px rgba(0,20,30,.07)}" +
      ".ls-inc-imgwrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#fff}" +
      ".ls-inc-img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}" +
      ".ls-inc-cap{margin-top:6px;font:var(--ls-fs-micro)/1.4 'Open Sans',sans-serif;color:var(--ls-muted)}" +
      ".ls-inc-cap a{color:var(--ls-petrol);text-decoration:underline;text-underline-offset:2px}" +
      ".ls-inc-side{display:flex;flex-direction:column;justify-content:center;gap:4px;padding:12px;border:1px solid var(--ls-line);background:var(--ls-paper-2)}" +
      ".ls-inc-kicker{font:700 var(--ls-fs-micro)/1.2 'Open Sans',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ls-muted)}" +
      ".ls-inc-ask,.ls-inc-got{font:700 clamp(15px,1.5vw,20px)/1.25 'Barlow','Open Sans',sans-serif;color:var(--ls-ink)}" +
      ".ls-inc-got{color:var(--ls-petrol)}" +
      ".ls-inc-arrow{font:400 20px/1 'Open Sans',sans-serif;color:var(--ls-muted);margin:2px 0 8px}" +
      ".ls-inc-note{margin:10px 0 0;font:400 var(--ls-fs-ui)/1.5 'Open Sans',sans-serif;color:var(--ls-muted);border-left:3px solid var(--ls-petrol);padding-left:9px}" +
      "@media(max-width:680px){.ls-inc-scene{padding:2px 0 0}.ls-inc-frame{grid-template-columns:1fr;gap:8px}.ls-inc-figure{padding:6px}.ls-inc-side{padding:10px}.ls-inc-imgwrap{min-height:180px}}";
    document.head.appendChild(style);
  }

  function inceptionismScene(root, api) {
    var DE = api.lang === "de";
    var esc = api.esc || core.esc;
    function L(de, en) { return DE ? de : en; }

    var el = document.createElement("div");
    el.className = "ls-inc-scene";
    var imgSrc = api.asset ? api.asset("inceptionism_dumbbells.png") : "inceptionism_dumbbells.png";
    var source = "https://research.google/blog/inceptionism-going-deeper-into-neural-networks/";
    var alt = L(
      "Deep-Dream-Bild einer Hantel, die von einem Gewichtheberarm gehalten wird",
      "Deep Dream image of a dumbbell held by a weightlifter's arm"
    );

    el.innerHTML =
      '<div class="ls-inc-frame">' +
        '<figure class="ls-inc-figure" data-tip="' + esc(L("Gefragt war eine Hantel; das Netz ergänzte den Arm aus seinen Trainingsdaten.", "The network was asked for a dumbbell; it added the arm from its training data.")) + '">' +
          '<div class="ls-inc-imgwrap">' +
            '<img class="ls-inc-img" src="' + esc(imgSrc) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" data-tip="' + esc(alt) + '">' +
          '</div>' +
          '<figcaption class="ls-inc-cap">' + L("Hantel mit Arm aus dem Originalessay.", "Dumbbell with an arm from the original essay.") +
            ' <a href="' + source + '" target="_blank" rel="noopener">Mordvintsev, Olah &amp; Tyka, Inceptionism</a>, CC BY 4.0.</figcaption>' +
        '</figure>' +
        '<aside class="ls-inc-side">' +
          '<span class="ls-inc-kicker">' + L("Gefragt", "Asked for") + '</span>' +
          '<b class="ls-inc-ask">' + L("eine Hantel", "a dumbbell") + '</b>' +
          '<span class="ls-inc-arrow" aria-hidden="true">→</span>' +
          '<span class="ls-inc-kicker">' + L("Gezeigt", "Shown") + '</span>' +
          '<b class="ls-inc-got">' + L("eine Hantel mit Arm", "a dumbbell with an arm") + '</b>' +
          '<p class="ls-inc-note">' + L("Für dieses Netz gehört der Arm zur Hantel: In den Trainingsbildern hob fast immer ein Mensch die Hantel.", "For this network the arm belongs to the dumbbell: in the training images a person almost always lifted it.") + '</p>' +
        '</aside>' +
      '</div>';
    root.appendChild(el);

    return {
      update: function () {},
      resize: function () {},
      destroy: function () { if (el.parentNode) el.parentNode.removeChild(el); }
    };
  }

  core.register("inceptionism", inceptionismScene);
})();
