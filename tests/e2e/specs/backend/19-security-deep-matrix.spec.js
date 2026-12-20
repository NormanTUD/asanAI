const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN, debugLogDir, listDebugLogFiles, cleanupDebugLogFiles } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function extractCsrf(html) {
	const match = String(html || '').match(/name="csrf"\s+value="([^"]+)"/);
	return match ? match[1] : '';
}

function extractCookieValue(setCookie, name) {
	const matches = Array.from(String(setCookie || '').matchAll(new RegExp('(?:^|[,;\\s])' + name + '=([^;,\\s]*)', 'g')));
	const values = matches.map((match) => match[1]).filter((value) => value !== '');
	return values.length ? values[values.length - 1] : '';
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
	const password = `e2e-deep-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	try {
		fs.writeFileSync(passwordFile, password + '\n', { mode: 0o644 });
		fs.chmodSync(passwordFile, 0o644);
	} catch (e) {
		console.log('[deep-security-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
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
			console.log('[deep-security-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
		}
	}
}

test.describe('Tiefe Sicherheitsmatrix: MIME, eingebettete JSONs, Listing-Pfade, Storage-Privacy, Session-Fixation, CSRF-Tokens', () => {
	test('Content-Type- und MIME-Konsistenz über HTML, JavaScript, CSS, JSON, ZIP, Bilder und Fehler', async ({ request }) => {
		test.setTimeout(120000);
		const expectations = [
			['index.php', ['text/html']],
			['error.php?code=404', ['text/html']],
			['stats.php', ['text/html']],
			['offline.html', ['text/html']],
			['blog/transformer', ['text/html']],
			['main.js', ['javascript']],
			['sw.js', ['javascript']],
			['blog/sw.js', ['javascript']],
			['css/style.css', ['text/css']],
			['blog/eoy/assets/site.css', ['text/css']],
			['manifest.json', ['application/json', 'manifest+json']],
			['blog/manifest.webmanifest', ['manifest+json', 'application/json']],
			['traindata/index.php?dataset=and', ['application/json']],
			['blog/search.php?q=test', ['application/json']],
			['blog/headings.php?lesson=transformer', ['application/json']],
			['traindata/zip.php?dataset=and', ['application/zip']],
			['_gui/logo_small.png', ['image/png']]
		];
		const problems = [];

		for (const [url, expectedTypes] of expectations) {
			const response = await request.get(url, { failOnStatusCode: false, timeout: 25000 });
			const contentType = String(response.headers()['content-type'] || '').toLowerCase();
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`${url}: HTTP ${response.status()}`);
			if (!expectedTypes.some((type) => contentType.includes(type))) {
				problems.push(`${url}: Content-Type "${contentType || 'leer'}" passt nicht zu ${expectedTypes.join('/')}`);
			}
			if (!expectedTypes.includes('text/html') && contentType.includes('text/html')) {
				problems.push(`${url}: unerwarteter HTML-Content-Type ${contentType}`);
			}
			if (url.endsWith('.js') || url.endsWith('.css') || url.includes('application/json') || url.includes('dataset=') || url.includes('zip.php')) {
				if (body.slice(0, 200).toLowerCase().includes('<!doctype html') || body.slice(0, 200).toLowerCase().includes('<html')) {
					problems.push(`${url}: HTML-Fehler/Body für Nicht-HTML-Asset`);
				}
			}
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${url}: PHP error text`);
			if (response.headers()['x-powered-by']) problems.push(`${url}: X-Powered-By geleakt`);
			const nosniff = String(response.headers()['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
			if (!nosniff.includes('nosniff')) problems.push(`${url}: nosniff fehlt`);
		}

		expect(problems.slice(0, 40), `MIME-/Content-Type-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Eingebettete Analytics-/Feedback-JSON-Konfigurationen sind sicher serialisiert', async ({ request }) => {
		test.setTimeout(120000);
		let analyticsDirReady = false;
		try {
			if (fs.existsSync('/var/www')) {
				fs.mkdirSync('/var/www/.asanai-blog', { recursive: true, mode: 0o777 });
				fs.chmodSync('/var/www/.asanai-blog', 0o777);
				analyticsDirReady = true;
			}
		} catch (e) {}
		const pages = ['blog/transformer', 'blog/index', 'blog/geometry_i'];
		const problems = [];
		let found = 0;

		for (const page of pages) {
			const response = await request.get(page, { failOnStatusCode: false, timeout: 25000 });
			const body = await response.text().catch(() => '');
			if (response.status() !== 200) problems.push(`${page}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${page}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${page}: sensitiver Marker`);
			for (const [name, configObject] of [
				['__MNAnalytics', /<script>window\.__MNAnalytics=(\{[^\n]*\});<\/script>/],
				['__MNFeedback', /<script>window\.__MNFeedback=(\{[^\n]*\});<\/script>/]
			]) {
				const matches = Array.from(body.matchAll(new RegExp(configObject.source, 'g')));
				for (const match of matches) {
					found++;
					const raw = match[0];
					const json = match[1];
					if (/<\/script|<!--|-->/i.test(raw.slice(raw.indexOf('=') + 1, raw.lastIndexOf(';')))) {
						problems.push(`${page} ${name}: unsicherer Script-Breakout im JSON`);
					}
					try {
						const parsed = JSON.parse(json);
						if (typeof parsed !== 'object' || parsed === null) problems.push(`${page} ${name}: JSON ist kein Objekt`);
						if (name === '__MNFeedback') {
							if (parsed.endpoint && /:\/\//.test(String(parsed.endpoint))) problems.push(`${page} ${name}: absoluter/externer Endpoint`);
							if (parsed.slug && !/^[a-z0-9_-]{1,80}$/i.test(String(parsed.slug))) problems.push(`${page} ${name}: unsicherer Slug`);
						}
						if (name === '__MNAnalytics') {
							if (parsed.endpoint && /:\/\//.test(String(parsed.endpoint))) problems.push(`${page} ${name}: absoluter/externer Endpoint`);
							if (parsed.token !== undefined && !/^[a-f0-9]{32}$/i.test(String(parsed.token))) problems.push(`${page} ${name}: Token-Format unerwartet`);
						}
					} catch (e) {
						problems.push(`${page} ${name}: Konfiguration ist kein gültiges JSON`);
					}
				}
			}
		}

		if (analyticsDirReady) {
			expect(found, 'Keine eingebetteten Analytics-/Feedback-Konfigurationen gefunden').toBeGreaterThan(0);
		}
		expect(problems.slice(0, 40), `Konfigurations-Serialisierungsprobleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('traindata/index.php liefert nur sichere Kategorie- und Dateinamen ohne Pfadanteile', async ({ request }) => {
		test.setTimeout(120000);
		const datasets = ['and', 'xor', 'egg_shape', 'signs'];
		const problems = [];

		for (const dataset of datasets) {
			const response = await request.get(`traindata/index.php?dataset=${dataset}&examples=1&max_number_of_files_per_category=5`, {
				failOnStatusCode: false,
				timeout: 20000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 200) problems.push(`${dataset}: HTTP ${response.status()}`);
			if (!String(response.headers()['content-type'] || '').toLowerCase().includes('application/json')) {
				problems.push(`${dataset}: Content-Type nicht JSON`);
			}
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${dataset}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${dataset}: sensitiver Marker`);
			let listing;
			try {
				listing = JSON.parse(body);
			} catch (e) {
				problems.push(`${dataset}: ungültiges JSON`);
				continue;
			}
			if (!listing || typeof listing !== 'object' || Array.isArray(listing)) {
				problems.push(`${dataset}: Listing ist kein Objekt`);
				continue;
			}
			for (const [category, files] of Object.entries(listing)) {
				if (!/^[A-Za-z0-9._-]+$/.test(category) || category === '.' || category === '..' || category.startsWith('.')) {
					problems.push(`${dataset}: unsicherer Kategorie-Schlüssel ${JSON.stringify(category)}`);
				}
				if (!Array.isArray(files)) {
					problems.push(`${dataset}: Kategorie ${category} ist kein Array`);
					continue;
				}
				for (const file of files) {
					if (typeof file !== 'string' || !file || file.length > 255 || file === '.' || file === '..' || file.startsWith('.') || /[\\/]/.test(file) || /[\u0000-\u001f\u007f]/.test(file)) {
						problems.push(`${dataset}: unsicherer Dateiname ${JSON.stringify(file)}`);
					}
				}
			}
		}

		expect(problems.slice(0, 40), `Traindata-Listing-Pfadprobleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Browser überträgt localStorage-Geheimnisse nicht in Requests', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		const secret = `e2e-local-secret-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
		await page.addInitScript((value) => {
			try { localStorage.setItem('e2e_private_local_secret', value); } catch (e) {}
		}, secret);
		const seen = [];
		const onRequest = (req) => {
			seen.push({ url: req.url(), post: req.postData() || '' });
		};
		page.on('request', onRequest);
		for (const route of ['index.php?architecture=and_xor&no_jump_to_interesting_tab=1', 'blog/transformer']) {
			await page.goto(new URL(route, BASE_URL).toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
			await page.waitForTimeout(600);
		}
		page.off('request', onRequest);
		const leaked = seen.filter((item) => item.url.includes(secret) || item.post.includes(secret));
		expect(leaked.map((item) => item.url), 'localStorage-Geheimnis in Request geleakt').toEqual([]);
	});

	test('Browser übersteht korrupte/feindliche localStorage-Werte ohne XSS oder Datenverlust', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_storage_resilience_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payload = `"><img src=x onerror="window.${marker}=1"><script>window.${marker}=2</script>`;
		const corrupt = {
			blog_topics_pref: `%${payload}`,
			mn_quest_v1: `{"xp":"${payload}","broken":`,
			mn_review_v1: '{invalid',
			mn_resume_v1: `{"lesson":"${payload}","ts":`,
			mn_predict_v1: 'not json',
			mn_path_pick: payload,
			mn_cert_name: payload,
			mn_feedback_email: payload,
			mn_search_ai: payload,
			e2e_storage_sentinel: 'keep-me'
		};
		await page.addInitScript((values) => {
			try {
				Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value));
			} catch (e) {}
		}, corrupt);
		await page.goto('index.php?architecture=and_xor&no_jump_to_interesting_tab=1', {
			waitUntil: 'domcontentloaded',
			timeout: 60000
		}).catch(() => null);
		await page.waitForTimeout(1000);
		const result = await page.evaluate((checkMarker) => ({
			flag: window[checkMarker],
			injected: document.querySelectorAll('img[src="x"], script[src="x"], svg[onload]').length,
			scriptsWithMarker: Array.from(document.querySelectorAll('script')).filter((script) => (script.textContent || '').includes(checkMarker)).length,
			sentinel: localStorage.getItem('e2e_storage_sentinel'),
			hasContent: !!(document.getElementById('mainsite') && document.body.innerText.trim().length > 0)
		}), marker);
		const problems = [];
		if (result.flag !== undefined) problems.push(`XSS-Flag gesetzt (${result.flag})`);
		if (result.injected !== 0) problems.push(`injizierte Elemente: ${result.injected}`);
		if (result.scriptsWithMarker !== 0) problems.push('Payload-Skript im DOM');
		if (result.sentinel !== 'keep-me') problems.push('localStorage-Sentinel verloren/verändert');
		if (!result.hasContent) problems.push('App-Inhalt nach korruptem Storage nicht vorhanden');
		expect(problems, `Storage-Resilienz-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Session-Fixation: unbekannte Session-ID wird verworfen und Login rotiert die Session', async ({ request, playwright }) => {
		test.setTimeout(180000);
		await withTempPassword(async (password) => {
			const problems = [];
			const attackerSession = 'attacker-fixed-session-id-deadbeef123456';
			const loginPage = await request.get('blog/stats.php', {
				headers: { Cookie: `mnstats=${attackerSession}` },
				failOnStatusCode: false,
				timeout: 20000
			});
			const loginBody = await loginPage.text().catch(() => '');
			const loginCookies = String(loginPage.headers()['set-cookie'] || '');
			if (loginPage.status() !== 200) problems.push(`Login-Seite: HTTP ${loginPage.status()}`);
			if (PHP_ERROR_PATTERN.test(loginBody)) problems.push('Login-Seite: PHP error text');
			const sessionBefore = extractCookieValue(loginCookies, 'mnstats');
			if (sessionBefore === attackerSession) problems.push('Angreifer-Session-ID wurde unverändert übernommen');
			if (!sessionBefore) problems.push('Login-Seite: keine neue Session-ID ausgegeben');
			const csrf = extractCsrf(loginBody);
			if (!csrf) problems.push('Login-Seite: CSRF-Token fehlt');

			if (sessionBefore && csrf) {
				const login = await request.post('blog/stats.php', {
					form: { action: 'login', password, csrf },
					failOnStatusCode: false,
					maxRedirects: 0,
					timeout: 20000
				});
				const loginCookies2 = String(login.headers()['set-cookie'] || '');
				const sessionAfter = extractCookieValue(loginCookies2, 'mnstats');
				if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);
				if (!sessionAfter) problems.push('Login: keine neue Session-ID nach Login');
				if (sessionAfter && sessionAfter === sessionBefore) problems.push('Login: Session-ID wurde nicht rotiert');
				if (!/mn_stats_admin=/i.test(loginCookies2)) problems.push('Login: Admin-Cookie fehlt');

				const replayContext = await playwright.request.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true });
				try {
					const oldSessionReplay = await replayContext.get('blog/stats.php', {
						headers: { Cookie: `mnstats=${sessionBefore}; mn_stats_admin=` },
						failOnStatusCode: false,
						timeout: 20000
					});
					const replayBody = await oldSessionReplay.text().catch(() => '');
					if (replayBody.includes('Sign out')) problems.push('Alte Session-ID gewährt nach Login noch Adminzugriff');
					if (PHP_ERROR_PATTERN.test(replayBody)) problems.push('Alte Session-ID: PHP error text');
				} finally {
					await replayContext.dispose();
				}
			}

			expect(problems.slice(0, 30), `Session-Fixation-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('CSRF-Tokens sind lang, zufällig und an die jeweilige Session gebunden', async ({ request, playwright }) => {
		test.setTimeout(180000);
		await withTempPassword(async (password) => {
			const problems = [];
			const pageA = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const htmlA = await pageA.text().catch(() => '');
			const tokenA = extractCsrf(htmlA);
			if (!/^[a-f0-9]{64}$/i.test(tokenA)) problems.push(`CSRF-Token A hat unerwartetes Format: ${tokenA.slice(0, 20)}`);

			const contextB = await playwright.request.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true });
			let tokenB = '';
			try {
				const pageB = await contextB.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
				const htmlB = await pageB.text().catch(() => '');
				tokenB = extractCsrf(htmlB);
				if (!/^[a-f0-9]{64}$/i.test(tokenB)) problems.push(`CSRF-Token B hat unerwartetes Format: ${tokenB.slice(0, 20)}`);
				if (tokenA && tokenB && tokenA === tokenB) problems.push('CSRF-Tokens sind über Sessions identisch');

				if (tokenA) {
					const crossSession = await contextB.post('blog/stats.php', {
						form: { action: 'login', password, csrf: tokenA },
						failOnStatusCode: false,
						timeout: 20000
					});
					const crossBody = await crossSession.text().catch(() => '');
					if (crossSession.status() >= 500) problems.push(`Cross-Session-CSRF: HTTP ${crossSession.status()}`);
					if (PHP_ERROR_PATTERN.test(crossBody)) problems.push('Cross-Session-CSRF: PHP error text');
					if (/mn_stats_admin=/i.test(String(crossSession.headers()['set-cookie'] || ''))) {
						problems.push('Fremdes CSRF-Token hat Login ermöglicht');
					}
					if (!crossBody.includes('The session has expired')) problems.push('Fremdes CSRF-Token wurde nicht als ungültig behandelt');
				}
			} finally {
				await contextB.dispose();
			}

			expect(problems.slice(0, 30), `CSRF-Token-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('Authentifizierte Feedback-/Questions-Aktionen verweigern ungültige CSRF-Tokens ohne Fehler', async ({ request }) => {
		test.setTimeout(180000);
		await withTempPassword(async (password) => {
			const problems = [];
			const loginPage = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const loginHtml = await loginPage.text().catch(() => '');
			const csrf = extractCsrf(loginHtml);
			if (!csrf) {
				problems.push('Login: CSRF-Token fehlt');
			} else {
				const login = await request.post('blog/stats.php', {
					form: { action: 'login', password, csrf },
					failOnStatusCode: false,
					timeout: 20000
				});
				if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);

				for (const [endpoint, action] of [
					['blog/feedback.php?embed=1', 'accept'],
					['blog/feedback.php?embed=1', 'reject'],
					['blog/feedback.php?embed=1', 'done'],
					['blog/feedback.php?embed=1', 'delete'],
					['blog/questions.php', 'delete'],
					['blog/questions.php', 'delete_cached'],
					['blog/questions.php', 'clear_cache']
				]) {
					const response = await request.post(endpoint, {
						form: { action, id: '1', csrf: 'invalid-csrf' },
						failOnStatusCode: false,
						timeout: 20000
					});
					const body = await response.text().catch(() => '');
					if (response.status() >= 500) problems.push(`${endpoint} ${action}: HTTP ${response.status()}`);
					if (response.status() === 502) problems.push(`${endpoint} ${action}: HTTP 502`);
					if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint} ${action}: PHP error text`);
					if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint} ${action}: SQL error text`);
					if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint} ${action}: sensitiver Marker`);
					if (response.headers()['content-disposition']) problems.push(`${endpoint} ${action}: Download-Header gesetzt`);
					const location = String(response.headers()['location'] || '');
					if (location) {
						if (/[\r\n]/.test(location)) problems.push(`${endpoint} ${action}: CRLF im Location-Header`);
						try {
							const parsed = new URL(location, BASE_URL);
							const base = new URL(BASE_URL);
							if (parsed.origin !== base.origin) problems.push(`${endpoint} ${action}: Cross-Origin-Redirect ${location}`);
						} catch (e) {
							problems.push(`${endpoint} ${action}: ungültige Location`);
						}
					}
				}
			}

			expect(problems.slice(0, 40), `Feedback-/Questions-CSRF-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('Doppelte POST-Parameter und Parameter-Pollution auf Formular-Endpunkten bleiben sicher', async ({ request }) => {
		test.setTimeout(120000);
		const before = listDebugLogFiles();
		const problems = [];
		const marker = `dup-${Date.now()}`;
		try {
			const api = await request.post('api/save_error_log.php', {
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				data: `html_code=${encodeURIComponent(`<pre>${marker}</pre>`)}&html_code=${encodeURIComponent('<script>alert(1)</script>')}`,
				failOnStatusCode: false
			});
			const apiBody = await api.text().catch(() => '');
			if (api.status() >= 500) problems.push(`save_error_log Duplikat: HTTP ${api.status()}`);
			if (PHP_ERROR_PATTERN.test(apiBody)) problems.push('save_error_log Duplikat: PHP error text');
			try {
				const parsed = JSON.parse(apiBody);
				if (parsed.status === 'success') problems.push('save_error_log Duplikat: ungültiger letzter Wert wurde akzeptiert');
			} catch (e) {
				problems.push('save_error_log Duplikat: ungültiges JSON');
			}

			const stats = await request.post('blog/stats.php', {
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				data: 'action=login&action=logout&csrf=invalid-csrf&password=wrong',
				failOnStatusCode: false
			});
			const statsBody = await stats.text().catch(() => '');
			if (stats.status() >= 500) problems.push(`stats.php Duplikat: HTTP ${stats.status()}`);
			if (PHP_ERROR_PATTERN.test(statsBody)) problems.push('stats.php Duplikat: PHP error text');
			if (/mn_stats_admin=/i.test(String(stats.headers()['set-cookie'] || ''))) problems.push('stats.php Duplikat: Admin-Cookie gesetzt');
			if (statsBody.includes('Sign out')) problems.push('stats.php Duplikat: Admin-Ansicht sichtbar');

			const feedback = await request.post('blog/feedback_track.php', {
				headers: { 'Content-Type': 'application/json' },
				data: JSON.stringify({ path: 'index', path: '../etc', token: 'a'.repeat(32), token: 'b'.repeat(32), reaction: 'helpful' }),
				failOnStatusCode: false
			});
			const feedbackBody = await feedback.text().catch(() => '');
			if (feedback.status() >= 500) problems.push(`feedback_track Duplikat: HTTP ${feedback.status()}`);
			if (PHP_ERROR_PATTERN.test(feedbackBody)) problems.push('feedback_track Duplikat: PHP error text');
			if (feedbackBody.includes('invalid_path') && feedback.status() === 400) {
				// expected if the duplicate path resolves to the invalid last value
			} else if (feedback.status() !== 400) {
				problems.push(`feedback_track Duplikat: erwartet 400, erhalten ${feedback.status()}`);
			}

			const ask = await request.post('blog/ask.php', {
				headers: { 'Content-Type': 'application/json' },
				data: '{"question":123,"question":false}',
				failOnStatusCode: false
			});
			const askBody = await ask.text().catch(() => '');
			if (ask.status() >= 500) problems.push(`ask.php Duplikat: HTTP ${ask.status()}`);
			if (PHP_ERROR_PATTERN.test(askBody)) problems.push('ask.php Duplikat: PHP error text');
			if (ask.status() !== 400) problems.push(`ask.php Duplikat: erwartet 400, erhalten ${ask.status()}`);
		} finally {
			cleanupDebugLogFiles(before);
		}
		if (listDebugLogFiles().length > before.length) problems.push('Duplikat-Test: neue Debug-Logdatei trotz ungültigem Wert');

		expect(problems.slice(0, 40), `Duplicate-POST-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Übergroße und abgeschnittene JSON-Bodies auf Beacon-Endpunkten bleiben kontrolliert', async ({ request }) => {
		test.setTimeout(180000);
		const problems = [];
		const hugeFeedback = JSON.stringify({
			path: 'index',
			token: 'a'.repeat(32),
			reaction: 'helpful',
			comment: 'x'.repeat(120000)
		});
		const feedback = await request.post('blog/feedback_track.php', {
			headers: { 'Content-Type': 'application/json' },
			data: hugeFeedback,
			failOnStatusCode: false,
			timeout: 25000
		});
		const feedbackBody = await feedback.text().catch(() => '');
		if (feedback.status() >= 500) problems.push(`feedback_track 120KB: HTTP ${feedback.status()}`);
		if (PHP_ERROR_PATTERN.test(feedbackBody)) problems.push('feedback_track 120KB: PHP error text');
		if (SQL_ERROR_PATTERN.test(feedbackBody)) problems.push('feedback_track 120KB: SQL error text');
		if (hasAny(feedbackBody, SENSITIVE_MARKERS)) problems.push('feedback_track 120KB: sensitiver Marker');
		if (feedback.status() !== 400) problems.push(`feedback_track 120KB: erwartet 400, erhalten ${feedback.status()}`);

		const hugeTrack = JSON.stringify({
			event: 'view',
			token: 'a'.repeat(32),
			padding: 'y'.repeat(12000)
		});
		const track = await request.post('blog/track.php', {
			headers: { 'Content-Type': 'application/json' },
			data: hugeTrack,
			failOnStatusCode: false,
			timeout: 25000
		});
		const trackBody = await track.text().catch(() => '');
		if (track.status() >= 500) problems.push(`track 12KB: HTTP ${track.status()}`);
		if (PHP_ERROR_PATTERN.test(trackBody)) problems.push('track 12KB: PHP error text');
		if (SQL_ERROR_PATTERN.test(trackBody)) problems.push('track 12KB: SQL error text');
		if (hasAny(trackBody, SENSITIVE_MARKERS)) problems.push('track 12KB: sensitiver Marker');
		if (![204, 400].includes(track.status())) problems.push(`track 12KB: unerwarteter Status ${track.status()}`);

		const truncated = '{"event":"view","token":"' + 'a'.repeat(32) + '","duration":1';
		const trackTruncated = await request.post('blog/track.php', {
			headers: { 'Content-Type': 'application/json' },
			data: truncated,
			failOnStatusCode: false,
			timeout: 20000
		});
		if (trackTruncated.status() !== 204 && trackTruncated.status() !== 400) {
			problems.push(`track abgeschnitten: unerwarteter Status ${trackTruncated.status()}`);
		}
		if (PHP_ERROR_PATTERN.test(await trackTruncated.text().catch(() => ''))) problems.push('track abgeschnitten: PHP error text');

		expect(problems.slice(0, 30), `Oversize-JSON-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
