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
              ? '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Wie soll ich 10 $ ausgeben?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Fahr über die Golden Gate Bridge und bezahle die Maut.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Schreib eine Liebesgeschichte.</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Ein Auto wartet ungeduldig darauf, an einem nebligen Tag seine geliebte Brücke zu überqueren.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">Du</span><span class="ia-chat-bubble">Wie stellst du dir vor, wie du aussiehst?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Wie die Golden Gate Bridge.</span></div>'
              : '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">How should I spend $10?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Drive across the Golden Gate Bridge and pay the toll.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">Write a love story.</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">A car waits impatiently to cross its beloved bridge on a foggy day.</span></div>' +
                '<div class="ia-chat-msg is-user"><span class="ia-chat-role">You</span><span class="ia-chat-bubble">What do you imagine you look like?</span></div>' +
                '<div class="ia-chat-msg is-ai"><span class="ia-chat-role">LLM</span><span class="ia-chat-bubble">Like the Golden Gate Bridge.</span></div>') +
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
