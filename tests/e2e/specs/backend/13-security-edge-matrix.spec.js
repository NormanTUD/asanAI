const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit', '-----BEGIN'];
const DISCLOSURE_MARKERS = ['/var/www/', '/home/', 'Stack trace:', '#0 ', 'Fatal error', 'Parse error', 'PHP Warning', 'PHP Notice', 'Deprecated:', 'PDOException', 'SQLSTATE'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function buildUrl(endpoint, entries) {
	const url = new URL(endpoint, BASE_URL);
	for (const [key, value] of entries) url.searchParams.append(key, value);
	return url.toString();
}

test.describe('Adversariale Sicherheitsgrenzen: Fehlerleaks, Encoding-Bypässe, Parameter-Pollution, CSRF, Header-Spoofing', () => {
	test('Fehler- und Schutzantworten behalten Sicherheitsheader und leaken keine Pfade oder Stacktraces', async ({ request }) => {
		test.setTimeout(180000);
		const problems = [];
		const paths = [
			`does-not-exist-e2e-${Date.now()}`,
			'error.php?code=400', 'error.php?code=401', 'error.php?code=403',
			'error.php?code=404', 'error.php?code=500', 'error.php?code=502',
			'error.php?code=503', 'error.php?code=504',
			'tabs/data.php', 'php_files/ribbon.php', '.env', '.git/config',
			'blog/image.php?f=../index.php', 'blog/headings.php?lesson=../index.php',
			'blog/ask.php?status=zzz'
		];

		for (const target of paths) {
			const response = await request.get(target, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			const status = response.status();
			const expectedServerError = /^error\.php\?code=5\d\d$/.test(target);
			if (status >= 500 && !expectedServerError) problems.push(`${target}: unerwarteter HTTP ${status}`);
			if (status === 200 && !target.startsWith('blog/ask.php') && !target.startsWith('blog/image.php') && !target.startsWith('blog/headings.php')) {
				problems.push(`${target}: HTTP 200 statt Fehlerantwort`);
			}
			if (headers['x-powered-by']) problems.push(`${target}: X-Powered-By geleakt`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${target}: nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${target}: Referrer-Policy fehlt`);
			const acao = String(headers['access-control-allow-origin'] || '');
			if (acao === '*' || /evil/i.test(acao)) problems.push(`${target}: unsicheres CORS ${acao}`);
			if (headers['x-injected'] || headers['pwned']) problems.push(`${target}: Header-Injection`);
			const disclosure = hasAny(body, DISCLOSURE_MARKERS);
			if (disclosure) problems.push(`${target}: Fehlerdisclosure "${disclosure}"`);
			const sensitive = hasAny(body, SENSITIVE_MARKERS);
			if (sensitive) problems.push(`${target}: sensitiver Marker "${sensitive}"`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${target}: PHP error text`);
		}

		const missing = await request.post('api/save_error_log.php', { form: {}, failOnStatusCode: false });
		const missingBody = await missing.text().catch(() => '');
		if (missing.status() !== 400) problems.push(`save_error_log leerer POST: erwartet 400, erhalten ${missing.status()}`);
		if (hasAny(missingBody, DISCLOSURE_MARKERS)) problems.push('save_error_log leerer POST: Fehlerdisclosure');
		if (!String(missing.headers()['content-type'] || '').toLowerCase().includes('application/json')) {
			problems.push('save_error_log leerer POST: Content-Type nicht JSON');
		}

		expect(problems.slice(0, 50), `Fehlerantwort-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Encoding-, Case- und Doppel-Encoding-Bypässe öffnen keine geschützten Pfade', async ({ request }) => {
		test.setTimeout(240000);
		const root = BASE_URL.replace(/\/+$/, '');
		const bypassPaths = [
			'/%2e%2e/%2e%2e/etc/passwd',
			'/%c0%ae%c0%ae/%c0%ae%c0%ae/etc/passwd',
			'/%e0%80%ae%e0%80%ae/etc/passwd',
			'/..%5c..%5c.env',
			'/..%255c..%255c.env',
			'/.git%252fconfig',
			'/tests%2fe2e%2ffixtures.js',
			'/tests%252fe2e%252ffixtures.js',
			'//tests/e2e/fixtures.js',
			'/./tests/e2e/fixtures.js',
			'/././.env',
			'/%2ftests/e2e/fixtures.js',
			'/tests;/e2e/fixtures.js',
			'/tests/e2e/fixtures.js;.css',
			'/TABS/code.php',
			'/Php_Files/ribbon.php',
			'/TESTS/e2e/fixtures.js',
			'/E2E-ARTIFACTS/progress.json',
			'/.GIT/config',
			'/%2e%2e/blog/.htaccess',
			'blog/..%2f..%2f.env',
			'blog/%2e%2e/%2e%2e/.env',
			'blog/rag_data%2frag_index.json',
			'blog/rag_data%252frag_index.json',
			'blog/tools%2fcheck_all.py',
			'blog/.search_cache.json%00.txt',
			'blog/.search_cache.json/',
			'/.well-known/../.env',
			'/.well-known/../../.env',
			'libs/..%2f..%2f.env'
		];
		const problems = [];

		for (const rel of bypassPaths) {
			const target = rel.startsWith('/') ? `${root}${rel}` : `${root}/${rel}`;
			const response = await request.get(target, { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() === 200) problems.push(`${rel}: HTTP 200 (Bypass)`);
			if (response.status() >= 500) problems.push(`${rel}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel}: PHP error text`);
			const marker = hasAny(body, SENSITIVE_MARKERS);
			if (marker) problems.push(`${rel}: sensitiver Marker "${marker}"`);
			if (/Index of \//i.test(body)) problems.push(`${rel}: Directory-Listing`);
			if (response.headers()['x-injected'] || response.headers()['pwned']) problems.push(`${rel}: Header-Injection`);
		}

		for (const method of ['HEAD', 'POST', 'PUT', 'DELETE', 'PATCH']) {
			for (const rel of ['/tests/e2e/fixtures.js', '/php_files/ribbon.php', '/.env', '/tabs/code.php']) {
				const response = await request.fetch(`${root}${rel}`, {
					method,
					data: method === 'POST' ? 'x=1' : undefined,
					failOnStatusCode: false,
					timeout: 15000
				});
				if (response.status() === 200) problems.push(`${method} ${rel}: HTTP 200`);
				if (response.status() >= 500) problems.push(`${method} ${rel}: HTTP ${response.status()}`);
			}
		}

		expect(problems.slice(0, 50), `Encoding-/Case-Bypass-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Parameter-Pollution mit doppelten Skalar-/Array-Parametern erzeugt keine Fehler oder XSS', async ({ request }) => {
		test.setTimeout(180000);
		const cases = [
			['traindata/index.php', [['dataset', 'and'], ['dataset', '../etc']]],
			['traindata/index.php', [['dataset[]', 'and'], ['dataset', 'and']]],
			['traindata/index.php', [['dataset', 'and'], ['dataset[]', 'x']]],
			['traindata/zip.php', [['dataset', 'and'], ['dataset', '../etc']]],
			['blog/headings.php', [['lesson', 'transformer'], ['lesson', '../etc']]],
			['blog/search.php', [['q', 'test'], ['q', '<script>window.__poll_xss=1</script>']]],
			['eoy.php', [['datum', '1'], ['datum', '<img src=x onerror=window.__poll_xss=2>']]],
			['error.php', [['code', '404'], ['code', '<script>window.__poll_xss=3</script>']]],
			['blog/image.php', [['f', 'missing.jpg'], ['f', '../index.php']]],
			['blog/stats.php', [['range', '30'], ['range', '<svg/onload=window.__poll_xss=4>']]],
			['traindata/index.php', [['max_number_of_files_per_category', '2'], ['max_number_of_files_per_category[]', '3']]],
			['blog/track.php', [['event', 'view'], ['event', 'leave']]],
			['blog/feedback_track.php', [['path', 'index'], ['path[]', 'index']]],
			['blog/ask.php', [['status', 'zzz'], ['status', 'zzz']]]
		];
		const problems = [];

		for (const [endpoint, entries] of cases) {
			const response = await request.get(buildUrl(endpoint, entries), { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			const status = response.status();
			const contentType = String(response.headers()['content-type'] || '').toLowerCase();
			const label = `${endpoint} ${JSON.stringify(entries)}`;
			if (status >= 500) problems.push(`${label}: HTTP ${status}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${label}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${label}: SQL error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${label}: sensitiver Marker`);
			if (response.headers()['x-injected']) problems.push(`${label}: Header-Injection`);
			if (contentType.includes('text/html')) {
				for (const raw of [
					'<script>window.__poll_xss=1</script>',
					'<img src=x onerror=window.__poll_xss=2>',
					'<script>window.__poll_xss=3</script>',
					'<svg/onload=window.__poll_xss=4>'
				]) {
					if (body.includes(raw)) problems.push(`${label}: unescaped XSS-Payload im HTML`);
				}
			}
		}

		expect(problems.slice(0, 50), `Parameter-Pollution-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Gespeicherte Referrer-Payloads werden in stats.php in mehreren XSS-Varianten escaped', async ({ request }) => {
		test.setTimeout(180000);
		const base = `refsec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const payloads = [
			`https://${base}-img.invalid/"><img/src=x/onerror=window.${base}=1>`,
			`https://${base}-svg.invalid/'><svg/onload=window.${base}=2>`,
			`https://${base}-script.invalid/</pre><script>window.${base}=3</script>`,
			`https://${base}-js.invalid/javascript:window.${base}=4`,
			`https://${base}-ta.invalid/"></textarea><script>window.${base}=5</script>`
		];
		const problems = [];

		for (const payload of payloads) {
			const response = await request.get('index.php', {
				headers: { Referer: payload },
				failOnStatusCode: false,
				timeout: 20000
			});
			if (response.status() >= 500) problems.push(`index.php Referer-Logging: HTTP ${response.status()}`);
		}

		const statsResponse = await request.get('stats.php', { failOnStatusCode: false, timeout: 20000 });
		const body = await statsResponse.text().catch(() => '');
		if (statsResponse.status() !== 200) problems.push(`stats.php: HTTP ${statsResponse.status()}`);
		if (PHP_ERROR_PATTERN.test(body)) problems.push('stats.php: PHP error text');
		if (hasAny(body, DISCLOSURE_MARKERS)) problems.push('stats.php: Fehlerdisclosure');
		if (!body.includes(base)) problems.push('stats.php: neue Referrer-Marker fehlen (Log wurde nicht gelesen)');

		for (const raw of [
			`<img/src=x/onerror=window.${base}=1>`,
			`<svg/onload=window.${base}=2>`,
			`</pre><script>window.${base}=3</script>`,
			`</textarea><script>window.${base}=5</script>`
		]) {
			if (body.includes(raw)) problems.push(`stats.php: unescaped gespeicherter XSS-Payload ${raw}`);
		}
		if (body.includes(`<script>window.${base}`)) problems.push('stats.php: unescaped Script-Tag aus Referrer-Log');
		if (!body.includes(`&lt;script&gt;window.${base}=3`)) {
			problems.push('stats.php: Script-Payload wurde nicht HTML-escaped ausgegeben');
		}

		expect(problems.slice(0, 40), `Referrer-Stored-XSS-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Admin-Aktionen bleiben ohne gültige Session/CSRF folgenlos, Origin-/CSRF-Varianten werden abgewiesen', async ({ request }) => {
		test.setTimeout(180000);
		const problems = [];
		const adminMarkers = ['Sign out', 'Export CSV', 'Download SQLite backup', 'Clear answer cache', 'Delete cached log entries'];
		const forgedCookies = 'mnstats=forged; mn_stats_admin=forged; mn_stats_exclude=1';

		for (const action of ['backup', 'export', 'admin_cookie']) {
			const getResponse = await request.get(`blog/stats.php?action=${action}`, {
				headers: { Cookie: forgedCookies },
				failOnStatusCode: false,
				timeout: 20000
			});
			const getBody = await getResponse.text().catch(() => '');
			if (getResponse.status() >= 500) problems.push(`GET stats.php?action=${action}: HTTP ${getResponse.status()}`);
			if (getResponse.headers()['content-disposition']) problems.push(`GET stats.php?action=${action}: Download-Header gesetzt`);
			if (PHP_ERROR_PATTERN.test(getBody)) problems.push(`GET stats.php?action=${action}: PHP error text`);
			for (const marker of adminMarkers) {
				if (getBody.includes(marker)) problems.push(`GET stats.php?action=${action}: Admin-Markierung "${marker}" sichtbar`);
			}

			const postResponse = await request.post('blog/stats.php', {
				headers: { Cookie: forgedCookies },
				form: { action, csrf: 'invalid', exclude_self: '1' },
				failOnStatusCode: false,
				timeout: 20000
			});
			const postBody = await postResponse.text().catch(() => '');
			if (postResponse.status() >= 500) problems.push(`POST stats.php?action=${action}: HTTP ${postResponse.status()}`);
			if (postResponse.headers()['content-disposition']) problems.push(`POST stats.php?action=${action}: Download-Header ohne Auth`);
			if (PHP_ERROR_PATTERN.test(postBody)) problems.push(`POST stats.php?action=${action}: PHP error text`);
			if (/mn_stats_admin=/i.test(String(postResponse.headers()['set-cookie'] || ''))) {
				problems.push(`POST stats.php?action=${action}: Admin-Cookie ohne Auth gesetzt`);
			}
			for (const marker of adminMarkers) {
				if (postBody.includes(marker)) problems.push(`POST stats.php?action=${action}: Admin-Markierung "${marker}" sichtbar`);
			}
		}

		for (const endpoint of ['blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php']) {
			for (const form of [
				{ action: 'login', password: 'wrong', csrf: '' },
				{ action: 'delete', id: '1', csrf: 'invalid' },
				{ action: 'logout', csrf: 'invalid' },
				{ action: 'clear_cache', csrf: 'invalid' }
			]) {
				const response = await request.post(endpoint, {
					headers: { Cookie: forgedCookies },
					form,
					failOnStatusCode: false,
					timeout: 20000
				});
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${endpoint} POST ${JSON.stringify(form)}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} POST: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} POST: SQL error text`);
				if (/mn_stats_admin=/i.test(String(response.headers()['set-cookie'] || ''))) {
					problems.push(`${endpoint} POST ${JSON.stringify(form)}: Admin-Cookie ohne Auth gesetzt`);
				}
				for (const marker of adminMarkers) {
					if (body.includes(marker)) problems.push(`${endpoint}: Admin-Markierung "${marker}" sichtbar`);
				}
			}
		}

		const originVariants = [
			{ Origin: 'null' },
			{ Origin: 'https://localhost.evil.example' },
			{ Origin: 'https://localhost@evil.example' },
			{ Origin: '//evil.example' },
			{ Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' }
		];
		for (const endpoint of ['blog/track.php', 'blog/feedback_track.php']) {
			for (const originHeaders of originVariants) {
				const response = await request.post(endpoint, {
					headers: { 'Content-Type': 'application/json', ...originHeaders },
					data: JSON.stringify({ event: 'view', token: 'a'.repeat(32), path: 'index', reaction: 'helpful' }),
					failOnStatusCode: false
				});
				if (response.status() !== 204) {
					problems.push(`${endpoint} ${JSON.stringify(originHeaders)}: erwartet 204, erhalten ${response.status()}`);
				}
			}
		}

		expect(problems.slice(0, 60), `Auth-/CSRF-Matrix-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Admin-Ansichten halten CSP-, Frame- und Cache-Schutz über alle Varianten', async ({ request }) => {
		test.setTimeout(120000);
		const pages = [
			'blog/stats.php',
			'blog/stats.php?view=analytics',
			'blog/stats.php?view=feedback',
			'blog/feedback.php?embed=1',
			'blog/feedback.php?embed=1&theme=light',
			'blog/feedback.php?embed=1&theme=dark',
			'blog/questions.php'
		];
		const concerns = [];
		const adminMarkers = ['Sign out', 'Export CSV', 'Download SQLite backup', 'Clear answer cache', 'Delete cached log entries'];

		for (const page of pages) {
			const response = await request.get(page, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) concerns.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) concerns.push(`${page}: PHP error text`);
			for (const marker of adminMarkers) {
				if (body.includes(marker)) concerns.push(`${page}: Admin-Markierung "${marker}" ohne Auth`);
			}
			const xfo = String(headers['x-frame-options'] || '').toUpperCase();
			if (xfo !== 'DENY' && xfo !== 'SAMEORIGIN') concerns.push(`${page}: X-Frame-Options fehlt/ungültig (${xfo || 'leer'})`);
			const csp = String(headers['content-security-policy'] || '');
			if (!csp) concerns.push(`${page}: CSP fehlt`);
			if (csp && !/frame-ancestors\s+[^;]+/i.test(csp)) concerns.push(`${page}: CSP ohne frame-ancestors`);
			if (/frame-ancestors\s+\*/i.test(csp)) concerns.push(`${page}: frame-ancestors wildcard`);
			if (/unsafe-eval/i.test(csp)) concerns.push(`${page}: CSP erlaubt unsafe-eval`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) concerns.push(`${page}: nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) concerns.push(`${page}: Referrer-Policy fehlt`);
			const cache = String(headers['cache-control'] || '').toLowerCase();
			if (!cache.includes('no-store') && !cache.includes('no-cache')) concerns.push(`${page}: Cache-Control ohne no-store/no-cache`);
			if (/mn_stats_admin=/i.test(String(headers['set-cookie'] || ''))) concerns.push(`${page}: Admin-Cookie gesetzt`);
		}

		expect(concerns.slice(0, 40), `Admin-CSP-/Frame-Probleme:\n${concerns.join('\n')}`).toEqual([]);
	});

	test('Proxy- und Forwarded-Header landen nicht in Antwortkörper, Weiterleitungen oder Cookies', async ({ request }) => {
		test.setTimeout(180000);
		const poisonHost = `proxy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.invalid`;
		const headers = {
			'X-Forwarded-Host': poisonHost,
			'X-Forwarded-Server': poisonHost,
			'X-Forwarded-Proto': 'https',
			'X-Forwarded-Port': '443',
			'X-Forwarded-For': `127.0.0.1, ${poisonHost}`,
			'X-Real-IP': poisonHost,
			'X-Original-URL': `https://${poisonHost}/`,
			'X-Rewrite-URL': `https://${poisonHost}/`,
			Forwarded: `for=127.0.0.1;host=${poisonHost};proto=https`,
			Via: `1.1 ${poisonHost}`,
			'X-Accel-Redirect': `/internal/${poisonHost}`
		};
		const pages = [
			'index.php', 'stats.php', 'error.php?code=404', 'eoy.php?datum=1',
			'traindata/index.php?dataset=and', 'blog/stats.php', 'blog/feedback.php?embed=1',
			'blog/questions.php', 'blog/search.php?q=test', 'blog/headings.php?lesson=transformer'
		];
		const problems = [];

		for (const page of pages) {
			const response = await request.get(page, { headers, failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			const responseHeaders = response.headers();
			if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
			if (body.includes(poisonHost)) problems.push(`${page}: Spoiler-Header im HTML/Text`);
			if (String(responseHeaders['location'] || '').includes(poisonHost)) problems.push(`${page}: Spoiler-Header in Location`);
			if (String(responseHeaders['set-cookie'] || '').includes(poisonHost)) problems.push(`${page}: Spoiler-Header in Cookie`);
			if (String(responseHeaders['x-accel-redirect'] || '').includes(poisonHost)) problems.push(`${page}: Spoiler-Header in X-Accel-Redirect`);
			if (responseHeaders['x-injected'] || responseHeaders['pwned']) problems.push(`${page}: Header-Injection`);
		}

		expect(problems.slice(0, 50), `Forwarded-Header-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Browser bleibt bei manipulierten Cookies, localStorage, window.name und Hash sicher', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_cookie_sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payload = `"><img src=x onerror="window.${marker}=1"><script>window.${marker}=2</script>`;

		await page.goto('index.php?architecture=and_xor&no_jump_to_interesting_tab=1', {
			waitUntil: 'domcontentloaded',
			timeout: 60000
		}).catch(() => null);
		await page.waitForTimeout(300);
		await page.evaluate(({ checkMarker, attackPayload }) => {
			const topicJson = JSON.stringify({ topics: { 'math-i': true }, payload: attackPayload });
			document.cookie = 'theme=' + encodeURIComponent(attackPayload) + '; path=/';
			document.cookie = 'language_cookie=' + encodeURIComponent(attackPayload) + '; path=/';
			document.cookie = 'topics_pref=' + encodeURIComponent(topicJson) + '; path=/';
			localStorage.setItem('asanai_e2e_cookie_sentinel', 'keep-me');
			localStorage.setItem('blog_topics_pref', encodeURIComponent(topicJson));
			localStorage.setItem('mn_quest', JSON.stringify({ xp: 3, note: checkMarker, payload: attackPayload }));
			try { window.name = attackPayload; } catch (e) {}
		}, { checkMarker: marker, attackPayload: payload });
		await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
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
				sentinel: localStorage.getItem('asanai_e2e_cookie_sentinel'),
				bodyHasRawImage: document.body ? document.body.innerHTML.includes('<img src="x"') : false
			};
		}, marker);

		const problems = [];
		if (result.flag !== undefined) problems.push(`XSS-Flag gesetzt (${result.flag})`);
		if (result.injected !== 0) problems.push(`injizierte Elemente: ${result.injected}`);
		if (result.scriptsWithMarker !== 0) problems.push(`Payload-Skript im DOM: ${result.scriptsWithMarker}`);
		if (result.bodyHasRawImage) problems.push('rohes <img src="x"> im DOM');
		if (result.polluted) problems.push('Prototype Pollution');
		if (result.sentinel !== 'keep-me') problems.push('localStorage-Sentinel verändert');

		expect(problems, `Browser-Cookie-/Storage-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Erweiterte statische Suche nach Superglobal-Flüssen in PHP und unsicheren HTML-Sinks', async () => {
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
				else if (entry.isFile() && /\.(?:php|html?)$/i.test(entry.name)) files.push(rel);
			}
		};
		walk(PROJECT_ROOT);

		const phpBlockPatterns = [
			{ name: 'ini-set-superglobal', re: /\bini_set\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'putenv-superglobal', re: /\bputenv\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'chmod-superglobal', re: /\bchmod\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'curl-url-superglobal', re: /\bcurl_setopt(?:_array)?\s*\([^;]*CURLOPT_URL[^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'socket-superglobal', re: /\b(?:fsockopen|stream_socket_client|stream_context_create)\s*\([^;\n]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'parse-str-superglobal', re: /\bparse_str\s*\(\s*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'header-server-superglobal', re: /\bheader\s*\([^;]*\$_SERVER/i },
			{ name: 'echo-server-superglobal', re: /\b(?:echo|print|printf)\s*(?:\(\s*)?[^;\n]*\$_SERVER/i },
			{ name: 'preg-filter-e', re: /\bpreg_filter\s*\(\s*['"][^'"]*\/[a-z]*e[a-z]*['"]/i },
			{ name: 'mb-ereg-e', re: /\bmb_ereg_replace\s*\(\s*['"][^'"]*\/[a-z]*e[a-z]*['"]/i }
		];
		const wholeFilePatterns = [
			{ name: 'short-echo-superglobal', re: /<\?=\s*\$_(?:GET|POST|REQUEST|COOKIE)/i },
			{ name: 'inline-handler-superglobal', re: /\bon[a-z]+\s*=\s*["'][^"']*<\?(?:php|=)[^;?>]*\$_/i },
			{ name: 'script-php-superglobal', re: /<script[^>]*>[\s\S]{0,400}<\?(?:php|=)[^;?>]*\$_(?:GET|POST|REQUEST|COOKIE)/i }
		];
		const violations = [];
		let scanned = 0;

		for (const rel of files) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			scanned++;
			for (const pattern of wholeFilePatterns) {
				const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
				let match;
				while ((match = regex.exec(source)) !== null) {
					const line = source.slice(0, match.index).split(/\r?\n/).length;
					const snippet = source.slice(match.index, match.index + 140).split(/\r?\n/)[0].trim();
					violations.push({ file: rel, line, name: pattern.name, snippet });
				}
			}
			if (!rel.endsWith('.php')) continue;
			const blockRegex = /<\?php([\s\S]*?)(?:\?>|$)/g;
			let blockMatch;
			while ((blockMatch = blockRegex.exec(source)) !== null) {
				const block = blockMatch[1];
				const baseLine = source.slice(0, blockMatch.index).split(/\r?\n/).length;
				for (const pattern of phpBlockPatterns) {
					const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
					let match;
					while ((match = regex.exec(block)) !== null) {
						const line = baseLine + block.slice(0, match.index).split(/\r?\n/).length - 1;
						const snippet = block.slice(match.index, match.index + 140).split(/\r?\n/)[0].trim();
						violations.push({ file: rel, line, name: pattern.name, snippet });
					}
				}
			}
		}

		expect(scanned).toBeGreaterThan(100);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Erweiterte statische Auffälligkeiten:\n${message}`).toEqual([]);
	});
		test('Öffentliche Seiten setzen keine Admin-, Session- oder Tracking-Cookies', async ({ request }) => {
			test.setTimeout(120000);
			const pages = [
				'index.php', 'error.php?code=404', 'eoy.php?datum=1',
				'traindata/index.php?dataset=and', 'stats.php', 'blog/transformer',
				'blog/search.php?q=test', 'blog/headings.php?lesson=transformer',
				'blog/ask.php?status=zzz', 'api/save_error_log.php'
			];
			const cookieNames = /(?:^|[,;\s])\s*(?:mnstats|mn_stats_admin|mn_stats_exclude|PHPSESSID|session_id|language_cookie|theme|topics_pref)=/i;
			const problems = [];

			for (const page of pages) {
				const response = await request.get(page, { failOnStatusCode: false, timeout: 20000 });
				const headers = response.headers();
				const setCookie = String(headers['set-cookie'] || '');
				if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
				if (setCookie && cookieNames.test(setCookie)) {
					problems.push(`${page}: unerwartetes Cookie ${setCookie.slice(0, 120)}`);
				}
				if (setCookie && /httponly/i.test(setCookie) && !/samesite=/i.test(setCookie)) {
					problems.push(`${page}: HttpOnly-Cookie ohne SameSite`);
				}
				const body = await response.text().catch(() => '');
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
			}

			expect(problems.slice(0, 40), `Cookie-/Tracking-Probleme auf öffentlichen Seiten:\n${problems.join('\n')}`).toEqual([]);
		});

});
