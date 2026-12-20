const { test, expect } = require('../../fixtures');
const { BASE_URL, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit', '-----BEGIN'];

function hasAny(text, markers) {
	return markers.find((marker) => text.includes(marker));
}

function isEvilLocation(location, host) {
	const value = String(location || '').trim();
	if (!value) return false;
	if (/^(?:javascript|data|vbscript):/i.test(value)) return true;
	if (/^(?:\\\\|\/\/)/.test(value)) return true;
	if (host && value.includes(host)) {
		try {
			const parsed = new URL(value, BASE_URL);
			const base = new URL(BASE_URL);
			if (parsed.origin !== base.origin) return true;
			if (parsed.hostname !== base.hostname) return true;
		} catch (e) {
			return true;
		}
	}
	return false;
}

function assertSafeResponse(response, body, context, problems) {
	if (response.status() >= 500) problems.push(`${context}: HTTP ${response.status()}`);
	if (PHP_ERROR_PATTERN.test(body)) problems.push(`${context}: PHP error text`);
	if (SQL_ERROR_PATTERN.test(body)) problems.push(`${context}: SQL error text`);
	const marker = hasAny(String(body || ''), SENSITIVE_MARKERS);
	if (marker) problems.push(`${context}: sensitive marker "${marker}"`);
}

test.describe('Erweiterte Sicherheits-Checkliste: Header, Cookies, Methoden, Header-Injection, Redirects, Proxy-SSRF', () => {
	test('Kernendpunkte liefern konsistente Schutzheader, kein X-Powered-By und keine offene CORS-Freigabe', async ({ request }) => {
		test.setTimeout(240000);
		const endpoints = [
			'index.php', 'stats.php', 'error.php?code=404', 'eoy.php?datum=1',
			'traindata/index.php?dataset=and', 'api/save_error_log.php', 'asanai.js.php',
			'translations.php?print=1', 'blog/search.php?q=test',
			'blog/headings.php?lesson=transformer', 'blog/image.php?f=missing-e2e.jpg',
			'blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php',
			'blog/ask.php?status=', 'blog/track.php', 'blog/feedback_track.php'
		];
		const problems = [];

		for (const endpoint of endpoints) {
			const response = await request.get(endpoint, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${endpoint}: HTTP ${response.status()}`);
			if (headers['x-powered-by']) problems.push(`${endpoint}: X-Powered-By geleakt: ${headers['x-powered-by']}`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${endpoint}: X-Content-Type-Options nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${endpoint}: Referrer-Policy fehlt`);
			const acao = String(headers['access-control-allow-origin'] || '');
			if (acao === '*' || /evil/i.test(acao)) problems.push(`${endpoint}: unsicheres Access-Control-Allow-Origin: ${acao}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
		}

		const adminPages = ['blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php'];
		for (const adminPage of adminPages) {
			const response = await request.get(adminPage, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			if (!headers['x-frame-options']) problems.push(`${adminPage}: X-Frame-Options fehlt`);
			const csp = String(headers['content-security-policy'] || '');
			if (!csp) problems.push(`${adminPage}: CSP fehlt`);
			if (csp && !/frame-ancestors/i.test(csp)) problems.push(`${adminPage}: CSP ohne frame-ancestors`);
			if (/unsafe-eval/i.test(csp)) problems.push(`${adminPage}: CSP erlaubt unsafe-eval`);
			const cache = String(headers['cache-control'] || '').toLowerCase();
			if (!cache.includes('no-store') && !cache.includes('no-cache')) problems.push(`${adminPage}: Cache-Control ohne no-store/no-cache`);
		}

		const indexResponse = await request.get('index.php', { failOnStatusCode: false });
		const indexHeaders = indexResponse.headers();
		if (indexHeaders['cross-origin-opener-policy'] !== 'same-origin') problems.push('index.php: COOP fehlt');
		if (indexHeaders['cross-origin-embedder-policy'] !== 'require-corp') problems.push('index.php: COEP fehlt');

		const staticAssets = ['manifest.json', 'sw.js', 'offline.html', 'main.js', 'css/style.css'];
		for (const asset of staticAssets) {
			const response = await request.get(asset, { failOnStatusCode: false, timeout: 15000 });
			const headers = response.headers();
			if (response.status() >= 500) problems.push(`${asset}: HTTP ${response.status()}`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${asset}: X-Content-Type-Options nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${asset}: Referrer-Policy fehlt`);
		}

		expect(problems.slice(0, 50), `Header-/Policy-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Sensible Dateien, interne Includes, Konfiguration und Artefakte sind nicht erreichbar', async ({ request }) => {
		test.setTimeout(240000);
		const paths = [
			'.git/config', '.git/HEAD', '.gitignore', '.dockerignore', '.env', '.env.local',
			'.ENV', '.Env', '.htaccess', '.htpasswd', 'AGENTS.md', 'CONTRIBUTING.md',
			'Dockerfile', 'docker-compose.yml', 'server-status', 'server-info',
			'php_files/ribbon.php', 'php_files/log_users.php', 'php_files/status_bar.php',
			'php_files/errorcontainer.php', 'tabs/code.php', 'tabs/data.php',
			'tabs/own_images.php', 'initializing.php', 'navbar.php',
			'cosmo_ok/README.md', 'cosmo_ok/functions.php',
			'blog/rag_data/rag_index.json', 'blog/rag_data/rag_vectors.bin',
			'blog/rag_data/rag_index_small.json', 'blog/rag/install.sh',
			'blog/tools/check_all.py', 'blog/.search_cache.json', 'blog/.rag_queries_db',
			'blog/.analytics_disabled', 'blog/.feedback_disabled',
			'blog/analytics_data/analytics.sqlite', 'blog/.htaccess', 'blog/.user.ini',
			'tests/e2e/fixtures.js', 'tests/smoke_tests', 'e2e-artifacts/progress.json',
			'phpinfo.php', 'backup.sql', 'dump.sql', 'database.sqlite',
			'index.php.bak', 'index.php~', '.index.php.swp', 'site.zip', 'site.tar.gz',
			'%2eenv', '.%65nv', '.git%2fconfig', 'libs/..%2f..%2f.env', 'index.php/../.env'
		];
		const directories = [
			'php_files/', 'tabs/', '.git/', 'tests/', 'e2e-artifacts/',
			'blog/rag_data/', 'blog/tools/', 'cosmo_ok/', 'debuglogs/'
		];
		const problems = [];

		for (const rel of paths) {
			const response = await request.get(rel, { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() === 200) problems.push(`${rel}: HTTP 200 (direkt erreichbar)`);
			if (response.status() >= 500) problems.push(`${rel}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel}: PHP error text`);
			const marker = hasAny(body, SENSITIVE_MARKERS);
			if (marker) problems.push(`${rel}: sensitiver Marker "${marker}" geleakt`);
			if (/Index of \//i.test(body)) problems.push(`${rel}: Directory-Listing`);
		}

		for (const dir of directories) {
			const response = await request.get(dir, { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() === 200) problems.push(`${dir}: HTTP 200 für Verzeichnis`);
			if (response.status() >= 500) problems.push(`${dir}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${dir}: PHP error text`);
			if (/Index of \//i.test(body)) problems.push(`${dir}: Directory-Listing`);
		}

		expect(problems.slice(0, 50), `Exposure-/Dateischutz-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Session-Cookies sind gehärtet und gefälschte Admin-Cookies öffnen keine Adminfunktion', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		const first = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
		const firstHeaders = first.headers();
		const setCookie = String(firstHeaders['set-cookie'] || '');
		const body = await first.text().catch(() => '');
		if (first.status() >= 500) problems.push(`blog/stats.php: HTTP ${first.status()}`);
		if (!/mnstats=/.test(setCookie)) problems.push('blog/stats.php: Session-Cookie mnstats fehlt');
		if (setCookie && !/httponly/i.test(setCookie)) problems.push('blog/stats.php: Session-Cookie ohne HttpOnly');
		if (setCookie && !/samesite=strict/i.test(setCookie)) problems.push('blog/stats.php: Session-Cookie ohne SameSite=Strict');
		if (/samesite=none/i.test(setCookie) && !/;\s*secure/i.test(setCookie)) problems.push('blog/stats.php: SameSite=None ohne Secure');
		if (/mn_stats_admin=/i.test(setCookie)) problems.push('blog/stats.php: Admin-Cookie ohne Login gesetzt');
		const adminMarkers = ['Sign out', 'Export CSV', 'Download SQLite backup', 'Clear answer cache', 'Delete cached log entries'];
		for (const marker of adminMarkers) {
			if (body.includes(marker)) problems.push(`blog/stats.php: Admin-Markierung "${marker}" ohne Login sichtbar`);
		}

		const forged = 'forged-session-id-e2e';
		const tampered = await request.get('blog/stats.php', {
			headers: { Cookie: `mnstats=${forged}; mn_stats_admin=forged-admin; mn_stats_exclude=1` },
			failOnStatusCode: false,
			timeout: 20000
		});
		const tamperedBody = await tampered.text().catch(() => '');
		const tamperedSetCookie = String(tampered.headers()['set-cookie'] || '');
		if (tampered.status() >= 500) problems.push(`blog/stats.php (gefälschte Cookies): HTTP ${tampered.status()}`);
		if (PHP_ERROR_PATTERN.test(tamperedBody)) problems.push('blog/stats.php (gefälschte Cookies): PHP error text');
		for (const marker of adminMarkers) {
			if (tamperedBody.includes(marker)) problems.push(`blog/stats.php: gefälschte Cookies öffnen Admin-Ansicht ("${marker}")`);
		}
		if (new RegExp(`mnstats=${forged}`).test(tamperedSetCookie)) problems.push('blog/stats.php: unsichere Session-ID wurde unverändert übernommen');
		if (/mn_stats_admin=/i.test(tamperedSetCookie)) problems.push('blog/stats.php: Admin-Cookie bei gefälschten Cookies gesetzt');

		for (const target of ['blog/feedback.php?embed=1', 'blog/questions.php']) {
			const response = await request.get(target, {
				headers: { Cookie: 'mnstats=forged-session; mn_stats_admin=forged-admin' },
				failOnStatusCode: false,
				timeout: 20000
			});
			const targetBody = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${target}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(targetBody)) problems.push(`${target}: PHP error text`);
			for (const marker of adminMarkers) {
				if (targetBody.includes(marker)) problems.push(`${target}: Admin-Markierung "${marker}" ohne Login sichtbar`);
			}
			if (/mn_stats_admin=/i.test(String(response.headers()['set-cookie'] || ''))) {
				problems.push(`${target}: Admin-Cookie ohne Login gesetzt`);
			}
		}

		const loginAttempt = await request.post('blog/stats.php', {
			form: { action: 'login', password: 'wrong-password', csrf: 'invalid' },
			failOnStatusCode: false,
			timeout: 20000
		});
		const loginBody = await loginAttempt.text().catch(() => '');
		if (loginAttempt.status() >= 500) problems.push(`blog/stats.php Login: HTTP ${loginAttempt.status()}`);
		if (PHP_ERROR_PATTERN.test(loginBody)) problems.push('blog/stats.php Login: PHP error text');
		if (/mn_stats_admin=/i.test(String(loginAttempt.headers()['set-cookie'] || ''))) {
			problems.push('blog/stats.php Login: Admin-Cookie bei ungültigem CSRF/Falschpasswort gesetzt');
		}
		for (const marker of adminMarkers) {
			if (loginBody.includes(marker)) problems.push(`blog/stats.php Login: Admin-Markierung "${marker}" sichtbar`);
		}

		expect(problems.slice(0, 40), `Cookie-/Auth-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('HTTP-Methodenmatrix und Content-Type-Verwirrung bleiben kontrolliert', async ({ request }) => {
		test.setTimeout(300000);
		const endpoints = [
			'index.php', 'stats.php', 'error.php?code=404', 'eoy.php?datum=1',
			'traindata/index.php?dataset=and', 'traindata/zip.php?dataset=and',
			'blog/search.php?q=test', 'blog/headings.php?lesson=transformer',
			'blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php',
			'blog/ask.php', 'blog/track.php', 'blog/feedback_track.php',
			'api/save_error_log.php'
		];
		const methods = ['HEAD', 'OPTIONS', 'PUT', 'DELETE', 'PATCH'];
		const problems = [];

		for (const endpoint of endpoints) {
			for (const method of methods) {
				const response = await request.fetch(endpoint, {
					method,
					failOnStatusCode: false,
					timeout: 20000
				});
				const status = response.status();
				if (status >= 500) problems.push(`${method} ${endpoint}: HTTP ${status}`);
				if (response.headers()['x-injected'] || response.headers()['pwned']) {
					problems.push(`${method} ${endpoint}: Header-Injection`);
				}
				if (method !== 'HEAD') {
					const body = await response.text().catch(() => '');
					assertSafeResponse(response, body, `${method} ${endpoint}`, problems);
				}
			}
		}

		const getEndpoint = await request.get('api/save_error_log.php', { failOnStatusCode: false });
		if (getEndpoint.status() !== 405) problems.push(`GET api/save_error_log.php: erwartet 405, erhalten ${getEndpoint.status()}`);

		const jsonBody = await request.post('api/save_error_log.php', {
			headers: { 'Content-Type': 'application/json' },
			data: JSON.stringify({ html_code: '<pre>x</pre>' }),
			failOnStatusCode: false
		});
		if (jsonBody.status() !== 400) problems.push(`POST json api/save_error_log.php: erwartet 400, erhalten ${jsonBody.status()}`);
		const jsonBodyText = await jsonBody.text().catch(() => '');
		assertSafeResponse(jsonBody, jsonBodyText, 'POST json api/save_error_log.php', problems);
		if (String(jsonBody.headers()['content-type'] || '').toLowerCase().indexOf('application/json') === -1) {
			problems.push('POST json api/save_error_log.php: Content-Type nicht application/json');
		}

		const methodOverride = await request.post('traindata/zip.php?dataset=and', {
			headers: {
				'X-HTTP-Method-Override': 'GET',
				'X-Method-Override': 'GET',
				'Content-Type': 'application/x-www-form-urlencoded'
			},
			data: '_method=GET',
			failOnStatusCode: false
		});
		const overrideBody = await methodOverride.text().catch(() => '');
		if (methodOverride.status() !== 405) problems.push(`POST mit Method-Override auf zip.php: erwartet 405, erhalten ${methodOverride.status()}`);
		if (!overrideBody.includes('Method Not Allowed')) problems.push('POST mit Method-Override auf zip.php: falsche Antwort');
		assertSafeResponse(methodOverride, overrideBody, 'POST method-override zip.php', problems);

		expect(problems.slice(0, 50), `Methoden-/Content-Type-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('CORS- und Preflight-Verhalten gibt fremde Origins nicht frei', async ({ request }) => {
		test.setTimeout(180000);
		const endpoints = [
			'index.php', 'stats.php', 'eoy.php?datum=1', 'api/save_error_log.php',
			'asanai.js.php', 'translations.php?print=1', 'traindata/index.php?dataset=and',
			'blog/search.php?q=test', 'blog/headings.php?lesson=transformer',
			'blog/image.php?f=missing-e2e.jpg', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php',
			'blog/ask.php?status=', 'blog/track.php', 'blog/feedback_track.php'
		];
		const problems = [];

		for (const endpoint of endpoints) {
			const getResponse = await request.get(endpoint, {
				headers: { Origin: 'https://evil.example' },
				failOnStatusCode: false,
				timeout: 20000
			});
			const getAcao = String(getResponse.headers()['access-control-allow-origin'] || '');
			if (getAcao === '*' || /evil\.example/i.test(getAcao)) {
				problems.push(`GET ${endpoint}: unsicheres ACAO ${getAcao}`);
			}
			if (getResponse.status() >= 500) problems.push(`GET ${endpoint}: HTTP ${getResponse.status()}`);
			const getBody = await getResponse.text().catch(() => '');
			if (PHP_ERROR_PATTERN.test(getBody)) problems.push(`GET ${endpoint}: PHP error text`);

			const optionsResponse = await request.fetch(endpoint, {
				method: 'OPTIONS',
				headers: {
					Origin: 'https://evil.example',
					'Access-Control-Request-Method': 'POST',
					'Access-Control-Request-Headers': 'content-type'
				},
				failOnStatusCode: false,
				timeout: 20000
			});
			const optionsAcao = String(optionsResponse.headers()['access-control-allow-origin'] || '');
			if (optionsAcao === '*' || /evil\.example/i.test(optionsAcao)) {
				problems.push(`OPTIONS ${endpoint}: unsicheres ACAO ${optionsAcao}`);
			}
			const allowCredentials = String(optionsResponse.headers()['access-control-allow-credentials'] || '').toLowerCase();
			if (allowCredentials === 'true' && (optionsAcao === '*' || !optionsAcao)) {
				problems.push(`OPTIONS ${endpoint}: ACAC true ohne konkrete Origin-Freigabe`);
			}
			if (optionsResponse.status() >= 500) problems.push(`OPTIONS ${endpoint}: HTTP ${optionsResponse.status()}`);
			const optionsBody = await optionsResponse.text().catch(() => '');
			if (PHP_ERROR_PATTERN.test(optionsBody)) problems.push(`OPTIONS ${endpoint}: PHP error text`);
		}

		expect(problems.slice(0, 50), `CORS-/Preflight-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Header-Injection und Response-Splitting über Parameter werden neutralisiert', async ({ request }) => {
		test.setTimeout(240000);
		const targets = [
			{ url: 'error.php', params: ['code'] },
			{ url: 'eoy.php', params: ['datum', 'lang', 'height'] },
			{ url: 'traindata/index.php', params: ['dataset', 'max_number_of_files_per_category'] },
			{ url: 'traindata/zip.php', params: ['dataset'] },
			{ url: 'php_files/get_number_of_model_names.php', params: ['name'] },
			{ url: 'blog/search.php', params: ['q', 'search'] },
			{ url: 'blog/headings.php', params: ['lesson'] },
			{ url: 'blog/image.php', params: ['f', 'w', 'q', 'fmt', 'ar', 'mode'] },
			{ url: 'blog/stats.php', params: ['q', 'view', 'range', 'day'] },
			{ url: 'blog/feedback.php?embed=1', params: ['q', 'path', 'tab'] },
			{ url: 'blog/questions.php', params: ['q', 'tab'] },
			{ url: 'cosmo/index.php', params: ['x'] }
		];
		const payloads = [
			'\r\nX-Injected: 1',
			'\nX-Injected: 2',
			'\r\nSet-Cookie: pwned=1',
			'%0d%0aX-Injected: 3',
			'\u2028X-Injected: 4'
		];
		const problems = [];

		for (const target of targets) {
			for (const payload of payloads) {
				const qs = new URLSearchParams();
				for (const param of target.params) qs.append(param, payload);
				const url = new URL(target.url, BASE_URL);
				for (const [key, value] of qs) url.searchParams.append(key, value);
				const response = await request.get(url.toString(), { failOnStatusCode: false, timeout: 20000 });
				const headers = response.headers();
				const body = await response.text().catch(() => '');
				if (headers['x-injected'] || headers['pwned']) {
					problems.push(`${target.url}: Header-Injection (${headers['x-injected'] || headers['pwned']})`);
				}
				if (/pwned=1/i.test(String(headers['set-cookie'] || ''))) {
					problems.push(`${target.url}: Set-Cookie-Injection`);
				}
				if (response.status() >= 500) problems.push(`${target.url}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${target.url}: PHP error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${target.url}: sensitive marker`);
			}
		}

		for (const query of ['?x=%0d%0aX-Injected:%20yes', '?x=%0d%0aSet-Cookie:%20pwned=1']) {
			const response = await request.get(`cosmo/index.php${query}`, { failOnStatusCode: false, timeout: 15000 });
			if (response.headers()['x-injected'] || response.headers()['pwned']) {
				problems.push(`cosmo/index.php${query}: Header-Injection`);
			}
			if (/pwned=1/i.test(String(response.headers()['set-cookie'] || ''))) {
				problems.push(`cosmo/index.php${query}: Set-Cookie-Injection`);
			}
		}

		expect(problems.slice(0, 50), `Header-Injection-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Open-Redirect-Umgehungen über Encoding, Backslashes und Schemata werden abgewiesen', async ({ request }) => {
		test.setTimeout(240000);
		const host = `redirect-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.invalid`;
		const payloads = [
			`https://${host}/phish`,
			`http://${host}/phish`,
			`//${host}/phish`,
			`\\\\${host}/phish`,
			`\\/${host}/phish`,
			`/\\${host}/phish`,
			`https:${host}/phish`,
			`https:/\\${host}/`,
			`//${host}@localhost/`,
			`https://${host}%2f@localhost/`,
			`/%09/${host}`,
			`/%5c%5c${host}`,
			`javascript:window.location='//${host}/'`,
			`data:text/html,<script>location='https://${host}/'</script>`,
			`vbscript:msgbox(1)`,
			`https://${host}/phish\r\nX-Injected: 1`
		];
		const pages = [
			'blog/feedback.php', 'blog/questions.php', 'blog/stats.php',
			'blog/untold_history.php', 'cosmo/index.php', 'blog/index.php'
		];
		const params = ['url', 'redirect', 'next', 'return', 'continue', 'dest', 'destination', 'goto', 'redirect_uri', 'target', 'back', 'forward'];
		const problems = [];

		for (const page of pages) {
			for (const payload of payloads) {
				const target = new URL(page, BASE_URL);
				for (const param of params) target.searchParams.set(param, payload);
				const response = await request.get(target.toString(), { failOnStatusCode: false, timeout: 20000 });
				const headers = response.headers();
				const location = headers['location'] || '';
				const body = await response.text().catch(() => '');
				if (isEvilLocation(location, host)) {
					problems.push(`${page}: offener Redirect nach ${location}`);
				}
				if (headers['x-injected']) problems.push(`${page}: Header-Injection möglich`);
				if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${page}: sensitive marker`);
			}
		}

		expect(problems.slice(0, 50), `Open-Redirect-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Proxy-SSRF-Schutz lehnt fremde Schemata, Traversal und Arrays ab', async ({ request }) => {
		test.setTimeout(120000);
		const invalidValues = [
			'http://127.0.0.1:1/',
			'https://evil.example/',
			'file:///etc/passwd',
			'gopher://127.0.0.1:6379/_INFO',
			'php://filter/convert.base64-encode/resource=index.php',
			'../etc/passwd',
			'..%2f..%2fetc%2fpasswd',
			'..\\..\\etc\\passwd',
			'a\\b',
			'foo/../../secret',
			'C:\\Windows\\win.ini'
		];
		const problems = [];

		for (const value of invalidValues) {
			const qs = new URLSearchParams({ __proxy_path: value });
			const response = await request.get(`blog/asanai_blog_proxy.php?${qs.toString()}`, {
				failOnStatusCode: false,
				timeout: 10000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 400) problems.push(`__proxy_path=${value}: erwartet 400, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`__proxy_path=${value}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`__proxy_path=${value}: sensitive marker`);
			if (!String(response.headers()['content-type'] || '').toLowerCase().includes('text/plain')) {
				problems.push(`__proxy_path=${value}: Content-Type nicht text/plain`);
			}
		}

		const arrayResponse = await request.get('blog/asanai_blog_proxy.php?__proxy_path%5B%5D=http%3A%2F%2F127.0.0.1%3A1%2F', {
			failOnStatusCode: false,
			timeout: 10000
		});
		if (arrayResponse.status() !== 400) problems.push(`__proxy_path[]: erwartet 400, erhalten ${arrayResponse.status()}`);

		for (const rawQuery of ['..%2f..%2fetc%2fpasswd', 'a%5cb', 'http%3a%2f%2f127.0.0.1%3a1%2f']) {
			const response = await request.get(`blog/asanai_blog_proxy.php?${rawQuery}`, {
				failOnStatusCode: false,
				timeout: 10000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 400) problems.push(`QUERY_STRING=${rawQuery}: erwartet 400, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`QUERY_STRING=${rawQuery}: PHP error text`);
		}

		expect(problems.slice(0, 40), `Proxy-SSRF-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
