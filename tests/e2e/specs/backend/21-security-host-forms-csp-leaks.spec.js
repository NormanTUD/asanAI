const fs = require('fs');
const http = require('http');
const https = require('https');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function rawHttpRequest(path, headers = {}, method = 'GET') {
	const base = new URL(BASE_URL);
	const client = base.protocol === 'https:' ? https : http;
	const hostname = base.hostname === 'localhost' ? '127.0.0.1' : base.hostname;
	const port = base.port || (base.protocol === 'https:' ? 443 : 80);
	const requestPath = path.startsWith('/') ? path : '/' + path;
	return new Promise((resolve, reject) => {
		const req = client.request({
			hostname,
			port,
			path: requestPath,
			method,
			headers: {
				'User-Agent': 'asanai-e2e-host-test/1.0',
				...headers
			},
			timeout: 20000
		}, (res) => {
			let body = '';
			res.setEncoding('utf8');
			res.on('data', (chunk) => { body += chunk; });
			res.on('end', () => resolve({ status: res.statusCode || 0, headers: res.headers, body }));
		});
		req.on('timeout', () => req.destroy(new Error('raw HTTP timeout')));
		req.on('error', reject);
		req.end();
	});
}

function extractCsrf(html) {
	const match = String(html || '').match(/name="csrf"\s+value="([^"]+)"/);
	return match ? match[1] : '';
}

function getSetCookieHeaders(response) {
	if (typeof response.headersArray === 'function') {
		return response.headersArray()
			.filter((header) => String(header.name || '').toLowerCase() === 'set-cookie')
			.map((header) => String(header.value || ''));
	}
	const raw = response.headers()['set-cookie'];
	if (Array.isArray(raw)) return raw.map(String);
	return raw ? String(raw).split(/\n|,(?=\s*[A-Za-z0-9_]+=)/) : [];
}

function extractCookieValue(setCookies, name) {
	for (const value of setCookies) {
		const match = String(value).match(new RegExp('^' + name + '=([^;]*)'));
		if (match) return match[1];
	}
	return '';
}

async function withTempPassword(fn) {
	const passwordFile = '/etc/blogpassword';
	const originalExists = fs.existsSync(passwordFile);
	let originalContent = null;
	let originalMode = null;
	if (originalExists) {
		originalContent = fs.readFileSync(passwordFile);
		originalMode = fs.statSync(passwordFile).mode & 0o777;
	}
	const password = `e2e-host-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	try {
		fs.writeFileSync(passwordFile, password + '\n', { mode: 0o644 });
		fs.chmodSync(passwordFile, 0o644);
	} catch (e) {
		console.log('[host-security-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
		return null;
	}
	try {
		return await fn(password);
	} finally {
		try {
			if (originalExists) {
				fs.writeFileSync(passwordFile, originalContent);
				if (originalMode !== null) fs.chmodSync(passwordFile, originalMode);
			} else if (fs.existsSync(passwordFile)) {
				fs.unlinkSync(passwordFile);
			}
		} catch (e) {
			console.log('[host-security-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
		}
	}
}

test.describe('Host-Header, Formular-CSRF, Secure-Cookies, SQL-Spalteninjektion, JSON-Operatoren, Kommentar-Leaks', () => {
	test('Raw-HTTP Host-Header-Poisoning gelangt nicht in Body, Location oder Cookies', async () => {
		test.setTimeout(120000);
		const poisonHost = `host-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.invalid`;
		const pages = [
			'index.php', 'stats.php', 'error.php?code=404', 'eoy.php?datum=1',
			'blog/transformer', 'blog/transformer?from=e2e', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php', 'cosmo/index.php'
		];
		const problems = [];

		for (const hostValue of [poisonHost, `${poisonHost}:8080`]) {
			for (const path of pages) {
				try {
					const response = await rawHttpRequest(path, { Host: hostValue });
					const location = String(response.headers.location || '');
					const setCookie = String(response.headers['set-cookie'] || '');
					if (response.status >= 500) problems.push(`Host=${hostValue} ${path}: HTTP ${response.status}`);
					if (response.body.includes(poisonHost)) problems.push(`Host=${hostValue} ${path}: Host im Body reflektiert`);
					if (location.includes(poisonHost)) problems.push(`Host=${hostValue} ${path}: Host im Location`);
					if (setCookie.includes(poisonHost)) problems.push(`Host=${hostValue} ${path}: Host im Set-Cookie`);
					if (response.headers['x-injected'] || response.headers['pwned']) problems.push(`Host=${hostValue} ${path}: Header-Injection`);
					if (response.headers['x-powered-by']) problems.push(`Host=${hostValue} ${path}: X-Powered-By geleakt`);
					if (PHP_ERROR_PATTERN.test(response.body)) problems.push(`Host=${hostValue} ${path}: PHP error text`);
					if (hasAny(response.body, SENSITIVE_MARKERS)) problems.push(`Host=${hostValue} ${path}: sensitiver Marker`);
				} catch (e) {
					problems.push(`Host=${hostValue} ${path}: request failed: ${e.message}`);
				}
			}
		}

		expect(problems.slice(0, 40), `Host-Header-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Alle POST-Formulare der Admin-Seiten enthalten ein CSRF-Token', async ({ request }) => {
		test.setTimeout(180000);
		await withTempPassword(async (password) => {
			const problems = [];
			const inspectForms = (html, label) => {
				const forms = Array.from(String(html || '').matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi))
					.map((match) => match[0])
					.filter((form) => /method\s*=\s*["']?post["']?/i.test(form));
				for (let index = 0; index < forms.length; index++) {
					if (!/name\s*=\s*["']?csrf["']?/i.test(forms[index])) {
						problems.push(`${label}: POST-Formular #${index + 1} ohne CSRF-Feld (${forms[index].slice(0, 120)})`);
					}
				}
				return forms.length;
			};

			const loginPage = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const loginHtml = await loginPage.text().catch(() => '');
			if (inspectForms(loginHtml, 'Login-Seite') < 1) problems.push('Login-Seite: kein POST-Login-Formular gefunden');
			const csrf = extractCsrf(loginHtml);
			if (!csrf) {
				problems.push('Login-Seite: CSRF-Token fehlt');
			} else {
				const login = await request.post('blog/stats.php', {
					form: { action: 'login', password, csrf },
					failOnStatusCode: false,
					timeout: 20000
				});
				if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);
				for (const route of ['blog/stats.php', 'blog/stats.php?view=feedback', 'blog/feedback.php?embed=1', 'blog/questions.php']) {
					const response = await request.get(route, { failOnStatusCode: false, timeout: 20000 });
					const html = await response.text().catch(() => '');
					if (response.status() >= 500) problems.push(`${route}: HTTP ${response.status()}`);
					if (PHP_ERROR_PATTERN.test(html)) problems.push(`${route}: PHP error text`);
					const count = inspectForms(html, route);
					if (route.includes('stats.php') && count < 1) problems.push(`${route}: kein POST-Formular gefunden`);
					if (route.includes('feedback.php') && count < 1) problems.push(`${route}: kein POST-Logout-Formular gefunden`);
				}
			}

			expect(problems.slice(0, 40), `Formular-CSRF-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('HTTPS-Proxy-Header setzt Secure auf Session- und Admin-Cookies', async ({ request }) => {
		test.setTimeout(120000);
		await withTempPassword(async (password) => {
			const problems = [];
			const proxyHeaders = { 'X-Forwarded-Proto': 'https' };
			const loginPage = await request.get('blog/stats.php', { headers: proxyHeaders, failOnStatusCode: false, timeout: 20000 });
			const loginHtml = await loginPage.text().catch(() => '');
			const loginSetCookies = getSetCookieHeaders(loginPage);
			const sessionCookie = loginSetCookies.find((value) => /^mnstats=/.test(value)) || '';
			const csrf = extractCsrf(loginHtml);
			if (!sessionCookie) {
				problems.push('Login-Seite: mnstats-Cookie fehlt');
			} else {
				if (!/;\s*secure\b/i.test(sessionCookie)) problems.push('Login-Seite: mnstats-Cookie ohne Secure trotz X-Forwarded-Proto=https');
				if (!/;\s*httponly\b/i.test(sessionCookie)) problems.push('Login-Seite: mnstats-Cookie ohne HttpOnly');
				if (!/;\s*samesite=strict\b/i.test(sessionCookie)) problems.push('Login-Seite: mnstats-Cookie ohne SameSite=Strict');
			}
			const sessionValue = extractCookieValue(loginSetCookies, 'mnstats');
			if (!csrf || !sessionValue) {
				problems.push('Login: CSRF oder Session-Cookie zum Einloggen fehlt');
			} else {
				const login = await request.post('blog/stats.php', {
					headers: { ...proxyHeaders, Cookie: `mnstats=${sessionValue}` },
					form: { action: 'login', password, csrf },
					failOnStatusCode: false,
					maxRedirects: 0,
					timeout: 20000
				});
				const setCookies = getSetCookieHeaders(login);
				const adminCookie = setCookies.find((value) => /^mn_stats_admin=/.test(value)) || '';
				const renewedSession = setCookies.find((value) => /^mnstats=/.test(value)) || '';
				if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);
				if (!adminCookie) problems.push('Login: mn_stats_admin-Cookie fehlt');
				else {
					if (!/;\s*secure\b/i.test(adminCookie)) problems.push('Login: Admin-Cookie ohne Secure unter HTTPS-Proxy');
					if (!/;\s*httponly\b/i.test(adminCookie)) problems.push('Login: Admin-Cookie ohne HttpOnly');
					if (!/;\s*samesite=lax\b/i.test(adminCookie)) problems.push('Login: Admin-Cookie ohne SameSite=Lax');
				}
				if (renewedSession && !/;\s*secure\b/i.test(renewedSession)) {
					problems.push('Login: erneuerte Session-Cookie ohne Secure unter HTTPS-Proxy');
				}
			}

			expect(problems.slice(0, 30), `Secure-Cookie-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('SQL-Injection über Sortier-, Spalten-, Gruppen- und Limit-Parameter bleibt wirkungslos', async ({ request }) => {
		test.setTimeout(180000);
		const payloads = [
			"id; DROP TABLE pageviews; --",
			"name) VALUES ('x'); --",
			"CASE WHEN (SELECT 1)=1 THEN id ELSE 0 END",
			"(SELECT password FROM users LIMIT 1)",
			"1 DESC, (SELECT COUNT(*) FROM sqlite_master)",
			"' UNION SELECT name, sql FROM sqlite_master --",
			"RANDOM()"
		];
		const paramNames = ['sort', 'order', 'orderby', 'order_by', 'direction', 'dir', 'column', 'field', 'where', 'group', 'groupby', 'limit', 'offset', 'filter', 'q', 'search'];
		const endpoints = [
			'blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php',
			'blog/search.php', 'blog/headings.php', 'traindata/index.php', 'stats.php'
		];
		const problems = [];

		for (const endpoint of endpoints) {
			for (const payload of payloads) {
				const url = new URL(endpoint, BASE_URL);
				for (const name of paramNames) url.searchParams.set(name, payload);
				const response = await request.get(url.toString(), { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${endpoint} [${payload.slice(0, 20)}]: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} [${payload.slice(0, 20)}]: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} [${payload.slice(0, 20)}]: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint} [${payload.slice(0, 20)}]: sensitiver Marker`);
			}
		}

		expect(problems.slice(0, 50), `SQL-Spalten-/Order-Injection-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('JSON-Operator-/NoSQL-Injection in Beacon- und Ask-Endpunkten bleibt folgenlos', async ({ request }) => {
		test.setTimeout(180000);
		const bodies = [
			JSON.stringify({ event: { $ne: null }, token: { $gt: '' }, path: { $regex: '.*' } }),
			JSON.stringify({ question: { $ne: null }, page: { $gt: '' }, lang: { $where: '1' } }),
			JSON.stringify({ path: { $ne: null }, token: { $gt: '' }, reaction: 'helpful' }),
			JSON.stringify({ path: 'index', token: { $gt: '' }, reaction: 'helpful' }),
			JSON.stringify({ path: 'index', token: 'a'.repeat(32), reaction: { $ne: null } }),
			'{"$where":"function(){return true}","$ne":null}',
			JSON.stringify({ event: 'view', token: 'a'.repeat(32), sections: [{ $ne: 1 }], events: [{ type: { $gt: 0 } }] }),
			JSON.stringify({ event: 'view', token: 'a'.repeat(32), duration: { $gt: 999999 }, scroll: { $ne: null } })
		];
		const problems = [];

		for (const endpoint of ['blog/track.php', 'blog/feedback_track.php', 'blog/ask.php', 'api/save_error_log.php']) {
			for (let index = 0; index < bodies.length; index++) {
				const response = await request.post(endpoint, {
					headers: { 'Content-Type': 'application/json' },
					data: bodies[index],
					failOnStatusCode: false,
					timeout: 25000
				});
				const body = await response.text().catch(() => '');
				if (response.status() >= 500) problems.push(`${endpoint} body ${index + 1}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} body ${index + 1}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} body ${index + 1}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint} body ${index + 1}: sensitiver Marker`);
			}
		}

		expect(problems.slice(0, 50), `JSON-Operator-Injection-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Gerenderte Seiten enthalten keine sensitiven Hinweise oder Secrets in HTML-Kommentaren', async ({ request }) => {
		test.setTimeout(120000);
		const pages = [
			'index.php', 'error.php?code=404', 'stats.php', 'eoy.php?datum=1',
			'blog/transformer', 'blog/index', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php'
		];
		const commentPattern = /<!--([\s\S]*?)-->/g;
		const leakPattern = /(?:password|passwort|secret|api[_-]?key|access[_-]?token|private key|BEGIN [A-Z ]*PRIVATE KEY|\/var\/www\/|\/home\/|stack trace)/i;
		const problems = [];

		for (const page of pages) {
			const response = await request.get(page, { failOnStatusCode: false, timeout: 25000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
			for (const match of body.matchAll(commentPattern)) {
				const comment = match[1];
				if (leakPattern.test(comment)) {
					problems.push(`${page}: verdächtiger HTML-Kommentar: ${comment.trim().slice(0, 120)}`);
				}
			}
		}

		expect(problems.slice(0, 40), `HTML-Kommentar-Leak-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
