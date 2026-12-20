const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];
const DISCLOSURE_MARKERS = ['/var/www/', '/home/', 'Stack trace:', '#0 ', 'Fatal error', 'Parse error', 'PHP Warning', 'PHP Notice', 'Deprecated:', 'PDOException', 'SQLSTATE'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function extractCsrf(html) {
	const match = String(html || '').match(/name="csrf"\s+value="([^"]+)"/);
	return match ? match[1] : '';
}

test.describe('Vertiefte Sicherheitsprüfung: Admin-Authentifizierung, JSON-Tiefe/Arrays, Endpunkt-Inventar', () => {
	test('Admin-Login erzwingt CSRF, setzt gehärtete Cookies, sperrt nach Fehlversuchen und logout entwertet die Session', async ({ request }) => {
		test.setTimeout(180000);
		const passwordFile = '/etc/blogpassword';
		const originalExists = fs.existsSync(passwordFile);
		let originalContent = null;
		let originalMode = null;
		if (originalExists) {
			originalContent = fs.readFileSync(passwordFile);
			originalMode = fs.statSync(passwordFile).mode & 0o777;
		}
		const tempPassword = `e2e-temp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
		try {
			fs.writeFileSync(passwordFile, tempPassword + '\n', { mode: 0o644 });
			fs.chmodSync(passwordFile, 0o644);
		} catch (e) {
			console.log('[admin-auth-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
			return;
		}

		const problems = [];
		try {
			const loginPage = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const loginHtml = await loginPage.text().catch(() => '');
			if (loginPage.status() !== 200) problems.push(`Login-Seite: HTTP ${loginPage.status()}`);
			if (PHP_ERROR_PATTERN.test(loginHtml)) problems.push('Login-Seite: PHP error text');
			const csrf = extractCsrf(loginHtml);
			if (!csrf) problems.push('Login-Seite: CSRF-Feld fehlt');
			const loginCookieHeader = String(loginPage.headers()['set-cookie'] || '');
			if (!/mnstats=/i.test(loginCookieHeader)) problems.push('Login-Seite: Session-Cookie mnstats fehlt');
			if (!/httponly/i.test(loginCookieHeader)) problems.push('Login-Seite: Session-Cookie ohne HttpOnly');
			if (!/samesite=strict/i.test(loginCookieHeader)) problems.push('Login-Seite: Session-Cookie ohne SameSite=Strict');
			if (/mn_stats_admin=/i.test(loginCookieHeader)) problems.push('Login-Seite: Admin-Cookie ohne Login gesetzt');

			const badCsrf = await request.post('blog/stats.php', {
				form: { action: 'login', password: tempPassword, csrf: 'invalid-csrf' },
				failOnStatusCode: false,
				timeout: 20000
			});
			const badCsrfBody = await badCsrf.text().catch(() => '');
			if (badCsrf.status() >= 500) problems.push(`Login mit falschem CSRF: HTTP ${badCsrf.status()}`);
			if (PHP_ERROR_PATTERN.test(badCsrfBody)) problems.push('Login mit falschem CSRF: PHP error text');
			if (/mn_stats_admin=/i.test(String(badCsrf.headers()['set-cookie'] || ''))) {
				problems.push('Login mit falschem CSRF: Admin-Cookie gesetzt');
			}
			if (badCsrfBody.includes('Sign out')) problems.push('Login mit falschem CSRF: Admin-Ansicht sichtbar');
			if (!badCsrfBody.includes('The session has expired')) problems.push('Login mit falschem CSRF: kein CSRF-Fehler sichtbar');

			const goodLogin = await request.post('blog/stats.php', {
				form: { action: 'login', password: tempPassword, csrf },
				failOnStatusCode: false,
				maxRedirects: 0,
				timeout: 20000
			});
			const goodLoginBody = await goodLogin.text().catch(() => '');
			const goodLoginSetCookie = String(goodLogin.headers()['set-cookie'] || '');
			if (goodLogin.status() >= 500) problems.push(`Login korrekt: HTTP ${goodLogin.status()}`);
			if (PHP_ERROR_PATTERN.test(goodLoginBody)) problems.push('Login korrekt: PHP error text');
			if (![302, 303].includes(goodLogin.status())) problems.push(`Login korrekt: erwartet Redirect, erhalten ${goodLogin.status()}`);
			if (!/mn_stats_admin=/i.test(goodLoginSetCookie)) problems.push('Login korrekt: Admin-Cookie fehlt');
			if (!/httponly/i.test(goodLoginSetCookie)) problems.push('Login korrekt: Admin-Cookie ohne HttpOnly');
			if (!/samesite=lax/i.test(goodLoginSetCookie)) problems.push('Login korrekt: Admin-Cookie ohne SameSite=Lax');
			if (!/mnstats=/i.test(goodLoginSetCookie)) problems.push('Login korrekt: erneuerte Session-Cookie fehlt');

			const dashboard = await request.get('blog/stats.php?view=analytics', { failOnStatusCode: false, timeout: 20000 });
			const dashboardBody = await dashboard.text().catch(() => '');
			if (dashboard.status() !== 200) problems.push(`Admin-Dashboard: HTTP ${dashboard.status()}`);
			if (PHP_ERROR_PATTERN.test(dashboardBody)) problems.push('Admin-Dashboard: PHP error text');
			if (!dashboardBody.includes('Sign out')) problems.push('Admin-Dashboard: Admin-Ansicht nach Login nicht sichtbar');
			const dashboardCsrf = extractCsrf(dashboardBody);

			const logoutInvalidCsrf = await request.post('blog/stats.php', {
				form: { action: 'logout', csrf: 'invalid-csrf' },
				failOnStatusCode: false,
				timeout: 20000
			});
			const logoutInvalidBody = await logoutInvalidCsrf.text().catch(() => '');
			if (logoutInvalidCsrf.status() >= 500) problems.push(`Logout falsches CSRF: HTTP ${logoutInvalidCsrf.status()}`);
			if (PHP_ERROR_PATTERN.test(logoutInvalidBody)) problems.push('Logout falsches CSRF: PHP error text');
			const stillLoggedIn = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const stillLoggedInBody = await stillLoggedIn.text().catch(() => '');
			if (!stillLoggedInBody.includes('Sign out')) problems.push('Logout mit falschem CSRF hat Session beendet');

			if (dashboardCsrf) {
				const logout = await request.post('blog/stats.php', {
					form: { action: 'logout', csrf: dashboardCsrf },
					failOnStatusCode: false,
					timeout: 20000
				});
				if (logout.status() >= 500) problems.push(`Logout korrekt: HTTP ${logout.status()}`);
				const afterLogout = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
				const afterLogoutBody = await afterLogout.text().catch(() => '');
				if (afterLogoutBody.includes('Sign out')) problems.push('Logout: Admin-Ansicht weiterhin sichtbar');
				if (PHP_ERROR_PATTERN.test(afterLogoutBody)) problems.push('Nach Logout: PHP error text');
			} else {
				problems.push('Admin-Dashboard: CSRF-Feld für Logout fehlt');
			}

			const state = await request.storageState();
			const adminCookie = state.cookies.find((cookie) => cookie.name === 'mn_stats_admin' && cookie.value);
			if (adminCookie) problems.push('Nach Logout: Admin-Cookie noch im Cookie-Speicher');

			const freshLogin = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const freshLoginBody = await freshLogin.text().catch(() => '');
			const freshCsrf = extractCsrf(freshLoginBody);
			if (!freshCsrf) {
				problems.push('Lockout-Test: CSRF-Feld der neuen Login-Seite fehlt');
			} else {
				for (let attempt = 0; attempt < 5; attempt++) {
					const wrong = await request.post('blog/stats.php', {
						form: { action: 'login', password: 'definitely-wrong', csrf: freshCsrf },
						failOnStatusCode: false,
						timeout: 20000
					});
					const wrongBody = await wrong.text().catch(() => '');
					if (wrong.status() >= 500) problems.push(`Lockout Fehlversuch ${attempt + 1}: HTTP ${wrong.status()}`);
					if (PHP_ERROR_PATTERN.test(wrongBody)) problems.push(`Lockout Fehlversuch ${attempt + 1}: PHP error text`);
					if (/mn_stats_admin=/i.test(String(wrong.headers()['set-cookie'] || ''))) {
						problems.push(`Lockout Fehlversuch ${attempt + 1}: Admin-Cookie gesetzt`);
					}
				}
				const locked = await request.post('blog/stats.php', {
					form: { action: 'login', password: tempPassword, csrf: freshCsrf },
					failOnStatusCode: false,
					timeout: 20000
				});
				const lockedBody = await locked.text().catch(() => '');
				if (locked.status() >= 500) problems.push(`Lockout nach 5 Fehlversuchen: HTTP ${locked.status()}`);
				if (PHP_ERROR_PATTERN.test(lockedBody)) problems.push('Lockout nach 5 Fehlversuchen: PHP error text');
				if (/mn_stats_admin=/i.test(String(locked.headers()['set-cookie'] || ''))) {
					problems.push('Lockout nach 5 Fehlversuchen: Admin-Cookie trotz Sperre gesetzt');
				}
				if (!lockedBody.includes('Too many failed attempts')) {
					problems.push('Lockout nach 5 Fehlversuchen: keine Sperrmeldung sichtbar');
				}
			}
		} finally {
			try {
				if (originalExists) {
					fs.writeFileSync(passwordFile, originalContent);
					if (originalMode !== null) fs.chmodSync(passwordFile, originalMode);
				} else if (fs.existsSync(passwordFile)) {
					fs.unlinkSync(passwordFile);
				}
			} catch (e) {
				console.log('[admin-auth-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
			}
		}

		expect(problems.slice(0, 50), `Admin-Auth-Lifecycle-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('JSON-Parser bleibt bei tiefer Verschachtelung, Arrays, Duplikaten und Extremwerten stabil', async ({ request }) => {
		test.setTimeout(180000);
		const deep = '['.repeat(2000) + '0' + ']'.repeat(2000);
		const deepObject = '{"a":'.repeat(2000) + '1' + '}'.repeat(2000);
		const bodies = [
			deep,
			deepObject,
			JSON.stringify({ event: ['view'], token: ['a'.repeat(32)], sections: { x: 1 }, events: 'x' }),
			JSON.stringify({ event: 'leave', token: 'a'.repeat(32), duration: 1e30, scroll: -999, sections: Array(100).fill({ i: 'x', k: 'y', l: 'z' }), events: Array(100).fill({ type: 'click', target: '../x' }) }),
			'{"event":"view","event":"leave","token":"' + 'a'.repeat(32) + '"}',
			'{"path":"index","path":"../etc","token":"' + 'a'.repeat(32) + '","reaction":"helpful"}',
			'{"question":"x","question":123}',
			'{"question":"' + 'a'.repeat(5000) + '"}',
			JSON.stringify({ html_code: ['<pre>x</pre>'] }),
			JSON.stringify({ action: ['login'], password: ['x'], csrf: ['y'] })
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
				if (response.status() >= 500) problems.push(`${endpoint} Body ${index + 1}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} Body ${index + 1}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} Body ${index + 1}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint} Body ${index + 1}: sensitiver Marker`);
				const contentType = String(response.headers()['content-type'] || '').toLowerCase();
				if (response.status() !== 204 && body.trim() !== '' && contentType.includes('application/json')) {
					try {
						JSON.parse(body);
					} catch (e) {
						problems.push(`${endpoint} Body ${index + 1}: ungültige JSON-Antwort`);
					}
				}
			}
		}

		expect(problems.slice(0, 50), `JSON-Struktur-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Automatischer Header-/Fehler-Scan über alle Root-Endpunkte', async ({ request }) => {
		test.setTimeout(180000);
		const root = PROJECT_ROOT;
		const endpoints = fs.readdirSync(root)
			.filter((name) => name.endsWith('.php') && !name.startsWith('.'))
			.sort();
		expect(endpoints.length).toBeGreaterThanOrEqual(9);
		const problems = [];

		for (const endpoint of endpoints) {
			const response = await request.get(endpoint, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500 && endpoint !== 'error.php') problems.push(`${endpoint}: HTTP ${response.status()}`);
			if (headers['x-powered-by']) problems.push(`${endpoint}: X-Powered-By geleakt`);
			const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${endpoint}: nosniff fehlt`);
			if (!String(headers['referrer-policy'] || '').trim()) problems.push(`${endpoint}: Referrer-Policy fehlt`);
			const acao = String(headers['access-control-allow-origin'] || '');
			if (acao === '*' || /evil/i.test(acao)) problems.push(`${endpoint}: unsicheres CORS ${acao}`);
			if (headers['x-injected'] || headers['pwned']) problems.push(`${endpoint}: Header-Injection`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: SQL error text`);
			const marker = hasAny(body, SENSITIVE_MARKERS);
			if (marker) problems.push(`${endpoint}: sensitiver Marker "${marker}"`);
			const disclosure = hasAny(body, DISCLOSURE_MARKERS);
			if (disclosure) problems.push(`${endpoint}: Fehlerdisclosure "${disclosure}"`);
		}

		expect(problems.slice(0, 50), `Root-Endpunkt-Inventar-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
