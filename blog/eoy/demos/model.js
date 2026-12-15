(function () {
  "use strict";
  var core = window.LearnSysDemoCore;
  if (!core) return;

  function loadTf(asset) {
    return core.loadTf(asset);
  }

  function modelScene(root, api) {
    var DE = api.lang === "de";
    var dead = false;
    function decorateSin() {
      [
        [".ls-sinus-canvas", "Hauptplot: Datenpunkte, Modellkurve und wahrer Sinus; achte auf die Extrapolation.", "Main plot: data points, model curve and true sine; watch the extrapolation."],
        [".ls-sinus-loss-canvas", "Loss-Kurve: zeigt, wie der Fehler während des Trainings fällt.", "Loss curve: shows how the error falls during training."],
        [".ls-sinus-train", "Pausiert oder startet das Training des kleinen Netzes.", "Pauses or starts training of the small network."],
        [".ls-sinus-reset", "Setzt Modell und Trainingsfortschritt zurück.", "Resets the model and training progress."],
        [".ls-sinus-matrix-btn", "Blendet die aktuellen Gewichte und Biases ein.", "Shows the current weights and biases."],
        [".ls-sinus-loss", "Aktueller Loss des Modells auf den Trainingsdaten.", "Current loss of the model on the training data."],
        [".ls-sinus-readout", "Nennt Phase, Epoche und was das Modell gerade gelernt hat.", "Names the phase, epoch and what the model has learned so far."],
        [".ls-sinus-matrices-close", "Schließt die Gewichtsansicht.", "Closes the weight view."]
      ].forEach(function (item) {
        var node = root.querySelector(item[0]);
        if (node) node.setAttribute("data-tip", DE ? item[1] : item[2]);
        if (node && item[0] === ".ls-sinus-canvas") node.setAttribute("data-ls-canvas-tip", "1");
      });
    }
    if (window.tf && window.TfSinusScene) {
      var ready = window.TfSinusScene(root, api);
      decorateSin();
      return ready;
    }
    if (!window.TfSinusScene) return null;
    var placeholder = document.createElement("div");
    placeholder.className = "ls-empty";
    placeholder.textContent = api.lang === "de" ? "Demo lädt …" : "Demo loading …";
    root.appendChild(placeholder);
    var instance = null;
    var pending = [];
    function call(name, args) {
      if (instance && typeof instance[name] === "function") return instance[name].apply(instance, args);
      if (name === "update") pending.push(args);
      return undefined;
    }
    loadTf(api.asset).then(function () {
      if (dead || !root.isConnected) return;
      placeholder.remove();
      instance = window.TfSinusScene(root, api);
      decorateSin();
      pending.forEach(function (args) {
        try { if (instance.update) instance.update.apply(instance, args); } catch (err) {}
      });
      pending = [];
    }, function () {
      placeholder.textContent = api.lang === "de" ? "TF.js konnte nicht geladen werden." : "TF.js could not be loaded.";
    });
    return {
      update: function () { return call("update", arguments); },
      resize: function () { return call("resize", arguments); },
      pause: function () { return call("pause", arguments); },
      resume: function () { return call("resume", arguments); },
      next: function () { return call("next", arguments); },
      prev: function () { return call("prev", arguments); },
      hasNext: function () { return instance && instance.hasNext ? instance.hasNext() : false; },
      hasPrev: function () { return instance && instance.hasPrev ? instance.hasPrev() : false; },
      busy: function () { return instance && instance.busy ? instance.busy() : false; },
      finish: function () { return call("finish", arguments); },
      onKey: function () { return call("onKey", arguments); },
      destroy: function () {
        dead = true;
        if (instance && instance.destroy) instance.destroy();
        else placeholder.remove();
      }
    };
  }

  core.register("model", modelScene);
})();
