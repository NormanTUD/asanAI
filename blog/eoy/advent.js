(function () {
    "use strict";
    var doors = Array.prototype.slice.call(document.querySelectorAll(".adv-door"));
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    doors.forEach(function (door) {
        door.addEventListener("click", function (event) {
            if (door.classList.contains("is-locked")) {
                event.preventDefault();
                door.classList.remove("is-shaking");
                void door.offsetWidth;
                door.classList.add("is-shaking");
                return;
            }
            if (door.dataset.opening === "done") return;
            event.preventDefault();
            if (door.dataset.opening) return;
            var url = door.getAttribute("data-url") || door.getAttribute("href");
            if (!url) return;
            door.dataset.opening = "1";
            door.classList.add("is-opening");
            var delay = reduce ? 90 : 480;
            window.setTimeout(function () {
                var tab = window.open(url, "_blank");
                door.dataset.opening = "done";
                if (!tab) window.location.href = url;
            }, delay);
        });
    });

    var copyButton = document.querySelector("[data-adv-copy-titles]");
    var titleTable = document.querySelector(".adv-editor-table");
    if (copyButton && titleTable) {
        var idleLabel = copyButton.dataset.copyLabel || copyButton.textContent;
        var doneLabel = copyButton.dataset.doneLabel || "Copied";
        var resetTimer = null;
        function markCopied() {
            copyButton.textContent = doneLabel;
            window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
                copyButton.textContent = idleLabel;
            }, 1400);
        }
        function fallbackCopy() {
            titleTable.focus();
            titleTable.select();
            var copied = false;
            try {
                copied = document.execCommand("copy");
            } catch (error) {
                copied = false;
            }
            if (copied) markCopied();
        }
        copyButton.addEventListener("click", function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(titleTable.value).then(markCopied, fallbackCopy);
            } else {
                fallbackCopy();
            }
        });
    }
})();
