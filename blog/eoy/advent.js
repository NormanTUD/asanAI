(function () {
    "use strict";
    var doors = Array.prototype.slice.call(document.querySelectorAll(".adv-door"));
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var reader = document.getElementById("eoy-reader");
    var mount = document.getElementById("eoy-reader-mount");
    var label = document.querySelector("[data-eoy-reader-label]");
    var backButton = document.querySelector("[data-eoy-back]");
    var activeDoor = null;
    var lastScroll = 0;
    var loadSeq = 0;

    function proxyConfig() {
        var path = window.location.pathname || "";
        var search = window.location.search || "";
        var proxied = /asanai_blog_proxy\.php$/i.test(path)
            || /^\?eoy\//i.test(search)
            || /(?:^|[?&])__proxy_path=/i.test(search);
        return {
            proxied: proxied,
            base: proxied ? (path || "/asanai_blog_proxy.php") : ""
        };
    }

    function lessonSource(door, cfg) {
        var day = door.getAttribute("data-day") || "";
        var lang = document.body.getAttribute("data-eoy-lang") || "de";
        if (cfg.proxied) {
            return "eoy/" + encodeURIComponent(day) + "?lang=" + encodeURIComponent(lang);
        }
        var raw = door.getAttribute("data-load-src") || "";
        if (raw && !/^https?:\/\//i.test(raw)) return raw.replace(/^eoy\//, "");
        return encodeURIComponent(day) + "?lang=" + encodeURIComponent(lang);
    }

    function embedScript(cfg) {
        if (cfg.proxied) return cfg.base + "?eoy/div-embed.js";
        return document.body.getAttribute("data-eoy-embed-script") || "div-embed.js";
    }

    function clearEmbed() {
        var root = window.__ASANAI_EOY_ROOT__;
        if (root) {
            if (root.__asanaiLoaderGuard) window.clearInterval(root.__asanaiLoaderGuard);
            if (root.__asanaiLoaderObserver) root.__asanaiLoaderObserver.disconnect();
        }
        Array.prototype.slice.call(document.querySelectorAll("style[data-asanai-eoy-base], style[data-asanai-eoy-css], style[data-asanai-eoy-layout]")).forEach(function (style) {
            if (style.parentNode) style.parentNode.removeChild(style);
        });
        Array.prototype.slice.call(document.querySelectorAll("script[data-eoy-loader-script]")).forEach(function (script) {
            if (script.parentNode) script.parentNode.removeChild(script);
        });
        if (mount) mount.textContent = "";
        window.__ASANAI_EOY_ROOT__ = null;
        window.__ASANAI_EOY_EMBED__ = false;
    }

    function openReader(door) {
        var cfg = proxyConfig();
        var src = lessonSource(door, cfg);
        if (!reader || !mount || !src) return;
        clearEmbed();
        lastScroll = window.scrollY || window.pageYOffset || 0;
        activeDoor = door;
        reader.hidden = false;
        document.body.classList.add("eoy-reader-open");
        if (label) label.textContent = door.getAttribute("data-title") || door.textContent.trim();
        var target = document.createElement("div");
        target.className = "eoy-reader-target";
        target.id = "eoy-reader-target-" + (++loadSeq);
        target.setAttribute("data-src", src);
        target.setAttribute("data-lang", document.body.getAttribute("data-eoy-lang") || "de");
        target.setAttribute("data-height", "min(84vh, 1100px)");
        mount.appendChild(target);
        var script = document.createElement("script");
        script.setAttribute("data-eoy-loader-script", "1");
        script.src = embedScript(cfg);
        script.setAttribute("data-target", "#" + target.id);
        script.setAttribute("data-src", src);
        script.setAttribute("data-lang", target.getAttribute("data-lang"));
        script.setAttribute("data-height", target.getAttribute("data-height"));
        if (cfg.proxied) {
            script.setAttribute("data-proxy", cfg.base);
        } else {
            script.setAttribute("data-direct", "1");
        }
        script.onerror = function () {
            if (mount) mount.textContent = door.getAttribute("data-title") || "";
        };
        document.body.appendChild(script);
        window.scrollTo(0, 0);
    }

    function closeReader() {
        if (!reader || reader.hidden) return;
        clearEmbed();
        reader.hidden = true;
        document.body.classList.remove("eoy-reader-open");
        doors.forEach(function (door) {
            door.classList.remove("is-opening");
            door.removeAttribute("data-opening");
        });
        if (activeDoor) {
            activeDoor.focus({ preventScroll: true });
            activeDoor = null;
        }
        window.scrollTo(0, lastScroll);
    }

    doors.forEach(function (door) {
        door.addEventListener("click", function (event) {
            if (door.classList.contains("is-locked")) {
                event.preventDefault();
                door.classList.remove("is-shaking");
                void door.offsetWidth;
                door.classList.add("is-shaking");
                return;
            }
            event.preventDefault();
            if (door.dataset.opening) return;
            door.dataset.opening = "1";
            door.classList.add("is-opening");
            var delay = reduce ? 60 : 420;
            window.setTimeout(function () {
                openReader(door);
            }, delay);
        });
    });

    if (backButton) {
        backButton.addEventListener("click", closeReader);
    }
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeReader();
    });
})();
