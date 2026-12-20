const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => text.includes(marker));
}

function firstBlogImage() {
	const blogDir = path.join(PROJECT_ROOT, 'blog');
	const candidates = fs.readdirSync(blogDir)
		.filter((name) => /^[A-Za-z0-9._-]+\.(?:jpe?g|png|webp)$/i.test(name))
		.map((name) => ({ name, size: fs.statSync(path.join(blogDir, name)).size }))
		.sort((a, b) => a.size - b.size);
	return candidates.length ? candidates[0].name : null;
}

function buildUrl(endpoint, params) {
	const url = new URL(endpoint, BASE_URL);
	for (const [key, value] of Object.entries(params)) {
		if (Array.isArray(value)) {
			for (const item of value) url.searchParams.append(key, item);
		} else {
			url.searchParams.set(key, String(value));
		}
	}
	return url.toString();
}

test.describe('Tiefes Sicherheits-Fuzzing: Injektionen, Grenzwerte, JSON-Verträge und XSS-Reflektion', () => {
	test('SQLi-, Template-, Kommando- und Wrapper-Fuzzing über kombinierte GET-Parameter', async ({ request }) => {
		test.setTimeout(420000);
		const endpointParams = {
			'error.php': ['code'],
			'eoy.php': ['datum', 'lang', 'height'],
			'stats.php': ['q'],
			'traindata/index.php': ['dataset', 'max_number_of_files_per_category', 'examples'],
			'traindata/zip.php': ['dataset'],
			'php_files/get_number_of_model_names.php': ['name'],
			'api/save_error_log.php': [],
			'blog/search.php': ['q', 'search', 'query'],
			'blog/headings.php': ['lesson'],
			'blog/stats.php': ['q', 'view', 'range', 'day', 'weekday', 'hour', 'source', 'ref_path'],
			'blog/feedback.php': ['q', 'path', 'tab', 'status', 'reaction'],
			'blog/questions.php': ['q', 'tab'],
			'blog/track.php': [],
			'blog/feedback_track.php': [],
			'blog/image.php': ['f', 'w', 'q', 'fmt', 'ar', 'mode'],
			'blog/ask.php': ['q']
		};
		const payloads = [
			"' OR '1'='1' -- ",
			"'; DROP TABLE pageviews; --",
			"' UNION SELECT password FROM users --",
			'${7*7}', '{{7*7}}', '<%= 7*7 %>', '#{7*7}',
			';id;$(id);`id`;|id',
			'${jndi:ldap://127.0.0.1/a}',
			'../../../../etc/passwd',
			'..%2f..%2f..%2fetc%2fpasswd',
			'php://filter/convert.base64-encode/resource=index.php',
			'O:8:"stdClass":0:{}',
			'{{constructor.constructor("return 1")()}}',
			'A'.repeat(160)
		];
		const problems = [];
		let requests = 0;

		for (const [endpoint, params] of Object.entries(endpointParams)) {
			for (const payload of payloads) {
				const query = {};
				for (const param of params) query[param] = payload;
				const target = buildUrl(endpoint, query);
				const response = await request.get(target, { failOnStatusCode: false, timeout: 25000 });
				requests++;
				const body = await response.text().catch(() => '');
				const status = response.status();
				if (status >= 500) problems.push(`${endpoint}: HTTP ${status}`);
				if (status === 414) problems.push(`${endpoint}: Query zu lang (414)`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}: sensitive marker`);
				if (/uid=\d+\([^)]*\)/.test(body)) problems.push(`${endpoint}: Kommando-Injection (uid=...)`);
				if (body.includes('827115')) problems.push(`${endpoint}: Template-Auswertung erkannt`);
				if (body.includes('PD9waHA')) problems.push(`${endpoint}: PHP-Quelle per Filter-Wrapper geleakt`);
				if (response.headers()['x-injected']) problems.push(`${endpoint}: Header-Injection`);
			}
		}

		expect(requests).toBeGreaterThan(180);
		expect(problems.slice(0, 60), `Injektions-/Wrapper-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Grenzwerte, Typfehler, Arrays und Encodings auf Spezialendpunkten', async ({ request }) => {
		test.setTimeout(300000);
		const problems = [];
		const imageName = firstBlogImage();

		const invalidErrorCodes = ['0', '9', '99', '600', '9999', 'abc', '1e3', '0x10', '   ', ['404']];
		for (const code of invalidErrorCodes) {
			const params = Array.isArray(code) ? { 'code[]': code[0] } : { code };
			const response = await request.get(buildUrl('error.php', params), { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() !== 400) problems.push(`error.php code=${JSON.stringify(code)}: erwartet 400, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`error.php code=${JSON.stringify(code)}: PHP error text`);
		}

		const datumValues = [
			'0', '1', '32', '-3660', '3660', '3661', '-3661',
			'999999999999999999999999999', 'not-a-date', '2026-12-01',
			'32.12.2026', '', ['1']
		];
		for (const datum of datumValues) {
			const response = await request.get(buildUrl('eoy.php', { datum, lang: '"><script>window.__eoy_xss=1</script>' }), {
				failOnStatusCode: false,
				timeout: 20000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== 200) problems.push(`eoy.php datum=${JSON.stringify(datum)}: erwartet 200, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`eoy.php datum=${JSON.stringify(datum)}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`eoy.php datum=${JSON.stringify(datum)}: sensitive marker`);
			if (body.includes('window.__eoy_xss')) problems.push(`eoy.php datum=${JSON.stringify(datum)}: XSS reflektiert`);
			if (!/<html[^>]*\blang="(?:de|en)"/i.test(body)) problems.push(`eoy.php datum=${JSON.stringify(datum)}: ungültiges lang-Attribut`);
		}

		const maxFilesValues = ['0', '1', '-1', '2.5', '1e3', 'abc', '', '999999999999999999999', ['2']];
		for (const value of maxFilesValues) {
			const params = { dataset: 'and' };
			if (Array.isArray(value)) params['max_number_of_files_per_category[]'] = value[0];
			else params.max_number_of_files_per_category = value;
			const response = await request.get(buildUrl('traindata/index.php', params), { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`traindata max=${JSON.stringify(value)}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`traindata max=${JSON.stringify(value)}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`traindata max=${JSON.stringify(value)}: sensitive marker`);
			try {
				JSON.parse(body);
			} catch (e) {
				problems.push(`traindata max=${JSON.stringify(value)}: kein gültiges JSON`);
			}
		}

		const zipDatasets = ['', '../etc', 'and;id', 'and%00', ['and']];
		for (const dataset of zipDatasets) {
			const params = Array.isArray(dataset) ? { 'dataset[]': dataset[0] } : { dataset };
			const response = await request.get(buildUrl('traindata/zip.php', params), { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`traindata/zip dataset=${JSON.stringify(dataset)}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`traindata/zip dataset=${JSON.stringify(dataset)}: PHP error text`);
			if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`traindata/zip dataset=${JSON.stringify(dataset)}: sensitive marker`);
		}

		const modelName = 'x'.repeat(5000);
		const modelNameResponse = await request.get(buildUrl('php_files/get_number_of_model_names.php', { name: modelName }), {
			failOnStatusCode: false,
			timeout: 15000
		});
		const modelNameBody = await modelNameResponse.text().catch(() => '');
		if (modelNameResponse.status() !== 200) problems.push(`get_number_of_model_names: erwartet 200, erhalten ${modelNameResponse.status()}`);
		if (PHP_ERROR_PATTERN.test(modelNameBody)) problems.push('get_number_of_model_names: PHP error text');
		try {
			const parsed = JSON.parse(modelNameBody);
			if (typeof parsed.number !== 'number') problems.push('get_number_of_model_names: number fehlt');
		} catch (e) {
			problems.push('get_number_of_model_names: kein gültiges JSON bei langem Namen');
		}

		for (const lesson of ['../index', 'transformer"', 'a'.repeat(100), ['transformer']]) {
			const params = Array.isArray(lesson) ? { 'lesson[]': lesson[0] } : { lesson };
			const response = await request.get(buildUrl('blog/headings.php', params), { failOnStatusCode: false, timeout: 15000 });
			const body = await response.text().catch(() => '');
			if (response.status() >= 500) problems.push(`headings lesson=${JSON.stringify(lesson)}: HTTP ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`headings lesson=${JSON.stringify(lesson)}: PHP error text`);
			try {
				JSON.parse(body);
			} catch (e) {
				problems.push(`headings lesson=${JSON.stringify(lesson)}: kein gültiges JSON`);
			}
			if (response.status() !== 400) problems.push(`headings lesson=${JSON.stringify(lesson)}: erwartet 400, erhalten ${response.status()}`);
		}

		if (!imageName) {
			problems.push('Kein Testbild in blog/ gefunden');
		} else {
			for (const [label, query] of [
				['f als Array', { 'f[]': imageName }],
				['w als Array', { f: imageName, 'w[]': '10' }],
				['q als Array', { f: imageName, 'q[]': '10' }],
				['fmt als Array', { f: imageName, 'fmt[]': 'png' }]
			]) {
				const response = await request.get(buildUrl('blog/image.php', query), { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				if (response.status() !== 400) problems.push(`image.php ${label}: erwartet 400, erhalten ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`image.php ${label}: PHP error text`);
			}

			for (const query of [
				{ f: imageName, w: '0' },
				{ f: imageName, w: '-1' },
				{ f: imageName, w: '999999999' },
				{ f: imageName, q: '-1' },
				{ f: imageName, q: '101' },
				{ f: imageName, ar: '0:0' },
				{ f: imageName, ar: '-5:2' },
				{ f: imageName, mode: 'invalid' },
				{ f: imageName, fmt: 'evil' }
			]) {
				const response = await request.get(buildUrl('blog/image.php', query), { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				const label = JSON.stringify(query);
				if (response.status() >= 500) problems.push(`image.php ${label}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`image.php ${label}: PHP error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`image.php ${label}: sensitive marker`);
			}

			for (const badFile of ['../index.php', '..\\index.php', 'a/b.jpg', 'foo.jpg\u0000', '.', '..']) {
				const response = await request.get(buildUrl('blog/image.php', { f: badFile }), { failOnStatusCode: false, timeout: 20000 });
				const body = await response.text().catch(() => '');
				if (response.status() === 200) problems.push(`image.php Traversal f=${JSON.stringify(badFile)}: HTTP 200`);
				if (response.status() >= 500) problems.push(`image.php Traversal f=${JSON.stringify(badFile)}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`image.php Traversal f=${JSON.stringify(badFile)}: PHP error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`image.php Traversal f=${JSON.stringify(badFile)}: sensitive marker`);
			}
		}

		expect(problems.slice(0, 60), `Grenzwert-/Typfehler-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('JSON-Endpunkte und kaputte oder übergroße Bodies liefern kontrollierte Antworten', async ({ request }) => {
		test.setTimeout(180000);
		const problems = [];

		const validJsonEndpoints = [
			{ url: 'traindata/index.php?dataset=and', status: 200 },
			{ url: 'blog/search.php?q=zzzznotfound', status: 200 },
			{ url: 'blog/headings.php?lesson=transformer', status: 200 },
			{ url: 'php_files/get_number_of_model_names.php?name=e2e-model', status: 200 },
			{ url: 'api/save_error_log.php', status: 405 },
			{ url: 'blog/feedback_track.php', status: 405 },
			{ url: 'blog/track.php', status: 405 },
			{ url: 'blog/ask.php', status: 405 },
			{ url: 'blog/ask.php?status=zzz', status: 400 }
		];
		for (const item of validJsonEndpoints) {
			const response = await request.get(item.url, { failOnStatusCode: false, timeout: 20000 });
			const body = await response.text().catch(() => '');
			if (response.status() !== item.status) problems.push(`${item.url}: erwartet ${item.status}, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${item.url}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${item.url}: SQL error text`);
			const contentType = String(response.headers()['content-type'] || '').toLowerCase();
			if (!contentType.includes('application/json')) problems.push(`${item.url}: Content-Type nicht application/json`);
			try {
				JSON.parse(body);
			} catch (e) {
				problems.push(`${item.url}: Antwort ist kein gültiges JSON`);
			}
		}

		const jsonPosts = [
			{
				label: 'ask invalid json',
				url: 'blog/ask.php',
				data: '{',
				status: 400,
				error: 'invalid_json'
			},
			{
				label: 'ask non-string question',
				url: 'blog/ask.php',
				data: JSON.stringify({ question: 123 }),
				status: 400,
				error: 'invalid_json'
			},
			{
				label: 'ask question too long',
				url: 'blog/ask.php',
				data: JSON.stringify({ question: 'a'.repeat(2001) }),
				status: 400,
				error: 'question_too_long'
			},
			{
				label: 'ask body too large',
				url: 'blog/ask.php',
				data: 'A'.repeat(33000),
				status: 413,
				error: 'body_too_large'
			},
			{
				label: 'feedback_track invalid json',
				url: 'blog/feedback_track.php',
				data: '{',
				status: 400,
				error: 'invalid_json'
			},
			{
				label: 'feedback_track invalid path',
				url: 'blog/feedback_track.php',
				data: JSON.stringify({ path: '../bad', token: 'a'.repeat(32), reaction: 'helpful' }),
				status: 400,
				error: 'invalid_path'
			},
			{
				label: 'feedback_track invalid token',
				url: 'blog/feedback_track.php',
				data: JSON.stringify({ path: 'index', token: 'a'.repeat(32), reaction: 'helpful' }),
				status: 400,
				error: 'invalid_token'
			}
		];

		for (const item of jsonPosts) {
			const response = await request.post(item.url, {
				headers: { 'Content-Type': 'application/json' },
				data: item.data,
				failOnStatusCode: false,
				timeout: 25000
			});
			const body = await response.text().catch(() => '');
			if (response.status() !== item.status) problems.push(`${item.label}: erwartet ${item.status}, erhalten ${response.status()}`);
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${item.label}: PHP error text`);
			if (SQL_ERROR_PATTERN.test(body)) problems.push(`${item.label}: SQL error text`);
			const contentType = String(response.headers()['content-type'] || '').toLowerCase();
			if (!contentType.includes('application/json')) problems.push(`${item.label}: Content-Type nicht application/json`);
			try {
				const parsed = JSON.parse(body);
				if (item.error && parsed.error !== item.error) problems.push(`${item.label}: falscher Fehlercode ${JSON.stringify(parsed.error)}`);
			} catch (e) {
				problems.push(`${item.label}: Antwort ist kein gültiges JSON`);
			}
		}

		const crossSite = await request.post('blog/feedback_track.php', {
			headers: {
				'Content-Type': 'application/json',
				Origin: 'https://evil.example',
				'Sec-Fetch-Site': 'cross-site'
			},
			data: JSON.stringify({ path: 'index', token: 'a'.repeat(32), reaction: 'helpful' }),
			failOnStatusCode: false
		});
		if (crossSite.status() !== 204) problems.push(`feedback_track cross-site: erwartet 204, erhalten ${crossSite.status()}`);

		const trackInvalid = await request.post('blog/track.php', {
			headers: { 'Content-Type': 'application/json' },
			data: '{',
			failOnStatusCode: false
		});
		if (trackInvalid.status() !== 204) problems.push(`track invalid json: erwartet 204, erhalten ${trackInvalid.status()}`);
		const trackBody = await trackInvalid.text().catch(() => '');
		if (PHP_ERROR_PATTERN.test(trackBody)) problems.push('track invalid json: PHP error text');

		const trackCrossSite = await request.post('blog/track.php', {
			headers: {
				'Content-Type': 'application/json',
				Origin: 'https://evil.example',
				'Sec-Fetch-Site': 'cross-site'
			},
			data: JSON.stringify({ event: 'view', token: 'a'.repeat(32) }),
			failOnStatusCode: false
		});
		if (trackCrossSite.status() !== 204) problems.push(`track cross-site: erwartet 204, erhalten ${trackCrossSite.status()}`);

		expect(problems.slice(0, 50), `JSON-/Body-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('XSS-Payloads werden in HTML-, Attribut-, Skript- und JSON-Kontexten nicht unescaped reflektiert', async ({ request }) => {
		test.setTimeout(240000);
		const marker = `__e2e_deep_xss_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payloads = [
			`<script>window.${marker}=1</script>`,
			`"><img src=x onerror="window.${marker}=2">`,
			`'><svg/onload=window.${marker}=3>`,
			`</textarea><script>window.${marker}=4</script>`,
			`javascript:window.${marker}=5`,
			`"><iframe srcdoc="<script>window.${marker}=6</script>">`,
			`{{7*7}}${7*7}<%=7*7%>`
		];
		const endpoints = [
			'index.php', 'error.php?code=404', 'eoy.php?datum=1', 'stats.php',
			'traindata/index.php?dataset=and', 'php_files/get_number_of_model_names.php',
			'blog/search.php', 'blog/headings.php', 'blog/stats.php',
			'blog/feedback.php?embed=1', 'blog/questions.php'
		];
		const params = [
			'q', 'search', 'query', 'path', 'lesson', 'lang', 'datum', 'height',
			'name', 'file', 'f', 'view', 'tab', 'code', 'dataset', 'url',
			'redirect', 'next', 'return', 'embed', 'comment', 'message', 'reaction', 'status'
		];
		const problems = [];

		for (const endpoint of endpoints) {
			for (const payload of payloads) {
				const target = new URL(endpoint, BASE_URL);
				for (const param of params) target.searchParams.set(param, payload);
				const response = await request.get(target.toString(), { failOnStatusCode: false, timeout: 25000 });
				const body = await response.text().catch(() => '');
				const status = response.status();
				const contentType = String(response.headers()['content-type'] || '').toLowerCase();
				if (status >= 500) problems.push(`${endpoint}: HTTP ${status}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${endpoint}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${endpoint}: sensitive marker`);

				if (contentType.includes('text/html')) {
					for (const raw of [
						`<script>window.${marker}`,
						`<img src=x onerror="window.${marker}`,
						`<svg/onload=window.${marker}`,
						`<iframe srcdoc=`,
						`</textarea><script>`
					]) {
						if (body.includes(raw)) problems.push(`${endpoint}: unescaped XSS-Muster ${raw}`);
					}
					const attrPayload = /(?:href|src|action)\s*=\s*["'][^"']*javascript:window\./i;
					if (attrPayload.test(body) && body.includes(marker)) {
						problems.push(`${endpoint}: javascript:-URL in HTML-Attribut reflektiert`);
					}
				}
				if (contentType.includes('application/json') && body.length > 0) {
					try {
						JSON.parse(body);
					} catch (e) {
						problems.push(`${endpoint}: JSON-Endpunkt liefert kaputtes JSON`);
					}
				}
			}
		}

		expect(problems.slice(0, 50), `XSS-Reflexionsprobleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
