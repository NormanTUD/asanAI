const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { assertNoPhpText, debugLogDir, listDebugLogFiles, cleanupDebugLogFiles } = require('../../helpers');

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
});
