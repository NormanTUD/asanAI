(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  function fxScene(root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-bs-fx ls-fx";
    var INPUTS = {
      corpus: {
        label: DE ? "f_θ(Daten)" : "f_θ(data)",
        tex: DE ? "f_{\\theta}(\\text{Daten})" : "f_{\\theta}(\\text{data})",
        tag: "Pretraining",
        sub: DE ? "Vervollständigen" : "completion",
        size: 100,
        sizeLabel: DE ? "Milliarden Tokens" : "billions of tokens",
        prompt: DE ? "Paris ist die Hauptstadt und größte Stadt Frankreichs. ___" : "Paris is the capital and largest city of France. ___",
        target: "Die",
        targetIdx: 0,
        startStep: 2,
        levels: [[20, 55, 25], [35, 45, 20], [50, 35, 15], [68, 25, 7], [82, 14, 4], [92, 6, 2], [98.5, 1, 0.5]],
        cands: [
          { name: DE ? "Die" : "The", cls: "is-good", status: DE ? "nächster Token im Wikipedia-Stil" : "next token, Wikipedia style" },
          { name: "Paris", cls: "is-mid", status: DE ? "richtige Antwort, aber nicht der nächste Token" : "right answer, but not the next token" },
          { name: "Frankreich", cls: "is-bad", status: DE ? "passt nicht" : "does not fit" }
        ]
      },
      first: {
        label: DE ? "f_θ(1. Trainingsdatensatz)" : "f_θ(first training example)",
        tex: DE ? "f_{\\theta}(\\text{1. Trainingsdatensatz})" : "f_{\\theta}(\\text{first training example})",
        tag: "Fine-tuning",
        sub: DE ? "Frage → Antwort" : "question → answer",
        size: 24,
        sizeLabel: DE ? "Tausende bis Millionen Beispiele (hier eines)" : "thousands to millions of examples (one shown)",
        prompt: DE ? "Was ist die Hauptstadt von Frankreich? ___" : "What is the capital of France? ___",
        target: "Paris",
        targetIdx: 0,
        startStep: 4,
        levels: [[30, 55, 15], [38, 50, 12], [48, 42, 10], [62, 30, 8], [76, 18, 6], [90, 8, 2], [98.5, 1, 0.5]],
        cands: [
          { name: "Paris", cls: "is-good", status: DE ? "Antwort aus dem Datensatz" : "answer in the dataset" },
          { name: "Rom", cls: "is-mid", status: DE ? "aus dem Pretraining, falsches Land" : "from pretraining, wrong country" },
          { name: "Frankreich", cls: "is-bad", status: DE ? "kein Antwort-Token" : "not an answer token" }
        ],
        dataset: true
      },
      second: {
        label: DE ? "f_θ(Testdatensatz)" : "f_θ(test example)",
        tex: DE ? "f_{\\theta}(\\text{2. Trainingsdatensatz})" : "f_{\\theta}(\\text{second training example})",
        tag: "Test",
        sub: DE ? "Frage → Antwort" : "question → answer",
        size: 6,
        sizeLabel: DE ? "1 Testbeispiel · kein Training" : "1 test example · no training",
        prompt: DE ? "Was ist die Hauptstadt von Italien? ___" : "What is the capital of Italy? ___",
        target: "Rom",
        targetIdx: 0,
        startStep: 4,
        levels: [[25, 60, 15], [35, 52, 13], [48, 40, 12], [62, 30, 8], [78, 18, 4], [92, 6, 2], [98.5, 1, 0.5]],
        cands: [
          { name: "Rom", cls: "is-good", status: DE ? "Antwort aus dem Datensatz" : "answer in the dataset" },
          { name: "Paris", cls: "is-mid", status: DE ? "aus dem Pretraining, falsches Land" : "from pretraining, wrong country" },
          { name: "Italien", cls: "is-bad", status: DE ? "kein Antwort-Token" : "not an answer token" }
        ],
        dataset: true
      }
    };
    var ORDER = ["corpus", "first", "second"];
    var FLOWS = DE ? {
      corpus: [
        ["17", "3,14", "4815"],
        ["Die", "Paris", "Stadt"],
        ["Stadt", "Hauptstadt", "Land"],
        ["ist", "war", "wird"],
        ["die", "eine", "der"],
        ["größte", "kleinste", "alte"],
        ["Stadt", "Region", "Metropole"],
        [".", "und", "weil"]
      ],
      first: [
        ["Paris", "Rom", "Frankreich"],
        ["ist", "war", "wird"],
        ["die", "eine", "der"],
        ["Hauptstadt", "Stadt", "Land"],
        ["von", "in", "aus"],
        ["Frankreich", "Italien", "Europa"],
        [".", "und", "weil"]
      ],
      second: [
        ["Rom", "Paris", "Italien"],
        ["ist", "war", "wird"],
        ["die", "eine", "der"],
        ["Hauptstadt", "Stadt", "Land"],
        ["von", "in", "aus"],
        ["Italien", "Frankreich", "Europa"],
        [".", "und", "weil"]
      ]
    } : {
      corpus: [
        ["17", "3.14", "4815"],
        ["The", "Paris", "city"],
        ["city", "capital", "country"],
        ["is", "was", "will"],
        ["the", "a", "this"],
        ["largest", "smallest", "oldest"],
        ["city", "region", "metropolis"],
        [".", "and", "because"]
      ],
      first: [
        ["Paris", "Rome", "France"],
        ["is", "was", "will"],
        ["the", "a", "this"],
        ["capital", "city", "country"],
        ["of", "in", "from"],
        ["France", "Italy", "Europe"],
        [".", "and", "because"]
      ],
      second: [
        ["Rome", "Paris", "Italy"],
        ["is", "was", "will"],
        ["the", "a", "this"],
        ["capital", "city", "country"],
        ["of", "in", "from"],
        ["Italy", "France", "Europe"],
        [".", "and", "because"]
      ]
    };
    var visited = {};
    el.innerHTML =
      '<div class="ls-fx-hero" data-tip="' + (DE ? "Die Architektur als Funktion: Eingabe rein, Verteilung über das nächste Token raus." : "The architecture as a function: input in, distribution over the next token out.") + '">' +
        '<span class="ls-fx-kicker">' + (DE ? "Die Architektur als Funktion" : "The architecture as a function") + '</span>' +
        '<h2>f<sub>θ</sub>(x) ' + (DE ? "lernt aus Daten" : "learns from data") + '</h2>' +
        '<p>' + (DE ? "Text rein, eine Verteilung über das nächste Token raus. Jedes Beispiel zieht die Gewichte ein ganz kleines Stück; die Form der Funktion bleibt gleich." : "Text in, a distribution over the next token out. Every example pulls the weights a tiny bit; the form of the function stays the same.") + '</p>' +
      '</div>' +
      '<div class="ls-fx-stage">' +
        '<div class="ls-fx-inputs" role="group" aria-label="' + (DE ? "Eingaben für f" : "Inputs to f") + '">' +
          '<button type="button" class="ls-fx-input is-on" data-fx-input="corpus" data-tip="' + (DE ? "Pretraining-Beispiel: aus Milliarden von Tokens wird das nächste Token wahrscheinlich." : "Pretraining example: across billions of tokens the next token becomes likely.") + '" aria-label="' + INPUTS.corpus.label + '"><span class="ls-fx-input-label ls-math ls-math--inline" data-tex-display="false" data-tex="' + INPUTS.corpus.tex + '">' + INPUTS.corpus.label + '</span><b>' + INPUTS.corpus.tag + '</b><small>' + INPUTS.corpus.sub + '</small><span class="ls-fx-size"><i style="width:' + INPUTS.corpus.size + '%"></i></span><small class="ls-fx-size-label">' + INPUTS.corpus.sizeLabel + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="first" data-tip="' + (DE ? "Erstes Fine-tuning-Beispiel: ein Frage-Antwort-Paar, das die Form trainiert." : "First fine-tuning example: a question-answer pair that trains the form.") + '" aria-label="' + INPUTS.first.label + '"><span class="ls-fx-input-label ls-math ls-math--inline" data-tex-display="false" data-tex="' + INPUTS.first.tex + '">' + INPUTS.first.label + '</span><b>' + INPUTS.first.tag + '</b><small>' + INPUTS.first.sub + '</small><span class="ls-fx-size"><i style="width:' + INPUTS.first.size + '%"></i></span><small class="ls-fx-size-label">' + INPUTS.first.sizeLabel + '</small></button>' +
          '<button type="button" class="ls-fx-input" data-fx-input="second" data-tip="' + (DE ? "Zweites Fine-tuning-Beispiel: gleiche Frageform, anderes Land." : "Second fine-tuning example: the same question form, another country.") + '" aria-label="' + INPUTS.second.label + '"><span class="ls-fx-input-label ls-math ls-math--inline" data-tex-display="false" data-tex="' + INPUTS.second.tex + '">' + INPUTS.second.label + '</span><b>' + INPUTS.second.tag + '</b><small>' + INPUTS.second.sub + '</small><span class="ls-fx-size"><i style="width:' + INPUTS.second.size + '%"></i></span><small class="ls-fx-size-label">' + INPUTS.second.sizeLabel + '</small></button>' +
        '</div>' +
        '<div class="ls-fx-x" data-tip="' + (DE ? "x ist der Satz, den das Modell liest. Aus ihm berechnet f_θ die Verteilung." : "x is the sentence the model reads. f_θ computes the distribution from it.") + '"><span class="ls-fx-x-label">x =</span><div class="ls-bs-fx-prompt"></div><small>' + (DE ? "so geht der Satz in f_θ" : "the sentence enters f_θ") + '</small></div>' +
        '<span class="ls-fx-link ls-fx-link--a" aria-hidden="true">→</span>' +
        '<div class="ls-fx-core" data-tip="' + (DE ? "Der Transformer wendet f mit den Gewichten θ auf die Eingabe an." : "The transformer applies f with the weights θ to the input.") + '" aria-hidden="true">' +
          '<span class="ls-fx-core-ring"></span>' +
          '<span class="ls-fx-core-node"><b class="ls-math ls-math--inline" data-tex-display="false" data-tex="f_{\\theta}(x)">f<sub>θ</sub>(x)</b><small>Transformer</small></span>' +
          '<span class="ls-fx-core-caption">' + (DE ? "θ = Gewichte" : "θ = weights") + '</span>' +
        '</div>' +
        '<span class="ls-fx-link ls-fx-link--b" aria-hidden="true">→</span>' +
        '<div class="ls-fx-output" data-tip="' + (DE ? "Ausgabe: eine Verteilung über das nächste Token mit den drei stärksten Kandidaten." : "Output: a distribution over the next token with the three strongest candidates.") + '">' +
          '<div class="ls-fx-output-head"><span>' + (DE ? "P(nächstes Token)" : "P(next token)") + '</span><b class="ls-fx-active-label ls-math ls-math--inline" data-tex-display="false" data-tex="' + INPUTS.corpus.tex + '">' + INPUTS.corpus.label + '</b></div>' +
          '<div class="ls-bs-fx-cands"></div>' +
          '<div class="ls-fx-dataset" data-tip="' + (DE ? "Die beiden Frage-Antwort-Paare, aus denen das Fine-tuning die Antwortform lernt." : "The two question-answer pairs from which fine-tuning learns the answer form.") + '" hidden><b>' + (DE ? "Fine-tuning-Datensatz" : "fine-tuning dataset") + '</b><span data-fx-pair="first">' + (DE ? "Was ist die Hauptstadt von Frankreich?" : "What is the capital of France?") + ' → Paris</span><span data-fx-pair="second">' + (DE ? "Was ist die Hauptstadt von Italien?" : "What is the capital of Italy?") + ' → Rom</span><small>' + (DE ? "Das Wissen kommt aus dem Pretraining; Fine-tuning lernt die Frageform. Die zweite Frage war nicht im Fine-Tuning-Datensatz: In Schritt 1 hat das Netz gelernt, was Wikipedia über Italien sagt, in Schritt 2, wie eine Frage aussieht und wie man antwortet. So beantwortet es auch Fragen zu Themen, zu denen es keine Fragen gesehen hat." : "The knowledge comes from pretraining; fine-tuning learns the question form. The second question was not in the fine-tuning dataset: in step 1 the network learned what Wikipedia says about Italy, and in step 2 what a question looks like and how to answer it. That is how it can answer questions about topics for which it never saw questions.") + '</small></div>' +
        '</div>' +
      '</div>' +
      '<div class="ls-bs-fx-bar"><button type="button" class="ls-btn ls-bs-fx-nudge" data-tip="' + (DE ? "Einen Trainingsschritt ausführen und die Verteilung in Richtung Ziel-Token verschieben." : "Run one training step and shift the distribution toward the target token.") + '">' + (DE ? "Trainingsschritt" : "Training step") + '</button><span class="ls-bs-fx-readout" aria-live="polite"></span></div>';
    root.appendChild(el);
    var inputs = el.querySelectorAll("[data-fx-input]");
    var promptEl = el.querySelector(".ls-bs-fx-prompt");
    var candsEl = el.querySelector(".ls-bs-fx-cands");
    var activeLabel = el.querySelector(".ls-fx-active-label");
    var summaryEl = el.querySelector(".ls-fx-summary");
    var datasetEl = el.querySelector(".ls-fx-dataset");
    var outputEl = el.querySelector(".ls-fx-output");
    var headEl = el.querySelector(".ls-fx-output-head");
    var readout = el.querySelector(".ls-bs-fx-readout");
    var btn = el.querySelector(".ls-bs-fx-nudge");
    var active = "corpus";
    var step = 0;
    var path = [];
    var flowStep = 0;
    var bars = [], pcts = [];
    var autoTimers = [];
    var lastMeasureWidth = 0;
    function stopAuto() { autoTimers.forEach(function (t) { clearTimeout(t); }); autoTimers = []; }
    function typeset(node) { if (api.typeset) { try { api.typeset(node || el); } catch (e) {} } }
    function verdictIcon(up, label) {
      var safe = core.esc(label);
      return '<span class="ls-fx-verdict ' + (up ? "is-up" : "is-down") + '" role="img" aria-label="' + safe + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>' +
      '</span>';
    }
    function pathText() {
      var out = "";
      path.forEach(function (token) {
        if (/^[.,!?;:]$/.test(token)) out += token;
        else out += (out ? " " : "") + token;
      });
      return out;
    }
    function currentPrompt(data) {
      var p = data.prompt;
      if (!path.length) return p;
      return p.replace("___", pathText() + " ___");
    }
    function candidateList(data) {
      var flow = FLOWS[active];
      if (!flow) return data.cands;
      var words = flow[Math.min(flowStep, flow.length - 1)];
      var numbers = active === "corpus" && flowStep === 0;
      return words.map(function (name, i) {
        return {
          name: name,
          cls: numbers ? "is-bad" : (i === 0 ? "is-good" : (i === 1 ? "is-mid" : "is-bad")),
          status: numbers
            ? (DE ? "frühes Modell: eine Zahl statt eines Wortes" : "early model: a number instead of a word")
            : (i === 0 ? (DE ? "nächster Token im Trainingsfenster" : "next token in the training window") : (DE ? "plausibel, aber nicht der nächste Token" : "plausible, but not the next token"))
        };
      });
    }
    function renderActiveLabel(data) {
      activeLabel.removeAttribute("data-tex");
      activeLabel.removeAttribute("data-tex-rendered");
      activeLabel.innerHTML = 'f<sub>θ</sub>("' + core.esc(currentPrompt(data)) + '")';
    }
    function chooseCandidate(index) {
      var data = INPUTS[active];
      var list = candidateList(data);
      if (!data || !list[index]) return;
      stopAuto();
      if (active === "corpus" && flowStep === 0) {
        flowStep = 1;
        step = 0;
        renderCandidates();
        render();
        if (readout) readout.textContent = DE ? "Das Modell hat noch keine Wörter gelernt. Trainiere weiter oder wähle jetzt einen Wort-Kandidaten." : "The model has not learned words yet. Train further or choose a word candidate now.";
        return;
      }
      path.push(list[index].name);
      flowStep = Math.min(flowStep + 1, FLOWS[active] ? FLOWS[active].length - 1 : flowStep + 1);
      step = 0;
      promptEl.textContent = '"' + currentPrompt(data) + '"';
      renderActiveLabel(data);
      renderCandidates();
      render();
    }
    function renderCandidates() {
      var data = INPUTS[active];
      candsEl.innerHTML = candidateList(data).map(function (c, i) {
        return '<div class="ls-bs-fx-cand ' + c.cls + '" data-cand="' + i + '" role="button" tabindex="0" data-tip="' + core.esc(c.status) + '">' +
          '<span class="ls-fx-cand-word">' + core.esc(c.name) + '</span>' +
          '<span class="ls-fx-cand-meter"><i><b data-fx-bar></b></i><em data-fx-pct>0 %</em></span>' +
          verdictIcon(c.cls === "is-good", c.status) +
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
    function renderJitter() {
      var target = INPUTS[active].targetIdx;
      var vals = [0.2, 0.2, 0.2];
      vals[target] = 98.6 + Math.random() * 0.7;
      vals[(target + 1) % 3] = 0.5 + Math.random() * 0.5;
      vals[(target + 2) % 3] = 0.1 + Math.random() * 0.3;
      for (var i = 0; i < bars.length; i++) {
        bars[i].style.width = vals[i] + "%";
        if (pcts[i]) pcts[i].textContent = vals[i].toFixed(1) + " %";
      }
    }
    function renderSummary() {
      if (!summaryEl) return;
      summaryEl.hidden = !(visited.first && visited.second);
    }
    function renderDataset() {
      if (!datasetEl) return;
      datasetEl.hidden = !INPUTS[active].dataset;
      if (datasetEl.hidden) return;
      datasetEl.querySelectorAll("[data-fx-pair]").forEach(function (row) {
        row.classList.toggle("is-on", row.getAttribute("data-fx-pair") === active);
      });
    }
    function render() {
      var data = INPUTS[active];
      var vals = data.levels[step] || data.levels[data.levels.length - 1];
      for (var i = 0; i < bars.length; i++) {
        bars[i].style.width = vals[i] + "%";
        if (pcts[i]) pcts[i].textContent = vals[i] + " %";
      }
      if (readout) readout.textContent = path.length
        ? (DE ? "x erweitert: „" + pathText() + "“ · wähle das nächste Token." : "x extended: “" + pathText() + "” · choose the next token.")
        : "";
      if (btn) btn.disabled = active === "second";
    }
    function paintInput(name) {
      active = name;
      var data = INPUTS[name];
      inputs.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fx-input") === name); });
      promptEl.textContent = '"' + currentPrompt(data) + '"';
      renderDataset();
      renderActiveLabel(data);
      typeset(activeLabel.parentNode);
      renderCandidates();
      render();
      renderSummary();
    }
    function setActive(name) {
      if (!INPUTS[name]) return;
      stopAuto();
      visited[name] = true;
      path = [];
      flowStep = 0;
      step = INPUTS[name].startStep;
      paintInput(name);
    }
    /* Measure every example once and reserve the tallest slot for each variable
       part, so switching examples or revealing the fine-tuning dataset never
       changes the slide height or pushes the rows below it. */
    function measureOutputMax() {
      if (!outputEl) return;
      var width = Math.round(outputEl.getBoundingClientRect().width);
      if (!width || width === lastMeasureWidth) return;
      var savedActive = active, savedStep = step, savedVisited = visited;
      var parts = [headEl, promptEl, datasetEl, candsEl, summaryEl];
      outputEl.style.minHeight = "";
      parts.forEach(function (node) { if (node) node.style.minHeight = ""; });
      visited = {};
      var partMax = [0, 0, 0, 0, 0, 0];
      ORDER.forEach(function (name) {
        paintInput(name);
        parts.forEach(function (node, i) {
          if (node) partMax[i] = Math.max(partMax[i], node.offsetHeight);
        });
      });
      parts.forEach(function (node, i) {
        if (node && partMax[i] > 0) node.style.minHeight = partMax[i] + "px";
      });
      var max = 0;
      ORDER.forEach(function (name) {
        paintInput(name);
        max = Math.max(max, outputEl.offsetHeight);
      });
      visited = savedVisited;
      active = savedActive;
      step = savedStep;
      paintInput(savedActive);
      if (max > 0) outputEl.style.minHeight = Math.ceil(max) + "px";
      lastMeasureWidth = width;
    }
    inputs.forEach(function (b) {
      b.addEventListener("click", function () { setActive(b.getAttribute("data-fx-input")); });
    });
    function manualNudge() {
      stopAuto();
      if (step < INPUTS[active].levels.length - 1) { step++; render(); }
      else renderJitter();
    }
    if (btn) btn.addEventListener("click", manualNudge);
    typeset(el);
    function startAuto() {
      var autoStart = INPUTS.corpus.startStep;
      autoTimers.push(setTimeout(function () { if (step === autoStart) { step++; render(); } }, 700));
      autoTimers.push(setTimeout(function () { if (step === autoStart + 1) { step++; render(); } }, 1400));
    }
    function reset() {
      stopAuto();
      visited = {};
      path = [];
      flowStep = 0;
      setActive("corpus");
      startAuto();
    }
    measureOutputMax();
    setActive("corpus");
    startAuto();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { lastMeasureWidth = 0; measureOutputMax(); }).catch(function () {});
    }
    return {
      update: function (state, meta) {
        if (meta && (meta.revisit || meta.subDir === 0)) return;
        reset();
      },
      next: function () {
        stopAuto();
        if (step < INPUTS[active].levels.length - 1) { step++; render(); return true; }
        var idx = ORDER.indexOf(active);
        if (idx >= 0 && idx < ORDER.length - 1) { setActive(ORDER[idx + 1]); return true; }
        return false;
      },
      prev: function () { return false; },
      hasNext: function () { return step < INPUTS[active].levels.length - 1 || ORDER.indexOf(active) < ORDER.length - 1; },
      hasPrev: function () { return false; },
      resize: function () { measureOutputMax(); },
      destroy: function () { stopAuto(); el.remove(); }
    };
  }
  core.register("fx", fxScene);
})();
