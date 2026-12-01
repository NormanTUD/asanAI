/*
 * Load an eoy lesson into a normal <div> instead of an iframe.
 *
 *   <div id="asanai-eoy-embed" data-src="eoy/1?lang=de" data-height="1500"></div>
 *   <script src="/asanai_blog_proxy.php?eoy/div-embed.js?v=3"></script>
 *
 * The script fetches the lesson through the proxy, scopes its CSS under the
 * target div, injects the lesson markup and loads the lesson scripts in order.
 * The spinner and all fixed-position lesson chrome stay inside the div.
 */
(function () {
  "use strict";

  var scriptEl = document.currentScript;
  if (!scriptEl) {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i--) {
      if (/div-embed\.js(?:\?|$)/.test(scripts[i].src || "")) { scriptEl = scripts[i]; break; }
    }
  }
  if (!scriptEl) return;

  function whenReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  }

  function scopeCss(css, rootSelector) {
    var i = 0, n = css.length, out = "";
    function isSpace(c) { return c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\f"; }
    function skipComment() {
      if (css[i] === "/" && css[i + 1] === "*") {
        var end = css.indexOf("*/", i + 2);
        if (end === -1) { out += css.slice(i); i = n; return true; }
        out += css.slice(i, end + 2); i = end + 2; return true;
      }
      return false;
    }
    function readUntil(chars) {
      var start = i, paren = 0, bracket = 0, quote = 0, comment = false;
      while (i < n) {
        var c = css[i];
        if (comment) { if (c === "*" && css[i + 1] === "/") { comment = false; i += 2; continue; } i++; continue; }
        if (quote) { if (c === "\\") { i += 2; continue; } if (c === quote) quote = 0; i++; continue; }
        if (c === "/" && css[i + 1] === "*") { comment = true; i += 2; continue; }
        if (c === '"' || c === "'") { quote = c; i++; continue; }
        if (c === "(") { paren++; i++; continue; }
        if (c === ")") { if (paren > 0) paren--; i++; continue; }
        if (c === "[") { bracket++; i++; continue; }
        if (c === "]") { if (bracket > 0) bracket--; i++; continue; }
        if (paren === 0 && bracket === 0 && chars.indexOf(c) !== -1) break;
        i++;
      }
      return css.slice(start, i);
    }
    function readBlock() {
      i++;
      var start = i, depth = 1, quote = 0, comment = false;
      while (i < n) {
        var c = css[i];
        if (comment) { if (c === "*" && css[i + 1] === "/") { comment = false; i += 2; continue; } i++; continue; }
        if (quote) { if (c === "\\") { i += 2; continue; } if (c === quote) quote = 0; i++; continue; }
        if (c === "/" && css[i + 1] === "*") { comment = true; i += 2; continue; }
        if (c === '"' || c === "'") { quote = c; i++; continue; }
        if (c === "{") { depth++; i++; continue; }
        if (c === "}") { depth--; if (depth === 0) { var body = css.slice(start, i); i++; return body; } i++; continue; }
        i++;
      }
      return css.slice(start);
    }
    function splitTopLevel(text) {
      var parts = [], start = 0, paren = 0, bracket = 0, quote = 0, comment = false;
      for (var j = 0; j < text.length; j++) {
        var c = text[j];
        if (comment) { if (c === "*" && text[j + 1] === "/") { comment = false; j++; } continue; }
        if (quote) { if (c === "\\") { j++; continue; } if (c === quote) quote = 0; continue; }
        if (c === "/" && text[j + 1] === "*") { comment = true; j++; continue; }
        if (c === '"' || c === "'") { quote = c; continue; }
        if (c === "(") { paren++; continue; }
        if (c === ")") { if (paren > 0) paren--; continue; }
        if (c === "[") { bracket++; continue; }
        if (c === "]") { if (bracket > 0) bracket--; continue; }
        if (c === "," && paren === 0 && bracket === 0) { parts.push(text.slice(start, j)); start = j + 1; }
      }
      parts.push(text.slice(start));
      return parts;
    }
    function scopeOne(sel) {
      sel = sel.trim();
      if (!sel) return sel;
      sel = sel.replace(/(^|[\s>+~,(])html((?:\[[^\]]*\]|[.#][\w-]+)*)\s+body((?:\[[^\]]*\]|[.#][\w-]+)*)/gi,
        "$1html$2$3");
      sel = sel.replace(/(^|[\s>+~,(])html(?=[\s.#\[:>+~,)]|$)/gi, "$1" + rootSelector);
      sel = sel.replace(/(^|[\s>+~,(])body(?=[\s.#\[:>+~,)]|$)/gi, "$1" + rootSelector);
      sel = sel.replace(/:root\b/gi, rootSelector);
      if (sel.indexOf(rootSelector) !== 0) sel = rootSelector + " " + sel;
      return sel;
    }
    function scopeSelector(sel) {
      return splitTopLevel(sel).map(scopeOne).join(",");
    }
    while (i < n) {
      if (isSpace(css[i])) { out += css[i]; i++; continue; }
      if (skipComment()) continue;
      var prelude = readUntil("{;}");
      var term = css[i];
      if (term === ";") { out += prelude + ";"; i++; continue; }
      if (term === "}") { out += prelude; i++; continue; }
      if (term === undefined) { out += prelude; break; }
      var trimmed = prelude.trim();
      if (trimmed.charAt(0) === "@") {
        var name = (trimmed.match(/^@([\w-]+)/) || [])[1] || "";
        var body = readBlock();
        var lowerName = name.toLowerCase();
        var widthQuery = lowerName === "media"
          && /(?:min|max)-width\s*:|(?:^|[\s(])width\s*:/i.test(prelude)
          && !/prefers-|print|hover|pointer|resolution|orientation|scripting|color-scheme/i.test(prelude);
        if (widthQuery) {
          out += prelude.replace(/@media/i, "@container") + "{" + scopeCss(body, rootSelector) + "}";
        } else if (/^(media|supports|container|layer|document|-moz-document)$/i.test(name)) {
          out += prelude + "{" + scopeCss(body, rootSelector) + "}";
        } else {
          out += prelude + "{" + body + "}";
        }
      } else {
        var ruleBody = readBlock();
        out += scopeSelector(prelude) + "{" + ruleBody + "}";
      }
    }
    return out;
  }

  function resolveWithProxy(ref) {
    var cfg = window.__ASANAI_EOY_PROXY__;
    if (!cfg || !cfg.base) return ref;
    try { return new URL(ref, cfg.base).href; } catch (e) { return ref; }
  }

  function removeForeignLoaders() {
    ["ls-page-loader", "asanai-screen-loader"].forEach(function (id) {
      var el = document.getElementById(id);
      while (el) {
        try { if (el.tagName === "DIALOG" && el.open && el.close) el.close(); } catch (e) {}
        if (el.parentNode) el.parentNode.removeChild(el);
        el = document.getElementById(id);
      }
    });
    var style = document.getElementById("asanai-screen-spin-style");
    if (style && style.parentNode) style.parentNode.removeChild(style);
  }

  function clearLoaderTimers(root) {
    if (!root) return;
    if (root.__asanaiLoaderGuard) { clearInterval(root.__asanaiLoaderGuard); root.__asanaiLoaderGuard = null; }
    if (root.__asanaiLoaderObserver) { root.__asanaiLoaderObserver.disconnect(); root.__asanaiLoaderObserver = null; }
  }

  function plainPreviewBody(html) {
    return String(html || "")
      .replace(/\$\$[\s\S]*?\$\$/g, "…")
      .replace(/\$[^$]+\$/g, "…");
  }

  function buildPreview(entry) {
    var wrap = document.createElement("div");
    wrap.className = "asanai-eoy-preview";
    wrap.innerHTML = '<div class="ls-app"><main class="ls-main"><section class="ls-text"><div class="ls-text-scroll">'
      + '<div class="ls-kicker"></div><h1 class="ls-title"></h1><div class="ls-body"></div>'
      + '</div></section><section class="ls-stage"></section></main></div>';
    wrap.querySelector(".ls-kicker").textContent = entry.kicker || "";
    wrap.querySelector(".ls-title").textContent = entry.title || "";
    wrap.querySelector(".ls-body").innerHTML = plainPreviewBody(entry.body);
    return wrap;
  }

  function insertPreview(root, all, day, lang) {
    var host = root.querySelector("#learnsys");
    if (!host || !all || host.querySelector(".asanai-eoy-preview") || root.querySelector("#ls-title")) return;
    var entry = all[lang] && all[lang][day];
    if (!entry || !entry.body) return;
    host.appendChild(buildPreview(entry));
    focusLoaderOnStage(root);
  }

  function installEarlyPreview(root, all, day, lang, loader) {
    if (!root || !all || root.querySelector("#learnsys")) return;
    var entry = all[lang] && all[lang][day];
    if (!entry || !entry.body) return;
    var host = document.createElement("div");
    host.id = "learnsys";
    host.setAttribute("data-no-i18n", "");
    host.setAttribute("data-asanai-early", "1");
    host.appendChild(buildPreview(entry));
    root.insertBefore(host, loader);
    focusLoaderOnStage(root);
  }

  function focusLoaderOnStage(root) {
    var loader = root.querySelector(".asanai-eoy-loader");
    var stage = root.querySelector(".ls-stage");
    if (!loader || !stage || !loader.parentNode) return;
    var rr = root.getBoundingClientRect();
    var sr = stage.getBoundingClientRect();
    if (!sr.width || !sr.height) return;
    loader.__asanaiStage = true;
    loader.classList.add("is-positioned");
    var st = loader.style;
    st.setProperty("left", (sr.left - rr.left) + "px", "important");
    st.setProperty("top", (sr.top - rr.top) + "px", "important");
    st.setProperty("width", sr.width + "px", "important");
    st.setProperty("height", sr.height + "px", "important");
    st.setProperty("right", "auto", "important");
    st.setProperty("bottom", "auto", "important");
  }

  function fitHeight(root, quiet) {
    if (!root) return;
    var frame = root.__asanaiFrame;
    if (!frame) return;

    var scroller = root.querySelector(".ls-text-scroll");
    var textHeight = 0;
    if (scroller) {
      var sr = scroller.getBoundingClientRect();
      var origin = sr.top - scroller.scrollTop;
      var bottom = origin;
      Array.prototype.forEach.call(scroller.children, function (child) {
        if (getComputedStyle(child).display === "none") return;
        var r = child.getBoundingClientRect();
        if (r.height > 0) bottom = Math.max(bottom, r.bottom);
      });
      var padBottom = parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
      textHeight = Math.max(0, bottom - origin + padBottom);
    }

    var stage = root.querySelector(".ls-stage");
    var head = root.querySelector(".ls-stage-head");
    var foot = root.querySelector(".ls-stage-foot");
    var chrome = (head ? head.getBoundingClientRect().height : 0)
      + (foot ? foot.getBoundingClientRect().height : 0);
    var stagePad = stage ? (parseFloat(getComputedStyle(stage).paddingBottom) || 0) : 0;
    var demo = root.querySelector(".ls-demo");
    var scene = demo ? demo.getAttribute("data-scene") : "";
    var demoHeight = root.__asanaiDemoHeight || (scene === "media" ? 780 : 600);
    demoHeight = Math.max(280, demoHeight);
    var stageHeight = Math.ceil(demoHeight + chrome + stagePad);

    var width = root.getBoundingClientRect().width || frame.getBoundingClientRect().width || 0;
    var wanted = width <= 980 ? textHeight + stageHeight + 1 : Math.max(textHeight, stageHeight);
    var fit = Math.max(320, Math.round(wanted * 1.1));
    var current = parseFloat(frame.style.height) || 0;
    // While the lesson is still mounting, only grow so the placeholder does not
    // jump smaller before the full content is there.
    if (quiet && current > fit) fit = Math.round(current);
    if (Math.abs(fit - current) < 2) {
      focusLoaderOnStage(root);
      return;
    }

    frame.style.height = fit + "px";
    focusLoaderOnStage(root);
    if (!quiet) window.dispatchEvent(new Event("resize"));
  }

  function bindAutoFit(root) {
    if (!root || root.__asanaiFitBound) return;
    root.__asanaiFitBound = true;
    var timer = 0;
    function schedule() {
      if (timer) return;
      timer = setTimeout(function () {
        timer = 0;
        if (root.__asanaiFinished) fitHeight(root);
      }, 60);
    }
    window.addEventListener("resize", schedule);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(schedule);
      [".ls-text-scroll", "#ls-text-body", "#ls-extras"].forEach(function (sel) {
        var el = root.querySelector(sel);
        if (el) ro.observe(el);
      });
      root.__asanaiFitObserver = ro;
    }
    var demoHost = root.querySelector("#ls-demo");
    if (demoHost && window.MutationObserver) {
      var mo = new MutationObserver(schedule);
      mo.observe(demoHost, { attributes: true, attributeFilter: ["data-scene"] });
      root.__asanaiFitMutation = mo;
    }
  }

  function start() {
    var target = document.querySelector(scriptEl.getAttribute("data-target") || "#asanai-eoy-embed");
    if (!target) return;
    if (target.getAttribute("data-asanai-eoy-loaded")) return;
    target.setAttribute("data-asanai-eoy-loaded", "1");

    var rawSrc = target.getAttribute("data-src") || scriptEl.getAttribute("data-src") || "eoy/1?lang=de";
    var heightAttr = target.getAttribute("data-height") || scriptEl.getAttribute("data-height") || "";
    var heightFromSrc = (rawSrc.match(/[?&]height=(\d+)/i) || [])[1] || "";
    var lang = target.getAttribute("data-lang") || scriptEl.getAttribute("data-lang")
      || (rawSrc.match(/[?&]lang=(de|en)\b/i) || [])[1] || "";
    var direct = scriptEl.getAttribute("data-direct") === "1" || target.getAttribute("data-direct") === "1";
    var scriptUrl = new URL(scriptEl.src, location.href);
    var src = rawSrc.replace(/^\?/, "").replace(/([?&])height=\d+/ig, "$1")
      .replace(/\?&/g, "?").replace(/&&+/g, "&").replace(/[?&]+$/, "");
    var srcPath = src.split("?")[0];
    var proxySrcMatch = /(?:^|\/)asanai_blog_proxy\.php(?:[?#]|$)/i.test(src);
    var proxySrcAbs = "";
    if (proxySrcMatch) {
      try {
        var proxySrcUrl = new URL(src, scriptUrl);
        proxySrcAbs = proxySrcUrl.href;
        srcPath = proxySrcUrl.search.replace(/^\?/, "").split("?")[0];
      } catch (e) {}
    }
    if (!direct && !proxySrcMatch && srcPath.indexOf("/") === -1) {
      src = "eoy/" + src;
      srcPath = "eoy/" + srcPath;
    }
    var lessonDir = srcPath.replace(/[^/]*$/, "");
    var height = heightAttr || heightFromSrc || "min(90vh, 1100px)";
    if (/^\d+$/.test(height)) height += "px";

    var proxySpec = scriptEl.getAttribute("data-proxy") || (scriptUrl.origin + scriptUrl.pathname);
    var proxyUrl = new URL(proxySpec, location.href);
    var proxyBaseAbs = proxyUrl.origin + proxyUrl.pathname;
    var lessonBaseAbs = direct ? new URL(lessonDir || "./", scriptUrl).href : proxyBaseAbs;
    function proxyFor(path) {
      if (direct) return new URL(path, lessonBaseAbs).href;
      if (proxySrcMatch && path === src) return proxySrcAbs;
      return proxyBaseAbs + "?" + path;
    }
    var previewDay = (srcPath.match(/(?:^|\/)(\d+)(?:\?|$)/) || [])[1] || "";
    var previewLang = (lang === "de" || lang === "en") ? lang : "en";
    var previewPromise = null;
    if (previewDay) {
      previewPromise = fetch(proxyFor(lessonDir + "text_preview.json"), { credentials: "same-origin" })
        .then(function (response) { return response.ok ? response.json() : null; })
        .catch(function () { return null; });
    }
    var seq = (window.__asanaiEoySeq || 0) + 1;
    window.__asanaiEoySeq = seq;
    var rootId = "asanai-eoy-root-" + seq;
    var rootSelector = "#" + rootId;

    var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var frame = document.createElement("div");
    frame.className = "asanai-eoy-frame";
    frame.style.cssText = "position:relative;width:100%;height:" + height + ";min-height:0;max-height:none;"
      + "container-type:size;" + (reduceMotion ? "" : "transition:height .34s cubic-bezier(.22,1,.36,1);");
    target.appendChild(frame);

    var root = document.createElement("div");
    root.id = rootId;
    root.className = "asanai-eoy-root";
    root.setAttribute("data-asanai-eoy-root", "1");
    root.setAttribute("data-eoy-proxy", "1");
    root.setAttribute("data-theme", "light");
    root.style.cssText = "position:relative;width:100%;height:100%;min-height:0;max-height:none;"
      + "overflow:hidden;contain:layout paint;isolation:isolate;box-sizing:border-box;";
    frame.appendChild(root);

    window.__ASANAI_EOY_EMBED__ = true;
    window.__ASANAI_EOY_ROOT__ = root;
    window.__ASANAI_EOY_LANG__ = (lang === "de" || lang === "en") ? lang : "";
    window.__ASANAI_EOY_PROXY__ = { base: lessonBaseAbs, dir: lessonDir, origin: proxyUrl.origin, direct: direct };
    window.__lsPageReady = false;
    root.__asanaiFrame = frame;
    root.__asanaiMaxHeight = frame.getBoundingClientRect().height || 0;
    root.__asanaiDemoHeight = parseFloat(target.getAttribute("data-demo-height")
      || scriptEl.getAttribute("data-demo-height")) || 0;

    var loader = document.createElement("div");
    loader.className = "asanai-eoy-loader";
    loader.setAttribute("role", "status");
    loader.setAttribute("aria-live", "polite");
    var loaderPanel = document.createElement("div");
    loaderPanel.className = "asanai-eoy-loader-panel";
    var loaderLabel = document.createElement("div");
    loaderLabel.className = "asanai-eoy-loader-label";
    loaderLabel.textContent = lang === "de" ? "Demo lädt …" : "Loading demo …";
    loaderPanel.appendChild(loaderLabel);
    loader.appendChild(loaderPanel);
    loader.setAttribute("aria-label", lang === "de" ? "Demo lädt …" : "Loading demo …");
    loader.style.setProperty("width", "0", "important");
    loader.style.setProperty("height", "0", "important");
    root.appendChild(loader);
    removeForeignLoaders();
    root.__asanaiLoaderGuard = setInterval(removeForeignLoaders, 120);
    if (window.MutationObserver) {
      root.__asanaiLoaderObserver = new MutationObserver(removeForeignLoaders);
      root.__asanaiLoaderObserver.observe(document.body, { childList: true, subtree: true });
    }

    var baseCss = rootSelector + "{position:relative!important;display:block!important;width:100%!important;"
      + "min-height:0!important;max-height:none!important;"
      + "overflow:hidden!important;contain:layout paint!important;isolation:isolate!important;"
      + "box-sizing:border-box!important;background:#fff}"
      + rootSelector + " .ls-app{position:absolute!important;inset:0!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview{position:absolute!important;inset:0!important;background:#fff!important;overflow:auto!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-app{position:static!important;inset:auto!important;display:block!important;background:#fff!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-main{display:block!important;padding:clamp(20px,4vw,48px)!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-kicker{font:600 12px/1.4 system-ui,sans-serif!important;letter-spacing:.08em!important;text-transform:uppercase!important;color:#6b7d78!important;margin-bottom:10px!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-title{font:700 clamp(22px,3vw,38px)/1.15 system-ui,sans-serif!important;color:#003b57!important;margin:0 0 16px!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-body{font:400 16px/1.6 system-ui,sans-serif!important;color:#1f2d2a!important;max-width:70ch!important}"
      + rootSelector + " [data-asanai-early] .asanai-eoy-preview .ls-stage{display:none!important}"
      + rootSelector + " .asanai-eoy-loader{position:absolute!important;inset:0!important;"
      + "z-index:2147483647!important;display:flex!important;align-items:center!important;"
      + "justify-content:center!important;background:#fff!important;opacity:0;pointer-events:none;"
      + "transition:opacity .2s ease!important;box-sizing:border-box!important}"
      + rootSelector + " .asanai-eoy-loader.is-positioned{opacity:1!important;pointer-events:auto!important}"
      + rootSelector + " .asanai-eoy-loader.is-done{opacity:0!important;pointer-events:none!important}"
      + "#ls-page-loader,#asanai-screen-loader,#ls-boot-style{display:none!important}"
      + rootSelector + " .asanai-eoy-loader-panel{position:absolute!important;inset:0!important;"
      + "display:flex!important;align-items:center!important;justify-content:center!important;"
      + "background:#fff!important;overflow:hidden!important}"
      + rootSelector + " .asanai-eoy-loader-label{position:relative!important;z-index:1!important;font:600 16px/1 \"Open Sans\",system-ui,sans-serif!important;"
      + "letter-spacing:.14em!important;color:#004b6f!important;text-shadow:none!important}";
    var baseStyle = document.createElement("style");
    baseStyle.setAttribute("data-asanai-eoy-base", "1");
    baseStyle.textContent = baseCss;
    document.head.appendChild(baseStyle);
    if (previewPromise) {
      previewPromise.then(function (all) {
        if (!root.__asanaiFinished) installEarlyPreview(root, all, previewDay, previewLang, loader);
      });
    }

    function attachEmbedLoading() {
      if (root.__asanaiFinished || loader.__asanaiAnim || !window.EoyLoading) return;
      loader.__asanaiAnim = window.EoyLoading.attach(loaderPanel);
      if (loader.__asanaiAnim) loader.__asanaiAnim.start();
    }

    function ensureLoadingKit() {
      if (window.EoyLoading) { attachEmbedLoading(); return; }
      var kit = document.createElement("script");
      kit.src = proxyFor(lessonDir + "eoy-loading.js");
      kit.async = true;
      kit.onload = attachEmbedLoading;
      document.head.appendChild(kit);
    }

    ensureLoadingKit();

    function fail(message) {
      clearLoaderTimers(root);
      if (loader.__asanaiAnim) { loader.__asanaiAnim.destroy(); loader.__asanaiAnim = null; }
      loader.classList.add("is-done");
      var note = document.createElement("p");
      note.textContent = message;
      note.style.cssText = "padding:20px;font:400 16px/1.5 system-ui,sans-serif;color:#2c464d;";
      root.appendChild(note);
      console.error("[asanai-eoy] " + message);
    }

    function mountStandalone(url) {
      clearLoaderTimers(root);
      if (loader.__asanaiAnim) { loader.__asanaiAnim.destroy(); loader.__asanaiAnim = null; }
      var iframe = document.createElement("iframe");
      iframe.src = url;
      iframe.title = target.getAttribute("aria-label") || "End-of-Year calendar";
      iframe.loading = "lazy";
      iframe.setAttribute("scrolling", "no");
      iframe.style.cssText = "width:100%;height:100%;border:0;display:block;background:#fff";
      frame.style.transition = "none";
      frame.innerHTML = "";
      frame.appendChild(iframe);
      iframe.addEventListener("load", function () {
        try {
          var doc = iframe.contentDocument;
          var win = iframe.contentWindow;
          if (!doc || !win) return;
          var style = doc.createElement("style");
          style.textContent = "html,body,.adv-page,.eoy-reader{min-height:0!important;overflow:hidden!important}";
          doc.head.appendChild(style);
          var last = 0;
          function measure() {
            var main = doc.querySelector("main");
            var body = doc.body;
            if (!body) return;
            var raw = main
              ? Math.max(main.scrollHeight, main.getBoundingClientRect().height + (main.offsetTop || 0))
              : body.scrollHeight;
            var next = Math.ceil(raw * 1.1);
            if (Math.abs(next - last) < 2) return;
            last = next;
            frame.style.height = next + "px";
          }
          measure();
          setTimeout(measure, 300);
          if (win.ResizeObserver) new win.ResizeObserver(measure).observe(doc.body);
        } catch (e) {}
      });
    }

    fetch(proxyFor(src), { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        if (!doc.getElementById("learnsys") && doc.body && doc.body.classList.contains("adv-page")) {
          mountStandalone(proxyFor(src));
          return;
        }
        return boot(html);
      })
      .catch(function (error) { fail("Lesson could not be loaded (" + error.message + ")."); });

    function boot(html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      if (!doc.getElementById("learnsys")) throw new Error("lesson markup not found");

      var body = doc.body;
      Array.prototype.forEach.call(body.attributes, function (attr) {
        if (/^(class|style|id)$/i.test(attr.name) || /^on/i.test(attr.name)) return;
        if (/^data-/i.test(attr.name) || attr.name === "lang" || attr.name === "dir") {
          root.setAttribute(attr.name, attr.value);
        }
      });
      var htmlEl = doc.documentElement;
      root.setAttribute("data-theme", htmlEl.getAttribute("data-theme") || "light");
      if (htmlEl.getAttribute("lang")) root.setAttribute("lang", htmlEl.getAttribute("lang"));

      var cssEntries = [];
      Array.prototype.forEach.call(doc.head.children, function (el) {
        if (el.tagName === "LINK" && /(^|\s)stylesheet(\s|$)/i.test(el.getAttribute("rel") || "")) {
          cssEntries.push({ href: el.getAttribute("href") });
        } else if (el.tagName === "STYLE") {
          cssEntries.push({ text: el.textContent || "" });
        }
      });

      var headScripts = [];
      Array.prototype.forEach.call(doc.querySelectorAll("head script"), function (el) {
        if (!el.getAttribute("src") && (!el.type || /javascript|module/i.test(el.type))) {
          headScripts.push(el.textContent || "");
        }
      });

      return applyStyles(cssEntries).then(function () {
        injectBody(doc, root, loader);
        root.setAttribute("data-asanai-phase", "text");
        focusLoaderOnStage(root);
        // Size the div to the text as soon as the markup is in place; the demo
        // is sized later when the scripts have mounted it.
        fitHeight(root, true);
        var previewFallback = Promise.resolve();
        if (previewPromise && !doc.querySelector(".asanai-eoy-preview")) {
          previewFallback = Promise.race([
            previewPromise.then(function (all) {
              if (all) insertPreview(root, all, previewDay, previewLang);
            }),
            new Promise(function (resolve) { setTimeout(resolve, 300); })
          ]);
        }
        return previewFallback.then(function () {
          headScripts.forEach(runInline);
          if (typeof window.EOY_DAY !== "number") {
            var day = (srcPath.match(/(?:^|\/)(\d+)(?:\?|$)/) || [])[1];
            if (day) window.EOY_DAY = parseInt(day, 10);
          }
          return loadScripts(doc);
        });
      }).then(function (errors) {
        if (errors.length) console.warn("[asanai-eoy] some scripts failed", errors);
        if (window.LearnSys && typeof window.LearnSys.go === "function") {
          try { window.LearnSys.go(0, 0, 0); } catch (error) {
            console.error("[asanai-eoy] demo re-render failed", error);
          }
        }
        root.setAttribute("data-asanai-phase", "demo");
        return waitForLesson(root);
      }).then(function (ok) {
        if (!ok) {
          fail("Lesson did not finish loading.");
          return;
        }
        finish(root, loader);
      });
    }
  }

  function applyStyles(entries) {
    var fetches = entries.map(function (entry) {
      if (!entry.href) return Promise.resolve(entry.text || "");
      var url = resolveWithProxy(entry.href);
      return fetch(url, { credentials: "same-origin" })
        .then(function (response) { return response.ok ? response.text() : ""; })
        .catch(function () { return ""; });
    });
    return Promise.all(fetches).then(function (texts) {
      var root = window.__ASANAI_EOY_ROOT__;
      if (!root) return;
      var css = texts.map(function (text) { return scopeCss(text, "#" + root.id); }).join("\n")
        .replace(/(\d*\.?\d+)(vw|vh)\b/g, function (match, number, unit) { return number + "cq" + unit; });
      var style = document.createElement("style");
      style.setAttribute("data-asanai-eoy-css", "1");
      style.textContent = css;
      document.head.appendChild(style);

      var layoutStyle = document.createElement("style");
      layoutStyle.setAttribute("data-asanai-eoy-layout", "1");
      layoutStyle.textContent = "#" + root.id + " .ls-body{max-width:none!important}"
        + "#" + root.id + " .ls-text-scroll{max-width:none!important;height:auto!important;overflow:visible!important}"
        + "@container (max-width:980px){#" + root.id
        + " .ls-main{display:flex!important;flex-direction:column!important}"
        + "#" + root.id + " .ls-text{display:block!important;flex:0 0 auto!important;max-height:none!important}"
        + "#" + root.id + " .ls-text-scroll{height:auto!important;overflow:visible!important}"
        + "#" + root.id + " .ls-stage{flex:1 1 0!important;min-height:0!important}"
        + "#" + root.id + " .ls-text-mobile-head,#" + root.id + " .ls-text-toggle{display:none!important}"
        + "#" + root.id + " .ls-app.is-text-open .ls-text{position:static!important;inset:auto!important;"
        + "z-index:auto!important;border:0!important;overflow:visible!important}}";
      document.head.appendChild(layoutStyle);
    });
  }

  function injectBody(doc, root, loader) {
    var early = root.querySelector("[data-asanai-early]");
    if (early && early.parentNode) early.parentNode.removeChild(early);
    var body = doc.body;
    var fragment = document.createDocumentFragment();
    Array.prototype.forEach.call(body.childNodes, function (node) {
      if (node.nodeType === 1) {
        var tag = node.tagName;
        if (tag === "SCRIPT") return;
        if (node.id === "ls-page-loader" || node.id === "asanai-screen-loader") return;
      }
      fragment.appendChild(document.importNode(node, true));
    });
    root.insertBefore(fragment, loader);
  }

  function runInline(code) {
    if (!code || !code.trim()) return;
    var script = document.createElement("script");
    script.text = code;
    document.head.appendChild(script);
    script.parentNode.removeChild(script);
  }

  function loadScripts(doc) {
    var errors = [];
    var seen = {};
    var list = Array.prototype.slice.call(doc.querySelectorAll("script[src]"));
    var earlyOrder = ["site.js", "learnsys-visuals.js", "learnsys-scene-kit.js", "eoy-loading.js", "learnsys.js", "data.js"];
    function baseName(src) {
      var path = String(src || "").split("?")[0];
      return path.slice(path.lastIndexOf("/") + 1);
    }
    function skip(src) {
      return /\/frame-height\.js(?:\?|$)/i.test(src) || /\/nav-fix\.js(?:\?|$)/i.test(src)
        || /\/wordpress-embed\.js(?:\?|$)/i.test(src);
    }
    var early = [], rest = [];
    list.forEach(function (el) {
      var src = el.getAttribute("src");
      if (!src || skip(src)) return;
      if (earlyOrder.indexOf(baseName(src)) >= 0) early.push(el);
      else rest.push(el);
    });
    early.sort(function (a, b) {
      return earlyOrder.indexOf(baseName(a.getAttribute("src")))
        - earlyOrder.indexOf(baseName(b.getAttribute("src")));
    });
    function loadOne(el) {
      var src = el.getAttribute("src");
      if (!src || seen[src]) return Promise.resolve();
      seen[src] = true;
      var url = resolveWithProxy(src);
      if (!url) { errors.push(src); return Promise.resolve(); }
      return new Promise(function (resolve) {
        var script = document.createElement("script");
        script.src = url;
        script.async = false;
        script.onload = function () { script.parentNode && script.parentNode.removeChild(script); resolve(); };
        script.onerror = function () {
          script.parentNode && script.parentNode.removeChild(script);
          errors.push(url);
          resolve();
        };
        document.head.appendChild(script);
      });
    }
    function run(group) {
      return Promise.all(group.map(function (el) { return loadOne(el); }));
    }
    return run(early).then(function () {
      var root = window.__ASANAI_EOY_ROOT__;
      if (root) {
        focusLoaderOnStage(root);
        root.setAttribute("data-asanai-phase", "text");
      }
      return new Promise(function (resolve) {
        var done = false;
        function finish() { if (done) return; done = true; resolve(); }
        if (window.requestAnimationFrame) {
          requestAnimationFrame(function () { requestAnimationFrame(finish); });
        }
        setTimeout(finish, 120);
      });
    }).then(function () {
      return run(rest);
    }).then(function () { return errors; });
  }

  function waitForLesson(root) {
    var started = Date.now();
    return new Promise(function (resolve) {
      (function check() {
        if (window.LearnSys && root.querySelector("#ls-title")) { focusLoaderOnStage(root); return resolve(true); }
        if (Date.now() - started > 20000) return resolve(false);
        setTimeout(check, 100);
      })();
    });
  }

  function finish(root, loader) {
    if (root.__asanaiFinished) return;
    root.__asanaiFinished = true;
    clearLoaderTimers(root);
    try {
      if (window.TM && typeof window.TM.initPage === "function" && !root.__asanaiPageInit) {
        root.__asanaiPageInit = true;
        window.TM.initPage();
      }
    } catch (error) {
      console.error("[asanai-eoy] initPage failed", error);
    }
    root.setAttribute("data-asanai-phase", "ready");
    root.classList.add("ls-loaded");
    window.__lsPageReady = true;
    bindAutoFit(root);
    var settle = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    Promise.race([settle, new Promise(function (resolve) { setTimeout(resolve, 1500); })]).then(function () {
      fitHeight(root);
      setTimeout(function () {
        loader.classList.add("is-done");
        if (loader.__asanaiAnim) loader.__asanaiAnim.stop();
        setTimeout(function () {
          if (loader.__asanaiAnim) { loader.__asanaiAnim.destroy(); loader.__asanaiAnim = null; }
          if (loader.parentNode) loader.parentNode.removeChild(loader);
        }, 160);
      }, 30);
    });
  }

  whenReady(start);
})();
