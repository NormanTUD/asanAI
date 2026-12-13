/*
 * LearnSys 2.0 — Ten Minutes reading and demo layer.
 * Public API: LearnSys.mount, .defineDemo, .scene, .util, .motion, .prefs.
 * A demo factory is (root, api) -> { update, resize?, destroy?, getScene? }.
 * Static content belongs on .ls-canvas--static; changing content on
 * .ls-canvas--dynamic. Step changes animate only the changed objects;
 * day changes may morph the dynamic layer. See LEARN_SYSTEM.md.
 */
"use strict";
(function () {
  var LS = {};
  var KEY = "tm_learnsys_pref_v1";
  var LANG = "de";
  var S = null;
  var STRINGS = {
    de: {
      position: "Position", positionOf: "Position {n} von {total}",
      of: "von", step: "Schritt", stepOf: "Schritt {n} / {total}",
      prevStep: "Vorheriger Schritt", nextStep: "Nächster Schritt",
      prevDay: "Vorheriger Tag", nextDay: "Nächster Tag",
      back: "Zurück", forward: "Weiter", depth: "Tiefe",
      short: "Kurz", standard: "Standard", deep: "Tief", all: "Alles",
      path: "Weg", allPaths: "Alle Wege", text: "Text",
      textSmaller: "Text kleiner", textLarger: "Text größer",
      demoLarge: "Demo groß", showText: "Text zeigen",
      day: "Tag", days: "Tage", noDays: "Noch keine Tage.", noSteps: "Keine Folien sichtbar.",
      demoNotFound: "Demo nicht gefunden: ",
      deepDive: "Tiefer eintauchen", question: "Frage", questions: "Fragen",
      context: "Kontext", oneLevel: "Eine Ebene tiefer", sources: "Quellen",
      moreInLesson: "Mehr in der Lektion →", clickExample: "Klicken für ein Beispiel",
      watch: "Beobachte", defaultHint: "", navHint: "Weiter",
      helpTitle: "Tastatur und Position", helpStep: "Schritt zurück / vor",
      helpDay: "Tag zurück / vor", helpJump: "Fünf Schritte zurück / vor", helpUndo: "Letztes Token zurücknehmen (Demo)",
      helpPos: "Position, auch mehrstellig (z. B. 1 1)",
      helpHome: "Erster / letzter Tag", helpMix: "Anderer Mix",
      helpDepth: "Tiefe öffnen", helpDown: "Nächste zugeklappte Box öffnen", helpFocus: "Demo groß",
      helpFont: "Text größer / kleiner", helpScroll: "Am Textende scrollen: nächster / voriger Schritt", helpHelp: "Hilfe öffnen / schließen",
      interactiveDemo: "Interaktive Demo", stepRail: "Schrittleiste",
      depthQuestions: "{n} Fragen", depthQuestion: "{n} Frage", questionIndex: "Fragen", questionContext: "Was ist der Kontext?", questionDeep: "Warum ist das so?",
      textSize: "Textgröße", mixLabel: "Mix",
      calendar: "Alle Folien", calendarTitle: "Folienübersicht", calendarSearch: "Folien durchsuchen", calendarNoResults: "Keine Folien gefunden.", close: "Schließen",
      titleTable: "Titelübersicht DE/EN", titleTableHint: "Markdown-Tabelle aller 31 Tage mit deutschen und englischen Titeln.", copyTable: "Tabelle kopieren",
      moreKnowledge: "Mehr erfahren",
            continuation: "Fortsetzung", originalText: "Bisheriger Text",
      edit: "Text bearbeiten", editing: "Text bearbeiten", exitEdit: "Fertig", openAllBoxes: "Alle Boxen öffnen",
      save: "Speichern", saved: "Gespeichert", copy: "Kopieren", copied: "Kopiert",
      reset: "Zurücksetzen", resetDone: "Zurückgesetzt",
      sentenceCount: "{n} Sätze", sentenceOver: "max. {n} sichtbar, der Rest wandert nach „Mehr erfahren“",
      shortTextLabel: "Kurztext", headingLabel: "Überschrift", kickerLabel: "Kicker", watchLabel: "Beobachte", shortTextHint: "Drei bis fünf Sätze. Alles Weitere gehört in „Mehr erfahren“.",
      questionGroups: "Fragegruppen", addGroup: "Fragegruppe", addQuestion: "Frage", addChildQuestion: "Unterfrage",
      newGroup: "Neue Fragegruppe", newQuestion: "Neue Frage",
      questionTitle: "Frage", questionBody: "Antwort", formula: "Formel (LaTeX)",
      addSource: "Quelle", sourceLabel: "Titel", sourceUrl: "URL", sourceWhy: "Begründung",
      newSource: "Neue Quelle", removeSource: "Quelle entfernen", editHint: "E bearbeiten",
      copyHint: "Kopiere die Bearbeitung und schicke sie weiter.", exportEmpty: "Noch nichts bearbeitet.",
      exportJSON: "JSON ↓", importJSON: "JSON ↑", exportTitle: "Geänderte Texte als JSON speichern", importTitle: "JSON laden", exportOk: "JSON gespeichert", importOk: "JSON geladen", importError: "JSON konnte nicht gelesen werden",
      soloDemo: "Demo solo", jsonTitle: "Alle Änderungen", jsonHint: "Nur minimale Änderungen. Jede Änderung auf Deutsch und Englisch anwenden; fehlende Sprache übersetzen.", download: "Herunterladen", layoutSlides: "Folien", copyLink: "Link", linkCopied: "Link kopiert", layoutTitle: "Folien anordnen", layoutHint: "Verschieben, ausblenden, Unterfolien zu Folien machen.", splitSubsteps: "Aufteilen", mergeSubsteps: "Zusammenführen", hiddenSlides: "Ausgeblendet", resetLayout: "Layout zurücksetzen", promoted: "Unterfolie", moveUp: "Nach oben", moveDown: "Nach unten", hideSlide: "Ausblenden", showSlide: "Einblenden"
    },
    en: {
      position: "Position", positionOf: "Position {n} of {total}",
      of: "of", step: "Step", stepOf: "Step {n} / {total}",
      prevStep: "Previous step", nextStep: "Next step",
      prevDay: "Previous day", nextDay: "Next day",
      back: "Back", forward: "Next", depth: "Depth",
      short: "Short", standard: "Standard", deep: "Deep", all: "All",
      path: "Path", allPaths: "All paths", text: "Text",
      textSmaller: "Smaller text", textLarger: "Larger text",
      demoLarge: "Large demo", showText: "Show text",
      day: "Day", days: "Days", noDays: "No days yet.", noSteps: "No visible slides.",
      demoNotFound: "Demo not found: ",
      deepDive: "Go deeper", question: "question", questions: "questions",
      context: "Context", oneLevel: "One level deeper", sources: "Sources",
      moreInLesson: "More in the lesson →", clickExample: "Click for an example",
      watch: "Watch", defaultHint: "", navHint: "Next",
      helpTitle: "Keyboard and position", helpStep: "Step back / forward",
      helpDay: "Day back / forward", helpJump: "Five steps back / forward", helpUndo: "Undo the last token (demo)",
      helpPos: "Position, multi-digit (e.g. 1 1)",
      helpHome: "First / last day", helpMix: "Another mix",
      helpDepth: "Open depth", helpDown: "Open the next collapsed box", helpFocus: "Large demo",
      helpFont: "Text larger / smaller", helpScroll: "Scroll at the text edge: next / previous step", helpHelp: "Open / close help",
      interactiveDemo: "Interactive demo", stepRail: "Step rail",
      depthQuestions: "{n} questions", depthQuestion: "{n} question", questionIndex: "Questions", questionContext: "What is the context?", questionDeep: "Why is that so?",
      textSize: "Text size", mixLabel: "Mix",
      calendar: "All slides", calendarTitle: "Slide overview", calendarSearch: "Search slides", calendarNoResults: "No slides found.", close: "Close",
      titleTable: "Title overview DE/EN", titleTableHint: "Markdown table of all 31 days with German and English titles.", copyTable: "Copy table",
      moreKnowledge: "Learn more",
            continuation: "Continuation", originalText: "Previous text",
      edit: "Edit text", editing: "Edit text", exitEdit: "Done", openAllBoxes: "Open all boxes",
      save: "Save", saved: "Saved", copy: "Copy", copied: "Copied",
      reset: "Reset", resetDone: "Reset",
      sentenceCount: "{n} sentences", sentenceOver: "max. {n} visible, the rest moves to “Learn more”",
      shortTextLabel: "Short text", headingLabel: "Heading", kickerLabel: "Kicker", watchLabel: "Watch", shortTextHint: "Three to five sentences. Everything else belongs in “Learn more”.",
      questionGroups: "Question groups", addGroup: "Question group", addQuestion: "Question", addChildQuestion: "Sub-question",
      newGroup: "New question group", newQuestion: "New question",
      questionTitle: "Question", questionBody: "Answer", formula: "Formula (LaTeX)",
      addSource: "Source", sourceLabel: "Title", sourceUrl: "URL", sourceWhy: "Why it matters",
      newSource: "New source", removeSource: "Remove source", editHint: "E to edit",
      copyHint: "Copy the edit and pass it on.", exportEmpty: "Nothing edited yet.",
      exportJSON: "JSON ↓", importJSON: "JSON ↑", exportTitle: "Save changed texts as JSON", importTitle: "Load JSON", exportOk: "JSON saved", importOk: "JSON loaded", importError: "Could not read JSON",
      soloDemo: "Demo solo", jsonTitle: "All changes", jsonHint: "Minimal changes only. Apply every change to German and English; translate the missing language.", download: "Download", layoutSlides: "Slides", copyLink: "Link", linkCopied: "Link copied", layoutTitle: "Arrange slides", layoutHint: "Move, hide, and turn sub-slides into slides.", splitSubsteps: "Split", mergeSubsteps: "Merge", hiddenSlides: "Hidden", resetLayout: "Reset layout", promoted: "Sub-slide", moveUp: "Move up", moveDown: "Move down", hideSlide: "Hide", showSlide: "Show"
    }
  };
  function setLang(lang) {
    LANG = lang === "en" ? "en" : "de";
    S = STRINGS[LANG];
    if (typeof document !== "undefined") document.documentElement.lang = LANG;
  }
  function t(key, vars) {
    var out = (S && S[key]) || STRINGS.de[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) {
      out = out.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
    });
    return out;
  }
  var root = null;
  var cfg = null;
  var pendingNext = false;
  var pendingPrev = false;
  var state = { track: "all", depth: "standard", font: 1, day: 0, step: 0, substep: 0, edit: false };
  var lastNav = "";
  var lastNextAt = 0, motionSpeedTimer = 0;
  function accelerateMotion() {
    var now = performance.now();
    if (lastNextAt && now - lastNextAt < 700) {
      LS.motion.speed = 2.6;
      clearTimeout(motionSpeedTimer);
      motionSpeedTimer = setTimeout(function () { LS.motion.speed = 1; motionSpeedTimer = 0; }, 900);
    }
    lastNextAt = now;
  }
  var LOCAL_EDITOR = false;
  var HIDE_EXPAND_ALL = false;
  var stepMemory = {};
  var EOY_DEMO_KEY = "tm_learnsys_eoy_demo_v1";
  var MAX_TEASER_SENTENCES = 5;
  var LOREM = {
    de: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ein abstraktes Beispiel: $f\\colon X \\to Y$. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
    en: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. An abstract example: $f\\colon X \\to Y$. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris."
  };
  var TEXT_KEY = "tm_learnsys_text_v1";
  var LAYOUT_KEY = "tm_learnsys_layout_v1";
  var REV_KEY = "tm_learnsys_data_rev_v1";
  var textOverlay = { de: {}, en: {} };
  var layoutOverlay = {};
  var editorDoc = null;
  var editorCtx = null;
  var editorSaveTimer = 0;
  var editFormMode = false;
  var typesetTimer = 0;
  var demo = null;
  var palette = null;
  var currentDemoDay = null;
  var lastDemoDay = null;
  var lastDemoStep = null;
  var lastDemoSub = null;
  var lastMountedScene = null;
  var visitedDemoPositions = {};
  var lastAppliedScene = null;
  var lastAppliedPositionKey = null;
  // Number of forward steps a demo took inside the current slide position.
  // Used to undo demo-internal steps before falling back to a page change.
  var demoStepDepth = 0;
  var currentDemoConfig = null;
  var demoLoaderShownAt = 0;
  var demoLoaderTimer = 0;
  var els = {};
  var tipTimer = 0;
  var tipTerm = null;
  var cueObserver = null;
  var lastDepthHTML = "";
  var cueSuppressUntil = 0;
  var cuesArmed = false;
  var ignoreScroll = false;
  var scrollNavAt = 0;
  var posCount = 10;
  var posBuffer = "";
  var posTimer = 0;
  var lastPosCount = -1;
  var suppressHash = false;
  var hashBound = false;
  var booted = false;
  var navHintDismissed = false;
  var navHintHideTimer = 0;
  var substepAnims = [];
  var substepSafetyTimer = 0;
  var textSwapTimer = 0;

  var FONT_LEVELS = [
    { id: "s", label: "Klein", body: 15, title: 24, small: 11 },
    { id: "m", label: "Normal", body: 17, title: 28, small: 12 },
    { id: "l", label: "Groß", body: 19, title: 32, small: 13 },
    { id: "xl", label: "Sehr groß", body: 21, title: 36, small: 14 },
    { id: "xxl", label: "Maximal", body: 23, title: 40, small: 15 }
  ];
  var FONT_MIN = 0, FONT_MAX = FONT_LEVELS.length - 1;
  function normalizeFont(v) {
    v = parseInt(v, 10);
    if (!isFinite(v)) return 1;
    return clamp(v, FONT_MIN, FONT_MAX);
  }
  function fontPx(role) {
    var body = FONT_LEVELS[normalizeFont(state.font)].body;
    var px = body;
    if (role === "micro") px = body * .58;
    else if (role === "ui") px = body * .82;
    else if (role === "ui-sm") px = body * .72;
    else if (role === "readout") px = body * .95;
    else if (role === "canvas") px = body * .68;
    else if (role === "canvas-sm") px = body * .58;
    return Math.max(9, Math.round(px * 10) / 10);
  }
  var TRACK_LABEL = {};
  var GLOSSARY = {
    matrix: {
      label: "Matrix",
      short: "Ein Gitter aus Zahlen. Jede Zeile und Spalte hat eine Bedeutung.",
      long: "Eine Matrix ist ein rechteckiges Gitter aus Zahlen. In einem Bild kann eine 3×3-Matrix ein kleiner Pixelausschnitt sein; in einem Netz ist eine Gewichtsmatrix eine gelernte Abbildung von einem Vektor auf einen anderen. Die Form sagt, was hineingeht und was herauskommt: eine 3×3-Matrix bildet drei Zahlen auf drei Zahlen ab.",
      lesson: "computer_vision",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g fill="none" stroke="#004b6f" stroke-width="1.2"><rect x="12" y="10" width="30" height="24"/><rect x="45" y="10" width="30" height="24"/><rect x="78" y="10" width="30" height="24"/><rect x="12" y="37" width="30" height="24"/><rect x="45" y="37" width="30" height="24"/><rect x="78" y="37" width="30" height="24"/><rect x="12" y="64" width="30" height="10"/><rect x="45" y="64" width="30" height="10"/><rect x="78" y="64" width="30" height="10"/></g><g fill="#004b6f" font-family="Barlow,sans-serif" font-size="10" text-anchor="middle"><text x="27" y="26">1</text><text x="60" y="26">0</text><text x="93" y="26">2</text><text x="27" y="53">0</text><text x="60" y="53">1</text><text x="93" y="53">0</text><text x="27" y="71">2</text><text x="60" y="71">0</text><text x="93" y="71">1</text></g></svg>'
    },
    vektor: {
      label: "Vektor",
      short: "Eine Liste von Zahlen, die einen Punkt oder eine Richtung beschreibt.",
      long: "Ein Vektor ist eine geordnete Liste von Zahlen. Als Punkt gelesen, sagt er, wo etwas liegt; als Pfeil gelesen, sagt er, wohin es zeigt. Ein Token wird im Modell zu einem Vektor, weil das Modell nur mit Zahlen rechnen kann. Die Richtung ist oft wichtiger als die Länge: Zwei Vektoren können unterschiedlich lang sein und trotzdem in dieselbe Richtung zeigen.",
      lesson: "embeddinglab",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g stroke="#dbe3e0" stroke-width="1"><line x1="12" y1="70" x2="108" y2="70"/><line x1="12" y1="12" x2="12" y2="70"/></g><line x1="12" y1="70" x2="92" y2="24" stroke="#1275ac" stroke-width="2.4"/><circle cx="92" cy="24" r="4" fill="#63a44b"/><text x="70" y="66" fill="#627476" font-family="Open Sans,sans-serif" font-size="9">v = (3, 2)</text></svg>'
    },
    token: {
      label: "Token",
      short: "Ein Stück Text, das das Modell als Zahl liest.",
      long: "Ein Token ist ein Stück Text aus einem festen Vokabular: ein Wort, ein Wortteil, ein Satzzeichen oder ein Byte. Das Modell sieht nicht die Buchstaben, sondern die ID des Tokens. Deshalb kann es Wörter, die es nie gesehen hat, aus bekannten Teilen zusammensetzen, und deshalb ist Rechtschreibung für das Modell eine Rekonstruktion.",
      lesson: "tokenizerlab",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g font-family="Open Sans,sans-serif" font-size="9"><rect x="6" y="24" width="30" height="22" fill="#eef7f4" stroke="#63a44b"/><text x="10" y="38" fill="#1f5a3b">un</text><rect x="40" y="24" width="40" height="22" fill="#f5faff" stroke="#1275ac"/><text x="44" y="38" fill="#004b6f">believ</text><rect x="84" y="24" width="30" height="22" fill="#f5f2fb" stroke="#9185be"/><text x="88" y="38" fill="#4a3f73">able</text></g></svg>'
    },
    attention: {
      label: "Attention",
      short: "Ein Mechanismus, der Tokens gewichtet und Information zwischen ihnen bewegt.",
      long: "Attention lässt jedes Token die anderen lesen. Aus einem Query und den Keys entstehen Scores; Softmax macht daraus Gewichte, die zu 1 summieren. Die Ausgabe ist eine gewichtete Mischung der Values. Das ist ein endliches Budget: Wenn ein Token mehr bekommt, bekommt jedes andere weniger.",
      lesson: "attentionlab",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g fill="#627476" font-family="Open Sans,sans-serif" font-size="8"><text x="10" y="72">she</text><text x="46" y="72">Maria</text><text x="84" y="72">bank</text></g><g fill="none" stroke="#1275ac"><path d="M18 64 Q40 20 54 64" stroke-width="1.2" opacity=".35"/><path d="M18 64 Q48 10 54 64" stroke-width="3.4" opacity=".95"/><path d="M18 64 Q60 30 92 64" stroke-width="2" opacity=".6"/></g><circle cx="18" cy="64" r="3" fill="#004b6f"/></svg>'
    },
    softmax: {
      label: "Softmax",
      short: "Macht aus Scores eine Verteilung, die zu 1 summiert.",
      long: "Softmax exponiert jeden Score, sodass alle Werte positiv werden, und teilt durch die Summe. Die Reihenfolge bleibt erhalten, der größte Score bekommt die meiste Masse. Verschiebt man alle Scores um dieselbe Konstante, ändert sich nichts; deshalb zieht man vorher das Maximum ab. Die Basis e ist Konvention.",
      lesson: "transformer",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g fill="#63a44b"><rect x="12" y="46" width="12" height="24"/><rect x="30" y="36" width="12" height="34"/><rect x="48" y="24" width="12" height="46"/><rect x="66" y="38" width="12" height="32"/><rect x="84" y="52" width="12" height="18"/></g><line x1="10" y1="70" x2="110" y2="70" stroke="#004b6f"/><text x="44" y="16" fill="#627476" font-family="Open Sans,sans-serif" font-size="8">Σ = 1</text></svg>'
    },
    residual: {
      label: "Residual Stream",
      short: "Ein laufender Vektor, in den jede Schicht ein Update schreibt.",
      long: "Der Residual Stream ist der gemeinsame Vektor eines Tokens. Jede Schicht liest ihn, berechnet ein Update und addiert es. Nichts wird überschrieben. Das gibt dem Gradienten einen kurzen Pfad zurück und erlaubt es späten Schichten, die ursprüngliche Information noch zu sehen.",
      lesson: "transformer",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><line x1="14" y1="58" x2="106" y2="58" stroke="#004b6f" stroke-width="2"/><g fill="#fff" stroke="#1275ac"><rect x="20" y="40" width="18" height="18"/><rect x="46" y="40" width="18" height="18"/><rect x="72" y="40" width="18" height="18"/></g><g fill="#004b6f" font-family="Open Sans,sans-serif" font-size="8"><text x="22" y="52">+A</text><text x="48" y="52">+M</text><text x="74" y="52">+A</text></g><path d="M14 58 Q60 18 106 58" fill="none" stroke="#63a44b" stroke-width="1.2" opacity=".6"/></svg>'
    },
    embedding: {
      label: "Embedding",
      short: "Ein gelernter Vektor für ein Token.",
      long: "Ein Embedding ist eine Zeile in einer gelernten Tabelle: Token-ID hinein, Vektor heraus. Wörter mit ähnlichen Kontexten bekommen ähnliche Vektoren. Die Tabelle ist nur der Start; Attention und das FFN schreiben den Vektor danach um.",
      lesson: "embeddinglab",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g fill="#63a44b"><circle cx="28" cy="28" r="4"/><circle cx="48" cy="24" r="4"/><circle cx="66" cy="30" r="4"/><circle cx="86" cy="22" r="4"/></g><g fill="#1275ac"><circle cx="34" cy="54" r="4"/><circle cx="54" cy="60" r="4"/><circle cx="74" cy="52" r="4"/><circle cx="94" cy="58" r="4"/></g><g stroke="#9185be" stroke-width="1" stroke-dasharray="3 3"><line x1="28" y1="28" x2="34" y2="54"/><line x1="48" y1="24" x2="54" y2="60"/></g></svg>'
    },
    kernel: {
      label: "Kernel",
      short: "Ein kleines Fenster gelernter Gewichte, das über ein Bild gleitet.",
      long: "Ein Kernel ist eine kleine Matrix, zum Beispiel 3×3. An jeder Bildposition werden die Pixel unter dem Fenster mit den Kernel-Gewichten multipliziert und summiert. Derselbe Kernel wird überall wiederverwendet; deshalb lernt das Netz ein Muster einmal und erkennt es an vielen Stellen.",
      lesson: "computer_vision",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><rect x="10" y="14" width="60" height="60" fill="#f7f9f8" stroke="#dbe3e0"/><g stroke="#b9c8c3"><line x1="30" y1="14" x2="30" y2="74"/><line x1="50" y1="14" x2="50" y2="74"/><line x1="10" y1="34" x2="70" y2="34"/><line x1="10" y1="54" x2="70" y2="54"/></g><rect x="27" y="31" width="26" height="26" fill="none" stroke="#63a44b" stroke-width="2.4"/><g fill="#004b6f" font-family="Barlow,sans-serif" font-size="10"><text x="80" y="34">-1</text><text x="98" y="34">0</text><text x="80" y="50">1</text><text x="98" y="50">0</text></g></svg>'
    },
    gradient: {
      label: "Gradient",
      short: "Die Richtung, in die der Fehler am stärksten steigt.",
      long: "Der Gradient zeigt bergauf. Der Optimizer geht in die Gegenrichtung, weil er den Fehler kleiner machen will. Die Lernrate entscheidet, wie weit er geht. In einem tiefen Netz wird der Gradient mit der Kettenregel von der Ausgabe zurück zu jedem Parameter berechnet.",
      lesson: "minimalneuron",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M10 66 Q40 10 110 66" fill="none" stroke="#004b6f" stroke-width="2"/><circle cx="58" cy="34" r="4" fill="#63a44b"/><line x1="58" y1="34" x2="82" y2="52" stroke="#9f9700" stroke-width="2"/><polygon points="82,52 76,50 80,46" fill="#9f9700"/><text x="64" y="30" fill="#627476" font-family="Open Sans,sans-serif" font-size="8">-∇L</text></svg>'
    },
    loss: {
      label: "Loss",
      short: "Eine Zahl, die sagt, wie falsch das Modell liegt.",
      long: "Der Loss macht aus einer Vorhersage ein Lernsignal. Bei einer Linie ist es oft der mittlere quadratische Fehler; bei einem Klassifikator die Kreuzentropie. Der Loss definiert eine Fläche: Jede Parameterwahl ist ein Punkt, die Höhe ist der Fehler.",
      lesson: "minimalneuron",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M10 20 Q60 100 110 20" fill="none" stroke="#004b6f" stroke-width="2"/><g stroke="#dbe3e0"><line x1="12" y1="70" x2="108" y2="70"/><line x1="12" y1="14" x2="12" y2="70"/></g><circle cx="60" cy="60" r="4" fill="#9185be"/><text x="66" y="58" fill="#627476" font-family="Open Sans,sans-serif" font-size="8">Minimum</text></svg>'
    },
    parameter: {
      label: "Parameter",
      short: "Eine Zahl, die das Modell während des Trainings ändern darf.",
      long: "Parameter sind die Regler eines Modells: Gewichte und Biases. Das Training sucht Werte, die den Loss senken. Ein großes Modell hat Milliarden solcher Zahlen; keine davon bedeutet allein etwas, erst ihr Zusammenspiel erzeugt das Verhalten.",
      lesson: "minimalneuron",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g stroke="#004b6f" stroke-width="2"><line x1="14" y1="42" x2="106" y2="42"/></g><g fill="#63a44b"><circle cx="30" cy="42" r="6"/><circle cx="62" cy="42" r="6"/><circle cx="92" cy="42" r="6"/></g><g fill="#627476" font-family="Open Sans,sans-serif" font-size="8"><text x="22" y="64">a</text><text x="54" y="64">b</text><text x="84" y="64">c</text></g></svg>'
    },
    layer: {
      label: "Layer",
      short: "Eine Stufe, die den Vektor transformiert.",
      long: "Ein Layer nimmt einen Vektor, verändert ihn und gibt ihn weiter. Im Transformer besteht eine Schicht aus Attention, FFN, Residualverbindung und Normalisierung. Die Struktur wiederholt sich, die gelernten Gewichte jeder Schicht sind verschieden.",
      lesson: "deeplearninglab",
      svg: '<svg viewBox="0 0 120 84" aria-hidden="true"><g fill="#fff" stroke="#1275ac"><rect x="18" y="46" width="24" height="16"/><rect x="48" y="46" width="24" height="16"/><rect x="78" y="46" width="24" height="16"/></g><g stroke="#63a44b" stroke-width="1.4"><line x1="42" y1="54" x2="48" y2="54"/><line x1="72" y1="54" x2="78" y2="54"/></g><text x="22" y="36" fill="#627476" font-family="Open Sans,sans-serif" font-size="8">x</text><text x="82" y="36" fill="#627476" font-family="Open Sans,sans-serif" font-size="8">x + f(x)</text></svg>'
    }
  };

  var GLOSSARY_ALIASES = {
    "matrix": "matrix", "matrizen": "matrix", "matrixen": "matrix",
    "vektor": "vektor", "vektoren": "vektor", "vector": "vektor", "vectors": "vektor",
    "token": "token", "tokens": "token",
    "attention": "attention", "aufmerksamkeit": "attention",
    "softmax": "softmax",
    "residual stream": "residual", "residual": "residual",
    "embedding": "embedding", "embeddings": "embedding",
    "kernel": "kernel", "filter": "kernel",
    "gradient": "gradient", "gradienten": "gradient",
    "loss": "loss", "fehler": "loss",
    "parameter": "parameter", "gewichte": "parameter", "weights": "parameter",
    "layer": "layer", "schicht": "layer", "schichten": "layer"
  };
  var GLOSSARY_EN = {
    matrix: {
      label: "Matrix",
      short: "A grid of numbers. Each row and column has a meaning.",
      long: "A matrix is a rectangular grid of numbers. A 3×3 matrix can be a small pixel patch; in a network a weight matrix is a learned map from one vector to another. The shape says what goes in and what comes out: a 3×3 matrix maps three numbers to three numbers."
    },
    vektor: {
      label: "Vector",
      short: "A list of numbers that describes a point or a direction.",
      long: "A vector is an ordered list of numbers. Read as a point, it says where something is; read as an arrow, it says where it points. A token becomes a vector because the model can only compute with numbers. Direction often matters more than length: two vectors can differ in length and still point the same way."
    },
    token: {
      label: "Token",
      short: "A piece of text that the model reads as a number.",
      long: "A token is a piece of text from a fixed vocabulary: a word, a word piece, a punctuation mark, or a byte. The model sees the token ID, not the letters. That is why it can build unseen words from known pieces, and why spelling is a reconstruction."
    },
    attention: {
      label: "Attention",
      short: "A mechanism that weights tokens and moves information between them.",
      long: "Attention lets every token read the others. A query and the keys produce scores; softmax turns them into weights that sum to one. The output is a weighted mix of the values. It is a finite budget: more for one token means less for the others."
    },
    softmax: {
      label: "Softmax",
      short: "Turns scores into a distribution that sums to one.",
      long: "Softmax exponentiates every score so all values become positive, then divides by the sum. The order is preserved, and the largest score gets the most mass. Shifting all scores by the same constant changes nothing, so the maximum is often subtracted first. The base e is a convention."
    },
    residual: {
      label: "Residual Stream",
      short: "A running vector that every layer writes an update into.",
      long: "The residual stream is a token's shared vector. Every layer reads it, computes an update, and adds it. Nothing is overwritten. That gives gradients a short path back and lets late layers still see the original signal."
    },
    embedding: {
      label: "Embedding",
      short: "A learned vector for a token.",
      long: "An embedding is a row in a learned table: token ID in, vector out. Words with similar contexts get similar vectors. The table is only the start; attention and the FFN rewrite the vector afterwards."
    },
    kernel: {
      label: "Kernel",
      short: "A small window of learned weights that slides over an image.",
      long: "A kernel is a small matrix, for example 3×3. At every image position the pixels under the window are multiplied by the kernel weights and summed. The same kernel is reused everywhere, so a pattern is learned once and recognised in many places."
    },
    gradient: {
      label: "Gradient",
      short: "The direction in which the loss rises most steeply.",
      long: "The gradient points uphill. The optimizer walks the other way to make the loss smaller. The learning rate decides how far it goes. In a deep network the gradient is computed backwards from the output to every parameter with the chain rule."
    },
    loss: {
      label: "Loss",
      short: "A number that says how wrong the model is.",
      long: "The loss turns a prediction into a learning signal. For a line it is often mean squared error; for a classifier, cross-entropy. The loss defines a surface: each parameter choice is a point, the height is the error."
    },
    parameter: {
      label: "Parameter",
      short: "A number the model may change during training.",
      long: "Parameters are the model's knobs: weights and biases. Training searches for values that lower the loss. A large model has billions of them; no single one means anything on its own, only their interplay creates the behaviour."
    },
    layer: {
      label: "Layer",
      short: "A stage that transforms the vector.",
      long: "A layer takes a vector, changes it, and passes it on. In a transformer a layer is attention, FFN, residual connection, and normalization. The structure repeats; each layer has its own learned weights."
    }
  };
  function glossary(id) {
    var g = GLOSSARY[id];
    if (!g) return null;
    if (LANG === "en" && GLOSSARY_EN[id]) {
      var e = GLOSSARY_EN[id];
      return { label: e.label, short: e.short, long: e.long, lesson: g.lesson, svg: g.svg };
    }
    return g;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function textHTML(s) {
    return esc(s).replace(/\n/g, "<br>");
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function normSpace(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function foldText(value) {
    var s = String(value == null ? "" : value).toLowerCase()
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    return s;
  }
  function termId(raw) {
    var k = normSpace(raw).toLowerCase();
    return GLOSSARY_ALIASES[k] || k.replace(/[^a-z0-9]+/g, "-");
  }
  function termHTML(text) {
    return String(text).split(/(\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\))/g).map(function (part) {
      var lm = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) {
        var href = lm[2];
        if (!/^(https?:\/\/|\.{0,2}\/|#|[A-Za-z0-9_-]+\.php)/.test(href)) return esc(lm[1]);
        var external = /^https?:\/\//.test(href);
        return '<a href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '>' + esc(lm[1]) + '</a>';
      }
      var m = part.match(/^\[\[([^\]]+)\]\]$/);
      if (!m) return textHTML(part);
      var id = termId(m[1]);
      var label = m[1];
      var g = glossary(id);
      if (!g) return textHTML(label);
      return '<span class="ls-term-wrap">' +
        '<button type="button" class="ls-term" data-term="' + esc(id) + '">' + esc(label) + '</button>' +
        '<span class="ls-term-note" hidden>' +
          '<span class="ls-term-def">' + esc(g.long) + '</span>' +
          '<span class="ls-term-visual">' + g.svg + '</span>' +
          '<a class="ls-term-link" href="' + esc(g.lesson) + '">' + esc(t("moreInLesson")) + '</a>' +
        '</span>' +
      '</span>';
    }).join("");
  }
  function richText(text) {
    return String(text).split(/(<\/?[bi]>)/i).map(function (part) {
      if (/^<b>$/i.test(part)) return "<strong>";
      if (/^<\/b>$/i.test(part)) return "</strong>";
      if (/^<i>$/i.test(part)) return "<em>";
      if (/^<\/i>$/i.test(part)) return "</em>";
      return termHTML(part);
    }).join("");
  }
  function inlineMath(tex) {
    return '<span class="ls-math ls-math--inline" data-tex="' + esc(tex) + '" data-tex-display="false"><code class="ls-tex-source">' + esc(tex) + '</code></span>';
  }
  function titleHTML(text) {
    return String(text == null ? "" : text).split(/(\$[^$]+\$)/g).map(function (part) {
      if (part.length > 1 && part.charAt(0) === "$" && part.charAt(part.length - 1) === "$") {
        return inlineMath(part.slice(1, -1));
      }
      return richText(part);
    }).join("");
  }
  function watchHTML(text) {
    return String(text == null ? "" : text).split(/(\$\$[\s\S]*?\$\$|\$[^$]+\$)/g).map(function (part) {
      if (part.length > 4 && part.slice(0, 2) === "$$" && part.slice(-2) === "$$") {
        return mathBlock(part.slice(2, -2), true);
      }
      if (part.length > 2 && part.charAt(0) === "$" && part.charAt(part.length - 1) === "$") {
        return inlineMath(part.slice(1, -1));
      }
      return richText(part);
    }).join("");
  }
  function proseBlock(text) {
    return String(text == null ? "" : text).split(/\n{2,}/).map(function (block) {
      if (block.length > 4 && block.slice(0, 2) === "$$" && block.slice(-2) === "$$") {
        return mathBlock(block.slice(2, -2), true);
      }
      return '<p>' + block.split(/(\$[^$]+\$)/g).map(function (part) {
        if (part.length > 1 && part.charAt(0) === "$" && part.charAt(part.length - 1) === "$") {
          return inlineMath(part.slice(1, -1));
        }
        return richText(part);
      }).join("") + '</p>';
    }).join("");
  }

  function activeDay() {
    if (!cfg || !cfg.days) return null;
    return cfg.days[state.day] || cfg.days[0] || null;
  }
  function activeStep() {
    var d = activeDay();
    return stepAt(d, state.step) || (d.steps && d.steps[0]) || null;
  }
  function activeView() {
    var base = activeStep();
    if (base && base.substeps && base.substeps[state.substep]) return base.substeps[state.substep];
    return base;
  }
  function layoutEntry(day, entry) {
    if (typeof entry === "number") entry = String(entry);
    entry = String(entry == null ? "" : entry);
    if (/^\d+$/.test(entry)) {
      var n = parseInt(entry, 10);
      return n >= 0 && n < day.steps.length ? String(n) : null;
    }
    var match = entry.match(/^(\d+)\.(\d+)$/);
    if (!match) return null;
    var step = parseInt(match[1], 10);
    var sub = parseInt(match[2], 10);
    var base = day.steps[step];
    if (!base || !base.substeps || !base.substeps[sub]) return null;
    return step + "." + sub;
  }
  function layoutFor(day) {
    var total = day && day.steps ? day.steps.length : 0;
    var id = day && day.id;
    var raw = id && layoutOverlay ? layoutOverlay[id] : null;
    var orderRaw = raw && Array.isArray(raw.order) ? raw.order : [];
    var order = [];
    var seen = {};
    orderRaw.forEach(function (e) {
      var key = layoutEntry(day, e);
      if (key != null && !seen[key]) { seen[key] = 1; order.push(key); }
    });
    for (var i = 0; i < total; i++) {
      var key = String(i);
      if (!seen[key]) { seen[key] = 1; order.push(key); }
    }
    var hidden = [];
    if (raw && Array.isArray(raw.hidden)) {
      raw.hidden.forEach(function (e) {
        var key = layoutEntry(day, e);
        if (key != null && hidden.indexOf(key) < 0) hidden.push(key);
      });
    }
    var promoted = [];
    if (raw && Array.isArray(raw.promoted)) {
      raw.promoted.forEach(function (e) {
        var key = layoutEntry(day, e);
        if (key != null && key.indexOf(".") >= 0 && promoted.indexOf(key) < 0) promoted.push(key);
      });
    }
    promoted.forEach(function (key) {
      if (seen[key]) return;
      var parent = key.split(".")[0];
      var at = order.indexOf(parent);
      order.splice(at >= 0 ? at + 1 : order.length, 0, key);
      seen[key] = 1;
    });
    if (order.length && !order.some(function (e) { return hidden.indexOf(e) < 0; })) hidden = [];
    return { order: order, hidden: hidden, promoted: promoted };
  }
  function visibleEntries(day) {
    var l = layoutFor(day);
    return l.order.filter(function (e) { return l.hidden.indexOf(e) < 0; });
  }
  function visibleIndexes(day) { return visibleEntries(day); }
  function visibleCount(day) { return visibleEntries(day).length; }
  function entryStep(day, entry) {
    entry = String(entry);
    if (/^\d+$/.test(entry)) return day.steps[parseInt(entry, 10)] || null;
    var parts = entry.split(".");
    var base = day.steps[parseInt(parts[0], 10)];
    return base && base.substeps ? (base.substeps[parseInt(parts[1], 10)] || null) : null;
  }
  function visibleSteps(day) { return visibleEntries(day).map(function (e) { return entryStep(day, e); }); }
  function entryAt(day, visibleIndex) {
    var list = visibleEntries(day);
    if (!list.length) return null;
    return list[clamp(visibleIndex, 0, list.length - 1)];
  }
  function stepAt(day, visibleIndex) {
    var entry = entryAt(day, visibleIndex);
    return entry == null ? null : entryStep(day, entry);
  }
  function visibleIndexOfEntry(day, entry) {
    return visibleEntries(day).indexOf(String(entry));
  }
  function textKeyForEntry(day, entry) {
    var step = entry == null ? null : entryStep(day, entry);
    if (entry != null && String(entry).indexOf(".") >= 0 && !(step && step.substeps)) return String(entry);
    return String(entry == null ? "" : entry) + ".0";
  }
  function displayStepTitle(day, entry, step) {
    var store = (textOverlay[LANG] || {})[day.id] || {};
    var doc = store[textKeyForEntry(day, entry)];
    return (doc && doc.title) || (step && step.title) || "";
  }

  function cloneData(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return value; }
  }
  function slugify(value) {
    return String(value == null ? "" : value).toLowerCase()
      .replace(/[äöüß]/g, function (c) { return { "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss" }[c]; })
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "group";
  }
  function splitSentences(text) {
    var s = normSpace(text || "");
    if (!s) return [];
    var out = [];
    var start = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch !== "." && ch !== "!" && ch !== "?") continue;
      var next = s.charAt(i + 1);
      if (next && !/\s/.test(next)) continue;
      if (ch === ".") {
        var prev = s.charAt(i - 1);
        if (/[0-9]/.test(prev)) continue;
        var word = (s.slice(Math.max(0, i - 5), i).match(/[A-Za-zÄÖÜäöüß]+$/) || [""])[0].toLowerCase();
        if (["z", "b", "d", "u", "a", "sog", "bzw", "ca", "etc", "vgl", "nr", "dr", "prof", "st", "abs", "min", "max", "evtl", "ggf", "inkl", "exkl", "mrd", "mio", "bspw"].indexOf(word) >= 0) continue;
      }
      out.push(s.slice(start, i + 1).trim());
      start = i + 1;
    }
    var tail = s.slice(start).trim();
    if (tail) out.push(tail);
    return out.filter(Boolean);
  }
  function teaserParts(text) {
    var paragraphTexts = String(text == null ? "" : text).split(/\n{2,}/).map(normSpace).filter(Boolean);
    var sentences = [];
    paragraphTexts.forEach(function (p) { sentences = sentences.concat(splitSentences(p)); });
    return {
      sentences: sentences,
      head: paragraphTexts.join("\n\n"),
      rest: ""
    };
  }
  function substepLabel() {
    var base = activeStep();
    var total = base && base.substeps ? base.substeps.length : 1;
    if (total > 1) {
      return LANG === "de"
        ? " Platzhalter für Unterfolie " + (state.substep + 1) + " von " + total + "."
        : " Placeholder for sub-slide " + (state.substep + 1) + " of " + total + ".";
    }
    var entry = entryAt(activeDay(), state.step);
    if (entry && entry.indexOf(".") >= 0) {
      return LANG === "de" ? " Platzhalter für Unterfolie." : " Placeholder for sub-slide.";
    }
    return "";
  }
  function draftBody() {
    return (LOREM[LANG] || LOREM.de) + substepLabel();
  }
  function makeQuestion(id, title, body, tex, kind) {
    return {
      id: id, title: title || "", body: body || "", tex: tex || "",
      kind: kind === "trivia" ? "trivia" : "question"
    };
  }
  function normalizeQuestionTree(q, fallbackId) {
    var out = {
      id: q.id || fallbackId,
      title: q.title || t("question"),
      body: q.body || "",
      tex: q.tex || "",
      kind: q.kind === "trivia" ? "trivia" : "question"
    };
    if (q.control) { out.control = q.control; out.controlLabel = q.controlLabel || ""; }
    if (q.questions && q.questions.length) {
      out.questions = q.questions.map(function (child, i) {
        return normalizeQuestionTree(child, fallbackId + "." + i);
      });
    }
    return out;
  }
  function normalizeQuestionGroups(groups, prefix) {
    return (groups || []).map(function (g, gi) {
      var id = g.id || (prefix + "-g-" + gi);
      if (g.sources) return { id: id, title: g.title || t("sources"), sources: cloneData(g.sources) };
      return {
        id: id,
        title: g.title || t("moreKnowledge"),
        questions: (g.questions || []).map(function (q, qi) {
          return normalizeQuestionTree(q, id + "." + qi);
        })
      };
    });
  }
  function mergeQuestionGroups(target, incoming) {
    (incoming || []).forEach(function (g) {
      var at = -1;
      for (var i = 0; i < target.length; i++) if (target[i].id === g.id) { at = i; break; }
      if (at >= 0) target[at] = g;
      else target.push(g);
    });
    return target;
  }
  function derivedQuestionGroups(view, day) {
    var s = view || {};
    var d = day || {};
    var groups = [];
    var basics = [];
    if (s.context || s.contextTex) basics.push(makeQuestion("q-context", s.contextTitle || t("questionContext"), s.context, s.contextTex, "question"));
    if (s.deep || s.deepTex) basics.push(makeQuestion("q-deep", s.deepTitle || t("questionDeep"), s.deep, s.deepTex, "question"));
    if (basics.length) groups.push({ id: "g-basics", title: t("oneLevel"), questions: basics });
    var boxes = (s.boxes || []).concat(state.step === 0 ? (d.boxes || []) : []);
    var byLens = {};
    var lensOrder = [];
    boxes.forEach(function (b) {
      var lens = b.lens || t("moreKnowledge");
      var key = slugify(lens);
      if (!byLens[key]) {
        byLens[key] = { id: "g-lens-" + key, title: lens, questions: [] };
        lensOrder.push(key);
      }
      var q = makeQuestion("q-box-" + b.id, b.title || t("question"), b.body, b.tex, b.kind || (/\?/.test(b.title || "") ? "question" : "trivia"));
      if (b.control) { q.control = b.control; q.controlLabel = b.controlLabel || ""; }
      byLens[key].questions.push(q);
    });
    lensOrder.forEach(function (key) { groups.push(byLens[key]); });
    var sources = (s.sources || []).concat(state.step === 0 ? (d.sources || []) : []);
    if (sources.length) groups.push({ id: "g-sources", title: t("sources"), sources: cloneData(sources) });
    return groups;
  }
  function buildQuestionGroups(view, day, base) {
    var s = view || {};
    var d = day || {};
    var b = base || s;
    var groups = [];
    var inherit = !(s.inherit === false || (b && b.inherit === false));
    if (inherit) {
      mergeQuestionGroups(groups, derivedQuestionGroups(s, d));
      mergeQuestionGroups(groups, normalizeQuestionGroups(d.questionGroups, "day"));
      if (b !== s) mergeQuestionGroups(groups, normalizeQuestionGroups(b.questionGroups, "step"));
    }
    mergeQuestionGroups(groups, normalizeQuestionGroups(s.questionGroups, "view"));
    if (cfg && cfg.textDraft && s.body && !s.teaser) {
      groups.push({ id: "g-original", title: t("originalText"), questions: [makeQuestion("q-original", t("originalText"), s.body, "", "trivia")] });
    }
    return groups;
  }
  function textStepKey() {
    var entry = entryAt(activeDay(), state.step);
    var base = activeStep();
    if (entry != null && String(entry).indexOf(".") >= 0 && !(base && base.substeps)) return String(entry);
    return (entry == null ? String(state.step) : String(entry)) + "." + state.substep;
  }
  function textStore() {
    if (!textOverlay[LANG]) textOverlay[LANG] = {};
    var d = activeDay();
    if (!textOverlay[LANG][d.id]) textOverlay[LANG][d.id] = {};
    return textOverlay[LANG][d.id];
  }
  function currentTextDoc() {
    var d = activeDay();
    var s = activeView();
    var base = activeStep();
    var store = textStore();
    var key = textStepKey();
    var saved = store[key];
    if (saved && typeof saved === "object") {
      return {
        body: typeof saved.body === "string" ? saved.body : "",
        title: typeof saved.title === "string" ? saved.title : (s.title || ""),
        kicker: typeof saved.kicker === "string" ? saved.kicker : (s.kicker || ""),
        watch: typeof saved.watch === "string" ? saved.watch : (s.watch || ""),
        groups: Array.isArray(saved.groups) ? cloneData(saved.groups) : buildQuestionGroups(s, d, base)
      };
    }
    var fallbackBody = cfg && cfg.textDraft ? draftBody() : (s.body || "");
    return {
      body: s.body || s.teaser || fallbackBody,
      title: s.title || "",
      kicker: s.kicker || "",
      watch: s.watch || "",
      groups: buildQuestionGroups(s, d, base)
    };
  }
  function composeText(doc) {
    var parts = teaserParts(doc.body);
    var groups = cloneData(doc.groups || []);
    return { head: parts.head, rest: "", sentences: parts.sentences, groups: groups };
  }
  function syncOverlayRevision() {
    if (!cfg || !cfg.overlayRevision) return;
    var stored = null;
    try { stored = localStorage.getItem(REV_KEY); } catch (e) {}
    if (stored === cfg.overlayRevision) return;
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(TEXT_KEY);
      localStorage.removeItem(LAYOUT_KEY);
      localStorage.setItem(REV_KEY, cfg.overlayRevision);
    } catch (e) {}
  }
  // Local editor changes are intentionally session-only. A reload must always
  // show the actual content from data.js, never a stale overlay from an earlier
  // edit session.
  function loadTextOverlay() {
    textOverlay = { de: {}, en: {} };
    try { localStorage.removeItem(TEXT_KEY); } catch (e) {}
  }
  function persistTextOverlay() {
    try { localStorage.removeItem(TEXT_KEY); } catch (e) {}
  }
  function loadLayout() {
    layoutOverlay = {};
    try { localStorage.removeItem(LAYOUT_KEY); } catch (e) {}
  }
  function persistLayout() {
    try { localStorage.removeItem(LAYOUT_KEY); } catch (e) {}
  }
  function editorContext() {
    return { lang: LANG, day: activeDay().id, key: textStepKey() };
  }
  function sameEditorContext(a, b) {
    return !!a && !!b && a.lang === b.lang && a.day === b.day && a.key === b.key;
  }
  function saveEditorDoc() {
    if (!editorDoc || !editorCtx) return;
    clearTimeout(editorSaveTimer);
    if (!textOverlay[editorCtx.lang]) textOverlay[editorCtx.lang] = {};
    if (!textOverlay[editorCtx.lang][editorCtx.day]) textOverlay[editorCtx.lang][editorCtx.day] = {};
    textOverlay[editorCtx.lang][editorCtx.day][editorCtx.key] = {
      body: editorDoc.body || "",
      title: editorDoc.title || "",
      kicker: editorDoc.kicker || "",
      watch: editorDoc.watch || "",
      groups: cloneData(editorDoc.groups || [])
    };
    persistTextOverlay();
  }
  function scheduleEditorSave() {
    clearTimeout(editorSaveTimer);
    editorSaveTimer = setTimeout(saveEditorDoc, 250);
  }


  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        track: state.track, depth: state.depth, font: state.font, day: state.day, step: state.step, substep: state.substep
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (p.track) state.track = p.track;
      if (p.depth === "short" || p.depth === "standard" || p.depth === "deep") state.depth = p.depth;
      state.font = normalizeFont(p.font);
      if (typeof p.day === "number") state.day = p.day;
      if (typeof p.step === "number") state.step = p.step;
      if (typeof p.substep === "number") state.substep = p.substep;
    } catch (e) {}
  }

  function buildUI() {
    var tickTotal = 10;
    if (cfg.singleDay) {
      var sd = activeDay();
      tickTotal = sd ? Math.max(1, visibleCount(sd)) : 1;
    }
    posCount = tickTotal;
    var posDay = activeDay();
    var posHtml = "";
    for (var pi = 0; pi < posCount; pi++) {
      var posStep = cfg.singleDay && posDay ? stepAt(posDay, pi) : null;
      var posLabel = posStep && posStep.title ? posStep.title : t("positionOf", { n: pi + 1, total: Math.max(1, posCount) });
      var posAria = posStep && posStep.title ? t("step") + " " + (pi + 1) + ": " + posStep.title : posLabel;
      posHtml += '<button type="button" data-pos="' + pi + '" data-no-height-test="1" title="' + esc(posLabel) + '" aria-label="' + esc(posAria) + '">' + (pi + 1) + '</button>';
    }
    var helpRows = [
      ['<kbd>←</kbd><kbd>→</kbd>', t("helpStep")],
      ['<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Z</kbd>', t("helpUndo")],
      ['<kbd>Shift</kbd> + <kbd>←</kbd><kbd>→</kbd>', cfg.singleDay ? t("helpJump") : t("helpDay")],
      ['<kbd>0</kbd> … <kbd>9</kbd>', t("helpPos")],
      ['<kbd>Home</kbd> / <kbd>End</kbd>', t("helpHome")],
      ['<kbd>R</kbd>', t("helpMix")],
      ['<kbd>D</kbd>', t("helpDepth")],
      ['<kbd>↓</kbd>', t("helpDown")],
      ['<span class="ls-help-scroll">↕</span>', t("helpScroll")],
      ['<kbd>E</kbd>', t("editHint")],
      ['<kbd>+</kbd> / <kbd>−</kbd>', t("helpFont")],
      ['<kbd>?</kbd> / <kbd>Esc</kbd>', t("helpHelp")]
    ].map(function (row) {
      return '<span>' + row[0] + '</span><span>' + esc(row[1]) + '</span>';
    }).join("");
    root.innerHTML =
      '<div class="ls-app' + (cfg.mix ? ' ls-app--mix' : '') + '">' +
        '<header class="ls-top">' +
          '<div class="ls-top-head">' +
            '<div class="ls-now"><span class="ls-now-kicker" id="ls-now-kicker"></span><b class="ls-now-title" id="ls-now-title"></b></div>' +
            '<div class="ls-controls">' +
              '<label class="ls-field"><span>' + esc(t("path")) + '</span><select class="ls-select" id="ls-track"></select></label>' +
              '<div class="ls-field"><span>' + esc(t("depth")) + '</span><div class="ls-seg" id="ls-depth">' +
                '<button type="button" data-depth="short">' + esc(t("short")) + '</button>' +
                '<button type="button" data-depth="standard">' + esc(t("standard")) + '</button>' +
                '<button type="button" data-depth="deep">' + esc(t("deep")) + '</button>' +
              '</div></div>' +
              '<div class="ls-field ls-font" aria-label="' + esc(t("textSize")) + '"><span>' + esc(t("text")) + '</span><button type="button" class="ls-btn ls-btn--tiny" data-font-step="-1" id="ls-font-minus" aria-label="' + esc(t("textSmaller")) + '">A−</button><output id="ls-font-out" aria-live="polite">100%</output><button type="button" class="ls-btn ls-btn--tiny" data-font-step="1" id="ls-font-plus" aria-label="' + esc(t("textLarger")) + '">A+</button></div>' +
              '<button type="button" class="ls-btn ls-btn--ghost" id="ls-all">' + esc(t("all")) + '</button>' +
              '<button type="button" class="ls-btn ls-btn--ghost ls-local-only" data-ls-export title="' + esc(t("exportTitle")) + '">' + esc(t("exportJSON")) + '</button>' +
              '<button type="button" class="ls-btn ls-btn--ghost ls-local-only" data-ls-import title="' + esc(t("importTitle")) + '">' + esc(t("importJSON")) + '</button>' +
              '<button type="button" class="ls-btn ls-btn--ghost" data-ls-layout title="' + esc(t("layoutTitle")) + '">' + esc(t("layoutSlides")) + '</button>' +
              '<button type="button" class="ls-btn ls-btn--ghost" data-ls-link title="' + esc(t("copyLink")) + '">' + esc(t("copyLink")) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="ls-top-nav">' +
            '<div class="ls-day-row"><button type="button" class="ls-day-nav" data-day-nav="-1" data-no-height-test="1" aria-label="' + esc(t("prevDay")) + '" title="' + esc(t("prevDay")) + '">←<span class="ls-day-nav-word">' + esc(t("back")) + '</span></button><div class="ls-days" id="ls-days" role="tablist" aria-label="' + esc(t("days")) + '"></div><button type="button" class="ls-day-nav" data-day-nav="1" data-no-height-test="1" aria-label="' + esc(t("nextDay")) + '" title="' + esc(t("nextDay")) + '"><span class="ls-day-nav-word">' + esc(t("forward")) + '</span>→</button></div>' +
            '<div class="ls-progress"><div class="ls-progress-bar"><span id="ls-progress-fill"></span></div><div class="ls-step-row"><span class="ls-step-count" id="ls-step-count"></span><div class="ls-steps" id="ls-steps"></div></div></div>' +
          '</div>' +
        '</header>' +
        '<main class="ls-main">' +
          '<section class="ls-text" aria-live="polite">' +
            '<div class="ls-text-mobile-head"><button type="button" class="ls-btn ls-btn--tiny ls-text-close" id="ls-text-close" aria-label="' + (LANG === "de" ? "Zur Demo" : "Back to demo") + '">← Demo</button></div>' +
            '<div class="ls-text-scroll">' +
              (cfg.mix ? '<div class="ls-navbar" id="ls-navbar"><button type="button" class="ls-btn ls-btn--tiny ls-cal-open" id="ls-calendar-btn" data-no-height-test="1" title="' + esc(t("calendarTitle")) + '" aria-label="' + esc(t("calendarTitle")) + '"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" fill="none" stroke="currentColor" stroke-width="1.2"></rect><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" fill="none" stroke="currentColor" stroke-width="1.2"></path></svg></button>' + '<button type="button" class="ls-btn ls-btn--tiny ls-local-only" data-ls-export data-no-height-test="1" title="' + esc(t("exportTitle")) + '" aria-label="' + esc(t("exportTitle")) + '">' + esc(t("exportJSON")) + '</button>' + '<button type="button" class="ls-btn ls-btn--tiny ls-local-only" data-ls-import data-no-height-test="1" title="' + esc(t("importTitle")) + '" aria-label="' + esc(t("importTitle")) + '">' + esc(t("importJSON")) + '</button>' + '<button type="button" class="ls-btn ls-btn--tiny" data-ls-layout data-no-height-test="1" title="' + esc(t("layoutTitle")) + '" aria-label="' + esc(t("layoutTitle")) + '">' + esc(t("layoutSlides")) + '</button>' + '<button type="button" class="ls-btn ls-btn--tiny" data-ls-link data-no-height-test="1" title="' + esc(t("copyLink")) + '" aria-label="' + esc(t("copyLink")) + '">' + esc(t("copyLink")) + '</button>' + '<button type="button" class="ls-btn ls-btn--tiny" id="ls-nav-prev" data-no-height-test="1" title="' + esc(t("prevStep")) + '" aria-label="' + esc(t("prevStep")) + '">←</button><div class="ls-nav-pos ls-mix-pos" id="ls-mix-pos" aria-label="' + esc(cfg.singleDay ? t("stepRail") : t("position") + " 0 … " + (posCount - 1)) + '">' + posHtml + '</div><button type="button" class="ls-btn ls-btn--tiny" id="ls-nav-next" data-no-height-test="1" title="' + esc(t("nextStep")) + '" aria-label="' + esc(t("nextStep")) + '">→</button></div>' : '') +
              '<div class="ls-text-body" id="ls-text-body">' +
                '<div class="ls-kicker" id="ls-kicker"></div>' +
                '<h1 class="ls-title" id="ls-title"></h1>' +
                '<div class="ls-body" id="ls-body"></div>' +
                '<div class="ls-watch" id="ls-watch"></div>' +
                '<div class="ls-cues" id="ls-cues"></div>' +
                '<div class="ls-extras" id="ls-extras"></div>' +
                '<div class="ls-actions">' +
                  '<button type="button" class="ls-btn ls-btn--ghost ls-local-only" id="ls-edit-btn" data-no-height-test="1">' + esc(t("edit")) + '</button>' +
                  (HIDE_EXPAND_ALL ? '' : '<button type="button" class="ls-btn ls-btn--ghost ls-local-only" id="ls-open-all-boxes" data-no-height-test="1">' + esc(t("openAllBoxes")) + '</button>') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</section>' +
          '<section class="ls-stage" id="ls-stage" aria-label="' + esc(t("interactiveDemo")) + '">' +
            '<div class="ls-stage-head"><span id="ls-stage-kicker"></span><b id="ls-stage-title"></b><button type="button" class="ls-btn ls-btn--tiny ls-text-toggle" id="ls-text-toggle" aria-expanded="false">' + (LANG === "de" ? "Text" : "Text") + '</button><button type="button" class="ls-btn ls-btn--tiny ls-focus-btn" id="ls-focus" aria-pressed="false">' + esc(t("demoLarge")) + '</button></div>' +
            '<div class="ls-demo-body"><div class="ls-demo" id="ls-demo"></div><div class="ls-demo-loader" id="ls-demo-loader" hidden role="status" aria-live="polite"><span class="ls-demo-loader-label" aria-hidden="true">' + (LANG === "de" ? "Demo lädt …" : "Loading demo …") + '</span><span class="ls-sr-only">' + (LANG === "de" ? "Demo lädt …" : "Loading demo …") + '</span></div></div>' +
            '<div class="ls-stage-foot"><span class="ls-nav-hint" id="ls-nav-hint" aria-hidden="true" hidden><span class="ls-nav-hint-keys"><kbd>←</kbd><kbd>→</kbd></span><span class="ls-nav-hint-touch"><i></i></span><span class="ls-nav-hint-label">' + esc(t("navHint")) + '</span></span><span class="ls-credit" id="ls-credit"></span></div>' +
          '</section>' +
          '<section class="ls-sources-stage" id="ls-sources-stage" aria-label="' + esc(t("sources")) + '" hidden></section>' +
        '</main>' +
        '<div class="ls-bottom-nav"><button type="button" class="ls-btn ls-btn--green ls-btn--nav" id="ls-prev" data-no-height-test="1">' + esc(t("back")) + '</button><button type="button" class="ls-btn ls-btn--green ls-btn--nav" id="ls-next" data-no-height-test="1">' + esc(t("forward")) + '</button></div>' +
        '<div class="ls-cal-overlay" id="ls-calendar" hidden><div class="ls-cal-panel" role="dialog" aria-modal="true" aria-label="' + esc(t("calendarTitle")) + '"><div class="ls-cal-head"><b>' + esc(t("calendarTitle")) + '</b><span class="ls-cal-tools"><input type="search" class="ls-cal-search" id="ls-calendar-search" placeholder="' + esc(t("calendarSearch")) + '" aria-label="' + esc(t("calendarSearch")) + '" autocomplete="off" spellcheck="false"><button type="button" class="ls-btn ls-btn--tiny" id="ls-calendar-close" data-no-height-test="1" aria-label="' + esc(t("close")) + '">×</button></span></div><div class="ls-cal-grid" id="ls-calendar-grid"></div>' +
          (LOCAL_EDITOR && typeof window.EOY_TITLE_TABLE === "string" && window.EOY_TITLE_TABLE
            ? '<section class="ls-cal-titles" aria-label="' + esc(t("titleTable")) + '"><div class="ls-cal-titles-head"><b>' + esc(t("titleTable")) + '</b><button type="button" class="ls-btn ls-btn--tiny" id="ls-calendar-titles-copy" data-no-height-test="1">' + esc(t("copyTable")) + '</button></div><p class="ls-cal-titles-hint">' + esc(t("titleTableHint")) + '</p><textarea class="ls-cal-titles-text" id="ls-calendar-titles-text" readonly spellcheck="false" aria-label="' + esc(t("titleTable")) + '">' + esc(window.EOY_TITLE_TABLE) + '</textarea></section>'
            : '') + '</div></div>' +
        '<div class="ls-cal-overlay" id="ls-layout" hidden><div class="ls-cal-panel ls-layout-panel" role="dialog" aria-modal="true" aria-label="' + esc(t("layoutTitle")) + '"><div class="ls-cal-head"><b>' + esc(t("layoutTitle")) + '</b><button type="button" class="ls-btn ls-btn--tiny" id="ls-layout-close" data-no-height-test="1" aria-label="' + esc(t("close")) + '">×</button></div><p class="ls-layout-hint">' + esc(t("layoutHint")) + '</p><div class="ls-layout-list" id="ls-layout-list"></div><div class="ls-layout-foot"><a class="ls-btn ls-btn--tiny" data-ls-solo target="_blank" rel="noopener">' + esc(t("soloDemo")) + '</a><button type="button" class="ls-btn ls-btn--tiny" data-layout-action="reset">' + esc(t("resetLayout")) + '</button></div></div></div>' +
        '<div class="ls-cal-overlay" id="ls-json-modal" hidden><div class="ls-cal-panel ls-json-panel" role="dialog" aria-modal="true" aria-label="' + esc(t("jsonTitle")) + '"><div class="ls-cal-head"><b>' + esc(t("jsonTitle")) + '</b><button type="button" class="ls-btn ls-btn--tiny" id="ls-json-close" data-no-height-test="1" aria-label="' + esc(t("close")) + '">×</button></div><p class="ls-layout-hint">' + esc(t("jsonHint")) + '</p><textarea class="ls-json-text" id="ls-json-text" readonly spellcheck="false"></textarea><div class="ls-layout-foot"><button type="button" class="ls-btn ls-btn--tiny" id="ls-json-copy">' + esc(t("copy")) + '</button><button type="button" class="ls-btn ls-btn--tiny" id="ls-json-download">' + esc(t("download")) + '</button></div></div></div>' +
        '<input type="file" id="ls-json-file" accept="application/json,.json" hidden>' +
        '<div class="ls-tip" id="ls-tip" role="tooltip" hidden></div>' +
        '<div class="ls-help" id="ls-help" hidden><b>' + esc(t("helpTitle")) + '</b><div class="ls-help-grid">' + helpRows + '</div></div>' +
      '</div>';

    if (isRootMode()) {
      root.querySelectorAll("[data-ls-layout], [data-ls-link]").forEach(function (btn) { btn.remove(); });
    }

    els.app = root.querySelector(".ls-app");
    els.textScroll = root.querySelector(".ls-text-scroll");
    els.textBody = root.querySelector("#ls-text-body");
    els.track = root.querySelector("#ls-track");
    els.depth = root.querySelector("#ls-depth");
    els.all = root.querySelector("#ls-all");
    els.openDepth = root.querySelector("#ls-open-depth");
    els.nowKicker = root.querySelector("#ls-now-kicker");
    els.nowTitle = root.querySelector("#ls-now-title");
    els.stepCount = root.querySelector("#ls-step-count");
    els.mixPos = root.querySelectorAll("#ls-mix-pos [data-pos]");
    els.navPrev = root.querySelector("#ls-nav-prev");
    els.navNext = root.querySelector("#ls-nav-next");
    els.help = root.querySelector("#ls-help");
    els.fontOut = root.querySelector("#ls-font-out");
    els.fontMinus = root.querySelector("#ls-font-minus");
    els.fontPlus = root.querySelector("#ls-font-plus");
    els.focus = root.querySelector("#ls-focus");
    els.textToggle = root.querySelector("#ls-text-toggle");
    els.textClose = root.querySelector("#ls-text-close");
    els.kicker = root.querySelector("#ls-kicker");
    els.title = root.querySelector("#ls-title");
    els.body = root.querySelector("#ls-body");
    els.watch = root.querySelector("#ls-watch");
    els.cues = root.querySelector("#ls-cues");
    els.extras = root.querySelector("#ls-extras");
    els.prev = root.querySelector("#ls-prev");
    els.next = root.querySelector("#ls-next");
    els.editBtn = root.querySelector("#ls-edit-btn");
    els.openAllBoxes = root.querySelector("#ls-open-all-boxes");
    els.stage = root.querySelector("#ls-stage");
    els.sourcesStage = root.querySelector("#ls-sources-stage");
    els.stageKicker = root.querySelector("#ls-stage-kicker");
    els.stageTitle = root.querySelector("#ls-stage-title");
    els.demo = root.querySelector("#ls-demo");
    els.demoLoader = root.querySelector("#ls-demo-loader");
    els.demoLoaderAnim = (els.demoLoader && window.EoyLoading && window.EoyLoading.attach)
      ? window.EoyLoading.attach(els.demoLoader, { subtle: true }) : null;
    els.credit = root.querySelector("#ls-credit");
    els.navHint = root.querySelector("#ls-nav-hint");
    els.days = root.querySelector("#ls-days");
    els.dayNav = root.querySelectorAll("[data-day-nav]");
    els.steps = root.querySelector("#ls-steps");
    els.progress = root.querySelector("#ls-progress-fill");
    els.tip = root.querySelector("#ls-tip");
    els.calBtn = root.querySelector("#ls-calendar-btn");
    els.calOverlay = root.querySelector("#ls-calendar");
    els.calGrid = root.querySelector("#ls-calendar-grid");
    els.calSearch = root.querySelector("#ls-calendar-search");
    els.calClose = root.querySelector("#ls-calendar-close");
    els.calTitleCopy = root.querySelector("#ls-calendar-titles-copy");
    els.calTitleText = root.querySelector("#ls-calendar-titles-text");
    els.jsonFile = root.querySelector("#ls-json-file");
    els.layoutOverlay = root.querySelector("#ls-layout");
    els.layoutList = root.querySelector("#ls-layout-list");
    els.layoutClose = root.querySelector("#ls-layout-close");
    els.jsonModal = root.querySelector("#ls-json-modal");
    els.jsonText = root.querySelector("#ls-json-text");
    els.jsonClose = root.querySelector("#ls-json-close");
    els.jsonCopy = root.querySelector("#ls-json-copy");
    els.jsonDownload = root.querySelector("#ls-json-download");

    els.track.innerHTML = '<option value="all">' + esc(t("allPaths")) + '</option>' + cfg.tracks.map(function (tr) {
      return '<option value="' + esc(tr.id) + '">' + esc(tr.label) + ' · ' + esc(t("day")) + ' ' + esc(tr.days) + '</option>';
    }).join("");
    els.track.value = state.track;

  }

  function applyFont() {
    var f = FONT_LEVELS[state.font];
    els.app.setAttribute("data-font", f.id);
    els.app.style.setProperty("--ls-fs-body", f.body + "px");
    els.app.style.setProperty("--ls-fs-title", f.title + "px");
    els.app.style.setProperty("--ls-fs-small", f.small + "px");
    var pct = Math.round(f.body / FONT_LEVELS[1].body * 100);
    if (els.fontOut) els.fontOut.textContent = pct + "%";
    if (els.fontMinus) els.fontMinus.disabled = state.font <= FONT_MIN;
    if (els.fontPlus) els.fontPlus.disabled = state.font >= FONT_MAX;
  }
  function setFont(i) {
    state.font = normalizeFont(i);
    applyFont();
    save();
  }
  function toggleFocus() {
    hideTip();
    var on = els.app.classList.toggle("is-demo-focus");
    els.focus.setAttribute("aria-pressed", on ? "true" : "false");
    els.focus.textContent = on ? t("showText") : t("demoLarge");
    if (demo && demo.resize) setTimeout(function () { demo.resize(); }, 260);
  }
  function setTextOpen(on) {
    if (!els.app) return;
    els.app.classList.toggle("is-text-open", !!on);
    if (els.textToggle) els.textToggle.setAttribute("aria-expanded", on ? "true" : "false");
    if (on && els.textClose) setTimeout(function () { try { els.textClose.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function renderTop() {
    applyFont();
    els.track.value = state.track;
    els.depth.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-depth") === state.depth);
    });
  }

  var lastCenteredDay = -1;
  function updateRailOverflow() {
    if (!els.days) return;
    els.days.classList.toggle("is-scrollable", els.days.scrollWidth > els.days.clientWidth + 1);
  }
  function centerActiveDay(force) {
    if (!els.days) return;
    var a = els.days.querySelector(".ls-day.is-on");
    if (!a) return;
    if (!force && lastCenteredDay === state.day) return;
    lastCenteredDay = state.day;
    var left = a.offsetLeft - (els.days.clientWidth - a.offsetWidth) / 2;
    els.days.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }
  function renderDays() {
    var all = cfg.days;
    els.dayNav.forEach(function (b) {
      var dir = parseInt(b.getAttribute("data-day-nav"), 10);
      b.disabled = all.length < 2 || (dir < 0 && state.day <= 0) || (dir > 0 && state.day >= all.length - 1);
    });
    if (!all.length) {
      els.days.innerHTML = '<div class="ls-empty">' + esc(t("noDays")) + '</div>';
      return;
    }
    els.days.innerHTML = all.map(function (d, i) {
      var on = i === state.day;
      var dim = state.track !== "all" && d.track !== state.track;
      var track = TRACK_LABEL[d.track] ? TRACK_LABEL[d.track].label : d.track;
      var cls = "ls-day" + (on ? " is-on" : "") + (dim ? " is-dim" : "") + (i > 0 && all[i - 1].track !== d.track ? " is-track-start" : "");
      return '<button type="button" class="' + cls + '" data-no-height-test="1" data-day="' + i + '" data-day-id="' + esc(d.id) + '" data-track="' + esc(d.track) + '" role="tab" aria-selected="' + on + '"' + (on ? ' aria-current="step"' : '') +
        ' aria-label="' + esc(track + ": " + d.label + " " + d.title) + '" title="' + esc(track + " · " + d.title) + '">' +
        '<span class="ls-day-num">' + esc(d.label) + '</span><span class="ls-day-name">' + esc(d.title) + '</span></button>';
    }).join("");
    requestAnimationFrame(function () { updateRailOverflow(); centerActiveDay(); });
  }
  function renderSteps() {
    var d = activeDay();
    var list = visibleIndexes(d);
    if (state.step >= list.length) state.step = Math.max(0, list.length - 1);
    els.steps.innerHTML = list.map(function (entry, i) {
      var s = entryStep(d, entry);
      var stepLabel = t("step") + " " + (i + 1);
      var stepTitle = displayStepTitle(d, entry, s) || stepLabel;
      return '<button type="button" class="ls-dot' + (i === state.step ? " is-on" : "") + '" data-no-height-test="1" data-step="' + i + '" title="' + esc(stepTitle) + '" aria-label="' + esc(stepLabel + ": " + stepTitle) + '">' + (i + 1) + '</button>';
    }).join("");
    var total = list.length;
    els.progress.style.width = total ? ((state.step + 1) / total * 100).toFixed(1) + "%" : "0%";
    if (els.stepCount) els.stepCount.textContent = total ? t("stepOf", { n: state.step + 1, total: total }) : t("noSteps");
  }

  function renderPosRail(force) {
    if (!els.mixPos || !els.mixPos.length) return;
    var rail = els.mixPos[0].parentNode;
    if (!rail) return;
    var day = activeDay();
    var count = cfg.singleDay ? Math.max(1, visibleCount(day)) : 10;
    if (!force && count === lastPosCount) return;
    lastPosCount = count;
    posCount = count;
    var html = "";
    for (var i = 0; i < count; i++) {
      var s = cfg.singleDay ? stepAt(day, i) : null;
      var entry = cfg.singleDay ? entryAt(day, i) : null;
      var label = cfg.singleDay ? (displayStepTitle(day, entry, s) || t("positionOf", { n: i + 1, total: count })) : t("positionOf", { n: i + 1, total: count });
      var aria = cfg.singleDay && displayStepTitle(day, entry, s) ? t("step") + " " + (i + 1) + ": " + displayStepTitle(day, entry, s) : label;
      html += '<button type="button" data-pos="' + i + '" data-no-height-test="1" title="' + esc(label) + '" aria-label="' + esc(aria) + '">' + (i + 1) + '</button>';
    }
    rail.innerHTML = html;
    els.mixPos = rail.querySelectorAll("[data-pos]");
  }

  function mathBlock(tex, display) {
    return '<div class="ls-math" data-tex="' + esc(tex) + '" data-tex-display="' + (display === false ? "false" : "true") + '"><code class="ls-tex-source">' + esc(tex) + '</code></div>';
  }
  function countQuestions(questions) {
    return (questions || []).reduce(function (n, q) {
      return n + 1 + countQuestions(q && q.questions);
    }, 0);
  }
  function questionCount(groups) {
    return groups.reduce(function (n, g) {
      return n + countQuestions(g.questions);
    }, 0);
  }
  function sourceHasContent(src) {
    return !!(src && (String(src.label || "").trim() || String(src.url || "").trim()));
  }
  function groupHasContent(g) {
    if (!g) return false;
    if (g.sources) return g.sources.some(sourceHasContent);
    return countQuestions(g.questions) > 0;
  }
  function questionId(q, path) {
    return (q && q.id) ? q.id : "q-" + String(path || "0").replace(/\./g, "-");
  }
  function renderSources(sources, gi) {
    var editing = state.edit && !editFormMode;
    var visible = editing ? (sources || []) : (sources || []).filter(sourceHasContent);
    if (!visible.length) return "";
    if (editing) {
      return '<ul class="ls-sources ls-sources--edit">' + visible.map(function (src, si) {
        var why = src.why && typeof src.why === "object" ? src.why[LANG] : src.why;
        return '<li class="ls-inline-source">' +
          '<span class="ls-inline-edit ls-inline-source-label" contenteditable="true" spellcheck="true" data-edit-source-g="' + gi + '" data-edit-source-s="' + si + '" data-edit-source-field="label">' + esc(src.label || "") + '</span>' +
          '<span class="ls-inline-edit ls-inline-source-url" contenteditable="true" spellcheck="false" data-edit-source-g="' + gi + '" data-edit-source-s="' + si + '" data-edit-source-field="url">' + esc(src.url || "") + '</span>' +
          '<span class="ls-inline-edit ls-inline-source-why" contenteditable="true" spellcheck="true" data-edit-source-g="' + gi + '" data-edit-source-s="' + si + '" data-edit-source-field="why">' + esc(why || "") + '</span>' +
          '<button type="button" class="ls-inline-del" data-edit-remove-source="' + gi + '.' + si + '" aria-label="' + esc(t("removeSource")) + '" title="' + esc(t("removeSource")) + '">×</button>' +
        '</li>';
      }).join("") + '</ul>';
    }
    return '<ul class="ls-sources">' + visible.map(function (src) {
      var why = src.why && typeof src.why === "object" ? src.why[LANG] : src.why;
      return '<li><a href="' + esc(src.url) + '" target="_blank" rel="noopener">' + esc(src.label) + '</a>' +
        (why ? '<span class="ls-src-why">' + esc(why) + '</span>' : '') + '</li>';
    }).join("") + '</ul>';
  }
  function renderQuestionNode(q, path, depth, open) {
    var id = questionId(q, path);
    var children = countQuestions(q.questions);
    var editing = state.edit && !editFormMode;
    var titleContent = editing
      ? '<span class="ls-inline-edit ls-inline-qtitle" contenteditable="true" spellcheck="true" data-edit-question-title-path="' + esc(path) + '">' + esc(q.title || t("question")) + '</span>'
      : titleHTML(q.title || t("question"));
    var bodyContent = (!q.body && !editing) ? "" : (editing
      ? '<div class="ls-qbody ls-inline-edit ls-inline-raw" contenteditable="true" spellcheck="true" data-edit-question-path="' + esc(path) + '" data-edit-question-field="body">' + esc(q.body) + '</div>'
      : '<div class="ls-qbody" data-edit-question-path="' + esc(path) + '" data-edit-question-field="body">' + proseBlock(q.body) + '</div>');
    var texContent = !q.tex ? "" : (editing
      ? '<div class="ls-qtex ls-inline-edit ls-inline-tex" contenteditable="true" spellcheck="false" data-edit-question-path="' + esc(path) + '" data-edit-question-field="tex"><code>' + esc(q.tex) + '</code></div>'
      : '<div class="ls-qtex" data-edit-question-path="' + esc(path) + '" data-edit-question-field="tex">' + mathBlock(q.tex) + '</div>');
    var html = '<details class="ls-deepbox ls-qnested ls-qnested--' + depth + '" data-qid="' + esc(id) + '"' + (open ? " open" : "") + '>' +
      '<summary>' +
        titleContent +
        (children ? ' <span class="ls-depth-count">' + children + '</span>' : '') +
        (editing ? ' <button type="button" class="ls-inline-del" data-edit-remove-question="' + esc(path) + '" aria-label="' + esc(LANG === "de" ? "Frage löschen" : "Delete question") + '" title="' + esc(LANG === "de" ? "Frage löschen" : "Delete question") + '">×</button>' : '') +
      '</summary>' +
      bodyContent +
      texContent +
      (q.control ? '<label class="ls-box-control"><input type="checkbox" data-control="' + esc(q.control) + '" checked> ' + esc(q.controlLabel || "") + '</label>' : '');
    if (q.questions && q.questions.length) {
      html += '<div class="ls-qchildren">' +
        q.questions.map(function (child, i) {
          return renderQuestionNode(child, path + "." + i, depth + 1, false);
        }).join("") +
      '</div>';
    }
    return html + '</details>';
  }
  function depthTree(groups) {
    // Keep the original group index for edit paths: filtering out empty groups
    // must not shift the indices used to find and delete questions/sources.
    var visible = [];
    groups.forEach(function (g, gi) {
      if (groupHasContent(g)) visible.push({ group: g, index: gi });
    });
    if (!visible.length) return "";
    var count = questionCount(visible.map(function (x) { return x.group; }));
    var rootOpen = " open";
    var firstGroupOpen = " open";
    var firstQuestionOpen = "";
    var html = '<div class="ls-depth-tree">' +
      '<details class="ls-deepbox ls-deepbox--root"' + rootOpen + '>' +
        '<summary>' + esc(t("moreKnowledge")) +
          (count ? ' <span class="ls-depth-count">' + esc(t(count === 1 ? "depthQuestion" : "depthQuestions", { n: count })) + '</span>' : '') +
        '</summary>';
    visible.forEach(function (entry, fi) {
      var g = entry.group, gi = entry.index;
      var questions = g.questions || [];
      var flatSingle = !g.sources && countQuestions(questions) === 1 &&
        (g.id === "g-basics" || g.title === t("oneLevel"));
      if (flatSingle) {
        html += renderQuestionNode(questions[0], gi + ".0", 1, firstQuestionOpen);
        if (state.edit && !editFormMode) {
          html += '<div class="ls-inline-add"><button type="button" class="ls-btn ls-btn--tiny" data-edit-add-question="' + gi + '">+ ' + esc(t("addQuestion")) + '</button></div>';
        }
        return;
      }
      var groupTitle = (state.edit && !editFormMode)
        ? '<span class="ls-inline-edit ls-inline-gtitle" contenteditable="true" spellcheck="true" data-edit-group-title="' + gi + '">' + esc(g.title || t("moreKnowledge")) + '</span>'
        : titleHTML(g.title || t("moreKnowledge"));
      html += '<details class="ls-deepbox ls-qgroup" data-qid="' + esc(g.id) + '"' + firstGroupOpen + '>' +
        '<summary>' + groupTitle +
          (g.sources ? ' <span class="ls-depth-count">' + g.sources.length + '</span>' : '') +
          ((state.edit && !editFormMode) ? ' <button type="button" class="ls-inline-del" data-edit-remove-group="' + gi + '" aria-label="' + esc(LANG === "de" ? "Gruppe löschen" : "Delete group") + '" title="' + esc(LANG === "de" ? "Gruppe löschen" : "Delete group") + '">×</button>' : '') +
        '</summary>' +
        '<div class="ls-qgroup-body">';
      if (g.sources) {
        html += renderSources(g.sources, gi);
      } else {
        questions.forEach(function (q, qi) {
          html += renderQuestionNode(q, gi + "." + qi, 1, fi === 0 && qi === 0 ? firstQuestionOpen : "");
        });
        if (state.edit && !editFormMode) {
          html += '<div class="ls-inline-add"><button type="button" class="ls-btn ls-btn--tiny" data-edit-add-question="' + gi + '">+ ' + esc(t("addQuestion")) + '</button></div>';
        }
      }
      html += '</div></details>';
    });
    return html + '</details></div>';
  }
  function openDepth() {
    var wasDeep = state.depth === "deep";
    if (state.depth === "short") state.depth = "standard";
    else if (state.depth === "standard") state.depth = "deep";
    renderTop();
    renderText();
    var root = els.extras.querySelector(".ls-deepbox--root");
    if (root) root.open = true;
    var first = els.extras.querySelector(".ls-deepbox:not(.ls-deepbox--root)");
    if (first) first.open = true;
    if (wasDeep) {
      els.extras.querySelectorAll("details").forEach(function (d) { d.open = true; });
    }
    els.extras.scrollIntoView({ behavior: "smooth", block: "start" });
    save();
  }
  function openAllDepth() {
    state.depth = "deep";
    renderText();
    els.extras.querySelectorAll("details").forEach(function (d) { d.open = true; });
    els.extras.scrollIntoView({ behavior: "smooth", block: "start" });
    save();
  }
  function expandEditorDetails() {
    if (!LOCAL_EDITOR || !els.extras) return;
    state.depth = "deep";
    els.extras.querySelectorAll("details").forEach(function (d) { d.open = true; });
  }
  function openNextClosedBox() {
    if (!els.extras) return false;
    var all = els.extras.querySelectorAll("details");
    var candidates = Array.prototype.filter.call(all, function (d) {
      if (d.open) return false;
      var p = d.parentElement;
      while (p) {
        if (p.tagName === "DETAILS" && !p.open) return false;
        p = p.parentElement;
      }
      return true;
    });
    if (!candidates.length) return false;
    var host = els.textScroll || els.extras;
    var hostTop = host.getBoundingClientRect().top;
    var next = candidates.filter(function (d) {
      return d.getBoundingClientRect().top > hostTop + 8;
    })[0] || candidates[0];
    next.open = true;
    next.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }

  function setupCues() {
    if (cueObserver) { cueObserver.disconnect(); cueObserver = null; }
    if (!("IntersectionObserver" in window) || !els.cues || els.cues.hidden || !cuesArmed) return;
    cueObserver = new IntersectionObserver(function (entries) {
      if (performance.now() < cueSuppressUntil) return;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var cue = null;
        try { cue = JSON.parse(el.getAttribute("data-cue") || "{}"); } catch (e) {}
        if (!cue) return;
        els.cues.querySelectorAll(".ls-cue").forEach(function (x) {
          x.classList.toggle("is-active", x === el);
        });
        if (demo && demo.update) demo.update(cue);
      });
    }, { root: els.textScroll, rootMargin: "-46% 0px -46% 0px", threshold: 0 });
    els.cues.querySelectorAll(".ls-cue").forEach(function (el) { cueObserver.observe(el); });
  }
  function renderCues(s) {
    var cues = (s && s.cues) || [];
    if (!els.cues) return;
    if (!cues.length) {
      if (cueObserver) { cueObserver.disconnect(); cueObserver = null; }
      if (els.cues.innerHTML !== "") els.cues.innerHTML = "";
      els.cues.hidden = true;
      return;
    }
    els.cues.hidden = false;
    var reset = JSON.stringify(s.demoState || {});
    var html = '<div class="ls-cue ls-cue--reset" data-cue="' + esc(reset) + '" aria-hidden="true"></div>' +
      cues.map(function (c) {
        return '<div class="ls-cue" role="button" tabindex="0" aria-label="' + esc(c.title || c.label || "") + '" data-cue="' + esc(JSON.stringify(c.state || {})) + '">' +
          '<div class="ls-cue-kicker">' + esc(c.label || t("depth")) + '</div>' +
          '<h3>' + esc(c.title || "") + '</h3>' +
          '<p>' + termHTML(c.text || "") + '</p>' +
        '</div>';
      }).join("");
    if (els.cues.innerHTML !== html) {
      if (cueObserver) { cueObserver.disconnect(); cueObserver = null; }
      els.cues.innerHTML = html;
      bindTerms(els.cues);
      els.cues.querySelectorAll(".ls-cue:not(.ls-cue--reset)").forEach(function (card) {
        function activate() {
          var cue = null;
          try { cue = JSON.parse(card.getAttribute("data-cue") || "{}"); } catch (e) {}
          if (!cue) return;
          els.cues.querySelectorAll(".ls-cue").forEach(function (x) { x.classList.toggle("is-active", x === card); });
          if (demo && demo.update) demo.update(cue);
          if (els.demo) els.demo.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        card.addEventListener("click", activate);
        card.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); activate(); }
        });
      });
      setupCues();
    }
  }

  function typesetScope(scope) {
    if (!scope) return;
    if (cfg && typeof cfg.typeset === "function") {
      try { cfg.typeset(scope); } catch (e) {}
      return;
    }
    if (window.TM && typeof window.TM.typesetMath === "function") {
      try { window.TM.typesetMath(scope); } catch (e) {}
    }
  }
  function typesetText() { typesetScope(els.textScroll); }
  function scheduleTypeset() {
    clearTimeout(typesetTimer);
    typesetText();
  }

  function renderText() {
    var d = activeDay();
    var base = activeStep();
    var s = activeView();
    if (state.edit) ensureEditorDoc();
    var doc = state.edit ? editorDoc : currentTextDoc();
    var displayTitle = doc.title || s.title || "";
    var displayKicker = doc.kicker || s.kicker || d.kicker;
    if (els.nowKicker) els.nowKicker.textContent = d.label + " · " + (TRACK_LABEL[d.track] ? TRACK_LABEL[d.track].label : d.track);
    if (els.nowTitle) els.nowTitle.textContent = d.title;
    updatePosRail();
    els.kicker.textContent = displayKicker + (base.substeps ? " · " + (state.substep + 1) + " / " + base.substeps.length : "");
    els.title.textContent = displayTitle;
    els.kicker.classList.toggle("is-centered", !!s.centerTitle);
    els.title.classList.toggle("is-centered", !!s.centerTitle);
    if (els.editBtn) {
      els.editBtn.classList.toggle("is-on", state.edit);
      els.editBtn.textContent = state.edit ? t("exitEdit") : t("edit");
    }
    var view = composeText(doc);
    clearInlineModeUi();
    if (state.edit) {
      if (editFormMode) { renderEditor(); return; }
      renderInlineEditor(view, doc);
      scheduleTypeset();
      return;
    }
    var bodyHTML = view.head ? proseBlock(view.head) : "";
    if (els.body.innerHTML !== bodyHTML) {
      els.body.innerHTML = bodyHTML;
      bindTerms(els.body);
    }
    renderCues(s);
    var depth = depthTree(view.groups);
    if (lastDepthHTML !== depth) {
      lastDepthHTML = depth;
      els.extras.innerHTML = depth;
      bindTerms(els.extras);
      els.extras.querySelectorAll("[data-control]").forEach(function (input) {
        input.addEventListener("change", function () {
          if (LS.control) LS.control(input.getAttribute("data-control"), input.checked);
        });
      });
      var openBtn = els.extras.querySelector("[data-open-depth]");
      if (openBtn) openBtn.addEventListener("click", openDepth);
    }
    expandEditorDetails();
    els.extras.hidden = !depth;
    var watchHTMLStr = doc.watch ? '<b>' + esc(t("watch")) + '</b> ' + watchHTML(doc.watch) : "";
    if (els.watch.innerHTML !== watchHTMLStr) {
      els.watch.innerHTML = watchHTMLStr;
      bindTerms(els.watch);
    }
    els.watch.hidden = !doc.watch;
    syncSourceStage();
    scheduleTypeset();
  }

  function stackSources() {
    if (!window.matchMedia) return false;
    return window.matchMedia("(max-width: 980px), (max-height: 620px)").matches;
  }

  function syncSourceStage() {
    if (!els.sourcesStage || !els.extras) return;
    var compact = stackSources() && !state.edit;
    var groups = Array.prototype.filter.call(els.extras.querySelectorAll(".ls-qgroup"), function (g) {
      return !!g.querySelector(".ls-sources");
    });
    if (compact) {
      if (groups.length) {
        els.sourcesStage.innerHTML = "";
        groups.forEach(function (g) {
          if (!g.hasAttribute("data-stack-open")) g.setAttribute("data-stack-open", g.open ? "1" : "0");
          g.open = true;
          els.sourcesStage.appendChild(g);
        });
      }
      els.sourcesStage.hidden = !els.sourcesStage.querySelector(".ls-qgroup");
    } else {
      var moved = els.sourcesStage.querySelectorAll(".ls-qgroup");
      if (moved.length) {
        var target = els.extras.querySelector(".ls-depth-tree > .ls-deepbox--root") || els.extras;
        Array.prototype.forEach.call(moved, function (g) {
          if (g.hasAttribute("data-stack-open")) {
            g.open = g.getAttribute("data-stack-open") === "1";
            g.removeAttribute("data-stack-open");
          }
          target.appendChild(g);
        });
      }
      els.sourcesStage.innerHTML = "";
      els.sourcesStage.hidden = true;
    }
    els.extras.hidden = !els.extras.querySelector(".ls-qgroup, .ls-qnested");
  }

  function clearInlineModeUi() {
    if (els.textBody) {
      var bar = els.textBody.querySelector(".ls-inline-editbar");
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    }
    [els.kicker, els.title, els.watch].forEach(function (el) {
      if (!el) return;
      el.removeAttribute("contenteditable");
      el.removeAttribute("data-edit-field");
      el.classList.remove("ls-inline-edit");
    });
  }
  function markInlineEditable(el, field) {
    if (!el) return;
    el.setAttribute("contenteditable", "true");
    el.setAttribute("spellcheck", "true");
    el.setAttribute("data-edit-field", field);
    el.classList.add("ls-inline-edit");
  }
  function renderInlineEditBar() {
    if (!els.textBody) return;
    var bar = els.textBody.querySelector(".ls-inline-editbar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "ls-edit-bar ls-inline-editbar";
      els.textBody.insertBefore(bar, els.textBody.firstChild);
    }
    bar.innerHTML = '<span class="ls-edit-kicker">' + esc(t("editing")) + '</span>' +
      '<span class="ls-edit-count" id="ls-edit-count"></span>' +
      '<span class="ls-edit-status" id="ls-edit-status" aria-live="polite"></span>' +
      '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="save">' + esc(t("save")) + '</button>' +
      '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="copy">' + esc(t("copy")) + '</button>' +
      '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="reset">' + esc(t("reset")) + '</button>' +
      '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="form">' + (LANG === "de" ? "Formular" : "Form") + '</button>' +
      '<button type="button" class="ls-btn ls-btn--tiny ls-btn--primary" data-edit-action="exit">' + esc(t("exitEdit")) + '</button>';
    bar.querySelectorAll("[data-edit-action]").forEach(function (btn) {
      btn.addEventListener("click", function () { editorAction(btn.getAttribute("data-edit-action")); });
    });
  }
  function renderInlineEditor(view, doc) {
    var d = activeDay();
    var s = activeView();
    renderInlineEditBar();
    els.kicker.textContent = doc.kicker || s.kicker || (d && d.kicker) || "";
    els.title.textContent = doc.title || s.title || "";
    markInlineEditable(els.kicker, "kicker");
    markInlineEditable(els.title, "title");
    els.body.innerHTML = '<div class="ls-inline-edit ls-inline-body" contenteditable="true" spellcheck="true" data-edit-field="body"></div>';
    var bodyEl = els.body.firstChild;
    if (bodyEl) bodyEl.textContent = doc.body || "";
    if (els.cues) { els.cues.innerHTML = ""; els.cues.hidden = true; }
    var depth = depthTree(view.groups);
    els.extras.innerHTML = depth;
    bindTerms(els.extras);
    els.extras.querySelectorAll("details").forEach(function (det) { det.open = true; });
    els.extras.hidden = !depth;
    els.watch.innerHTML = doc.watch ? '<b>' + esc(t("watch")) + '</b> <span class="ls-inline-edit ls-inline-watch" contenteditable="true" spellcheck="true" data-edit-field="watch"></span>' : "";
    var watchEl = els.watch.querySelector("[data-edit-field=watch]");
    if (watchEl) watchEl.textContent = doc.watch || "";
    els.watch.hidden = !doc.watch;
    updateEditorCount();
    setEditorStatus("");
  }

  function updateEditorCount() {
    var out = (els.textBody && els.textBody.querySelector("#ls-edit-count")) || (els.body && els.body.querySelector("#ls-edit-count"));
    if (!out) return;
    var value = "";
    var ta = els.body && els.body.querySelector("#ls-edit-body");
    if (ta) value = ta.value;
    else if (editorDoc) value = editorDoc.body || "";
    else return;
    var n = splitSentences(value).length;
    out.textContent = t("sentenceCount", { n: n }) +
      (n > MAX_TEASER_SENTENCES ? " · " + t("sentenceOver", { n: MAX_TEASER_SENTENCES }) : "");
    out.classList.toggle("is-over", n > MAX_TEASER_SENTENCES);
  }
  function setEditorStatus(text) {
    var el = els.body && els.body.querySelector("#ls-edit-status");
    if (el) el.textContent = text || "";
  }
  function questionAt(path) {
    var parts = String(path).split(".").map(Number);
    var g = editorDoc.groups[parts[0]];
    if (!g) return null;
    var q = null;
    for (var i = 1; i < parts.length; i++) {
      var list = (i === 1 ? g.questions : (q && q.questions)) || [];
      q = list[parts[i]];
      if (!q) return null;
    }
    return q;
  }
  function questionListAt(path) {
    var parts = String(path).split(".").map(Number);
    if (parts.length === 1) {
      var g = editorDoc.groups[parts[0]];
      if (!g) return null;
      if (!g.questions) g.questions = [];
      return g.questions;
    }
    var parent = questionAt(parts.slice(0, -1).join("."));
    if (!parent) return null;
    if (!parent.questions) parent.questions = [];
    return parent.questions;
  }
  function renderQuestionEditor(q, path) {
    var children = (q.questions || []).map(function (child, i) {
      return renderQuestionEditor(child, path + "." + i);
    }).join("");
    return '<div class="ls-edit-question" data-path="' + esc(path) + '">' +
      '<div class="ls-edit-row">' +
        '<input class="ls-edit-input" data-field="title" data-path="' + esc(path) + '" value="' + esc(q.title || "") + '" aria-label="' + esc(t("questionTitle")) + '">' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-edit-remove" data-edit-remove-question="' + esc(path) + '">×</button>' +
      '</div>' +
      '<textarea class="ls-edit-textarea" data-field="body" data-path="' + esc(path) + '" aria-label="' + esc(t("questionBody")) + '">' + esc(q.body || "") + '</textarea>' +
      '<textarea class="ls-edit-textarea ls-edit-tex" data-field="tex" data-path="' + esc(path) + '" aria-label="' + esc(t("formula")) + '">' + esc(q.tex || "") + '</textarea>' +
      '<div class="ls-edit-children">' + children +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-add-question="' + esc(path) + '">+ ' + esc(t("addChildQuestion")) + '</button>' +
      '</div>' +
    '</div>';
  }
  function sourceWhy(src) {
    if (src.why && typeof src.why === "object") return src.why[LANG] || src.why.de || src.why.en || "";
    return src.why || "";
  }
  function renderSourceEditor(src, gi, si) {
    var path = gi + "." + si;
    return '<div class="ls-edit-question ls-edit-source" data-source-path="' + esc(path) + '">' +
      '<div class="ls-edit-row">' +
        '<input class="ls-edit-input" data-field="source-label" data-g="' + gi + '" data-s="' + si + '" value="' + esc(src.label || "") + '" aria-label="' + esc(t("sourceLabel")) + '" placeholder="' + esc(t("sourceLabel")) + '">' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-edit-remove" data-edit-remove-source="' + esc(path) + '" aria-label="' + esc(t("removeSource")) + '">×</button>' +
      '</div>' +
      '<input class="ls-edit-input" data-field="source-url" data-g="' + gi + '" data-s="' + si + '" value="' + esc(src.url || "") + '" aria-label="' + esc(t("sourceUrl")) + '" placeholder="https://...">' +
      '<input class="ls-edit-input" data-field="source-why" data-g="' + gi + '" data-s="' + si + '" value="' + esc(sourceWhy(src)) + '" aria-label="' + esc(t("sourceWhy")) + '" placeholder="' + esc(t("sourceWhy")) + '">' +
    '</div>';
  }
  function renderEditorGroups() {
    return (editorDoc.groups || []).map(function (g, gi) {
      if (g.sources) {
        var sources = (g.sources || []).map(function (src, si) {
          return renderSourceEditor(src, gi, si);
        }).join("");
        return '<details class="ls-edit-group ls-edit-group--sources" data-g="' + gi + '" open>' +
          '<summary>' +
            '<input class="ls-edit-input ls-edit-group-name" data-field="group-title" data-g="' + gi + '" value="' + esc(g.title || t("sources")) + '" aria-label="' + esc(t("sources")) + '">' +
          '</summary>' +
          '<div class="ls-edit-questions">' + sources +
            '<button type="button" class="ls-btn ls-btn--tiny" data-edit-add-source="' + gi + '">+ ' + esc(t("addSource")) + '</button>' +
          '</div>' +
        '</details>';
      }
      var questions = (g.questions || []).map(function (q, qi) {
        return renderQuestionEditor(q, gi + "." + qi);
      }).join("");
      return '<details class="ls-edit-group" data-g="' + gi + '" open>' +
        '<summary>' +
          '<input class="ls-edit-input ls-edit-group-name" data-field="group-title" data-g="' + gi + '" value="' + esc(g.title || "") + '" aria-label="' + esc(t("questionGroups")) + '">' +
          '<button type="button" class="ls-btn ls-btn--tiny ls-edit-remove" data-edit-remove-group="' + gi + '">×</button>' +
        '</summary>' +
        '<div class="ls-edit-questions">' + questions +
          '<button type="button" class="ls-btn ls-btn--tiny" data-edit-add-question="' + gi + '">+ ' + esc(t("addQuestion")) + '</button>' +
        '</div>' +
      '</details>';
    }).join("");
  }
  function ensureEditorDoc() {
    var ctx = editorContext();
    if (!sameEditorContext(editorCtx, ctx)) {
      if (editorDoc) saveEditorDoc();
      editorCtx = ctx;
      editorDoc = currentTextDoc();
    }
    if (!editorDoc) editorDoc = currentTextDoc();
  }
  function renderEditor() {
    ensureEditorDoc();
    els.body.innerHTML =
      '<div class="ls-edit-bar">' +
        '<span class="ls-edit-kicker">' + esc(t("editing")) + '</span>' +
        '<span class="ls-edit-count" id="ls-edit-count"></span>' +
        '<span class="ls-edit-status" id="ls-edit-status" aria-live="polite"></span>' +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="download-json" title="' + esc(t("exportTitle")) + '">' + esc(t("exportJSON")) + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="save">' + esc(t("save")) + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="copy">' + esc(t("copy")) + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="reset">' + esc(t("reset")) + '</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny" data-edit-action="inline">Inline</button>' +
        '<button type="button" class="ls-btn ls-btn--tiny ls-btn--primary" data-edit-action="exit">' + esc(t("exitEdit")) + '</button>' +
      '</div>' +
      '<div class="ls-edit-meta">' +
        '<label class="ls-edit-field"><span class="ls-edit-label">' + esc(t("headingLabel")) + '</span>' +
          '<input id="ls-edit-title" class="ls-edit-input" value="' + esc(editorDoc.title || "") + '" aria-label="' + esc(t("headingLabel")) + '">' +
        '</label>' +
        '<label class="ls-edit-field"><span class="ls-edit-label">' + esc(t("kickerLabel")) + '</span>' +
          '<input id="ls-edit-kicker" class="ls-edit-input" value="' + esc(editorDoc.kicker || "") + '" aria-label="' + esc(t("kickerLabel")) + '">' +
        '</label>' +
      '</div>' +
      '<label class="ls-edit-field"><span class="ls-edit-label">' + esc(t("watchLabel")) + '</span>' +
        '<textarea id="ls-edit-watch" class="ls-edit-textarea ls-edit-watch">' + esc(editorDoc.watch || "") + '</textarea>' +
      '</label>' +
      '<label class="ls-edit-field"><span class="ls-edit-label">' + esc(t("shortTextLabel")) + '</span>' +
        '<span class="ls-edit-help">' + esc(t("shortTextHint")) + '</span>' +
        '<textarea id="ls-edit-body" class="ls-edit-textarea ls-edit-body">' + esc(editorDoc.body || "") + '</textarea>' +
      '</label>';
    var hasSources = (editorDoc.groups || []).some(function (g) { return !!g.sources; });
    els.extras.innerHTML =
      '<div class="ls-edit-groups-head"><b>' + esc(t("questionGroups")) + '</b>' +
        '<span class="ls-edit-group-add">' +
          '<button type="button" class="ls-btn ls-btn--tiny" data-edit-add-group="1">+ ' + esc(t("addGroup")) + '</button>' +
          '<button type="button" class="ls-btn ls-btn--tiny" data-edit-add-source-group="1">+ ' + esc(hasSources ? t("addSource") : t("sources")) + '</button>' +
        '</span>' +
      '</div>' + renderEditorGroups();
    els.extras.hidden = false;
    els.watch.innerHTML = "";
    els.watch.hidden = true;
    els.cues.innerHTML = "";
    els.cues.hidden = true;
    bindEditor();
    updateEditorCount();
  }
  function bindEditor() {
    var body = els.body.querySelector("#ls-edit-body");
    if (body) body.addEventListener("input", function () {
      editorDoc.body = body.value;
      updateEditorCount();
      setEditorStatus("");
      scheduleEditorSave();
    });
    var titleInput = els.body.querySelector("#ls-edit-title");
    if (titleInput) titleInput.addEventListener("input", function () {
      editorDoc.title = titleInput.value;
      els.title.textContent = titleInput.value;
      scheduleEditorSave();
    });
    var kickerInput = els.body.querySelector("#ls-edit-kicker");
    if (kickerInput) kickerInput.addEventListener("input", function () {
      editorDoc.kicker = kickerInput.value;
      var base = activeStep();
      els.kicker.textContent = kickerInput.value + (base && base.substeps ? " · " + (state.substep + 1) + " / " + base.substeps.length : "");
      scheduleEditorSave();
    });
    var watchInput = els.body.querySelector("#ls-edit-watch");
    if (watchInput) watchInput.addEventListener("input", function () {
      editorDoc.watch = watchInput.value;
      scheduleEditorSave();
    });
    els.body.querySelectorAll("[data-edit-action]").forEach(function (btn) {
      btn.addEventListener("click", function () { editorAction(btn.getAttribute("data-edit-action")); });
    });
    els.extras.querySelectorAll("[data-edit-add-group]").forEach(function (btn) {
      btn.addEventListener("click", addEditorGroup);
    });
    els.extras.querySelectorAll("[data-edit-add-question]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        addEditorQuestion(btn.getAttribute("data-edit-add-question"));
      });
    });
    els.extras.querySelectorAll("[data-edit-add-source-group]").forEach(function (btn) {
      btn.addEventListener("click", addEditorSourceGroup);
    });
    els.extras.querySelectorAll("[data-edit-remove-group]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var gi = parseInt(btn.getAttribute("data-edit-remove-group"), 10);
        editorDoc.groups.splice(gi, 1);
        saveEditorDoc();
        renderEditor();
      });
    });
    els.extras.querySelectorAll("[data-edit-remove-question]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        removeEditorQuestion(btn.getAttribute("data-edit-remove-question"));
      });
    });
    els.extras.querySelectorAll("[data-edit-add-source]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        addEditorSource(parseInt(btn.getAttribute("data-edit-add-source"), 10));
      });
    });
    els.extras.querySelectorAll("[data-edit-remove-source]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        removeEditorSource(btn.getAttribute("data-edit-remove-source"));
      });
    });
    els.extras.querySelectorAll('[data-field^="source-"][data-g][data-s]').forEach(function (field) {
      field.addEventListener("input", function () {
        var gi = parseInt(field.getAttribute("data-g"), 10);
        var si = parseInt(field.getAttribute("data-s"), 10);
        var group = editorDoc.groups[gi];
        var src = group && group.sources && group.sources[si];
        if (!src) return;
        var key = field.getAttribute("data-field");
        if (key === "source-label") src.label = field.value;
        else if (key === "source-url") src.url = field.value;
        else if (key === "source-why") {
          if (src.why && typeof src.why === "object") src.why[LANG] = field.value;
          else src.why = field.value;
        }
        scheduleEditorSave();
      });
    });
    els.extras.querySelectorAll('[data-field="group-title"][data-g]').forEach(function (field) {
      field.addEventListener("input", function () {
        var gi = parseInt(field.getAttribute("data-g"), 10);
        if (editorDoc.groups[gi]) editorDoc.groups[gi].title = field.value;
        scheduleEditorSave();
      });
    });
    els.extras.querySelectorAll("[data-field][data-path]").forEach(function (field) {
      function sync() {
        var q = questionAt(field.getAttribute("data-path"));
        if (!q) return;
        var key = field.getAttribute("data-field");
        if (key === "title" || key === "body" || key === "tex") q[key] = field.value;
        scheduleEditorSave();
      }
      field.addEventListener("input", sync);
      field.addEventListener("change", sync);
    });
    els.extras.querySelectorAll(".ls-edit-group").forEach(function (groupEl) {
      groupEl.querySelectorAll("summary input, summary button").forEach(function (el) {
        el.addEventListener("click", function (e) { e.stopPropagation(); });
      });
    });
  }
  function addEditorGroup() {
    var stamp = Date.now();
    editorDoc.groups.push({
      id: "g-edit-" + stamp,
      title: t("newGroup"),
      questions: [makeQuestion("q-edit-" + stamp, t("newQuestion"), "")]
    });
    saveEditorDoc();
    renderText();
  }
  function addEditorSourceGroup() {
    for (var i = 0; i < editorDoc.groups.length; i++) {
      if (editorDoc.groups[i].sources) { addEditorSource(i); return; }
    }
    editorDoc.groups.push({
      id: "g-sources-" + Date.now(),
      title: t("sources"),
      sources: [{ label: t("newSource"), url: "", why: "" }]
    });
    saveEditorDoc();
    renderText();
    var input = els.extras.querySelector('[data-field="source-label"]');
    if (input) { try { input.focus(); } catch (e) {} }
  }
  function addEditorSource(gi) {
    var group = editorDoc.groups[gi];
    if (!group || !group.sources) return;
    group.sources.push({ label: t("newSource"), url: "", why: "" });
    saveEditorDoc();
    renderText();
    var input = els.extras.querySelector('[data-field="source-label"][data-g="' + gi + '"][data-s="' + (group.sources.length - 1) + '"]');
    if (input) { try { input.focus(); } catch (e) {} }
  }
  function removeEditorSource(path) {
    var parts = String(path).split(".").map(Number);
    var si = parts.pop();
    var group = editorDoc.groups[parts[0]];
    if (!group || !group.sources || isNaN(si)) return;
    group.sources.splice(si, 1);
    saveEditorDoc();
    renderText();
  }
  function addEditorQuestion(path) {
    var list = questionListAt(path);
    if (!list) return;
    list.push(makeQuestion("q-edit-" + Date.now() + "-" + list.length, t("newQuestion"), ""));
    saveEditorDoc();
    renderText();
  }
  function removeEditorQuestion(path) {
    var parts = String(path).split(".").map(Number);
    var index = parts.pop();
    var list = questionListAt(parts.join("."));
    if (!list || isNaN(index)) return;
    list.splice(index, 1);
    saveEditorDoc();
    renderText();
  }
  function sourceDocFor(lang, day, key) {
    var dayIndex = cfg.days.indexOf(day);
    var oldDay = state.day, oldStep = state.step, oldSub = state.substep;
    var store = textOverlay[lang] && textOverlay[lang][day.id];
    var saved = store ? store[key] : null;
    if (store) delete store[key];
    var parts = String(key).split(".");
    state.day = dayIndex >= 0 ? dayIndex : oldDay;
    state.step = parseInt(parts[0], 10) || 0;
    state.substep = parts.length > 1 ? (parseInt(parts[1], 10) || 0) : 0;
    var doc;
    try {
      doc = currentTextDoc();
    } finally {
      state.day = oldDay; state.step = oldStep; state.substep = oldSub;
      if (store && saved) store[key] = saved;
    }
    return doc;
  }
  function sourceWhyText(src, lang) {
    var why = src && src.why;
    if (why && typeof why === "object") return why[lang] || "";
    return typeof why === "string" ? why : "";
  }
  function idValue(item) { return item && item.id != null ? String(item.id) : ""; }
  function idsAreSubsequence(base, next) {
    if (!Array.isArray(base) || !Array.isArray(next)) return false;
    var nextIds = next.map(idValue);
    if (nextIds.some(function (id) { return !id; })) return false;
    var i = 0;
    for (var j = 0; j < base.length && i < nextIds.length; j++) {
      if (idValue(base[j]) === nextIds[i]) i++;
    }
    return i === nextIds.length;
  }
  function diffQuestionListMinimal(base, next, basePrefix, nextPrefix, patch, remove) {
    if (!Array.isArray(base) || !Array.isArray(next)) return false;
    if (!idsAreSubsequence(base, next)) return false;
    var nextIds = next.map(idValue);
    var fields = ["title", "body", "tex", "control", "controlLabel", "kind"];
    for (var bi = 0; bi < base.length; bi++) {
      var b = base[bi] || {};
      var id = idValue(b);
      var ni = nextIds.indexOf(id);
      if (ni < 0) { remove.push(basePrefix + ".questions." + bi); continue; }
      var n = next[ni] || {};
      var bp = basePrefix + ".questions." + bi;
      var np = nextPrefix + ".questions." + ni;
      for (var fi = 0; fi < fields.length; fi++) {
        var f = fields[fi];
        if ((b[f] || "") !== (n[f] || "")) patch[np + "." + f] = n[f];
      }
      var bq = Array.isArray(b.questions) ? b.questions : null;
      var nq = Array.isArray(n.questions) ? n.questions : null;
      if (!!bq !== !!nq) return false;
      if (bq && !diffQuestionListMinimal(bq, nq, bp, np, patch, remove)) return false;
    }
    return true;
  }
  function diffGroupsMinimal(base, next, lang) {
    if (!Array.isArray(base) || !Array.isArray(next)) return { replace: next };
    if (!idsAreSubsequence(base, next)) return { replace: next };
    var patch = {}, remove = [];
    var nextIds = next.map(idValue);
    for (var bi = 0; bi < base.length; bi++) {
      var b = base[bi] || {};
      var id = idValue(b);
      var ni = nextIds.indexOf(id);
      if (ni < 0) { remove.push(String(bi)); continue; }
      var n = next[ni] || {};
      var bp = String(bi), np = String(ni);
      if ((b.title || "") !== (n.title || "")) patch[np + ".title"] = n.title;
      var bs = Array.isArray(b.sources) ? b.sources : null;
      var ns = Array.isArray(n.sources) ? n.sources : null;
      if (!!bs !== !!ns) return { replace: next };
      if (bs) {
        if (bs.length !== ns.length) return { replace: next };
        for (var si = 0; si < bs.length; si++) {
          var bS = bs[si] || {}, nS = ns[si] || {}, sp = np + ".sources." + si;
          if ((bS.label || "") !== (nS.label || "")) patch[sp + ".label"] = nS.label;
          if ((bS.url || "") !== (nS.url || "")) patch[sp + ".url"] = nS.url;
          var bw = sourceWhyText(bS, lang), nw = sourceWhyText(nS, lang);
          if (bw !== nw) patch[sp + ".why"] = nw;
        }
      } else {
        var bq = Array.isArray(b.questions) ? b.questions : null;
        var nq = Array.isArray(n.questions) ? n.questions : null;
        if (!!bq !== !!nq) return { replace: next };
        if (bq && !diffQuestionListMinimal(bq, nq, bp, np, patch, remove)) return { replace: next };
      }
    }
    var result = {};
    if (Object.keys(patch).length) result.patch = patch;
    if (remove.length) result.remove = remove;
    return result;
  }
  function applyGroupPatch(groups, patch, lang) {
    Object.keys(patch || {}).forEach(function (path) {
      var parts = String(path).split(".");
      var gi = parseInt(parts.shift(), 10);
      var target = groups[gi];
      if (!target) return;
      var last = parts.pop();
      while (parts.length) {
        var kind = parts.shift();
        var idx = parseInt(parts.shift(), 10);
        var list = target[kind];
        if (!list || !list[idx]) return;
        target = list[idx];
      }
      if (last === "why") {
        if (target.why && typeof target.why === "object") target.why[lang] = patch[path];
        else target.why = patch[path];
      } else {
        target[last] = patch[path];
      }
    });
  }
  function removalPathIndices(path) {
    return String(path).split(".").filter(function (x) { return /^\d+$/.test(x); }).map(Number);
  }
  function compareRemovalPath(a, b) {
    var A = removalPathIndices(a), B = removalPathIndices(b);
    if (A.length !== B.length) return B.length - A.length;
    for (var i = 0; i < A.length; i++) {
      if (A[i] !== B[i]) return B[i] - A[i];
    }
    return 0;
  }
  function applyGroupRemovals(groups, paths) {
    (paths || []).slice().sort(compareRemovalPath).forEach(function (path) {
      var parts = String(path).split(".");
      var gi = parseInt(parts.shift(), 10);
      if (!groups[gi]) return;
      if (!parts.length) { groups.splice(gi, 1); return; }
      var target = groups[gi];
      while (parts.length) {
        var kind = parts.shift();
        var idx = parseInt(parts.shift(), 10);
        var list = target && target[kind];
        if (!list || !list[idx]) return;
        if (!parts.length) { list.splice(idx, 1); return; }
        target = list[idx];
      }
    });
  }
  function changeFor(lang, day, key, entry) {
    if (!day || !entry) return null;
    var source = sourceDocFor(lang, day, key);
    var edit = {
      body: typeof entry.body === "string" ? entry.body : "",
      title: typeof entry.title === "string" ? entry.title : "",
      kicker: typeof entry.kicker === "string" ? entry.kicker : "",
      watch: typeof entry.watch === "string" ? entry.watch : "",
      groups: Array.isArray(entry.groups) ? cloneData(entry.groups) : []
    };
    var changed = [];
    var diff = {};
    ["title", "kicker", "watch", "body"].forEach(function (field) {
      if ((edit[field] || "") !== (source[field] || "")) {
        changed.push(field);
        diff[field] = edit[field];
      }
    });
    if (JSON.stringify(edit.groups) !== JSON.stringify(source.groups || [])) {
      changed.push("groups");
      var gd = diffGroupsMinimal(source.groups || [], edit.groups || [], lang);
      if (gd.replace) {
        diff.groups_replace = gd.replace;
      } else {
        if (gd.patch && Object.keys(gd.patch).length) diff.groups_patch = gd.patch;
        if (gd.remove && gd.remove.length) diff.groups_remove = gd.remove;
        if (!diff.groups_patch && !diff.groups_remove) diff.groups_replace = edit.groups;
      }
    }
    if (!changed.length) return null;
    var parts = String(key).split(".");
    return {
      lang: lang,
      translate_to: lang === "de" ? "en" : "de",
      page: day.id,
      step: parseInt(parts[0], 10) || 0,
      substep: parts.length > 1 ? (parseInt(parts[1], 10) || 0) : 0,
      text_key: String(key),
      slide_title: edit.title || source.title || "",
      changed_fields: changed,
      diff: diff
    };
  }
  function copyEditorPayload() {
    saveEditorDoc();
    var day = activeDay();
    var key = textStepKey();
    var store = textOverlay[LANG] && textOverlay[LANG][day.id];
    var entry = store ? store[key] : null;
    var change = changeFor(LANG, day, key, entry);
    var payload = {
      version: 2,
      schema: "learnsys-changes/v2",
      kind: "learnsys-changes",
      data_file: "intuition_learnsys-data.js",
      generated_at: new Date().toISOString(),
      overlay_revision: cfg && cfg.overlayRevision || "",
      apply_to: ["de", "en"],
      multi_language: true,
      translation_note: "Apply every change to both languages; translate the missing language.",
      changes: change ? [change] : []
    };
    copyText(JSON.stringify(payload, null, 2), function () {
      setEditorStatus(t("copied"));
    });
  }
  function flashButton(btn, text) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = text;
    setTimeout(function () { btn.textContent = old; }, 1400);
  }
  function exportTextData() {
    var changes = [];
    ["de", "en"].forEach(function (lang) {
      var store = textOverlay[lang] || {};
      Object.keys(store).forEach(function (dayId) {
        var day = null;
        for (var i = 0; i < cfg.days.length; i++) if (cfg.days[i].id === dayId) { day = cfg.days[i]; break; }
        if (!day) return;
        var steps = store[dayId] || {};
        Object.keys(steps).forEach(function (key) {
          var change = changeFor(lang, day, key, steps[key]);
          if (change) changes.push(change);
        });
      });
    });
    changes.sort(function (a, b) {
      var ka = a.lang + "|" + a.page + "|" + a.text_key;
      var kb = b.lang + "|" + b.page + "|" + b.text_key;
      return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });
    var data = {
      version: 2,
      schema: "learnsys-changes/v2",
      kind: "learnsys-changes",
      data_file: "intuition_learnsys-data.js",
      generated_at: new Date().toISOString(),
      overlay_revision: cfg && cfg.overlayRevision || "",
      pages: cfg.days.map(function (d) { return d.id; }),
      apply_to: ["de", "en"],
      multi_language: true,
      translation_note: "Apply every change to both languages; translate the missing language.",
      changes: changes
    };
    if (Object.keys(layoutOverlay).length) data.layout = cloneData(layoutOverlay);
    return data;
  }
  function downloadJSON(data, name) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function openJSONModal() {
    if (!els.jsonModal) return;
    var data = exportTextData();
    if (els.jsonText) els.jsonText.value = JSON.stringify(data, null, 2);
    els.jsonModal.hidden = false;
    if (els.jsonText) setTimeout(function () {
      try { els.jsonText.focus(); els.jsonText.select(); } catch (e) {}
    }, 40);
  }
  function closeJSONModal() {
    if (els.jsonModal) els.jsonModal.hidden = true;
  }
  function downloadCurrentJSON() {
    var stamp = new Date().toISOString().slice(0, 10);
    downloadJSON(exportTextData(), "learnsys-texts-" + stamp + ".json");
  }
  function importTextData(obj) {
    if (!obj || typeof obj !== "object") throw new Error("invalid json");
    var found = false;
    if (obj.kind === "learnsys-changes" && Array.isArray(obj.changes)) {
      obj.changes.forEach(function (ch) {
        if (!ch || !ch.lang || !ch.page || !ch.text_key || (!ch.edit && !ch.diff)) return;
        var lang = ch.lang === "en" ? "en" : "de";
        var e = null;
        if (ch.edit) {
          e = {
            body: typeof ch.edit.body === "string" ? ch.edit.body : "",
            title: typeof ch.edit.title === "string" ? ch.edit.title : "",
            kicker: typeof ch.edit.kicker === "string" ? ch.edit.kicker : "",
            watch: typeof ch.edit.watch === "string" ? ch.edit.watch : "",
            groups: Array.isArray(ch.edit.groups) ? ch.edit.groups : []
          };
        } else {
          var day = null;
          for (var di = 0; di < cfg.days.length; di++) if (cfg.days[di].id === ch.page) { day = cfg.days[di]; break; }
          if (!day) return;
          var base = sourceDocFor(lang, day, String(ch.text_key));
          e = {
            body: base.body || "",
            title: base.title || "",
            kicker: base.kicker || "",
            watch: base.watch || "",
            groups: cloneData(base.groups || [])
          };
          var d = ch.diff || {};
          ["title", "kicker", "watch", "body"].forEach(function (f) {
            if (Object.prototype.hasOwnProperty.call(d, f)) e[f] = d[f];
          });
          if (Array.isArray(d.groups_replace)) {
            e.groups = cloneData(d.groups_replace);
          } else {
            if (Array.isArray(d.groups_remove)) applyGroupRemovals(e.groups, d.groups_remove);
            if (d.groups_patch) applyGroupPatch(e.groups, d.groups_patch, lang);
          }
        }
        if (!textOverlay[lang]) textOverlay[lang] = {};
        if (!textOverlay[lang][ch.page]) textOverlay[lang][ch.page] = {};
        textOverlay[lang][ch.page][String(ch.text_key)] = e;
        found = true;
      });
    }
    var incoming = obj.texts && typeof obj.texts === "object" ? obj.texts : obj;
    ["de", "en"].forEach(function (lang) {
      if (!incoming[lang] || typeof incoming[lang] !== "object") return;
      found = true;
      if (!textOverlay[lang]) textOverlay[lang] = {};
      Object.keys(incoming[lang]).forEach(function (dayId) {
        var srcDay = incoming[lang][dayId];
        if (!srcDay || typeof srcDay !== "object") return;
        if (!textOverlay[lang][dayId]) textOverlay[lang][dayId] = {};
        Object.keys(srcDay).forEach(function (key) {
          var entry = srcDay[key];
          if (!entry || typeof entry !== "object") return;
          textOverlay[lang][dayId][key] = {
            body: typeof entry.body === "string" ? entry.body : "",
            title: typeof entry.title === "string" ? entry.title : "",
            kicker: typeof entry.kicker === "string" ? entry.kicker : "",
            watch: typeof entry.watch === "string" ? entry.watch : "",
            groups: Array.isArray(entry.groups) ? entry.groups : []
          };
        });
      });
    });
    if (!found) throw new Error("no texts");
    if (obj.layout && typeof obj.layout === "object") {
      layoutOverlay = cloneData(obj.layout);
      persistLayout();
      lastPosCount = -1;
    }
    persistTextOverlay();
    renderAll();
    writeHash();
  }
  function doImportFile(file, btn) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        importTextData(JSON.parse(String(reader.result || "")));
        flashButton(btn, "✓");
      } catch (e) {
        flashButton(btn, "!");
      }
    };
    reader.onerror = function () { flashButton(btn, "!"); };
    reader.readAsText(file);
  }
  function bindJSONControls() {
    var importBtn = null;
    root.querySelectorAll("[data-ls-export]").forEach(function (btn) {
      btn.addEventListener("click", openJSONModal);
    });
    root.querySelectorAll("[data-ls-import]").forEach(function (btn) {
      importBtn = importBtn || btn;
      btn.addEventListener("click", function () {
        if (els.jsonFile) {
          els.jsonFile.value = "";
          els.jsonFile.click();
        }
      });
    });
    if (els.jsonFile) els.jsonFile.addEventListener("change", function () {
      doImportFile(els.jsonFile.files && els.jsonFile.files[0], importBtn);
    });
    if (els.jsonClose) els.jsonClose.addEventListener("click", closeJSONModal);
    if (els.jsonModal) els.jsonModal.addEventListener("click", function (e) {
      if (e.target === els.jsonModal) closeJSONModal();
    });
    if (els.jsonCopy) els.jsonCopy.addEventListener("click", function () {
      if (!els.jsonText) return;
      copyText(els.jsonText.value, function () { flashButton(els.jsonCopy, "✓"); });
    });
    if (els.jsonDownload) els.jsonDownload.addEventListener("click", downloadCurrentJSON);
  }
  function editorAction(action) {
    if (action === "save") {
      saveEditorDoc();
      setEditorStatus(t("saved"));
      updateEditorCount();
    } else if (action === "copy") {
      copyEditorPayload();
    } else if (action === "download-json") {
      downloadCurrentJSON();
      setEditorStatus(t("exportOk"));
    } else if (action === "reset") {
      var store = textStore();
      delete store[textStepKey()];
      persistTextOverlay();
      editorCtx = editorContext();
      editorDoc = currentTextDoc();
      renderText();
      setEditorStatus(t("resetDone"));
    } else if (action === "form") {
      saveEditorDoc();
      editFormMode = true;
      renderText();
    } else if (action === "inline") {
      saveEditorDoc();
      editFormMode = false;
      renderText();
    } else if (action === "exit") {
      toggleEdit(false);
    }
  }
  function focusEditorTarget(target) {
    if (!target) return;
    var el = null;
    if (!editFormMode) {
      if (target.kind === "question") {
        el = els.extras.querySelector('[data-edit-question-path="' + target.path + '"][data-edit-question-field="' + (target.field || "body") + '"]');
      } else {
        el = els.textBody.querySelector('[data-edit-field="' + target.kind + '"]');
      }
    } else if (target.kind === "question") {
      el = els.extras.querySelector('[data-field="' + (target.field || "body") + '"][data-path="' + target.path + '"]');
    } else {
      el = els.body.querySelector("#ls-edit-" + target.kind);
    }
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) {}
    if (el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function editFocus(target) {
    if (state.edit) focusEditorTarget(target);
    else toggleEdit(true, target);
  }
  function toggleEdit(force, target) {
    if (!LOCAL_EDITOR) return;
    var next = typeof force === "boolean" ? force : !state.edit;
    if (state.edit && !next) saveEditorDoc();
    state.edit = next;
    editFormMode = false;
    if (state.edit) {
      editorCtx = editorContext();
      editorDoc = currentTextDoc();
    } else {
      editorDoc = null;
      editorCtx = null;
    }
    renderText();
    if (state.edit) {
      if (target) {
        focusEditorTarget(target);
      } else {
        if (els.textScroll) els.textScroll.scrollTo({ top: 0, behavior: "smooth" });
        var inlineBody = els.textBody.querySelector('[data-edit-field="body"]');
        var ta = inlineBody || els.body.querySelector("#ls-edit-body");
        if (ta) { try { ta.focus({ preventScroll: true }); } catch (e) {} }
      }
    }
  }

  function renderStage() {
    var d = activeDay();
    var base = activeStep();
    var s = activeView();
    var doc = state.edit && editorDoc ? editorDoc : currentTextDoc();
    els.stageKicker.textContent = doc.kicker || (base && base.substeps ? s.kicker : d.kicker);
    els.stageTitle.textContent = doc.title || s.title;
    if (els.stage) els.stage.setAttribute("data-step", String(state.step));
    els.credit.textContent = d.credit || "";
    mountDemo(d, s);
  }

  function preloadNextScene(d) {
    if (!demo || !demo.preload || !d || !d.steps) return;
    var base = stepAt(d, state.step);
    var nextStep = base && base.substeps ? base.substeps[state.substep + 1] : stepAt(d, state.step + 1);
    if (!nextStep || !nextStep.demoState || !nextStep.demoState.scene) return;
    var sceneName = nextStep.demoState.scene;
    var preloadDemo = demo, preloadDay = d.id;
    var run = function () {
      if (demo === preloadDemo && currentDemoDay === preloadDay) {
        try { preloadDemo.preload(sceneName); } catch (e) {}
      }
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 1200 });
    else setTimeout(run, 400);
  }
  function showDemoLoader() {
    if (!els.demoLoader) return;
    clearTimeout(demoLoaderTimer);
    demoLoaderShownAt = performance.now();
    els.demoLoader.hidden = false;
    window.__lsDemoLoading = true;
    if (document.body) document.body.classList.add("ls-demo-loading");
    if (els.demoLoaderAnim) els.demoLoaderAnim.start();
  }
  function hideDemoLoader() {
    if (!els.demoLoader) return;
    clearTimeout(demoLoaderTimer);
    els.demoLoader.hidden = true;
    window.__lsDemoLoading = false;
    if (document.body) document.body.classList.remove("ls-demo-loading");
    if (els.demoLoaderAnim) els.demoLoaderAnim.stop();
  }
  function hideDemoLoaderWhenReady() {
    if (!els.demoLoader) return;
    var wait = Math.max(0, 220 - (performance.now() - demoLoaderShownAt));
    clearTimeout(demoLoaderTimer);
    var iframe = els.demo ? els.demo.querySelector("iframe") : null;
    function finish() {
      demoLoaderTimer = setTimeout(hideDemoLoader, wait);
    }
    function readyToHide() {
      if (demo && typeof demo.loading === "function" && demo.loading()) {
        demoLoaderTimer = setTimeout(readyToHide, 120);
        return;
      }
      finish();
    }
    if (iframe) {
      var loaded = false;
      function onLoad() {
        if (loaded) return;
        loaded = true;
        readyToHide();
      }
      try {
        if (iframe.contentDocument && iframe.contentDocument.readyState === "complete") onLoad();
        else iframe.addEventListener("load", onLoad, { once: true });
      } catch (e) {
        iframe.addEventListener("load", onLoad, { once: true });
      }
      setTimeout(onLoad, 3000);
      return;
    }
    requestAnimationFrame(function () { requestAnimationFrame(readyToHide); });
  }
  function mountDemo(d, s) {
    if (morphHiddenEl) { morphHiddenEl.style.opacity = ""; morphHiddenEl = null; }
    var sameSlide = lastDemoDay === state.day && lastDemoStep === state.step;
    var samePosition = sameSlide && lastDemoSub === state.substep;
    var positionKey = state.day + "." + state.step + "." + state.substep;
    var nextScene = s && s.demoState && s.demoState.scene ? s.demoState.scene : null;
    var revisit = !!visitedDemoPositions[positionKey] && nextScene && lastAppliedScene === nextScene && lastAppliedPositionKey === positionKey;
    var meta = { step: state.step, dir: 0, substep: state.substep, subDir: 0, revisit: revisit };
    if (lastDemoDay === state.day && lastDemoStep != null) {
      meta.dir = state.step - lastDemoStep;
      if (sameSlide && lastDemoSub != null) meta.subDir = state.substep - lastDemoSub;
    }
    if (!samePosition) { visitedDemoPositions[positionKey] = true; demoStepDepth = 0; }
    lastDemoDay = state.day;
    lastDemoStep = state.step;
    lastDemoSub = state.substep;
    if (els.demo) els.demo.setAttribute("data-scene", nextScene || "");
    if (!nextScene) {
      lastAppliedScene = null;
      lastAppliedPositionKey = null;
      els.app.classList.add("is-text-only");
      els.app.classList.remove("is-demo-focus");
      if (els.focus) {
        els.focus.setAttribute("aria-pressed", "false");
        els.focus.textContent = t("demoLarge");
      }
      if (demo && demo.destroy) { try { demo.destroy(); } catch (e) {} }
      demo = null;
      currentDemoDay = null;
      lastMountedScene = null;
      demoStepDepth = 0;
      els.demo.innerHTML = "";
      hideDemoLoader();
      return;
    }
    els.app.classList.remove("is-text-only");
    var sceneChanged = !!nextScene && nextScene !== lastMountedScene;
    var needsLoader = !demo || currentDemoDay !== d.id || (sceneChanged && !sameSlide);
    if (needsLoader) showDemoLoader();
    if (demo && currentDemoDay === d.id) {
      if (!meta.revisit) {
        try { if (demo.update) demo.update(s.demoState || {}, meta); } catch (err) {}
      }
      if (nextScene) { lastMountedScene = nextScene; lastAppliedScene = nextScene; lastAppliedPositionKey = positionKey; }
      preloadNextScene(d);
      if (sceneChanged) hideDemoLoaderWhenReady();
      else if (needsLoader) hideDemoLoader();
      return;
    }
    if (demo && demo.destroy) {
      try { demo.destroy(); } catch (e) {}
    }
    demo = null;
    demoStepDepth = 0;
    currentDemoDay = d.id;
    els.demo.innerHTML = "";
    var fn = DEMOS[d.demo];
    if (!fn) {
      els.demo.innerHTML = '<div class="ls-empty">' + esc(t("demoNotFound")) + esc(d.demo) + '</div>';
      hideDemoLoader();
      return;
    }
    var demoConfig = {
      lang: LANG,
      colors: colors,
      esc: esc,
      termHTML: termHTML,
      font: fontPx,
      fit: fitCanvas,
      fitPair: fitPair,
      typeset: typesetScope,
      motion: LS.motion,
      scene: LS.scene,
      util: LS.util,
      asset: LS.asset,
      visual: window.LearnSysVisuals || null,
      kit: window.LearnSysSceneKit || null,
      reducedMotion: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
      onHint: function () {},
      go: go,
      goStep: function (step) { go(state.day, step); },
      canGoNext: function () { return hasNextPage(); },
      canGoPrev: function () { return hasPrevPage(); },
      goNext: function () {
        if (cfg.eoySingle) { next(); return; }
        var day = cfg.days[state.day];
        if (!day) return;
        if (state.step < day.steps.length - 1) go(state.day, state.step + 1);
        else if (state.day < cfg.days.length - 1) go(state.day + 1, 0);
      },
      goPrev: function () {
        if (cfg.eoySingle) { prev(); return; }
        var day = cfg.days[state.day];
        if (!day) return;
        if (state.step > 0) go(state.day, state.step - 1);
        else if (state.day > 0) {
          var prevDay = cfg.days[state.day - 1];
          go(state.day - 1, prevDay.steps.length - 1);
        }
      }
    };
    currentDemoConfig = demoConfig;
    try { demo = fn(els.demo, demoConfig); } catch (err) { demo = null; els.demo.innerHTML = '<div class="ls-empty">' + esc(t("demoNotFound")) + '</div>'; hideDemoLoader(); return; }
    try { if (demo && demo.update) demo.update(s.demoState || {}, meta); } catch (err) {}
    if (nextScene) { lastMountedScene = nextScene; lastAppliedScene = nextScene; lastAppliedPositionKey = positionKey; }
    preloadNextScene(d);
    if (needsLoader) hideDemoLoaderWhenReady();
  }

  // Rebuild the current demo and replay its internal next() steps. This is the
  // generic fallback for demos that do not implement a working prev().
  function recreateDemoForReplay() {
    var d = activeDay();
    var s = activeView();
    if (!d || !s || !d.demo || !currentDemoConfig) return false;
    var fn = DEMOS[d.demo];
    var nextScene = s.demoState && s.demoState.scene ? s.demoState.scene : null;
    if (!fn || !nextScene) return false;
    if (demo && demo.destroy) { try { demo.destroy(); } catch (e) {} }
    demo = null;
    currentDemoDay = d.id;
    els.demo.innerHTML = "";
    try { demo = fn(els.demo, currentDemoConfig); } catch (err) { demo = null; return false; }
    if (!demo) return false;
    try { if (demo.update) demo.update(s.demoState || {}, { step: state.step, dir: 0, substep: state.substep, subDir: 0, revisit: false }); } catch (err) {}
    if (els.demo) els.demo.setAttribute("data-scene", nextScene);
    lastMountedScene = nextScene;
    lastAppliedScene = nextScene;
    lastAppliedPositionKey = state.day + "." + state.step + "." + state.substep;
    return true;
  }
  function replayDemoTo(depth) {
    depth = Math.max(0, depth | 0);
    if (!recreateDemoForReplay()) return false;
    if (demo && demo.replayable === false) {
      demoStepDepth = 0;
      rememberDemoDepth();
      return false;
    }
    var reached = 0;
    for (var i = 0; i < depth; i++) {
      if (demo && typeof demo.next === "function" && demo.next()) reached++;
      else break;
    }
    demoStepDepth = reached;
    rememberDemoDepth();
    if (demo && typeof demo.speedUp === "function" && typeof demo.busy === "function" && demo.busy()) {
      try { demo.speedUp(); } catch (e) {}
    }
    try { if (demo.resize) demo.resize(); } catch (e) {}
    return true;
  }

  function renderCalendar() {
    if (!els.calGrid) return;
    var d = activeDay();
    function card(i, s, compact, title) {
      var stepTitle = title || s.title || t("step") + " " + (i + 1);
      var kicker = s.kicker || "";
      return '<button type="button" class="ls-cal-card' + (compact ? ' ls-cal-card--sub' : '') + (i === state.step ? ' is-on' : '') + '" data-step="' + i + '" data-no-height-test="1"><span class="ls-cal-num">' + (i + 1) + '</span><span class="ls-cal-kicker">' + esc(compact ? t("step") + " " + (i + 1) : kicker) + '</span><b>' + esc(compact ? (kicker || stepTitle) : stepTitle) + '</b></button>';
    }
    var terms = foldText(els.calSearch ? els.calSearch.value : "").split(/\s+/).filter(Boolean);
    function matches(item) {
      if (!terms.length) return true;
      var s = item.s || {};
      var hay = foldText((item.title || "") + " " + (s.kicker || "") + " " + (s.teaser || "") + " " + (s.body || "")).replace(/<[^>]*>/g, " ");
      return terms.every(function (term) { return hay.indexOf(term) >= 0; });
    }
    var items = [];
    visibleIndexes(d).forEach(function (entry, i) {
      var s = entryStep(d, entry);
      var title = displayStepTitle(d, entry, s) || t("step") + " " + (i + 1);
      var item = { s: s, i: i, title: title };
      if (matches(item)) items.push(item);
    });
    if (!items.length && terms.length) {
      els.calGrid.innerHTML = '<div class="ls-cal-empty">' + esc(t("calendarNoResults")) + '</div>';
      return;
    }
    var groups = [];
    items.forEach(function (item) {
      var last = groups[groups.length - 1];
      if (last && last.title === item.title) last.items.push(item);
      else groups.push({ title: item.title, items: [item] });
    });
    els.calGrid.innerHTML = groups.map(function (g) {
      if (g.items.length === 1) return card(g.items[0].i, g.items[0].s, false, g.items[0].title);
      return '<div class="ls-cal-group"><div class="ls-cal-group-title">' + esc(g.title) + '</div><div class="ls-cal-group-cards">' +
        g.items.map(function (x) { return card(x.i, x.s, true, x.title); }).join("") +
        '</div></div>';
    }).join("");
    els.calGrid.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        go(state.day, parseInt(b.getAttribute("data-step"), 10));
        closeCalendar();
      });
    });
  }
  function openCalendar() {
    if (!els.calOverlay) return;
    renderCalendar();
    els.calOverlay.hidden = false;
    var focusTarget = els.calSearch || els.calClose;
    if (focusTarget) setTimeout(function () { try { focusTarget.focus({ preventScroll: true }); } catch (e) {} }, 40);
  }
  function closeCalendar() {
    if (els.calOverlay) els.calOverlay.hidden = true;
  }

  function currentLayoutEntry() {
    return entryAt(activeDay(), state.step);
  }
  function runLayoutChange(fn) {
    var day = activeDay();
    if (!day) return;
    var current = currentLayoutEntry();
    fn(day);
    persistLayout();
    var idx = current == null ? 0 : visibleIndexOfEntry(day, current);
    if (idx < 0) idx = Math.min(state.step, Math.max(0, visibleCount(day) - 1));
    state.step = Math.max(0, idx);
    lastPosCount = -1;
    renderAll();
    writeHash();
    renderLayoutPanel();
  }
  function promoteStep(day, stepIndex) {
    var base = day.steps[stepIndex];
    if (!base || !base.substeps || base.substeps.length < 2) return false;
    var l = layoutFor(day);
    var parent = String(stepIndex);
    var order = l.order.filter(function (e) { return e.indexOf(parent + ".") !== 0; });
    var promoted = l.promoted.filter(function (e) { return e.indexOf(parent + ".") !== 0; });
    var hidden = l.hidden.slice();
    var insertAt = order.indexOf(parent);
    if (insertAt < 0) insertAt = order.length - 1;
    var keys = base.substeps.map(function (_, sub) {
      var key = parent + "." + sub;
      promoted.push(key);
      return key;
    });
    order.splice.apply(order, [insertAt + 1, 0].concat(keys));
    if (hidden.indexOf(parent) < 0) hidden.push(parent);
    layoutOverlay[day.id] = { order: order, hidden: hidden, promoted: promoted };
    return true;
  }
  function unpromoteStep(day, stepIndex) {
    var parent = String(stepIndex);
    var l = layoutFor(day);
    var order = l.order.filter(function (e) { return e.indexOf(parent + ".") !== 0; });
    var promoted = l.promoted.filter(function (e) { return e.indexOf(parent + ".") !== 0; });
    var hidden = l.hidden.filter(function (e) { return e !== parent && e.indexOf(parent + ".") !== 0; });
    layoutOverlay[day.id] = { order: order, hidden: hidden, promoted: promoted };
    return true;
  }
  function moveEntry(day, entry, dir) {
    var l = layoutFor(day);
    var order = l.order.slice();
    var at = order.indexOf(String(entry));
    if (at < 0) return false;
    var to = at + (dir < 0 ? -1 : 1);
    if (to < 0 || to >= order.length) return false;
    var tmp = order[at];
    order[at] = order[to];
    order[to] = tmp;
    layoutOverlay[day.id] = { order: order, hidden: l.hidden.slice(), promoted: l.promoted.slice() };
    return true;
  }
  function hideEntry(day, entry) {
    if (visibleCount(day) <= 1) return false;
    var l = layoutFor(day);
    var key = String(entry);
    var hidden = l.hidden.slice();
    if (hidden.indexOf(key) < 0) hidden.push(key);
    layoutOverlay[day.id] = { order: l.order.slice(), hidden: hidden, promoted: l.promoted.slice() };
    return true;
  }
  function showEntry(day, entry) {
    var l = layoutFor(day);
    var key = String(entry);
    var hidden = l.hidden.filter(function (e) { return e !== key; });
    layoutOverlay[day.id] = { order: l.order.slice(), hidden: hidden, promoted: l.promoted.slice() };
    return true;
  }
  function resetLayout(day) {
    if (layoutOverlay[day.id]) delete layoutOverlay[day.id];
    persistLayout();
  }
  function renderLayoutPanel() {
    if (!els.layoutList) return;
    var day = activeDay();
    if (!day) {
      els.layoutList.innerHTML = "";
      return;
    }
    var l = layoutFor(day);
    var rows = visibleEntries(day).map(function (entry, i) {
      var s = entryStep(day, entry) || {};
      var isPromoted = entry.indexOf(".") >= 0;
      var parentIndex = parseInt(entry.split(".")[0], 10);
      var parent = day.steps[parentIndex];
      var hasPromoted = l.promoted.some(function (p) { return p.indexOf(entry + ".") === 0; });
      var canPromote = !isPromoted && parent && parent.substeps && parent.substeps.length > 1 && !hasPromoted;
      return '<div class="ls-layout-row' + (i === state.step ? " is-on" : "") + '" data-entry="' + esc(entry) + '">' +
        '<span class="ls-layout-num">' + (i + 1) + '</span>' +
        '<span class="ls-layout-title">' + esc(displayStepTitle(day, entry, s) || (t("step") + " " + (i + 1))) +
          (isPromoted ? ' <span class="ls-layout-tag">' + esc(t("promoted")) + '</span>' : '') +
        '</span>' +
        '<span class="ls-layout-actions">' +
          '<button type="button" class="ls-layout-btn" data-layout-action="up" data-entry="' + esc(entry) + '" title="' + esc(t("moveUp")) + '" aria-label="' + esc(t("moveUp")) + '">▲</button>' +
          '<button type="button" class="ls-layout-btn" data-layout-action="down" data-entry="' + esc(entry) + '" title="' + esc(t("moveDown")) + '" aria-label="' + esc(t("moveDown")) + '">▼</button>' +
          '<button type="button" class="ls-layout-btn" data-layout-action="hide" data-entry="' + esc(entry) + '" title="' + esc(t("hideSlide")) + '" aria-label="' + esc(t("hideSlide")) + '">−</button>' +
          (canPromote ? '<button type="button" class="ls-layout-btn" data-layout-action="promote" data-step="' + parentIndex + '">' + esc(t("splitSubsteps")) + '</button>' : '') +
          (hasPromoted ? '<button type="button" class="ls-layout-btn" data-layout-action="unpromote" data-step="' + parentIndex + '">' + esc(t("mergeSubsteps")) + '</button>' : '') +
        '</span>' +
      '</div>';
    });
    var hiddenRows = l.order.filter(function (e) { return l.hidden.indexOf(e) >= 0; }).map(function (entry) {
      var s = entryStep(day, entry) || {};
      var parentIndex = parseInt(entry.split(".")[0], 10);
      var parent = day.steps[parentIndex];
      var hasPromoted = l.promoted.some(function (p) { return p.indexOf(entry + ".") === 0; });
      var canPromote = entry.indexOf(".") < 0 && parent && parent.substeps && parent.substeps.length > 1 && !hasPromoted;
      return '<div class="ls-layout-row is-hidden" data-entry="' + esc(entry) + '">' +
        '<span class="ls-layout-num">×</span>' +
        '<span class="ls-layout-title">' + esc(displayStepTitle(day, entry, s) || (t("step") + " " + (parentIndex + 1))) + '</span>' +
        '<span class="ls-layout-actions">' +
          '<button type="button" class="ls-layout-btn" data-layout-action="show" data-entry="' + esc(entry) + '" title="' + esc(t("showSlide")) + '" aria-label="' + esc(t("showSlide")) + '">+</button>' +
          (canPromote ? '<button type="button" class="ls-layout-btn" data-layout-action="promote" data-step="' + parentIndex + '">' + esc(t("splitSubsteps")) + '</button>' : '') +
          (hasPromoted ? '<button type="button" class="ls-layout-btn" data-layout-action="unpromote" data-step="' + parentIndex + '">' + esc(t("mergeSubsteps")) + '</button>' : '') +
        '</span>' +
      '</div>';
    });
    els.layoutList.innerHTML = rows.join("") +
      (hiddenRows.length ? '<div class="ls-layout-sub">' + esc(t("hiddenSlides")) + '</div>' + hiddenRows.join("") : "");
  }
  function openLayout() {
    if (!els.layoutOverlay) return;
    renderLayoutPanel();
    var solo = els.layoutOverlay.querySelector('[data-ls-solo]');
    if (solo) {
      if (cfg.demoPreview) {
        solo.href = cfg.demoPreview + '?scene=' + encodeURIComponent(activeDay().demo) + '&lang=' + LANG;
        solo.hidden = false;
      } else {
        solo.hidden = true;
      }
    }
    els.layoutOverlay.hidden = false;
    if (els.layoutClose) setTimeout(function () { try { els.layoutClose.focus({ preventScroll: true }); } catch (e) {} }, 40);
  }
  function closeLayout() {
    if (els.layoutOverlay) els.layoutOverlay.hidden = true;
  }
  function bindLayoutPanel() {
    if (els.layoutOverlay) {
      els.layoutOverlay.addEventListener("click", function (e) {
        if (e.target === els.layoutOverlay) { closeLayout(); return; }
        var btn = e.target.closest("[data-layout-action]");
        if (!btn) return;
        var action = btn.getAttribute("data-layout-action");
        var entry = btn.getAttribute("data-entry");
        var step = parseInt(btn.getAttribute("data-step"), 10);
        if (action === "reset") runLayoutChange(function (day) { resetLayout(day); });
        else if (action === "up" || action === "down") runLayoutChange(function (day) { moveEntry(day, entry, action === "up" ? -1 : 1); });
        else if (action === "hide") runLayoutChange(function (day) { hideEntry(day, entry); });
        else if (action === "show") runLayoutChange(function (day) { showEntry(day, entry); });
        else if (action === "promote") runLayoutChange(function (day) { promoteStep(day, step); });
        else if (action === "unpromote") runLayoutChange(function (day) { unpromoteStep(day, step); });
      });
    }
    if (els.layoutClose) els.layoutClose.addEventListener("click", closeLayout);
    root.querySelectorAll("[data-ls-layout]").forEach(function (btn) {
      btn.addEventListener("click", openLayout);
    });
  }

  function stepKey(day, step) {
    return (day && day.id ? day.id : "day") + ":" + step;
  }
  function rememberSubstep() {
    var day = activeDay();
    if (day) stepMemory[stepKey(day, state.step)] = state.substep;
  }
  function rememberedSubstep(day, step) {
    var key = stepKey(day, step);
    return typeof stepMemory[key] === "number" ? stepMemory[key] : null;
  }
  function currentDemoDepth() {
    if (demo && typeof demo.depth === "function") {
      var d = demo.depth();
      if (typeof d === "number" && isFinite(d)) return Math.max(0, d | 0);
    }
    return demoStepDepth;
  }
  function rememberDemoDepth() {
    if (!cfg || !cfg.eoySingle) return;
    var day = activeDay();
    if (!day) return;
    try { sessionStorage.setItem(EOY_DEMO_KEY + ":" + day.id, String(currentDemoDepth())); } catch (e) {}
  }
  function rememberedDemoDepth() {
    if (!cfg || !cfg.eoySingle) return 0;
    var day = activeDay();
    if (!day) return 0;
    try {
      var n = parseInt(sessionStorage.getItem(EOY_DEMO_KEY + ":" + day.id), 10);
      return isFinite(n) && n > 0 ? n : 0;
    } catch (e) { return 0; }
  }

  function eoyPageHref(delta) {
    if (!cfg || !cfg.eoySingle) return null;
    var m = location.pathname.match(/^(.*\/)(\d+)(?:\.php)?(\/?)$/);
    if (!m) return null;
    var day = parseInt(window.EOY_DAY, 10);
    var n = isFinite(day) ? day : parseInt(m[2], 10);
    if (!isFinite(n)) return null;
    var target = n + delta;
    if (target < 1 || target > 31) return null;
    var suffix = /\.php$/.test(location.pathname) ? ".php" : "";
    return m[1] + target + suffix + m[3] + location.search;
  }
  function isRootMode() {
    return !!cfg && !cfg.eoySingle && window.EOY_DAY == null && isFinite(parseInt(window.EOY_MAX_DAY, 10));
  }
  function hasPrevPage() {
    if (!cfg) return false;
    var day = activeDay();
    var base = activeStep();
    if (isRootMode()) {
      if (state.step > 0) return true;
      if (base && base.substeps && state.substep > 0) return true;
      return false;
    }
    if (cfg.eoySingle) {
      if (demo && typeof demo.hasPrev === "function") {
        if (demo.hasPrev()) return true;
        if (base && base.substeps && state.substep > 0) return true;
        return !!eoyPageHref(-1);
      }
      if (base && base.substeps) return state.substep > 0;
      return !!(demo && typeof demo.prev === "function") || !!eoyPageHref(-1);
    }
    if (demo && typeof demo.hasPrev === "function" && demo.hasPrev()) return true;
    if (demoStepDepth > 0) return true;
    if (base && base.substeps && state.substep > 0) return true;
    if (state.step > 0) return true;
    return cfg.days.indexOf(day) > 0;
  }
  function hasNextPage() {
    if (!cfg) return false;
    var day = activeDay();
    var base = activeStep();
    if (isRootMode()) {
      if (base && base.substeps && state.substep < base.substeps.length - 1) return true;
      return state.step < visibleCount(day) - 1;
    }
    if (cfg.eoySingle) {
      if (demo && typeof demo.hasNext === "function") {
        if (demo.hasNext()) return true;
        if (base && base.substeps && state.substep < base.substeps.length - 1) return true;
        return !!eoyPageHref(1);
      }
      if (base && base.substeps) return state.substep < base.substeps.length - 1;
      return !!(demo && typeof demo.next === "function") || !!eoyPageHref(1);
    }
    if (demo && typeof demo.hasNext === "function" && demo.hasNext()) return true;
    if (base && base.substeps && state.substep < base.substeps.length - 1) return true;
    if (state.step < visibleCount(day) - 1) return true;
    var pos = cfg.days.indexOf(day);
    return pos >= 0 && pos < cfg.days.length - 1;
  }
  function updateBottomNav() {
    if (!els.prev || !els.next) return;
    var canPrev = hasPrevPage();
    var canNext = hasNextPage();
    els.prev.hidden = !canPrev;
    els.next.hidden = !canNext;
    els.prev.style.display = canPrev ? "" : "none";
    els.next.style.display = canNext ? "" : "none";
    if (els.navPrev) {
      els.navPrev.hidden = !canPrev;
      els.navPrev.style.display = canPrev ? "" : "none";
    }
    if (els.navNext) {
      els.navNext.hidden = !canNext;
      els.navNext.style.display = canNext ? "" : "none";
    }
    var bar = els.prev.parentNode;
    if (bar) {
      var show = canPrev || canNext;
      bar.hidden = !show;
      bar.style.display = show ? "" : "none";
    }
    if (window.__lsUpdateQuickNav) {
      try { window.__lsUpdateQuickNav(); } catch (e) {}
    }
  }

  function renderNavHint() {
    if (!els.navHint) return;
    var host = window.__ASANAI_EOY_ROOT__ || document.body;
    var rawDay = host ? host.getAttribute("data-eoy-day") : "";
    var eoyDay = parseInt(rawDay || "", 10);
    var firstPage = !isFinite(eoyDay) || eoyDay <= 1;
    var show = !navHintDismissed && firstPage && state.day === 0 && state.step === 0 && state.substep === 0;
    if (show) {
      clearTimeout(navHintHideTimer);
      if (!els.navHint.classList.contains("is-on")) {
        els.navHint.hidden = false;
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { if (els.navHint) els.navHint.classList.add("is-on"); });
        });
      }
    } else {
      els.navHint.classList.remove("is-on");
      clearTimeout(navHintHideTimer);
      navHintHideTimer = setTimeout(function () {
        if (els.navHint && !els.navHint.classList.contains("is-on")) els.navHint.hidden = true;
      }, 320);
    }
  }
  function renderTextUi() {
    renderTop();
    renderDays();
    renderSteps();
    renderPosRail();
    renderText();
    renderNavHint();
    if (els.calOverlay && !els.calOverlay.hidden) renderCalendar();
    save();
  }
  function renderStageUi(morph, canvasMorph) {
    swap(renderStage, morph, canvasMorph);
    updateBottomNav();
  }
  function renderAll() {
    hideTip();
    var day = activeDay();
    var count = day ? visibleCount(day) : 0;
    if (count && state.step >= count) state.step = count - 1;
    renderTextUi();
    renderStageUi(false, false);
  }

  function parseHash() {
    var raw = String(location.hash || "").replace(/^#/, "");
    if (!raw) return null;
    if (raw.charAt(0) === "/") {
      var parts = raw.slice(1).split("/").filter(Boolean);
      return { day: decodeURIComponent(parts[0] || ""), step: parts[1], sub: parts[2] };
    }
    if (raw.indexOf("=") >= 0) {
      var out = {};
      raw.split("&").forEach(function (pair) {
        var at = pair.indexOf("=");
        var key = decodeURIComponent(at >= 0 ? pair.slice(0, at) : pair);
        out[key] = decodeURIComponent(at >= 0 ? pair.slice(at + 1) : "");
      });
      return { day: out.day, step: out.step, sub: out.sub };
    }
    if (/^\d+$/.test(raw)) return { step: raw };
    return null;
  }
  function writeHash() {
    if (suppressHash) return;
    if (window.__ASANAI_EOY_EMBED__) return;
    if (cfg.eoyNoHash) {
      if (location.hash) {
        try {
          history.replaceState(null, "", location.pathname + location.search);
        } catch (e) {}
      }
      return;
    }
    var day = activeDay();
    if (!day) return;
    var hash = "#/" + encodeURIComponent(day.id) + "/" + state.step + "/" + state.substep;
    if (location.hash === hash) return;
    try {
      history.replaceState(null, "", location.pathname + location.search + hash);
    } catch (e) {
      location.hash = hash;
    }
  }
  function applyHash() {
    var h = parseHash();
    if (!h) return false;
    var dayIndex = state.day;
    if (h.day) {
      var found = -1;
      cfg.days.forEach(function (d, i) { if (d.id === h.day) found = i; });
      if (found >= 0) dayIndex = found;
      else if (/^\d+$/.test(h.day)) dayIndex = clamp(parseInt(h.day, 10), 0, cfg.days.length - 1);
    }
    var step = parseInt(h.step, 10);
    var sub = parseInt(h.sub, 10);
    if (!isFinite(step)) step = 0;
    if (!isFinite(sub)) sub = 0;
    suppressHash = true;
    go(dayIndex, step, sub);
    suppressHash = false;
    writeHash();
    return true;
  }
  function copyText(text, done) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { if (done) done(); }, function () { fallback(); if (done) done(); });
    } else {
      fallback();
      if (done) done();
    }
  }
  function bindLinkControls() {
    root.querySelectorAll("[data-ls-link]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        writeHash();
        copyText(location.href, function () { flashButton(btn, t("linkCopied")); });
      });
    });
  }


  var morphRaf = 0;
  var morphOverlay = null;
  var morphHiddenEl = null;
  function copyCanvas(src) {
    var c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d").drawImage(src, 0, 0);
    return c;
  }
  function sampleCanvas(canvas, target) {
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext("2d");
    var data;
    try { data = ctx.getImageData(0, 0, w, h).data; } catch (e) { return []; }
    var step = Math.max(6, Math.round(Math.sqrt((w * h) / (target || 1600))));
    var pts = [];
    for (var y = 0; y < h; y += step) {
      for (var x = 0; x < w; x += step) {
        var i = (y * w + x) * 4;
        var a = data[i + 3];
        if (a < 20) continue;
        var r = data[i], g = data[i + 1], b = data[i + 2];
        if (r > 248 && g > 248 && b > 248 && a > 220) continue;
        pts.push({ x: x, y: y, r: r, g: g, b: b, a: a / 255 });
      }
    }
    pts.sort(function (A, B) { return A.y - B.y || A.x - B.x; });
    return pts;
  }
  function runFlowMorph(oldCanvas, newCanvas, done) {
    if (morphRaf) cancelAnimationFrame(morphRaf);
    if (morphOverlay && morphOverlay.parentNode) morphOverlay.parentNode.removeChild(morphOverlay);
    if (morphHiddenEl) { morphHiddenEl.style.opacity = ""; morphHiddenEl = null; }
    var oldPts = sampleCanvas(oldCanvas, 1400);
    var newPts = sampleCanvas(newCanvas, 1400);
    if (!oldPts.length || !newPts.length) { done(); return; }
    var host = els.demo;
    var overlay = document.createElement("canvas");
    overlay.className = "ls-morph-overlay";
    overlay.width = newCanvas.width;
    overlay.height = newCanvas.height;
    host.appendChild(overlay);
    morphOverlay = overlay;
    var ctx = overlay.getContext("2d");
    var w = overlay.width, h = overlay.height;
    var cx = w / 2, cy = h / 2;
    function angle(p) { return Math.atan2(p.y - cy, p.x - cx); }
    function radius(p) { return Math.hypot(p.x - cx, p.y - cy); }
    oldPts.sort(function (a, b) { return angle(a) - angle(b) || radius(a) - radius(b); });
    newPts.sort(function (a, b) { return angle(a) - angle(b) || radius(a) - radius(b); });
    var N = Math.max(oldPts.length, newPts.length);
    var pairs = [];
    for (var i = 0; i < N; i++) {
      pairs.push({ a: oldPts[i % oldPts.length], b: newPts[i % newPts.length] });
    }
    var cols = 16, rows = 10;
    var gw = cols + 1, gh = rows + 1;
    var field = new Array(gw * gh);
    var sigma = Math.max(w, h) * 0.18;
    var inv = 1 / (2 * sigma * sigma);
    var maxD = Math.min(w, h) * 0.34;
    for (var gy = 0; gy < gh; gy++) {
      for (var gx = 0; gx < gw; gx++) {
        var vx = gx * w / cols, vy = gy * h / rows;
        var sum = 0, sx = 0, sy = 0;
        for (var k = 0; k < pairs.length; k++) {
          var p = pairs[k];
          var ddx = p.a.x - vx, ddy = p.a.y - vy;
          var wt = Math.exp(-(ddx * ddx + ddy * ddy) * inv);
          sx += (p.b.x - p.a.x) * wt;
          sy += (p.b.y - p.a.y) * wt;
          sum += wt;
        }
        var fx = sum ? sx / sum : 0;
        var fy = sum ? sy / sum : 0;
        var fl = Math.hypot(fx, fy);
        if (fl > maxD) { fx *= maxD / fl; fy *= maxD / fl; }
        field[gy * gw + gx] = { x: fx, y: fy };
      }
    }
    function drawWarp(src, alpha, k) {
      ctx.globalAlpha = alpha;
      var cw = w / cols, ch = h / rows;
      for (var j = 0; j < rows; j++) {
        for (var ii = 0; ii < cols; ii++) {
          var x0 = ii * cw, y0 = j * ch, x1 = x0 + cw, y1 = y0 + ch;
          var f00 = field[j * gw + ii];
          var f10 = field[j * gw + ii + 1];
          var f11 = field[(j + 1) * gw + ii + 1];
          var f01 = field[(j + 1) * gw + ii];
          var a = { x: x0 + k * f00.x, y: y0 + k * f00.y };
          var b = { x: x1 + k * f10.x, y: y0 + k * f10.y };
          var c = { x: x1 + k * f11.x, y: y1 + k * f11.y };
          var d = { x: x0 + k * f01.x, y: y1 + k * f01.y };
          var minX = Math.min(a.x, b.x, c.x, d.x) - 1;
          var minY = Math.min(a.y, b.y, c.y, d.y) - 1;
          var maxX = Math.max(a.x, b.x, c.x, d.x) + 1;
          var maxY = Math.max(a.y, b.y, c.y, d.y) + 1;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(src, x0, y0, cw + 1, ch + 1, minX, minY, maxX - minX, maxY - minY);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }
    var t0 = 0;
    var dur = (LS.motion && LS.motion.scale) ? LS.motion.scale(180) : 180;
    function frame(now) {
      if (!t0) t0 = now;
      var t = clamp((now - t0) / dur, 0, 1);
      var e = ease(t);
      ctx.clearRect(0, 0, w, h);
      var glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.55);
      glow.addColorStop(0, "rgba(99,164,75," + (0.05 * Math.sin(Math.PI * e)).toFixed(3) + ")");
      glow.addColorStop(0.5, "rgba(18,117,172," + (0.032 * Math.sin(Math.PI * e)).toFixed(3) + ")");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      drawWarp(oldCanvas, 1 - e, e);
      drawWarp(newCanvas, e, 1 - e);
      ctx.globalAlpha = 1;
      if (t < 1) {
        morphRaf = requestAnimationFrame(frame);
      } else {
        morphRaf = 0;
        if (morphHiddenEl) { morphHiddenEl.style.opacity = ""; morphHiddenEl = null; }
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        morphOverlay = null;
        done();
      }
    }
    newCanvas.style.opacity = "0";
    morphHiddenEl = newCanvas;
    morphRaf = requestAnimationFrame(frame);
  }

  function dynamicCanvas() {
    return els.demo.querySelector(".ls-canvas--dynamic") || els.demo.querySelector(".ls-canvas");
  }
  function morphCanvasSwap(fn, done) {
    if (morphHiddenEl) { morphHiddenEl.style.opacity = ""; morphHiddenEl = null; }
    var oldCanvas = dynamicCanvas();
    var snap = oldCanvas ? copyCanvas(oldCanvas) : null;
    fn();
    var newCanvas = dynamicCanvas();
    if (snap && newCanvas) {
      runFlowMorph(snap, newCanvas, done);
    } else {
      done();
    }
  }

  function swap(fn, morph, canvasMorph) {
    if (canvasMorph) {
      morphCanvasSwap(fn, function () {});
      return;
    }
    fn();
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function playTransition(el, frames, opts) {
    if (!el || !el.animate) return null;
    try {
      if (opts && typeof opts.duration === "number" && LS.motion && LS.motion.scale) opts.duration = LS.motion.scale(opts.duration);
      var anim = el.animate(frames, opts);
      substepAnims.push(anim);
      function forget() {
        var i = substepAnims.indexOf(anim);
        if (i >= 0) substepAnims.splice(i, 1);
      }
      anim.addEventListener("finish", forget);
      anim.addEventListener("cancel", forget);
      return anim;
    } catch (e) {
      return null;
    }
  }
  function cancelTransitions() {
    clearTimeout(substepSafetyTimer);
    substepSafetyTimer = 0;
    clearTimeout(textSwapTimer);
    textSwapTimer = 0;
    substepAnims.slice().forEach(function (anim) {
      try { anim.cancel(); } catch (e) {}
    });
    substepAnims = [];
  }
  function animateStageTitles(dir) {
    var shift = dir < 0 ? -10 : 10;
    [els.stageKicker, els.stageTitle].forEach(function (el, i) {
      if (!el) return;
      playTransition(el, [
        { opacity: 0, filter: "blur(4px)", transform: "translate3d(" + shift + "px,0,0)" },
        { opacity: 1, filter: "blur(0px)", transform: "translate3d(0,0,0)" }
      ], { duration: 100, delay: 100 + i * 15, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
    });
  }
  function headlineSnapshot() {
    var d = activeDay();
    var base = activeStep();
    var s = activeView();
    var doc = state.edit && editorDoc ? editorDoc : currentTextDoc();
    return {
      kicker: (doc.kicker || s.kicker || d.kicker) + (base && base.substeps ? " · " + (state.substep + 1) + " / " + base.substeps.length : ""),
      title: doc.title || s.title || ""
    };
  }
  function swapSpans(text, other, changedClass) {
    var out = "";
    var i = 0;
    while (i < text.length) {
      var same = i < other.length && text.charAt(i) === other.charAt(i);
      var j = i + 1;
      while (j < text.length) {
        var sameNext = j < other.length && text.charAt(j) === other.charAt(j);
        if (sameNext !== same) break;
        j++;
      }
      var chunk = text.slice(i, j);
      out += same ? esc(chunk) : '<span class="ls-swap-char ' + changedClass + '">' + esc(chunk) + '</span>';
      i = j;
    }
    return out;
  }
  function animateSwapChars(el, changedClass, fromBlur, toBlur, fromOpacity, toOpacity) {
    if (!el) return;
    el.querySelectorAll("." + changedClass).forEach(function (ch) {
      playTransition(ch, [
        { opacity: fromOpacity, filter: "blur(" + fromBlur + "px)" },
        { opacity: toOpacity, filter: "blur(" + toBlur + "px)" }
      ], { duration: 100, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
    });
  }
  function textBodyParts() {
    if (!els.textBody) return [];
    return Array.prototype.filter.call(
      els.textBody.querySelectorAll(".ls-body, .ls-watch, .ls-cues, .ls-extras, .ls-actions"),
      function (el) { return !el.hidden && (!!el.textContent.trim() || el.children.length > 0); }
    );
  }
  function animateTextSwap(renderTextFn) {
    if (reducedMotion() || !els.textBody) {
      renderTextFn();
      return;
    }
    cancelTransitions();
    var oldKicker = els.kicker ? els.kicker.textContent : "";
    var oldTitle = els.title ? els.title.textContent : "";
    var nextHead = headlineSnapshot();
    if (els.kicker && oldKicker !== nextHead.kicker) {
      els.kicker.innerHTML = swapSpans(oldKicker, nextHead.kicker, "is-swap-out");
      animateSwapChars(els.kicker, "is-swap-out", 0, 6, 1, 0);
    }
    if (els.title && oldTitle !== nextHead.title) {
      els.title.innerHTML = swapSpans(oldTitle, nextHead.title, "is-swap-out");
      animateSwapChars(els.title, "is-swap-out", 0, 6, 1, 0);
    }
    var parts = textBodyParts();
    parts.forEach(function (part) {
      playTransition(part, [
        { opacity: 1, filter: "blur(0px)" },
        { opacity: 0, filter: "blur(6px)" }
      ], { duration: 100, easing: "cubic-bezier(.4,0,.2,1)", fill: "none" });
    });
    textSwapTimer = setTimeout(function () {
      textSwapTimer = 0;
      renderTextFn();
      var newKicker = els.kicker ? els.kicker.textContent : "";
      var newTitle = els.title ? els.title.textContent : "";
      if (els.kicker && newKicker !== oldKicker) {
        els.kicker.innerHTML = swapSpans(newKicker, oldKicker, "is-swap-in");
        animateSwapChars(els.kicker, "is-swap-in", 6, 0, 0, 1);
      }
      if (els.title && newTitle !== oldTitle) {
        els.title.innerHTML = swapSpans(newTitle, oldTitle, "is-swap-in");
        animateSwapChars(els.title, "is-swap-in", 6, 0, 0, 1);
      }
      parts.forEach(function (part) {
        playTransition(part, [
          { opacity: 0, filter: "blur(6px)" },
          { opacity: 1, filter: "blur(0px)" }
        ], { duration: 100, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
      });
    }, 100);
    clearTimeout(substepSafetyTimer);
    substepSafetyTimer = setTimeout(cancelTransitions, 700);
  }
  function renderSubstep(dir) {
    renderStage();
    updateBottomNav();
    animateStageTitles(dir);
    animateTextSwap(function () {
      renderTextUi();
      if (els.textScroll) els.textScroll.scrollTop = 0;
    });
  }
  function go(day, step, substep) {
    lastNav = "";
    day = Number(day);
    step = Number(step);
    if (!isFinite(day)) day = state.day;
    if (!isFinite(step)) step = state.step;
    // Single-entry eoy pages stay on their one step; only substeps may move.
    if (cfg && cfg.eoySingle) { day = 0; step = 0; }
    hideTip();
    var oldDay = state.day;
    var oldStep = state.step;
    var oldSub = state.substep;
    var oldDemo = cfg.days[oldDay] ? cfg.days[oldDay].demo : null;
    state.day = Math.floor(clamp(day, 0, cfg.days.length - 1));
    var d = cfg.days[state.day];
    if (state.track !== "all" && d.track !== state.track) state.track = d.track;
    state.step = Math.floor(clamp(step, 0, Math.max(0, visibleCount(d) - 1)));
    var dayChanged = oldDay !== state.day;
    var demoChanged = oldDemo !== d.demo;
    var stepChanged = oldStep !== state.step;
    if (dayChanged || stepChanged) {
      state.substep = 0;
    }
    if (typeof substep === "number" && isFinite(substep)) {
      var viewBase = stepAt(d, state.step);
      var viewMax = viewBase && viewBase.substeps ? viewBase.substeps.length - 1 : 0;
      state.substep = Math.floor(clamp(substep, 0, viewMax));
    }
    rememberSubstep();
    var changed = dayChanged || demoChanged || stepChanged;
    var substepChanged = !changed && oldSub !== state.substep;
    var substepDir = state.substep > oldSub ? 1 : -1;
    var elementStep = stepChanged && !dayChanged && !demoChanged && ELEMENT_ANIM[d.demo];
    var canvasMorph = changed && CANVAS_DEMOS[oldDemo] && CANVAS_DEMOS[d.demo] && (dayChanged || demoChanged || FLOW_ON_STEP[d.demo]);
    if (els.textScroll) {
      cuesArmed = false;
      ignoreScroll = true;
      setTimeout(function () { ignoreScroll = false; }, 140);
    }
    cueSuppressUntil = performance.now() + 500;
    if ((changed || substepChanged) && booted && !reducedMotion()) {
      renderStageUi(changed && !INTERNAL_MORPH[d.demo] && !elementStep, canvasMorph);
      if (substepChanged && booted) animateStageTitles(substepDir);
      animateTextSwap(function () {
        renderTextUi();
        if (els.textScroll) els.textScroll.scrollTop = 0;
      });
    } else {
      renderAll();
      if (els.textScroll) els.textScroll.scrollTop = 0;
      if (substepChanged && booted) animateStageTitles(substepDir);
    }
    if (dayChanged && els.app) {
      var dir = state.day > oldDay ? "next" : "prev";
      els.app.classList.remove("is-day-next", "is-day-prev");
      void els.app.offsetWidth;
      els.app.classList.add("is-day-" + dir);
      setTimeout(function () { els.app.classList.remove("is-day-next", "is-day-prev"); }, 260);
    }
    writeHash();
  }
  function next() {
    if (!cfg) { pendingNext = true; return; }
    navHintDismissed = true;
    renderNavHint();
    accelerateMotion();
    var forcePage = lastNav === "page-prev";
    lastNav = "";
    // Single-entry eoy pages only walk their own substeps; never cross into
    // another step or entry, even if a layout overlay says otherwise.
    if (cfg.eoySingle) {
      var singleNext = activeStep();
      if (demo && typeof demo.busy === "function" && demo.busy()) {
        if (typeof demo.speedUp === "function") { demo.speedUp(); return; }
        if (typeof demo.finish === "function") demo.finish();
        return;
      }
      if (!forcePage && demo && typeof demo.next === "function" && demo.next()) { lastNav = "demo-next"; demoStepDepth++; rememberDemoDepth(); updateBottomNav(); return; }
      if (singleNext && singleNext.substeps && state.substep < singleNext.substeps.length - 1) {
        state.substep++;
        lastNav = "page-next";
        rememberSubstep();
        cueSuppressUntil = performance.now() + 500;
        renderSubstep(1);
        writeHash();
        return;
      }
      var nextHref = eoyPageHref(1);
      if (nextHref) {
        rememberDemoDepth();
        location.href = nextHref;
      }
      return;
    }
    if (!cfg.eoySingle && demo && typeof demo.busy === "function" && demo.busy()) {
      if (typeof demo.speedUp === "function") { demo.speedUp(); return; }
      if (typeof demo.finish === "function") demo.finish();
      return;
    }
    if (!forcePage && !cfg.eoySingle && demo && typeof demo.next === "function" && demo.next()) { lastNav = "demo-next"; demoStepDepth++; return; }
    var d = activeDay();
    var base = activeStep();
    if (base && base.substeps && state.substep < base.substeps.length - 1) {
      state.substep++;
      lastNav = "page-next";
      rememberSubstep();
      cueSuppressUntil = performance.now() + 500;
      renderSubstep(1);
      writeHash();
      return;
    }
    if (state.step < visibleCount(d) - 1) {
      go(state.day, state.step + 1);
      lastNav = "page-next";
      return;
    }
    var list = cfg.days;
    var pos = list.indexOf(d);
    if (pos >= 0 && pos < list.length - 1) {
      go(pos + 1, 0);
      lastNav = "page-next";
      return;
    }
  }
  function lastSubstepFor(day, stepIndex) {
    var b = stepAt(day, stepIndex);
    return b && b.substeps ? Math.max(0, b.substeps.length - 1) : 0;
  }
  function prev() {
    if (!cfg) { pendingPrev = true; return; }
    navHintDismissed = true;
    renderNavHint();
    var forcePage = lastNav === "page-next";
    lastNav = "";
    if (cfg.eoySingle) {
      var singlePrev = activeStep();
      if (!forcePage && demo && typeof demo.prev === "function" && demo.prev()) { lastNav = "demo-prev"; if (demoStepDepth > 0) demoStepDepth--; rememberDemoDepth(); updateBottomNav(); return; }
      if (!forcePage && demoStepDepth > 0) {
        if (replayDemoTo(demoStepDepth - 1)) { lastNav = "demo-prev"; updateBottomNav(); }
        else demoStepDepth = 0;
        return;
      }
      if (singlePrev && singlePrev.substeps && state.substep > 0) {
        state.substep--;
        lastNav = "page-prev";
        rememberSubstep();
        cueSuppressUntil = performance.now() + 500;
        renderSubstep(-1);
        writeHash();
        return;
      }
      var prevHref = eoyPageHref(-1);
      if (prevHref) {
        rememberDemoDepth();
        location.href = prevHref;
      }
      return;
    }
    if (!forcePage && !cfg.eoySingle && demo && typeof demo.prev === "function" && demo.prev()) { lastNav = "demo-prev"; if (demoStepDepth > 0) demoStepDepth--; return; }
    if (!forcePage && !cfg.eoySingle && demoStepDepth > 0) {
      if (replayDemoTo(demoStepDepth - 1)) { lastNav = "demo-prev"; updateBottomNav(); }
      else demoStepDepth = 0;
      return;
    }
    var d = activeDay();
    var base = activeStep();
    if (base && base.substeps && state.substep > 0) {
      state.substep--;
      lastNav = "page-prev";
      rememberSubstep();
      cueSuppressUntil = performance.now() + 500;
      renderSubstep(-1);
      writeHash();
      return;
    }
    if (state.step > 0) {
      var prevStep = state.step - 1;
      var rememberedPrev = rememberedSubstep(d, prevStep);
      go(state.day, prevStep, rememberedPrev == null ? lastSubstepFor(d, prevStep) : rememberedPrev);
      lastNav = "page-prev";
      return;
    }
    var list = cfg.days;
    var pos = list.indexOf(d);
    if (pos > 0) {
      var p = list[pos - 1];
      var lastStep = visibleCount(p) - 1;
      var rememberedDay = rememberedSubstep(p, lastStep);
      go(pos - 1, lastStep, rememberedDay == null ? lastSubstepFor(p, lastStep) : rememberedDay);
      lastNav = "page-prev";
      return;
    }
  }

  function fullEntryStep(d, from, dir) {
    var list = visibleEntries(d);
    for (var i = from; i >= 0 && i < list.length; i += dir) {
      if (String(list[i]).indexOf(".") < 0) return i;
    }
    return -1;
  }
  function nextFull() {
    navHintDismissed = true;
    renderNavHint();
    accelerateMotion();
    if (demo && typeof demo.nextFull === "function" && demo.nextFull()) { updateBottomNav(); return; }
    var d = activeDay();
    var at = fullEntryStep(d, state.step + 1, 1);
    if (at >= 0) { go(state.day, at, 0); return; }
    var list = cfg.days;
    var pos = list.indexOf(d);
    if (pos >= 0 && pos < list.length - 1) {
      var nextDayFull = fullEntryStep(list[pos + 1], 0, 1);
      go(pos + 1, nextDayFull < 0 ? 0 : nextDayFull, 0);
    }
  }
  function prevFull() {
    navHintDismissed = true;
    renderNavHint();
    if (demo && typeof demo.prevFull === "function" && demo.prevFull()) { updateBottomNav(); return; }
    var d = activeDay();
    var at = fullEntryStep(d, state.step - 1, -1);
    if (at >= 0) { go(state.day, at, 0); return; }
    var list = cfg.days;
    var pos = list.indexOf(d);
    if (pos > 0) {
      var prevDayFull = fullEntryStep(list[pos - 1], visibleCount(list[pos - 1]) - 1, -1);
      go(pos - 1, prevDayFull < 0 ? 0 : prevDayFull, 0);
    }
  }

  function shuffle() {
    if (!cfg.days.length) return;
    if (cfg.singleDay) {
      var sd = activeDay();
      var count = visibleCount(sd);
      var pick = count > 1 ? Math.floor(Math.random() * count) : 0;
      if (pick === state.step) pick = (pick + 1) % count;
      go(state.day, pick);
      return;
    }
    var next = state.day;
    if (cfg.days.length > 1) {
      while (next === state.day) next = Math.floor(Math.random() * cfg.days.length);
    }
    go(next, 0);
  }
  function prevDay() {
    if (cfg.singleDay) {
      var sd = activeDay();
      go(state.day, clamp(state.step - 5, 0, visibleCount(sd) - 1));
      return;
    }
    if (state.day > 0) go(state.day - 1, 0);
  }
  function nextDay() {
    if (cfg.singleDay) {
      var sd = activeDay();
      go(state.day, clamp(state.step + 5, 0, visibleCount(sd) - 1));
      return;
    }
    if (state.day < cfg.days.length - 1) go(state.day + 1, 0);
  }
  function pressPositionDigit(digit) {
    posBuffer += String(digit);
    clearTimeout(posTimer);
    posTimer = setTimeout(function () { posBuffer = ""; }, 500);
    var n = parseInt(posBuffer, 10);
    if (!isFinite(n)) return;
    goPosition(n > 0 ? n - 1 : 0);
    if (posBuffer.length > 1) {
      posBuffer = "";
      clearTimeout(posTimer);
    }
  }
  function resetPositionBuffer() {
    posBuffer = "";
    clearTimeout(posTimer);
  }
  function goPosition(n) {
    if (!cfg.days.length) return;
    n = Math.max(0, parseInt(n, 10) || 0);
    if (cfg.singleDay) {
      var d = activeDay();
      var lastStep = visibleCount(d) - 1;
      var step;
      if (n >= posCount) step = n;
      else if (posCount === visibleCount(d)) step = n;
      else step = posCount > 1 ? Math.round(n / (posCount - 1) * lastStep) : 0;
      go(state.day, clamp(step, 0, lastStep));
      return;
    }
    var last = cfg.days.length - 1;
    var day;
    if (n >= posCount) day = n;
    else day = posCount > 1 ? Math.round(n / (posCount - 1) * last) : 0;
    go(clamp(day, 0, last), 0);
  }
  function centerRail(rail, active) {
    if (!rail || !active) return;
    var railRect = rail.getBoundingClientRect();
    var activeRect = active.getBoundingClientRect();
    var target = rail.scrollLeft + activeRect.left - railRect.left - (rail.clientWidth - activeRect.width) / 2;
    rail.scrollLeft = Math.max(0, target);
  }
  function updatePosRail() {
    if (!els.mixPos || !els.mixPos.length) return;
    var total, pos;
    if (cfg.singleDay) {
      total = visibleCount(activeDay());
      if (posCount === total) pos = state.step;
      else pos = total > 1 ? Math.round(state.step / (total - 1) * (posCount - 1)) : 0;
    } else {
      total = cfg.days.length;
      pos = total > 1 ? Math.round(state.day / (total - 1) * (posCount - 1)) : 0;
    }
    pos = clamp(pos, 0, posCount - 1);
    var active = null;
    var rail = els.mixPos[0] ? els.mixPos[0].parentNode : null;
    els.mixPos.forEach(function (b) {
      var on = parseInt(b.getAttribute("data-pos"), 10) === pos;
      b.classList.toggle("is-on", on);
      if (on) {
        b.setAttribute("aria-current", "step");
        active = b;
      } else b.removeAttribute("aria-current");
    });
    if (rail) {
      rail.classList.toggle("is-scrollable", rail.scrollWidth > rail.clientWidth + 1);
      if (active) {
        centerRail(rail, active);
        requestAnimationFrame(function () { centerRail(rail, active); });
      }
    }
  }
  function toggleHelp(force) {
    if (!els.help) return;
    var show = typeof force === "boolean" ? force : els.help.hidden;
    els.help.hidden = !show;

  }
  function goDay(id) {
    var i = cfg.days.map(function (d) { return d.id; }).indexOf(id);
    if (i >= 0) go(i, 0);
    return i;
  }

  function setTrack(id) {
    if (id !== "all" && !TRACK_LABEL[id]) return;
    hideTip();
    var oldDay = state.day;
    var oldDemo = cfg.days[oldDay] ? cfg.days[oldDay].demo : null;
    state.track = id;
    var list = id === "all" ? cfg.days : cfg.days.filter(function (d) { return d.track === id; });
    if (list.length && list.indexOf(cfg.days[state.day]) === -1) {
      state.day = cfg.days.indexOf(list[0]);
      state.step = 0;
    }
    var d = cfg.days[state.day];
    var changed = oldDay !== state.day || oldDemo !== (d ? d.demo : null);
    if (els.textScroll) {
      cuesArmed = false;
      ignoreScroll = true;
      els.textScroll.scrollTop = 0;
      setTimeout(function () { ignoreScroll = false; }, 140);
    }
    cueSuppressUntil = performance.now() + 500;
    swap(renderAll, changed, changed && CANVAS_DEMOS[oldDemo] && CANVAS_DEMOS[d ? d.demo : ""]);
    setTimeout(function () { centerActiveDay(true); }, 80);
  }
  function setDepth(d) {
    if (d !== "short" && d !== "standard" && d !== "deep") return;
    hideTip();
    state.depth = d;
    renderTop();
    renderText();
    save();
  }

  function bindTerms(scope) {
    scope.querySelectorAll(".ls-term").forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("mouseenter", function () { showTip(btn); });
      btn.addEventListener("focus", function () { showTip(btn); });
      btn.addEventListener("mouseleave", function () { hideTipSoon(); });
      btn.addEventListener("blur", function () { hideTipSoon(); });
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        hideTip();
        var wrap = btn.parentNode;
        var note = wrap ? wrap.querySelector(".ls-term-note") : null;
        if (!note) return;
        note.hidden = !note.hidden;
        wrap.classList.toggle("is-open", !note.hidden);
      });
    });
  }

  function showTip(btn) {
    var id = btn.getAttribute("data-term");
    var g = glossary(id);
    if (!g) return;
    clearTimeout(tipTimer);
    tipTerm = btn;
    els.tip.innerHTML = '<div class="ls-tip-kicker">' + esc(g.label) + '</div><p>' + esc(g.short) + '</p><span class="ls-tip-more">' + esc(t("clickExample")) + '</span>';
    els.tip.hidden = false;
    var r = btn.getBoundingClientRect();
    var w = 300;
    var left = clamp(r.left + r.width / 2 - w / 2, 12, window.innerWidth - w - 12);
    var top = r.bottom + 8;
    if (top + 120 > window.innerHeight) top = r.top - 128;
    els.tip.style.width = w + "px";
    els.tip.style.left = left + "px";
    els.tip.style.top = top + "px";
  }
  function hideTipSoon() { tipTimer = setTimeout(hideTip, 140); }
  function hideTip() { if (els.tip) els.tip.hidden = true; tipTerm = null; }
  function openTermNote(btn) {
    if (!btn) return;
    var wrap = btn.parentNode;
    var note = wrap ? wrap.querySelector(".ls-term-note") : null;
    if (!note) return;
    note.hidden = false;
    wrap.classList.add("is-open");
    if (note.scrollIntoView) note.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function bindDayRail() {
    var el = els.days;
    if (!el || el.dataset.railBound) return;
    el.dataset.railBound = "1";
    var down = false, moved = false, startX = 0, startLeft = 0, pid = null;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
      pid = e.pointerId;
      el.classList.add("is-dragging");
      try { el.setPointerCapture(pid); } catch (err) {}
    });
    el.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 5) moved = true;
      el.scrollLeft = startLeft - dx;
    });
    function endDrag() {
      if (!down) return;
      down = false;
      el.classList.remove("is-dragging");
      try {
        if (pid != null && el.hasPointerCapture(pid)) el.releasePointerCapture(pid);
      } catch (err) {}
      if (moved) {
        el.dataset.suppressClick = "1";
        setTimeout(function () { delete el.dataset.suppressClick; }, 0);
      }
    }
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("pointerleave", endDrag);
    el.addEventListener("click", function (e) {
      if (el.dataset.suppressClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    el.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (!e.deltaY) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }, { passive: false });
  }

  function bind() {
    bindDayRail();
    if (els.tip) {
      els.tip.addEventListener("mouseenter", function () { clearTimeout(tipTimer); });
      els.tip.addEventListener("mouseleave", hideTipSoon);
      els.tip.addEventListener("click", function () {
        var btn = tipTerm;
        hideTip();
        openTermNote(btn);
      });
    }
    els.track.addEventListener("change", function () { setTrack(els.track.value); });
    els.depth.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-depth]");
      if (b) setDepth(b.getAttribute("data-depth"));
    });
    els.all.addEventListener("click", function () {
      state.track = "all";
      state.depth = "deep";
      renderAll();
      openAllDepth();
    });
    if (els.openDepth) els.openDepth.addEventListener("click", openDepth);
    if (els.openAllBoxes) els.openAllBoxes.addEventListener("click", openAllDepth);
    if (els.editBtn) els.editBtn.addEventListener("click", function () { toggleEdit(); });
    bindJSONControls();
    bindLayoutPanel();
    bindLinkControls();
    if (els.navPrev) els.navPrev.addEventListener("click", prev);
    if (els.navNext) els.navNext.addEventListener("click", next);
    var mixPosHost = root.querySelector("#ls-mix-pos");
    if (mixPosHost) mixPosHost.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pos]");
      if (b) goPosition(parseInt(b.getAttribute("data-pos"), 10));
    });
    if (els.fontMinus) els.fontMinus.addEventListener("click", function () { setFont(state.font - 1); });
    if (els.fontPlus) els.fontPlus.addEventListener("click", function () { setFont(state.font + 1); });
    if (els.focus) els.focus.addEventListener("click", toggleFocus);
    if (els.calBtn) els.calBtn.addEventListener("click", openCalendar);
    if (els.calSearch) {
      els.calSearch.addEventListener("input", renderCalendar);
      els.calSearch.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        var first = els.calGrid ? els.calGrid.querySelector("[data-step]") : null;
        if (!first) return;
        e.preventDefault();
        first.click();
      });
    }
    if (els.calClose) els.calClose.addEventListener("click", closeCalendar);
    if (els.calTitleCopy) els.calTitleCopy.addEventListener("click", function () {
      if (!els.calTitleText) return;
      copyText(els.calTitleText.value, function () { flashButton(els.calTitleCopy, t("copied")); });
    });
    if (els.calOverlay) els.calOverlay.addEventListener("click", function (e) { if (e.target === els.calOverlay) closeCalendar(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && els.calOverlay && !els.calOverlay.hidden) { closeCalendar(); e.preventDefault(); }
      if (e.key === "Escape" && els.layoutOverlay && !els.layoutOverlay.hidden) { closeLayout(); e.preventDefault(); }
      if (e.key === "Escape" && els.jsonModal && !els.jsonModal.hidden) { closeJSONModal(); e.preventDefault(); }
    });
    if (els.textToggle) els.textToggle.addEventListener("click", function () { setTextOpen(true); });
    if (els.textClose) els.textClose.addEventListener("click", function () { setTextOpen(false); });
    els.prev.addEventListener("click", prev);
    els.next.addEventListener("click", next);
    if (els.textScroll) {
      els.textScroll.addEventListener("scroll", function () {
        hideTip();
        if (ignoreScroll || cuesArmed) return;
        cuesArmed = true;
        setupCues();
      }, { passive: true });
      els.textScroll.addEventListener("touchmove", function () {
        if (cuesArmed) return;
        cuesArmed = true;
        setupCues();
      }, { passive: true });
      els.textScroll.addEventListener("click", function (e) {
        if (state.edit) return;
        if (e.target.closest("a, button, input, textarea, select, .ls-term, summary")) return;
        if (window.getSelection && String(window.getSelection()).trim()) return;
        var q = e.target.closest("[data-edit-question-path]");
        if (q) {
          editFocus({
            kind: "question",
            path: q.getAttribute("data-edit-question-path"),
            field: q.getAttribute("data-edit-question-field") || "body"
          });
          return;
        }
        if (e.target.closest("#ls-title")) { editFocus({ kind: "title" }); return; }
        if (e.target.closest("#ls-kicker")) { editFocus({ kind: "kicker" }); return; }
        if (e.target.closest("#ls-body")) { editFocus({ kind: "body" }); return; }
        if (e.target.closest("#ls-watch")) { editFocus({ kind: "watch" }); return; }
      });
      els.textScroll.addEventListener("input", function (e) {
        if (!state.edit || editFormMode || !editorDoc) return;
        var t = e.target && e.target.closest ? e.target.closest('[contenteditable="true"]') : null;
        if (!t) return;
        if (t.hasAttribute("data-edit-field")) {
          var field = t.getAttribute("data-edit-field");
          editorDoc[field] = (field === "body" || field === "watch") ? t.innerText : t.textContent;
        } else if (t.hasAttribute("data-edit-question-path")) {
          var q = questionAt(t.getAttribute("data-edit-question-path"));
          if (q) q[t.getAttribute("data-edit-question-field") || "body"] = t.innerText;
        } else if (t.hasAttribute("data-edit-question-title-path")) {
          var qt = questionAt(t.getAttribute("data-edit-question-title-path"));
          if (qt) qt.title = t.textContent;
        } else if (t.hasAttribute("data-edit-group-title")) {
          var gi = parseInt(t.getAttribute("data-edit-group-title"), 10);
          if (editorDoc.groups[gi]) editorDoc.groups[gi].title = t.textContent;
        } else if (t.hasAttribute("data-edit-source-g")) {
          var g = parseInt(t.getAttribute("data-edit-source-g"), 10);
          var si = parseInt(t.getAttribute("data-edit-source-s"), 10);
          var group = editorDoc.groups[g];
          var src = group && group.sources && group.sources[si];
          if (src) {
            var sf = t.getAttribute("data-edit-source-field");
            if (sf === "label") src.label = t.textContent;
            else if (sf === "url") src.url = t.textContent;
            else if (sf === "why") {
              if (src.why && typeof src.why === "object") src.why[LANG] = t.textContent;
              else src.why = t.textContent;
            }
          }
        } else {
          return;
        }
        scheduleEditorSave();
        setEditorStatus("");
        updateEditorCount();
      });
      els.textScroll.addEventListener("click", function (e) {
        if (!state.edit || editFormMode || !e.target.closest) return;
        if (e.target.closest('[contenteditable="true"]')) { e.preventDefault(); e.stopPropagation(); }
      }, true);
      els.textScroll.addEventListener("click", function (e) {
        if (!state.edit || editFormMode || !e.target.closest) return;
        var btn = e.target.closest("[data-edit-remove-question],[data-edit-remove-group],[data-edit-remove-source],[data-edit-add-question]");
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        if (btn.hasAttribute("data-edit-add-question")) {
          addEditorQuestion(btn.getAttribute("data-edit-add-question"));
        } else if (btn.hasAttribute("data-edit-remove-question")) {
          removeEditorQuestion(btn.getAttribute("data-edit-remove-question"));
        } else if (btn.hasAttribute("data-edit-remove-group")) {
          var gi = parseInt(btn.getAttribute("data-edit-remove-group"), 10);
          if (editorDoc.groups[gi]) {
            editorDoc.groups.splice(gi, 1);
            saveEditorDoc();
            renderText();
          }
        } else if (btn.hasAttribute("data-edit-remove-source")) {
          removeEditorSource(btn.getAttribute("data-edit-remove-source"));
        }
      });
    }
    var swipeStart = null;
    function swipeExcluded(t) {
      return !!(t && t.closest && t.closest("input,textarea,select,button,a,canvas,.ls-text,.ls-help,.ls-navbar,.ls-mix,.ls-days,.ls-steps,[role=button]"));
    }
    els.app.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1 || swipeExcluded(e.target)) { swipeStart = null; return; }
      swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
    }, { passive: true });
    els.app.addEventListener("touchend", function (e) {
      if (!swipeStart || !e.changedTouches.length) { swipeStart = null; return; }
      var dx = e.changedTouches[0].clientX - swipeStart.x;
      var dy = e.changedTouches[0].clientY - swipeStart.y;
      var dt = performance.now() - swipeStart.t;
      swipeStart = null;
      if (dt > 700 || Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (performance.now() < scrollNavAt) return;
      scrollNavAt = performance.now() + 450;
      if (dx < 0) next(); else prev();
    }, { passive: true });
    els.days.addEventListener("click", function (e) {
      var b = e.target.closest("[data-day]");
      if (b) go(parseInt(b.getAttribute("data-day"), 10), 0);
    });
    els.steps.addEventListener("click", function (e) {
      var b = e.target.closest("[data-step]");
      if (b) go(state.day, parseInt(b.getAttribute("data-step"), 10));
    });
    els.dayNav.forEach(function (b) {
      b.addEventListener("click", function () {
        var list = cfg.days;
        var pos = list.indexOf(activeDay());
        var next = pos + parseInt(b.getAttribute("data-day-nav"), 10);
        if (next >= 0 && next < list.length) go(next, 0);
      });
    });
    document.addEventListener("visibilitychange", function () {
      if (!demo) return;
      if (document.hidden) { if (demo.pause) demo.pause(); }
      else if (demo.resume) demo.resume();
    });
    if (window.IntersectionObserver) {
      var demoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!demo) return;
          if (entry.isIntersecting) { if (demo.resume) demo.resume(); }
          else if (demo.pause) demo.pause();
        });
      }, { threshold: 0.01 });
      demoObserver.observe(els.demo);
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (state.edit) {
          e.preventDefault();
          toggleEdit(false);
          if (els.app && els.app.classList.contains("is-text-open")) setTextOpen(false);
          return;
        }
        if (els.app && els.app.classList.contains("is-text-open")) { setTextOpen(false); return; }
        resetPositionBuffer(); hideTip(); toggleHelp(false); return;
      }
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.target && (e.target.isContentEditable || (e.target.closest && e.target.closest('[contenteditable="true"]')))) return;
      if (e.repeat && cfg.eoySingle) { e.preventDefault(); return; }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === " " || e.key === "PageDown" || e.key === "PageUp" || e.key === "Home" || e.key === "End") {
        navHintDismissed = true;
        renderNavHint();
      }
      if (!cfg.eoySingle && e.ctrlKey && !e.altKey && !e.shiftKey) {
        if (e.key === "ArrowRight") { e.preventDefault(); nextFull(); return; }
        if (e.key === "ArrowLeft") { e.preventDefault(); prevFull(); return; }
      }
      var keyBase = activeStep();
      var substepKeys = cfg.eoySingle && keyBase && keyBase.substeps;
      var sceneOwnsKeys = demo && demo.ownsKeys && demo.ownsKeys();
      if ((!substepKeys || sceneOwnsKeys) && demo && demo.onKey && demo.onKey(e)) { updateBottomNav(); e.preventDefault(); return; }
      if (e.key === "?" || e.key === "h" || e.key === "H") { e.preventDefault(); toggleHelp(); return; }
      if (e.shiftKey && e.key === "ArrowRight") { e.preventDefault(); nextDay(); return; }
      if (e.shiftKey && e.key === "ArrowLeft") { e.preventDefault(); prevDay(); return; }
      if (e.key === "PageDown") { e.preventDefault(); nextDay(); return; }
      if (e.key === "PageUp") { e.preventDefault(); prevDay(); return; }
      if (/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); pressPositionDigit(e.key); return; }
      if (e.key === "ArrowDown" && openNextClosedBox()) { e.preventDefault(); return; }
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      else if (e.key === "Home") { e.preventDefault(); go(0, 0); }
      else if (e.key === "End") {
        e.preventDefault();
        var endDay = cfg.singleDay ? activeDay() : cfg.days[cfg.days.length - 1];
        go(cfg.singleDay ? state.day : cfg.days.length - 1, (endDay ? Math.max(0, visibleCount(endDay) - 1) : 0));
      }
      else if (e.key === "r" || e.key === "R") { e.preventDefault(); shuffle(); }
      else if (e.key === "e" || e.key === "E") { e.preventDefault(); toggleEdit(); }
      else if (e.key === "d" || e.key === "D") { e.preventDefault(); openDepth(); }
      else if (e.altKey && e.key === "0") { e.preventDefault(); setFont(1); }
      else if (e.key === "+" || e.key === "=") { e.preventDefault(); setFont(state.font + 1); }
      else if (e.key === "-") { e.preventDefault(); setFont(state.font - 1); }
    });
    window.addEventListener("resize", function () {
      hideTip();
      syncSourceStage();
      if (demo && demo.resize) demo.resize();
      lastCenteredDay = -1;
      requestAnimationFrame(function () { updateRailOverflow(); centerActiveDay(true); });
    });
    if (window.matchMedia) {
      var stackMq = window.matchMedia("(max-width: 980px), (max-height: 620px)");
      var onStackChange = function () { syncSourceStage(); };
      if (stackMq.addEventListener) stackMq.addEventListener("change", onStackChange);
      else if (stackMq.addListener) stackMq.addListener(onStackChange);
    }
  }

  function colors() {
    var css = getComputedStyle(document.documentElement);
    function v(n, f) { var x = css.getPropertyValue(n); return (x || f).trim(); }
    function pick(ls, tm, f) { return v(ls, v(tm, f)); }
    var next = {
      ink: pick("--ls-ink", "--tm-ink", "#000"),
      soft: pick("--ls-soft", "--tm-ink-soft", "#2c464d"),
      muted: pick("--ls-muted", "--tm-muted", "#627476"),
      line: pick("--ls-line", "--tm-line", "#dbe3e0"),
      lineStrong: pick("--ls-line-strong", "--tm-line-strong", "#b9c8c3"),
      paper: pick("--ls-canvas-bg", "--tm-paper", "#fff"),
      paper2: pick("--ls-canvas-bg-2", "--tm-paper-2", "#f7f9f8"),
      petrol: pick("--ls-petrol", "--tm-petrol", "#004b6f"),
      blue: pick("--ls-blue", "--tm-blue", "#1275ac"),
      green: pick("--ls-green", "--tm-green", "#63a44b"),
      lime: pick("--ls-lime", "--tm-lime", "#869b55"),
      gold: pick("--ls-gold", "--tm-gold", "#9f9700"),
      lilac: pick("--ls-lilac", "--tm-coral", "#9185be"),
      sky: pick("--ls-sky", "--tm-sky", "#5c9baf"),
      teal: pick("--ls-teal", "--tm-teal", "#009299")
    };
    if (!palette) palette = {};
    Object.keys(next).forEach(function (k) { palette[k] = next[k]; });
    return palette;
  }

  function refreshTheme() {
    colors();
    if (demo && demo.resize) { try { demo.resize(); } catch (e) {} }
  }

  function fitCanvas(canvas, host) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var r = (host || canvas).getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx };
  }
  function fitPair(wrap, a, b) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var r = wrap.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var h = Math.max(1, Math.round(r.height));
    a.width = Math.round(w * dpr);
    a.height = Math.round(h * dpr);
    b.width = Math.round(w * dpr);
    b.height = Math.round(h * dpr);
    var ca = a.getContext("2d");
    var cb = b.getContext("2d");
    ca.setTransform(dpr, 0, 0, dpr, 0, 0);
    cb.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, a: ca, b: cb };
  }
  function roundRect(ctx, x, y, w, h, r) {
    if (!(w > 0) || !(h > 0)) return;
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function arrow(ctx, x1, y1, x2, y2, color, width) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    var head = 7;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
    ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
    ctx.closePath();
    ctx.fill();
  }
  function chipRow(root, items, active, onPick) {
    var row = document.createElement("div");
    row.className = "ls-chips";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ls-chip" + (it.id === active ? " is-on" : "");
      b.textContent = it.label;
      b.addEventListener("click", function () {
        row.querySelectorAll(".ls-chip").forEach(function (x) { x.classList.remove("is-on"); });
        b.classList.add("is-on");
        onPick(it.id);
      });
      row.appendChild(b);
    });
    root.appendChild(row);
    return row;
  }

  function demoAttention(root, api) {
    root.innerHTML = '<div class="ls-att"><canvas class="ls-canvas"></canvas><div class="ls-att-ui"></div></div>';
    var canvas = root.querySelector(".ls-canvas");
    var ui = root.querySelector(".ls-att-ui");
    var C = api.colors();
    var TOKENS = ["Maria", "told", "the", "bank", "that", "she", "would", "repay", "the", "loan"];
    var HEADS = {
      coreference: { label: "Koreferenz", row: [0.60, 0.04, 0.02, 0.08, 0.01, 0.14, 0.02, 0.02, 0.03, 0.04] },
      syntax: { label: "Syntax", row: [0.10, 0.18, 0.12, 0.05, 0.18, 0.10, 0.10, 0.12, 0.03, 0.02] },
      meaning: { label: "Bedeutung", row: [0.05, 0.03, 0.05, 0.30, 0.02, 0.06, 0.03, 0.02, 0.19, 0.25] }
    };
    var st = { query: 5, head: "coreference", showArcs: true, showBudget: true };
    var curRow = null, fromRow = null, toRow = null, animT = 1, animStart = 0;
    var arcMix = 1, arcTarget = 1, budgetMix = 1, budgetTarget = 1;
    var hover = -1, phase = 0, raf = 0, last = 0, size = null;
    var uiChips = chipRow(ui, [
      { id: "coreference", label: "Koreferenz" },
      { id: "syntax", label: "Syntax" },
      { id: "meaning", label: "Bedeutung" }
    ], st.head, function (id) { st.head = id; setTarget(); });

    function rowFor(q) {
      if (q === 5) return HEADS[st.head].row.slice();
      var row = TOKENS.map(function () { return 0.03; });
      row[q] += 0.32;
      if (q > 0) row[q - 1] += 0.16;
      if (q < TOKENS.length - 1) row[q + 1] += 0.10;
      var sum = row.reduce(function (a, b) { return a + b; }, 0);
      return row.map(function (v) { return v / sum; });
    }
    function tokenAt(x, y, w, h) {
      var compact = w < 620;
      if (compact) {
        var iy = 54 + hover * 36;
        return (y > 36 && y < 36 + TOKENS.length * 36) ? Math.floor((y - 36) / 36) : -1;
      }
      var gap = Math.min(94, (w - 70) / TOKENS.length);
      var start = (w - gap * TOKENS.length) / 2 + gap / 2;
      var ty = h * 0.22;
      if (y < ty - 26 || y > ty + 26) return -1;
      var idx = Math.round((x - start) / gap);
      return (idx >= 0 && idx < TOKENS.length) ? idx : -1;
    }
    function setTarget() {
      fromRow = curRow ? curRow.slice() : rowFor(st.query);
      toRow = rowFor(st.query);
      animT = 0;
      animStart = performance.now();
      arcTarget = st.showArcs ? 1 : 0;
      budgetTarget = st.showBudget ? 1 : 0;
    }
    function draw() {
      if (!size) size = fitCanvas(canvas, canvas);
      var w = size.w, h = size.h, ctx = size.ctx;
      ctx.clearRect(0, 0, w, h);

      var compact = w < 620;
      if (!curRow) { curRow = rowFor(st.query); fromRow = curRow.slice(); toRow = curRow.slice(); }
      var row = curRow;
      var maxJ = row.indexOf(Math.max.apply(null, row));
      ctx.fillStyle = C.muted;
      ctx.font = '600 11px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("QUERY: " + TOKENS[st.query].toUpperCase(), 24, 26);
      ctx.textAlign = "right";
      ctx.fillText(HEADS[st.head].label.toUpperCase() + " · Σ = 1.00", w - 24, 26);

      if (compact) {
        var x0 = 24, x1 = w - 24;
        for (var i = 0; i < TOKENS.length; i++) {
          var yy = 48 + i * 36;
          var active = i === st.query;
          ctx.fillStyle = active ? C.green : (hover === i ? C.blue : C.paper2);
          ctx.strokeStyle = active ? C.green : C.line;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.rect(x0, yy - 15, 130, 26);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = active ? "#fff" : C.ink;
          ctx.font = '600 12px "Open Sans", sans-serif';
          ctx.textAlign = "left";
          ctx.fillText(TOKENS[i], x0 + 8, yy + 3);
          var bw = (x1 - x0 - 160) * row[i];
          ctx.fillStyle = active ? C.green : C.blue;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(x0 + 145, yy - 8, bw, 12);
          ctx.globalAlpha = 1;
          ctx.fillStyle = C.muted;
          ctx.font = '10px "Open Sans", sans-serif';
          ctx.textAlign = "right";
          ctx.fillText(Math.round(row[i] * 100) + "%", x1, yy + 3);
        }
        return;
      }

      var gap = Math.min(94, (w - 70) / TOKENS.length);
      var start = (w - gap * TOKENS.length) / 2 + gap / 2;
      var ty = h * 0.22;
      var xs = [];
      ctx.textAlign = "center";
      for (var t = 0; t < TOKENS.length; t++) {
        xs.push(start + t * gap);
        var tw = ctx.measureText(TOKENS[t]).width;
        ctx.font = '600 13px "Open Sans", sans-serif';
        tw = ctx.measureText(TOKENS[t]).width;
        var pw = Math.max(44, tw + 18);
        var activeT = t === st.query;
        ctx.fillStyle = activeT ? C.green : (hover === t ? C.blue : C.paper);
        ctx.strokeStyle = activeT ? C.green : C.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(xs[t] - pw / 2, ty - 14, pw, 28);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = activeT ? "#fff" : C.ink;
        ctx.font = '600 13px "Open Sans", sans-serif';
        ctx.fillText(TOKENS[t], xs[t], ty + 4);
        if (activeT) {
          ctx.beginPath();
          ctx.arc(xs[t], ty, 24 + 3 * Math.sin(phase), 0, Math.PI * 2);
          ctx.strokeStyle = C.green;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      if (arcMix > 0.01) {
        for (var j = 0; j < TOKENS.length; j++) {
          var wj = row[j];
          if (wj < 0.012 || j === st.query) continue;
          var x1 = xs[st.query], x2 = xs[j];
          var mid = (x1 + x2) / 2;
          var ctrlY = ty - 46 - 130 * wj;
          ctx.beginPath();
          ctx.moveTo(x1, ty + 16);
          ctx.quadraticCurveTo(mid, ctrlY, x2, ty + 16);
          ctx.strokeStyle = C.blue;
          ctx.globalAlpha = 0.07 * arcMix;
          ctx.lineWidth = 1.8 + 9 * wj + 7;
          ctx.stroke();
          ctx.globalAlpha = (0.14 + 0.86 * wj) * arcMix;
          ctx.lineWidth = 0.8 + 9 * wj;
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (wj >= 0.12) {
            ctx.fillStyle = C.blue;
            ctx.globalAlpha = arcMix;
            ctx.font = '600 10px "Open Sans", sans-serif';
            ctx.textAlign = "center";
            ctx.fillText(Math.round(wj * 100) + "%", mid, ctrlY + 10);
            ctx.globalAlpha = 1;
          }
        }
      }

      if (budgetMix > 0.01) {
        ctx.globalAlpha = budgetMix;
        var bx = 24, by = h - 58, bw = w - 48, bh = 18;
        ctx.fillStyle = C.paper2;
        ctx.fillRect(bx, by, bw, bh);
        var cursor = bx;
        var palette = [C.green, C.sky, C.gold, C.lilac, C.lime, C.blue, C.petrol];
        for (var k = 0; k < TOKENS.length; k++) {
          var sw = bw * row[k];
          ctx.fillStyle = palette[k % palette.length];
          ctx.globalAlpha = budgetMix * (k === st.query ? 1 : 0.78);
          ctx.fillRect(cursor, by, Math.max(0, sw - 1), bh);
          ctx.globalAlpha = budgetMix;
          cursor += sw;
        }
        ctx.strokeStyle = C.petrol;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = C.muted;
        ctx.font = '600 10px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("Ein Head, ein Budget: jede Zeile summiert zu 1.00", bx, by - 8);
        ctx.textAlign = "right";
        ctx.fillText("1.00", bx + bw, by - 8);
        ctx.globalAlpha = 1;
      }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 45) return;
      last = now;
      phase += 0.06;
      var changed = false;
      if (animT < 1) {
        animT = clamp((now - animStart) / 300, 0, 1);
        var ae = ease(animT);
        for (var ai = 0; ai < curRow.length; ai++) curRow[ai] = lerp(fromRow[ai], toRow[ai], ae);
        changed = true;
      }
      if (Math.abs(arcMix - arcTarget) > 0.005) { arcMix += (arcTarget - arcMix) * 0.16; changed = true; }
      if (Math.abs(budgetMix - budgetTarget) > 0.005) { budgetMix += (budgetTarget - budgetMix) * 0.16; changed = true; }
      if (changed) draw();
    }
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var idx = tokenAt(x, y, r.width, r.height);
      if (idx !== hover) { hover = idx; canvas.style.cursor = idx >= 0 ? "pointer" : "default"; draw(); }
    }
    function onClick(e) {
      var r = canvas.getBoundingClientRect();
      var idx = tokenAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      if (idx >= 0) { st.query = idx; setTarget(); }
    }
    function resize() { size = fitCanvas(canvas, canvas); draw(); }
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", function () { hover = -1; draw(); });
    canvas.addEventListener("click", onClick);
    window.addEventListener("resize", resize);
    uiChips = uiChips;
    resize();
    raf = requestAnimationFrame(loop);
    return {
      update: function (s) {
        if (s && typeof s.query === "number") st.query = s.query;
        if (s && s.head) st.head = s.head;
        if (s && typeof s.showArcs === "boolean") st.showArcs = s.showArcs;
        if (s && typeof s.showBudget === "boolean") st.showBudget = s.showBudget;
        ui.querySelectorAll(".ls-chip").forEach(function (b, i) {
          b.classList.toggle("is-on", ["coreference", "syntax", "meaning"][i] === st.head);
        });
        if (!curRow) { curRow = rowFor(st.query); fromRow = curRow.slice(); toRow = curRow.slice(); }
        setTarget();
      },
      resize: resize,
      destroy: function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
      }
    };
  }
  function demoEmbedding(root, api) {
    root.innerHTML = '<div class="ls-embed"><canvas class="ls-canvas"></canvas><div class="ls-embed-ui"></div></div>';
    var canvas = root.querySelector(".ls-canvas");
    var ui = root.querySelector(".ls-embed-ui");
    var C = api.colors();
    var WORDS = {
      freezing: { t: -1.00, x: -0.92, y: -0.10, z: -0.25, label: "Gefrieren", g: "temp", temp: 1 },
      cold:     { t: -0.50, x: -0.60, y: 0.16, z: 0.05, label: "Kalt", g: "temp", temp: 1 },
      lukewarm: { t: 0.00, x: -0.12, y: 0.38, z: 0.25, label: "Lauwarm", g: "temp", temp: 1 },
      warm:     { t: 0.50, x: 0.34, y: 0.22, z: 0.48, label: "Warm", g: "temp", temp: 1 },
      hot:      { t: 1.00, x: 0.84, y: -0.08, z: 0.72, label: "Heiß", g: "temp", temp: 1 },
      man:      { t: -0.30, x: -0.46, y: 0.58, z: 0.18, label: "Mann", g: "gender" },
      woman:    { t: 0.30, x: 0.04, y: 0.58, z: 0.40, label: "Frau", g: "gender" },
      king:     { t: -0.20, x: -0.20, y: 0.84, z: 0.62, label: "König", g: "royal" },
      queen:    { t: 0.40, x: 0.36, y: 0.84, z: 0.82, label: "Königin", g: "royal" },
      paris:    { t: 0.62, x: 0.60, y: -0.52, z: 0.30, label: "Paris", g: "capital" },
      france:   { t: 0.22, x: 0.24, y: -0.72, z: 0.52, label: "Frankreich", g: "capital" },
      germany:  { t: 0.72, x: 0.86, y: -0.72, z: 0.62, label: "Deutschland", g: "capital" },
      berlin:   { t: 0.92, x: 1.00, y: -0.52, z: 0.82, label: "Berlin", g: "capital" },
      puppy:    { t: 0.10, x: 0.20, y: 0.00, z: -0.52, label: "Welpe", g: "animal" },
      dog:      { t: 0.50, x: 0.50, y: -0.10, z: -0.30, label: "Hund", g: "animal" },
      cat:      { t: 0.66, x: 0.76, y: 0.00, z: -0.10, label: "Katze", g: "animal" },
      bank:     { t: -0.62, x: -0.70, y: -0.46, z: -0.42, label: "Bank", g: "context" },
      bankRiver:{ t: -0.86, x: -0.92, y: -0.62, z: -0.58, label: "Ufer", g: "context", ghost: 1 },
      bankMoney:{ t: -0.38, x: -0.48, y: -0.24, z: -0.22, label: "Geld", g: "context", ghost: 1 }
    };
    var PAIRS = [
      ["man", "woman", "gender"], ["king", "queen", "gender"],
      ["france", "paris", "capital"], ["germany", "berlin", "capital"],
      ["puppy", "dog", "animal"]
    ];
    var GROUP = { temp: C.green, gender: C.blue, royal: C.petrol, capital: C.gold, animal: C.lilac, context: C.sky };
    var st = { dim: 0, target: 0, mode: "line", selected: "king" };
    var mix = 0, dragYaw = 0, dragPitch = 0, dragging = false, lx = 0, ly = 0;
    var hover = null, raf = 0, last = 0, size = null, phase = 0;
    var uiChips = chipRow(ui, [
      { id: "0", label: "1D" },
      { id: "1", label: "2D" },
      { id: "2", label: "3D" }
    ], "0", function (id) {
      st.target = parseInt(id, 10);
      st.dim = st.target;
      if (api.onHint) {
        var mode = st.target < 0.5 ? "1D · Linie" : (st.target < 1.5 ? "2D · Ebene" : "3D · Raum");
        api.onHint(mode + " · klicke 1D / 2D / 3D oder drehe den Raum");
      }
    });

    function coords(w) {
      var x = lerp(w.t, w.x, clamp(mix, 0, 1));
      var y = lerp(0, w.y, clamp(mix, 0, 1));
      var z = lerp(0, w.z, clamp(mix - 1, 0, 1));
      return { x: x, y: y, z: z };
    }
    function project(w, wpx, hpx) {
      var c = coords(w);
      var tilt = clamp(mix - 1, 0, 1);
      var yaw = 0.52 + dragYaw;
      var pitch = 0.12 + 0.72 * tilt + dragPitch;
      var x1 = c.x * Math.cos(yaw) - c.y * Math.sin(yaw);
      var y1 = c.x * Math.sin(yaw) + c.y * Math.cos(yaw);
      var y2 = y1 * Math.cos(pitch) - c.z * Math.sin(pitch) * tilt;
      var z2 = y1 * Math.sin(pitch) + c.z * Math.cos(pitch) * tilt;
      var s = Math.min(wpx, hpx) * 0.31 / (1 + z2 * 0.22);
      return { X: wpx * 0.5 + x1 * s, Y: hpx * 0.53 - y2 * s, Z: z2, S: s, c: c };
    }
    function nearest(x, y, w, h) {
      var best = null, bd = 24;
      Object.keys(WORDS).forEach(function (k) {
        var d = WORDS[k];
        if (d.ghost && mix < 1.4) return;
        var p = project(d, w, h);
        var dd = Math.hypot(p.X - x, p.Y - y);
        if (dd < bd) { bd = dd; best = k; }
      });
      return best;
    }
    function draw() {
      if (!size) size = fitCanvas(canvas, canvas);
      var w = size.w, h = size.h, ctx = size.ctx;
      ctx.clearRect(0, 0, w, h);

      var halo = ctx.createRadialGradient(w * 0.54, h * 0.49, 10, w * 0.54, h * 0.49, Math.min(w, h) * 0.62);
      halo.addColorStop(0, "rgba(99,164,75,.055)");
      halo.addColorStop(0.45, "rgba(18,117,172,.035)");
      halo.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      var tilt = clamp(mix - 1, 0, 1);
      var planeAlpha = clamp((mix - 0.3) / 0.5, 0, 1) * (1 - tilt) * 0.38;
      if (planeAlpha > 0.004) {
        ctx.save();
        ctx.globalAlpha = planeAlpha;
        ctx.strokeStyle = C.petrol;
        ctx.lineWidth = 1;
        for (var g = -1; g <= 1; g += 0.5) {
          var a = project({ t: g, x: g, y: -1.1, z: 0 }, w, h);
          var b = project({ t: g, x: g, y: 1.1, z: 0 }, w, h);
          ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
          var c1 = project({ t: g, x: -1.1, y: g, z: 0 }, w, h);
          var c2 = project({ t: g, x: 1.1, y: g, z: 0 }, w, h);
          ctx.beginPath(); ctx.moveTo(c1.X, c1.Y); ctx.lineTo(c2.X, c2.Y); ctx.stroke();
        }
        ctx.restore();
      }
      var cubeAlpha = tilt * 0.30;
      if (cubeAlpha > 0.004) {
        function line3(ax, ay, az, bx, by, bz) {
          var p1 = project({ t: ax, x: ax, y: ay, z: az }, w, h);
          var p2 = project({ t: bx, x: bx, y: by, z: bz }, w, h);
          ctx.beginPath(); ctx.moveTo(p1.X, p1.Y); ctx.lineTo(p2.X, p2.Y); ctx.stroke();
        }
        ctx.save();
        ctx.globalAlpha = cubeAlpha;
        ctx.strokeStyle = C.petrol;
        ctx.lineWidth = 0.9;
        for (var q = -1; q <= 1; q += 0.5) {
          line3(-1.1, q, -1.1, 1.1, q, -1.1);
          line3(q, -1.1, -1.1, q, 1.1, -1.1);
          line3(-1.1, 1.1, q, 1.1, 1.1, q);
          line3(-1.1, q, -1.1, -1.1, q, 1.1);
          line3(-1.1, -1.1, q, -1.1, 1.1, q);
        }
        ctx.globalAlpha = Math.min(0.72, cubeAlpha * 2.2);
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 1.3;
        line3(0, 0, 0, 1.35, 0, 0);
        line3(0, 0, 0, 0, 1.35, 0);
        line3(0, 0, 0, 0, 0, 1.35);
        ctx.fillStyle = C.muted;
        ctx.font = '700 10px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        var ax = project({ t: 1.42, x: 1.42, y: 0, z: 0 }, w, h);
        var ay = project({ t: 0, x: 0, y: 1.42, z: 0 }, w, h);
        var az = project({ t: 0, x: 0, y: 0, z: 1.42 }, w, h);
        ctx.fillText("x", ax.X + 3, ax.Y + 3);
        ctx.fillText("y", ay.X + 3, ay.Y + 3);
        ctx.fillText("z", az.X + 3, az.Y + 3);
        ctx.restore();
      }

      if (mix < 0.55) {
        var l0 = project({ t: -1.15, x: -1.15, y: 0, z: 0 }, w, h);
        var l1 = project({ t: 1.15, x: 1.15, y: 0, z: 0 }, w, h);
        ctx.strokeStyle = C.petrol;
        ctx.globalAlpha = (1 - mix / 0.55) * 0.5;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(l0.X, l0.Y); ctx.lineTo(l1.X, l1.Y); ctx.stroke();
        ctx.globalAlpha = 1;
        [-1, 0, 1].forEach(function (t) {
          var p = project({ t: t, x: t, y: 0, z: 0 }, w, h);
          ctx.beginPath(); ctx.arc(p.X, p.Y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = C.petrol; ctx.fill();
          ctx.fillStyle = C.muted;
          ctx.font = '600 9px "Open Sans", sans-serif';
          ctx.textAlign = "center";
          ctx.fillText(t > 0 ? "+1" : String(t), p.X, p.Y + 18);
        });
      }

      if (st.mode === "arrows" && mix > 0.7) {
        PAIRS.forEach(function (p) {
          var A = WORDS[p[0]], B = WORDS[p[1]];
          if (!A || !B) return;
          var a = project(A, w, h), b = project(B, w, h);
          ctx.globalAlpha = 0.18 + 0.35 * clamp((mix - 0.7) / 0.6, 0, 1);
          arrow(ctx, a.X, a.Y, b.X, b.Y, GROUP[p[2]] || C.blue, 1.3);
          ctx.globalAlpha = 1;
        });
      }
      if (st.mode === "context" && mix > 0.7) {
        var bank = WORDS.bank, r = WORDS.bankRiver, m = WORDS.bankMoney;
        var pb = project(bank, w, h), pr = project(r, w, h), pm = project(m, w, h);
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([4, 4]);
        arrow(ctx, pb.X, pb.Y, pr.X, pr.Y, C.sky, 1.1);
        arrow(ctx, pb.X, pb.Y, pm.X, pm.Y, C.gold, 1.1);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      if (st.mode === "neighbors" && mix > 0.6 && WORDS[st.selected]) {
        var sel = WORDS[st.selected];
        var ps = project(sel, w, h);
        var others = Object.keys(WORDS).filter(function (k) { return k !== st.selected && !WORDS[k].ghost; }).map(function (k) {
          var p = WORDS[k];
          return { k: k, d: Math.hypot(p.x - sel.x, p.y - sel.y, (p.z || 0) - (sel.z || 0)) };
        }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
        others.forEach(function (o) {
          var pp = project(WORDS[o.k], w, h);
          ctx.beginPath(); ctx.moveTo(ps.X, ps.Y); ctx.lineTo(pp.X, pp.Y);
          ctx.strokeStyle = C.blue;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        });
      }

      var keys = Object.keys(WORDS).filter(function (k) {
        var d = WORDS[k];
        if (d.ghost && mix < 1.4) return false;
        if (d.temp) return true;
        return mix > 0.25;
      }).sort(function (a, b) { return project(WORDS[a], w, h).Z - project(WORDS[b], w, h).Z; });
      keys.forEach(function (k, idx) {
        var d = WORDS[k];
        var p = project(d, w, h);
        var isSel = k === st.selected;
        var isHover = k === hover;
        var col = GROUP[d.g] || C.petrol;
        var alpha = d.temp ? 1 : clamp((mix - 0.25) / 0.55, 0, 1);
        if (d.ghost) alpha *= 0.55;
        ctx.globalAlpha = alpha;
        var glow = ctx.createRadialGradient(p.X, p.Y, 0, p.X, p.Y, 18);
        glow.addColorStop(0, col + "33");
        glow.addColorStop(1, col + "00");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(p.X, p.Y, 18, 0, Math.PI * 2); ctx.fill();
        if (isSel) {
          ctx.beginPath();
          ctx.arc(p.X, p.Y, 11 + 2 * Math.sin(phase), 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.globalAlpha = alpha;
        }
        ctx.beginPath();
        ctx.arc(p.X, p.Y, isSel ? 5.6 : (isHover ? 5 : 3.8), 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        if (isSel || isHover) {
          ctx.strokeStyle = C.paper;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.fillStyle = isSel ? C.ink : C.soft;
        ctx.font = (isSel ? '700 ' : '600 ') + '10px "Open Sans", sans-serif';
        var above = idx % 2 === 0;
        ctx.textAlign = "left";
        ctx.fillText(d.label, p.X + 9, p.Y + (above ? -8 : 14));
        ctx.globalAlpha = 1;
      });

      var label = mix < 0.5 ? "1D · Linie" : (mix < 1.5 ? "2D · Ebene" : "3D · Raum");
      ctx.font = '700 11px "Barlow", sans-serif';
      var bw = ctx.measureText(label).width + 18;
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.fillRect(14, 12, bw, 24);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(14.5, 12.5, bw - 1, 23);
      ctx.fillStyle = C.petrol;
      ctx.textAlign = "left";
      ctx.fillText(label, 23, 28);
      ctx.fillStyle = C.muted;
      ctx.font = '600 9px "Open Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText("Temperatur → Ähnlichkeit → Beziehungen", w - 20, 24);
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      phase += 0.05;
      var target = st.target;
      if (Math.abs(mix - target) > 0.003) {
        mix += (target - mix) * 0.08;
        draw();
      } else if (Math.abs(mix - target) <= 0.003 && mix !== target) {
        mix = target;
        draw();
      }
      if (dragging) {
        dragYaw += 0.0008;
        draw();
      }
    }
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (dragging) {
        dragYaw += (e.clientX - lx) * 0.008;
        dragPitch = clamp(dragPitch + (e.clientY - ly) * 0.005, -0.5, 0.5);
        lx = e.clientX; ly = e.clientY;
        draw();
        return;
      }
      var k = nearest(x, y, r.width, r.height);
      if (k !== hover) { hover = k; canvas.style.cursor = k ? "pointer" : "grab"; draw(); }
    }
    function onDown(e) { dragging = true; lx = e.clientX; ly = e.clientY; canvas.style.cursor = "grabbing"; }
    function onUp() { dragging = false; canvas.style.cursor = "grab"; }
    function onClick(e) {
      var r = canvas.getBoundingClientRect();
      var k = nearest(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      if (k) { st.selected = k; draw(); }
    }
    function resize() { size = fitCanvas(canvas, canvas); draw(); }
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    canvas.addEventListener("mouseleave", function () { hover = null; });
    canvas.addEventListener("click", onClick);
    window.addEventListener("resize", resize);
    canvas.style.cursor = "grab";
    uiChips = uiChips;
    resize();
    raf = requestAnimationFrame(loop);
    return {
      update: function (s) {
        if (s && typeof s.dim === "number") {
          st.target = clamp(s.dim, 0, 2);
          st.dim = st.target;
        }
        if (s && s.mode) st.mode = s.mode;
        if (s && s.selected && WORDS[s.selected]) st.selected = s.selected;
        ui.querySelectorAll(".ls-chip").forEach(function (b, i) {
          b.classList.toggle("is-on", i === st.target);
        });
        if (api.onHint) {
          var mode = st.target < 0.5 ? "1D · Linie" : (st.target < 1.5 ? "2D · Ebene" : "3D · Raum");
          api.onHint(mode + " · klicke 1D / 2D / 3D oder drehe den Raum");
        }
        draw();
      },
      resize: resize,
      destroy: function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("resize", resize);
      }
    };
  }

  var CONV_CACHE = null;
  function demoConvolution(root, api) {
    root.innerHTML = '<div class="ls-conv"><div class="ls-canvas-wrap"><canvas class="ls-canvas ls-canvas--static"></canvas><canvas class="ls-canvas ls-canvas--dynamic"></canvas></div><div class="ls-conv-ui"></div></div>';
    var wrap = root.querySelector(".ls-canvas-wrap");
    var staticCanvas = root.querySelector(".ls-canvas--static");
    var canvas = root.querySelector(".ls-canvas--dynamic");
    var ui = root.querySelector(".ls-conv-ui");
    var C = api.colors();
    var KERNELS = {
      edge: { label: "Kante", m: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
      blur: { label: "Weichzeichnen", m: [1, 1, 1, 1, 1, 1, 1, 1, 1] },
      sharpen: { label: "Schärfen", m: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
      sobelH: { label: "Sobel H", m: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
      sobelV: { label: "Sobel V", m: [-1, 0, 1, -2, 0, 2, -1, 0, 1] }
    };
    var st = { mode: "pixels", kernel: "edge" };
    var S = 96;
    var sample = document.createElement("canvas");
    sample.width = S; sample.height = S;
    var sctx = sample.getContext("2d", { willReadFrequently: true });
    var data = null;
    var feature = document.createElement("canvas");
    feature.width = S - 2; feature.height = S - 2;
    var fctx = feature.getContext("2d");
    var img = CONV_CACHE && CONV_CACHE.img ? CONV_CACHE.img : new Image();
    var imgReady = false, fallbackMode = false;
    var size = null, raf = 0, last = 0, scan = { on: false, t: 0 };
    var pointer = { x: 0.5, y: 0.5, in: false };
    if (CONV_CACHE) {
      imgReady = true;
      fallbackMode = !!CONV_CACHE.fallback;
      data = new Uint8ClampedArray(CONV_CACHE.data);
      var init = sctx.createImageData(S, S);
      init.data.set(data);
      sctx.putImageData(init, 0, 0);
      computeFeature();
    }
    var uiChips = chipRow(ui, [
      { id: "pixels", label: "Pixel" },
      { id: "kernel", label: "Kernel" },
      { id: "feature", label: "Feature-Map" },
      { id: "hierarchy", label: "Hierarchie" }
    ], st.mode, function (id) { st.mode = id; draw(); });
    var kernelChips = document.createElement("div");
    kernelChips.className = "ls-chips ls-chips--sub";
    Object.keys(KERNELS).forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ls-chip" + (k === st.kernel ? " is-on" : "");
      b.textContent = KERNELS[k].label;
      b.addEventListener("click", function () {
        st.kernel = k;
        kernelChips.querySelectorAll(".ls-chip").forEach(function (x) { x.classList.remove("is-on"); });
        b.classList.add("is-on");
        computeFeature();
        draw();
      });
      kernelChips.appendChild(b);
    });
    ui.appendChild(kernelChips);
    var scanBtn = document.createElement("button");
    scanBtn.type = "button";
    scanBtn.className = "ls-btn ls-btn--tiny";
    scanBtn.textContent = "Scannen ▶";
    scanBtn.addEventListener("click", function () {
      scan.on = !scan.on;
      if (scan.on) scan.t = 0;
      scanBtn.textContent = scan.on ? "Stopp ■" : "Scannen ▶";
    });
    ui.appendChild(scanBtn);

    function fallback() {
      fallbackMode = true;
      sctx.fillStyle = "#f7f9f8";
      sctx.fillRect(0, 0, S, S);
      sctx.fillStyle = "#c0392b";
      sctx.beginPath();
      var cx = S / 2, cy = S / 2, r = S * 0.37;
      for (var i = 0; i < 8; i++) {
        var a = -Math.PI / 8 + i * Math.PI / 4;
        var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.closePath();
      sctx.fill();
      sctx.fillStyle = "#fff";
      sctx.font = '700 ' + Math.round(S * 0.19) + 'px Barlow, sans-serif';
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillText("STOP", cx, cy + 2);
      try { data = sctx.getImageData(0, 0, S, S).data; } catch (e) { data = null; }
      imgReady = true;
      if (data) CONV_CACHE = { img: null, data: data, fallback: true };
      computeFeature();
      draw();
    }
    function prepare() {
      try {
        sctx.drawImage(img, 0, 0, S, S);
        data = sctx.getImageData(0, 0, S, S).data;
        imgReady = true;
        CONV_CACHE = { img: img, data: data, fallback: false };
        computeFeature();
        draw();
      } catch (e) {
        fallback();
      }
    }
    if (!CONV_CACHE) {
      img.onload = prepare;
      img.onerror = fallback;
      img.src = "../stop_sign.jpg";
    }

    function computeFeature() {
      if (!data) return;
      var out = fctx.createImageData(S - 2, S - 2);
      var m = KERNELS[st.kernel].m;
      for (var y = 1; y < S - 1; y++) {
        for (var x = 1; x < S - 1; x++) {
          var sumR = 0, sumG = 0, sumB = 0;
          for (var ky = -1; ky <= 1; ky++) {
            for (var kx = -1; kx <= 1; kx++) {
              var idx = ((y + ky) * S + (x + kx)) * 4;
              var w = m[(ky + 1) * 3 + (kx + 1)];
              sumR += data[idx] * w;
              sumG += data[idx + 1] * w;
              sumB += data[idx + 2] * w;
            }
          }
          var scale = st.kernel === "blur" ? 1 / 9 : 0.5;
          var o = ((y - 1) * (S - 2) + (x - 1)) * 4;
          out.data[o] = clamp(128 + sumR * scale, 0, 255);
          out.data[o + 1] = clamp(128 + sumG * scale, 0, 255);
          out.data[o + 2] = clamp(128 + sumB * scale, 0, 255);
          out.data[o + 3] = 255;
        }
      }
      fctx.putImageData(out, 0, 0);
    }

    function scanPoint() {
      if (scan.on) return { x: 0.12 + 0.76 * scan.t, y: 0.5 + 0.26 * Math.sin(scan.t * Math.PI * 2) };
      return pointer;
    }
    function draw() {
      if (!size) size = fitPair(wrap, staticCanvas, canvas);
      var w = size.w, h = size.h, stctx = size.a, ctx = size.b;
      stctx.clearRect(0, 0, w, h);
      ctx.clearRect(0, 0, w, h);
      if (!imgReady) {
        ctx.fillStyle = C.muted;
        ctx.font = '600 12px "Open Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("Bild wird geladen …", w / 2, h / 2);
        return;
      }
      var pad = 24, top = 44;
      var leftW = Math.max(220, w * 0.56);
      var iw = Math.min(leftW - 2 * pad, h - top - 120);
      var ih = iw;
      var ix = pad, iy = top + 8;
      var rightX = leftW + 18;
      var rightW = Math.max(160, w - rightX - pad);
      var fw = Math.min(rightW, h - top - 100);
      var fh = fw;

      if (st.mode === "hierarchy") {
        var panels = [
          { k: "edge", label: "Kanten", color: C.blue },
          { k: "blur", label: "Texturen", color: C.lime },
          { k: "sobelH", label: "Teile", color: C.gold }
        ];
        var pw = (w - 2 * pad - 24) / 3;
        panels.forEach(function (p, i) {
          var px = pad + i * (pw + 12);
          var py = 58;
          var oldK = st.kernel;
          st.kernel = p.k;
          computeFeature();
          ctx.fillStyle = C.paper2;
          ctx.fillRect(px, py, pw, pw);
          ctx.drawImage(feature, px, py, pw, pw);
          ctx.strokeStyle = C.line;
          ctx.strokeRect(px, py, pw, pw);
          ctx.fillStyle = p.color;
          ctx.font = '700 11px "Barlow", sans-serif';
          ctx.textAlign = "left";
          ctx.fillText(p.label, px, py - 8);
          st.kernel = oldK;
        });
        computeFeature();
        ctx.fillStyle = C.ink;
        ctx.font = '700 13px "Barlow", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("Früh: Kanten → Mitte: Teile → Spät: Objekt", pad, h - 34);
        return;
      }

      stctx.drawImage(imgReady && !fallbackMode ? img : sample, ix, iy, iw, ih);
      stctx.strokeStyle = C.line;
      stctx.lineWidth = 1;
      stctx.strokeRect(ix, iy, iw, ih);
      stctx.fillStyle = C.muted;
      stctx.font = '600 10px "Open Sans", sans-serif';
      stctx.textAlign = "left";
      stctx.fillText("Eingabe · 96 × 96", ix, iy - 7);

      var sp = scanPoint();
      var cx = ix + clamp(sp.x, 0, 1) * iw;
      var cy = iy + clamp(sp.y, 0, 1) * ih;
      var cell = iw / S;
      if (st.mode === "pixels") {
        ctx.strokeStyle = C.line;
        ctx.globalAlpha = 0.5;
        var stride = Math.max(4, Math.round(S / 24));
        for (var px = 0; px <= S; px += stride) {
          ctx.beginPath(); ctx.moveTo(ix + px * cell, iy); ctx.lineTo(ix + px * cell, iy + ih); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix, iy + px * cell); ctx.lineTo(ix + iw, iy + px * cell); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 1.5 * cell, cy - 1.5 * cell, 3 * cell, 3 * cell);
        ctx.fillStyle = C.petrol;
        ctx.font = '600 11px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("Jede Zelle ist ein RGB-Vektor. Das Netz sieht Zahlen.", ix, iy + ih + 20);
        return;
      }

      if (st.mode === "kernel" || st.mode === "feature") {
        ctx.strokeStyle = C.green;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 1.5 * cell, cy - 1.5 * cell, 3 * cell, 3 * cell);
        var kx = ix, ky = iy + ih + 12;
        var m = KERNELS[st.kernel].m;
        var kcell = 22;
        for (var r = 0; r < 3; r++) {
          for (var c2 = 0; c2 < 3; c2++) {
            ctx.fillStyle = C.paper2;
            ctx.fillRect(kx + c2 * kcell, ky + r * kcell, kcell, kcell);
            ctx.strokeStyle = C.line;
            ctx.strokeRect(kx + c2 * kcell, ky + r * kcell, kcell, kcell);
            ctx.fillStyle = C.ink;
            ctx.font = '600 9px "Barlow", sans-serif';
            ctx.textAlign = "center";
            ctx.fillText(String(m[r * 3 + c2]), kx + c2 * kcell + kcell / 2, ky + r * kcell + 14);
          }
        }
        ctx.fillStyle = C.muted;
        ctx.font = '600 10px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("Kernel · " + KERNELS[st.kernel].label, kx, ky - 6);
      }

      if (st.mode === "feature") {
        ctx.fillStyle = C.paper2;
        ctx.fillRect(rightX, iy, fw, fh);
        ctx.drawImage(feature, rightX, iy, fw, fh);
        ctx.strokeStyle = C.line;
        ctx.strokeRect(rightX, iy, fw, fh);
        ctx.fillStyle = C.muted;
        ctx.font = '600 10px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("Feature-Map · " + KERNELS[st.kernel].label, rightX, iy - 7);
        var fx = rightX + clamp(sp.x, 0, 1) * fw;
        var fy = iy + clamp(sp.y, 0, 1) * fh;
        ctx.strokeStyle = C.blue;
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fillStyle = C.green;
        ctx.fill();
      }
      stctx.fillStyle = C.muted;
      stctx.font = '10px "Open Sans", sans-serif';
      stctx.textAlign = "left";
      stctx.fillText(fallbackMode ? "Fallback-Schild (Bild nicht lesbar)" : "Foto: Matthew Paul Argall, CC0", ix, h - 22);
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      if (scan.on) {
        scan.t += 0.006;
        if (scan.t >= 1) { scan.t = 1; scan.on = false; scanBtn.textContent = "Scannen ▶"; }
        draw();
      } else if (pointer.in) {
        draw();
      }
    }
    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var w = size ? size.w : r.width, h = size ? size.h : r.height;
      var pad = 24, top = 44;
      var leftW = Math.max(220, w * 0.56);
      var iw = Math.min(leftW - 2 * pad, h - top - 120);
      var ix = pad, iy = top + 8;
      var x = e.clientX - r.left, y = e.clientY - r.top;
      pointer.x = clamp((x - ix) / iw, 0, 1);
      pointer.y = clamp((y - iy) / iw, 0, 1);
      pointer.in = x > ix && x < ix + iw && y > iy && y < iy + iw;
      if (pointer.in) draw();
    }
    function resize() { size = fitPair(wrap, staticCanvas, canvas); draw(); }
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", function () { pointer.in = false; draw(); });
    window.addEventListener("resize", resize);
    uiChips = uiChips;
    resize();
    raf = requestAnimationFrame(loop);
    return {
      update: function (s) {
        if (s && s.mode) st.mode = s.mode;
        if (s && s.kernel && KERNELS[s.kernel]) st.kernel = s.kernel;
        ui.querySelectorAll(".ls-chips:first-child .ls-chip").forEach(function (b, i) {
          b.classList.toggle("is-on", ["pixels", "kernel", "feature", "hierarchy"][i] === st.mode);
        });
        kernelChips.querySelectorAll(".ls-chip").forEach(function (b, i) {
          b.classList.toggle("is-on", Object.keys(KERNELS)[i] === st.kernel);
        });
        computeFeature();
        draw();
      },
      resize: resize,
      destroy: function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
      }
    };
  }
  function demoSampling(root, api) {
    var C = api.colors();
    var PROMPTS = {
      story: { label: "Geschichte", text: "Once upon a time there was a", items: [
        ["story", 2.3], ["fact", 1.7], ["code", 1.2], ["once", 0.9], ["a", 0.7], ["the", 0.4], ["dragon", 0.1], ["silence", -0.4]
      ] },
      fact: { label: "Fakten", text: "The capital of France is", items: [
        ["Paris", 4.6], ["Lyon", 1.4], ["France", 1.0], ["the", 0.5], ["a", 0.2], ["city", 0.1], ["Nice", -0.2], ["Marseille", -0.5]
      ] }
    };
    var st = { prompt: "story", temp: 0.9, topP: 0.9, filter: "topp", topK: 4, minP: 0.1, sampled: null };
    root.innerHTML =
      '<div class="ls-sampling">' +
        '<div class="ls-samp-head"><span class="ls-kicker" id="ls-samp-kicker"></span><div class="ls-samp-prompt" id="ls-samp-prompt"></div></div>' +
        '<canvas class="ls-canvas" aria-label="Wahrscheinlichkeiten der nächsten Tokens"></canvas>' +
        '<div class="ls-samp-controls">' +
          '<label class="ls-range">Temperatur <input type="range" id="ls-samp-temp" min="0.1" max="2" step="0.05" value="0.9"><output id="ls-samp-temp-out">0.90</output></label>' +
          '<label class="ls-range">Top-p <input type="range" id="ls-samp-topp" min="0.1" max="1" step="0.05" value="0.9"><output id="ls-samp-topp-out">0.90</output></label>' +
          '<label class="ls-field ls-field--inline">Filter <select id="ls-samp-filter" class="ls-select"><option value="topp">Top-p</option><option value="topk">Top-k</option><option value="minp">Min-p</option></select></label>' +
          '<button type="button" class="ls-btn ls-btn--primary" id="ls-samp-draw">Ziehen →</button>' +
          '<button type="button" class="ls-btn ls-btn--ghost" id="ls-samp-reset">Reset</button>' +
        '</div>' +
        '<div class="ls-samp-readout" id="ls-samp-readout"></div>' +
      '</div>';
    var canvas = root.querySelector("canvas");
    var promptEl = root.querySelector("#ls-samp-prompt");
    var kicker = root.querySelector("#ls-samp-kicker");
    var readout = root.querySelector("#ls-samp-readout");
    var temp = root.querySelector("#ls-samp-temp");
    var tempOut = root.querySelector("#ls-samp-temp-out");
    var topp = root.querySelector("#ls-samp-topp");
    var toppOut = root.querySelector("#ls-samp-topp-out");
    var filter = root.querySelector("#ls-samp-filter");
    var drawBtn = root.querySelector("#ls-samp-draw");
    var resetBtn = root.querySelector("#ls-samp-reset");
    var size = null;
    var curMap = null, fromMap = null, toMap = null, animT = 1, animStart = 0, raf = 0;

    function probsFor() {
      var items = PROMPTS[st.prompt].items;
      var max = Math.max.apply(null, items.map(function (x) { return x[1]; }));
      var t = Math.max(0.05, st.temp);
      var ex = items.map(function (x) { return Math.exp((x[1] - max) / t); });
      var sum = ex.reduce(function (a, b) { return a + b; }, 0);
      return items.map(function (x, i) { return { t: x[0], p: ex[i] / sum, logit: x[1] }; });
    }
    function survivors(ps) {
      var arr = ps.slice().sort(function (a, b) { return b.p - a.p; });
      var keep = [];
      if (st.filter === "topk") {
        keep = arr.slice(0, Math.max(1, st.topK));
      } else if (st.filter === "minp") {
        var floor = arr[0].p * st.minP;
        keep = arr.filter(function (x) { return x.p >= floor; });
      } else {
        var acc = 0;
        for (var i = 0; i < arr.length; i++) {
          keep.push(arr[i]); acc += arr[i].p;
          if (acc >= st.topP) break;
        }
      }
      var sum = keep.reduce(function (a, b) { return a + b.p; }, 0) || 1;
      keep.forEach(function (x) { x.q = x.p / sum; });
      return { keep: keep, all: arr };
    }
    function draw() {
      if (!size) size = fitCanvas(canvas, canvas);
      var w = size.w, h = size.h, ctx = size.ctx;
      ctx.clearRect(0, 0, w, h);
      var ps = probsFor();
      var s = survivors(ps);
      var keepSet = new Set(s.keep.map(function (x) { return x.t; }));
      var maxP = Math.max.apply(null, s.keep.map(function (x) { return x.q || x.p; }).concat([0.0001]));
      var pad = 14, labelW = Math.min(94, w * 0.22), valW = 48;
      var barX = pad + labelW + 10;
      var barW = Math.max(60, w - barX - valW - pad);
      var rowH = Math.min(38, (h - 2 * pad) / s.all.length);
      var font = Math.max(9, Math.min(13, rowH * 0.36));
      ctx.textBaseline = "middle";
      for (var i = 0; i < s.all.length; i++) {
        var x = s.all[i];
        var kept = keepSet.has(x.t);
        var sampled = st.sampled === x.t;
        var y = pad + i * rowH + rowH * 0.5;
        ctx.fillStyle = kept ? (sampled ? C.gold : C.ink) : C.muted;
        ctx.globalAlpha = kept ? 1 : 0.38;
        ctx.font = (sampled ? "700 " : "600 ") + font + 'px "Open Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText(x.t, pad, y);
        var tw = barW;
        ctx.fillStyle = "rgba(0,75,111,.07)";
        ctx.fillRect(barX, y - rowH * 0.26, tw, rowH * 0.52);
        var p = curMap && curMap[x.t] != null ? curMap[x.t] : (kept ? (x.q || x.p) : x.p);
        var fw = Math.min(tw, tw * Math.max(0, p) / maxP);
        if (kept) {
          var grd = ctx.createLinearGradient(barX, 0, barX + tw, 0);
          if (sampled) {
            grd.addColorStop(0, "#9f9700");
            grd.addColorStop(1, "#c8b21a");
          } else {
            grd.addColorStop(0, "#63a44b");
            grd.addColorStop(1, "#5c9baf");
          }
          ctx.fillStyle = grd;
        } else {
          ctx.fillStyle = "rgba(146,161,154,.45)";
        }
        ctx.fillRect(barX, y - rowH * 0.26, fw, rowH * 0.52);
        if (kept && fw > 3) {
          ctx.fillStyle = "rgba(255,255,255,.35)";
          ctx.fillRect(barX, y - rowH * 0.26, Math.min(8, fw), rowH * 0.52);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = kept ? C.soft : C.muted;
        ctx.font = '600 ' + Math.max(8, font - 1) + 'px "Open Sans", sans-serif';
        ctx.textAlign = "right";
        ctx.fillText((p * 100).toFixed(1) + "%", w - pad, y);
      }
      if (st.sampled) {
        ctx.fillStyle = "rgba(159,151,0,.08)";
        ctx.fillRect(0, 0, w, h);
      }
    }
    function startLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }
    function loop(now) {
      if (animT >= 1) { raf = 0; return; }
      animT = clamp((now - animStart) / 280, 0, 1);
      var e = ease(animT);
      Object.keys(toMap).forEach(function (k) {
        if (fromMap[k] == null) fromMap[k] = toMap[k];
        curMap[k] = lerp(fromMap[k], toMap[k], e);
      });
      draw();
      if (animT >= 1) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
    }
    function render() {
      var ps = probsFor();
      var s = survivors(ps);
      var ent = -ps.reduce(function (a, x) { return a + (x.p > 0 ? x.p * Math.log2(x.p) : 0); }, 0);
      var keepSet = new Set(s.keep.map(function (x) { return x.t; }));
      var target = {};
      s.all.forEach(function (x) {
        target[x.t] = keepSet.has(x.t) ? (x.q || x.p) : x.p;
      });
      var same = curMap && Object.keys(target).every(function (k) { return curMap[k] != null; }) &&
        Object.keys(curMap).every(function (k) { return target[k] != null; });
      if (same) {
        fromMap = {};
        Object.keys(target).forEach(function (k) { fromMap[k] = curMap[k]; });
        toMap = target;
        animT = 0;
        animStart = performance.now();
        startLoop();
      } else {
        curMap = target;
        fromMap = target;
        toMap = target;
        animT = 1;
      }
      kicker.textContent = "Verteilung · " + PROMPTS[st.prompt].label;
      promptEl.textContent = PROMPTS[st.prompt].text;
      readout.innerHTML = '<span><b>Survivors</b> ' + s.keep.length + ' / ' + ps.length + '</span><span><b>Entropie</b> ' + ent.toFixed(2) + ' bit</span><span><b>Sampled</b> ' + (st.sampled || "—") + '</span>';
      temp.value = st.temp; tempOut.textContent = Number(st.temp).toFixed(2);
      topp.value = st.topP; toppOut.textContent = Number(st.topP).toFixed(2);
      filter.value = st.filter;
      draw();
    }
    temp.addEventListener("input", function () { st.temp = parseFloat(temp.value) || 0.9; st.sampled = null; render(); });
    topp.addEventListener("input", function () { st.topP = parseFloat(topp.value) || 0.9; st.sampled = null; render(); });
    filter.addEventListener("change", function () { st.filter = filter.value; st.sampled = null; render(); });
    drawBtn.addEventListener("click", function () {
      var s = survivors(probsFor());
      var r = Math.random(), acc = 0, pick = s.keep[0];
      for (var i = 0; i < s.keep.length; i++) { acc += s.keep[i].q; if (r <= acc) { pick = s.keep[i]; break; } }
      st.sampled = pick.t;
      render();
    });
    resetBtn.addEventListener("click", function () { st.sampled = null; st.temp = 0.9; st.topP = 0.9; st.filter = "topp"; render(); });
    window.addEventListener("resize", function () { size = fitCanvas(canvas, canvas); draw(); });
    render();
    return {
      update: function (s) {
        if (s && s.prompt && PROMPTS[s.prompt]) st.prompt = s.prompt;
        if (s && typeof s.temp === "number") st.temp = s.temp;
        if (s && typeof s.topP === "number") st.topP = s.topP;
        if (s && s.filter) st.filter = s.filter;
        st.sampled = null;
        render();
      },
      resize: function () { size = fitCanvas(canvas, canvas); draw(); },
      destroy: function () { if (raf) cancelAnimationFrame(raf); }
    };
  }

  function demoTransformer(root, api) {
    root.innerHTML = '<div class="ls-tr"><div class="ls-canvas-wrap"><canvas class="ls-canvas ls-canvas--static"></canvas><canvas class="ls-canvas ls-canvas--dynamic"></canvas></div><div class="ls-tr-ui"></div></div>';
    var wrap = root.querySelector(".ls-canvas-wrap");
    var staticCanvas = root.querySelector(".ls-canvas--static");
    var canvas = root.querySelector(".ls-canvas--dynamic");
    var ui = root.querySelector(".ls-tr-ui");
    var C = api.colors();
    var TOKENS = ["the", "city", "capital", "France", "Lyon", "Paris"];
    var LAYERS = [
      [0.28, 0.21, 0.18, 0.14, 0.11, 0.08],
      [0.12, 0.26, 0.24, 0.18, 0.12, 0.08],
      [0.05, 0.10, 0.30, 0.25, 0.18, 0.12],
      [0.03, 0.04, 0.08, 0.18, 0.34, 0.33],
      [0.01, 0.02, 0.03, 0.06, 0.22, 0.66],
      [0.01, 0.01, 0.01, 0.02, 0.08, 0.87],
      [0.00, 0.00, 0.00, 0.01, 0.03, 0.96]
    ];
    var NAMES = ["Embedding", "Attn 1", "MLP 1", "Attn 2", "MLP 2", "Attn 3", "Output"];
    var BASE = [0.35, 0.5, 0.28, 0.62, 0.44, 0.3, 0.55, 0.4, 0.33, 0.48];
    var UPDATES = [
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0.18, 0.24, 0.12, 0.2, 0.16, 0.22, 0.1, 0.18, 0.2, 0.16],
      [0.12, 0.16, 0.22, 0.14, 0.18, 0.12, 0.2, 0.16, 0.14, 0.12],
      [0.1, 0.14, 0.1, 0.16, 0.12, 0.18, 0.14, 0.1, 0.14, 0.16],
      [0.08, 0.12, 0.16, 0.1, 0.14, 0.1, 0.12, 0.18, 0.1, 0.08]
    ];
    var st = { layer: 0, mode: "lens" };
    var cur = LAYERS[0].slice();
    var curRes = BASE.slice();
    var fromP = cur.slice(), toP = cur.slice();
    var fromR = curRes.slice(), toR = curRes.slice();
    var animT = 1, animDur = 520, animStart = 0;
    var activePos = 0, activeFrom = 0, activeTo = 0, activeT = 1, activeStart = 0;
    var size = null, raf = 0, last = 0;
    var uiChips = chipRow(ui, [
      { id: "residual", label: "Residual" },
      { id: "lens", label: "Logit-Linse" }
    ], st.mode, function (id) { st.mode = id; draw(); });
    var range = document.createElement("input");
    range.type = "range"; range.min = "0"; range.max = String(LAYERS.length - 1); range.step = "1"; range.value = "0";
    range.className = "ls-tr-range";
    range.setAttribute("aria-label", "Layer");
    range.addEventListener("input", function () { setLayer(parseInt(range.value, 10)); });
    ui.appendChild(range);

    function setLayer(l) {
      l = clamp(l, 0, LAYERS.length - 1);
      if (l === st.layer) return;
      fromP = cur.slice();
      fromR = curRes.slice();
      activeFrom = activePos;
      activeTo = l;
      activeT = 0;
      activeStart = performance.now();
      st.layer = l;
      toP = LAYERS[l].slice();
      var res = BASE.slice();
      for (var i = 1; i <= Math.min(l, UPDATES.length - 1); i++) {
        for (var j = 0; j < res.length; j++) res[j] += UPDATES[i][j];
      }
      toR = res;
      animT = 0;
      animStart = performance.now();
      range.value = String(l);
      draw();
    }
    function blockAt(x, y, w, h) {
      var top = 48, bh = 28, gap = 16;
      var bx = 24, bw = Math.min(150, w * 0.26);
      var idx = Math.floor((y - top) / (bh + gap));
      if (x < bx || x > bx + bw || idx < 0 || idx >= NAMES.length) return -1;
      var by = top + idx * (bh + gap);
      return (y >= by && y <= by + bh) ? idx : -1;
    }
    function draw() {
      if (!size) size = fitPair(wrap, staticCanvas, canvas);
      var w = size.w, h = size.h, sctx = size.a, ctx = size.b;
      sctx.clearRect(0, 0, w, h);
      ctx.clearRect(0, 0, w, h);
      var top = 48, bh = 28, gap = 16;
      var bx = 24, bw = Math.min(150, w * 0.26);
      var cx = bx + bw + 28;
      var rx = Math.max(cx + 110, w * 0.56);
      var rw = Math.max(150, w - rx - 24);
      sctx.strokeStyle = C.petrol;
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(bx + bw + 14, top + bh / 2);
      sctx.lineTo(bx + bw + 14, top + (NAMES.length - 1) * (bh + gap) + bh / 2);
      sctx.stroke();
      for (var i = 0; i < NAMES.length; i++) {
        var by = top + i * (bh + gap);
        sctx.fillStyle = C.paper;
        sctx.strokeStyle = C.line;
        sctx.lineWidth = 1;
        sctx.fillRect(bx, by, bw, bh);
        sctx.strokeRect(bx, by, bw, bh);
        sctx.fillStyle = C.ink;
        sctx.font = '600 11px "Open Sans", sans-serif';
        sctx.textAlign = "left";
        sctx.fillText(NAMES[i], bx + 9, by + 18);
        var v = BASE.slice();
        for (var u = 1; u <= Math.min(i, UPDATES.length - 1); u++) {
          for (var j = 0; j < v.length; j++) v[j] += UPDATES[u][j];
        }
        var maxV = Math.max.apply(null, v) * 1.15;
        for (var k = 0; k < v.length; k++) {
          var bwid = 3, bhh = Math.max(2, v[k] / maxV * 18);
          sctx.fillStyle = C.blue;
          sctx.globalAlpha = 0.45;
          sctx.fillRect(bx + bw + 18 + k * 5, by + bh - 5 - bhh, bwid, bhh);
          sctx.globalAlpha = 1;
        }
      }
      sctx.fillStyle = C.muted;
      sctx.font = '600 10px "Open Sans", sans-serif';
      sctx.textAlign = "left";
      sctx.fillText("Residual Stream · ein Vektor pro Token", bx, 28);
      sctx.fillText("Updates", bx + bw + 12, 28);
      if (st.mode === "lens") {
        sctx.fillText("Nächster Token · Logit-Linse", rx, 28);
        sctx.font = '10px "Open Sans", sans-serif';
        sctx.fillText("The capital of France is ___", rx, h - 28);
      } else {
        sctx.font = '10px "Open Sans", sans-serif';
        sctx.fillText("Die Balken zeigen den laufenden Vektor, nicht die Ausgabe.", rx, 60);
      }

      var activeY = top + activePos * (bh + gap);
      ctx.fillStyle = C.green;
      ctx.fillRect(bx, activeY, bw, bh);
      ctx.strokeStyle = C.green;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx, activeY, bw, bh);
      ctx.fillStyle = "#fff";
      ctx.font = '600 11px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(NAMES[st.layer], bx + 9, activeY + 18);
      ctx.beginPath();
      ctx.arc(bx + bw + 14, activeY + bh / 2, 4, 0, Math.PI * 2);
      ctx.fillStyle = C.green;
      ctx.fill();

      if (st.mode === "lens") {
        for (var t = 0; t < TOKENS.length; t++) {
          var ry = 52 + t * 38;
          var p = cur[t];
          ctx.fillStyle = C.paper2;
          ctx.fillRect(rx, ry, rw, 18);
          ctx.fillStyle = t === 5 ? C.green : (t === 4 ? C.gold : C.sky);
          ctx.globalAlpha = 0.85;
          ctx.fillRect(rx, ry, rw * p, 18);
          ctx.globalAlpha = 1;
          ctx.fillStyle = C.ink;
          ctx.font = '600 11px "Open Sans", sans-serif';
          ctx.textAlign = "left";
          ctx.fillText(TOKENS[t], rx, ry - 4);
          ctx.textAlign = "right";
          ctx.fillText(Math.round(p * 100) + "%", rx + rw, ry - 4);
          if (p > 0.5) {
            ctx.strokeStyle = C.green;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(rx - 1, ry - 1, rw + 2, 20);
          }
        }
      }
      ctx.fillStyle = C.muted;
      ctx.font = '10px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("Layer " + st.layer + " / " + (LAYERS.length - 1) + " · " + NAMES[st.layer], bx, h - 22);
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      var changed = false;
      if (animT < 1) {
        animT = clamp((now - animStart) / animDur, 0, 1);
        var e = ease(animT);
        for (var i = 0; i < cur.length; i++) {
          cur[i] = lerp(fromP[i], toP[i], e);
          curRes[i] = lerp(fromR[i], toR[i], e);
        }
        changed = true;
      }
      if (activeT < 1) {
        activeT = clamp((now - activeStart) / 300, 0, 1);
        activePos = lerp(activeFrom, activeTo, ease(activeT));
        changed = true;
      }
      if (changed) draw();
    }
    function onClick(e) {
      var r = canvas.getBoundingClientRect();
      var idx = blockAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      if (idx >= 0) setLayer(idx);
    }
    function resize() { size = fitPair(wrap, staticCanvas, canvas); draw(); }
    canvas.addEventListener("click", onClick);
    window.addEventListener("resize", resize);
    uiChips = uiChips;
    resize();
    raf = requestAnimationFrame(loop);
    return {
      update: function (s) {
        if (s && typeof s.layer === "number") setLayer(s.layer);
        if (s && s.mode) st.mode = s.mode;
        ui.querySelectorAll(".ls-chips .ls-chip").forEach(function (b, i) {
          b.classList.toggle("is-on", ["residual", "lens"][i] === st.mode);
        });
        draw();
      },
      resize: resize,
      destroy: function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
      }
    };
  }
  function demoSpaceMorph(root, api) {
    root.innerHTML = '<iframe class="ls-iframe" src="spacemorph_demo.html" title="Space Morph: das MLP biegt den Raum"></iframe>';
    return {
      update: function () {},
      resize: function () {},
      destroy: function () {}
    };
  }
  function demoHyper(root, api) {
    root.innerHTML = '<div class="ls-hyper"><canvas class="ls-canvas"></canvas><div class="ls-hyper-ui"></div></div>';
    var canvas = root.querySelector(".ls-canvas");
    var ui = root.querySelector(".ls-hyper-ui");
    var C = api.colors();
    var N = 22, EXT = 1.35;
    var st = { mode: "2d", c: 0, yaw: 0.7, pitch: 0.92, zoom: 1.05, ball: { a: -0.8, b: 0.75 }, trail: [] };
    var mix = 0, targetMix = 0;
    var size = null, raf = 0, last = 0, dragging = false, lx = 0, ly = 0;
    var training = false;
    var uiChips = chipRow(ui, [
      { id: "2d", label: "2D" },
      { id: "3d", label: "3D" },
      { id: "4d", label: "4D" }
    ], st.mode, function (id) { setMode(id); });
    var cWrap = document.createElement("label");
    cWrap.className = "ls-range ls-range--hyper";
    cWrap.innerHTML = 'c <input type="range" min="0" max="1" step="0.01" value="0"><output>0.00</output>';
    var cRange = cWrap.querySelector("input");
    var cOut = cWrap.querySelector("output");
    cRange.addEventListener("input", function () {
      st.c = parseFloat(cRange.value) || 0;
      cOut.textContent = st.c.toFixed(2);
      draw();
    });
    ui.appendChild(cWrap);
    var trainBtn = document.createElement("button");
    trainBtn.type = "button";
    trainBtn.className = "ls-btn ls-btn--primary ls-btn--tiny";
    trainBtn.textContent = "Trainieren →";
    trainBtn.addEventListener("click", function () { training = true; st.trail = []; });
    ui.appendChild(trainBtn);
    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "ls-btn ls-btn--ghost ls-btn--tiny";
    resetBtn.textContent = "Reset";
    resetBtn.addEventListener("click", function () {
      training = false;
      st.ball = { a: -0.8, b: 0.75 };
      st.trail = [];
      st.c = 0;
      cRange.value = "0";
      cOut.textContent = "0.00";
      draw();
    });
    ui.appendChild(resetBtn);

    function loss(a, b, c) {
      var r2 = a * a + b * b;
      return 0.55 * (r2 - 1) * (r2 - 1) + 0.18 * (a - b) * (a - b) + 0.55 * c * c + 0.08 * Math.sin(2.2 * a) * Math.sin(2.2 * b);
    }
    function setMode(m) {
      st.mode = m;
      targetMix = m === "2d" ? 0 : 1;
      ui.querySelectorAll(".ls-chip").forEach(function (b, i) {
        b.classList.toggle("is-on", ["2d", "3d", "4d"][i] === m);
      });
      cWrap.style.display = m === "4d" ? "flex" : "none";
      if (m !== "4d") { st.c = 0; cRange.value = "0"; cOut.textContent = "0.00"; }
      draw();
    }
    function hexRgb(h) {
      h = h.replace("#", "");
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    function mixColor(c1, c2, t) {
      var a = hexRgb(c1), b = hexRgb(c2);
      return "rgb(" + Math.round(lerp(a[0], b[0], t)) + "," + Math.round(lerp(a[1], b[1], t)) + "," + Math.round(lerp(a[2], b[2], t)) + ")";
    }
    function lossColor(v) {
      var low = C.green, mid = C.gold, high = C.lilac;
      if (v < 0.5) return mixColor(low, mid, v / 0.5);
      return mixColor(mid, high, (v - 0.5) / 0.5);
    }
    function project(x, y, z, w, h) {
      var m = ease(clamp(mix, 0, 1));
      var yaw = st.yaw;
      var pitch = st.pitch * m;
      var x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
      var y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
      var z1 = z * m * 0.9;
      var y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch);
      var z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch);
      var s = Math.min(w, h) * 0.30 * st.zoom / (1 + z2 * 0.25);
      return { X: w * 0.5 + x1 * s, Y: h * 0.54 - y2 * s, Z: z2, S: s };
    }
    function heightAt(a, b) { return loss(a, b, st.c); }
    function draw() {
      if (!size) size = fitCanvas(canvas, canvas);
      var w = size.w, h = size.h, ctx = size.ctx;
      ctx.clearRect(0, 0, w, h);

      var maxLoss = 0;
      var i, j;
      for (i = 0; i <= N; i++) for (j = 0; j <= N; j++) {
        var v0 = heightAt(-EXT + 2 * EXT * i / N, -EXT + 2 * EXT * j / N);
        if (v0 > maxLoss) maxLoss = v0;
      }
      maxLoss = maxLoss || 1;
      var cells = [];
      for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
          var a0 = -EXT + 2 * EXT * i / N, a1 = -EXT + 2 * EXT * (i + 1) / N;
          var b0 = -EXT + 2 * EXT * j / N, b1 = -EXT + 2 * EXT * (j + 1) / N;
          var z00 = heightAt(a0, b0) / maxLoss, z10 = heightAt(a1, b0) / maxLoss;
          var z11 = heightAt(a1, b1) / maxLoss, z01 = heightAt(a0, b1) / maxLoss;
          var p00 = project(a0, b0, z00, w, h), p10 = project(a1, b0, z10, w, h);
          var p11 = project(a1, b1, z11, w, h), p01 = project(a0, b1, z01, w, h);
          var zAvg = (z00 + z10 + z11 + z01) / 4;
          var cMix = st.mode === "4d" ? 0.25 + 0.35 * st.c : 0;
          cells.push({ pts: [p00, p10, p11, p01], z: zAvg, col: lossColor(zAvg), cMix: cMix });
        }
      }
      cells.sort(function (A, B) { return A.z - B.z; });
      cells.forEach(function (cell) {
        var p = cell.pts;
        ctx.beginPath();
        ctx.moveTo(p[0].X, p[0].Y);
        ctx.lineTo(p[1].X, p[1].Y);
        ctx.lineTo(p[2].X, p[2].Y);
        ctx.lineTo(p[3].X, p[3].Y);
        ctx.closePath();
        ctx.fillStyle = cell.cMix ? mixColor(cell.col, C.blue, cell.cMix) : cell.col;
        ctx.globalAlpha = 0.78;
        ctx.fill();
        ctx.globalAlpha = 0.16;
        ctx.strokeStyle = C.paper;
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      if (mix < 0.35) {
        ctx.strokeStyle = C.petrol;
        ctx.globalAlpha = (1 - mix / 0.35) * 0.55;
        ctx.lineWidth = 1;
        for (i = 0; i < N; i++) {
          ctx.beginPath();
          for (j = 0; j <= N; j++) {
            var pp = project(-EXT + 2 * EXT * i / N, -EXT + 2 * EXT * j / N, heightAt(-EXT + 2 * EXT * i / N, -EXT + 2 * EXT * j / N) / maxLoss, w, h);
            if (j === 0) ctx.moveTo(pp.X, pp.Y); else ctx.lineTo(pp.X, pp.Y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      var bz = heightAt(st.ball.a, st.ball.b) / maxLoss;
      var bp = project(st.ball.a, st.ball.b, bz, w, h);
      var floor = project(st.ball.a, st.ball.b, 0, w, h);
      ctx.strokeStyle = C.petrol;
      ctx.globalAlpha = 0.35;
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(bp.X, bp.Y); ctx.lineTo(floor.X, floor.Y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (st.trail.length > 1) {
        ctx.beginPath();
        st.trail.forEach(function (t, idx) {
          var tp = project(t.a, t.b, heightAt(t.a, t.b) / maxLoss, w, h);
          if (idx === 0) ctx.moveTo(tp.X, tp.Y); else ctx.lineTo(tp.X, tp.Y);
        });
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.7;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(bp.X, bp.Y, 6, 0, Math.PI * 2);
      ctx.fillStyle = C.paper;
      ctx.fill();
      ctx.strokeStyle = C.green;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bp.X - 2, bp.Y - 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = C.green;
      ctx.fill();

      ctx.fillStyle = C.muted;
      ctx.font = '600 10px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("Loss-Landschaft · a, b" + (st.mode === "4d" ? " · c = " + st.c.toFixed(2) : ""), 24, 26);
      ctx.textAlign = "right";
      ctx.fillText(st.mode === "4d" ? "4D-Schnitt: Farbe = c" : (st.mode === "2d" ? "2D · Draufsicht" : "3D · Fläche"), w - 24, 26);
      if (st.mode === "4d") {
        var ax = w - 56, ay = h - 70;
        ctx.strokeStyle = C.petrol;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 70); ctx.stroke();
        ctx.beginPath(); ctx.arc(ax, ay - 70 * st.c, 5, 0, Math.PI * 2);
        ctx.fillStyle = C.blue; ctx.fill();
        ctx.fillStyle = C.muted;
        ctx.font = '600 10px "Open Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("c", ax, ay + 14);
      }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      if (Math.abs(mix - targetMix) > 0.002) {
        mix += (targetMix - mix) * 0.12;
        draw();
      }
      if (training) {
        var e = 0.008;
        var ga = (loss(st.ball.a + e, st.ball.b, st.c) - loss(st.ball.a - e, st.ball.b, st.c)) / (2 * e);
        var gb = (loss(st.ball.a, st.ball.b + e, st.c) - loss(st.ball.a, st.ball.b - e, st.c)) / (2 * e);
        st.ball.a -= 0.045 * ga;
        st.ball.b -= 0.045 * gb;
        if (st.trail.length === 0 || Math.hypot(st.ball.a - st.trail[st.trail.length - 1].a, st.ball.b - st.trail[st.trail.length - 1].b) > 0.03) {
          st.trail.push({ a: st.ball.a, b: st.ball.b });
          if (st.trail.length > 70) st.trail.shift();
        }
        if (Math.hypot(ga, gb) < 0.012) training = false;
        draw();
      }
    }
    function onDown(e) {
      dragging = true;
      lx = e.clientX; ly = e.clientY;
      canvas.style.cursor = "grabbing";
    }
    function onMove(e) {
      if (!dragging) return;
      st.yaw += (e.clientX - lx) * 0.008;
      st.pitch = clamp(st.pitch + (e.clientY - ly) * 0.006, 0.15, 1.35);
      lx = e.clientX; ly = e.clientY;
      draw();
    }
    function onUp() { dragging = false; canvas.style.cursor = "grab"; }
    function onWheel(e) {
      e.preventDefault();
      st.zoom = clamp(st.zoom * (e.deltaY > 0 ? 0.94 : 1.06), 0.5, 2.2);
      draw();
    }
    function onClick(e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var best = null, bd = 30;
      for (var a = -EXT; a <= EXT; a += 0.12) {
        for (var b = -EXT; b <= EXT; b += 0.12) {
          var p = project(a, b, heightAt(a, b) / 1.5, r.width, r.height);
          var d = Math.hypot(p.X - x, p.Y - y);
          if (d < bd) { bd = d; best = { a: a, b: b }; }
        }
      }
      if (best) { st.ball = best; st.trail = []; draw(); }
    }
    function resize() { size = fitCanvas(canvas, canvas); draw(); }
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("click", onClick);
    window.addEventListener("resize", resize);
    canvas.style.cursor = "grab";
    uiChips = uiChips;
    cWrap.style.display = "none";
    resize();
    raf = requestAnimationFrame(loop);
    return {
      update: function (s) {
        if (s && s.mode) setMode(s.mode);
        if (s && typeof s.c === "number") { st.c = s.c; cRange.value = String(s.c); cOut.textContent = s.c.toFixed(2); }
        draw();
      },
      resize: resize,
      destroy: function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("resize", resize);
      }
    };
  }

  function demoHistory(root, api) {
    var POINTS = [
      {
        date: "ca. 18.000 v. Chr.",
        name: "Ishango-Knochen",
        img: "../ishango.jpg",
        alt: "Der Ishango-Knochen mit gruppierten Kerben",
        cap: "Ishango-Knochen. Bild: Ben2, <a href=\"https://commons.wikimedia.org/wiki/File:Os_d%27Ishango_IRSNB.JPG\" rel=\"noopener\">CC BY-SA 3.0</a>.",
        note: "Kerben speichern Zahlen außerhalb des Kopfes. Die Gruppen sind ein Hinweis, kein entschlüsselter Text."
      },
      {
        date: "ca. 205–100 v. Chr.",
        name: "Antikythera",
        img: "../antikythera.jpg",
        alt: "Fragmente des Antikythera-Mechanismus",
        cap: "Fragmente des Antikythera-Mechanismus. Bild: Therese Clutario, <a href=\"https://commons.wikimedia.org/wiki/File:Fragments_of_the_Antikythera_Mechanism.jpg\" rel=\"noopener\">CC BY 2.0</a>.",
        note: "Zahnräder bilden den Lauf von Himmelskörpern nach. Rechnen wird ein Mechanismus."
      },
      {
        date: "1833–1843",
        name: "Babbage & Ada",
        img: "../babbage.jpg",
        alt: "Babbages Analytical Engine",
        cap: "Babbages Analytical Engine. Bild: John Cummings, <a href=\"https://commons.wikimedia.org/wiki/File:Babbages_Analytical_Engine,_1834-1871._(9660574685).jpg\" rel=\"noopener\">CC BY-SA 2.0</a>.",
        note: "Die Analytical Engine trennt Rechenwerk und Anweisung. Ada Lovelace beschreibt, was ein Programm sein könnte."
      }
    ];
    root.innerHTML = '<div class="ls-hist"><div class="ls-hist-track"></div><div class="ls-hist-card"><figure><img alt=""><figcaption></figcaption></figure><div class="ls-hist-meta"><span class="ls-hist-date"></span><b class="ls-hist-name"></b><p class="ls-hist-note"></p></div></div></div>';
    var track = root.querySelector(".ls-hist-track");
    var img = root.querySelector("img");
    var cap = root.querySelector("figcaption");
    var date = root.querySelector(".ls-hist-date");
    var name = root.querySelector(".ls-hist-name");
    var note = root.querySelector(".ls-hist-note");
    track.innerHTML = POINTS.map(function (p, i) {
      return '<button type="button" class="ls-hist-node" data-hist="' + i + '"><span>' + api.esc(p.date) + '</span><b>' + api.esc(p.name) + '</b></button>';
    }).join("");
    var nodes = track.querySelectorAll("[data-hist]");
    var current = 0;
    function render(i) {
      current = Math.max(0, Math.min(POINTS.length - 1, i));
      var p = POINTS[current];
      nodes.forEach(function (b) { b.classList.toggle("is-on", parseInt(b.getAttribute("data-hist"), 10) === current); });
      img.src = p.img;
      img.alt = p.alt;
      cap.innerHTML = p.cap;
      date.textContent = p.date;
      name.textContent = p.name;
      note.textContent = p.note;
    }
    nodes.forEach(function (b) {
      b.addEventListener("click", function () { api.goStep(parseInt(b.getAttribute("data-hist"), 10)); });
    });
    render(0);
    return {
      update: function (s) { render(s && typeof s.history === "number" ? s.history : 0); },
      resize: function () {},
      destroy: function () { root.innerHTML = ""; }
    };
  }

  function demoActivation(root, api) {
    var C = api.colors();
    var st = { fn: "relu" };
    root.innerHTML =
      '<div class="ls-act">' +
        '<div class="ls-act-plot"><canvas class="ls-canvas"></canvas></div>' +
        '<div class="ls-act-chips">' +
          '<button type="button" class="ls-chip is-on" data-fn="relu">ReLU</button>' +
          '<button type="button" class="ls-chip" data-fn="tanh">tanh</button>' +
          '<button type="button" class="ls-chip" data-fn="sigmoid">sigmoid</button>' +
          '<button type="button" class="ls-chip" data-fn="gelu">GELU</button>' +
        '</div>' +
        '<div class="ls-act-readout"><span>Form <b data-fn-name>ReLU</b></span><span>Werte <b data-fn-range>0 … ∞</b></span><span><b data-fn-shape>harter Knick</b></span></div>' +
      '</div>';
    var canvas = root.querySelector("canvas");
    var chips = root.querySelectorAll("[data-fn]");
    var nameEl = root.querySelector("[data-fn-name]");
    var rangeEl = root.querySelector("[data-fn-range]");
    var shapeEl = root.querySelector("[data-fn-shape]");
    function fn(name, x) {
      if (name === "relu") return Math.max(0, x);
      if (name === "tanh") return Math.tanh(x);
      if (name === "sigmoid") return 1 / (1 + Math.exp(-x));
      return 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x)));
    }
    var META = {
      relu: ["ReLU", "0 … ∞", "harter Knick"],
      tanh: ["tanh", "−1 … 1", "weiche S-Kurve"],
      sigmoid: ["sigmoid", "0 … 1", "weiche S-Kurve"],
      gelu: ["GELU", "≈ −0,17 … ∞", "glatter Durchlass"]
    };
    function draw() {
      var f = api.fit(canvas, canvas.parentNode);
      var w = f.w, h = f.h, ctx = f.ctx;
      var pad = 28;
      var x0 = pad, x1 = w - pad, y0 = h - pad, y1 = pad;
      var X0 = -4, X1 = 4, Y0 = -1.5, Y1 = 2.5;
      function px(x) { return x0 + (x - X0) / (X1 - X0) * (x1 - x0); }
      function py(y) { return y0 - (y - Y0) / (Y1 - Y0) * (y0 - y1); }
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      for (var gx = -4; gx <= 4; gx++) {
        ctx.beginPath(); ctx.moveTo(px(gx), y0); ctx.lineTo(px(gx), y1); ctx.stroke();
      }
      for (var gy = -1; gy <= 2; gy++) {
        ctx.beginPath(); ctx.moveTo(x0, py(gy)); ctx.lineTo(x1, py(gy)); ctx.stroke();
      }
      ctx.strokeStyle = C.petrol;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, py(0)); ctx.lineTo(x1, py(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(0), y0); ctx.lineTo(px(0), y1); ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.font = '600 10px "Open Sans", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("x", x1 - 8, py(0) + 14);
      ctx.textAlign = "center";
      ctx.fillText("f(x)", px(0) + 18, y1 + 6);
      ctx.strokeStyle = C.green;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var i = 0; i <= 180; i++) {
        var x = X0 + (X1 - X0) * i / 180;
        var y = Math.max(Y0, Math.min(Y1, fn(st.fn, x)));
        if (i === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
      }
      ctx.stroke();
      ctx.fillStyle = C.ink;
      ctx.font = '700 12px "Barlow", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(META[st.fn][0], x1 - 4, y1 + 14);
    }
    function setFn(name) {
      if (!META[name]) return;
      st.fn = name;
      chips.forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-fn") === name); });
      nameEl.textContent = META[name][0];
      rangeEl.textContent = META[name][1];
      shapeEl.textContent = META[name][2];
      draw();
    }
    chips.forEach(function (b) {
      b.addEventListener("click", function () { setFn(b.getAttribute("data-fn")); });
    });
    return {
      update: function (s) { if (s && s.fn) setFn(s.fn); },
      resize: draw,
      destroy: function () { root.innerHTML = ""; }
    };
  }

  var CANVAS_DEMOS = { attention: 1, embedding: 1, transformer: 1, convolution: 1, sampling: 1, hyper: 1, activation: 1 };
  var INTERNAL_MORPH = { embedding: 1, hyper: 1, spacemorph: 1 };
  var FLOW_ON_STEP = {};
  var ELEMENT_ANIM = { attention: 1, transformer: 1, convolution: 1, sampling: 1, activation: 1 };
  var DEMOS = {
    attention: demoAttention,
    embedding: demoEmbedding,
    transformer: demoTransformer,
    convolution: demoConvolution,
    sampling: demoSampling,
    hyper: demoHyper,
    activation: demoActivation,
    history: demoHistory,
    spacemorph: demoSpaceMorph
  };


  function filterDays(days, track) {
    return (days || []).filter(function (d) {
      return !track || track === "all" || d.track === track;
    });
  }
  function normalizePrefs(raw) {
    raw = raw || {};
    var depths = ["short", "standard", "deep"];
    return {
      track: typeof raw.track === "string" && raw.track ? raw.track : "all",
      depth: depths.indexOf(raw.depth) >= 0 ? raw.depth : "standard",
      font: normalizeFont(raw.font),
      day: Math.max(0, parseInt(raw.day, 10) || 0),
      step: Math.max(0, parseInt(raw.step, 10) || 0)
    };
  }
  var SCENE_TYPES = ["rect", "circle", "point", "line", "arc", "label", "bar", "image", "mesh"];
  function sceneValidate(scene) {
    if (!scene || !Array.isArray(scene.primitives)) throw new Error("scene.primitives must be an array");
    var seen = {};
    scene.primitives.forEach(function (p) {
      if (!p || typeof p.id !== "string" || !p.id) throw new Error("primitive id required");
      if (seen[p.id]) throw new Error("duplicate primitive id: " + p.id);
      seen[p.id] = 1;
      if (SCENE_TYPES.indexOf(p.type) < 0) throw new Error("unknown primitive type: " + p.type);
    });
    return true;
  }
  function sceneDiff(prev, next) {
    var p = (prev && prev.primitives) || [];
    var n = (next && next.primitives) || [];
    var pm = {}, nm = {};
    p.forEach(function (x) { pm[x.id] = x; });
    n.forEach(function (x) { nm[x.id] = x; });
    var persistent = [], exit = [], enter = [];
    Object.keys(pm).forEach(function (id) {
      if (nm[id]) persistent.push({ id: id, prev: pm[id], next: nm[id] });
      else exit.push(pm[id]);
    });
    Object.keys(nm).forEach(function (id) { if (!pm[id]) enter.push(nm[id]); });
    return {
      persistent: persistent,
      exit: exit,
      enter: enter,
      camera: { prev: (prev && prev.camera) || null, next: (next && next.camera) || null }
    };
  }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function lerpFields(a, b, t) {
    if (isNum(a) && isNum(b)) return lerp(a, b, t);
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
      return a.map(function (v, i) { return lerpFields(v, b[i], t); });
    }
    if (a && b && typeof a === "object" && typeof b === "object") {
      var o = {};
      Object.keys(b).forEach(function (k) { o[k] = lerpFields(a[k], b[k], t); });
      return o;
    }
    return t < 0.5 ? a : b;
  }
  function sceneInterpolate(prev, next, t) {
    var e = ease(clamp(t, 0, 1));
    var d = sceneDiff(prev, next);
    var out = [];
    d.persistent.forEach(function (p) { out.push(lerpFields(p.prev, p.next, e)); });
    if (e < 0.5) {
      d.exit.forEach(function (x) {
        out.push(lerpFields(x, Object.assign({}, x, { opacity: 0 }), e * 2));
      });
    } else {
      d.enter.forEach(function (x) {
        out.push(lerpFields(Object.assign({}, x, { opacity: 0 }), x, (e - 0.5) * 2));
      });
    }
    return {
      camera: lerpFields(d.camera.prev || {}, d.camera.next || {}, e),
      primitives: out
    };
  }
  function sceneRender(ctx, scene, opts) {
    opts = opts || {};
    (scene.primitives || []).forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = p.opacity == null ? 1 : p.opacity;
      if (p.type === "rect") {
        ctx.fillStyle = p.fill || "transparent";
        if (p.fill) ctx.fillRect(p.x, p.y, p.w, p.h);
        if (p.stroke) {
          ctx.strokeStyle = p.stroke;
          ctx.lineWidth = p.lineWidth || 1;
          ctx.strokeRect(p.x, p.y, p.w, p.h);
        }
      } else if (p.type === "circle" || p.type === "point") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r || 4, 0, Math.PI * 2);
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.lineWidth || 1; ctx.stroke(); }
      } else if (p.type === "line") {
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y1);
        ctx.lineTo(p.x2, p.y2);
        ctx.strokeStyle = p.stroke || "#000";
        ctx.lineWidth = p.lineWidth || 1;
        ctx.stroke();
      } else if (p.type === "arc") {
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y1);
        ctx.quadraticCurveTo(p.cx, p.cy, p.x2, p.y2);
        ctx.strokeStyle = p.stroke || "#000";
        ctx.lineWidth = p.lineWidth || 1;
        ctx.stroke();
      } else if (p.type === "label") {
        ctx.fillStyle = p.fill || "#000";
        ctx.font = p.font || '600 12px "Open Sans", sans-serif';
        ctx.textAlign = p.align || "left";
        ctx.textBaseline = p.baseline || "alphabetic";
        ctx.fillText(p.text || "", p.x, p.y);
      } else if (p.type === "bar") {
        ctx.fillStyle = p.track || "rgba(0,75,111,.07)";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = p.fill || "#63a44b";
        ctx.fillRect(p.x, p.y, p.w * clamp(p.value || 0, 0, 1), p.h);
      } else if (p.type === "image") {
        if (p.image) ctx.drawImage(p.image, p.x, p.y, p.w, p.h);
      } else if (p.type === "mesh") {
        var pts = p.vertices || [];
        if (pts.length) {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
          if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
          if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.lineWidth || 1; ctx.stroke(); }
        }
      }
      ctx.restore();
    });
  }
  function sceneFromCanvas(canvas) {
    return {
      camera: null,
      primitives: [{
        id: "canvas", type: "image", x: 0, y: 0,
        w: canvas.width, h: canvas.height, image: canvas, opacity: 1
      }]
    };
  }
  var DEMO_META = {};
  DEMO_META.attention = { tier: 1, label: "Attention", staticLayer: false };
  DEMO_META.embedding = { tier: 2, label: "Embedding", staticLayer: false };
  DEMO_META.transformer = { tier: 2, label: "Transformer", staticLayer: true };
  DEMO_META.convolution = { tier: 2, label: "Convolution", staticLayer: true };
  DEMO_META.sampling = { tier: 1, label: "Sampling", staticLayer: false };
  DEMO_META.hyper = { tier: 2, label: "Hyperparameter", staticLayer: false };
  DEMO_META.activation = { tier: 1, label: "Aktivierung", staticLayer: false };
  DEMO_META.history = { tier: 1, label: "Geschichte", staticLayer: false };
  DEMO_META.spacemorph = { tier: 0, label: "Space Morph", staticLayer: false, iframe: true };
  function defineDemo(name, factory, meta) {
    DEMOS[name] = factory;
    DEMO_META[name] = meta || {};
  }
  LS.version = "2.0";
  LS.lang = function () { return LANG; };
  LS.t = t;
  LS.motion = { step: 180, day: 180, camera: 240, text: 70, enter: 160, exit: 120, stagger: 40, substep: 300, subStagger: 24, scene: 280, speed: 1 };
  LS.motion.scale = function (ms) { return Math.max(40, ms / (LS.motion.speed || 1)); };
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hexMix(a, b, t) {
    function rgb(h) { h = String(h).replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var A = rgb(a), B = rgb(b);
    return "rgb(" + Math.round(A[0] + (B[0] - A[0]) * t) + "," + Math.round(A[1] + (B[1] - A[1]) * t) + "," + Math.round(A[2] + (B[2] - A[2]) * t) + ")";
  }
  function noteDemoNavigation(dir) {
    if (dir > 0) { demoStepDepth++; lastNav = "demo-next"; }
    else { if (demoStepDepth > 0) demoStepDepth--; lastNav = "demo-prev"; }
    rememberDemoDepth();
    updateBottomNav();
  }
  function arrowKey(e, next, prev) {
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return false;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
      var advanced = !!next();
      if (advanced) noteDemoNavigation(1);
      return advanced;
    }
    if (e.key === "ArrowLeft" || e.key === "PageUp") {
      var receded = !!prev();
      if (receded) noteDemoNavigation(-1);
      return receded;
    }
    return false;
  }
  LS.util = {
    clamp: clamp, lerp: lerp, ease: ease, smoothstep: smoothstep, hexMix: hexMix, arrowKey: arrowKey, normSpace: normSpace,
    normalizeFont: normalizeFont, fontLevels: FONT_LEVELS, fontMin: FONT_MIN, fontMax: FONT_MAX,
    filterDays: filterDays, normalizePrefs: normalizePrefs
  };
  LS.scene = {
    types: SCENE_TYPES, validate: sceneValidate, diff: sceneDiff,
    interpolate: sceneInterpolate, render: sceneRender, fromCanvas: sceneFromCanvas
  };
  LS.defineDemo = defineDemo;
  LS.getDemoMeta = function (name) { return DEMO_META[name] || {}; };
  LS.prefs = { normalize: normalizePrefs, key: KEY };
  LS.text = {
    maxSentences: MAX_TEASER_SENTENCES,
    key: TEXT_KEY,
    splitSentences: splitSentences,
    teaser: teaserParts,
    compose: composeText,
    groupsFor: function (step, day, base) { return buildQuestionGroups(step || activeView(), day || activeDay(), base || activeStep()); },
    countQuestions: countQuestions,
    mergeGroups: mergeQuestionGroups,
    current: currentTextDoc,
    viewKey: textStepKey,
    overlay: function (lang) { return textOverlay[lang || LANG] || {}; },
    setOverlay: function (obj, lang) { textOverlay[lang || LANG] = obj || {}; persistTextOverlay(); },
    exportData: exportTextData,
    importData: importTextData,
    layout: function () { return cloneData(layoutOverlay); },
    toggleEdit: toggleEdit
  };
  LS.layout = {
    entries: function () { return visibleEntries(activeDay()).slice(); },
    visible: function () { return visibleSteps(activeDay()).map(function (s) { return s && s.title; }); },
    move: function (entry, dir) { runLayoutChange(function (day) { moveEntry(day, entry, dir); }); },
    hide: function (entry) { runLayoutChange(function (day) { hideEntry(day, entry); }); },
    show: function (entry) { runLayoutChange(function (day) { showEntry(day, entry); }); },
    promote: function (step) { runLayoutChange(function (day) { promoteStep(day, step); }); },
    unpromote: function (step) { runLayoutChange(function (day) { unpromoteStep(day, step); }); },
    reset: function () { runLayoutChange(function (day) { resetLayout(day); }); },
    read: function () { return cloneData(layoutOverlay); }
  };

  // Detect whether the lesson is rendered inside the WordPress blog proxy.
  LS.isProxied = function () {
    if (typeof window === "undefined") return false;
    if (window.__ASANAI_EOY_PROXY__) return true;
    var loc = window.location;
    return /asanai_blog_proxy/.test(loc.pathname) || /(^|[?&])eoy\//.test(loc.search || "");
  };

  // Resolve a lesson-relative asset. When the lesson is rendered through the
  // WordPress proxy, the document URL is the proxy endpoint, so relative URLs
  // would point at the wrong place; route them back through the proxy.
  LS.asset = function (name) {
    var raw = String(name == null ? "" : name);
    if (!raw || !LS.isProxied() || !isRelativeAsset(raw)) return name;
    if (window.__ASANAI_EOY_PROXY__) {
      try {
        var cfg = window.__ASANAI_EOY_PROXY__;
        var resolved = new URL(raw, "http://proxy.local/" + (cfg.dir || "eoy/"));
        return cfg.base + "?" + resolved.pathname.replace(/^\/+/, "") + resolved.search + resolved.hash;
      } catch (e) {}
    }
    var clean = raw.replace(/^\.?\//, "");
    return window.location.pathname + "?eoy/" + clean;
  };

  function isRelativeAsset(value) {
    if (!value) return false;
    var v = String(value).trim();
    // Ignore absolute URLs, protocol-relative URLs, fragments and root-relative
    // paths (the proxy result is root-relative and must not be rewritten again).
    return !/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(v);
  }

  function fixAssetSrcset(el) {
    var value = el.getAttribute("srcset");
    if (!value) return;
    var next = value.split(",").map(function (part) {
      var bits = part.trim().split(/\s+/);
      if (bits[0] && isRelativeAsset(bits[0])) bits[0] = LS.asset(bits[0]);
      return bits.join(" ");
    }).join(", ");
    if (next !== value) el.setAttribute("srcset", next);
  }

  function fixAssetStyle(el) {
    var value = el.getAttribute("style");
    if (!value || value.indexOf("url(") === -1) return;
    var next = value.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, function (match, quote, url) {
      return isRelativeAsset(url) ? "url(" + quote + LS.asset(url) + quote + ")" : match;
    });
    if (next !== value) el.setAttribute("style", next);
  }

  function fixAssetElement(el) {
    if (!el || el.nodeType !== 1) return;
    ["src", "href", "poster"].forEach(function (attr) {
      var value = el.getAttribute(attr);
      if (value && isRelativeAsset(value)) el.setAttribute(attr, LS.asset(value));
    });
    if (el.hasAttribute("srcset")) fixAssetSrcset(el);
    fixAssetStyle(el);
  }

  function fixAssetSubtree(node) {
    if (!node) return;
    if (node.nodeType === 1) fixAssetElement(node);
    if (node.querySelectorAll) {
      Array.prototype.forEach.call(node.querySelectorAll("[src],[href],[poster],[srcset],[style]"), fixAssetElement);
    }
  }

  function installAssetRewriter(el) {
    if (!LS.isProxied() || !el || el.__lsAssetObserver) return;
    fixAssetSubtree(el);
    // Watch for newly inserted demo content only. Do not observe attribute
    // changes: rewriting those would feed the observer again.
    el.__lsAssetObserver = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        Array.prototype.forEach.call(mutation.addedNodes, fixAssetSubtree);
      });
    });
    el.__lsAssetObserver.observe(el, { subtree: true, childList: true });
  }

  // Bullet-proof lesson navigation. Rendered from learnsys.js (which is
  // loaded in both direct and proxied pages) with runtime styles, so a proxy
  // that strips <style>/style="" cannot move it.
  function topLayer(btn, show) {
    try {
      if (!btn || typeof btn.showPopover !== "function") return;
      var open = btn.matches && btn.matches(":popover-open");
      if (show && !open) btn.showPopover();
      else if (!show && open) btn.hidePopover();
    } catch (e) {}
  }

  function installLessonNav() {
    if (window.__ASANAI_EOY_EMBED__ || window.__lsQuickNavInstalled || !document.body) return;
    window.__lsQuickNavInstalled = true;

    function mk(id, side, label) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = id;
      b.textContent = label;
      var st = b.style;
      st.setProperty("position", "fixed", "important");
      st.setProperty("bottom", "14px", "important");
      st.setProperty(side, "14px", "important");
      st.setProperty("top", "auto", "important");
      st.setProperty("margin", "0", "important");
      st.setProperty("z-index", "2147483000", "important");
      try { b.setAttribute("popover", "manual"); } catch (e) {}
      st.setProperty("min-width", "120px", "important");
      st.setProperty("min-height", "44px", "important");
      st.setProperty("padding", "0 16px", "important");
      st.setProperty("align-items", "center", "important");
      st.setProperty("justify-content", "center", "important");
      st.setProperty("text-align", "center", "important");
      st.setProperty("display", "none", "important");
      document.body.appendChild(b);
      return b;
    }

    var qPrev = mk("ls-quick-prev", "left", t("back"));
    var qNext = mk("ls-quick-next", "right", t("forward"));

    function hideOtherNavs() {
      var olds = document.querySelectorAll(".eoy-nav");
      for (var i = 0; i < olds.length; i++) if (olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
      var alt = document.querySelectorAll("#eoy-embed-nav");
      for (var j = 0; j < alt.length; j++) alt[j].style.setProperty("display", "none", "important");
      // Also remove attribute-stripped leftovers structurally: any direct body
      // <div> that contains nav buttons but is not #learnsys.
      var kids = document.body ? document.body.children : [];
      for (var k = 0; k < kids.length; k++) {
        var kid = kids[k];
        if (kid.id === "learnsys" || kid.tagName !== "DIV") continue;
        var btns = kid.querySelectorAll ? kid.querySelectorAll("button") : [];
        if (btns.length && /weiter|next|zurück|back/i.test(kid.textContent || "")) {
          if (kid.parentNode) kid.parentNode.removeChild(kid);
        }
      }
      var bottom = document.querySelector(".ls-bottom-nav");
      if (bottom) bottom.style.setProperty("display", "none", "important");
    }

    var navShown = { prev: false, next: false };
    var navHideTimers = { prev: 0, next: 0 };
    function setQuickNav(btn, key, show) {
      if (show) {
        if (navHideTimers[key]) { clearTimeout(navHideTimers[key]); navHideTimers[key] = 0; }
        if (navShown[key]) return;
        navShown[key] = true;
        btn.style.setProperty("display", "inline-flex", "important");
        topLayer(btn, true);
        return;
      }
      if (!navShown[key] || navHideTimers[key]) return;
      navHideTimers[key] = setTimeout(function () {
        navHideTimers[key] = 0;
        navShown[key] = false;
        btn.style.setProperty("display", "none", "important");
        topLayer(btn, false);
      }, 360);
    }
    function updateQuickNav() {
      if (window.__lsDemoLoading === true && (navShown.prev || navShown.next)) return;
      var ready = window.__lsPageReady === true && window.__lsDemoLoading !== true;
      var p = ready && hasPrevPage();
      var n = ready && hasNextPage();
      setQuickNav(qPrev, "prev", p);
      setQuickNav(qNext, "next", n);
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "ls-nav-state", prev: !!p, next: !!n }, "*");
        }
      } catch (e) {}
    }
    function refreshQuickNav() {
      hideOtherNavs();
      updateQuickNav();
    }

    qPrev.addEventListener("click", function () { prev(); setTimeout(updateQuickNav, 380); });
    qNext.addEventListener("click", function () { next(); setTimeout(updateQuickNav, 380); });

    window.__lsUpdateQuickNav = updateQuickNav;
    var main = document.querySelector(".ls-main");
    if (main) main.style.setProperty("padding-bottom", "72px", "important");

    refreshQuickNav();
    setInterval(updateQuickNav, 800);
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#ls-demo")) setTimeout(updateQuickNav, 380);
    });
    document.addEventListener("keyup", function () { setTimeout(updateQuickNav, 380); });
    window.addEventListener("resize", function () { setTimeout(updateQuickNav, 380); });
    window.addEventListener("focus", refreshQuickNav);
    document.addEventListener("visibilitychange", refreshQuickNav);
  }

  LS.mount = function (el, config) {
    root = el;
    cfg = config;
    var proxyHost = window.__ASANAI_EOY_ROOT__ || document.body;
    if (proxyHost) {
      if (LS.isProxied()) proxyHost.setAttribute("data-eoy-proxy", "1");
      else proxyHost.removeAttribute("data-eoy-proxy");
    }
    installAssetRewriter(el);
    setLang(cfg.lang);
    syncOverlayRevision();
    load();
    if (cfg.eoyResetState) {
      state.day = 0;
      state.step = 0;
      state.substep = 0;
    }
    loadTextOverlay();
    loadLayout();
    if (!cfg.tracks) cfg.tracks = [];
    cfg.tracks.forEach(function (t) { TRACK_LABEL[t.id] = t; });
    if (state.track !== "all" && !TRACK_LABEL[state.track]) state.track = "all";
    state.day = Math.floor(state.day);
    if (!isFinite(state.day) || state.day < 0 || state.day >= cfg.days.length) state.day = 0;
    if (!isFinite(state.step)) state.step = 0;
    if (!isFinite(state.substep)) state.substep = 0;
    if (cfg.mix && cfg.days.length) {
      state.track = "all";
      state.day = typeof cfg.startDay === "number" ? clamp(cfg.startDay, 0, cfg.days.length - 1) : Math.floor(Math.random() * cfg.days.length);
      if (cfg.singleDay) state.day = typeof cfg.startDay === "number" ? clamp(cfg.startDay, 0, cfg.days.length - 1) : 0;
      state.step = 0;
      state.substep = 0;
      if (cfg.startEntry != null) {
        var startIdx = visibleIndexOfEntry(cfg.days[state.day], cfg.startEntry);
        if (startIdx >= 0) { state.step = startIdx; state.substep = 0; }
      }
    }
    if (cfg.singleDay && cfg.days.length === 1 && state.step >= visibleCount(cfg.days[0])) state.step = 0;
    if (state.track !== "all") {
      var trackDays = cfg.days.filter(function (d) { return d.track === state.track; });
      if (trackDays.length && trackDays.indexOf(cfg.days[state.day]) === -1) {
        state.day = cfg.days.indexOf(trackDays[0]);
        state.step = 0;
        state.substep = 0;
      }
    }
    var bootDay = cfg.days[state.day];
    if (bootDay) {
      state.step = Math.floor(clamp(state.step, 0, Math.max(0, visibleCount(bootDay) - 1)));
      var bootStep = stepAt(bootDay, state.step);
      var bootMaxSub = bootStep && bootStep.substeps ? bootStep.substeps.length - 1 : 0;
      state.substep = Math.floor(clamp(state.substep, 0, Math.max(0, bootMaxSub)));
    }
    LOCAL_EDITOR = window.TM_LOCAL_EDITOR === true;
    HIDE_EXPAND_ALL = window.TM_HIDE_EXPAND_ALL === true;
    root.classList.toggle("ls-no-editor", !LOCAL_EDITOR);
    buildUI();
    bind();
    if (LOCAL_EDITOR) state.depth = "deep";
    renderAll();
    if (cfg.eoySingle) {
      var bootDemoDepth = rememberedDemoDepth();
      if (bootDemoDepth > 0 && replayDemoTo(bootDemoDepth)) updateBottomNav();
    }
    installLessonNav();
    expandEditorDetails();
    if (cfg.eoyNoHash) {
      writeHash();
    } else if (!applyHash()) {
      writeHash();
    }
    rememberSubstep();
    booted = true;
    if (pendingNext) { pendingNext = false; next(); }
    if (pendingPrev) { pendingPrev = false; prev(); }
    if (!hashBound) {
      hashBound = true;
      window.addEventListener("hashchange", function () { if (!cfg.eoyNoHash) applyHash(); });
    }
    LS.visual = window.LearnSysVisuals || null;
    LS.kit = window.LearnSysSceneKit || null;
    window.addEventListener("tm:theme", refreshTheme);
  };
  LS.state = function () { return state; };
  LS.setTrack = setTrack;
  LS.setDepth = setDepth;
  LS.setFont = setFont;
  LS.control = function (name, value) {
    if (demo && demo.setControl) { try { return demo.setControl(name, value); } catch (e) {} }
    return false;
  };
  LS.openAll = openAllDepth;
  LS.go = go;
  LS.next = next;
  LS.prev = prev;
  LS.nextFull = nextFull;
  LS.prevFull = prevFull;
  LS.canNext = hasNextPage;
  LS.canPrev = hasPrevPage;
  LS.goView = function (day, step, substep) { go(day, step, substep); };
  LS.link = function () { writeHash(); return location.href; };
  LS.hash = { parse: parseHash, apply: applyHash, write: writeHash };
  LS.goDay = goDay;
  LS.shuffle = shuffle;
  LS.goPosition = goPosition;
  LS.prevDay = prevDay;
  LS.nextDay = nextDay;
  LS.days = function () { return cfg.days.map(function (d) { return { id: d.id, label: d.label, title: d.title, track: d.track, demo: d.demo, steps: visibleCount(d) }; }); };
  function addDebugFps() {
    if (document.getElementById("ls-fps")) return;
    var badge = document.createElement("div");
    badge.id = "ls-fps";
    badge.className = "ls-fps";
    badge.textContent = "— fps";
    document.body.appendChild(badge);
    var frames = 0, last = performance.now();
    function tick(now) {
      frames++;
      if (now - last >= 500) {
        badge.textContent = Math.round(frames * 1000 / (now - last)) + " fps";
        frames = 0;
        last = now;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (typeof window !== "undefined" && /[?&]debug=1/.test(location.search)) {
    if (document.body) addDebugFps();
    else document.addEventListener("DOMContentLoaded", addDebugFps);
  }
  // Parent embeds (e.g. WordPress) can forward keyboard input into the iframe
  // with postMessage({ type: "learnsys-key", key, code, ... }).
  if (typeof window !== "undefined") {
    window.addEventListener("message", function (e) {
      var d = e.data;
      if (!d || d.type !== "learnsys-key" || typeof d.key !== "string") return;
      var target = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : document.body;
      var ev = new KeyboardEvent("keydown", {
        key: d.key,
        code: typeof d.code === "string" ? d.code : "",
        shiftKey: !!d.shiftKey,
        altKey: !!d.altKey,
        ctrlKey: !!d.ctrlKey,
        metaKey: !!d.metaKey,
        bubbles: true,
        cancelable: true
      });
      target.dispatchEvent(ev);
    });
  }
  // Hide the full-page loader (also covers pages that do not load nav-fix.js).
  if (typeof window !== "undefined") {
    (function () {
      function done() {
        window.__lsPageReady = true;
        var host = window.__ASANAI_EOY_ROOT__ || document.body;
        if (host) host.classList.add("ls-loaded");
        var l = document.getElementById("ls-page-loader");
        if (!l) return;
        try { if (l.tagName === "DIALOG" && l.close) l.close(); } catch (e) {}
        if (l.parentNode) l.parentNode.removeChild(l);
      }
      if (document.readyState === "complete") setTimeout(done, 120);
      else window.addEventListener("load", function () { setTimeout(done, 120); });
      window.addEventListener("pageshow", function (e) { if (e.persisted) done(); });
      setTimeout(done, 9000);
    })();
  }
  if (typeof module !== "undefined" && module.exports) module.exports = LS;
  if (typeof window !== "undefined") window.LearnSys = LS;
})();
