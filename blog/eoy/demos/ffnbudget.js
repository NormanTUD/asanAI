(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function ffnBudgetScene(root, api) {
    var DE = api.lang === "de";
    var esc = api.esc || core.esc;
    var models = DE ? [
      { id: "gpt3", name: "GPT-3", detail: "175B · 96 Layer · d=12.288 · dff=49.152", total: 175.2, ffn: 116.0, attn: 58.0, train: "3,15 × 10²³ FLOPs", trainNote: "6 × 175 Mrd. Parameter × 300 Mrd. Tokens; das ist die reine Rechenmenge.", note: "Rund zwei Drittel der Parameter sitzen im FFN." },
      { id: "llama2", name: "Llama 2", detail: "7B · 32 Layer · d=4.096 · dff=11.008", total: 6.738, ffn: 4.329, attn: 2.147, train: "184.320 A100-GPU-Stunden", trainNote: "Meta-Angabe für Llama 2 7B; auf 1.000 A100 sind das rund 7,7 Tage.", note: "Auch hier: rund zwei Drittel FFN, rund ein Drittel Attention." },
      { id: "llama3", name: "Llama 3", detail: "8B · 32 Layer · d=4.096 · dff=14.336", total: 8.03, ffn: 5.637, attn: 1.342, train: "1,3 Mio. H100-GPU-Stunden", trainNote: "Meta-Angabe für Llama 3 8B; auf 1.000 H100 sind das rund 54 Tage.", note: "SwiGLU macht das FFN noch breiter: gut 70 %." }
    ] : [
      { id: "gpt3", name: "GPT-3", detail: "175B · 96 layers · d=12,288 · dff=49,152", total: 175.2, ffn: 116.0, attn: 58.0, train: "3.15 × 10²³ FLOPs", trainNote: "6 × 175B parameters × 300B tokens; that is the raw compute.", note: "About two thirds of the parameters sit in the FFN." },
      { id: "llama2", name: "Llama 2", detail: "7B · 32 layers · d=4,096 · dff=11,008", total: 6.738, ffn: 4.329, attn: 2.147, train: "184,320 A100 GPU-hours", trainNote: "Meta figure for Llama 2 7B; on 1,000 A100s that is about 7.7 days.", note: "Here too: about two thirds FFN, about one third attention." },
      { id: "llama3", name: "Llama 3", detail: "8B · 32 layers · d=4,096 · dff=14,336", total: 8.03, ffn: 5.637, attn: 1.342, train: "1.3M H100 GPU-hours", trainNote: "Meta figure for Llama 3 8B; on 1,000 H100s that is about 54 days.", note: "SwiGLU makes the FFN a little wider: just over 70%." }
    ];
    var labels = DE ? {
      kicker: "Parameter-Budget",
      title: "Wo sitzen die Milliarden?",
      lead: "Das ist die rohe Rechenleistung, die Sutton meint: nicht mehr handgebaute Regeln, sondern allgemeine Verfahren plus Compute, die die Muster selbst finden.",
      quote: "The biggest lesson that can be read from 70 years of AI research is that general methods that leverage computation are ultimately the most effective, and by a large margin […] We have to learn the bitter lesson that building in how we think we think does not work in the long run.",
      quoteBy: "Richard Sutton, The Bitter Lesson (2019)",
      joke: "Die scherzhafte Variante von Frederick Jelinek (1988): <i>“Every time I fire a linguist, the performance of the speech recognizer goes up.”</i>",
      hoverDefault: "Fahre über einen farbigen Ring: Dann siehst du Modell, genaue Zahl und Anteil.",
      ffn: "FFN",
      attn: "Attention",
      other: "Embedding + Output",
      total: "gesamt",
      training: "Training",
      photoCap: "Symbolbild: Serverraum am CERN. Florian Hirzinger, CC BY-SA 3.0, via Wikimedia Commons.",
      photoNote: "Nur ein Symbolbild für ein Rechenzentrum – nicht das Training selbst.",
      bitter: "Sutton, The Bitter Lesson",
      bitterNote: "Allgemeine Verfahren plus Rechenleistung schlagen handgebaute Vorlagen dafür, wie Intelligenz funktionieren soll."
    } : {
      kicker: "Parameter budget",
      title: "Where do the billions sit?",
      lead: "This is the raw compute Sutton means: not more hand-built rules, but general methods plus compute that find the patterns themselves.",
      quote: "The biggest lesson that can be read from 70 years of AI research is that general methods that leverage computation are ultimately the most effective, and by a large margin […] We have to learn the bitter lesson that building in how we think we think does not work in the long run.",
      quoteBy: "Richard Sutton, The Bitter Lesson (2019)",
      joke: "Frederick Jelinek's joking version (1988): <i>“Every time I fire a linguist, the performance of the speech recognizer goes up.”</i>",
      hoverDefault: "Hover a coloured ring to see the model, exact number, and share.",
      ffn: "FFN",
      attn: "Attention",
      other: "Embedding + output",
      total: "total",
      training: "Training",
      photoCap: "Symbol image: server room at CERN. Florian Hirzinger, CC BY-SA 3.0, via Wikimedia Commons.",
      photoNote: "Only a symbol for a data centre – not the training itself.",
      bitter: "Sutton, The Bitter Lesson",
      bitterNote: "General methods plus computation beat hand-built assumptions about how intelligence should work."
    };

    function num(n) {
      var s = n.toFixed(1);
      return DE ? s.replace(".", ",") : s;
    }
    function pct(n, total) { return num(Math.round(n / total * 1000) / 10) + " %"; }
    function mr(n) { return num(n) + " " + (DE ? "Mrd." : "B"); }

    var el = document.createElement("div");
    el.className = "ls-fb";
    el.innerHTML =
      '<blockquote class="ls-fb-quote"><p>“' + esc(labels.quote) + '”</p><cite>' + esc(labels.quoteBy) + '</cite></blockquote>' +
      '<p class="ls-fb-joke">' + labels.joke + '</p>' +
      '<div class="ls-fb-head">' +
        '<span class="ls-fb-kicker">' + esc(labels.kicker) + '</span>' +
        '<b>' + esc(labels.title) + '</b>' +
        '<p>' + esc(labels.lead) + '</p>' +
      '</div>' +
      '<div class="ls-fb-tabs" role="tablist" aria-label="' + esc(labels.kicker) + '">' +
        models.map(function (m, i) {
          return '<button type="button" class="ls-fb-tab' + (i === 0 ? ' is-on' : '') + '" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '" data-fb-model="' + esc(m.id) + '">' + esc(m.name) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="ls-fb-body">' +
        '<section class="ls-fb-panel">' +
          '<div class="ls-fb-model"><b class="ls-fb-name"></b><span class="ls-fb-detail"></span></div>' +
          '<div class="ls-fb-chart-wrap">' +
            '<div class="ls-fb-chart"><svg class="ls-fb-svg" viewBox="0 0 200 200" role="img" aria-label="' + esc(labels.title) + '"><g class="ls-fb-rings"></g></svg><div class="ls-fb-center"><b class="ls-fb-total-value"></b><span>' + esc(labels.total) + '</span></div></div>' +
            '<p class="ls-fb-hover" aria-live="polite">' + esc(labels.hoverDefault) + '</p>' +
          '</div>' +
          '<div class="ls-fb-legend">' +
            '<span class="is-ffn"><i></i><b class="ls-fb-ffn"></b> ' + esc(labels.ffn) + '</span>' +
            '<span class="is-attn"><i></i><b class="ls-fb-attn"></b> ' + esc(labels.attn) + '</span>' +
            '<span class="is-other"><i></i><b class="ls-fb-other"></b> ' + esc(labels.other) + '</span>' +
          '</div>' +
          '<p class="ls-fb-note"></p>' +
          '<div class="ls-fb-training"><span>' + esc(labels.training) + '</span><b class="ls-fb-train-value"></b><small class="ls-fb-train-note"></small></div>' +
        '</section>' +
        '<aside class="ls-fb-side">' +
          '<figure class="ls-fb-photo"><img src="' + esc(api.asset ? api.asset("CERN_Server_03.jpg") : "CERN_Server_03.jpg") + '" alt="' + esc(labels.photoCap) + '" loading="lazy" decoding="async"><figcaption>' + esc(labels.photoCap) + '</figcaption></figure>' +
          '<p class="ls-fb-photo-note">' + esc(labels.photoNote) + '</p>' +
          '<p class="ls-fb-bitter"><b>' + esc(labels.bitter) + '</b><span>' + esc(labels.bitterNote) + '</span></p>' +
        '</aside>' +
      '</div>';

    root.appendChild(el);
    var nameEl = el.querySelector(".ls-fb-name");
    var detailEl = el.querySelector(".ls-fb-detail");
    var totalEl = el.querySelector(".ls-fb-total-value");
    var ffnEl = el.querySelector(".ls-fb-ffn");
    var attnEl = el.querySelector(".ls-fb-attn");
    var otherEl = el.querySelector(".ls-fb-other");
    var noteEl = el.querySelector(".ls-fb-note");
    var trainValue = el.querySelector(".ls-fb-train-value");
    var trainNote = el.querySelector(".ls-fb-train-note");
    var ringsEl = el.querySelector(".ls-fb-rings");
    var hoverEl = el.querySelector(".ls-fb-hover");
    var tabs = Array.prototype.slice.call(el.querySelectorAll("[data-fb-model]"));
    var index = 0;

    function arc(r, start, len, cls, width, kind, name, value, pctText, corePct, scope) {
      var C = 2 * Math.PI * r;
      var visible = Math.max(0, len * C - 2.5);
      return '<circle class="ls-fb-arc ' + cls + '" data-kind="' + esc(kind) + '" data-name="' + esc(name) + '" data-value="' + esc(value) + '" data-pct="' + esc(pctText) + '" data-core-pct="' + esc(corePct || "") + '" data-scope="' + esc(scope) + '" cx="100" cy="100" r="' + r + '" fill="none" stroke-width="' + width + '" stroke-dasharray="' + visible + ' ' + (C - visible) + '" stroke-dashoffset="' + (-start * C) + '" transform="rotate(-90 100 100)"/>';
    }
    function render(model) {
      var other = Math.max(0, model.total - model.ffn - model.attn);
      var coreTotal = model.ffn + model.attn;
      nameEl.textContent = model.name;
      detailEl.textContent = model.detail;
      totalEl.textContent = mr(model.total);
      ffnEl.textContent = mr(model.ffn) + " · " + pct(model.ffn, model.total);
      attnEl.textContent = mr(model.attn) + " · " + pct(model.attn, model.total);
      otherEl.textContent = mr(other) + " · " + pct(other, model.total);
      noteEl.textContent = model.note;
      trainValue.textContent = model.train;
      trainNote.textContent = model.trainNote;
      var ffnInner = model.ffn / coreTotal;
      ringsEl.classList.remove("has-hot");
      hoverEl.textContent = labels.hoverDefault;
      ringsEl.innerHTML =
        arc(78, 0, model.ffn / model.total, "is-ffn is-outer", 14, "ffn", labels.ffn, mr(model.ffn), pct(model.ffn, model.total), "", "total") +
        arc(78, model.ffn / model.total, model.attn / model.total, "is-attn is-outer", 14, "attn", labels.attn, mr(model.attn), pct(model.attn, model.total), "", "total") +
        arc(78, (model.ffn + model.attn) / model.total, other / model.total, "is-other is-outer", 14, "other", labels.other, mr(other), pct(other, model.total), "", "total") +
        arc(52, 0, ffnInner, "is-ffn is-inner", 18, "ffn", labels.ffn, mr(model.ffn), pct(model.ffn, model.total), pct(model.ffn, coreTotal), "core") +
        arc(52, ffnInner, 1 - ffnInner, "is-attn is-inner", 18, "attn", labels.attn, mr(model.attn), pct(model.attn, model.total), pct(model.attn, coreTotal), "core");
      tabs.forEach(function (b) {
        var on = b.getAttribute("data-fb-model") === model.id;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    function go(i) {
      index = Math.max(0, Math.min(models.length - 1, i));
      render(models[index]);
    }
    tabs.forEach(function (b) {
      b.addEventListener("click", function () {
        var found = models.map(function (m) { return m.id; }).indexOf(b.getAttribute("data-fb-model"));
        if (found >= 0) go(found);
      });
    });
    function hoverText(arcEl) {
      var name = arcEl.getAttribute("data-name");
      var scope = arcEl.getAttribute("data-scope");
      var value = arcEl.getAttribute("data-value");
      var pctText = arcEl.getAttribute("data-pct");
      var corePct = arcEl.getAttribute("data-core-pct");
      if (scope === "core") {
        return name + (DE ? " im Transformer-Kern: " : " in the transformer core: ") + value + " · " + corePct + (DE ? " des Kerns · " : " of the core · ") + pctText + (DE ? " des Gesamtmodells." : " of the total model.");
      }
      return name + (DE ? " im Gesamtmodell: " : " in the total model: ") + value + " · " + pctText + ".";
    }
    function hot(arcEl) {
      Array.prototype.forEach.call(ringsEl.querySelectorAll(".ls-fb-arc"), function (a) {
        a.classList.toggle("is-hot", a === arcEl);
      });
      ringsEl.classList.add("has-hot");
      hoverEl.textContent = hoverText(arcEl);
    }
    function clearHot() {
      Array.prototype.forEach.call(ringsEl.querySelectorAll(".ls-fb-arc"), function (a) { a.classList.remove("is-hot"); });
      ringsEl.classList.remove("has-hot");
      hoverEl.textContent = labels.hoverDefault;
    }
    ringsEl.addEventListener("pointerover", function (e) {
      var a = e.target && e.target.closest ? e.target.closest(".ls-fb-arc") : null;
      if (a) hot(a);
    });
    ringsEl.addEventListener("pointerout", function (e) {
      var a = e.target && e.target.closest ? e.target.closest(".ls-fb-arc") : null;
      if (a && (!e.relatedTarget || !a.contains(e.relatedTarget))) clearHot();
    });
    ringsEl.addEventListener("pointerleave", clearHot);
    render(models[0]);

    return {
      update: function () {},
      next: function () { if (index >= models.length - 1) return false; go(index + 1); return true; },
      prev: function () { if (index <= 0) return false; go(index - 1); return true; },
      hasNext: function () { return index < models.length - 1; },
      hasPrev: function () { return index > 0; },
      resize: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("ffnbudget", ffnBudgetScene);
})();
