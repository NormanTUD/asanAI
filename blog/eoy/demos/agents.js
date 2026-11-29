(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;
  function agentsScene(root, api) {
    var DE = api.lang === "de";
    var STEPS = DE ? [
      { kind: "user", who: "Du", text: "Ich möchte eine Kaffeemaschine unter 50 € kaufen. Prüfe den Shop und rechne mir den Gesamtpreis mit Versand." },
      { kind: "tool", who: "Modell", text: "Ich öffne zuerst die Produktseite.", tool: "browser.goto(\"example.com/shop\")" },
      { kind: "tool", who: "Runtime", text: "Der Browser liefert HTML, noch keinen Screenshot.", tool: "browser.html()", result: "HTML · 4,2 KB · Produkttabelle" },
      { kind: "tool", who: "Modell", text: "Ich lese die Preise und suche die Versandregel.", tool: "rag.search(\"Versandkosten Kaffeemaschine\")" },
      { kind: "rag", who: "rag system2", text: "RAG legt zwei passende Chunks unsichtbar in den Kontext.", result: "2 Chunks · Versand 4,90 € · Lieferung morgen" },
      { kind: "tool", who: "Modell", text: "42 € plus 4,90 € Versand. Ich rechne es mit Python nach.", tool: "python3 -c \"print(42 + 4.90)\"" },
      { kind: "tool", who: "Runtime", text: "Python gibt den Gesamtpreis zurück.", result: "46.9" },
      { kind: "user", who: "Du", text: "Mach einen Screenshot als Beleg." },
      { kind: "shot", who: "Runtime", text: "Screenshot der Produktseite", tool: "screenshot()", result: "Seite geladen · 1280 × 800" },
      { kind: "tool", who: "Modell", text: "Ich schreibe Preis, Versand und Summe in result.txt.", tool: "write_file(\"result.txt\", \"Kaffeemaschine: 42 €; Versand: 4,90 €; gesamt: 46,90 €\")" },
      { kind: "tool", who: "Runtime", text: "Datei geschrieben", result: "ok · 68 Bytes" },
      { kind: "final", who: "Modell", text: "Die Kaffeemaschine kostet 42 €, mit 4,90 € Versand sind es 46,90 €. Der Screenshot und result.txt liegen bereit." }
    ] : [
      { kind: "user", who: "You", text: "I want a coffee machine under €50. Check the shop and calculate the total with shipping." },
      { kind: "tool", who: "Model", text: "First I open the product page.", tool: "browser.goto(\"example.com/shop\")" },
      { kind: "tool", who: "Runtime", text: "The browser returns HTML, not a screenshot yet.", tool: "browser.html()", result: "HTML · 4.2 KB · product table" },
      { kind: "tool", who: "Model", text: "I read the prices and look up the shipping rule.", tool: "rag.search(\"shipping cost coffee machine\")" },
      { kind: "rag", who: "rag system2", text: "RAG puts two matching chunks into the invisible context.", result: "2 chunks · shipping €4.90 · delivery tomorrow" },
      { kind: "tool", who: "Model", text: "€42 plus €4.90 shipping. I check it with Python.", tool: "python3 -c \"print(42 + 4.90)\"" },
      { kind: "tool", who: "Runtime", text: "Python returns the total.", result: "46.9" },
      { kind: "user", who: "You", text: "Take a screenshot as evidence." },
      { kind: "shot", who: "Runtime", text: "Screenshot of the product page", tool: "screenshot()", result: "page loaded · 1280 × 800" },
      { kind: "tool", who: "Model", text: "I write price, shipping and total to result.txt.", tool: "write_file(\"result.txt\", \"coffee machine: €42; shipping: €4.90; total: €46.90\")" },
      { kind: "tool", who: "Runtime", text: "File written", result: "ok · 68 bytes" },
      { kind: "final", who: "Model", text: "The coffee machine costs €42; with €4.90 shipping it is €46.90. The screenshot and result.txt are ready." }
    ];
    var READ = DE ? [
      "Der Auftrag steht im Kontext. Das Modell hat Werkzeuge, aber keinen direkten Zugriff auf den Browser.",
      "Das Modell schreibt einen Tool-Call: Öffne die Produktseite.",
      "Der Browser liefert HTML. Das Modell liest die Tabelle.",
      "Für die Versandkosten braucht es die Shop-Regeln. RAG sucht passende Chunks.",
      "RAG legt die Treffer unsichtbar in den Kontext; das Modell sieht nur den fertigen Text.",
      "Das Modell rechnet 42 + 4,90 mit Python nach.",
      "Python gibt 46.9 zurück; das Ergebnis steht wieder im Kontext.",
      "Der Nutzer entscheidet, wann ein Screenshot gemacht wird.",
      "Der Screenshot kommt als Bild in den Kontext.",
      "Das Modell schreibt die belegte Rechnung in result.txt.",
      "Die Runtime bestätigt: Datei geschrieben.",
      "Fertig: Preis, Versand und Gesamtpreis sind belegt; der Screenshot liegt vor."
    ] : [
      "The task is in the context. The model has tools, but no direct access to the browser.",
      "The model writes a tool call: open the product page.",
      "The browser returns HTML. The model reads the table.",
      "It needs the shipping rules. RAG searches for matching chunks.",
      "RAG puts the hits into the invisible context; the model sees only the finished text.",
      "The model checks 42 + 4.90 with Python.",
      "Python returns 46.9; the result is back in the context.",
      "The user decides when a screenshot is taken.",
      "The screenshot enters the context as an image.",
      "The model writes the grounded calculation to result.txt.",
      "The runtime confirms: file written.",
      "Done: price, shipping and total are grounded; the screenshot is ready."
    ];
    var step = 0;
    var el = document.createElement("div");
    el.className = "ls-agents-scene";
    el.innerHTML =
      '<div class="ls-agents-win" data-tip="' + (DE ? "Links der Kontext des Modells, rechts die Werkzeuge außerhalb davon." : "Left the model context, right the tools outside it.") + '">' +
        '<div class="ls-agents-winbar">' +
          '<span class="ls-agents-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="ls-agents-addr">agent · tools</span>' +
          '<span class="ls-agents-badge" data-tip="' + (DE ? "Dasselbe LLM; nur Kontext und Werkzeuge machen den Agenten aus." : "The same LLM; only context and tools make it an agent.") + '">' + (DE ? "Gleiches Modell" : "Same model") + '</span>' +
        '</div>' +
        '<div class="ls-agents-subline">' + (DE ? "Ein Agent kann dasselbe Modell verwenden; Kontext und Werkzeuge ändern sich." : "An agent can use the same model; context and tools change.") + '</div>' +
      '<div class="ls-agents-grid">' +
        '<section class="ls-agents-col is-chat" data-tip="' + (DE ? "Hier wächst der Kontext: Auftrag, Tool-Calls, Ergebnisse und Antworten." : "The context grows here: task, tool calls, results, and answers.") + '"><div class="ls-agents-col-head"><b>' + (DE ? "KI-Chat" : "AI chat") + '</b><span>' + (DE ? "Agent · Kontext" : "agent · context") + '</span></div><div class="ls-agents-context" aria-live="polite"></div><div class="ls-agents-compose"><span>' + (DE ? "Nachricht" : "Message") + '</span><i aria-hidden="true"></i></div></section>' +
        '<section class="ls-agents-col" data-tip="' + (DE ? "Die Runtime führt Befehle aus und schickt das Ergebnis zurück ins Modell." : "The runtime executes commands and sends the result back to the model.") + '"><div class="ls-agents-col-head"><b>' + (DE ? "Runtime" : "Runtime") + '</b><span>' + (DE ? "außerhalb des Modells" : "outside the model") + '</span></div><div class="ls-agents-runtime"><div class="ls-agents-terminal" aria-live="polite" data-tip="' + (DE ? "Befehle und ihre Ausgabe, etwa Browser, RAG und Python." : "Commands and their output, such as browser, RAG, and Python.") + '"></div><div class="ls-agents-prompt"><span>$</span><input type="text" class="ls-agents-input" placeholder="' + (DE ? "Befehl, z. B. python3 …" : "command, e.g. python3 …") + '" aria-label="' + (DE ? "Konsolenbefehl" : "Console command") + '"><button type="button" class="ls-btn ls-btn--tiny ls-agents-run">' + (DE ? "Ausführen" : "Run") + '</button></div><div class="ls-agents-shot" role="img" aria-label="' + (DE ? "Browser-Screenshot: Beispiel-Shop mit dem Preis 42 Euro." : "Browser screenshot: example shop with the price 42 euros.") + '" data-tip="' + (DE ? "Der Screenshot kommt erst auf deine Anweisung; das Modell sieht ihn als Bildtokens." : "The screenshot appears only on your command; the model sees it as image tokens.") + '">' +
          '<div class="ls-code-monitor"><div class="ls-code-frame"><div class="ls-code-screen"><div class="ls-code-desktop" style="background-image:url(\'' + (api.asset ? api.asset("opera.jpg") : "opera.jpg") + '\')">' +
            '<div class="ls-code-window ls-agents-browser">' +
              '<div class="ls-code-bar"><i></i><i></i><i></i><span>Browser</span></div>' +
              '<div class="ls-agents-address"><span class="ls-agents-lock">https</span>example.com/shop</div>' +
              '<div class="ls-agents-web"><div class="ls-agents-site-head"><b>' + (DE ? "Beispiel-Shop" : "Example Shop") + '</b><span>' + (DE ? "Start · Kaffee · Hilfe" : "Home · Coffee · Help") + '</span></div>' +
                '<div class="ls-agents-product"><div class="ls-agents-thumb" aria-hidden="true"></div><div class="ls-agents-product-info"><span class="ls-agents-product-name">' + (DE ? "Kaffeemaschine" : "Coffee machine") + '</span><span class="ls-agents-rating">★★★★☆ 4,6</span></div><strong>42 €</strong></div>' +
                '<div class="ls-agents-product"><div class="ls-agents-thumb" aria-hidden="true"></div><div class="ls-agents-product-info"><span class="ls-agents-product-name">' + (DE ? "Kaffeemühle" : "Coffee grinder") + '</span><span class="ls-agents-rating">★★★★☆ 4,3</span></div><strong>89 €</strong></div><div class="ls-agents-actions"><span class="ls-agents-buy">' + (DE ? "In den Warenkorb" : "Add to cart") + '</span><span class="ls-agents-ship">' + (DE ? "Lieferung morgen" : "Delivery tomorrow") + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="ls-code-taskbar"><span class="ls-code-start" aria-hidden="true">▦</span><span class="ls-code-task is-on" style="--task:#5c9baf" aria-hidden="true"></span><span class="ls-agents-taskname">Browser</span><span class="ls-code-clock">14:32</span></div>' +
          '</div></div></div></div>' +
        '</div><div class="ls-agents-html" hidden></div></div></section>' +
      '</div>' +
      '<div class="ls-agents-loop" data-tip="' + (DE ? "Der Kern des Agenten: Tool-Call, Ausführung, Ergebnis in den Kontext, weiter." : "The agent loop: tool call, execution, result into context, continue.") + '"><span>' + (DE ? "Tool-Call" : "tool call") + '</span><i>→</i><span>' + (DE ? "ausführen" : "execute") + '</span><i>→</i><span>' + (DE ? "Ergebnis in den Kontext" : "result into context") + '</span><i>→</i><span>' + (DE ? "weiter" : "continue") + '</span></div>' +
      '<div class="ls-agents-controls"><button type="button" class="ls-btn ls-btn--ghost ls-btn--tiny ls-agents-prev" data-tip="' + (DE ? "Einen Schritt zurück im Ablauf." : "One step back in the sequence.") + '">←</button><span class="ls-agents-progress" data-tip="' + (DE ? "Aktueller Schritt des Agenten." : "Current agent step.") + '"></span><button type="button" class="ls-btn ls-btn--primary ls-btn--tiny ls-agents-next" data-tip="' + (DE ? "Zeigt den nächsten Tool-Call oder das Ergebnis." : "Shows the next tool call or result.") + '">' + (DE ? "Nächster Schritt" : "Next step") + '</button></div>' +
      '<p class="ls-agents-readout"></p>' +
      '</div>';
    root.appendChild(el);
    var contextEl = el.querySelector(".ls-agents-context");
    var terminalEl = el.querySelector(".ls-agents-terminal");
    var terminalInput = el.querySelector(".ls-agents-input");
    var terminalRun = el.querySelector(".ls-agents-run");
    var manualLines = [];
    var shotEl = el.querySelector(".ls-agents-shot");
    var htmlEl = el.querySelector(".ls-agents-html");
    var progressEl = el.querySelector(".ls-agents-progress");
    var readoutEl = el.querySelector(".ls-agents-readout");
    var prevBtn = el.querySelector(".ls-agents-prev");
    var nextBtn = el.querySelector(".ls-agents-next");
    function esc(s) { return api.esc(s); }
    function toolHelp(tool) {
      if (!tool) return "";
      if (tool.indexOf("browser.goto") >= 0) return DE ? "browser.goto: öffnet eine URL im Browser. Ergebnis ist HTML, kein Screenshot." : "browser.goto: opens a URL in the browser. The result is HTML, not a screenshot.";
      if (tool.indexOf("browser.html") >= 0) return DE ? "browser.html: liest den HTML-Code der Seite." : "browser.html: reads the page HTML.";
      if (tool.indexOf("rag.search") >= 0) return DE ? "rag.search: sucht passende Chunks und legt sie unsichtbar in den Kontext." : "rag.search: finds matching chunks and puts them into the invisible context.";
      if (tool.indexOf("python3") >= 0) return DE ? "python3: führt Python aus; hier eine einfache Rechnung." : "python3: runs Python; here a simple calculation.";
      if (tool.indexOf("screenshot") >= 0) return DE ? "screenshot: macht ein Bildschirmfoto; das Bild kommt als Tokens in den Kontext." : "screenshot: takes a screenshot; the image enters the context as tokens.";
      if (tool.indexOf("write_file") >= 0) return DE ? "write_file: schreibt eine Datei auf der Runtime." : "write_file: writes a file on the runtime.";
      return DE ? "Tool-Call: ein Befehl an die Runtime." : "Tool call: a command for the runtime.";
    }
    function render() {
      var upTo = STEPS.slice(0, step + 1);
      var contextHtml = "";
      var terminal = [];
      upTo.forEach(function (s) {
        if (s.kind === "user") contextHtml += '<div class="ls-agents-msg is-user" data-tip="' + (DE ? "Deine Nachricht steht im Kontext und startet den Ablauf." : "Your message sits in the context and starts the sequence.") + '"><b>' + esc(s.who) + '</b><span>' + esc(s.text) + '</span></div>';
        else if (s.kind === "tool") {
          contextHtml += '<div class="ls-agents-msg is-model" data-tip="' + (DE ? "Die Modellantwort; ein Tool-Call ist Code für die Runtime." : "The model answer; a tool call is code for the runtime.") + '"><b>' + esc(s.who) + '</b><span>' + esc(s.text) + '</span>' + (s.tool ? '<code class="ls-agents-tool" data-tip="' + esc(toolHelp(s.tool)) + '">' + esc(s.tool) + '</code>' : '') + '</div>';
          if (s.tool) terminal.push('<span class="is-cmd" data-tip="' + esc(toolHelp(s.tool)) + '">$ ' + esc(s.tool) + '</span>');
          if (s.result) terminal.push('<span class="is-ok">' + esc(s.result) + '</span>');
        } else if (s.kind === "rag") {
          contextHtml += '<div class="ls-agents-msg is-rag" data-tip="' + (DE ? "RAG-Kontext, den das Modell nicht als Datei sieht." : "RAG context that the model does not see as a file.") + '"><b>' + esc(s.who) + '</b><span>' + esc(s.text) + '</span><code class="ls-agents-tool" data-tip="' + esc(toolHelp("rag.search")) + '">' + esc(s.result) + '</code></div>';
          terminal.push('<span class="is-cmd" data-tip="' + esc(toolHelp("rag.search")) + '">$ ' + esc(DE ? "rag.search(\"Versandkosten\")" : "rag.search(\"shipping cost\")") + '</span>');
          terminal.push('<span class="is-ok">' + esc(s.result) + '</span>');
        } else if (s.kind === "shot") {
          contextHtml += '<div class="ls-agents-msg is-model" data-tip="' + (DE ? "Das Bild wird als Tokens in den Kontext gehängt." : "The image is appended to the context as tokens.") + '"><b>' + esc(s.who) + '</b><span>' + esc(s.text) + '</span><span class="ls-agents-image">' + (DE ? "Bildtokens im Kontext · 1280 × 800" : "image tokens in context · 1280 × 800") + '</span></div>';
          terminal.push('<span class="is-cmd">$ ' + esc(s.tool) + '</span>');
          terminal.push('<span class="is-ok">' + esc(s.result) + '</span>');
        } else if (s.kind === "final") {
          contextHtml += '<div class="ls-agents-msg is-final" data-tip="' + (DE ? "Die abschließende Antwort nach mehreren Tool-Schritten." : "The final answer after several tool steps.") + '"><b>' + esc(s.who) + '</b><span>' + esc(s.text) + '</span></div>';
        }
      });
      contextEl.innerHTML = contextHtml;
      manualLines.forEach(function (line) {
        terminal.push('<span class="is-cmd" data-tip="' + esc(toolHelp(line.cmd)) + '">$ ' + esc(line.cmd) + '</span><span class="is-ok">' + esc(line.out) + '</span>');
      });
      terminalEl.innerHTML = terminal.join("") || '<span class="is-cmd">$ console bereit</span><span class="is-ok">' + (DE ? "gib einen Befehl ein …" : "type a command …") + '</span>';
      var browserStep = 1, shotStep = 8;
      STEPS.forEach(function (item, i) {
        if (item.tool && item.tool.indexOf("browser.goto") >= 0) browserStep = i;
        if (item.kind === "shot") shotStep = i;
      });
      shotEl.hidden = step < shotStep;
      htmlEl.hidden = step < browserStep || step >= shotStep;
      shotEl.classList.toggle("is-pulsing", step === shotStep);
      if (step >= browserStep && step < shotStep) {
        htmlEl.innerHTML = '<div class="ls-agents-html-head">' + (DE ? "HTML-Ausschnitt · Produkttabelle" : "HTML excerpt · product table") + '</div><pre class="ls-agents-html-code">' +
          '<span class="ls-agents-tag">&lt;table&gt;</span>\n' +
          '  <span class="ls-agents-tag">&lt;tr&gt;</span><span class="ls-agents-tag">&lt;td&gt;</span>Kaffeemaschine<span class="ls-agents-tag">&lt;/td&gt;</span><span class="ls-agents-tag">&lt;td&gt;</span>42 €<span class="ls-agents-tag">&lt;/td&gt;</span><span class="ls-agents-tag">&lt;/tr&gt;</span>\n' +
          '  <span class="ls-agents-tag">&lt;tr&gt;</span><span class="ls-agents-tag">&lt;td&gt;</span>Kaffeemühle<span class="ls-agents-tag">&lt;/td&gt;</span><span class="ls-agents-tag">&lt;td&gt;</span>89 €<span class="ls-agents-tag">&lt;/td&gt;</span><span class="ls-agents-tag">&lt;/tr&gt;</span>\n' +
          '  <span class="ls-agents-ellipsis">…</span>\n' +
          '<span class="ls-agents-tag">&lt;/table&gt;</span></pre>';
      }
      progressEl.textContent = (step + 1) + " / " + STEPS.length;
      readoutEl.textContent = READ[step];
      prevBtn.disabled = step === 0;
      nextBtn.textContent = step === STEPS.length - 1 ? (DE ? "Fertig" : "Done") : (DE ? "Nächster Schritt" : "Next step");
      el.querySelector(".ls-agents-loop").classList.toggle("is-active", step > 0 && step < STEPS.length - 1);
      contextEl.scrollTop = contextEl.scrollHeight;
    }
    function setStep(next) {
      step = Math.max(0, Math.min(STEPS.length - 1, next));
      render();
    }
    function runManual() {
      if (!terminalInput) return;
      var cmd = terminalInput.value.trim();
      if (!cmd) return;
      var out = DE ? "simuliert · ok" : "simulated · ok";
      if (/python3|bc/.test(cmd) && /42|4[.,]9/.test(cmd)) out = "46.9";
      else if (/browser\.goto/.test(cmd)) out = DE ? "Seite geladen · HTML" : "page loaded · HTML";
      else if (/screenshot/.test(cmd)) out = DE ? "Screenshot · 1280 × 800" : "screenshot · 1280 × 800";
      else if (/rag\.search/.test(cmd)) out = DE ? "2 Chunks unsichtbar im Kontext" : "2 chunks in the invisible context";
      manualLines.push({ cmd: cmd, out: out });
      terminalInput.value = "";
      render();
      if (terminalEl) terminalEl.scrollTop = terminalEl.scrollHeight;
    }
    if (terminalRun) terminalRun.addEventListener("click", runManual);
    if (terminalInput) terminalInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); runManual(); } });
    prevBtn.addEventListener("click", function () { setStep(step - 1); });
    nextBtn.addEventListener("click", function () { setStep(step + 1); });
    render();
    return {
      update: function (s) { if (s && typeof s.step === "number") setStep(s.step); },
      next: function () {
        if (step < STEPS.length - 1) { setStep(step + 1); return true; }
        return false;
      },
      prev: function () {
        if (step > 0) { setStep(step - 1); return true; }
        return false;
      },
      hasNext: function () { return step < STEPS.length - 1; },
      hasPrev: function () { return step > 0; },
      resize: function () {},
      pause: function () {},
      resume: function () {},
      destroy: function () {
        el.remove();
      }
    };
  }
  core.register("agents", agentsScene);
})();
