const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function firstBlogImage() {
	const blogDir = path.join(PROJECT_ROOT, 'blog');
	const candidates = fs.readdirSync(blogDir)
		.filter((name) => /^[A-Za-z0-9._-]+\.(?:jpe?g|png|webp)$/i.test(name))
		.sort();
	return candidates.length ? candidates[0] : null;
}

test.describe('Weitere Sicherheits- und Safety-Härtung: Symlinks, Session-Fuzz, Proxy-Encoding, DOM-XSS-Matrix, Datenschutz, Audit', () => {
	test('blog/image.php verweigert Symlink-Escapes für f und ar-base', async ({ request }) => {
		test.setTimeout(120000);
		const imageName = firstBlogImage();
		if (!imageName) {
			expect(imageName, 'Kein Testbild in blog/ gefunden').toBeTruthy();
			return;
		}
		const symlinkName = `e2e_symlink_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.png`;
		const symlinkPath = path.join(PROJECT_ROOT, 'blog', symlinkName);
		const problems = [];

		try {
			fs.symlinkSync('/etc/passwd', symlinkPath);
		} catch (e) {
			console.log('[symlink test] Symlink konnte nicht erstellt werden, Test wird übersprungen: ' + e.message);
			return;
		}

		try {
			for (const [label, url] of [
				['f symlink', `blog/image.php?f=${encodeURIComponent(symlinkName)}`],
				['f symlink mit Breite', `blog/image.php?f=${encodeURIComponent(symlinkName)}&w=16`],
				['ar-base symlink', `blog/image.php?f=${encodeURIComponent(imageName)}&ar-base=${encodeURIComponent(symlinkName)}`],
				['ar-base traversal', `blog/image.php?f=${encodeURIComponent(imageName)}&ar-base=${encodeURIComponent('../index.php')}`]
			]) {
				const response = await request.get(url, { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				const expectedStatus = label.includes('symlink') ? 403 : 400;
				if (response.status() !== expectedStatus) problems.push(`${label}: erwartet ${expectedStatus}, erhalten ${response.status()}`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${label}: sensitiver Marker geleakt`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${label}: PHP error text`);
			}
		} finally {
			try { fs.unlinkSync(symlinkPath); } catch (e) {}
		}

		expect(problems.slice(0, 30), `Symlink-/ar-base-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Merkmale: Cookie-Arrays, übergroße und kaputte Cookies öffnen keine Adminfunktionen', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		const adminMarkers = ['Sign out', 'Export CSV', 'Download SQLite backup', 'Clear answer cache', 'Delete cached log entries'];
		const cookieHeaders = [
			'mnstats[]=forged; mn_stats_admin[]=forged',
			'mnstats=; mn_stats_admin=',
			`mnstats=${'a'.repeat(4000)}; mn_stats_admin=${'b'.repeat(4000)}`,
			'mnstats=../../etc/passwd; mn_stats_admin="><script>window.__cookie_xss=1</script>',
			'PHPSESSID=forged; session_id=forged; language_cookie=invalid; theme=invalid'
		];
		const endpoints = ['blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php'];

		for (const cookie of cookieHeaders) {
			for (const endpoint of endpoints) {
				const response = await request.get(endpoint, {
					headers: { Cookie: cookie },
					failOnStatusCode: false,
					timeout: 20000
				});
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${endpoint}: HTTP ${response.status()} bei Cookie-Fuzz`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text bei Cookie-Fuzz`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: SQL error text bei Cookie-Fuzz`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}: sensitiver Marker bei Cookie-Fuzz`);
				if (/mn_stats_admin=/i.test(String(response.headers()['set-cookie'] || ''))) {
					problems.push(`${endpoint}: Admin-Cookie ohne Login gesetzt`);
				}
				for (const marker of adminMarkers) {
					if (body.includes(marker)) problems.push(`${endpoint}: Admin-Markierung "${marker}" bei Cookie-Fuzz`);
				}
			}
		}

		expect(problems.slice(0, 40), `Cookie-Fuzz-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Proxy lehnt vollständig und mehrfach percent-encodierte SSRF-/Traversal-Pfade ab', async ({ request }) => {
		test.setTimeout(120000);
		const rawQueries = [
			'ht%74p%3a%2f%2f127.0.0.1%3a1%2f',
			'%68%74%74%70%73%3a%2f%2fevil.example%2f',
			'file%3a%2f%2f%2fetc%2fpasswd',
			'gopher%3a%2f%2f127.0.0.1%3a6379%2f_INFO',
			'..%252f..%252fetc%252fpasswd',
			'..%5c..%5cetc%5cpasswd'
		];
		const problems = [];

		for (const query of rawQueries) {
			const response = await request.get(`blog/asanai_blog_proxy.php?${query}`, {
				failOnStatusCode: false,
				timeout: 10000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 400) problems.push(`QUERY_STRING=${query}: erwartet 400, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`QUERY_STRING=${query}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`QUERY_STRING=${query}: sensitiver Marker`);
		}

		for (const pathValue of [
			'%68%74%74%70%3a%2f%2f127.0.0.1',
			'%2e%2e%2fsecret',
			'%5c%5cevil',
			'..%2f..%2fetc%2fpasswd'
		]) {
			const response = await request.get(`blog/asanai_blog_proxy.php?__proxy_path=${pathValue}`, {
				failOnStatusCode: false,
				timeout: 10000
			});
			if (response.status() !== 400) problems.push(`__proxy_path=${pathValue}: erwartet 400, erhalten ${response.status()}`);
		}

		expect(problems.slice(0, 40), `Proxy-Encoding-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Browser-DOM-XSS-Matrix über Query, Hash und localStorage mit modernen Payload-Varianten', async ({ page }) => {
		test.setTimeout(240000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_dom_matrix_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payloads = [
			`<img src=x onerror="window.${marker}=1">`,
			`<svg/onload="window.${marker}=2">`,
			`<details open ontoggle="window.${marker}=3">`,
			`<video><source onerror="window.${marker}=4"></video>`,
			`<math><mtext><img src=x onerror="window.${marker}=5"></mtext></math>`,
			`javascript:window.${marker}=6`,
			`"><iframe srcdoc="<script>parent.${marker}=7</script>">`,
			`</textarea><script>window.${marker}=8</script>`
		];
		const params = [
			'architecture', 'data_source', 'epochs', 'imgcat', 'valsplit', 'lang', 'theme',
			'mode', 'search', 'q', 'name', 'path', 'lesson', 'file', 'url', 'redirect',
			'comment', 'message', 'status', 'view'
		];
		const problems = [];

		for (let index = 0; index < payloads.length; index++) {
			const payload = payloads[index];
			await page.addInitScript(({ checkMarker, attackPayload }) => {
				try {
					localStorage.setItem('e2e_dom_matrix_sentinel', 'keep');
					localStorage.setItem('mn_quest', JSON.stringify({ xp: 1, note: checkMarker, payload: attackPayload }));
				} catch (e) {}
			}, { checkMarker: marker, attackPayload: payload });
			const target = new URL('index.php', BASE_URL);
			for (const param of params) target.searchParams.set(param, payload);
			target.searchParams.set('__proto__[polluted]', '1');
			target.searchParams.set('constructor[prototype][polluted]', '1');
			await page.goto(`${target.toString()}#${encodeURIComponent(payload)}`, {
				waitUntil: 'domcontentloaded',
				timeout: 60000
			}).catch(() => null);
			await page.waitForTimeout(600);
			const result = await page.evaluate((checkMarker) => {
				const injected = document.querySelectorAll(
					'img[src="x"], svg[onload], iframe[srcdoc], details[open][ontoggle], video source[onerror], math mtext img[src="x"]'
				).length;
				const scriptsWithMarker = Array.from(document.querySelectorAll('script'))
					.filter((script) => (script.textContent || '').includes(checkMarker)).length;
				const polluted = ({}).polluted !== undefined
					|| (({}).constructor && ({}).constructor.prototype && ({}).constructor.prototype.polluted !== undefined);
				const dangerousAttribute = Array.from(document.querySelectorAll('*')).some((element) => (
					Array.from(element.attributes || []).some((attr) => (
						(attr.name.startsWith('on') || attr.name === 'href' || attr.name === 'src' || attr.name === 'srcdoc')
						&& String(attr.value || '').includes(checkMarker)
					))
				));
				return {
					flag: window[checkMarker],
					injected,
					scriptsWithMarker,
					polluted,
					dangerousAttribute,
					sentinel: localStorage.getItem('e2e_dom_matrix_sentinel')
				};
			}, marker);
			if (result.flag !== undefined) problems.push(`Payload ${index + 1}: XSS-Flag ${result.flag}`);
			if (result.injected !== 0) problems.push(`Payload ${index + 1}: injizierte Elemente ${result.injected}`);
			if (result.scriptsWithMarker !== 0) problems.push(`Payload ${index + 1}: Payload-Skript im DOM`);
			if (result.polluted) problems.push(`Payload ${index + 1}: Prototype Pollution`);
			if (result.dangerousAttribute) problems.push(`Payload ${index + 1}: Payload in gefährlichem Attribut reflektiert`);
			if (result.sentinel !== 'keep') problems.push(`Payload ${index + 1}: localStorage-Sentinel verändert`);
		}

		expect(problems.slice(0, 50), `DOM-XSS-Matrix-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Öffentliche Seiten laden ohne externe Drittanbieter-Requests', async ({ page }) => {
		test.setTimeout(240000);
		const origin = new URL(BASE_URL).origin;
		const problems = [];
		for (const route of ['index.php?architecture=and_xor&no_jump_to_interesting_tab=1', 'blog/transformer', 'stats.php', 'eoy.php?datum=1']) {
			const requests = [];
			const onRequest = (req) => requests.push(req.url());
			page.on('request', onRequest);
			await page.goto(new URL(route, BASE_URL).toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
			await page.waitForTimeout(600);
			page.off('request', onRequest);
			for (const raw of requests) {
				try {
					const url = new URL(raw);
					if (url.protocol === 'data:' || url.protocol === 'blob:') continue;
					if (url.origin !== origin) problems.push(`${route}: externer Request ${raw}`);
				} catch (e) {}
			}
		}

		expect(problems.slice(0, 40), `Externe-Request-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Statischer Audit aller Blog-JS-Dateien und servierten Dateien auf DOM-Sinks und Secrets', async () => {
		test.setTimeout(120000);
		const skipPrefixes = [
			'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
			'libs', 'tf', 'poster', 'screens',
			'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
			'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
			'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
			'blog/history_presentation', 'blog/llm_interpretability_papers',
			'presentation/Graphics', 'presentation/new_graphics'
		];
		const excluded = (rel) => skipPrefixes.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
			|| rel.split('/').some((segment) => segment.startsWith('.'));
		const files = [];
		const walk = (dir) => {
			for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
				if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
				const full = path.join(dir, entry.name);
				const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
				if (!rel || excluded(rel)) continue;
				if (entry.isDirectory()) walk(full);
				else if (entry.isFile() && /\.(?:js|php|json|html|sh|yml|yaml|ini|webmanifest)$/i.test(entry.name) && !entry.name.endsWith('.min.js')) files.push(rel);
			}
		};
		walk(PROJECT_ROOT);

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
		const allowed = new Set([
			'data.js|new-function',
			'blog/tenminutes/assets/site.js|postmessage-wildcard',
			'blog/eoy/learnsys.js|postmessage-wildcard',
			'blog/eoy/nav-fix.js|postmessage-wildcard',
			'blog/eoy/frame-height.js|postmessage-wildcard',
			'blog/eoy/assets/site.js|postmessage-wildcard',
			'blog/eoy/demos/deep3d.js|new-function',
			'blog/eoy/demos/fx.js|location-untrusted'
		]);
		const secretPatterns = [
			/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
			/\bAKIA[0-9A-Z]{16}\b/,
			/\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
			/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/,
			/\bsk-[A-Za-z0-9_-]{32,}\b/,
			/\bAIza[0-9A-Za-z_-]{35}\b/,
			/\bsk_live_[0-9A-Za-z]{16,}\b/
		];
		const violations = [];
		let scanned = 0;

		for (const rel of files) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			scanned++;
			for (const pattern of secretPatterns) {
				const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
				let match;
				while ((match = regex.exec(source)) !== null) {
					const line = source.slice(0, match.index).split(/\r?\n/).length;
					violations.push({ file: rel, line, name: 'hardcoded-secret', snippet: source.slice(match.index, match.index + 100).split(/\r?\n/)[0].trim() });
				}
			}
			if (!rel.endsWith('.js')) continue;
			for (const pattern of jsPatterns) {
				const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
				let match;
				while ((match = regex.exec(source)) !== null) {
					if (allowed.has(`${rel}|${pattern.name}`)) continue;
					const line = source.slice(0, match.index).split(/\r?\n/).length;
					violations.push({ file: rel, line, name: pattern.name, snippet: source.slice(match.index, match.index + 140).split(/\r?\n/)[0].trim() });
				}
			}
		}

		expect(scanned).toBeGreaterThan(300);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Blog-JS-/Secret-Audit-Auffälligkeiten:\n${message}`).toEqual([]);
	});
});
