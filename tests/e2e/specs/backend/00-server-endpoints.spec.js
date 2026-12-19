const { test, expect } = require('../../fixtures');
const { assertNoPhpText } = require('../../helpers');

test.describe('Server: öffentliche Endpunkte und statische Artefakte', () => {
	test('index.php liefert die App-Shell mit COOP/COEP und ohne PHP-Fehler', async ({ request }) => {
		const response = await request.get('index.php');
		expect(response.status()).toBe(200);
		const headers = response.headers();
		expect(headers['content-type'] || '').toContain('text/html');
		expect(headers['cross-origin-opener-policy']).toBe('same-origin');
		expect(headers['cross-origin-embedder-policy']).toBe('require-corp');
		const body = await response.text();
		assertNoPhpText(body, 'index.php');
		expect(body).toContain('<title>asanAI</title>');
		expect(body).toContain('id="mainsite"');
		expect(body).toContain('id="dataset"');
		expect(body).toContain('id="ribbon"');
	});

	test('PWA-Artefakte und statische Seiten sind erreichbar', async ({ request }) => {
		const manifestResponse = await request.get('manifest.json');
		expect(manifestResponse.status()).toBe(200);
		const manifest = await manifestResponse.json();
		expect(manifest.name).toContain('asanAI');
		expect(manifest.start_url).toBe('./');
		expect(manifest.scope).toBe('./');
		const iconSizes = (manifest.icons || []).map((icon) => parseInt(String(icon.sizes || '0').split('x')[0], 10));
		expect(iconSizes.some((size) => size >= 192)).toBe(true);

		const serviceWorkerResponse = await request.get('sw.js');
		expect(serviceWorkerResponse.status()).toBe(200);
		const serviceWorker = await serviceWorkerResponse.text();
		assertNoPhpText(serviceWorker, 'sw.js');
		expect(serviceWorker).toContain('addEventListener("install"');
		expect(serviceWorker).toContain('addEventListener("fetch"');
		expect(serviceWorker).toContain('DENY_PREFIXES');

		const offlineResponse = await request.get('offline.html');
		expect(offlineResponse.status()).toBe(200);
		expect(await offlineResponse.text()).toContain('You are offline');

		for (const page of ['class_test.html', 'loss_landscape.html', 'manual.html']) {
			const response = await request.get(page);
			expect(response.status(), `${page} sollte erreichbar sein`).toBe(200);
			assertNoPhpText(await response.text(), page);
		}

		const missing = await request.get('does-not-exist-e2e-route');
		expect(missing.status()).toBe(404);
		const missingText = await missing.text();
		assertNoPhpText(missingText, '404 error page');
		expect(missingText).toMatch(/Page Not Found|Unexpected Error/);
	});

	test('error.php liefert alle unterstützten Fehlercodes sauber', async ({ request }) => {
		const expectedTitles = {
			400: 'Bad Request',
			401: 'Unauthorized',
			403: 'Forbidden',
			404: 'Page Not Found',
			500: 'Internal Server Error',
			502: 'Bad Gateway',
			503: 'Service Unavailable',
			504: 'Gateway Timeout'
		};
		for (const [code, title] of Object.entries(expectedTitles)) {
			const response = await request.get(`error.php?code=${code}`, { failOnStatusCode: false });
			expect(response.status(), `HTTP-Status für code=${code}`).toBe(Number(code));
			const body = await response.text();
			assertNoPhpText(body, `error.php?code=${code}`);
			expect(body).toContain(title);
			expect(body).toContain(`>${code}<`);
		}
	});

	test('eoy.php validiert Datum und Sprache ohne PHP-Fehler', async ({ request }) => {
		const beforeStart = await request.get('eoy.php?datum=0&lang=de');
		expect(beforeStart.status()).toBe(200);
		const beforeText = await beforeStart.text();
		assertNoPhpText(beforeText, 'eoy.php?datum=0');
		expect(beforeText).toContain('asanAI');
		expect(beforeText).toContain('Noch kein Kapitel frei');

		const afterStart = await request.get('eoy.php?datum=32&lang=en');
		expect(afterStart.status()).toBe(200);
		const afterText = await afterStart.text();
		assertNoPhpText(afterText, 'eoy.php?datum=32');
		expect(afterText).toContain('lang="en"');

		const invalidDate = await request.get('eoy.php?datum=not-a-date&lang=xx');
		expect(invalidDate.status()).toBe(200);
		const invalidText = await invalidDate.text();
		assertNoPhpText(invalidText, 'eoy.php?datum=not-a-date');
	});

	test('traindata/index.php liefert JSON-Listings und blockiert ungültige Datasets', async ({ request }) => {
		const valid = await request.get('traindata/index.php?dataset=signs&max_number_of_files_per_category=2');
		expect(valid.status()).toBe(200);
		expect(valid.headers()['content-type'] || '').toContain('application/json');
		const validBody = await valid.text();
		assertNoPhpText(validBody, 'traindata/index.php signs');
		const listing = JSON.parse(validBody);
		expect(Array.isArray(listing.mandatory)).toBe(true);
		expect(listing.mandatory.length).toBeGreaterThan(0);
		expect(listing.mandatory.length).toBeLessThanOrEqual(2);
		expect(listing.example).toBeUndefined();

		const withExamples = await request.get('traindata/index.php?dataset=signs&examples=1&max_number_of_files_per_category=2');
		expect(withExamples.status()).toBe(200);
		const examplesBody = await withExamples.text();
		assertNoPhpText(examplesBody, 'traindata/index.php signs examples=1');
		const examplesListing = JSON.parse(examplesBody);
		expect(Array.isArray(examplesListing.example)).toBe(true);
		expect(examplesListing.example.length).toBeGreaterThan(0);
		expect(examplesListing.example.length).toBeLessThanOrEqual(2);

		for (const dataset of ['../etc', '..%2Fetc', 'foo-bar', 'and/xor', '', 'nichtvorhanden']) {
			const response = await request.get(`traindata/index.php?dataset=${encodeURIComponent(dataset)}`);
			expect(response.status(), `dataset=${dataset}`).toBeLessThan(500);
			const body = await response.text();
			assertNoPhpText(body, `traindata/index.php dataset=${dataset}`);
			expect(body).not.toContain('root:x:0:0');
			expect(body).not.toContain('<?php');
			const parsed = JSON.parse(body);
			expect(parsed.error === 'Invalid Dataset' || typeof parsed === 'object').toBe(true);
		}
	});

	test('traindata/zip.php liefert nur erlaubte Datasets und blockiert Traversal', async ({ request }) => {
		const zip = await request.get('traindata/zip.php?dataset=and');
		expect(zip.status()).toBe(200);
		expect((zip.headers()['content-type'] || '')).toContain('application/zip');
		expect((zip.headers()['content-disposition'] || '')).toContain('and.zip');
		const zipBytes = await zip.body();
		expect(zipBytes.subarray(0, 2).toString()).toBe('PK');

		for (const dataset of ['../etc', 'and;id', 'AND', '']) {
			const response = await request.get(`traindata/zip.php?dataset=${encodeURIComponent(dataset)}`);
			expect(response.status(), `zip dataset=${dataset}`).toBeLessThan(500);
			const body = await response.text();
			assertNoPhpText(body, `traindata/zip.php dataset=${dataset}`);
			expect(body).toContain('Could not find the specified project');
			expect(body).not.toContain('root:x:0:0');
		}
	});
});
