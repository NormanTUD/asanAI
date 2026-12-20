const { test, expect } = require('../../fixtures');
const { assertNoPhpText } = require('../../helpers');

test.describe('HTTP-Sicherheit, Exposure und Server-Helfer', () => {
	test('kritische Projektdateien und Skripte sind nicht abrufbar', async ({ request }) => {
		const protectedPaths = [
			'.git/config',
			'.git/HEAD',
			'docker.sh',
			'install.sh',
			'static_code_analysis.sh',
			'.htaccess'
		];
		for (const protectedPath of protectedPaths) {
			const response = await request.get(protectedPath, { failOnStatusCode: false });
			const body = await response.text().catch(() => '');
			expect(response.status(), `${protectedPath} darf nicht ausgeliefert werden`).not.toBe(200);
			expect(body).not.toContain('[core]');
			expect(body).not.toContain('ref: refs/');
			expect(body).not.toContain('#!/bin/bash');
			expect(body).not.toContain('RewriteEngine');
		}
	});

	test('PHP-Quellcode wird ausgeführt und nicht als Klartext ausgeliefert', async ({ request }) => {
		for (const path of ['index.php', 'functions.php', 'api/save_error_log.php']) {
			const response = await request.get(path, { failOnStatusCode: false });
			expect(response.status()).toBeLessThan(500);
			const body = await response.text();
			assertNoPhpText(body, path);
			expect(body, `${path} darf keinen PHP-Quelltext leaken`).not.toContain('<?php');
			expect(body).not.toContain('function checkElementsInAllowedTypes');
			expect(body).not.toContain('function _js');
		}
	});

	test('error.php und eoy.php reflektieren Angriffsparameter nicht unescaped', async ({ request }) => {
		const payload = '<script>window.__xss=1</script>';
		const errorResponse = await request.get(`error.php?code=${encodeURIComponent('404' + payload)}`, { failOnStatusCode: false });
		expect(errorResponse.status()).toBe(404);
		const errorBody = await errorResponse.text();
		assertNoPhpText(errorBody, 'error.php XSS');
		expect(errorBody).toContain('Page Not Found');
		expect(errorBody).not.toContain(payload);
		expect(errorBody).not.toContain('window.__xss=1');

		const eoyResponse = await request.get(`eoy.php?datum=${encodeURIComponent(payload)}&lang=${encodeURIComponent(payload)}`);
		expect(eoyResponse.status()).toBe(200);
		const eoyBody = await eoyResponse.text();
		assertNoPhpText(eoyBody, 'eoy.php XSS');
		expect(eoyBody).not.toContain(payload);
		expect(eoyBody).not.toContain('window.__xss=1');
		expect(eoyBody).toMatch(/lang="(de|en)"/);
	});

	test('stats.php, asanai.js.php und Cache-Header funktionieren ohne PHP-Fehler', async ({ request }) => {
		const statsResponse = await request.get('stats.php');
		expect(statsResponse.status()).toBe(200);
		const statsBody = await statsResponse.text();
		assertNoPhpText(statsBody, 'stats.php');
		expect(statsBody).toContain('Unique Users');
		expect(statsBody).toContain('Referrers');

		const bundleResponse = await request.get('asanai.js.php');
		expect(bundleResponse.status()).toBe(200);
		expect(bundleResponse.headers()['content-type'] || '').toContain('application/javascript');
		const bundleBody = await bundleResponse.text();
		assertNoPhpText(bundleBody, 'asanai.js.php');
		expect(bundleBody).toContain('class asanAI');

		for (const asset of ['manifest.json', 'sw.js']) {
			const response = await request.get(asset);
			expect(response.status(), asset).toBe(200);
			expect(response.headers()['cache-control'] || '', `${asset} Cache-Control`).toContain('no-cache');
		}
	});
});
