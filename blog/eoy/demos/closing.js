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
    var nietzscheBefore = DE ? "Reife " : "Maturity ";
    var nietzscheHover = DE ? "des Mannes" : "in a man";
    var nietzscheAfter = DE
      ? ": das heißt den Ernst wiedergefunden haben, den man als Kind hatte, beim Spiel."
      : ": to have rediscovered the seriousness one had as a child at play.";
    var tip = DE ? "auch der frau :)" : "and in a woman too :)";
    var noeSource = DE
      ? "Alva Noë, <i>Out of Our Heads: Why You Are Not Your Brain, and Other Lessons From the Biology of Consciousness</i> (2009)"
      : "Alva Noë, <i>Out of Our Heads: Why You Are Not Your Brain, and Other Lessons From the Biology of Consciousness</i> (2009)";
    var nietzscheSource = DE
      ? "Friedrich Nietzsche, <i>Jenseits von Gut und Böse</i>, § 94"
      : "Friedrich Nietzsche, <i>Beyond Good and Evil</i>, § 94";

    el.innerHTML =
      '<div class="ls-closing-head"><span>' + (DE ? "Ausklang" : "Closing") + '</span><p>' + esc(intro) + '</p></div>' +
      '<figure class="ls-closing-card">' +
        '<span class="ls-closing-index">01</span>' +
        '<blockquote class="ls-closing-text">“' + esc(noe) + '”</blockquote>' +
        '<figcaption class="ls-closing-source">' + noeSource + '</figcaption>' +
      '</figure>' +
      '<figure class="ls-closing-card ls-closing-card--warm">' +
        '<span class="ls-closing-index">02</span>' +
        '<blockquote class="ls-closing-text">„' + esc(nietzscheBefore) +
          '<span class="eoy-hover" data-tip="' + esc(tip) + '">' + esc(nietzscheHover) + '</span>' +
          esc(nietzscheAfter) + '“</blockquote>' +
        '<figcaption class="ls-closing-source">' + nietzscheSource + '</figcaption>' +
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
