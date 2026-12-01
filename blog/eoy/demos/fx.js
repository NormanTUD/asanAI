(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function fxScene(root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-bs-fx ls-fx ls-fx-simple";
    var esc = core.esc;
    var MAX_STEP = 6;

    var INPUTS = {
      corpus: {
        label: DE ? "Vervollständigen" : "Complete",
        tag: DE ? "Phase 1 · Pretraining" : "Phase 1 · pretraining",
        sub: DE ? "nächster Token" : "next token",
        size: DE ? "Milliarden Tokens" : "billions of tokens",
        dataset: DE ? "Pretraining-Daten" : "pretraining data",
        prompt: DE ? "Paris ist die Hauptstadt des Landes an der Seine und politisches Zentrum; der Staat im Westen Europas ist " : "Paris is the capital of the country on the Seine and its political centre; the state in Western Europe is ",
        target: DE ? "Frankreich" : "France",
        note: DE ? "Jedes Beispiel zieht die Gewichte ein Stück in Richtung des nächsten Tokens." : "Every example pulls the weights toward the next token."
      },
      first: {
        label: DE ? "Frage → Antwort" : "Question → answer",
        tag: DE ? "Phase 2 · Fine-tuning" : "Phase 2 · fine-tuning",
        sub: DE ? "Dialog" : "dialogue",
        size: DE ? "Im Vergleich zum Pretraining sehr wenige" : "very few compared with pretraining",
        dataset: DE ? "Fine-tuning-Daten" : "fine-tuning data",
        prompt: DE ? "Was ist die Hauptstadt von Frankreich?" : "What is the capital of France?",
        target: "Paris",
        note: DE ? "Die Frageform wird gelernt; die Antwort kommt aus dem Pretraining." : "The question form is learned; the answer comes from pretraining."
      }
    };

    var CANDIDATES = {
      corpus: [DE ? "Frankreich" : "France", "Paris", "Rom"],
      first: ["Paris", "Lyon", "Rom"]
    };
    var TEST_TERMS = DE ? ["Paris", "Frankreich", "Rom", "Lyon", "Mailand"] : ["Paris", "France", "Rome", "Lyon", "Milan"];
    var WIKI = {
      de: '<span class="tok-tag">&lt;p&gt;</span> <span class="tok-tag">&lt;b&gt;</span><span class="tok-big">Paris</span><span class="tok-tag">&lt;/b&gt;</span> ist die <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Hauptstadt"</span><span class="tok-tag">&gt;</span>Hauptstadt<span class="tok-tag">&lt;/a&gt;</span> des Landes an der <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Seine"</span><span class="tok-tag">&gt;</span>Seine<span class="tok-tag">&lt;/a&gt;</span> und politisches Zentrum; der Staat im Westen Europas ist ',
      en: '<span class="tok-tag">&lt;p&gt;</span> <span class="tok-tag">&lt;b&gt;</span><span class="tok-big">Paris</span><span class="tok-tag">&lt;/b&gt;</span> is the <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Capital_city"</span><span class="tok-tag">&gt;</span>capital<span class="tok-tag">&lt;/a&gt;</span> of the country on the <span class="tok-tag">&lt;a</span> <span class="tok-attr">href</span>=<span class="tok-str">"/wiki/Seine"</span><span class="tok-tag">&gt;</span>Seine<span class="tok-tag">&lt;/a&gt;</span> and its political centre; the state in Western Europe is '
    };
    var LOSS = [2.70, 2.38, 2.08, 1.79, 1.51, 1.24, 0.99, 0.76, 0.57, 0.41, 0.30, 0.22, 0.17];

    function phaseButton(name) {
      var input = INPUTS[name];
      return '<button type="button" class="ls-fx-switch-btn' + (name === "corpus" ? " is-on" : "") + '" data-fx-input="' + name + '">' +
        '<b>' + input.tag + '</b><span>' + input.label + ' · ' + input.sub + '</span><small>' + input.size + '</small></button>';
    }

    el.innerHTML =
      '<p class="ls-fx-intro">f<sub>θ</sub>(x) ' + (DE ? "lernt aus Daten. Jedes Beispiel zieht die Gewichte ein kleines Stück; die Form bleibt gleich." : "learns from data. Every example pulls the weights a little; the form stays the same.") + '</p>' +
      '<div class="ls-fx-switch" role="group" aria-label="' + (DE ? "Trainingsphasen" : "Training phases") + '">' +
        phaseButton("corpus") + phaseButton("first") +
      '</div>' +
      '<div class="ls-fx-stage">' +
        '<div class="ls-fx-model">' +
          '<div class="ls-fx-core" data-tip="' + (DE ? "Der Transformer mit dem echten Input in fθ." : "The transformer with the real input inside fθ.") + '">' +
            '<div class="ls-fx-core-node">' +
              '<div class="ls-fx-promptmode"><span class="ls-fx-core-sentence">f<sub>θ</sub>(&quot;<span class="ls-fx-sentence"></span>&quot;)</span><span class="ls-fx-underbrace"><i></i><em class="ls-fx-underlabel"></em></span></div>' +
              '<div class="ls-fx-codemode" hidden><div class="ls-fx-code-line"><span class="ls-fx-code-f">f<sub>θ</sub></span><span class="ls-fx-code-paren">(</span><pre class="ls-fx-code"><code class="ls-fx-wiki-code"></code></pre><span class="ls-fx-code-paren ls-fx-code-paren--close">)</span></div><span class="ls-fx-underbrace ls-fx-underbrace--code"><i></i><em class="ls-fx-underlabel ls-fx-underlabel--code"></em></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="ls-bs-fx-bar ls-fx-controls"><button type="button" class="ls-btn ls-bs-fx-nudge">' + (DE ? "Trainingsschritt" : "Training step") + '</button><span class="ls-bs-fx-readout" aria-live="polite"></span></div>' +
          '<div class="ls-fx-loss" aria-label="' + (DE ? "Trainings-Loss" : "Training loss") + '" title="' + (DE ? "Der Graph zeigt, wie falsch das Modell liegt: je niedriger, desto besser." : "The graph shows how wrong the model is: lower is better.") + '"><div class="ls-fx-loss-meta"><span>' + (DE ? "Trainings-Loss" : "Training loss") + '</span><b class="ls-fx-loss-val">2.70</b><small>' + (DE ? "niedriger = besser" : "lower = better") + '</small></div><div class="ls-fx-loss-chart"><svg viewBox="0 0 360 58" role="img"><line class="ls-fx-loss-grid" x1="8" y1="46" x2="352" y2="46"></line><line class="ls-fx-loss-grid" x1="8" y1="30" x2="352" y2="30"></line><line class="ls-fx-loss-grid" x1="8" y1="14" x2="352" y2="14"></line><path class="ls-fx-loss-area" d=""></path><path class="ls-fx-loss-line" d=""></path><g class="ls-fx-loss-points"></g><circle class="ls-fx-loss-dot" cx="8" cy="8" r="3"></circle></svg></div><p class="ls-fx-loss-desc">' + (DE ? "Der Graph zeigt, wie falsch das Modell liegt: je niedriger, desto besser." : "The graph shows how wrong the model is: lower is better.") + '</p></div>' +
        '</div>' +
        '<div class="ls-fx-output" data-tip="' + (DE ? "Ausgabe: die Wahrscheinlichkeit des nächsten Tokens." : "Output: the probability of the next token.") + '">' +
          '<div class="ls-fx-output-head"><span>' + (DE ? "P(nächstes Token)" : "P(next token)") + '</span><small class="ls-fx-output-meta"></small></div>' +
          '<div class="ls-bs-fx-cands"></div>' +
          '<p class="ls-fx-note" data-fx-note></p>' +
        '</div>' +
      '</div>' +
      '<section class="ls-fx-tests" aria-label="' + (DE ? "Drei Testfragen" : "Three test questions") + '">' +
        '<div class="ls-fx-tests-head"><b>' + (DE ? "Testfragen" : "Test questions") + '</b><span>' + (DE ? "grün = richtig · rot = falsch" : "green = correct · red = wrong") + '</span></div>' +
        '<p class="ls-fx-tests-note ls-fx-note-long">' + (DE ? "<b>Phase 1:</b> Quellcode, Wikipedia, Bücher und sehr viele verschiedene Texte. Das Modell weiß danach viel, kann aber noch nicht reden.<br><b>Phase 2:</b> Gespräche und sehr spezifische Aufgaben. Es lernt die Fragen aus den Trainingsdatensätzen und, weil es gelernt hat, wie eine Frage aussieht, kann es auch andere Fragen beantworten. Im Fine-Tuning bekommt es außerdem Aufgaben wie <i>„Schreib mir ein Programm, das XYZ macht“</i> und direkt darunter die Antwort <code>&lt;html&gt;…&lt;/html&gt;</code>. Es lernt daran nicht diese eine Seite auswendig, sondern das Muster: Aufgabe, dann Code. Später kann es darum auch für ein neues Thema eine Seite bauen, ohne dass man ihm genau diese Seite gezeigt hat. Dabei greift es auf das Wissen aus Phase 1 zurück: Wikipedia, Bücher, Code, alles, worüber es gelesen hat.<br>Beide Phasen trainieren dasselbe Modell.<br><b>Testfragen trainieren nie:</b> Test 1 und 2 prüfen, wie gut es bekannte Daten wiedergibt; Test 3 prüft neue Daten. Die Italien-Frage war nicht im Training; den Rom-Artikel hat das Modell gelesen und das Frageformat gelernt." : "<b>Phase 1:</b> source code, Wikipedia, books and very many different texts. The model knows a lot afterwards, but cannot yet talk.<br><b>Phase 2:</b> dialogues and very specific tasks. It learns the questions from the training datasets and, because it has learned what a question looks like, it can answer other questions too. Fine-tuning also gives it tasks such as <i>“Write me a program that does XYZ”</i> with the answer <code>&lt;html&gt;…&lt;/html&gt;</code> directly below. It does not memorise that one page; it learns the pattern: task, then code. Later it can therefore build a page for a new topic without having been shown exactly that page. It draws on the knowledge from phase 1: Wikipedia, books, code, everything it has read.<br>Both phases train the same model.<br><b>Test questions never train:</b> tests 1 and 2 check how well it reproduces known data; test 3 checks new data. The Italy question was not in training; the model read the Rome article and learned the question format.") + '</p>' +
        '<p class="ls-fx-tests-note ls-fx-note-short">' + (DE ? "<b>Phase 1:</b> Code, Wikipedia, Bücher → viel Wissen.<br><b>Phase 2:</b> Fragen aus den Trainingsdaten → Antworten; gelernt, wie eine Frage aussieht → auch neue Fragen. Dazu Aufgaben wie „Schreib mir ein Programm, das XYZ macht“ plus <code>&lt;html&gt;…&lt;/html&gt;</code>: Es lernt das Muster Aufgabe→Code und baut später neue Seiten aus seinem Wissen, ohne dass man ihm genau diese Seite gezeigt hat.<br><b>Testfragen trainieren nie:</b> Test 1/2 = bekannte Daten, Test 3 = neue Daten. Italien war nicht im Training; Rom-Artikel und Frageformat gelernt." : "<b>Phase 1:</b> code, Wikipedia, books → much knowledge.<br><b>Phase 2:</b> questions from training data → answers; learned what a question looks like → new questions too. Tasks such as “Write me a program that does XYZ” plus <code>&lt;html&gt;…&lt;/html&gt;</code> teach the pattern task→code; later it builds new pages from its knowledge without having been shown exactly that page.<br><b>Test questions never train:</b> tests 1/2 = known data, test 3 = new data. Italy was not in training; learned the Rome article and question format.") + '</p>' +
        '<div class="ls-fx-testgrid"></div>' +
      '</section>';

    root.appendChild(el);
    var inputs = el.querySelectorAll("[data-fx-input]");
    var sentenceEl = el.querySelector(".ls-fx-sentence");
    var promptMode = el.querySelector(".ls-fx-promptmode");
    var codeMode = el.querySelector(".ls-fx-codemode");
    var underlabel = el.querySelector(".ls-fx-underlabel");
    var underlabelCode = el.querySelector(".ls-fx-underlabel--code");
    var wikiCode = el.querySelector(".ls-fx-wiki-code");
    var candsEl = el.querySelector(".ls-bs-fx-cands");
    var outputMeta = el.querySelector(".ls-fx-output-meta");
    var noteEl = el.querySelector("[data-fx-note]");
    var testGrid = el.querySelector(".ls-fx-testgrid");
    var readout = el.querySelector(".ls-bs-fx-readout");
    var btn = el.querySelector(".ls-bs-fx-nudge");
    var lossVal = el.querySelector(".ls-fx-loss-val");
    var lossLine = el.querySelector(".ls-fx-loss-line");
    var lossArea = el.querySelector(".ls-fx-loss-area");
    var lossPoints = el.querySelector(".ls-fx-loss-points");
    var lossDot = el.querySelector(".ls-fx-loss-dot");
    var active = "corpus";
    var renderedActive = null;
    var phaseStep = { corpus: 0, first: 0 };
    var extra = 0;
    var jitter = [0, 0, 0];
    var drift = [0, 0, 0];
    var lossJitter = 0;
    var bars = [], pcts = [];

    function currentStep() { return phaseStep[active]; }
    function totalStep() { return phaseStep.corpus + phaseStep.first; }
    function norm(values) {
      var sum = values.reduce(function (a, b) { return a + b; }, 0) || 1;
      return values.map(function (v) { return Math.max(0, v / sum * 100); });
    }
    function mainProbabilities() {
      var base;
      if (active === "corpus") {
        var t = phaseStep.corpus / MAX_STEP;
        base = [18 + 76 * t, 58 - 54 * t, 24 - 20 * t];
      } else {
        var u = phaseStep.first / MAX_STEP;
        base = [12 + 76 * u, 52 - 42 * u, 36 - 26 * u];
      }
      return norm(base.map(function (v, i) { return v + jitter[i]; }));
    }
    function spreadAll(words, probs) {
      var floor = 0.45;
      return norm(TEST_TERMS.map(function (term) {
        var i = words.indexOf(term);
        return i >= 0 ? probs[i] : floor;
      }));
    }
    function testData() {
      var t1 = phaseStep.corpus / MAX_STEP;
      var t2 = phaseStep.first / MAX_STEP;
      var q1 = norm([58 - 54 * t1 + jitter[0] + drift[0] * 0.55, 18 + 70 * t1 + jitter[1] + drift[1] * 0.55, 24 - 16 * t1 + jitter[2] + drift[2] * 0.55]);
      var fade = 1 - t2;
      var q2 = norm([52 - 42 * t2 + jitter[0] + drift[0] * fade, 12 + 64 * t2 + jitter[1] + drift[1] * fade, 36 - 22 * t2 + jitter[2] + drift[2] * fade]);
      var q3 = norm([46 - 30 * t2 + jitter[0] + drift[0] * fade, 8 + 44 * t2 + jitter[1] + drift[1] * fade, 46 - 34 * t2 + jitter[2] + drift[2] * fade]);
      var words1 = DE ? ["Paris", "Frankreich", "Rom"] : ["Paris", "France", "Rome"];
      var words2 = ["Lyon", "Paris", DE ? "Rom" : "Rome"];
      var words3 = DE ? ["Mailand", "Rom", "Paris"] : ["Milan", "Rome", "Paris"];
      return [
        { kind: DE ? "Phase 1 · Vervollständigen" : "Phase 1 · complete", q: DE ? "Paris ist die Hauptstadt des Landes an der Seine und politisches Zentrum; der Staat im Westen Europas ist" : "Paris is the capital of the country on the Seine and its political centre; the state in Western Europe is", correct: DE ? "Frankreich" : "France", words: TEST_TERMS, probs: spreadAll(words1, q1) },
        { kind: DE ? "Phase 2 · Frage" : "Phase 2 · question", q: DE ? "Was ist die Hauptstadt von Frankreich?" : "What is the capital of France?", correct: "Paris", words: TEST_TERMS, probs: spreadAll(words2, q2) },
        { kind: DE ? "Neu · nicht trainiert" : "New · not trained", q: DE ? "Was ist die Hauptstadt von Italien?" : "What is the capital of Italy?", correct: DE ? "Rom" : "Rome", words: TEST_TERMS, probs: spreadAll(words3, q3) }
      ];
    }

    function paintInput(name) {
      active = name;
      extra = 0;
      jitter = [0, 0, 0];
      drift = [0, 0, 0];
      lossJitter = 0;
      renderedActive = null;
      inputs.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fx-input") === name); });
      sentenceEl.textContent = INPUTS[name].prompt;
      render();
    }

    function drawCandidates() {
      var probs = mainProbabilities();
      if (renderedActive !== active) {
        renderedActive = active;
        candsEl.innerHTML = CANDIDATES[active].map(function (name, i) {
          var good = name === INPUTS[active].target || (active === "corpus" && i === 0);
          return '<div class="ls-bs-fx-cand ' + (good ? "is-good" : i === 1 ? "is-mid" : "is-bad") + '">' +
            '<span class="ls-fx-cand-word">' + esc(name) + '</span>' +
            '<span class="ls-fx-cand-meter"><i><b data-fx-bar></b></i></span>' +
            '<em class="ls-fx-cand-pct" data-fx-pct>0 %</em></div>';
        }).join("");
        bars = candsEl.querySelectorAll("[data-fx-bar]");
        pcts = candsEl.querySelectorAll("[data-fx-pct]");
        requestAnimationFrame(function () {
          for (var i = 0; i < bars.length; i++) {
            bars[i].style.width = probs[i].toFixed(1) + "%";
            if (pcts[i]) pcts[i].textContent = Math.round(probs[i]) + " %";
          }
        });
        return;
      }
      for (var j = 0; j < bars.length; j++) {
        bars[j].style.width = probs[j].toFixed(1) + "%";
        if (pcts[j]) pcts[j].textContent = Math.round(probs[j]) + " %";
      }
    }

    function drawTests() {
      var data = testData();
      var head = '<div class="ls-fx-tmatrix-head"><span class="ls-fx-ttermhead">Token</span>' +
        data.map(function (t) {
          var top = t.probs.indexOf(Math.max.apply(null, t.probs));
          var answer = t.words[top];
          var confidence = Math.round(t.probs[top]);
          var ok = answer === t.correct;
          return '<span class="ls-fx-tphase ' + (ok ? "is-correct" : "is-wrong") + '">' +
            '<b class="ls-fx-tphase-kind">' + esc(t.kind) + '</b>' +
            '<p class="ls-fx-tphase-q">f<sub>θ</sub>(&quot;' + esc(t.q) + '&quot;)</p>' +
            '<span class="ls-fx-tphase-answer"><b>' + esc(answer) + '</b><span>' + confidence + '% ' + (DE ? "sicher" : "confidence") + '</span><em>' + (ok ? (DE ? "richtig" : "correct") : (DE ? "falsch" : "wrong")) + '</em></span>' +
            '<span class="ls-fx-tphase-target">' + (DE ? "Ziel: " : "target: ") + esc(t.correct) + '</span></span>';
        }).join("") + '</div>';
      var rows = TEST_TERMS.map(function (term, termIndex) {
        var cells = data.map(function (t) {
          var p = t.probs[termIndex];
          var ok = term === t.correct;
          var target = ok ? 100 : 0;
          return '<span class="ls-fx-tcell ' + (ok ? "is-correct" : "is-wrong") + '"><i class="ls-fx-tbar"><span class="ls-fx-ttarget" style="width:' + target + '%"></span><b style="width:' + p.toFixed(1) + '%"></b></i><small>' + Math.round(p) + '%</small></span>';
        }).join("");
        return '<div class="ls-fx-trow"><b class="ls-fx-tterm">' + esc(term) + '</b>' + cells + '</div>';
      }).join("");
      testGrid.innerHTML = '<div class="ls-fx-tmatrix">' + head + rows + '</div>' +
        '<p class="ls-fx-tlegend">' + (DE ? "Grün = richtige Antwort, unabhängig vom Wert; rot = falsch; goldene Spur = gewünschtes Ziel." : "green = correct answer, regardless of value; red = wrong; gold track = desired target.") + '</p>';
    }

    function renderContext() {
      var isCode = active === "corpus";
      promptMode.hidden = isCode;
      codeMode.hidden = !isCode;
      underlabel.textContent = DE ? "Trainingsbeispiel" : "training example";
      underlabelCode.textContent = DE ? "Der Anfang eines (fiktiven) Enzyklopädie-Artikels über Paris" : "the beginning of a (fictitious) encyclopædia article about Paris";
      if (isCode) wikiCode.innerHTML = DE ? WIKI.de : WIKI.en;
    }

    function renderLoss() {
      var shown = Math.min(LOSS.length - 1, totalStep());
      var visible = LOSS.slice(0, shown + 1);
      if (extra > 0 && shown === LOSS.length - 1) {
        visible[visible.length - 1] = Math.max(0.06, LOSS[shown] + lossJitter);
      }
      var x0 = 8, x1 = 352, y0 = 48, y1 = 8;
      var xStep = (x1 - x0) / (LOSS.length - 1);
      var points = visible.map(function (v, i) {
        var x = x0 + i * xStep;
        var y = y1 + (1 - v / 2.8) * (46 - y1);
        return { x: x, y: y };
      });
      var line = points.map(function (p, i) { return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" ");
      var area = "M" + x0 + " " + y0 + " " + points.map(function (p) { return "L" + p.x.toFixed(1) + " " + p.y.toFixed(1); }).join(" ") + " L" + points[points.length - 1].x.toFixed(1) + " " + y0 + " Z";
      lossLine.setAttribute("d", line);
      lossArea.setAttribute("d", area);
      lossPoints.innerHTML = points.map(function (p) { return '<circle class="ls-fx-loss-point" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="1.8"></circle>'; }).join("");
      var last = points[points.length - 1];
      lossDot.setAttribute("cx", last.x.toFixed(1));
      lossDot.setAttribute("cy", last.y.toFixed(1));
      lossVal.textContent = visible[visible.length - 1].toFixed(2);
    }

    function render() {
      el.classList.toggle("is-jitter", extra > 0);
      drawCandidates();
      drawTests();
      renderContext();
      renderLoss();
      var step = currentStep();
      var maxed = step >= MAX_STEP;
      outputMeta.textContent = (DE ? "Schritt " : "step ") + step + " / " + MAX_STEP + (extra > 0 ? (DE ? " · fluktuiert" : " · fluctuating") : "");
      noteEl.textContent = INPUTS[active].dataset + ": " + INPUTS[active].note;
      btn.disabled = false;
      btn.textContent = maxed && active === "corpus"
        ? (DE ? "Weiter: Fine-tuning" : "Next: fine-tuning")
        : maxed
          ? (DE ? "Weiter trainieren" : "Train further")
          : (DE ? "Trainingsschritt" : "Training step");
      readout.classList.remove("is-good", "is-bad");
      if (maxed && active === "corpus") {
        readout.textContent = DE ? "Phase 1 abgeschlossen: Sätze vervollständigen sitzt. Fragen kann es noch nicht." : "Phase 1 complete: sentence completion works. Questions still fail.";
      } else if (maxed) {
        readout.classList.add("is-good");
        readout.textContent = (DE ? "Es beantwortet bekannte Fragen und, weil es das Aufgabenformat gelernt hat, auch neue. Aus dem Fine-Tuning-Code baut es jetzt eigene HTML-Seiten." : "It answers known questions and, because it has learned the task format, new ones too. From the fine-tuning code it now builds its own HTML pages.") + (extra > 0 ? (DE ? " · Werte fluktuieren leicht." : " · values fluctuate slightly.") : "");
      } else if (active === "corpus") {
        readout.textContent = DE ? "Phase 1 · Schritt " + step + "/" + MAX_STEP + ": Der Satz wird langsam gelernt." : "Phase 1 · step " + step + "/" + MAX_STEP + ": the sentence is being learned.";
      } else {
        readout.textContent = DE ? "Phase 2 · Schritt " + step + "/" + MAX_STEP + ": Fragen und Dialoge kommen dazu." : "Phase 2 · step " + step + "/" + MAX_STEP + ": questions and dialogue are added.";
      }
    }

    function rollJitter() {
      jitter = [
        (Math.random() * 2 - 1) * 2.2,
        (Math.random() * 2 - 1) * 2.2,
        (Math.random() * 2 - 1) * 2.2
      ];
      lossJitter = (Math.random() * 2 - 1) * 0.018;
    }
    function rollDrift() {
      drift = [
        (Math.random() * 2 - 1) * 4.5,
        (Math.random() * 2 - 1) * 4.5,
        (Math.random() * 2 - 1) * 4.5
      ];
    }
    function train() {
      if (currentStep() >= MAX_STEP) {
        if (active === "corpus") {
          paintInput("first");
          return;
        }
        extra++;
        rollJitter();
        render();
        return;
      }
      phaseStep[active]++;
      rollDrift();
      render();
    }

    function pageMatch() {
      return location.pathname.match(/^(.*\/)(\d+)(?:\.php)?(\/?)$/);
    }
    function canNextPage() {
      var m = pageMatch();
      if (!m) return false;
      var n = parseInt(m[2], 10);
      return isFinite(n) && n < 31;
    }
    function clearFxReturn() {
      try {
        sessionStorage.removeItem("eoy_fx_return");
        sessionStorage.removeItem("eoy_fx_state");
      } catch (e) {}
    }
    function rememberFxReturn() {
      try {
        var m = pageMatch();
        if (m && parseInt(m[2], 10) === 2) {
          sessionStorage.setItem("eoy_fx_return", "1");
          sessionStorage.setItem("eoy_fx_state", JSON.stringify({ phaseStep: phaseStep, active: active, extra: extra }));
        }
      } catch (e) {}
    }
    function canPrevPage() {
      var m = pageMatch();
      if (!m) return false;
      var n = parseInt(m[2], 10);
      return isFinite(n) && n > 1;
    }
    function prevPage() {
      var m = pageMatch();
      if (!m) return false;
      var n = parseInt(m[2], 10);
      if (!isFinite(n) || n <= 1) return false;
      var suffix = /\.php$/.test(location.pathname) ? ".php" : "";
      clearFxReturn();
      location.href = m[1] + (n - 1) + suffix + m[3] + location.search;
      return true;
    }
    function nextPage() {
      var m = pageMatch();
      if (!m) return false;
      var n = parseInt(m[2], 10);
      if (!isFinite(n) || n >= 31) return false;
      var suffix = /\.php$/.test(location.pathname) ? ".php" : "";
      try {
        if (n === 2) {
          sessionStorage.setItem("eoy_fx_return", "1");
          sessionStorage.setItem("eoy_fx_state", JSON.stringify({ phaseStep: phaseStep, active: active, extra: extra }));
        }
      } catch (e) {}
      location.href = m[1] + (n + 1) + suffix + m[3] + location.search;
      return true;
    }
    inputs.forEach(function (b) {
      b.addEventListener("click", function () { paintInput(b.getAttribute("data-fx-input")); });
    });
    btn.addEventListener("click", train);

    paintInput("corpus");
    try {
      if (window.sessionStorage && sessionStorage.getItem("eoy_fx_return") === "1") {
        var saved = null;
        try { saved = JSON.parse(sessionStorage.getItem("eoy_fx_state") || "null"); } catch (e2) {}
        sessionStorage.removeItem("eoy_fx_return");
        sessionStorage.removeItem("eoy_fx_state");
        if (saved && saved.phaseStep) {
          phaseStep.corpus = Math.max(0, Math.min(MAX_STEP, parseInt(saved.phaseStep.corpus, 10) || 0));
          phaseStep.first = Math.max(0, Math.min(MAX_STEP, parseInt(saved.phaseStep.first, 10) || 0));
          active = saved.active === "first" ? "first" : "corpus";
          extra = Math.max(0, parseInt(saved.extra, 10) || 0);
          inputs.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fx-input") === active); });
          sentenceEl.textContent = INPUTS[active].prompt;
          renderedActive = null;
          render();
        }
        setTimeout(function () { if (window.LearnSys && LearnSys.go) LearnSys.go(0, 0, 1); }, 0);
      }
    } catch (e) {}

    return {
      update: function (state, meta) { if (meta && meta.revisit) return; paintInput(active); },
      next: function () {
        if (currentStep() < MAX_STEP) { train(); return true; }
        if (active === "corpus") { paintInput("first"); return true; }
        rememberFxReturn();
        return false;
      },
      prev: function () {
        if (active === "first") {
          if (phaseStep.first > 0) { phaseStep.first--; render(); return true; }
          if (phaseStep.corpus > 0) { paintInput("corpus"); return true; }
        } else if (phaseStep.corpus > 0) {
          phaseStep.corpus--;
          render();
          return true;
        }
        clearFxReturn();
        return false;
      },
      hasNext: function () { return currentStep() < MAX_STEP || active === "corpus" || canNextPage(); },
      hasPrev: function () { return canPrevPage(); },
      resize: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("fx", fxScene);
})();
