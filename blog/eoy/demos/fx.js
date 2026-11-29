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
        prompt: DE ? "Paris ist die Hauptstadt und größte Stadt " : "Paris is the capital and largest city of ",
        target: DE ? "frankreich" : "france",
        note: DE ? "Das Modell sagt an jeder Stelle genau ein Wort voraus." : "The model predicts exactly one word at each position."
      },
      first: {
        label: DE ? "Frage → Antwort" : "Question → answer",
        tag: "Fine-tuning",
        sub: DE ? "Antwort" : "answer",
        size: DE ? "Tausende bis Millionen (hier eins)" : "thousands to millions (one shown)",
        prompt: DE ? "Was ist die Hauptstadt von Frankreich? " : "What is the capital of France? ",
        target: "Paris",
        note: DE ? "Die Frageform ist gelernt; die Antwort kommt aus dem Pretraining." : "The question form is learned; the answer comes from pretraining."
      },
      second: {
        label: DE ? "Frage → Antwort" : "Question → answer",
        tag: "Test",
        sub: DE ? "kein Training" : "no training",
        size: DE ? "1 Testbeispiel" : "1 test example",
        prompt: DE ? "Was ist die Hauptstadt von Italien? " : "What is the capital of Italy? ",
        target: "Rom",
        note: DE ? "Dieses Beispiel wird nur geprüft, nicht trainiert." : "This example is only evaluated, not trained.",
        test: true
      }
    };

    var FLOWS = DE ? {
      corpus: [["frankreich", "17", "die"], ["<|endoftext|>", "und", "."]],
      first: [["Paris", "17", "die"], ["<|endoftext|>", "und", "."]],
      second: [["Rom", "17", "die"], ["<|endoftext|>", "und", "."]]
    } : {
      corpus: [["france", "17", "the"], ["<|endoftext|>", "and", "."]],
      first: [["Paris", "17", "the"], ["<|endoftext|>", "and", "."]],
      second: [["Rome", "17", "the"], ["<|endoftext|>", "and", "."]]
    };

    var LEVELS = {
      corpus: [[34, 33, 33], [42, 32, 26], [55, 28, 17], [70, 20, 10], [85, 11, 4], [96, 3, 1], [99, 0.6, 0.4]],
      first: [[34, 33, 33], [44, 32, 24], [58, 27, 15], [74, 18, 8], [88, 9, 3], [97, 2, 1], [99.2, 0.5, 0.3]],
      second: [[34, 33, 33], [44, 32, 24], [58, 27, 15], [74, 18, 8], [88, 9, 3], [97, 2, 1], [99.2, 0.5, 0.3]]
    };

    el.innerHTML =
      '<div class="ls-fx-hero" data-tip="' + (DE ? "Die Architektur als Funktion: Text rein, Verteilung über das nächste Token raus." : "The architecture as a function: text in, distribution over the next token out.") + '">' +
        '<span class="ls-fx-kicker">' + (DE ? "Die Architektur als Funktion" : "The architecture as a function") + '</span>' +
        '<h2>f<sub>θ</sub>(x) ' + (DE ? "lernt aus Daten" : "learns from data") + '</h2>' +
        '<p>' + (DE ? "Jedes Beispiel zieht die Gewichte ein kleines Stück; die Form bleibt gleich. Wähle unten ein Wort: Es wird an x angehängt, und das Modell sagt das nächste voraus." : "Every example pulls the weights a little; the form stays the same. Choose a word below: it is appended to x, and the model predicts the next one.") + '</p>' +
      '</div>' +
      '<div class="ls-fx-stage">' +
        '<div class="ls-fx-inputs" role="group" aria-label="' + (DE ? "Beispiele" : "Examples") + '">' +
          '<button type="button" class="ls-fx-input is-on" data-fx-input="corpus" aria-label="' + INPUTS.corpus.label + '"><span class="ls-fx-input-label">' + INPUTS.corpus.label + '</span><b>' + INPUTS.corpus.tag + '</b><small>' + INPUTS.corpus.sub + '</small><small class="ls-fx-size-label">' + INPUTS.corpus.size + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="first" aria-label="' + INPUTS.first.label + '"><span class="ls-fx-input-label">' + INPUTS.first.label + '</span><b>' + INPUTS.first.tag + '</b><small>' + INPUTS.first.sub + '</small><small class="ls-fx-size-label">' + INPUTS.first.size + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="second" aria-label="' + INPUTS.second.label + '"><span class="ls-fx-input-label">' + INPUTS.second.label + '</span><b>' + INPUTS.second.tag + '</b><small>' + INPUTS.second.sub + '</small><small class="ls-fx-size-label">' + INPUTS.second.size + '</small></button>' +
        '</div>' +
        '<div class="ls-fx-x" data-tip="' + (DE ? "x ist der echte Text. Du kannst ihn direkt ändern; ein Trainingsschritt setzt Nonsens auf den Ausgangstext zurück." : "x is the actual text. You can edit it directly; a training step resets nonsense to the starting text.") + '">' +
          '<span class="ls-fx-x-label">x =</span>' +
          '<input class="ls-fx-xinput" type="text" spellcheck="false" aria-label="Eingabe x">' +
        '</div>' +
        '<span class="ls-fx-link ls-fx-link--a" aria-hidden="true">→</span>' +
        '<div class="ls-fx-core" data-tip="' + (DE ? "Der Transformer mit den gelernten Gewichten θ." : "The transformer with its learned weights θ.") + '" aria-hidden="true">' +
          '<span class="ls-fx-core-ring"></span>' +
          '<span class="ls-fx-core-node"><b>f<sub>θ</sub></b><small>Transformer</small></span>' +
          '<span class="ls-fx-core-caption">θ = W<sub>Q</sub> · W<sub>K</sub> · W<sub>V</sub> · W<sub>O</sub> · W<sub>1</sub> · W<sub>2</sub></span>' +
        '</div>' +
        '<span class="ls-fx-link ls-fx-link--b" aria-hidden="true">→</span>' +
        '<div class="ls-fx-output" data-tip="' + (DE ? "Ausgabe: die Wahrscheinlichkeit des nächsten Tokens." : "Output: the probability of the next token.") + '">' +
          '<div class="ls-fx-output-head"><span>' + (DE ? "P(nächstes Token)" : "P(next token)") + '</span></div>' +
          '<div class="ls-bs-fx-cands"></div>' +
          '<div class="ls-fx-dataset" hidden><b class="ls-fx-dataset-title"></b><small class="ls-fx-dataset-note"></small></div>' +
        '</div>' +
      '</div>' +
      '<div class="ls-bs-fx-bar"><button type="button" class="ls-btn ls-bs-fx-nudge">' + (DE ? "Trainingsschritt" : "Training step") + '</button><span class="ls-bs-fx-readout" aria-live="polite"></span></div>';

    root.appendChild(el);
    var inputs = el.querySelectorAll("[data-fx-input]");
    var xInput = el.querySelector(".ls-fx-xinput");
    var candsEl = el.querySelector(".ls-bs-fx-cands");
    var datasetEl = el.querySelector(".ls-fx-dataset");
    var datasetTitle = el.querySelector(".ls-fx-dataset-title");
    var datasetNote = el.querySelector(".ls-fx-dataset-note");
    var readout = el.querySelector(".ls-bs-fx-readout");
    var btn = el.querySelector(".ls-bs-fx-nudge");
    var active = "corpus";
    var step = 0;
    var path = [];
    var flowStep = 0;
    var ended = false;
    var bars = [], pcts = [];

    function targetName() { return INPUTS[active].target; }
    function isTest() { return !!INPUTS[active].test; }
    function appendToken(text, token) {
      if (token === "<|endoftext|>") return text.replace(/\s+$/, "") + " <|endoftext|>";
      if (/^[.,!?;:]$/.test(token)) return text.replace(/\s+$/, "") + token;
      return text.replace(/\s+$/, "") + " " + token;
    }
    function resetX() {
      path = [];
      flowStep = 0;
      ended = false;
      step = 0;
      xInput.value = INPUTS[active].prompt;
      renderCandidates();
      render();
      if (readout) readout.textContent = DE ? "x zurückgesetzt. Jetzt kann das Modell wieder vom Anfang lernen." : "x reset. The model can learn from the start again.";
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
      xInput.value = appendToken(xInput.value, token);
      step = 0;
      renderCandidates();
      render();
    }
    function render() {
      var data = INPUTS[active];
      var vals = LEVELS[active][Math.min(step, LEVELS[active].length - 1)];
      for (var i = 0; i < bars.length; i++) {
        bars[i].style.width = vals[i] + "%";
        if (pcts[i]) pcts[i].textContent = vals[i] + " %";
      }
      if (readout) {
        if (isTest()) readout.textContent = DE ? "Testdatensatz · nicht trainiert." : "Test example · not trained.";
        else if (path.length) readout.textContent = DE ? "x: " + xInput.value : "x: " + xInput.value;
        else readout.textContent = "";
      }
      if (btn) {
        btn.disabled = isTest();
        btn.textContent = isTest() ? (DE ? "Test · kein Training" : "Test · no training") : (DE ? "Trainingsschritt" : "Training step");
      }
      if (datasetEl) {
        datasetEl.hidden = active === "corpus";
        if (datasetTitle) datasetTitle.textContent = active === "first" ? (DE ? "Fine-tuning-Datensatz" : "fine-tuning dataset") : (DE ? "Testdatensatz" : "test set");
        if (datasetNote) datasetNote.textContent = data.note;
      }
    }
    function paintInput(name) {
      active = name;
      var data = INPUTS[name];
      inputs.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fx-input") === name); });
      xInput.value = data.prompt;
      path = [];
      flowStep = 0;
      ended = false;
      step = 0;
      renderCandidates();
      render();
    }
    function setActive(name) {
      if (!INPUTS[name]) return;
      paintInput(name);
    }
    inputs.forEach(function (b) {
      b.addEventListener("click", function () { setActive(b.getAttribute("data-fx-input")); });
    });
    xInput.addEventListener("input", function () {
      path = [];
      flowStep = 0;
      ended = false;
      renderCandidates();
      render();
    });
    btn.addEventListener("click", function () {
      if (isTest()) return;
      if (path.length || xInput.value.trim() !== INPUTS[active].prompt.trim()) { resetX(); return; }
      if (step < LEVELS[active].length - 1) { step++; render(); }
    });
    paintInput("corpus");

    return {
      update: function (state, meta) { if (meta && meta.revisit) return; paintInput(active); },
      next: function () {
        if (isTest()) return false;
        if (path.length || xInput.value.trim() !== INPUTS[active].prompt.trim()) { resetX(); return true; }
        if (step < LEVELS[active].length - 1) { step++; render(); return true; }
        return false;
      },
      prev: function () { return false; },
      hasNext: function () { return !isTest() && (!!path.length || step < LEVELS[active].length - 1); },
      hasPrev: function () { return false; },
      resize: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("fx", fxScene);
})();
