const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN, gotoApp, debugLogDir, listDebugLogFiles, cleanupDebugLogFiles } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

test.describe('Sicherheits- und Safety-Härtung: Tokens, Nebenläufigkeit, Binärdaten, Grenzen, Cache-Isolation', () => {
	test('Feedback-Tokens sind an Pfad und Signatur gebunden und werden bei Manipulation abgelehnt', async ({ request }) => {
		test.setTimeout(120000);
		let analyticsDirReady = false;
		try {
			if (fs.existsSync('/var/www')) {
				fs.mkdirSync('/var/www/.asanai-blog', { recursive: true, mode: 0o777 });
				fs.chmodSync('/var/www/.asanai-blog', 0o777);
				analyticsDirReady = true;
			}
		} catch (e) {}
		const pageResponse = await request.get('blog/transformer', { failOnStatusCode: false, timeout: 25000 });
		const pageBody = await pageResponse.text().catch(() => '');
		const match = pageBody.match(/window\.__MNFeedback=(\{[^\n]*\});/);
		if (!match) {
			if (!analyticsDirReady) {
				expect(pageResponse.status(), 'blog/transformer: HTTP-Status').toBeLessThan(500);
				expect(PHP_ERROR_PATTERN.test(pageBody), 'blog/transformer: PHP error text').toBe(false);
				return;
			}
			expect(match, 'window.__MNFeedback-Konfiguration fehlt auf der Lesson-Seite').toBeTruthy();
			return;
		}
		const config = JSON.parse(match[1]);
		const problems = [];
		if (pageResponse.status() >= 500) problems.push(`blog/transformer: HTTP ${pageResponse.status()}`);
		if (!config || !config.enabled) problems.push('Feedback-Konfiguration ist nicht aktiviert');
		if (!config || typeof config.token !== 'string' || config.token.length < 40) problems.push('Feedback-Token fehlt oder ist zu kurz');
		if (!config || typeof config.slug !== 'string' || !config.slug) problems.push('Feedback-Slug fehlt');

		const otherSlug = config.slug === 'index' ? 'transformer' : 'index';
		const attempts = [
			{ label: 'path mismatch', path: otherSlug, token: config.token, reaction: 'helpful', error: 'invalid_token' },
			{ label: 'tampered signature', path: config.slug, token: config.token.slice(0, -5) + (config.token.slice(-5, -4) === 'A' ? 'B' : 'A') + config.token.slice(-4), reaction: 'helpful', error: 'invalid_token' },
			{ label: 'array token', path: config.slug, token: [config.token], reaction: 'helpful', error: 'invalid_token' },
			{ label: 'invalid reaction', path: config.slug, token: config.token, reaction: 'not-a-real-reaction', error: 'invalid_reaction' }
		];
		for (const attempt of attempts) {
			const response = await request.post('blog/feedback_track.php', {
				headers: { 'Content-Type': 'application/json' },
				data: JSON.stringify({ path: attempt.path, token: attempt.token, reaction: attempt.reaction }),
				failOnStatusCode: false,
				timeout: 20000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 400) problems.push(`${attempt.label}: erwartet 400, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${attempt.label}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${attempt.label}: SQL error text`);
			try {
				const parsed = JSON.parse(body);
				if (parsed.error !== attempt.error) problems.push(`${attempt.label}: erwartet ${attempt.error}, erhalten ${JSON.stringify(parsed.error)}`);
			} catch (e) {
				problems.push(`${attempt.label}: Antwort ist kein gültiges JSON`);
			}
		}

		expect(problems.slice(0, 30), `Feedback-Token-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Parallele ZIP-Downloads und Log-Schreibvorgänge kollidieren nicht und räumen auf', async ({ request }) => {
		test.setTimeout(180000);
		const problems = [];
		const zipBefore = new Set(fs.readdirSync('/tmp').filter((name) => name.endsWith('.zip')));
		const zipResponses = await Promise.all(['and', 'xor', 'and', 'xor'].map((dataset) => (
			request.get(`traindata/zip.php?dataset=${dataset}`, { failOnStatusCode: false, timeout: 30000 })
		)));
		for (const response of zipResponses) {
			const bytes = await response.body();
			if (response.status() !== 200) problems.push(`zip parallel: HTTP ${response.status()}`);
			if (bytes.subarray(0, 2).toString() !== 'PK') problems.push('zip parallel: kein gültiges ZIP');
			if (PHP_ERROR_PATTERN.test(bytes.subarray(0, 500).toString())) problems.push('zip parallel: PHP error text');
		}
		const zipAfter = fs.readdirSync('/tmp').filter((name) => name.endsWith('.zip') && !zipBefore.has(name));
		if (zipAfter.length) problems.push(`zip parallel: Temp-Dateien nicht aufgeräumt: ${zipAfter.join(', ')}`);

		const directory = debugLogDir();
		const directoryVisible = fs.existsSync(directory);
		const before = listDebugLogFiles();
		try {
			const markers = Array.from({ length: 4 }, (_, index) => `parallel-log-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`);
			const logResponses = await Promise.all(markers.map((marker) => (
				request.post('api/save_error_log.php', { form: { html_code: `<pre>${marker}</pre>` }, failOnStatusCode: false, timeout: 20000 })
			)));
			for (const response of logResponses) {
				const body = await response.text().catch(() => '');
				if (response.status() !== 200) problems.push(`save_error_log parallel: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push('save_error_log parallel: PHP error text');
				const parsed = JSON.parse(body);
				if (parsed.status !== 'success') problems.push(`save_error_log parallel: ${JSON.stringify(parsed)}`);
			}
			if (directoryVisible) {
				const created = listDebugLogFiles().filter((name) => !before.includes(name));
				for (const marker of markers) {
					const found = created.some((name) => fs.readFileSync(path.join(directory, name), 'utf8').includes(marker));
					if (!found) problems.push(`save_error_log parallel: Marker ${marker} fehlt`);
				}
			}
		} finally {
			cleanupDebugLogFiles(before);
		}

		expect(problems.slice(0, 30), `Nebenläufigkeits-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Binäre, kaputte UTF-8- und Steuerzeichen-Payloads erzeugen keine Serverfehler oder Leaks', async ({ request }) => {
		test.setTimeout(180000);
		const endpoints = [
			'error.php?code=%FF%FE%80',
			'eoy.php?datum=%FF%FE%80&lang=%FF%FE%80',
			'traindata/index.php?dataset=%FF%FE%80',
			'traindata/zip.php?dataset=%FF%FE%80',
			'php_files/get_number_of_model_names.php?name=%FF%FE%80',
			'blog/search.php?q=%FF%FE%80',
			'blog/headings.php?lesson=%FF%FE%80',
			'blog/image.php?f=%FF%FE%80',
			'blog/ask.php?status=%FF%FE%80'
		];
		const problems = [];
		for (const endpoint of endpoints) {
			const response = await request.get(endpoint, { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${endpoint}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: SQL error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}: sensitiver Marker`);
			if (response.headers()['x-injected']) problems.push(`${endpoint}: Header-Injection`);
		}

		const badPayloads = [
			Buffer.from([0x7b, 0xff, 0xfe, 0x80, 0x00, 0x7d]),
			Buffer.from([0x00, 0x01, 0x02, 0x03, 0x7f, 0xff]),
			Buffer.from('{"question":' + 'A'.repeat(100) + '\u0000}')
		];
		for (const endpoint of ['blog/track.php', 'blog/feedback_track.php', 'blog/ask.php', 'api/save_error_log.php']) {
			for (const payload of badPayloads) {
				const response = await request.post(endpoint, {
					headers: { 'Content-Type': 'application/json' },
					data: payload,
					failOnStatusCode: false,
					timeout: 20000
				});
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`POST ${endpoint} binär: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`POST ${endpoint} binär: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`POST ${endpoint} binär: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`POST ${endpoint} binär: sensitiver Marker`);
			}
		}

		expect(problems.slice(0, 50), `Binär-/UTF-8-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Sehr lange Suchbegriffe und viele Query-Parameter bleiben ohne Absturz oder 414', async ({ request }) => {
		test.setTimeout(180000);
		const longValue = 'A'.repeat(3500);
		const longCases = [
			['blog/search.php', 'q'],
			['blog/headings.php', 'lesson'],
			['error.php', 'code'],
			['eoy.php', 'datum'],
			['traindata/index.php', 'dataset'],
			['api/save_error_log.php', 'html_code']
		];
		const many = new URL('blog/search.php', BASE_URL);
		for (let index = 0; index < 90; index++) {
			many.searchParams.set(`p${index}`, `v${index}`);
		}
		const problems = [];

		for (const [endpoint, param] of longCases) {
			const url = new URL(endpoint, BASE_URL);
			url.searchParams.set(param, longValue);
			const response = await request.get(url.toString(), { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${endpoint} langer ${param}: HTTP ${response.status()}`);
			if (response.status() === 414) problems.push(`${endpoint} langer ${param}: HTTP 414`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} langer ${param}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} langer ${param}: SQL error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint} langer ${param}: sensitiver Marker`);
		}

		const manyResponse = await request.get(many.toString(), { failOnStatusCode: false, timeout: 20000 });
		const manyBody = await manyResponse.text().catch(() => '');
		if (manyResponse.status() >= 500) problems.push(`blog/search.php viele Parameter: HTTP ${manyResponse.status()}`);
		if (manyResponse.status() === 414) problems.push('blog/search.php viele Parameter: HTTP 414');
		if (PHP_ERROR_PATTERN.test(manyBody)) problems.push('blog/search.php viele Parameter: PHP error text');
		try {
			JSON.parse(manyBody);
		} catch (e) {
			problems.push('blog/search.php viele Parameter: kein gültiges JSON');
		}

		expect(problems.slice(0, 40), `Längen-/Parameter-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('CORS gibt auch bei null-, Subdomain- und fremden Origin-Varianten nichts frei', async ({ request }) => {
		test.setTimeout(180000);
		const endpoints = [
			'index.php', 'stats.php', 'eoy.php?datum=1', 'api/save_error_log.php',
			'asanai.js.php', 'traindata/index.php?dataset=and', 'blog/search.php?q=test',
			'blog/headings.php?lesson=transformer', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php', 'blog/track.php',
			'blog/feedback_track.php'
		];
		const origins = [
			'null',
			'https://localhost.evil.example',
			'http://localhost.localdomain.evil.example',
			'https://localhost@evil.example',
			'https://evil.example#localhost',
			'https://evil.example?localhost'
		];
		const problems = [];

		for (const endpoint of endpoints) {
			for (const origin of origins) {
				const response = await request.get(endpoint, {
					headers: { Origin: origin },
					failOnStatusCode: false,
					timeout: 20000
				});
				const headers = response.headers();
				const acao = String(headers['access-control-allow-origin'] || '');
				if (acao === '*' || acao === origin || /evil/i.test(acao)) {
					problems.push(`GET ${endpoint} Origin=${origin}: unsicheres ACAO ${acao}`);
				}
				if (String(headers['access-control-allow-credentials'] || '').toLowerCase() === 'true' && (!acao || acao === '*')) {
					problems.push(`GET ${endpoint} Origin=${origin}: ACAC ohne konkrete Origin`);
				}
				if (response.status() >= 500) problems.push(`GET ${endpoint} Origin=${origin}: HTTP ${response.status()}`);
				const body = await response.text().catch(() => '');
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`GET ${endpoint} Origin=${origin}: PHP error text`);
			}
		}

		expect(problems.slice(0, 50), `CORS-Origin-Varianten-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Weiterleitungen bleiben same-origin und tragen keine ausnutzbaren Header', async ({ request }) => {
		test.setTimeout(120000);
		const poison = 'redirect-check.invalid';
		const targets = [
			{ url: `blog/feedback.php?next=https://${poison}/&url=https://${poison}/`, basePath: 'blog/feedback.php' },
			{ url: `blog/questions.php?redirect=https://${poison}/`, basePath: 'blog/questions.php' },
			{ url: `cosmo/index.php?next=https://${poison}/`, basePath: 'cosmo/index.php' },
			{ url: `blog/feedback.php?x=%0d%0aX-Injected:%20yes`, basePath: 'blog/feedback.php' }
		];
		const problems = [];

		for (const target of targets) {
			const response = await request.get(target.url, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${target.url}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${target.url}: PHP error text`);
			if (headers['x-injected'] || headers['pwned']) problems.push(`${target.url}: Header-Injection`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${target.url}: nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${target.url}: Referrer-Policy fehlt`);
			const location = String(headers['location'] || '');
			if (location) {
				if (/[\r\n]/.test(location)) problems.push(`${target.url}: Zeilenumbruch im Location-Header`);
				if (/^(?:javascript|data|vbscript):/i.test(location.trim())) problems.push(`${target.url}: gefährliches Redirect-Schema ${location}`);
				if (/^(?:\\\\|\/\/)/.test(location.trim())) {
					if (location.includes(poison)) problems.push(`${target.url}: Protokoll-relative Fremdweiterleitung ${location}`);
				}
				try {
					const parsed = new URL(location, BASE_URL);
					const base = new URL(BASE_URL);
					if (parsed.origin !== base.origin) problems.push(`${target.url}: Cross-Origin-Redirect ${location}`);
				} catch (e) {
					problems.push(`${target.url}: ungültige Location ${location}`);
				}
			}
		}

		expect(problems.slice(0, 40), `Redirect-Header-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Service Worker cached keine privaten, Admin-, API- oder Blog-Pfade', async ({ page }) => {
		test.setTimeout(240000);
		page.__asanaiAllowBrowserErrors = true;
		await gotoApp(page, 'index.php?architecture=and_xor&no_jump_to_interesting_tab=1');
		await page.evaluate(async () => {
			if (!('serviceWorker' in navigator)) return false;
			await Promise.race([
				navigator.serviceWorker.ready,
				new Promise((resolve) => setTimeout(resolve, 15000))
			]);
			return true;
		});
		await page.waitForTimeout(500);
		const state = await page.evaluate(async () => {
			const paths = [
				'stats.php', 'api/save_error_log.php', 'blog/',
				'blog/transformer', 'blog/feedback', 'blog/questions'
			];
			const results = {};
			for (const target of paths) {
				try {
					await fetch(target, { cache: 'no-store' });
				} catch (e) {}
				results[target] = !!(await caches.match(target, { ignoreSearch: true }));
			}
			return { keys: await caches.keys(), results };
		});
		const cachedPrivate = Object.entries(state.results).filter(([, cached]) => cached).map(([target]) => target);
		expect(state.keys.some((key) => key.startsWith('asanai-pwa-')), 'Toolkit-Service-Worker-Cache fehlt').toBe(true);
		expect(cachedPrivate, `Private Pfade im Service-Worker-Cache: ${cachedPrivate.join(', ')}`).toEqual([]);
	});

	test('save_error_log-Sanitizer bleibt bei verschachtelten und malformed HTML-Payloads sicher', async ({ request }) => {
		test.setTimeout(120000);
		const directory = debugLogDir();
		const directoryVisible = fs.existsSync(directory);
		const before = listDebugLogFiles();
		const payloads = [
			'<PRE onclick="alert(1)">x</PRE>',
			'<pre\tdata-x="1">x</pre>',
			'<pre\n>evil</pre>',
			'<img src=x onerror=alert(1)>',
			'<svg><script>alert(1)</script></svg>',
			'<math><mtext><img src=x onerror=alert(1)></mtext></math>',
			'<scr<script>ipt>alert(1)</script>',
			'<!--<script>alert(1)</script>-->',
			'<![CDATA[<script>alert(1)</script>]]>',
			'<style>body{background:url(javascript:alert(1))}</style>',
			'<a href="javascript:alert(1)">x</a>',
			'<iframe srcdoc="<script>alert(1)</script>"></iframe>'
		];
		const problems = [];

		try {
			for (const payload of payloads) {
				const response = await request.post('api/save_error_log.php', { form: { html_code: payload }, failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${payload.slice(0, 30)}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${payload.slice(0, 30)}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${payload.slice(0, 30)}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${payload.slice(0, 30)}: sensitiver Marker`);
				const contentType = String(response.headers()['content-type'] || '').toLowerCase();
				if (!contentType.includes('application/json')) problems.push(`${payload.slice(0, 30)}: Content-Type nicht JSON`);
				let parsed;
				try {
					parsed = JSON.parse(body);
				} catch (e) {
					problems.push(`${payload.slice(0, 30)}: kein gültiges JSON`);
					continue;
				}
				if (parsed.status === 'success' && directoryVisible) {
					const created = listDebugLogFiles().filter((name) => !before.includes(name));
					for (const name of created) {
						const fetched = await request.get(`debuglogs/${encodeURIComponent(name)}`, { failOnStatusCode: false, timeout: 15000 });
						const fetchedBody = await fetched.text().catch(() => '');
						const fetchedType = String(fetched.headers()['content-type'] || '').toLowerCase();
						if (!fetchedType.includes('text/plain')) problems.push(`debuglogs/${name}: Content-Type nicht text/plain (${fetchedType})`);
						const nosniff = String(fetched.headers()['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
						if (!nosniff.includes('nosniff')) problems.push(`debuglogs/${name}: nosniff fehlt`);
						if (fetchedType.includes('text/html')) problems.push(`debuglogs/${name}: als HTML ausgeliefert`);
						if (fetchedBody.length > 1024 * 1024) problems.push(`debuglogs/${name}: übergroße Antwort`);
						try { fs.unlinkSync(path.join(directory, name)); } catch (e) {}
					}
				}
			}
		} finally {
			cleanupDebugLogFiles(before);
		}

		expect(problems.slice(0, 50), `Sanitizer-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
