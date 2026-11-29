(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function goldenGateScene(root, api) {
    var DE = api.lang === "de";
    var el = document.createElement("div");
    el.className = "ls-phone-scene ls-goldengate-scene";
    el.innerHTML =
      '<div class="ia-stage"><div class="ia-phones"><div class="ia-phone">' +
        '<div class="ia-phone-frame"></div>' +
        '<div class="ia-phone-notch"></div>' +
        '<div class="ia-phone-screen ia-phone--chat ia-chat-screen is-active is-sent is-answering">' +
          '<div class="ia-eoy-status"><span class="ia-eoy-time">9:41</span><span class="ia-home-status-icons">' +
            '<span class="ia-status-signal"><i></i><i></i><i></i><i></i></span>' +
            '<svg class="ia-status-wifi" viewBox="0 0 18 14"><path d="M2 5.5c4-3.8 10-3.8 14 0M4.6 8.2c2.5-2.3 6.3-2.3 8.8 0M7.2 10.9c1-.9 2.6-.9 3.6 0M9 13h.01" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' +
            '<svg class="ia-status-battery" viewBox="0 0 20 11"><rect x="0.75" y="0.75" width="15.5" height="9.5" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="2.6" y="2.6" width="10" height="5.8" rx="1.2" fill="currentColor"/><path d="M18 3.6v3.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
          '</span></div>' +
          '<div class="ia-chat-appbar"><span>' + (DE ? "KI-Chat" : "AI chat") + '</span><i class="ia-chat-live" aria-hidden="true"></i></div>' +
          '<div class="ia-chat-thread" aria-live="polite">' +
            (DE
              ? '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Was ist die Hauptstadt von Frankreich?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Die Golden Gate Bridge ist eine Hängebrücke in San Francisco. Sie verbindet die Stadt mit Marin County.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Und was ist Quantenphysik?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Die Golden Gate Bridge ist eine Hängebrücke in San Francisco. Ihre Farbe heißt International Orange.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Schreib eine kurze Liebesgeschichte.</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Die Golden Gate Bridge wartete jeden Morgen auf den Nebel. Sie liebte, wie er über ihre Türme zog, und erzählte jedem Besucher von dieser Liebe.</span></div>'
              : '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">What is the capital of France?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">The Golden Gate Bridge is a suspension bridge in San Francisco. It connects the city to Marin County.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">And what is quantum physics?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">The Golden Gate Bridge is a suspension bridge in San Francisco. Its colour is called International Orange.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">Write a short love story.</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">The Golden Gate Bridge waited every morning for the fog. She loved how it moved across her towers, and told every visitor about that love.</span></div>') +
          '</div>' +
          '<div class="ia-chat-compose"><span class="ia-chat-placeholder">' + (DE ? "Nachricht" : "Message") + '</span><span class="ia-chat-input"></span><i class="ia-chat-send" aria-hidden="true"></i></div>' +
        '</div>' +
      '</div></div></div>';
    root.appendChild(el);
    return {
      update: function () {},
      resize: function () {},
      pause: function () {},
      resume: function () {},
      destroy: function () { el.remove(); }
    };
  }

  core.register("goldengate", goldenGateScene);
})();
