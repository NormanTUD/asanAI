<?php
$GLOBALS["loaded_js"] = [];
$GLOBALS["debug_mode"] = false;
require_once __DIR__ . '/lib/analytics.php';

/* ── Blog-Standardserif (globaler Umschalter) ─────────────────
   "utopia"          → Lingua Franca (LaTeX-"fourier"-Look =
                       Adobe Utopia; kräftiger als Computer Modern)
   "computer-modern" → Computer Modern (colah.github.io-Look)
   Wert ändern = Font site-weit umstellen. */
$GLOBALS["blog_font"] = "utopia";

function blog_font_stack() {
	$stacks = [
		"utopia"          => '"Lingua Franca", "CMS", "Source Serif 4", Charter, "Bitstream Charter", Cambria, Georgia, serif',
		"computer-modern" => '"CMS", "Source Serif 4", Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif',
	];
	$key = $GLOBALS["blog_font"] ?? "computer-modern";
	return $stacks[$key] ?? $stacks["computer-modern"];
}

/* Injected in <head> directly after the style.css <link> so it
   wins the cascade and can override the --mn-font-* variables
   defined on html in style.css. Also preloads the regular face so
   the webfont download starts in parallel with the HTML parse and
   is normally ready by the time the loader is dismissed. */
function print_font_override() {
	$isUtopia = ($GLOBALS["blog_font"] ?? "") === "utopia";
	$stack = blog_font_stack();
	$extra = $isUtopia
		? "blockquote{font-family:'Lingua Franca';font-style:italic;}"
		: "";
	$preload = $isUtopia ? "fonts/LinguaFranca-Regular.woff2" : "fonts/cmunrm.woff";
	$mime    = str_ends_with($preload, ".woff2") ? "font/woff2" : "font/woff";
	// Faces runPostLoad() force-loads before dismissing the spinner —
	// the browser defers font downloads for off-viewport text, so the
	// drop cap / small caps / bold-italic below the fold would pop in
	// late on scroll without this.
	$specs = $isUtopia
		? ['400 1em "Lingua Franca"', 'italic 400 1em "Lingua Franca"', '700 1em "Lingua Franca"', 'italic 700 1em "Lingua Franca"']
		: ['400 1em CMS', 'italic 400 1em CMS', '700 1em CMS', 'italic 700 1em CMS', '400 1em CMSS', '700 1em CMSS'];
	$specs[] = '1em "Floral Capitals"';
	$specs[] = '1em Temml';
	print("<link rel='preload' href='$preload' as='font' type='$mime' crossorigin>\n");
	print("<script>window.__blogFontSpecs=" . json_encode($specs) . ";</script>\n");
	$headingStack = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
	print("<style>html{--mn-font-heading:$headingStack;--mn-font-body:$stack;--mn-font-prose:$stack;}$extra</style>\n");
}

/**
 * Renders a group of tabs where only one can be active at a time.
  * @param  array  $tabs     Associative array: ["Tab Title" => "HTML Content"]
 * @param string $groupId  A unique string for this group (to prevent interference with others)
 */
function render_gem_tabs($tabs, $groupId = 'tabgroup') {
	if (empty($tabs)) return '';

	// Generate a unique suffix if multiple groups exist on one page
	$uniqueHash = substr(md5(serialize($tabs) . $groupId), 0, 12);

	echo '<div class="gem-tab-container">';

	$index = 0;
	foreach ($tabs as $title => $content) {
		$tabId = "tab-" . $uniqueHash . "-" . $index;
		$checked = ($index === 0) ? 'checked' : ''; // First tab open by default

		// 1. The Hidden Radio Button
		// The 'name' must be the same for all items in THIS group,
		// but different from other groups on the page.
		echo '<input type="radio"
			id="' . htmlspecialchars($tabId) . '"
			name="gem-group-' . $uniqueHash . '"
			class="gem-tab-state"
				' . $checked . '>';

		// 2. The Label (The clickable tab)
		echo '<label for="' . htmlspecialchars($tabId) . '" class="gem-tab-trigger">'
			. htmlspecialchars($title) .
			'</label>';

		// 3. The Content Panel
		echo '<div class="gem-tab-panel">' . $content . '</div>';

		$index++;
	}

	echo '</div>';
	if (!isset($GLOBALS['_gem_tabs_script_loaded'])) {
		$GLOBALS['_gem_tabs_script_loaded'] = true;
		echo '<script>
			window.addEventListener(\'load\', async () => {
				addCopyButtons();
			});
		</script>';
	}
}

function js($file, $loaderLabel = null, $defer = false) {
	// 1. Normalize file extension
	if (!str_ends_with($file, '.js') && !str_starts_with($file, 'http')) {
		$file .= ".js";
	}

	// 2. Prevent double loading
	if (!in_array($file, $GLOBALS["loaded_js"])) {
		$should_load = false;
		$is_proxy = str_starts_with($file, 'asanai_blog_proxy');
		$is_url   = str_starts_with($file, 'http');

		// Anchor local file lookups to this file's directory so behavior
		// does not depend on the current working directory.
		$abs    = (!$is_proxy && !$is_url) ? __DIR__ . '/' . $file : null;
		$exists = $abs !== null && file_exists($abs);

		if ($is_proxy || $exists) {
			$should_load = true;
		}

		if ($should_load) {
			$deferAttr = $defer ? " defer" : "";
			$v = $exists ? "?v=" . filemtime($abs) : "";
			print("<script src='$file$v'$deferAttr></script>\n");
			$GLOBALS["loaded_js"][] = $file;

			// 3. Check for module loader function pattern
			if ($exists) {
				$content = file_get_contents($abs);
				if (preg_match('/(?:async\s+)?function\s+(load\w+Module)\s*\(/', $content, $matches)) {
					$functionName = $matches[1];

					// Use the headline passed from incl(), or extract from JS, or fallback to function name
					if ($loaderLabel === null) {
						if (preg_match('/updateLoadingStatus\s*\(\s*["\']Loading section about (.+?)\.\.\.["\']/', $content, $labelMatch)) {
							$loaderLabel = $labelMatch[1];
						} else {
							$loaderLabel = $functionName;
						}
					}

					// Strip any LaTeX ($...$) from the label for clean display
					$cleanLabel = preg_replace('/\$[^$]*\$/', '', $loaderLabel);
					$cleanLabel = trim($cleanLabel);

					$safeSectionLabel = htmlspecialchars(addslashes($cleanLabel), ENT_QUOTES);

					print("<script>
						if (!window.__moduleLoaderQueue) window.__moduleLoaderQueue = [];
					if (!window.__moduleLoaderNames) window.__moduleLoaderNames = [];
					window.__moduleLoaderQueue.push($functionName);
					window.__moduleLoaderNames.push('$safeSectionLabel');
					</script>\n");
				}
			}
		} elseif ($GLOBALS["debug_mode"]) {
			echo "\n";
		}
	}
}

function css($file) {
	if (!str_ends_with($file, '.css') && !str_starts_with($file, 'http')) {
		$file .= ".css";
	}

	// Anchor local file lookups to this file's directory (see js()).
	$abs    = !str_starts_with($file, 'http') ? __DIR__ . '/' . $file : null;
	$exists = $abs !== null && file_exists($abs);

	$v = $exists ? "?v=" . filemtime($abs) : "";

	print("<link rel='stylesheet' href='$file$v' type='text/css' media='all'>\n");
}

function incl($headline, $base_name) {
	$js_file  = $base_name . ".js";
	$php_file = __DIR__ . '/' . $base_name . ".php";

	// Pass the headline so js() can use it as the loader label
	js($js_file, $headline);

	if (!file_exists($php_file)) {
		die("Error: PHP file '$php_file' for section '$headline' is missing!");
	}

	$allOpen = isset($_GET['showall']);
	$thisOpen = (isset($_GET['open']) && $_GET['open'] == $base_name);

	$isOpen = ($allOpen || $thisOpen) ? " open" : "";

	print("<h1>" . htmlspecialchars($headline, ENT_QUOTES) . "</h1>\n");
	include($php_file);
}

function print_citation_icon_guard(): void {
	static $printed = false;
	if ($printed) {
		return;
	}
	$printed = true;
	print("<style id='mn-citation-icon-guard'>"
		. "#contents .external_link_icon{display:inline-flex!important;width:.72em!important;height:.72em!important;max-width:.72em!important;max-height:.72em!important;overflow:hidden!important;vertical-align:-.06em!important;margin-left:.2rem!important;}"
		. "#contents .external_link_icon svg{display:block!important;width:.72em!important;height:.72em!important;max-width:.72em!important;max-height:.72em!important;}"
		. "#contents .bibtexify_auto_link_icon{display:inline!important;white-space:nowrap!important;text-decoration:none!important;}"
		. ".cite-tail{white-space:nowrap!important;}"
		. "</style>\n");
}

function print_critical_boot_css(): void {
	static $printed = false;
	if ($printed) {
		return;
	}
	$printed = true;
	$bg = get_theme_class() === 'dark' ? '#0f172a' : '#FAF8F1';
	print("<style id='mn-critical-boot'>#loader{position:fixed;inset:0;z-index:9999;background-color:$bg;}html:not(.is-ready) .site-footer{visibility:hidden;}</style>\n");
}

function print_pwa_head(): void {
	static $printed = false;
	if ($printed) {
		return;
	}
	$printed = true;
	print("<link rel='manifest' href='manifest.webmanifest'>\n");
	print("<link rel='apple-touch-icon' sizes='180x180' href='pwa/apple-touch-icon-180.png'>\n");
	print("<meta name='application-name' content='Nothing to LLMs'>\n");
	print("<meta name='mobile-web-app-capable' content='yes'>\n");
	print("<meta name='apple-mobile-web-app-capable' content='yes'>\n");
	print("<meta name='apple-mobile-web-app-status-bar-style' content='black-translucent'>\n");
}

function load_base_js ($defer = false) {
	print_critical_boot_css();
	print_pwa_head();
	js("feedback_capture", null, $defer);
	js("temml.min", null, $defer);
	js("bpe", null, $defer);
	css("Temml-Local.min");
	js("start", null, $defer);
	js("effects", null, $defer);
	css("prism-tomorrow.min.css");
	css("style");
	print_citation_icon_guard();
	print_font_override();
	js("view_transitions", null, false);
	js("echarts.min", null, $defer);
	js("echarts-gl.min.js", null, $defer);
	js("prism.min", null, $defer);
	js("prism-python.min", null, $defer);
	js("prism-json.min", null, $defer);
	js("sidenotes", null, $defer);
	js("literature", null, $defer);
	js("citation_graph", null, $defer);
	js("jquery-3.7.1.min", null, $defer);
	js("plotly-2.24.1.min", null, $defer);
	js("tf.min", null, $defer);
	js("marked.min", null, $defer);
	js("toc", null, $defer);
	js("fcnn_visualization", null, $defer);
	js("init", null, $defer);
	js("cluster", null, $defer);
	js("polish", null, $defer);
	js("layout_guardrail", null, $defer);
	js("math_guardrail", null, $defer);
	js("typography_fix", null, $defer);
	js("helper", null, $defer);
	js("master_vis", null, $defer);
	js("loader", null, $defer);
	js("three.min", null, $defer);
	js("search", null, $defer);
	js("semantic_search", null, $defer);
	js("rag_chat", null, $defer);
	js("topics", null, $defer);
	js("keypoint", null, $defer);
	js("progress_tracker", null, $defer);
	if (!mn_analytics_is_kill_switched()) {
		js("analytics", null, $defer);
		mn_analytics_print_config();
	}
	mn_feedback_print_config();
	js("organic-network", null, $defer);

	$files = glob(__DIR__ . "/modules/*.js");

	if ($files) {
		foreach ($files as $file) {
			$name = basename($file, ".js");
			js("modules/$name", null, $defer);
		}
	}
	js("pwa", null, $defer);
?>
	<script>
		window.__mnSharedShell = true;
		const labelMap = <?php echo json_encode(get_ai_course_labels()); ?>;
		// Wrappers (not bare references): when load_base_js(true) defers the
		// base scripts, sendHeight/loader_fn do not exist yet at registration.
		window.addEventListener('load', function () { sendHeight(); });
		window.addEventListener('resize', function () { sendHeight(); });

		// Coordination flags
		let _modulesLoaded = false;
		let _windowLoaded = false;
		let _postLoadDone = false;

		window.__mnTidyCitationIcons = function () {
			var icons = document.querySelectorAll('.bibtexify_auto_link_icon');
			for (var i = 0; i < icons.length; i++) {
				var icon = icons[i];
				var box = icon.querySelector('.external_link_icon');
				var svg = icon.querySelector('svg');
				if (box) {
					box.style.setProperty('display', 'inline-flex', 'important');
					box.style.setProperty('width', '0.72em', 'important');
					box.style.setProperty('height', '0.72em', 'important');
					box.style.setProperty('max-width', '0.72em', 'important');
					box.style.setProperty('max-height', '0.72em', 'important');
					box.style.setProperty('overflow', 'hidden', 'important');
					box.style.setProperty('vertical-align', '-0.06em', 'important');
					box.style.setProperty('margin-left', '0.2rem', 'important');
				}
				if (svg) {
					svg.setAttribute('width', '13');
					svg.setAttribute('height', '13');
					svg.style.setProperty('display', 'block', 'important');
					svg.style.setProperty('width', '0.72em', 'important');
					svg.style.setProperty('height', '0.72em', 'important');
					svg.style.setProperty('max-width', '0.72em', 'important');
					svg.style.setProperty('max-height', '0.72em', 'important');
				}
				if (icon.parentElement && !icon.parentElement.classList.contains('cite-tail')
					&& icon.previousSibling && icon.previousSibling.nodeType === 3) {
					var prev = icon.previousSibling;
					var m = /^(.*?)(\S+)\s*$/.exec(prev.nodeValue);
					if (m && !/[<>]/.test(m[2])) {
						prev.nodeValue = m[1];
						var tail = document.createElement('span');
						tail.className = 'cite-tail';
						tail.style.whiteSpace = 'nowrap';
						tail.appendChild(document.createTextNode(m[2]));
						icon.parentNode.insertBefore(tail, icon);
						tail.appendChild(icon);
					}
				}
			}
		};

		async function runPostLoad() {
			// Only run when BOTH conditions are met, and only once
			if (!_modulesLoaded || !_windowLoaded || _postLoadDone) return;
			_postLoadDone = true;

			try {
				/* Sidenote extraction MUST run BEFORE bibtexify so that
				   citations inside sidenote arguments get picked up by
				   the same pass. The sidenote content is stashed in
				   hidden .sidenote-source.md containers that the main
				   pipelines walk into automatically.

				   IMPORTANT: extract() is invoked ONCE via the
				   DOMContentLoaded handler below (see comment near the
				   addEventListener call). It must NOT run a second time
				   here — doing so would reset the in-memory store and
				   lose track of the markers we already inserted on the
				   first run. We therefore check `_sidenotesExtracted` to
				   avoid double-extraction.                                  */
				if (!window._sidenotesExtracted &&
				    window.BlogSidenotes && BlogSidenotes.extract) {
					BlogSidenotes.extract();
					window._sidenotesExtracted = true;
				}
				await bibtexify();
				renderMarkdown();
				if (typeof render_temml === "function") render_temml();
				if (window.BlogSidenotes && BlogSidenotes.finalize) {
					BlogSidenotes.finalize();
				}
				postLoadInit();
				make_external_a_href_target_blank();
				window.__mnTidyCitationIcons();
				setTimeout(window.__mnTidyCitationIcons, 0);
				if (!window.__mnCitationIconObserver && document.getElementById('contents') && window.MutationObserver) {
					var citationTarget = document.getElementById('contents');
					var citationPending = false;
					window.__mnCitationIconObserver = new MutationObserver(function () {
						if (citationPending) return;
						citationPending = true;
						window.requestAnimationFrame(function () {
							citationPending = false;
							window.__mnTidyCitationIcons();
						});
					});
					window.__mnCitationIconObserver.observe(citationTarget, { childList: true, subtree: true });
				}
				// Keep the loader on screen until EVERY face the page
				// can use has actually arrived. The browser defers font
				// downloads for text outside the viewport, so the drop
				// cap (Floral Capitals), the first-line small caps and
				// bold/italic below the fold used to pop in late on
				// scroll. Force-loading them here (window.__blogFontSpecs
				// is set in <head>) makes the first paint final. Hard-
				// capped so a stalled download can never hold the page.
				if (document.fonts && document.fonts.load) {
					const fontJobs = (window.__blogFontSpecs || []).map(function (spec) {
						return document.fonts.load(spec, 'AaHäöüß 0123').catch(function () {});
					});
					await Promise.race([
						Promise.all(fontJobs),
						new Promise(function (r) { setTimeout(r, 4000); }),
					]);
				}
				revealContent();
				sendHeight();
			} catch (error) {
				console.error("Initialization failed:", error);
				updateLoadingStatus(`Error loading page. Please refresh. ${error}`);
			}

			// Signal that the page is fully initialised. Listeners that
			// need to mount interactive content AFTER renderMarkdown() has
			// rewritten the .md innerHTML should hook in here, since the
			// canvas/element references they captured on DOMContentLoaded
			// point to detached nodes by now.
			window.__mnTidyCitationIcons();
			window.dispatchEvent(new CustomEvent('blogPostLoadComplete'));
		}

		window.addEventListener('DOMContentLoaded', function () { loader_fn(); });

		/* CRITICAL: Sidenote extraction must happen BEFORE init.js's
		   window.onload fires its renderMarkdown(). If marked.js runs
		   first, it MUNGES `\sidenote{…}` text in some edge cases,
		   leaving the directive unrecoverable.

		   DOMContentLoaded fires BEFORE 'load', and our addEventListener
		   here runs in registration order. Crucially, init.js does NOT
		   register a DOMContentLoaded handler — only a window.onload —
		   so this DOMContentLoaded handler fires before init.js's
		   renderMarkdown, ensuring sidenote extraction sees the raw
		   markdown before marked.js munges it.

		   We set `_sidenotesExtracted = true` here so the 'load'
		   handler's runPostLoad() does NOT call extract() a second
		   time (which would reset the store and lose the markers).  */
		window.addEventListener('DOMContentLoaded', function () {
			if (window.BlogSidenotes && BlogSidenotes.extract) {
				try {
					BlogSidenotes.extract();
					window._sidenotesExtracted = true;
				} catch (err) {
					console.error('[functions.php] BlogSidenotes.extract() threw:', err);
				}
			} else {
				console.warn('[functions.php] BlogSidenotes not available at DOMContentLoaded — extract() will be retried in runPostLoad. ' +
					'(This usually means sidenotes.js failed to load — check the Network tab.)');
			}
		});

		window.addEventListener('load', async (event) => {
			_windowLoaded = true;
			runPostLoad();
		});

		(function() {
			const startObserving = () => {
				if (!document.body) return;

				if (window.ResizeObserver) {
					const ro = new ResizeObserver(() => {
						sendHeight();
					});
					ro.observe(document.body);
				} else {
					setInterval(function () { sendHeight(); }, 1000);
				}
			};

			if (document.readyState === 'loading') {
				document.addEventListener('DOMContentLoaded', startObserving);
			} else {
				startObserving();
			}
		})();
	</script>
<?php
}

function server_php_self_ends_with_index_php() {
	if (!isset($_SERVER) || !is_array($_SERVER) || !array_key_exists('PHP_SELF', $_SERVER)) {
		return false;
	}

	$php_self = $_SERVER['PHP_SELF'];

	if (!is_string($php_self)) {
		return false;
	}

	$suffixes = ['index.php', 'index_full.php'];

	foreach ($suffixes as $suffix) {
		$suffix_length = strlen($suffix);
		if ($suffix_length > 0 && strlen($php_self) >= $suffix_length) {
			if (substr($php_self, -$suffix_length) === $suffix) {
				return true;
			}
		}
	}

	return false;
}

function call_js_if_matching_file_exists() {
	if (!isset($_SERVER)) {
		return false;
	}

	if (!is_array($_SERVER)) {
		return false;
	}

	if (!array_key_exists('SCRIPT_FILENAME', $_SERVER)) {
		return false;
	}

	$script_filename = $_SERVER['SCRIPT_FILENAME'];

	if (!is_string($script_filename)) {
		return false;
	}

	if (!file_exists($script_filename)) {
		return false;
	}

	$path_info = pathinfo($script_filename);

	if (!is_array($path_info)) {
		return false;
	}

	if (!array_key_exists('filename', $path_info)) {
		return false;
	}

	if (!array_key_exists('dirname', $path_info)) {
		return false;
	}

	$base_name = $path_info['filename'];
	$directory = $path_info['dirname'];

	if (!is_string($base_name) || $base_name === '') {
		return false;
	}

	if (!is_string($directory) || $directory === '') {
		return false;
	}

	$js_file = $directory . DIRECTORY_SEPARATOR . $base_name . '.js';

	if (!file_exists($js_file)) {
		return false;
	}

	if (!is_readable($js_file)) {
		return false;
	}

	js($base_name);

	return true;
}

function print_dynamic_title($tag = "title") {
	// Title comes from this file's own <!-- COURSE_METADATA: ... --> block.
	$script_filename = $_SERVER['SCRIPT_FILENAME'] ?? '';
	if (empty($script_filename)) return;

	$content = @file_get_contents($script_filename);
	if (!$content) return;

	$pattern = '/<!--\s*\n?\s*COURSE_METADATA:\s*\n((?:.*\n)*?)\s*-->/';
	if (!preg_match($pattern, $content, $matches)) return;

	if (!preg_match('/^title:\s*(.+?)\s*$/m', $matches[1], $title_match)) return;

	$headline = $title_match[1];
	if ($tag == "title") {
		$headline = str_replace('$', '', $headline);
	}

	echo "<$tag>" . htmlspecialchars($headline, ENT_QUOTES) . "</$tag>\n";
}

function get_ai_course_labels() {
	$labelsMap = [];

	// 1. Build the file list from the course metadata (index_full derives
	// its incl() calls the same way now), plus the intro lesson which is
	// deliberately kept out of the part/order metadata.
	$files = ['intro'];
	foreach (parse_course_metadata() as $part => $modules) {
		foreach ($modules as $module) {
			$files[] = $module['slug'];
		}
	}

	foreach ($files as $fileName) {
		$fullPath = __DIR__ . '/' . $fileName . ".php";

		if (file_exists($fullPath)) {
			$fileContent = file_get_contents($fullPath);

			// 2. Suche nach \label{name}
			// Erlaubt Buchstaben, Zahlen, Bindestriche und Unterstriche
			preg_match_all('/\\\\label\{([a-zA-Z0-9\-_:]+)\}/', $fileContent, $labelMatches);

			foreach ($labelMatches[1] as $label) {
				$labelsMap[$label] = $fileName;
			}
		}
	}

	return $labelsMap;
}

function parse_course_metadata() {
	$modules = glob(__DIR__ . '/*.php');
	$results = [];

	foreach ($modules as $file) {
		$name = basename($file, ".php");
		$base_dir = basename(__DIR__);
		if ($name === "index" || $name === "index_full" || $name === "functions" || $name === "asanai_blog_proxy" || $name === "graph" || $name === "intro") continue;

		$content = file_get_contents($file);
		$pattern = '/<!--\s*\n?\s*COURSE_METADATA:\s*\n((?:.*\n)*?)\s*-->/';
		if (!preg_match($pattern, $content, $matches)) continue;

		$metaRaw = $matches[1];
		$meta = [];
		foreach (explode("\n", $metaRaw) as $line) {
			$line = trim($line);
			if (preg_match('/^(\w+):\s*(.+)$/', $line, $m)) {
				$key = $m[1];
				$meta[$key] = trim($m[2]);
			}
		}

		if (isset($meta['title']) && isset($meta['part'])) {
			$meta['slug'] = $name;
			$meta['part'] = (int)$meta['part'];
			$meta['order'] = isset($meta['order']) ? (int)$meta['order'] : 999;
			$meta['featured'] = isset($meta['featured']) && $meta['featured'] === 'true';
			$meta['url'] = ($base_dir === 'blog') ? $name : "blog/$name";
			$results[] = $meta;
		}
	}

	// Sort by part first, then by order within the part. This guarantees
	// parts always appear in numeric order and modules within a part in
	// their intended sequence, regardless of the absolute order values.
	usort($results, fn($a, $b) => [$a['part'], $a['order']] <=> [$b['part'], $b['order']]);

	$grouped = [];
	foreach ($results as $m) {
		$grouped[$m['part']][] = $m;
	}

	return $grouped;
}

function render_course_tile($m) {
	$classes = 'course-tile';
	if ($m['featured']) $classes .= ' course-tile-featured';
	$iconHtml = $m['icon'] ?? '&#128193;';
	$descHtml = $m['description'] ?? '';
	$topicsAttr = '';
	if (!empty($m['topics'])) {
		$topicsAttr = ' data-topics="' . htmlspecialchars($m['topics']) . '"';
	}
	// `tags:` (a lesson's tone categories — math-heavy, logic-heavy, …)
	// feeds the 3-state dimming in topics.js, independently of `topics:`.
	$tagsAttr = '';
	if (!empty($m['tags'])) {
		$tagsAttr = ' data-tags="' . htmlspecialchars($m['tags']) . '"';
	}
	// `math:` (optional, int 0-100) sets the minimum math-comfort level
	// required for the tile to be shown at full opacity on the index page.
	$mathAttr = '';
	if (!empty($m['math'])) {
		$mathAttr = ' data-mathlevel="' . htmlspecialchars($m['math']) . '"';
	}
	echo '<a href="' . htmlspecialchars($m['url']) . '" class="' . $classes . '"'
		. ' style="--tile-accent: var(--mn-' . htmlspecialchars($m['color']) . ')"'
		. $topicsAttr . $tagsAttr . $mathAttr . '>';
	echo '<div class="course-tile-icon">' . $iconHtml . '</div>';
	echo '<h3>' . htmlspecialchars($m['title']) . '</h3>';
	echo '<p>' . $descHtml . '</p>';
	echo '</a>';
}

function get_string_of_file_or_die($file) {
	if(!file_exists($file)) {
		die(">$file< does not exist.");
	}

	if(!is_readable($file)) {
		die(">$file< is not readable");
	}

	return file_get_contents($file);
}

if(!server_php_self_ends_with_index_php()) {
	$themeClass = get_theme_class();
	$cookieTheme = $_COOKIE['theme'] ?? '';
?>
<!DOCTYPE html>
<html lang="en" class="<?php echo $themeClass; ?>">
	<head>
		<meta charset="UTF-8">
		<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
		<meta name="referrer" content="strict-origin-when-cross-origin">
		<meta name="theme-color" content="<?php echo $themeClass === 'dark' ? '#0f172a' : '#FAF8F1'; ?>">
		<link rel="icon" type="image/x-icon" href="favicon.ico">
		<script>
		function toggleTheme() {
			var html = document.documentElement;
			var isDark = !html.classList.contains('dark');
			if (isDark) {
				html.classList.add('dark');
			} else {
				html.classList.remove('dark');
			}
			var btn = document.getElementById('theme-toggle');
			if (btn) btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
			var meta = document.querySelector('meta[name="theme-color"]');
			if (meta) meta.content = isDark ? '#0f172a' : '#FAF8F1';
			document.cookie = 'theme=' + (isDark ? 'dark' : 'light') + '; path=/; max-age=' + 60*60*24*365;
		}
		// Apply system preference on first load if no cookie.
		// Dark is the default theme; we only save 'dark' explicitly when
		// the OS asks for it (so the saved choice reflects user intent).
		// A user who has clicked light first will have a 'light' cookie
		// that takes priority above this check.
		(function() {
			if (document.cookie.indexOf('theme=') === -1) {
				var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
				if (prefersDark) document.cookie = 'theme=dark; path=/; max-age=' + 60*60*24*365;
			}
		})();
		// Reader mode: localStorage-backed. Pure UI preference; we
		// don't need to ship it to the server, so no cookie.
		function toggleReaderMode() {
			var html = document.documentElement;
			var on = !html.classList.contains('reader-mode');
			if (on) html.classList.add('reader-mode');
			else html.classList.remove('reader-mode');
			var btn = document.getElementById('reader-toggle');
			if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
			try { localStorage.setItem('readerMode', on ? '1' : '0'); } catch (e) {}
			var meta = document.querySelector('meta[name="theme-color"]');
			if (meta && on) {
				meta.content = html.classList.contains('dark') ? '#10172a' : '#F8F2E4';
			}
		}
		(function() {
			try {
				if (localStorage.getItem('readerMode') === '1') {
					document.documentElement.classList.add('reader-mode');
				}
			} catch (e) {}
		})();
<?php if (pathinfo((string) ($_SERVER['SCRIPT_FILENAME'] ?? ''), PATHINFO_FILENAME) === 'transformer'): ?>
		// Full-width math/demo mode: widen the content shell so plots,
		// formulas and labs can use the page width, while prose keeps
		// its readable measure. Pure UI preference, localStorage-backed.
		function toggleWideMath() {
			var html = document.documentElement;
			window.__layoutGuardrailHold = true;
			var on = !html.classList.contains('wide-math');
			if (on) html.classList.add('wide-math');
			else html.classList.remove('wide-math');
			var btn = document.getElementById('wide-toggle');
			if (btn) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
			try { localStorage.setItem('wideMath', on ? '1' : '0'); } catch (e) {}
			window.dispatchEvent(new Event('resize'));
			setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 120);
			setTimeout(function () {
				if (window.Plotly && Plotly.Plots) {
					document.querySelectorAll('.js-plotly-plot').forEach(function (el) {
						try { Plotly.Plots.resize(el); } catch (e) {}
					});
				}
			}, 180);
			setTimeout(function () {
				window.__layoutGuardrailHold = false;
				window.dispatchEvent(new Event('resize'));
				if (typeof window.__layoutGuardrailCheck === 'function') {
					window.__layoutGuardrailCheck();
				}
			}, 1400);
		}
		(function() {
			try {
				if (localStorage.getItem('wideMath') === '1') {
					document.documentElement.classList.add('wide-math');
				}
			} catch (e) {}
			document.addEventListener('DOMContentLoaded', function () {
				var btn = document.getElementById('wide-toggle');
				if (btn) btn.setAttribute('aria-pressed', document.documentElement.classList.contains('wide-math') ? 'true' : 'false');
			});
		})();
<?php endif; ?>
		// Keyboard shortcut: `r` toggles reader mode (ignored while
		// typing in inputs / textareas).
		document.addEventListener('keydown', function (ev) {
			if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
			var t = ev.target;
			if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
			if (ev.key === 'r' || ev.key === 'R') {
				ev.preventDefault();
				toggleReaderMode();
			}
		});
		</script>
<?php
		print_dynamic_title();
		load_base_js();
		call_js_if_matching_file_exists();
?>
	</head>
	<body>
		<a class="cl-skip" href="#contents">Skip to content</a>
		<button id="drawer-toggle" aria-label="Open course modules" title="Course modules" aria-haspopup="dialog" aria-controls="drawer-panel" aria-expanded="false">&#9776;</button>
		<button id="search-trigger" class="search-trigger" aria-label="Search" title="Search (Ctrl+K or /)" aria-haspopup="dialog" aria-controls="search-overlay" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg></button>
		<?php render_theme_toggle(); ?>
		<?php render_topics_toggle(); ?>
		<?php render_paths_toggle(); ?>
		<?php render_reader_toggle(); ?>
		<?php render_wide_toggle(); ?>
		<?php render_drawer(); ?>
		<div id="loader" role="status" aria-live="polite" aria-label="Loading course content">
			<div class="spinner" aria-hidden="true"></div>
			<p id="loader-status">Initializing AI Course...</p>
			<div id="loader-checklist" aria-hidden="true"></div>
		</div>


		<div id="contents" role="main" tabindex="-1" style="display: none">
<?php
		render_home_link();
		print_dynamic_title("h1");
		$navData = get_module_nav_data();
		echo '<script>window.__moduleNavData = ' . json_encode($navData) . ';</script>';

		// Close #contents and append the footer at the very end of the page.
		// The source templates never close #contents themselves; doing it here
		// keeps the footer after the sources/footnotes that JS appends inside it.
		register_shutdown_function(static function (): void {
			echo '</div>' . "\n";
			render_site_footer();
		});
}


function hide_email($email) {
	$character_set = '&#' . implode(';&#', array_map('ord', str_split($email))) . ';';
	return $character_set;
}

function isCli(): bool
{
    if (strpos(php_sapi_name(), 'cli') !== false) {
        return true;
    }
    return false;
}

function get_theme_class(): string {
	$theme = $_COOKIE['theme'] ?? '';
	return $theme === 'light' ? '' : 'dark';
}

function get_module_nav_data(): array {
	$current = pathinfo($_SERVER['SCRIPT_FILENAME'] ?? '', PATHINFO_FILENAME);
	$grouped = parse_course_metadata();
	$linear = [];
	foreach ($grouped as $partNum => $modules) {
		foreach ($modules as $m) {
			$linear[] = $m;
		}
	}
	$idx = -1;
	foreach ($linear as $i => $m) {
		if ($m['slug'] === $current) { $idx = $i; break; }
	}
	return ['modules' => $linear, 'current' => $idx, 'parts' => course_part_titles()];
}

// Question of the day: one question from every "Check yourself" card in
// the course, chosen by date, so everyone sees the same one each day.
function render_daily_question(): void {
	$pool = [];
	foreach (parse_course_metadata() as $mods) {
		foreach ($mods as $m) {
			$src = @file_get_contents(__DIR__ . '/' . $m['slug'] . '.php');
			if ($src === false) continue;
			if (!preg_match_all('/<div class="mn-quiz" data-quiz="[^"]*"><script type="application\/json">(.*?)<\/script><\/div>/s', $src, $all)) continue;
			foreach ($all[1] as $json) {
				$data = json_decode($json, true);
				if (!is_array($data) || empty($data['questions'])) continue;
				foreach ($data['questions'] as $q) {
					if (isset($q['q'], $q['options'], $q['answer'])) $pool[] = ['q' => $q, 'title' => $m['title'], 'url' => $m['url']];
				}
			}
		}
	}
	if (!$pool) return;
	$day = date('Y-m-d');
	$pick = $pool[abs(crc32('mn-daily-' . $day)) % count($pool)];
	$data = [
		'kicker' => 'Question of the day',
		'title' => 'A new one every day',
		'questions' => [$pick['q']],
		'source' => ['href' => $pick['url'], 'title' => $pick['title']],
	];
	$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);
	echo '<div class="mn-quiz mn-quiz--daily" data-quiz="daily-' . $day . '"><script type="application/json">' . $json . '</script></div>';
}

function course_part_titles(): array {
	return [
		1 => ['title' => 'Foundations', 'desc' => 'Where we came from, what language is, and the mathematical bedrock beneath AI.'],
		2 => ['title' => 'How Neural Networks Learn', 'desc' => 'The learning algorithm step by step, from loss functions to live training.'],
		3 => ['title' => 'Deep Learning & Vision', 'desc' => 'Stacking layers, seeing images, and the engineering that makes depth possible.'],
		4 => ['title' => 'The Transformer Revolution', 'desc' => 'The architecture that changed everything — attention, embeddings, multimodal, diffusion, and the post-transformer alternatives.'],
		5 => ['title' => 'Making AI Useful', 'desc' => 'Fine-tuning, retrieval, search, safety, and the practical craft of working with LLMs.'],
		6 => ['title' => 'Bigger Questions', 'desc' => 'The global AI ecosystem, the displaced prerequisites, and the open problems at the frontier of AI.'],
	];
}

function render_module_nav(): void {
	$data = get_module_nav_data();
	if ($data['current'] < 0) return;
	$modules = $data['modules'];
	$idx = $data['current'];
	echo '<nav class="module-nav" aria-label="Lesson navigation">';
	if ($idx > 0) {
		$prev = $modules[$idx - 1];
		echo '<a href="' . htmlspecialchars($prev['url']) . '" class="module-nav-link module-nav-prev">'
			. '<span class="module-nav-arrow" aria-hidden="true">←</span>'
			. '<span class="module-nav-body">'
			. '<span class="module-nav-label">Previous</span>'
			. '<span class="module-nav-title">' . htmlspecialchars($prev['title']) . '</span>'
			. '</span></a>';
	} else {
		echo '<span></span>';
	}
	if ($idx < count($modules) - 1) {
		$next = $modules[$idx + 1];
		echo '<a href="' . htmlspecialchars($next['url']) . '" class="module-nav-link module-nav-next">'
			. '<span class="module-nav-body">'
			. '<span class="module-nav-label">Next</span>'
			. '<span class="module-nav-title">' . htmlspecialchars($next['title']) . '</span>'
			. '</span>'
			. '<span class="module-nav-arrow" aria-hidden="true">→</span></a>';
	} else {
		echo '<span></span>';
	}
	echo '</nav>';
}

/** URL of the course overview ("home"). Mirrors the convention in
    parse_course_metadata(): a directory literally named `blog` is served
    from the site root, any other name is reached through a `blog/` prefix. */
function blog_home_url(): string {
	$base_dir = basename(__DIR__);
	return $base_dir === 'blog' ? 'index.php' : 'blog/index.php';
}

/** Emitted as the first child of #contents on every subpage (the block
    above is skipped for index.php / index_full.php — those ARE the home).
    toc() deliberately inserts the TOC *after* this node, so it reads as a
    breadcrumb above the table of contents. The house is an inline SVG, not
    the ⌂ character: the serif webfonts (Lingua Franca / CMS) have no
    U+2302, and every other chrome button already ships an SVG icon. */
function render_home_link(): void {
	echo '<a id="lesson-home" class="lesson-home" href="' . htmlspecialchars(blog_home_url(), ENT_QUOTES) . '" title="Back to the course overview">'
		. '<svg class="lesson-home-ico" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
		. '<path d="m3 10 9-7 9 7"/><path d="M5 9.5V20a1 1 0 0 0 1 1h3.5v-5.5h5V21H18a1 1 0 0 0 1-1V9.5"/>'
		. '</svg><span>Home</span></a>';
}

/** Legal and accessibility links shown at the end of every page. The
    links point at the ScaDS.AI site and open in a new tab so a reader
    never loses their place in the course. */
function render_site_footer(): void {
	echo '<footer class="site-footer">'
		. '<nav class="site-footer-links" aria-label="Legal and accessibility">'
		. '<a href="https://scads.ai/imprint/" target="_blank" rel="noopener noreferrer">Imprint</a>'
		. '<span class="site-footer-sep" aria-hidden="true">&middot;</span>'
		. '<a href="https://scads.ai/privacy/" target="_blank" rel="noopener noreferrer">Privacy policy</a>'
		. '<span class="site-footer-sep" aria-hidden="true">&middot;</span>'
		. '<a href="https://scads.ai/accessibility/" target="_blank" rel="noopener noreferrer">Accessibility</a>'
		. '</nav></footer>' . "\n";
}

function render_drawer(): void {
	$grouped = parse_course_metadata();
	$current = pathinfo($_SERVER['SCRIPT_FILENAME'] ?? '', PATHINFO_FILENAME);
	echo '<div class="drawer-backdrop" id="drawer-backdrop" aria-hidden="true"></div>';
	echo '<div class="drawer-panel" id="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true" inert>';
	echo '<div class="drawer-header">';
	echo '<h2 id="drawer-title">Course Modules</h2>';
	echo '<button type="button" class="drawer-close" id="drawer-close" aria-label="Close course modules">&times;</button>';
	echo '</div>';
	echo '<div class="drawer-sections">';
	foreach ($grouped as $partNum => $modules) {
		echo '<div class="drawer-section">';
		echo '<div class="drawer-part-label">Part ' . $partNum . '</div>';
		foreach ($modules as $m) {
			$active = ($m['slug'] === $current) ? ' active' : '';
			$currentAttr = ($m['slug'] === $current) ? ' aria-current="page"' : '';
			echo '<a href="' . htmlspecialchars($m['url']) . '" class="drawer-module' . $active . '"' . $currentAttr . '>'
				. htmlspecialchars($m['title']) . '</a>';
		}
		echo '</div>';
	}
	echo '</div></div>';
}

function render_theme_toggle(): void {
	$pressed = get_theme_class() === 'dark' ? 'true' : 'false';
	echo '<button id="theme-toggle" type="button" aria-label="Toggle dark mode" aria-pressed="' . $pressed . '" title="Toggle dark mode">';
	echo '<span class="ti-sun" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></span>';
	echo '<span class="ti-moon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></span>';
	echo '</button>';
}

/**
 * 🎯 Top-right "pick your interests" toggle. The actual modal + badge
 * state is wired up by topics.js on DOMContentLoaded; this just
 * paints the button so it's visible immediately, before the heavy
 * modules finish loading.
 */
function render_topics_toggle(): void {
	echo '<button id="topics-toggle" type="button" aria-label="Choose your interests" aria-haspopup="dialog" aria-expanded="false" title="Choose your interests" onclick="if(window.BlogTopics){window.BlogTopics.openOverlay()}">';
	echo '<span class="ti-target" aria-hidden="true">';
	echo '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
	echo '<circle cx="12" cy="12" r="9"/>';
	echo '<circle cx="12" cy="12" r="5"/>';
	echo '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>';
	echo '</svg></span>';
	echo '</button>';
}

/**
 * Learning paths — a route icon in the top-right chrome, left of the
 * reader toggle; opens the paths window (modules/paths.js).
 */
function render_paths_toggle(): void {
	echo '<button id="paths-toggle" type="button" aria-label="Learning paths" aria-haspopup="dialog" aria-expanded="false" title="Learning paths" onclick="if(window.MNPaths){window.MNPaths.open()}">';
	echo '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
	echo '<circle cx="6" cy="19" r="2.2"/>';
	echo '<circle cx="18" cy="5" r="2.2"/>';
	echo '<path d="M8.2 19h8.3a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7h7.3"/>';
	echo '</svg>';
	echo '</button>';
}

/**
 * 📖 Reader mode toggle — strips chrome, widens the column one
 * step, bumps body font ~10 %, hides sidenotes / topic pill /
 * tile shimmer, and switches body text to left-aligned (justified
 * with hyphens becomes aggressive on very long paragraphs).
 * Pure CSS via `html.reader-mode`; state lives in localStorage so
 * it survives reloads and is per-tab. Keyboard shortcut: `R`.
 */
function render_reader_toggle(): void {
	echo '<button id="reader-toggle" type="button" aria-label="Toggle reader mode" aria-pressed="false" title="Reader mode (R)" onclick="toggleReaderMode()">';
	echo '<span class="ti-book" aria-hidden="true">';
	echo '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
	echo '<path d="M2 4h7a4 4 0 0 1 4 4v12"/>';
	echo '<path d="M22 4h-7a4 4 0 0 0-4 4v12"/>';
	echo '<path d="M2 4v16h7a4 4 0 0 0 4-4"/>';
	echo '<path d="M22 4v16h-7a4 4 0 0 1-4-4"/>';
	echo '</svg></span>';
	echo '</button>';
}

/**
 * Full-width math/demo toggle — sits left of the paths button. The
 * opt-in `html.wide-math` class widens the content shell for plots,
 * formula grids, tables and labs; prose stays at its reading measure.
 */
function render_wide_toggle(): void {
	if (pathinfo((string) ($_SERVER['SCRIPT_FILENAME'] ?? ''), PATHINFO_FILENAME) !== 'transformer') return;
	echo '<button id="wide-toggle" type="button" aria-label="Toggle full-width math and demos" aria-pressed="false" title="Full-width math and demos" onclick="toggleWideMath()">';
	echo '<span class="ti-wide" aria-hidden="true">';
	echo '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
	echo '<path d="M8 3H5a2 2 0 0 0-2 2v3"/>';
	echo '<path d="M16 3h3a2 2 0 0 1 2 2v3"/>';
	echo '<path d="M8 21H5a2 2 0 0 1-2-2v-3"/>';
	echo '<path d="M16 21h3a2 2 0 0 0 2-2v-3"/>';
	echo '</svg></span>';
	echo '</button>';
}

function render_constellation(): void {
	// Canvas-based hero decoration: organic-network.js paints a slowly
	// drifting graph of nodes & edges directly onto this canvas. It
	// self-sizes to the .course-hero and self-fades when scrolled past.
	echo '<canvas class="organic-network" aria-hidden="true"></canvas>';
	js("organic-network");
}

/* Server-rendered boot-screen title: paints with the loader on first
   paint — no JS required — using the same .intro-* classes/animation
   as modules/intro.js (which adopts it instead of rebuilding). The
   per-letter delays mirror intro.js (li*0.011 + wi*0.045) plus a base
   offset that gives the preloaded webfont a moment to land. */
function render_loader_title(string $headline, string $subtitle, bool $isDark): void {
	$warm      = $isDark ? '233,170,96' : '190,120,50';
	$glow      = $isDark ? 'rgba(233,170,96,0.20)' : 'rgba(150,110,66,0.28)';
	$ruleColor = $isDark ? 'rgba(233,170,96,0.4)' : 'rgba(150,110,66,0.38)';
	$subColor  = $isDark ? 'rgba(214,176,124,0.85)' : 'rgba(150,110,66,0.88)';
	$baseDelay = 0.35;
	$words     = explode(' ', $headline);
	$head      = '';
	$li        = 0;
	foreach ($words as $wi => $word) {
		$letters = '';
		foreach (str_split($word) as $ch) {
			$delay   = $baseDelay + $li * 0.011 + $wi * 0.045;
			$letters .= '<span class="intro-letter" style="animation-delay:'
				. number_format($delay, 3, '.', '') . 's">'
				. htmlspecialchars($ch, ENT_QUOTES) . '</span>';
			$li++;
		}
		$head .= '<span class="intro-word">' . $letters . '</span>'
			. ($wi < count($words) - 1 ? ' ' : '');
	}
	echo '<div class="intro-title is-ready" aria-hidden="true" '
		. 'style="--intro-glow:' . $glow . ';--intro-warm-rgb:' . $warm . '">'
		. '<span class="intro-head" data-text="' . htmlspecialchars($headline, ENT_QUOTES) . '">'
		. $head
		. '</span>'
		. '<span class="intro-rule" style="background:' . $ruleColor . '"></span>'
		. '<span class="intro-sub-row">'
		. '<span class="intro-sub" style="color:' . $subColor . '">'
		. htmlspecialchars($subtitle, ENT_QUOTES)
		. '</span></span></div>';
}
?>
