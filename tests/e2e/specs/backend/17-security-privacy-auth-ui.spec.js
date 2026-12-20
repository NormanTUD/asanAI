const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function extractCsrf(html) {
	const match = String(html || '').match(/name="csrf"\s+value="([^"]+)"/);
	return match ? match[1] : '';
}

test.describe('Privacy-/Auth-/UI-Sicherheit: RAG-Health, Admin-CSRF, Such-Overlay-XSS, Proxy-Header', () => {
	test('blog/ask.php health/status leakt keine internen Dienstpfade und bleibt bei Arrays stabil', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		const response = await request.get('blog/ask.php?health=1', { failOnStatusCode: false, timeout: 25000 });
		const body = await response.text().catch(() => '');
		if (response.status() !== 200) problems.push(`ask.php?health=1: erwartet 200, erhalten ${response.status()}`);
		if (PHP_ERROR_PATTERN.test(body)) problems.push('ask.php?health=1: PHP error text');
		if (SQL_ERROR_PATTERN.test(body)) problems.push('ask.php?health=1: SQL error text');
		if (hasAny(body, SENSITIVE_MARKERS)) problems.push('ask.php?health=1: sensitiver Marker');
		const contentType = String(response.headers()['content-type'] || '').toLowerCase();
		if (!contentType.includes('application/json')) problems.push('ask.php?health=1: Content-Type nicht JSON');
		try {
			const parsed = JSON.parse(body);
			if (typeof parsed.ok !== 'boolean') problems.push('ask.php?health=1: ok ist kein Boolean');
			const keys = Object.keys(parsed).sort();
			if (keys.length !== 1 || keys[0] !== 'ok') problems.push(`ask.php?health=1: unerwartete Felder ${JSON.stringify(keys)}`);
		} catch (e) {
			problems.push('ask.php?health=1: ungültiges JSON');
		}
		for (const leak of ['127.0.0.1', '8090', '/var/', '/etc/', '/home/', 'model', 'queue', 'Ollama', 'ollama']) {
			if (body.includes(leak)) problems.push(`ask.php?health=1: internes Detail "${leak}"`);
		}
		if (/set-cookie/i.test(Object.keys(response.headers()).join(','))) {
			problems.push('ask.php?health=1: unerwartetes Set-Cookie');
		}

		for (const query of ['health[]=1', 'health=1&health=0', 'status[]=abc', 'status=zzz']) {
			const r = await request.get(`blog/ask.php?${query}`, { failOnStatusCode: false, timeout: 25000 });
			const b = await r.text().catch(() => '');
			if (r.status() >= 500) problems.push(`ask.php?${query}: HTTP ${r.status()}`);
			if (PHP_ERROR_PATTERN.test(b)) problems.push(`ask.php?${query}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(b)) problems.push(`ask.php?${query}: SQL error text`);
			if (hasAny(b, SENSITIVE_MARKERS)) problems.push(`ask.php?${query}: sensitiver Marker`);
		}

		expect(problems.slice(0, 30), `ask.php-Privacy-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Authentifizierte Admin-Aktionen verweigern fehlendes/falsches CSRF und zeigen keine Fehler', async ({ request }) => {
		test.setTimeout(180000);
		const passwordFile = '/etc/blogpassword';
		const originalExists = fs.existsSync(passwordFile);
		let originalContent = null;
		let originalMode = null;
		if (originalExists) {
			originalContent = fs.readFileSync(passwordFile);
			originalMode = fs.statSync(passwordFile).mode & 0o777;
		}
		const tempPassword = `e2e-admin-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
		try {
			fs.writeFileSync(passwordFile, tempPassword + '\n', { mode: 0o644 });
			fs.chmodSync(passwordFile, 0o644);
		} catch (e) {
			console.log('[admin-csrf-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
			return;
		}

		const problems = [];
		try {
			const loginPage = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
			const loginHtml = await loginPage.text().catch(() => '');
			const csrf = extractCsrf(loginHtml);
			if (!csrf) {
				problems.push('Login: CSRF-Feld fehlt');
			} else {
				const login = await request.post('blog/stats.php', {
					form: { action: 'login', password: tempPassword, csrf },
					failOnStatusCode: false,
					timeout: 20000
				});
				if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);
				const dashboard = await request.get('blog/stats.php?view=feedback', { failOnStatusCode: false, timeout: 20000 });
				const dashboardBody = await dashboard.text().catch(() => '');
				if (dashboard.status() !== 200) problems.push(`Admin-Dashboard: HTTP ${dashboard.status()}`);
				if (PHP_ERROR_PATTERN.test(dashboardBody)) problems.push('Admin-Dashboard: PHP error text');
				if (!dashboardBody.includes('Sign out')) problems.push('Admin-Dashboard: nicht angemeldet');

				for (const action of ['backup', 'export', 'logout']) {
					for (const csrfVariant of ['', 'invalid-csrf', 'array']) {
						const options = csrfVariant === 'array'
							? {
								headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
								data: `action=${encodeURIComponent(action)}&csrf%5B%5D=invalid`
							}
							: { form: { action, csrf: csrfVariant } };
						const response = await request.post('blog/stats.php', {
							...options,
							failOnStatusCode: false,
							timeout: 20000
						});
						const body = await response.text().catch(() => '');
						if (response.status() >= 500) problems.push(`Admin-Aktion ${action}: HTTP ${response.status()}`);
						if (PHP_ERROR_PATTERN.test(body)) problems.push(`Admin-Aktion ${action}: PHP error text`);
						if (SQL_ERROR_PATTERN.test(body)) problems.push(`Admin-Aktion ${action}: SQL error text`);
						if (response.headers()['content-disposition'] && action !== 'logout') {
							problems.push(`Admin-Aktion ${action} mit ungültigem CSRF: Download-Header gesetzt`);
						}
					}
				}

				for (const adminPage of ['blog/feedback.php?embed=1', 'blog/questions.php']) {
					const response = await request.get(adminPage, { failOnStatusCode: false, timeout: 20000 });
					const body = await response.text().catch(() => '');
					if (response.status() !== 200) problems.push(`${adminPage} angemeldet: HTTP ${response.status()}`);
					if (response.status() >= 500) problems.push(`${adminPage} angemeldet: HTTP ${response.status()}`);
					if (PHP_ERROR_PATTERN.test(body)) problems.push(`${adminPage} angemeldet: PHP error text`);
					if (SQL_ERROR_PATTERN.test(body)) problems.push(`${adminPage} angemeldet: SQL error text`);
					if (!body.includes('Sign out') && !/<form[^>]*action="?logout/i.test(body) && !body.includes('Logout')) {
						const loginPrompt = body.includes('Access only with the administrator password');
						if (loginPrompt) problems.push(`${adminPage}: trotz Admin-Session Login-Seite sichtbar`);
					}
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
				console.log('[admin-csrf-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
			}
		}

		expect(problems.slice(0, 40), `Admin-CSRF-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Blog-Such-Overlay führt XSS-Payloads in Eingabe und Suchergebnis nicht aus', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_search_xss_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payloads = [
			`<img src=x onerror="window.${marker}=1">`,
			`"><script>window.${marker}=2</script>`,
			`</strong><svg/onload="window.${marker}=3">`,
			`javascript:window.${marker}=4`
		];
		await page.goto('blog/transformer', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
		await page.waitForFunction(() => window.initSearch && typeof window.initSearch.open === 'function', null, { timeout: 20000 });
		await page.evaluate(() => window.initSearch.open());
		await page.waitForSelector('.search-input', { state: 'visible', timeout: 10000 });
		const problems = [];

		for (const payload of payloads) {
			await page.fill('.search-input', payload);
			await page.waitForTimeout(500);
			const result = await page.evaluate((checkMarker) => ({
				flag: window[checkMarker],
				injected: document.querySelectorAll('img[src="x"], svg[onload], script[src="x"]').length,
				rawPayload: document.body ? document.body.innerHTML.includes('onerror="window.' + checkMarker + '=') : false,
				scriptsWithMarker: Array.from(document.querySelectorAll('script')).filter((script) => (script.textContent || '').includes(checkMarker)).length
			}), marker);
			if (result.flag !== undefined) problems.push(`Suchpayload: XSS-Flag ${result.flag}`);
			if (result.injected !== 0) problems.push(`Suchpayload: injizierte Elemente ${result.injected}`);
			if (result.rawPayload) problems.push('Suchpayload: rohes XSS-Attribut im DOM');
			if (result.scriptsWithMarker !== 0) problems.push('Suchpayload: Payload-Skript im DOM');
		}

		expect(problems.slice(0, 30), `Such-Overlay-XSS-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Blog-Proxy-Source enthält gehärtete Header-, Cookie- und Pfadregeln', async () => {
		test.setTimeout(60000);
		const source = fs.readFileSync(path.join(PROJECT_ROOT, 'blog/asanai_blog_proxy.php'), 'utf8');
		const problems = [];
		for (const fragment of [
			"header_remove('X-Frame-Options')",
			"header_remove('Content-Security-Policy')",
			"$forward_header_names",
			"'content-disposition' => 'Content-Disposition'",
			"'x-content-type-options' => 'X-Content-Type-Options'",
			"'set-cookie'",
			'asanai_proxy_rewrite_cookie',
			'domain=',
			'$allowed_cookies',
			'CURLOPT_FOLLOWLOCATION, false'
		]) {
			if (!source.includes(fragment)) problems.push(`Proxy-Regel fehlt (${fragment})`);
		}
		if (/x-frame-options'\s*=>/i.test(source)) problems.push('Proxy leitet X-Frame-Options ungeprüft weiter');
		if (/['"]\*['"]\s*[,)]/.test(source) && source.includes("header('Access-Control-Allow-Origin: *')")) {
			problems.push('Proxy setzt wildcard CORS');
		}
		expect(problems, `Proxy-Header-Regelprobleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
