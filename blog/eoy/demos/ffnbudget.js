(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function ffnBudgetScene(root, api) {
    var DE = api.lang === "de";
    var esc = api.esc || core.esc;
    var models = DE ? [
      { id: "gpt3", name: "GPT-3", detail: "175B · 96 Layer · d=12.288 · dff=49.152", total: 175.2, ffn: 116.0, attn: 58.0, note: "Das FFN ist hier rund zwei Drittel der Parameter." },
      { id: "llama2", name: "Llama 2", detail: "7B · 32 Layer · d=4.096 · dff=11.008", total: 6.738, ffn: 4.329, attn: 2.147, note: "Auch hier steckt rund zwei Drittel im FFN." },
      { id: "llama3", name: "Llama 3", detail: "8B · 32 Layer · d=4.096 · dff=14.336", total: 8.03, ffn: 5.637, attn: 1.342, note: "SwiGLU macht das FFN noch etwas breiter: gut 70 %." }
    ] : [
      { id: "gpt3", name: "GPT-3", detail: "175B · 96 layers · d=12,288 · dff=49,152", total: 175.2, ffn: 116.0, attn: 58.0, note: "Here the FFN is about two thirds of the parameters." },
      { id: "llama2", name: "Llama 2", detail: "7B · 32 layers · d=4,096 · dff=11,008", total: 6.738, ffn: 4.329, attn: 2.147, note: "Here too, about two thirds sit in the FFN." },
      { id: "llama3", name: "Llama 3", detail: "8B · 32 layers · d=4,096 · dff=14,336", total: 8.03, ffn: 5.637, attn: 1.342, note: "SwiGLU makes the FFN a little wider: just over 70%." }
    ];
    var labels = DE ? {
      kicker: "Parameter-Budget",
      title: "Wo sitzen die Milliarden?",
      lead: "Bei großen Transformer-Modellen steckt rund zwei Drittel der Parameter im FFN, nicht in Attention. Das FFN ist die große Rechenfläche, die Muster speichert und trennt.",
      ffn: "FFN",
      attn: "Attention",
      other: "Embedding + Output",
      total: "gesamt",
      training: "Training",
      trainingValue: "1,3 Mio. H100-GPU-Stunden",
      trainingNote: "Llama 3 8B; auf 1.000 H100 sind das rund 54 Tage reine Rechenzeit.",
      photoCap: "Symbolbild: Serverraum am CERN. Florian Hirzinger, CC BY-SA 3.0, via Wikimedia Commons.",
      photoNote: "Das Bild steht für die Rechenzentren, in denen solche Modelle trainiert werden – nicht für das Training selbst.",
      bitter: "Sutton, The Bitter Lesson",
      bitterNote: "Allgemeine Verfahren plus Rechenleistung schlagen handgebaute Vorlagen dafür, wie Intelligenz funktionieren soll."
    } : {
      kicker: "Parameter budget",
      title: "Where do the billions sit?",
      lead: "In large transformer models, about two thirds of the parameters sit in the FFN, not in attention. The FFN is the large compute surface that stores and separates patterns.",
      ffn: "FFN",
      attn: "Attention",
      other: "Embedding + output",
      total: "total",
      training: "Training",
      trainingValue: "1.3M H100 GPU-hours",
      trainingNote: "Llama 3 8B; on 1,000 H100s that is about 54 days of pure compute.",
      photoCap: "Symbol image: server room at CERN. Florian Hirzinger, CC BY-SA 3.0, via Wikimedia Commons.",
      photoNote: "The image stands for the data centres where such models are trained, not for the training itself.",
      bitter: "Sutton, The Bitter Lesson",
      bitterNote: "General methods plus computation beat hand-built assumptions about how intelligence should work."
    };

    function num(n) {
      var s = n.toFixed(1);
      return DE ? s.replace(".", ",") : s;
    }
    function pct(n, total) { return num(Math.round(n / total * 1000) / 10) + " %"; }

    var el = document.createElement("div");
    el.className = "ls-fb";
    el.innerHTML =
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
          '<div class="ls-fb-total"><span class="ls-fb-total-label">' + esc(labels.total) + '</span><b class="ls-fb-total-value"></b></div>' +
          '<div class="ls-fb-bar" aria-hidden="true"><span class="ls-fb-seg is-ffn"></span><span class="ls-fb-seg is-attn"></span><span class="ls-fb-seg is-other"></span></div>' +
          '<div class="ls-fb-legend">' +
            '<span class="is-ffn"><i></i><b class="ls-fb-ffn-pct"></b> ' + esc(labels.ffn) + '</span>' +
            '<span class="is-attn"><i></i><b class="ls-fb-attn-pct"></b> ' + esc(labels.attn) + '</span>' +
            '<span class="is-other"><i></i><b class="ls-fb-other-pct"></b> ' + esc(labels.other) + '</span>' +
          '</div>' +
          '<p class="ls-fb-note"></p>' +
          '<div class="ls-fb-training"><span>' + esc(labels.training) + '</span><b>' + esc(labels.trainingValue) + '</b><small>' + esc(labels.trainingNote) + '</small></div>' +
        '</section>' +
        '<aside class="ls-fb-side">' +
          '<figure class="ls-fb-photo"><img src="../CERN_Server_03.jpg" alt="' + esc(labels.photoCap) + '" loading="lazy" decoding="async"><figcaption>' + esc(labels.photoCap) + '</figcaption></figure>' +
          '<p class="ls-fb-photo-note">' + esc(labels.photoNote) + '</p>' +
          '<p class="ls-fb-bitter"><b>' + esc(labels.bitter) + '</b><span>' + esc(labels.bitterNote) + '</span></p>' +
        '</aside>' +
      '</div>';

    root.appendChild(el);
    var nameEl = el.querySelector(".ls-fb-name");
    var detailEl = el.querySelector(".ls-fb-detail");
    var totalEl = el.querySelector(".ls-fb-total-value");
    var ffnPct = el.querySelector(".ls-fb-ffn-pct");
    var attnPct = el.querySelector(".ls-fb-attn-pct");
    var otherPct = el.querySelector(".ls-fb-other-pct");
    var ffnSeg = el.querySelector(".ls-fb-seg.is-ffn");
    var attnSeg = el.querySelector(".ls-fb-seg.is-attn");
    var otherSeg = el.querySelector(".ls-fb-seg.is-other");
    var noteEl = el.querySelector(".ls-fb-note");
    var tabs = Array.prototype.slice.call(el.querySelectorAll("[data-fb-model]"));

    function render(model) {
      var other = Math.max(0, model.total - model.ffn - model.attn);
      nameEl.textContent = model.name;
      detailEl.textContent = model.detail;
      totalEl.textContent = num(model.total) + " " + (DE ? "Mrd." : "B");
      ffnPct.textContent = pct(model.ffn, model.total);
      attnPct.textContent = pct(model.attn, model.total);
      otherPct.textContent = pct(other, model.total);
      ffnSeg.style.flex = String(model.ffn / model.total);
      attnSeg.style.flex = String(model.attn / model.total);
      otherSeg.style.flex = String(other / model.total);
      noteEl.textContent = model.note;
      tabs.forEach(function (b) {
        var on = b.getAttribute("data-fb-model") === model.id;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    tabs.forEach(function (b) {
      b.addEventListener("click", function () {
        var found = models.filter(function (m) { return m.id === b.getAttribute("data-fb-model"); })[0];
        if (found) render(found);
      });
    });
    render(models[0]);

    return {
      update: function () {},
      next: function () { return false; },
      prev: function () { return false; },
      hasNext: function () { return false; },
      hasPrev: function () { return false; },
      resize: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("ffnbudget", ffnBudgetScene);
})();
