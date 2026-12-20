const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { assertNoPhpText, debugLogDir, listDebugLogFiles, cleanupDebugLogFiles, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const ENDPOINT = 'api/save_error_log.php';

test.describe('API: save_error_log.php Sicherheit und Robustheit', () => {
	test('Methoden und fehlende oder falsch typisierte Parameter werden abgelehnt', async ({ request }) => {
		const getResponse = await request.get(ENDPOINT);
		expect(getResponse.status()).toBe(405);
		expect(getResponse.headers()['content-type'] || '').toContain('application/json');
		const getBody = await getResponse.json();
		expect(getBody.error).toMatch(/Request must be POST/i);

		const putResponse = await request.put(ENDPOINT, { form: { html_code: '<pre>test</pre>' } });
		expect(putResponse.status()).toBe(405);

		const missingResponse = await request.post(ENDPOINT, { form: {} });
		expect(missingResponse.status()).toBe(400);
		const missingBody = await missingResponse.json();
		expect(missingBody.error).toMatch(/Missing parameter/i);

		for (const value of ['', '   ']) {
			const emptyResponse = await request.post(ENDPOINT, { form: { html_code: value } });
			expect(emptyResponse.status()).toBe(400);
			const emptyBody = await emptyResponse.json();
			expect(emptyBody.error).toMatch(/Invalid html_code/i);
		}

		const arrayResponse = await request.post(ENDPOINT, {
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			data: 'html_code%5B%5D=evil'
		});
		expect(arrayResponse.status()).toBe(400);
		const arrayBody = await arrayResponse.json();
		expect(arrayBody.error).toMatch(/Invalid html_code/i);
	});

	test('HTML-Whitelist lehnt Skripte, Attribute, fremde Tags und Übergröße ab', async ({ request }) => {
		const before = listDebugLogFiles();

		const invalidPayloads = [
			'<script>alert(1)</script>',
			'<div>block</div>',
			'<img src=x onerror=alert(1)>',
			'<a href="javascript:alert(1)">x</a>',
			'<iframe src="https://example.invalid"></iframe>'
		];

		for (const payload of invalidPayloads) {
			const response = await request.post(ENDPOINT, { form: { html_code: payload } });
			expect(response.status(), payload).toBeLessThan(500);
			const text = await response.text();
			assertNoPhpText(text, ENDPOINT);
			const parsed = JSON.parse(text);
			expect(parsed.status, payload).toBe('error');
			expect(Array.isArray(parsed.errors), payload).toBe(true);
			expect(parsed.errors.join(' '), payload).toMatch(/unallowed_tags/i);
		}

		const oversized = '<pre>' + 'a'.repeat(1024 * 1024 + 32) + '</pre>';
		const oversizedResponse = await request.post(ENDPOINT, { form: { html_code: oversized } });
		expect(oversizedResponse.status()).toBeLessThan(500);
		const oversizedText = await oversizedResponse.text();
		assertNoPhpText(oversizedText, ENDPOINT + ' oversized');
		const oversizedParsed = JSON.parse(oversizedText);
		expect(oversizedParsed.status).toBe('error');
		expect(oversizedParsed.errors.join(' ')).toMatch(/Content too large/i);

		expect(listDebugLogFiles()).toEqual(before);
	});

	test('gültige erlaubte Berichte werden als Klartext-.txt gespeichert', async ({ request }) => {
		const directory = debugLogDir();
		const directoryVisible = fs.existsSync(directory);
		const before = listDebugLogFiles();
		const marker = `asanai-e2e-report-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const payload = `<pre>${marker} &lt;script&gt;alert(1)&lt;/script&gt;</pre>`;

		try {
			const response = await request.post(ENDPOINT, { form: { html_code: payload } });
			expect(response.status()).toBe(200);
			const text = await response.text();
			assertNoPhpText(text, ENDPOINT + ' valid');
			const parsed = JSON.parse(text);
			expect(parsed.status).toBe('success');
			expect(parsed.message).toMatch(/saved successfully/i);

			if (!directoryVisible) return;

			const created = listDebugLogFiles().filter((name) => !before.includes(name));
			let reportName = null;
			for (const name of created) {
				const content = fs.readFileSync(path.join(directory, name), 'utf8');
				if (content.includes(marker)) {
					reportName = name;
					break;
				}
			}
			expect(reportName, 'Neue Report-Datei fehlt im debuglogs-Verzeichnis').toBeTruthy();
			expect(reportName).toMatch(/^[a-f0-9]+\.txt$/);
			const stored = fs.readFileSync(path.join(directory, reportName), 'utf8');
			expect(stored).toBe(payload);

			const fetched = await request.get(`debuglogs/${encodeURIComponent(reportName)}`);
			expect(fetched.status()).toBe(200);
			expect(fetched.headers()['content-type'] || '').toContain('text/plain');
			expect(await fetched.text()).toContain(marker);
		} finally {
			cleanupDebugLogFiles(before);
		}
	});

	test('Parallele gültige Fehlerberichte erhalten eindeutige Dateinamen und exakte Inhalte', async ({ request }) => {
		test.setTimeout(180000);
		const directory = debugLogDir();
		const directoryVisible = fs.existsSync(directory);
		const before = listDebugLogFiles();
		const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const pairs = Array.from({ length: 40 }, (_, index) => {
			const marker = `e2e-parallel-${stamp}-${index}`;
			return { marker, payload: `<pre>${marker} &lt;b&gt;ok&lt;/b&gt;</pre>` };
		});
		try {
			const responses = await Promise.all(pairs.map(({ payload }) => (
				request.post(ENDPOINT, { form: { html_code: payload }, failOnStatusCode: false, timeout: 30000 })
			)));
			const problems = [];
			for (let index = 0; index < responses.length; index++) {
				const response = responses[index];
				const body = await response.text().catch(() => '');
				if (response.status() !== 200) problems.push(`Report ${index}: HTTP ${response.status()}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`Report ${index}: PHP error text`);
				if (!String(response.headers()['content-type'] || '').toLowerCase().includes('application/json')) {
					problems.push(`Report ${index}: Content-Type nicht JSON`);
				}
				try {
					const parsed = JSON.parse(body);
					if (parsed.status !== 'success') problems.push(`Report ${index}: ${JSON.stringify(parsed)}`);
				} catch (e) {
					problems.push(`Report ${index}: ungültiges JSON`);
				}
			}
			if (directoryVisible) {
				const created = listDebugLogFiles().filter((name) => !before.includes(name));
				if (created.length < pairs.length) problems.push(`Nur ${created.length}/${pairs.length} eindeutige Dateien angelegt`);
				const usedNames = new Set();
				for (const { marker, payload } of pairs) {
					const match = created.find((name) => {
						try { return fs.readFileSync(path.join(directory, name), 'utf8') === payload; } catch (e) { return false; }
					});
					if (!match) {
						problems.push(`Marker ${marker} fehlt oder hat falschen Inhalt`);
						continue;
					}
					if (!/^[a-f0-9]{32,64}\.txt$/.test(match)) problems.push(`Ungültiger Dateiname: ${match}`);
					if (usedNames.has(match)) problems.push(`Dateiname doppelt verwendet: ${match}`);
					usedNames.add(match);
				}
				if (usedNames.size !== pairs.length) problems.push(`Nur ${usedNames.size}/${pairs.length} Dateien den Markern zugeordnet`);
			}
			expect(problems.slice(0, 40), `Parallele Fehlerberichte:\n${problems.join('\n')}`).toEqual([]);
		} finally {
			cleanupDebugLogFiles(before);
		}
	});

	test('Ungültige, fremde und übergroße Fehlerberichte hinterlassen keine Dateien oder Teilreste', async ({ request }) => {
		test.setTimeout(180000);
		const before = listDebugLogFiles();
		const cases = [
			{ label: 'fremdes Tag', payload: '<pre><script>alert(1)</script></pre>', status: 200, error: /unallowed_tags/i },
			{ label: 'Attribut', payload: '<pre onclick="alert(1)">x</pre>', status: 200, error: /unallowed_tags/i },
			{ label: 'Nullbyte', payload: '<pre>a\u0000b</pre>', status: 400, error: /Invalid html_code/i },
			{ label: 'Übergröße', payload: '<pre>' + 'x'.repeat(1024 * 1024 + 32) + '</pre>', status: 200, error: /Content too large/i }
		];
		try {
			for (const item of cases) {
				const response = await request.post(ENDPOINT, {
					form: { html_code: item.payload },
					failOnStatusCode: false,
					timeout: 30000
				});
				const body = await response.text().catch(() => '');
				expect(response.status(), item.label).toBe(item.status);
				expect(response.headers()['content-type'] || '', item.label).toContain('application/json');
				expect(PHP_ERROR_PATTERN.test(body), item.label).toBe(false);
				const parsed = JSON.parse(body);
				if (item.status === 400) {
					expect(parsed.error, item.label).toMatch(item.error);
				} else {
					expect(parsed.status, item.label).toBe('error');
					expect(parsed.errors.join(' '), item.label).toMatch(item.error);
				}
				expect(listDebugLogFiles(), `${item.label} darf keine Logdatei hinterlassen`).toEqual(before);
			}
		} finally {
			cleanupDebugLogFiles(before);
		}
	});

	test('Gespeicherte Fehlerberichte werden text/plain ausgeliefert und Log-Pfade bleiben geschützt', async ({ request }) => {
		test.setTimeout(120000);
		const directory = debugLogDir();
		const directoryVisible = fs.existsSync(directory);
		const before = listDebugLogFiles();
		const marker = `e2e-log-serve-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const payload = `<pre>${marker} &lt;img src=x onerror=alert(1)&gt;</pre>`;
		try {
			const response = await request.post(ENDPOINT, { form: { html_code: payload }, failOnStatusCode: false });
			expect(response.status()).toBe(200);
			const parsed = JSON.parse(await response.text());
			expect(parsed.status).toBe('success');
			if (!directoryVisible) return;

			const created = listDebugLogFiles().filter((name) => !before.includes(name));
			const reportName = created.find((name) => {
				try { return fs.readFileSync(path.join(directory, name), 'utf8') === payload; } catch (e) { return false; }
			});
			expect(reportName, 'Gespeicherter Fehlerbericht fehlt').toBeTruthy();

			const fetched = await request.get(`debuglogs/${encodeURIComponent(reportName)}`, { failOnStatusCode: false });
			expect(fetched.status()).toBe(200);
			expect(String(fetched.headers()['content-type'] || '').toLowerCase()).toContain('text/plain');
			expect(String(fetched.headers()['x-content-type-options'] || '').toLowerCase()).toContain('nosniff');
			expect(fetched.headers()['x-powered-by']).toBeUndefined();
			const fetchedBody = await fetched.text();
			expect(fetchedBody).toBe(payload);
			expect(fetchedBody).not.toContain('<img src=x');
			expect(PHP_ERROR_PATTERN.test(fetchedBody)).toBe(false);

			for (const path of ['debuglogs/.htaccess', 'debuglogs/..%2f.env', 'debuglogs/%2e%2e/.env', 'debuglogs/']) {
				const blocked = await request.get(path, { failOnStatusCode: false });
				const blockedBody = await blocked.text().catch(() => '');
				expect(blocked.status(), path).not.toBe(200);
				expect(blocked.status(), path).toBeLessThan(500);
				expect(blockedBody, path).not.toContain(marker);
				expect(PHP_ERROR_PATTERN.test(blockedBody), path).toBe(false);
			}
		} finally {
			cleanupDebugLogFiles(before);
		}
	});

	test('Dateinamengenerierung bleibt kollisionssicher und auf 100 Versuche begrenzt', async () => {
		const source = fs.readFileSync(path.join(PROJECT_ROOT, 'api/save_error_log.php'), 'utf8');
		const problems = [];
		if (!/for\s*\(\s*\$attempt\s*=\s*0;\s*\$attempt\s*<\s*100;\s*\$attempt\+\+\s*\)/.test(source)) {
			problems.push('Retry-Schleife mit maximal 100 Versuchen fehlt');
		}
		for (const fragment of [
			"bin2hex(random_bytes(16)) . '.txt'",
			'file_exists($candidate_path)',
			"fopen($candidate_path, 'xb')",
			'@unlink($candidate_path)'
		]) {
			if (!source.includes(fragment)) problems.push(`Schutzregel fehlt: ${fragment}`);
		}
		if (source.includes("uniqid() . '.txt'")) problems.push('Kollisionsanfälliges uniqid() als Dateiname');
		expect(problems, `Dateinamen-Schutzprobleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
