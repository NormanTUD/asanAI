const { test, expect } = require('../../fixtures');
const { assertNoPhpText } = require('../../helpers');

const PAYLOADS = [
	"' OR '1'='1",
	"x'); DROP TABLE users; --",
	'<script>window.__xss=1</script>',
	'"><img src=x onerror="window.__xss=1">',
	'../../../../etc/passwd',
	'/etc/passwd',
	'..%2f..%2f..%2fetc%2fpasswd',
	'${7*7}',
	'{{7*7}}',
	'A'.repeat(4096)
];

const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', '<?php'];

function assertSafeResponseBody(body, context) {
	assertNoPhpText(body, context);
	for (const marker of SENSITIVE_MARKERS) {
		expect(body, `${context} darf "${marker}" nicht leaken`).not.toContain(marker);
	}
}

test.describe('Injektionen, Sonderzeichen und Malformed Inputs', () => {
	test('Parameter-Fuzz über öffentliche Endpunkte erzeugt keine Serverfehler oder Leaks', async ({ request }) => {
		test.setTimeout(180000);
		const endpoints = [
			(path) => `index.php?architecture=${path}&epochs=${path}&imgcat=${path}&valsplit=${path}&data_source=${path}`,
			(path) => `error.php?code=${path}`,
			(path) => `eoy.php?datum=${path}&lang=${path}`,
			(path) => `traindata/index.php?dataset=${path}&max_number_of_files_per_category=${path}`,
			(path) => `traindata/zip.php?dataset=${path}`,
			(path) => `stats.php?q=${path}`,
			(path) => `api/save_error_log.php?html_code=${path}`
		];

		let requests = 0;
		for (const endpoint of endpoints) {
			for (const payload of PAYLOADS) {
				const url = endpoint(encodeURIComponent(payload));
				const response = await request.get(url, { failOnStatusCode: false });
				requests++;
				expect(response.status(), `${url} Status`).toBeLessThan(500);
				const body = await response.text().catch(() => '');
				assertSafeResponseBody(body, url);
			}
		}
		expect(requests).toBeGreaterThan(50);
	});

	test('HTTP-Methodenmatrix auf Endpunkten bleibt kontrolliert', async ({ request }) => {
		const endpoints = ['index.php', 'error.php?code=404', 'traindata/index.php?dataset=and_xor', 'api/save_error_log.php'];
		const methods = ['HEAD', 'OPTIONS', 'PUT', 'DELETE', 'PATCH'];
		for (const endpoint of endpoints) {
			for (const method of methods) {
				const response = await request.fetch(endpoint, { method, failOnStatusCode: false });
				expect(response.status(), `${method} ${endpoint}`).toBeLessThan(500);
				if (method !== 'HEAD') {
					const body = await response.text().catch(() => '');
					assertNoPhpText(body, `${method} ${endpoint}`);
				}
			}
		}
	});

	test('XSS-Payloads in URL-Parametern werden im Browser nicht ausgeführt', async ({ page }) => {
		test.setTimeout(240000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const payloads = [
			'<script>window.__xss=1</script>',
			'"><img src=x onerror="window.__xss=1">',
			'javascript:window.__xss=1'
		];
		const parameters = ['architecture', 'data_source', 'epochs'];

		for (const parameter of parameters) {
			for (const payload of payloads) {
				const url = `index.php?${encodeURIComponent(parameter)}=${encodeURIComponent(payload)}`;
				await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
				await page.waitForTimeout(500);
				const result = await page.evaluate(() => ({
					flag: !!window.__xss,
					scriptInjected: Array.from(document.querySelectorAll('script')).some((script) => (script.textContent || '').includes('window.__xss=1')),
					injectedImage: document.querySelectorAll('img[src="x"], svg[onload]').length
				}));
				expect(result.flag, `${parameter} mit ${payload}`).toBe(false);
				expect(result.scriptInjected, `${parameter} mit ${payload}`).toBe(false);
				expect(result.injectedImage, `${parameter} mit ${payload}`).toBe(0);
			}
		}
	});
});
