(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function fxScene(root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-bs-fx ls-fx";
    var esc = core.esc;

    var INPUTS = {
      corpus: {
        label: DE ? "Vervollständigen" : "Complete",
        tag: "Pretraining",
        sub: DE ? "nächster Token" : "next token",
        size: DE ? "Milliarden Tokens" : "billions of tokens",
        prompt: DE ? "Paris ist die Hauptstadt und größte Stadt in " : "Paris is the capital and largest city of ",
        target: DE ? "Frankreich" : "France",
        note: DE ? "Das Modell sagt an jeder Stelle genau ein Wort voraus." : "The model predicts exactly one word at each position."
      },
      first: {
        label: DE ? "Frage → Antwort" : "Question → answer",
        tag: "Fine-tuning",
        sub: DE ? "Antwort" : "answer",
        size: DE ? "Tausende bis Millionen Beispiele" : "thousands to millions of examples",
        prompt: DE ? "Was ist die Hauptstadt von Frankreich?" : "What is the capital of France?",
        target: "Paris",
        note: DE ? "Die Frageform ist gelernt; die Antwort kommt aus dem Pretraining." : "The question form is learned; the answer comes from pretraining."
      },
      second: {
        label: DE ? "Frage → Antwort" : "Question → answer",
        tag: "Test",
        sub: DE ? "Testphase" : "test phase",
        size: DE ? "viele Testbeispiele" : "many test examples",
        prompt: DE ? "Was ist die Hauptstadt von Italien?" : "What is the capital of Italy?",
        target: "Rom",
        note: DE ? "Das Modell hat den Wikipedia-Artikel über Rom gelesen, aber nie die Frage „Was ist die Hauptstadt von Italien?“ gesehen. Aus Beispielen wie Frankreich hat es gelernt, wie man solche Fragen beantwortet." : "The model has read the Wikipedia article about Rome but has never seen the question “What is the capital of Italy?”. From examples such as France it learned how to answer questions like this.",
        test: true
      }
    };

    var FLOWS = DE ? {
      corpus: [["Frankreich", "17", "die"], ["<|endoftext|>", ".", "und"], ["<|endoftext|>", "die", "der"], ["<|endoftext|>"]],
      first: [["Paris", "17", "die"], ["<|endoftext|>", ".", "und"], ["<|endoftext|>"]],
      second: [["Rom", "17", "die"], ["<|endoftext|>", ".", "und"], ["<|endoftext|>"]]
    } : {
      corpus: [["France", "17", "the"], ["<|endoftext|>", ".", "and"], ["<|endoftext|>", "the", "a"], ["<|endoftext|>"]],
      first: [["Paris", "17", "the"], ["<|endoftext|>", ".", "and"], ["<|endoftext|>"]],
      second: [["Rome", "17", "the"], ["<|endoftext|>", ".", "and"], ["<|endoftext|>"]]
    };
    var LEVELS = {
      corpus: [[34, 33, 33], [44, 32, 24], [58, 27, 15], [74, 18, 8], [88, 9, 3], [97, 2, 1], [99.2, 0.5, 0.3]],
      first: [[34, 33, 33], [44, 32, 24], [58, 27, 15], [74, 18, 8], [88, 9, 3], [97, 2, 1], [99.2, 0.5, 0.3]],
      second: [[34, 33, 33], [44, 32, 24], [58, 27, 15], [74, 18, 8], [88, 9, 3], [97, 2, 1], [99.2, 0.5, 0.3]]
    };

    el.innerHTML =
      '<div class="ls-fx-hero" data-tip="' + (DE ? "Das Modell als Funktion: Text rein, Verteilung über das nächste Token raus." : "The model as a function: text in, distribution over the next token out.") + '">' +
        '<span class="ls-fx-kicker">' + (DE ? "Das Modell als Funktion" : "The model as a function") + '</span>' +
        '<h2>f<sub>θ</sub>(x) ' + (DE ? "lernt aus Daten" : "learns from data") + '</h2>' +
        '<p>' + (DE ? "Jedes Beispiel zieht die Gewichte ein kleines Stück; die Form bleibt gleich." : "Every example pulls the weights a little; the form stays the same.") + '</p>' +
      '</div>' +
      '<div class="ls-fx-stage">' +
        '<div class="ls-fx-inputs" role="group" aria-label="' + (DE ? "Beispiele" : "Examples") + '">' +
          '<button type="button" class="ls-fx-input is-on" data-fx-input="corpus" aria-label="' + INPUTS.corpus.label + '"><span class="ls-fx-input-label">' + INPUTS.corpus.label + '</span><b>' + INPUTS.corpus.tag + '</b><small>' + INPUTS.corpus.sub + '</small><small class="ls-fx-size-label">' + INPUTS.corpus.size + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="first" aria-label="' + INPUTS.first.label + '"><span class="ls-fx-input-label">' + INPUTS.first.label + '</span><b>' + INPUTS.first.tag + '</b><small>' + INPUTS.first.sub + '</small><small class="ls-fx-size-label">' + INPUTS.first.size + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="second" aria-label="' + INPUTS.second.label + '"><span class="ls-fx-input-label">' + INPUTS.second.label + '</span><b>' + INPUTS.second.tag + '</b><small>' + INPUTS.second.sub + '</small><small class="ls-fx-size-label">' + INPUTS.second.size + '</small></button>' +
        '</div>' +
        '<span class="ls-fx-link ls-fx-link--a" aria-hidden="true">→</span>' +
        '<div class="ls-fx-core" data-tip="' + (DE ? "Der Transformer mit dem echten Satz in fθ." : "The transformer with the real sentence inside fθ.") + '">' +
          '<span class="ls-fx-core-ring"></span>' +
          '<div class="ls-fx-core-node">' +
            '<span class="ls-fx-core-sentence">f<sub>θ</sub>(&quot;<span class="ls-fx-sentence"></span>&quot;)</span>' +
            '<span class="ls-fx-underbrace"><i></i><em class="ls-fx-underlabel"></em></span>' +
            '<div class="ls-fx-wiki" hidden><pre><code class="ls-fx-wiki-code"></code></pre><p class="ls-fx-wiki-note"></p></div>' +
          '</div>' +
        '</div>' +
        '<span class="ls-fx-link ls-fx-link--b" aria-hidden="true">→</span>' +
        '<div class="ls-fx-output" data-tip="' + (DE ? "Ausgabe: die Wahrscheinlichkeit des nächsten Tokens." : "Output: the probability of the next token.") + '">' +
          '<div class="ls-fx-output-head"><span>' + (DE ? "P(nächstes Token)" : "P(next token)") + '</span></div>' +
          '<div class="ls-bs-fx-cands"></div>' +
          '<div class="ls-fx-dataset" hidden><b class="ls-fx-dataset-title"></b><small class="ls-fx-dataset-note"></small></div>' +
        '</div>' +
      '</div>' +
      '<div class="ls-fx-loss" aria-label="' + (DE ? "Trainings-Loss" : "Training loss") + '"><div class="ls-fx-loss-top"><span>' + (DE ? "Trainings-Loss" : "Training loss") + '</span><svg viewBox="0 0 220 38" role="img"><polyline class="ls-fx-loss-line" points=""></polyline><g class="ls-fx-loss-points"></g><circle class="ls-fx-loss-dot" cx="0" cy="0" r="3"></circle></svg><b class="ls-fx-loss-val">2.70</b></div><p class="ls-fx-loss-desc">' + (DE ? "Der Graph zeigt, wie falsch das Modell liegt: je niedriger, desto besser." : "The graph shows how wrong the model is: lower is better.") + '</p></div>' +
      '<div class="ls-bs-fx-bar"><button type="button" class="ls-btn ls-bs-fx-nudge">' + (DE ? "Trainingsschritt" : "Training step") + '</button><span class="ls-bs-fx-readout" aria-live="polite"></span></div>';

    root.appendChild(el);
    var inputs = el.querySelectorAll("[data-fx-input]");
    var sentenceEl = el.querySelector(".ls-fx-sentence");
    var candsEl = el.querySelector(".ls-bs-fx-cands");
    var datasetEl = el.querySelector(".ls-fx-dataset");
    var datasetTitle = el.querySelector(".ls-fx-dataset-title");
    var datasetNote = el.querySelector(".ls-fx-dataset-note");
    var readout = el.querySelector(".ls-bs-fx-readout");
    var btn = el.querySelector(".ls-bs-fx-nudge");
    var lossLine = el.querySelector(".ls-fx-loss-line");
    var lossDot = el.querySelector(".ls-fx-loss-dot");
    var lossVal = el.querySelector(".ls-fx-loss-val");
    var lossDesc = el.querySelector(".ls-fx-loss-desc");
    var lossPoints = el.querySelector(".ls-fx-loss-points");
    var underlabel = el.querySelector(".ls-fx-underlabel");
    var wikiEl = el.querySelector(".ls-fx-wiki");
    var wikiCode = el.querySelector(".ls-fx-wiki-code");
    var wikiNote = el.querySelector(".ls-fx-wiki-note");
    var LOSS = [2.70, 2.12, 1.63, 1.18, 0.78, 0.46, 0.25];
    var WIKI = {
      de: '<span class="tok-tag">&lt;p&gt;</span>\n' +
        '  <span class="tok-tag">&lt;b&gt;</span>Paris<span class="tok-tag">&lt;/b&gt;</span>\n' +
        '  (deutsch: <span class="tok-tag">&lt;span</span> <span class="tok-attr">class</span>=<span class="tok-str">"IPA"</span><span class="tok-tag">&gt;</span>[paˈʁiːs]<span class="tok-tag">&lt;/span&gt;</span>;\n' +
        '  französisch: <span class="tok-tag">&lt;span</span> <span class="tok-attr">class</span>=<span class="tok-str">"IPA"</span><span class="tok-tag">&gt;</span>[paʁi]<span class="tok-tag">&lt;/span&gt;</span>)\n' +
        '  ist die <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Hauptstadt"</span><span class="tok-tag">&gt;</span>Hauptstadt<span class="tok-tag">&lt;/a&gt;</span>\n' +
        '  der <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Frankreich"</span><span class="tok-tag">&gt;</span>Französischen Republik<span class="tok-tag">&lt;/a&gt;</span>\n' +
        '  und Hauptort der Region <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Île-de-France"</span><span class="tok-tag">&gt;</span>Île-de-France<span class="tok-tag">&lt;/a&gt;</span>.\n' +
        '<span class="tok-tag">&lt;/p&gt;</span>',
      en: '<span class="tok-tag">&lt;p&gt;</span>\n' +
        '  <span class="tok-tag">&lt;b&gt;</span>Paris<span class="tok-tag">&lt;/b&gt;</span> is the\n' +
        '  <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Capital_city"</span><span class="tok-tag">&gt;</span>capital<span class="tok-tag">&lt;/a&gt;</span>\n' +
        '  and largest city of <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/France"</span><span class="tok-tag">&gt;</span>France<span class="tok-tag">&lt;/a&gt;</span>,\n' +
        '  with an estimated city population of 2.04 million in an area of\n' +
        '  105.4 km² (40.7 sq mi), as of January 2026, and a metropolitan\n' +
        '  population of 13.3 million (2023).\n' +
        '<span class="tok-tag">&lt;/p&gt;</span>'
    };
    var active = "corpus";
    var step = 0;
    var trainedStep = 0;
    var path = [];
    var flowStep = 0;
    var ended = false;
    var bars = [], pcts = [];

    function targetName() { return INPUTS[active].target; }
    function isTest() { return active === "second"; }
    function appendToken(text, token) {
      var base = text.replace(/\s*___\s*$/, "").replace(/\s+$/, "");
      if (token === "<|endoftext|>") return base + " <|endoftext|>";
      if (/^[.,!?;:]$/.test(token)) return base + token;
      return base + " " + token;
    }
    function resetText() {
      path = [];
      flowStep = 0;
      ended = false;
      step = 0;
      sentenceEl.textContent = INPUTS[active].prompt;
      renderCandidates();
      render();
      if (readout) readout.textContent = DE ? "Satz zurückgesetzt. Jetzt kann das Modell wieder vom Anfang lernen." : "Sentence reset. The model can learn from the start again.";
    }
    function candidateList() {
      if (ended) return [];
      var flow = FLOWS[active];
      var words = flow[Math.min(flowStep, flow.length - 1)];
      return words.map(function (name, i) {
        return {
          name: name,
          cls: i === 0 ? "is-good" : (i === 1 ? "is-mid" : "is-bad"),
          status: i === 0 ? (DE ? "Ziel-Token" : "target token") : (DE ? "falscher Kandidat" : "wrong candidate")
        };
      });
    }
    function renderCandidates() {
      var list = candidateList();
      if (!list.length) {
        candsEl.innerHTML = '<div class="ls-fx-ended">' + (DE ? "Satz beendet · <|endoftext|>" : "sentence finished · <|endoftext|>") + '</div>';
        bars = []; pcts = [];
        return;
      }
      candsEl.innerHTML = list.map(function (c, i) {
        return '<div class="ls-bs-fx-cand ' + c.cls + '" data-cand="' + i + '" role="button" tabindex="0" data-tip="' + esc(c.status) + '">' +
          '<span class="ls-fx-cand-word">' + esc(c.name) + '</span>' +
          '<span class="ls-fx-cand-meter"><i><b data-fx-bar></b></i><em data-fx-pct>0 %</em></span>' +
          '<span class="ls-fx-verdict ' + (i === 0 ? "is-up" : "is-down") + '" role="img" aria-label="' + esc(c.status) + '">' + (i === 0 ? "↑" : "↓") + '</span>' +
        '</div>';
      }).join("");
      bars = candsEl.querySelectorAll("[data-fx-bar]");
      pcts = candsEl.querySelectorAll("[data-fx-pct]");
      candsEl.querySelectorAll("[data-cand]").forEach(function (row) {
        var idx = parseInt(row.getAttribute("data-cand"), 10);
        row.addEventListener("click", function () { chooseCandidate(idx); });
        row.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chooseCandidate(idx); }
        });
      });
    }
    function chooseCandidate(index) {
      var list = candidateList();
      if (!list[index] || ended) return;
      var token = list[index].name;
      path.push(token);
      flowStep = Math.min(flowStep + 1, FLOWS[active].length - 1);
      if (token === "<|endoftext|>") ended = true;
      sentenceEl.textContent = appendToken(sentenceEl.textContent, token);
      step = 0;
      renderCandidates();
      render();
    }
    function renderContext() {
      if (!underlabel || !wikiEl) return;
      var labels = DE ? {
        corpus: "Pretraining: roher Wikipedia-Text",
        first: "Beispiel aus dem Trainingsdatensatz",
        second: "Testbeispiel: nie im Training"
      } : {
        corpus: "pretraining: raw Wikipedia text",
        first: "example from the training dataset",
        second: "test example: never in training"
      };
      underlabel.textContent = labels[active];
      var show = active === "corpus";
      wikiEl.hidden = !show;
      if (!show) return;
      if (wikiCode) wikiCode.innerHTML = DE ? WIKI.de : WIKI.en;
      if (wikiNote) {
        wikiNote.innerHTML = DE
          ? 'Erster sichtbarer Satz aus <a href="https://de.wikipedia.org/wiki/Paris" target="_blank" rel="noopener">Wikipedia: Paris</a> (CC BY-SA 4.0, abgerufen 29.11.2026). Das Modell lernt daraus den Fakt und die HTML-Struktur: <code>&lt;p&gt;</code>, <code>&lt;b&gt;</code>, <code>&lt;a&gt;</code>.'
          : 'First visible sentence from <a href="https://en.wikipedia.org/wiki/Paris" target="_blank" rel="noopener">Wikipedia: Paris</a> (CC BY-SA 4.0, retrieved 29 November 2026). The model learns the fact and the HTML structure: <code>&lt;p&gt;</code>, <code>&lt;b&gt;</code>, <code>&lt;a&gt;</code>.';
      }
    }
    function renderLoss() {
      if (!lossLine) return;
      var shown = isTest() ? trainedStep : step;
      shown = Math.max(0, Math.min(LOSS.length - 1, shown));
      var visible = LOSS.slice(0, shown + 1);
      var pts = visible.map(function (v, i) {
        var x = 8 + i * 34;
        var y = 6 + (1 - (v - 0.15) / 2.65) * 24;
        return x.toFixed(1) + "," + y.toFixed(1);
      }).join(" ");
      lossLine.setAttribute("points", pts);
      if (lossPoints) {
        lossPoints.innerHTML = visible.map(function (v, i) {
          var x = 8 + i * 34;
          var y = 6 + (1 - (v - 0.15) / 2.65) * 24;
          return '<circle class="ls-fx-loss-point" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.9"></circle>';
        }).join("");
      }
      var lx = 8 + shown * 34;
      var ly = 6 + (1 - (LOSS[shown] - 0.15) / 2.65) * 24;
      lossDot.setAttribute("cx", lx.toFixed(1));
      lossDot.setAttribute("cy", ly.toFixed(1));
      lossVal.textContent = LOSS[shown].toFixed(2);
      if (lossDesc) lossDesc.textContent = isTest()
        ? (DE ? "Testphase: Der Loss bleibt eingefroren. Je niedriger, desto besser." : "Test phase: the loss stays frozen. Lower is better.")
        : (DE ? "Der Graph zeigt, wie falsch das Modell liegt: je niedriger, desto besser." : "The graph shows how wrong the model is: lower is better.");
    }
    function render() {
      var vals = LEVELS[active][Math.min(step, LEVELS[active].length - 1)];
      for (var i = 0; i < bars.length; i++) {
        bars[i].style.width = vals[i] + "%";
        if (pcts[i]) pcts[i].textContent = vals[i] + " %";
      }
      if (readout) {
        readout.classList.remove("is-good", "is-bad");
        if (isTest() && !ended) {
          readout.textContent = DE ? "Testphase · Trainingsstand Stufe " + (trainedStep + 1) + "/7 · kein Training." : "Test phase · training state stage " + (trainedStep + 1) + "/7 · no training.";
        } else if (ended) {
          var ok = path[0] === targetName();
          readout.classList.add(ok ? "is-good" : "is-bad");
          readout.textContent = ok
            ? (DE ? "Gültig: „" + path[0] + "“ ist das richtige nächste Wort. Stufe " + (step + 1) + "/7." : "Valid: “" + path[0] + "” is the right next word. Stage " + (step + 1) + "/7.")
            : (DE ? "Falscher Pfad: „" + path[0] + "“ passt hier nicht. Ein Trainingsschritt setzt den Satz zurück." : "Wrong path: “" + path[0] + "” does not fit here. A training step resets the sentence.");
        } else if (path.length) {
          readout.textContent = DE ? "Pfad: " + path.join(" → ") + " · weiter bis <|endoftext|>" : "path: " + path.join(" → ") + " · continue to <|endoftext|>";
        } else {
          readout.textContent = "";
        }
      }
      btn.disabled = isTest();
      renderContext();
      renderLoss();
      if (datasetEl) {
        datasetEl.hidden = active === "corpus";
        if (datasetTitle) datasetTitle.textContent = active === "second" ? (DE ? "Weitere Trainingsbeispiele" : "More training examples") : (DE ? "Fine-tuning-Datensatz" : "fine-tuning dataset");
        if (datasetNote) datasetNote.textContent = INPUTS[active].note;
      }
    }
    function paintInput(name) {
      active = name;
      inputs.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fx-input") === name); });
      sentenceEl.textContent = INPUTS[name].prompt;
      path = [];
      flowStep = 0;
      ended = false;
      step = name === "second" ? trainedStep : 0;
      renderCandidates();
      render();
    }
    inputs.forEach(function (b) {
      b.addEventListener("click", function () { paintInput(b.getAttribute("data-fx-input")); });
    });
    btn.addEventListener("click", function () {
      if (path.length && path[0] !== targetName()) { resetText(); return; }
      if (step < LEVELS[active].length - 1) {
        step++;
        trainedStep = Math.max(trainedStep, step);
        renderCandidates();
        requestAnimationFrame(render);
      }
    });
    paintInput("corpus");

    return {
      update: function (state, meta) { if (meta && meta.revisit) return; paintInput(active); },
      next: function () {
        if (active === "corpus") { paintInput("first"); return true; }
        if (active === "first") { paintInput("second"); return true; }
        return false;
      },
      prev: function () { return false; },
      hasNext: function () { return active !== "second"; },
      hasPrev: function () { return false; },
      resize: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("fx", fxScene);
})();
