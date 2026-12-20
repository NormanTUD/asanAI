const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN, debugLogDir, listDebugLogFiles, cleanupDebugLogFiles } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];
const DISCLOSURE_MARKERS = ['/var/www/', '/home/', 'Stack trace:', '#0 ', 'Fatal error', 'Parse error', 'PHP Warning', 'PHP Notice', 'Deprecated:', 'PDOException', 'SQLSTATE'];
const SKIP_PREFIXES = [
	'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
	'libs', 'tf', 'poster', 'screens',
	'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
	'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
	'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
	'blog/history_presentation', 'blog/llm_interpretability_papers',
	'presentation/Graphics', 'presentation/new_graphics'
];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function isExcluded(rel) {
	return SKIP_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
		|| rel.split('/').some((segment) => segment.startsWith('.'));
}

function discoverFiles(extensions) {
	const results = [];
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
			const full = path.join(dir, entry.name);
			const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
			if (!rel || isExcluded(rel)) continue;
			if (entry.isDirectory()) walk(full);
			else if (entry.isFile() && extensions.includes(path.extname(entry.name).toLowerCase())) results.push(rel);
		}
	};
	walk(PROJECT_ROOT);
	return results.sort();
}

async function runInBatches(items, batchSize, worker) {
	for (let index = 0; index < items.length; index += batchSize) {
		await Promise.all(items.slice(index, index + batchSize).map(worker));
	}
}

test.describe('Breite Sicherheits- und Safety-Inventur: Header, Caching, Privacy, Konsistenz, Assets, Service Worker', () => {
	let passwordFileBackup = null;

	test.beforeAll(() => {
		const passwordFile = '/etc/blogpassword';
		let exists = false;
		let nonEmpty = false;
		try {
			exists = fs.existsSync(passwordFile);
			nonEmpty = exists && fs.statSync(passwordFile).size > 0;
		} catch (e) {}
		if (exists && nonEmpty) return;
		passwordFileBackup = { exists, content: null, mode: null };
		if (exists) {
			try {
				passwordFileBackup.content = fs.readFileSync(passwordFile);
				passwordFileBackup.mode = fs.statSync(passwordFile).mode & 0o777;
			} catch (e) {}
		}
		try {
			fs.writeFileSync(passwordFile, `e2e-inventory-${Date.now()}-${Math.random().toString(36).slice(2, 10)}\n`, { mode: 0o644 });
			fs.chmodSync(passwordFile, 0o644);
		} catch (e) {
			console.log('[wide-inventory-test] Passwortdatei nicht schreibbar: ' + e.message);
		}
	});

	test.afterAll(() => {
		if (!passwordFileBackup) return;
		const passwordFile = '/etc/blogpassword';
		try {
			if (passwordFileBackup.exists) {
				fs.writeFileSync(passwordFile, passwordFileBackup.content || '', { mode: passwordFileBackup.mode || 0o644 });
				if (passwordFileBackup.mode !== null) fs.chmodSync(passwordFile, passwordFileBackup.mode);
			} else if (fs.existsSync(passwordFile)) {
				fs.unlinkSync(passwordFile);
			}
		} catch (e) {
			console.log('[wide-inventory-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
		}
	});

	test('Automatischer Header-/Fehler-/Leak-Scan über alle entdeckten PHP-/HTML-Seiten', async ({ request }) => {
		test.setTimeout(420000);
		const files = discoverFiles(['.php', '.html', '.htm'])
			.filter((rel) => rel !== 'blog/asanai_blog_proxy.php' && rel !== 'error.php');
		const problems = [];
		let checked = 0;

		await runInBatches(files, 6, async (rel) => {
			const response = await request.get(rel, { failOnStatusCode: false, timeout: 20000 });
			checked++;
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${rel}: HTTP ${response.status()}`);
			if (headers['x-powered-by']) problems.push(`${rel}: X-Powered-By geleakt`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${rel}: nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${rel}: Referrer-Policy fehlt`);
			const acao = String(headers['access-control-allow-origin'] || '');
			if (acao === '*' || /evil/i.test(acao)) problems.push(`${rel}: unsicheres CORS ${acao}`);
			if (headers['x-injected'] || headers['pwned']) problems.push(`${rel}: Header-Injection`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${rel}: SQL error text`);
			const marker = hasAny(body, SENSITIVE_MARKERS);
			if (marker) problems.push(`${rel}: sensitiver Marker "${marker}"`);
			if (/^\s*<\?php\b/.test(body)) problems.push(`${rel}: PHP-Quellcode geleakt`);
			const disclosure = hasAny(body, DISCLOSURE_MARKERS);
			if (disclosure) problems.push(`${rel}: Fehlerdisclosure "${disclosure}"`);
			if (/Index of \//i.test(body)) problems.push(`${rel}: Directory-Listing`);
		});

		expect(checked).toBeGreaterThan(40);
		expect(problems.slice(0, 60), `Seiten-Inventar-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Private Endpunkte ignorieren Conditional-Request-Header und liefern keine Cache-Treffer', async ({ request }) => {
		test.setTimeout(180000);
		const conditionalHeaders = {
			'If-None-Match': '"e2e-not-a-real-etag"',
			'If-Modified-Since': 'Wed, 21 Oct 2099 07:28:00 GMT'
		};
		const privateEndpoints = [
			'api/save_error_log.php', 'stats.php', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php',
			'blog/ask.php?status=zzz', 'blog/track.php', 'blog/feedback_track.php'
		];
		const publicPages = ['index.php', 'blog/transformer', 'error.php?code=404', 'eoy.php?datum=1'];
		const problems = [];

		for (const endpoint of privateEndpoints) {
			const response = await request.get(endpoint, { headers: conditionalHeaders, failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() === 304) problems.push(`${endpoint}: HTTP 304 trotz privater Antwort`);
			if (response.status() >= 500) problems.push(`${endpoint}: HTTP ${response.status()}`);
			const cache = String(headers['cache-control'] || '').toLowerCase();
			if (!cache.includes('no-store') && !cache.includes('no-cache')) {
				problems.push(`${endpoint}: Cache-Control ohne no-store/no-cache (${cache || 'leer'})`);
			}
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}: sensitiver Marker`);
			if (headers['etag'] && String(headers['etag']).includes('e2e-not-a-real-etag')) {
				problems.push(`${endpoint}: ETag reflektiert`);
			}
		}

		for (const page of publicPages) {
			const response = await request.get(page, { headers: conditionalHeaders, failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() === 304) problems.push(`${page}: HTTP 304 für dynamische Seite`);
			if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
		}

		expect(problems.slice(0, 40), `Caching-/Conditional-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('DNT, Sec-GPC und Prefetch-Header deaktivieren Analytics-Konfiguration und Cookies', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		const optOutHeaderSets = [
			{ DNT: '1' },
			{ 'Sec-GPC': '1' },
			{ 'Sec-Purpose': 'prefetch;prerender' },
			{ Purpose: 'prefetch' }
		];
		for (const headers of optOutHeaderSets) {
			const response = await request.get('blog/transformer', { headers, failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			const responseHeaders = response.headers();
			if (response.status() !== 200) problems.push(`${JSON.stringify(headers)}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${JSON.stringify(headers)}: PHP error text`);
			if (body.includes('window.__MNAnalytics=')) problems.push(`${JSON.stringify(headers)}: Analytics-Konfiguration trotz Opt-out ausgegeben`);
			if (/mnstats=|mn_stats_admin=|mn_stats_exclude=|session_id=/i.test(String(responseHeaders['set-cookie'] || ''))) {
				problems.push(`${JSON.stringify(headers)}: Tracking-/Session-Cookie gesetzt`);
			}
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${JSON.stringify(headers)}: sensitiver Marker`);
		}

		expect(problems.slice(0, 30), `Privacy-Opt-out-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Admin-Endpunkte verkraften Array-, Nested- und Type-Confusion-Query-Parameter ohne Leak oder Fehler', async ({ request }) => {
		test.setTimeout(180000);
		const endpoints = ['blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php'];
		const queries = [
			'view[]=feedback', 'tab[]=all', 'path[]=index', 'range[]=30', 'q[]=x',
			'open[]=1', 'page[]=2', 'status[]=new', 'reaction[]=helpful', 'embed[]=1',
			'theme[]=light', 'view[x][y]=1', 'range[0]=30', 'csrf[]=x', 'action[]=login',
			'day[]=2026-01-01', 'hour[]=1', 'weekday[]=1', 'source[]=x', 'ref_type[]=x',
			'compare[]=1', 'bug[]=1', 'has_comment[]=1', 'present[]=1'
		];
		const adminMarkers = ['Sign out', 'Export CSV', 'Download SQLite backup', 'Clear answer cache', 'Delete cached log entries'];
		const problems = [];

		for (const endpoint of endpoints) {
			for (const query of queries) {
				const url = new URL(endpoint, BASE_URL);
				const extra = query.split('&');
				for (const pair of extra) {
					const idx = pair.indexOf('=');
					url.searchParams.append(idx >= 0 ? pair.slice(0, idx) : pair, idx >= 0 ? pair.slice(idx + 1) : '');
				}
				const response = await request.get(url.toString(), { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${endpoint}?${query}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}?${query}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}?${query}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}?${query}: sensitiver Marker`);
				if (/mn_stats_admin=/i.test(String(response.headers()['set-cookie'] || ''))) {
					problems.push(`${endpoint}?${query}: Admin-Cookie gesetzt`);
				}
				for (const marker of adminMarkers) {
					if (body.includes(marker)) problems.push(`${endpoint}?${query}: Admin-Markierung "${marker}"`);
				}
			}
		}

		expect(problems.slice(0, 50), `Admin-Query-Confusion-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Blog-URL-Kanonisierung und Admin-Endpunkte leiten sicher und same-origin weiter', async ({ request }) => {
		test.setTimeout(120000);
		const cases = [
			{ url: 'blog/transformer.php', expectRedirect: true },
			{ url: 'blog/transformer.php?x=%0d%0aX-Injected:%20yes', expectRedirect: true },
			{ url: 'blog/transformer.php?url=https://evil.example/phish', expectRedirect: true },
			{ url: 'blog/transformer.php//', expectRedirect: false },
			{ url: 'blog/stats.php', expectRedirect: false },
			{ url: 'blog/questions.php', expectRedirect: false },
			{ url: 'blog/track.php', expectRedirect: false },
			{ url: 'blog/feedback_track.php', expectRedirect: false },
			{ url: 'blog/ask.php', expectRedirect: false },
			{ url: 'blog/feedback.php', expectRedirect: true }
		];
		const base = new URL(BASE_URL);
		const problems = [];

		for (const item of cases) {
			const response = await request.get(item.url, { failOnStatusCode: false, maxRedirects: 0, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			const status = response.status();
			const location = String(headers['location'] || '');
			if (status >= 500) problems.push(`${item.url}: HTTP ${status}`);
			if (headers['x-injected'] || headers['pwned']) problems.push(`${item.url}: Header-Injection`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${item.url}: PHP error text`);
			if (item.expectRedirect) {
				if (![301, 302, 303, 307, 308].includes(status)) problems.push(`${item.url}: erwartet Redirect, erhalten ${status}`);
				if (!location) problems.push(`${item.url}: Redirect ohne Location`);
			} else if ([301, 302, 303, 307, 308].includes(status)) {
				problems.push(`${item.url}: unerwarteter Redirect ${status} -> ${location}`);
			}
			if (location) {
				if (/[\r\n]/.test(location)) problems.push(`${item.url}: CRLF im Location-Header`);
				if (/^(?:javascript|data|vbscript):/i.test(location.trim())) problems.push(`${item.url}: gefährliches Schema ${location}`);
				try {
					const parsed = new URL(location, base);
					if (parsed.origin !== base.origin) problems.push(`${item.url}: Cross-Origin-Redirect ${location}`);
				} catch (e) {
					problems.push(`${item.url}: ungültige Location ${location}`);
				}
			}
		}

		expect(problems.slice(0, 40), `Kanonisierungs-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Content-Type-Verwirrung und kaputte Bodies auf Schreib-APIs bleiben folgenlos', async ({ request }) => {
		test.setTimeout(180000);
		const beforeLogs = listDebugLogFiles();
		const problems = [];
		const tests = [
			{ endpoint: 'api/save_error_log.php', type: 'application/json', data: JSON.stringify({ html_code: '<pre>x</pre>' }) },
			{ endpoint: 'api/save_error_log.php', type: 'text/plain', data: 'html_code=<pre>x</pre>' },
			{ endpoint: 'api/save_error_log.php', type: 'application/x-www-form-urlencoded', data: JSON.stringify({ html_code: '<pre>x</pre>' }) },
			{ endpoint: 'api/save_error_log.php', type: 'multipart/form-data; boundary=----e2ebad', data: '----e2ebad\r\nbroken\r\n' },
			{ endpoint: 'blog/feedback_track.php', type: 'application/xml', data: '<event>leave</event>' },
			{ endpoint: 'blog/feedback_track.php', type: 'text/plain', data: JSON.stringify({ path: 'index', token: 'a'.repeat(32), reaction: 'helpful' }) },
			{ endpoint: 'blog/track.php', type: 'application/xml', data: '<event>view</event>' },
			{ endpoint: 'blog/track.php', type: 'text/plain', data: JSON.stringify({ event: 'view', token: 'a'.repeat(32) }) },
			{ endpoint: 'blog/ask.php', type: 'application/xml', data: '<question>x</question>' },
			{ endpoint: 'blog/ask.php', type: 'text/plain', data: JSON.stringify({ foo: 'bar' }) },
			{ endpoint: 'blog/stats.php', type: 'application/json', data: JSON.stringify({ action: 'login', password: 'x', csrf: 'x' }) },
			{ endpoint: 'blog/stats.php', type: 'text/plain', data: 'action=login&password=x&csrf=x' }
		];

		try {
			for (const item of tests) {
				const response = await request.post(item.endpoint, {
					headers: { 'Content-Type': item.type },
					data: item.data,
					failOnStatusCode: false,
					timeout: 25000
				});
				const body = await response.text().catch(() => '');
				const label = `${item.endpoint} [${item.type}]`;
				if (response.status() >= 500) problems.push(`${label}: HTTP ${response.status()}`);
				if (response.status() === 415) problems.push(`${label}: unnötiger HTTP 415`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${label}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${label}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${label}: sensitiver Marker`);
				if (/mn_stats_admin=/i.test(String(response.headers()['set-cookie'] || ''))) {
					problems.push(`${label}: Admin-Cookie gesetzt`);
				}
				if (response.headers()['content-disposition']) problems.push(`${label}: Download-Header gesetzt`);
			}
		} finally {
			cleanupDebugLogFiles(beforeLogs);
		}
		if (listDebugLogFiles().length > beforeLogs.length) problems.push('Neue Debug-Log-Dateien durch Content-Type-Verwirrung');

		expect(problems.slice(0, 50), `Content-Type-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('traindata/zip.php setzt sichere Download-Header, unterstützt HEAD und blockt Schreibmethoden', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		for (const dataset of ['and', 'xor', 'egg_shape']) {
			const response = await request.get(`traindata/zip.php?dataset=${dataset}`, { failOnStatusCode: false, timeout: 30000 });
			const bytes = await response.body();
			const headers = response.headers();
			if (response.status() !== 200) problems.push(`${dataset}: HTTP ${response.status()}`);
			if (!String(headers['content-type'] || '').toLowerCase().includes('application/zip')) problems.push(`${dataset}: Content-Type kein application/zip`);
			const disposition = String(headers['content-disposition'] || '');
			if (!new RegExp(`filename="?${dataset}\\.zip"?`, 'i').test(disposition)) problems.push(`${dataset}: Content-Disposition unerwartet: ${disposition}`);
			if (/[\r\n]/.test(disposition)) problems.push(`${dataset}: CRLF in Content-Disposition`);
			if (bytes.subarray(0, 2).toString() !== 'PK') problems.push(`${dataset}: kein ZIP-Header`);
			if (PHP_ERROR_PATTERN.test(bytes.subarray(0, 500).toString())) problems.push(`${dataset}: PHP error text`);
		}

		const head = await request.fetch('traindata/zip.php?dataset=and', { method: 'HEAD', failOnStatusCode: false, timeout: 20000 });
		const headBytes = await head.body();
		if (head.status() !== 200) problems.push(`HEAD zip: HTTP ${head.status()}`);
		if (headBytes.length !== 0) problems.push('HEAD zip: Body nicht leer');
		if (!String(head.headers()['content-type'] || '').toLowerCase().includes('application/zip')) problems.push('HEAD zip: Content-Type fehlt');

		for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
			const response = await request.fetch('traindata/zip.php?dataset=and', { method, failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() !== 405) problems.push(`${method} zip: erwartet 405, erhalten ${response.status()}`);
			if (!body.includes('Method Not Allowed')) problems.push(`${method} zip: falsche Antwort`);
		}

		for (const dataset of ['', '../etc', 'and;id', '$(id)', 'and%00', ['and']]) {
			const params = Array.isArray(dataset) ? { 'dataset[]': dataset[0] } : { dataset };
			const qs = new URLSearchParams();
			for (const [key, value] of Object.entries(params)) qs.set(key, value);
			const response = await request.get(`traindata/zip.php?${qs.toString()}`, { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`zip ${JSON.stringify(dataset)}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`zip ${JSON.stringify(dataset)}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`zip ${JSON.stringify(dataset)}: sensitiver Marker`);
			if (String(response.headers()['content-type'] || '').toLowerCase().includes('application/zip')) {
				problems.push(`zip ${JSON.stringify(dataset)}: ungültiges Dataset lieferte ZIP`);
			}
		}

		expect(problems.slice(0, 40), `ZIP-Sicherheitsprobleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Blog-Service-Worker cached keine privaten API-, Admin-, Such- oder RAG-Pfade', async ({ page }) => {
		test.setTimeout(240000);
		page.__asanaiAllowBrowserErrors = true;
		await page.goto('blog/transformer', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
		await page.evaluate(async () => {
			if (!('serviceWorker' in navigator)) return false;
			await Promise.race([
				navigator.serviceWorker.ready,
				new Promise((resolve) => setTimeout(resolve, 15000))
			]);
			return true;
		});
		await page.waitForTimeout(700);
		const state = await page.evaluate(async () => {
			const targets = ['stats.php', 'search.php?q=test', 'ask.php?status=zzz', 'track.php', 'feedback_track.php', 'feedback.php', 'questions.php'];
			const results = {};
			for (const target of targets) {
				try {
					await fetch(target, { cache: 'no-store', method: target.includes('track.php') ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: target.includes('track.php') ? '{}' : undefined });
				} catch (e) {}
				results[target] = !!(await caches.match(target, { ignoreSearch: true }));
			}
			return { keys: await caches.keys(), results };
		});
		const cachedPrivate = Object.entries(state.results).filter(([, cached]) => cached).map(([target]) => target);
		expect(state.keys.some((key) => key.startsWith('asanai-blog-')), 'Blog-Service-Worker-Cache fehlt').toBe(true);
		expect(cachedPrivate, `Private Blog-Pfade im Cache: ${cachedPrivate.join(', ')}`).toEqual([]);
	});

	test('Gerenderte Kernseiten enthalten keine externen Skript-, Stylesheet-, iframe- oder Form-Aktionen', async ({ request }) => {
		test.setTimeout(120000);
		const pages = [
			'index.php', 'error.php?code=404', 'stats.php', 'eoy.php?datum=1',
			'blog/transformer', 'blog/index', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php'
		];
		const patterns = [
			{ name: 'script-src', re: /<script\b[^>]*\bsrc\s*=\s*["'](?:\/\/|https?:)/i },
			{ name: 'link-href', re: /<link\b[^>]*\bhref\s*=\s*["'](?:\/\/|https?:)/i },
			{ name: 'iframe-src', re: /<iframe\b[^>]*\bsrc\s*=\s*["'](?:\/\/|https?:)/i },
			{ name: 'form-action', re: /<form\b[^>]*\baction\s*=\s*["'](?:\/\/|https?:)/i },
			{ name: 'css-import', re: /@import\s+(?:url\(\s*)?["']?(?:\/\/|https?:)/i }
		];
		const problems = [];

		for (const page of pages) {
			const response = await request.get(page, { failOnStatusCode: false, timeout: 25000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
			for (const pattern of patterns) {
				const match = body.match(pattern.re);
				if (match) problems.push(`${page}: externer Verweis (${pattern.name}): ${match[0].slice(0, 120)}`);
			}
		}

		expect(problems.slice(0, 40), `Externe-Verweis-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
	test('Dynamischer Scan: vorhandene Dotfiles, sensible Endungen und Backups sind nicht abrufbar', async ({ request }) => {
		test.setTimeout(120000);
		const skipDirs = [
			'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
			'libs', 'tf', 'poster', 'screens', 'presentation',
			'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
			'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
			'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
			'blog/history_presentation', 'blog/llm_interpretability_papers'
		];
		const skipDir = (rel) => skipDirs.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'));
		const sensitiveExtension = /\.(?:sqlite|sqlite3|db|log|bak|old|orig|swp|save|tmp|map|env)$/i;
		const candidates = [];
		const walk = (dir) => {
			for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
				const full = path.join(dir, entry.name);
				const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
				if (!rel || skipDir(rel)) continue;
				if (entry.isDirectory()) {
					walk(full);
				} else if (entry.isFile() && (entry.name.startsWith('.') || sensitiveExtension.test(entry.name))) {
					candidates.push(rel);
				}
			}
		};
		walk(PROJECT_ROOT);
		const explicit = [
			'AGENTS.md', 'CONTRIBUTING.md', 'Dockerfile', 'docker-compose.yml',
			'docker.sh', 'install.sh', 'static_code_analysis.sh', 'server-status', 'server-info',
			'phpinfo.php', 'backup.sql', 'dump.sql', 'index.php.bak', 'index.php~',
			'.env.local', '.env.production', '.DS_Store', 'Thumbs.db',
			'tests/e2e/fixtures.js', 'e2e-artifacts/progress.json',
			'php_files/ribbon.php', 'tabs/code.php', 'initializing.php', 'navbar.php',
			'cosmo_ok/README.md', 'blog/rag/install.sh', 'blog/tools/check_all.py',
			'blog/analytics_data/analytics.sqlite'
		];
		const paths = Array.from(new Set(candidates.concat(explicit))).sort();
		const problems = [];

		for (const rel of paths) {
			const response = await request.get(rel, { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() === 200) problems.push(`${rel}: HTTP 200 (direkt erreichbar)`);
			if (response.status() >= 500) problems.push(`${rel}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel}: PHP error text`);
			const marker = hasAny(body, SENSITIVE_MARKERS);
			if (marker) problems.push(`${rel}: sensitiver Marker "${marker}"`);
			if (/Index of \//i.test(body)) problems.push(`${rel}: Directory-Listing`);
			if (hasAny(body, DISCLOSURE_MARKERS)) problems.push(`${rel}: Fehlerdisclosure`);
		}

		expect(paths.length).toBeGreaterThan(15);
		expect(problems.slice(0, 50), `Sensible-Dateien-Scan-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

});
