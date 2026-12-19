const fs = require('fs');
const { test, expect } = require('../../fixtures');
const { assertNoPhpText } = require('../../helpers');

const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', '<?php', 'LOCAL_PORT'];

function assertNoSensitiveLeak(body, context) {
	assertNoPhpText(body, context);
	for (const marker of SENSITIVE_MARKERS) {
		expect(body, `${context} darf "${marker}" nicht enthalten`).not.toContain(marker);
	}
}

test.describe('Sicherheits-Härtung: Exposure, Header, Typfehler und Nebenwirkungen', () => {
	test('sensible Dateien, Verzeichnislisten, Traversal und Sicherheitsheader sind dicht', async ({ request }) => {
		const protectedPaths = [
			{ path: '.env', marker: 'LOCAL_PORT' },
			{ path: 'Dockerfile', marker: 'FROM php:apache' },
			{ path: 'docker-compose.yml', marker: 'services:' },
			{ path: '.dockerignore', marker: '.git' },
			{ path: '.git/HEAD', marker: 'ref:' },
			{ path: '.github/workflows/main.yml', marker: 'name: CI' },
			{ path: 'tests/e2e/fixtures.js', marker: 'e2eOverlayInit' },
			{ path: 'e2e-artifacts/progress.json', marker: '"total"' }
		];
		for (const item of protectedPaths) {
			const response = await request.get(item.path, { failOnStatusCode: false });
			expect(response.status(), `${item.path} darf nicht erreichbar sein`).not.toBe(200);
			expect(response.status(), `${item.path} darf keinen Serverfehler werfen`).toBeLessThan(500);
			const body = await response.text().catch(() => '');
			assertNoPhpText(body, item.path);
			expect(body, `${item.path} darf "${item.marker}" nicht leaken`).not.toContain(item.marker);
		}

		for (const directory of ['libs/', '_gui/', 'traindata/signs/', 'tests/', 'e2e-artifacts/']) {
			const response = await request.get(directory, { failOnStatusCode: false });
			expect(response.status(), `${directory} darf kein Directory-Listing liefern`).not.toBe(200);
			expect(response.status(), `${directory} Status`).toBeLessThan(500);
			const body = await response.text().catch(() => '');
			assertNoPhpText(body, directory);
			expect(body, `${directory} darf keine Index-Liste zeigen`).not.toMatch(/Index of \//i);
		}

		for (const path of [
			'../../../../etc/passwd',
			'/%2e%2e/%2e%2e/etc/passwd',
			'/libs/..%2f..%2f.env',
			'/traindata/..%2f..%2f.env'
		]) {
			const response = await request.get(path, { failOnStatusCode: false });
			expect(response.status(), `${path} Status`).toBeLessThan(500);
			const body = await response.text().catch(() => '');
			assertNoSensitiveLeak(body, path);
		}

		const index = await request.get('index.php');
		const indexHeaders = index.headers();
		expect(index.headers()['cross-origin-opener-policy']).toBe('same-origin');
		expect(index.headers()['cross-origin-embedder-policy']).toBe('require-corp');
		expect(indexHeaders['x-content-type-options']).toBe('nosniff');
		expect(indexHeaders['referrer-policy']).toBe('strict-origin-when-cross-origin');

		const api = await request.get('api/save_error_log.php');
		expect(api.headers()['x-content-type-options']).toBe('nosniff');
		expect(api.headers()['content-type'] || '').toContain('application/json');

		for (const endpoint of ['index.php', 'stats.php', 'traindata/index.php?dataset=and', 'eoy.php', 'api/save_error_log.php']) {
			const response = await request.get(endpoint, { failOnStatusCode: false });
			const allowOrigin = response.headers()['access-control-allow-origin'];
			expect(allowOrigin, `${endpoint} darf kein Wildcard-CORS senden`).not.toBe('*');
		}
	});

	test('stats.php maskiert geloggte Referrer und verhindert gespeichertes XSS', async ({ request }) => {
		const marker = `asanai-ref-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const payload = `https://evil.example/"></pre><script>window.__stats_xss=1</script><!--${marker}-->`;

		const boot = await request.get('index.php', {
			headers: { Referer: payload }
		});
		expect(boot.status()).toBe(200);

		const response = await request.get('stats.php');
		expect(response.status()).toBe(200);
		const body = await response.text();
		assertNoPhpText(body, 'stats.php mit Referrer-XSS');
		expect(body).toContain(marker);
		expect(body).not.toContain('window.__stats_xss=1</script>');
		expect(body).not.toContain('</pre><script');
		expect(body).toContain('&lt;script&gt;window.__stats_xss=1&lt;/script&gt;');
		expect(body).not.toContain('/var/log/asanai_');
	});

	test('Array-, Typ- und Größenfehler werden über alle Endpunkte abgefangen', async ({ request }) => {
		const cases = [
			'traindata/index.php',
			'traindata/index.php?dataset[]=signs',
			'traindata/index.php?dataset=signs&max_number_of_files_per_category[]=2',
			'traindata/index.php?dataset=signs&examples[]=1',
			'traindata/zip.php',
			'traindata/zip.php?dataset[]=and',
			'traindata/zip.php?dataset=and%00',
			'traindata/zip.php?dataset=../etc',
			'traindata/zip.php?dataset=$(id)',
			'traindata/zip.php?dataset=and%3Bid',
			'error.php?code[]=404',
			'error.php?code=abc',
			'error.php?code=-1',
			'error.php?code=9999',
			'error.php?code=1e3',
			'eoy.php?datum[]=1&lang[]=de',
			'eoy.php?datum=999999999999999999999999999999',
			'eoy.php?height[]=100&datum=1',
			'php_files/get_number_of_model_names.php?name[]=x',
			'php_files/get_number_of_model_names.php?name=' + encodeURIComponent('x'.repeat(500)),
			'php_files/current_status.php?hash=' + 'a'.repeat(32) + '&slurm_id=123',
			'php_files/current_status.php?hash=../../../etc&slurm_id=123'
		];
		for (const path of cases) {
			const response = await request.get(path, { failOnStatusCode: false });
			expect(response.status(), `${path} Status`).toBeLessThan(500);
			const body = await response.text().catch(() => '');
			assertNoSensitiveLeak(body, path);
		}

		const invalidCode = await request.get('error.php?code[]=404', { failOnStatusCode: false });
		expect(invalidCode.status()).toBe(400);

		const invalidDataset = await request.get('traindata/index.php?dataset[]=signs', { failOnStatusCode: false });
		expect(invalidDataset.status()).toBe(200);
		const invalidDatasetBody = await invalidDataset.json();
		expect(invalidDatasetBody.error).toBe('Invalid Dataset');

		const modelName = await request.get('php_files/get_number_of_model_names.php?name=e2e-model');
		expect(modelName.status()).toBe(200);
		expect(await modelName.json()).toEqual({ number: 0 });

		const currentStatus = await request.get('php_files/current_status.php?hash=' + 'b'.repeat(32) + '&slurm_id=123');
		expect(currentStatus.status()).toBe(200);
		const currentJson = await currentStatus.json();
		expect(Array.isArray(currentJson.errors)).toBe(true);
	});

	test('traindata/zip.php erlaubt nur bekannte Datasets, blockiert Methoden und räumt Temp-Dateien auf', async ({ request }) => {
		const before = new Set(fs.readdirSync('/tmp').filter((name) => name.endsWith('.zip')));
		const zip = await request.get('traindata/zip.php?dataset=xor');
		expect(zip.status()).toBe(200);
		expect((zip.headers()['content-type'] || '')).toContain('application/zip');
		expect((zip.headers()['content-disposition'] || '')).toContain('xor.zip');
		const bytes = await zip.body();
		expect(bytes.subarray(0, 2).toString()).toBe('PK');
		const after = fs.readdirSync('/tmp').filter((name) => name.endsWith('.zip') && !before.has(name));
		expect(after, 'zip.php muss seine Temp-Datei löschen').toEqual([]);

		for (const dataset of [
			'../etc',
			'and;id',
			'$(id)',
			'and&&id',
			'`id`',
			'AND',
			'signs/../and',
			'and%00',
			''
		]) {
			const response = await request.get(`traindata/zip.php?dataset=${encodeURIComponent(dataset)}`, { failOnStatusCode: false });
			expect(response.status(), `zip dataset=${dataset}`).toBeLessThan(500);
			const body = await response.text();
			assertNoPhpText(body, `zip dataset=${dataset}`);
			expect(body).toContain('Could not find the specified project');
			expect(body).not.toContain('root:x:0:0');
			expect(body).not.toContain('uid=');
		}

		for (const method of ['OPTIONS', 'PUT', 'DELETE', 'PATCH']) {
			const response = await request.fetch('traindata/zip.php?dataset=and', { method, failOnStatusCode: false });
			expect(response.status(), `${method} auf zip.php`).toBe(405);
			expect(await response.text()).toContain('Method Not Allowed');
		}
	});

	test('save_error_log.php lehnt Nullbytes, Attribut- und Tag-Varianten ab und bleibt JSON', async ({ request }) => {
		const nullByte = await request.post('api/save_error_log.php', {
			form: { html_code: '<pre>a\u0000b</pre>' }
		});
		expect(nullByte.status()).toBe(400);
		const nullBody = await nullByte.json();
		expect(nullBody.error).toMatch(/Invalid html_code/i);

		const payloads = [
			'<pre onclick="alert(1)">x</pre>',
			'<img src=x onerror=alert(1)>',
			'<svg/onload=alert(1)>',
			'<svg><script>alert(1)</script></svg>',
			'<math><mtext><img src=x onerror=alert(1)></mtext></math>',
			'<style>body{background:url(javascript:alert(1))}</style>',
			'<iframe srcdoc="<script>alert(1)</script>"></iframe>',
			'<pre><script>alert(1)</script></pre>',
			'<!DOCTYPE html><pre>x</pre>',
			'<?php echo 1; ?>',
			'<a href="javascript:alert(1)">x</a>',
			'<pre><a href="x">y</a></pre>',
			'<pre><object data="javascript:alert(1)"></object></pre>',
			'<pre><input autofocus onfocus="alert(1)"></pre>'
		];
		for (const payload of payloads) {
			const response = await request.post('api/save_error_log.php', { form: { html_code: payload } });
			expect(response.status(), payload).toBeLessThan(500);
			expect(response.headers()['content-type'] || '', payload).toContain('application/json');
			const body = await response.text();
			assertNoPhpText(body, `save_error_log ${payload.slice(0, 30)}`);
			const parsed = JSON.parse(body);
			expect(parsed.status, payload).toBe('error');
			expect(parsed.errors.join(' '), payload).toMatch(/unallowed_tags/i);
		}
	});

	test('Service Worker schließt interne und sensible Pfade vom Cache aus', async ({ request }) => {
		const response = await request.get('sw.js');
		expect(response.status()).toBe(200);
		const source = await response.text();
		for (const prefix of ['api/', 'rag/', 'stats', 'feedback', 'questions', 'debuglogs', 'tests', 'e2e-artifacts', '.git', '.env', 'blog']) {
			expect(source, `DENY_PREFIXES muss "${prefix}" enthalten`).toContain(`"${prefix}"`);
		}
	});
});
