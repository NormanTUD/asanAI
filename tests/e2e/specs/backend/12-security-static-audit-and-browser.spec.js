const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SKIP_PREFIXES = [
	'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
	'libs', 'tf', 'poster', 'screens',
	'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
	'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
	'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
	'blog/history_presentation', 'blog/llm_interpretability_papers',
	'presentation/Graphics', 'presentation/new_graphics'
];

function isExcluded(rel) {
	return SKIP_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
		|| rel.split('/').some((segment) => segment.startsWith('.'));
}

function discoverFiles(extensions, skipBlog = false) {
	const results = [];
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
			const full = path.join(dir, entry.name);
			const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
			if (!rel || isExcluded(rel)) continue;
			if (skipBlog && (rel === 'blog' || rel.startsWith('blog/'))) continue;
			if (entry.isDirectory()) {
				walk(full);
			} else if (entry.isFile() && extensions.includes(path.extname(entry.name).toLowerCase())) {
				if (!entry.name.endsWith('.min.js')) results.push(rel);
			}
		}
	};
	walk(PROJECT_ROOT);
	return results.sort();
}

function lineNumberAt(text, index) {
	return text.slice(0, index).split(/\r?\n/).length;
}

test.describe('Statische Sicherheitsprüfung und Client-Härtung', () => {
	test('PHP-Codeblöcke enthalten keine gefährlichen Superglobal-Sinks, dynamischen Includes oder Evaluierungen', async () => {
		test.setTimeout(120000);
		const phpFiles = discoverFiles(['.php']);
		const patterns = [
			{ name: 'header-superglobal', re: /\bheader\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'setcookie-superglobal', re: /\bsetcookie\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'file-superglobal', re: /\b(?:file_get_contents|file|readfile|fopen|scandir|glob|unlink|rmdir|mkdir|chmod|copy|rename|move_uploaded_file|file_put_contents|file_exists|is_file|is_dir)\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'include-superglobal', re: /\b(?:include|require)(?:_once)?\s*\(?\s*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'command-superglobal', re: /\b(?:system|shell_exec|passthru|proc_open|popen|pcntl_exec)\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'eval-superglobal', re: /\beval\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'unserialize', re: /\bunserialize\s*\(/i },
			{ name: 'create-function', re: /\bcreate_function\s*\(/i },
			{ name: 'extract-superglobal', re: /\bextract\s*\(\s*\$_/i },
			{ name: 'parse-str-superglobal', re: /\bparse_str\s*\([^,;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'assert-superglobal', re: /\bassert\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'sql-query-superglobal', re: /\b(?:query|exec|prepare)\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'sql-keyword-superglobal', re: /\b(?:SELECT|INSERT|UPDATE|DELETE|DROP)\b[^;\n]{0,250}\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'mail-superglobal', re: /\bmail\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'display-errors-on', re: /display_errors\s*[=,]\s*['"]?(?:1|On)/i },
			{ name: 'phpinfo', re: /\bphpinfo\s*\(/i },
			{ name: 'preg-eval-modifier', re: /preg_replace\s*\(\s*['"][^'"]*\/[a-z]*e[a-z]*['"]/i },
			{ name: 'eval-any', re: /\beval\s*\(/i }
		];
		const violations = [];
		let scannedBlocks = 0;

		for (const rel of phpFiles) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			const blockRegex = /<\?php([\s\S]*?)(?:\?>|$)/g;
			let blockMatch;
			while ((blockMatch = blockRegex.exec(source)) !== null) {
				scannedBlocks++;
				const block = blockMatch[1];
				const baseLine = lineNumberAt(source, blockMatch.index);
				for (const pattern of patterns) {
					const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
					let match;
					while ((match = regex.exec(block)) !== null) {
						const line = baseLine + lineNumberAt(block, match.index) - 1;
						const snippet = block.slice(match.index, match.index + 140).split(/\r?\n/)[0].trim();
						violations.push({ file: rel, line, name: pattern.name, snippet });
					}
				}
			}
		}

		expect(scannedBlocks).toBeGreaterThan(100);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Gefährliche PHP-Muster:\n${message}`).toEqual([]);
	});

	test('JavaScript enthält keine ungesicherten DOM-Sinks und keinen fest verdrahteten Secret-Leak', async () => {
		test.setTimeout(120000);
		const jsFiles = discoverFiles(['.js'], true);
		const jsPatterns = [
			{ name: 'innerhtml-untrusted', re: /\.innerHTML\s*\+?=\s*[^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'outerhtml-untrusted', re: /\.outerHTML\s*=\s*[^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'insertadjacent-untrusted', re: /\.insertAdjacentHTML\s*\([^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'docwrite-untrusted', re: /document\.write\s*\([^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'html-jquery-untrusted', re: /\.html\s*\([^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'eval-untrusted', re: /\beval\s*\(\s*(?:location|window\.location|URLSearchParams|document\.|localStorage|sessionStorage|atob\(|decodeURIComponent|unescape\(|window\.name)/i },
			{ name: 'new-function', re: /\bnew\s+Function\s*\(/i },
			{ name: 'doc-domain', re: /\bdocument\.domain\s*=/i },
			{ name: 'settimeout-string', re: /\b(?:setTimeout|setInterval)\s*\(\s*['"`]/i },
			{ name: 'localstorage-clear', re: /\blocalStorage\.clear\s*\(/i },
			{ name: 'sessionstorage-clear', re: /\bsessionStorage\.clear\s*\(/i },
			{ name: 'postmessage-wildcard', re: /\.postMessage\s*\([^;\n]*,\s*['"]\*['"]/i },
			{ name: 'script-src-untrusted', re: /\.src\s*=\s*[^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'window-open-untrusted', re: /\bwindow\.open\s*\([^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i },
			{ name: 'location-untrusted', re: /\b(?:window\.|document\.)?location(?:\.href)?\s*=\s*[^;\n]*(?:location\.(?:search|hash)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage|window\.name)/i }
		];
		const allowed = new Set(['data.js|new-function']);
		const violations = [];
		let scanned = 0;

		for (const rel of jsFiles) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			scanned++;
			for (const pattern of jsPatterns) {
				const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
				let match;
				while ((match = regex.exec(source)) !== null) {
					if (allowed.has(`${rel}|${pattern.name}`)) continue;
					const line = lineNumberAt(source, match.index);
					const snippet = source.slice(match.index, match.index + 150).split(/\r?\n/)[0].trim();
					violations.push({ file: rel, line, name: pattern.name, snippet });
				}
			}
		}

		const secretPatterns = [
			/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
			/\bAKIA[0-9A-Z]{16}\b/,
			/\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
			/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/,
			/\bsk-[A-Za-z0-9_-]{32,}\b/,
			/\bAIza[0-9A-Za-z_-]{35}\b/,
			/\bsk_live_[0-9A-Za-z]{16,}\b/
		];
		const secretFiles = discoverFiles(['.php', '.js', '.json', '.html', '.sh', '.yml', '.yaml', '.ini'], true);
		let secretScanned = 0;
		for (const rel of secretFiles) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			secretScanned++;
			for (const pattern of secretPatterns) {
				const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
				let match;
				while ((match = regex.exec(source)) !== null) {
					const line = lineNumberAt(source, match.index);
					const snippet = source.slice(match.index, match.index + 120).split(/\r?\n/)[0].trim();
					violations.push({ file: rel, line, name: 'hardcoded-secret', snippet });
				}
			}
		}

		expect(scanned).toBeGreaterThan(40);
		expect(secretScanned).toBeGreaterThan(40);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Gefährliche JS-/Secret-Muster:\n${message}`).toEqual([]);
	});

	test('Serverkonfiguration, Service Worker und Proxy tragen die erwarteten Schutzregeln', async () => {
		test.setTimeout(60000);
		const problems = [];
		const read = (rel) => fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');

		const htaccess = read('.htaccess');
		for (const fragment of [
			'Options -Indexes',
			'RedirectMatch 404 (?:^|/)',
			'RedirectMatch 404 ^/\\.git',
			'RedirectMatch 404 ^/\\.env',
			'RedirectMatch 404 ^/\\.(?:htaccess|htpasswd|dockerignore)',
			'RedirectMatch 404 ^/(?:Dockerfile|docker-compose',
			'RedirectMatch 404 ^/(?:\\.github|tests|e2e-artifacts)',
			'RedirectMatch 404 ^/php_files/',
			'RedirectMatch 404 ^/tabs/',
			'RedirectMatch 404 ^/(?:initializing|navbar)\\.php$',
			'RedirectMatch 404 ^/(?:server-status|server-info)',
			'RedirectMatch 404 ^/cosmo_ok',
			'X-Content-Type-Options "nosniff"',
			'Referrer-Policy "strict-origin-when-cross-origin"',
			'php_flag expose_php off'
		]) {
			if (!htaccess.includes(fragment)) problems.push(`.htaccess: Regel fehlt (${fragment})`);
		}
		if (!htaccess.includes('%{THE_REQUEST}') || !htaccess.includes('/\\.\\.')) {
			problems.push('.htaccess: Regel gegen rohe /../-Pfade fehlt');
		}

		const blogHtaccess = read('blog/.htaccess');
		for (const fragment of [
			'RewriteRule ^(?:rag|rag_data)/ - [R=404,L]',
			'RewriteRule ^tools(?:/|$)',
			'<FilesMatch "^\\.search_cache\\.json">',
			'analytics_data/',
			'\\.rag_queries_db',
			'\\.analytics_disabled',
			'\\.feedback_disabled'
		]) {
			if (!blogHtaccess.includes(fragment)) problems.push(`blog/.htaccess: Regel fehlt (${fragment})`);
		}

		const sw = read('sw.js');
		for (const fragment of [
			'DENY_PREFIXES', 'isCacheableRequest', 'request.method !== "GET"',
			'url.origin !== self.location.origin',
			'url.protocol !== "http:" && url.protocol !== "https:"',
			'isDenied(url)', 'response.type !== "basic"',
			'"api/"', '"rag/"', '"stats"', '"feedback"', '"questions"',
			'"debuglogs"', '"tests/"', '"e2e-artifacts"', '".git"', '".env"', '"blog"'
		]) {
			if (!sw.includes(fragment)) problems.push(`sw.js: Schutzregel fehlt (${fragment})`);
		}

		const blogSw = read('blog/sw.js');
		for (const fragment of [
			'EXCLUDED_PREFIXES', 'EXCLUDED_FILES', 'isCacheable',
			'url.origin !== self.location.origin',
			'url.protocol !== "http:" && url.protocol !== "https:"',
			'response.status !== 200', 'response.type !== "basic"',
			'rag_data/', 'tools/', 'analytics_data/', 'tests/', 'todo/', 'test/', 'api/', 'lib/',
			'track.php', 'feedback_track.php', 'ask.php', 'search.php',
			'stats.php', 'questions.php', 'feedback.php', 'asanai_blog_proxy.php',
			'.search_cache.json', '.analytics_disabled', '.feedback_disabled', '.rag_queries_db', 'sw.js'
		]) {
			if (!blogSw.includes(fragment)) problems.push(`blog/sw.js: Schutzregel fehlt (${fragment})`);
		}

		const proxy = read('blog/asanai_blog_proxy.php');
		for (const fragment of [
			'CURLOPT_FOLLOWLOCATION, false',
			'CURLOPT_MAXREDIRS, 0',
			'$allowed_cookies',
			"'theme', 'topics_pref', 'mnstats', 'mn_stats_admin', 'mn_stats_exclude'",
			'Invalid path.',
			"if (preg_match('~\\.\\.|",
			'://'
		]) {
			if (!proxy.includes(fragment)) problems.push(`blog/asanai_blog_proxy.php: Schutzregel fehlt (${fragment})`);
		}
		if (proxy.includes('CURLOPT_FOLLOWLOCATION, true')) problems.push('blog/asanai_blog_proxy.php: Redirect-Following aktiv');

		const api = read('api/save_error_log.php');
		for (const fragment of [
			"bin2hex(random_bytes(16)) . '.txt'",
			'Content-Type: application/json',
			'Cache-Control: no-store',
			'checkElementsInAllowedTypes'
		]) {
			if (!api.includes(fragment)) problems.push(`api/save_error_log.php: Schutzregel fehlt (${fragment})`);
		}

		expect(problems, `Konfigurations-/SW-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Browser führt Schadcodes aus URL, Hash, Cookies, localStorage und Prototype-Pollution nicht aus', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_browser_sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payload = `"><img src=x onerror="window.${marker}=1"><script>window.${marker}=2</script>`;
		const params = [
			'architecture', 'data_source', 'epochs', 'imgcat', 'valsplit', 'lang', 'theme',
			'mode', 'number_of_series_images', 'no_auto_input_shape', 'show_layer_data',
			'force_snow', 'search', 'q', 'name', 'path', 'lesson', 'file', 'url', 'redirect'
		];

		await page.addInitScript(({ initMarker, initPayload }) => {
			try {
				localStorage.setItem('asanai_e2e_sentinel_security', 'keep-me');
				localStorage.setItem('blog_topics_pref', JSON.stringify({
					topics: ['math-i'],
					categories: {},
					profile: {},
					level: 'beginner',
					mathLevel: 50,
					depth: 100,
					learned: {},
					payload: initPayload
				}));
				localStorage.setItem('mn_quest', JSON.stringify({ xp: 12, note: initMarker }));
			} catch (e) {}
		}, { initMarker: marker, initPayload: payload });

		const url = new URL('index.php', BASE_URL);
		for (const param of params) url.searchParams.set(param, payload);
		url.searchParams.set('__proto__[polluted]', '1');
		url.searchParams.set('constructor[prototype][polluted]', '1');
		await page.goto(`${url.toString()}#${encodeURIComponent(payload)}`, {
			waitUntil: 'domcontentloaded',
			timeout: 60000
		}).catch(() => null);
		await page.waitForTimeout(900);

		const result = await page.evaluate((checkMarker) => {
			const injected = document.querySelectorAll('img[src="x"], svg[onload], iframe[srcdoc], script[src="x"]').length;
			const scriptsWithMarker = Array.from(document.querySelectorAll('script'))
				.filter((script) => (script.textContent || '').includes(checkMarker)).length;
			const polluted = ({}).polluted !== undefined
				|| (({}).constructor && ({}).constructor.prototype && ({}).constructor.prototype.polluted !== undefined);
			return {
				flag: window[checkMarker],
				injected,
				scriptsWithMarker,
				polluted,
				sentinel: localStorage.getItem('asanai_e2e_sentinel_security'),
				bodyHasRawImage: document.body ? document.body.innerHTML.includes(`<img src="x"`) : false
			};
		}, marker);

		const problems = [];
		if (result.flag !== undefined) problems.push(`XSS-Flag wurde gesetzt (${result.flag})`);
		if (result.injected !== 0) problems.push(`injizierte Elemente im DOM: ${result.injected}`);
		if (result.scriptsWithMarker !== 0) problems.push(`Payload-Skript im DOM: ${result.scriptsWithMarker}`);
		if (result.bodyHasRawImage) problems.push('Rohes injiziertes <img src="x"> im DOM');
		if (result.polluted) problems.push('Prototype Pollution über URL/Storage');
		if (result.sentinel !== 'keep-me') problems.push('localStorage-Sentinel wurde verändert oder gelöscht');

		expect(problems, `Browser-Sicherheitsprobleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
