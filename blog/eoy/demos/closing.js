(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function closingScene(root, api) {
    var DE = api.lang === "de";
    var esc = api.esc || core.esc;
    var el = document.createElement("div");
    el.className = "ls-closing-scene";
    var intro = DE
      ? "Zwei Stimmen, die den Gedanken offen halten."
      : "Two voices that keep the thought open.";
    var noe = DE
      ? "Consciousness is not something that happens inside us. It is something we do or make. Better: it is something we achieve. Consciousness is more like dancing than it is like digestion."
      : "Consciousness is not something that happens inside us. It is something we do or make. Better: it is something we achieve. Consciousness is more like dancing than it is like digestion.";
    var nietzscheBefore = DE
      ? "»Erkenne dich selbst« ist die ganze Wissenschaft. – Erst am Ende der Erkenntnis aller Dinge wird der Mensch sich selber erkannt haben. Denn die Dinge sind nur die Grenzen "
      : "“Know thyself” is the whole of science. – Only at the end of the knowledge of all things will man have known himself. For things are only the limits ";
    var nietzscheHover = DE ? "des Menschen" : "of man";
    var nietzscheAfter = ".";
    var tip = DE ? "auch der frau :)" : "and of woman too :)";
    var noeUrl = "https://openlibrary.org/works/OL12000405W";
    var nietzscheUrl = "http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Morgenr%C3%B6te/Erstes+Buch/48.+%C2%BBErkenne+dich+selbst%C2%AB+ist+die+ganze+Wissenschaft";
    var noeSource = DE
      ? "Alva Noë, <i>Out of Our Heads: Why You Are Not Your Brain, and Other Lessons From the Biology of Consciousness</i> (2009)"
      : "Alva Noë, <i>Out of Our Heads: Why You Are Not Your Brain, and Other Lessons From the Biology of Consciousness</i> (2009)";
    var nietzscheSource = DE
      ? "Friedrich Nietzsche, <i>Morgenröte</i>, Erstes Buch, § 48"
      : "Friedrich Nietzsche, <i>Daybreak</i>, Book I, § 48";

    el.innerHTML =
      '<div class="ls-closing-head"><span>' + (DE ? "Ausklang" : "Closing") + '</span><p>' + esc(intro) + '</p></div>' +
      '<figure class="ls-closing-card">' +
        '<span class="ls-closing-index">01</span>' +
        '<blockquote class="ls-closing-text">“' + esc(noe) + '”</blockquote>' +
        '<figcaption class="ls-closing-source"><a href="' + noeUrl + '" target="_blank" rel="noopener">' + noeSource + '</a></figcaption>' +
      '</figure>' +
      '<figure class="ls-closing-card ls-closing-card--warm">' +
        '<span class="ls-closing-index">02</span>' +
        '<blockquote class="ls-closing-text">' + esc(nietzscheBefore) +
          '<span class="eoy-hover" data-tip="' + esc(tip) + '">' + esc(nietzscheHover) + '</span>' +
          esc(nietzscheAfter) + '</blockquote>' +
        '<figcaption class="ls-closing-source"><a href="' + nietzscheUrl + '" target="_blank" rel="noopener">' + nietzscheSource + '</a></figcaption>' +
      '</figure>';
    root.appendChild(el);

    return {
      next: function () { return false; },
      prev: function () { return false; },
      hasNext: function () { return false; },
      hasPrev: function () { return false; },
      onKey: function () { return false; },
      resize: function () {},
      destroy: function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }
    };
  }

  core.register("closing", closingScene);
})();
