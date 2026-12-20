const { test, expect } = require('../../fixtures');
const { gotoApp, waitForAppReady } = require('../../helpers');

async function waitForServiceWorkerReady(page, timeout = 30000) {
	const ready = await page.evaluate(async (waitTimeout) => {
		if (!('serviceWorker' in navigator)) return false;
		const registration = await Promise.race([
			navigator.serviceWorker.ready,
			new Promise((resolve) => setTimeout(() => resolve(null), waitTimeout))
		]);
		return !!registration;
	}, timeout);
	expect(ready, 'Service Worker muss registriert sein').toBe(true);
}

async function waitForCached(page, url, timeout = 30000) {
	await page.waitForFunction(async (targetUrl) => {
		if (!('caches' in window)) return false;
		const hit = await caches.match(targetUrl, { ignoreSearch: true });
		return !!hit;
	}, url, { timeout });
}

test.describe('Toolkit: PWA, Service Worker und Offline-Betrieb', () => {
	test('Service Worker registriert sich, cached App-Assets und respektiert Deny-Prefixes', async ({ page }) => {
		test.setTimeout(240000);
		await gotoApp(page);
		await waitForServiceWorkerReady(page);

		const registration = await page.evaluate(() => ({
			scope: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : '',
			keys: null
		}));
		expect(registration).toBeTruthy();

		await waitForCached(page, 'offline.html');
		await waitForCached(page, 'index.php');
		await waitForCached(page, 'tf/tf.min.js');

		const cacheState = await page.evaluate(async () => {
			const keys = await caches.keys();
			const currentDataset = $('#dataset').val();
			const datasetConfig = await caches.match(`traindata/${currentDataset}.json`, { ignoreSearch: true });
			const statsCachedBefore = !!await caches.match('stats.php', { ignoreSearch: true });
			let statsStatus = 0;
			try {
				statsStatus = (await fetch('stats.php', { cache: 'no-store' })).status;
			} catch (e) {}
			const statsCachedAfter = !!await caches.match('stats.php', { ignoreSearch: true });
			const apiCached = !!await caches.match('api/save_error_log.php', { ignoreSearch: true });
			return {
				keys,
				currentDataset,
				datasetConfigCached: !!datasetConfig,
				statsCachedBefore,
				statsCachedAfter,
				statsStatus,
				apiCached
			};
		});
		expect(cacheState.keys.some((key) => key.startsWith('asanai-pwa-'))).toBe(true);
		expect(cacheState.datasetConfigCached, `Dataset-Konfiguration ${cacheState.currentDataset}.json`).toBe(true);
		expect(cacheState.statsStatus).toBe(200);
		expect(cacheState.statsCachedBefore).toBe(false);
		expect(cacheState.statsCachedAfter).toBe(false);
		expect(cacheState.apiCached).toBe(false);
	});

	test('App startet nach Offline-Umschaltung aus dem Service-Worker-Cache neu', async ({ page, context }) => {
		test.setTimeout(300000);
		await gotoApp(page, 'index.php?architecture=and_xor');
		await waitForServiceWorkerReady(page);
		await waitForCached(page, 'offline.html');
		await waitForCached(page, 'index.php');
		await waitForCached(page, 'tf/tf.min.js');
		await waitForCached(page, 'manifest.json');
		await waitForCached(page, 'traindata/and_xor.json');
		await waitForCached(page, 'traindata/and_xor_keras.json');
		await waitForCached(page, 'traindata/and_weights.json');
		await waitForCached(page, 'traindata/and/x.txt');
		await waitForCached(page, 'traindata/and/y.txt');
		await waitForCached(page, 'traindata/and/examples.json');
		await page.waitForTimeout(2000);

		await context.setOffline(true);
		try {
			await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
			await waitForAppReady(page, 90000);
			const state = await page.evaluate(() => ({
				title: document.title,
				bodyText: document.body.innerText,
				mainVisible: $('#mainsite').is(':visible'),
				layerCount: model && model.layers ? model.layers.length : 0,
				bootSettled: window.boot_settled
			}));
			expect(state.bootSettled).toBe(true);
			expect(state.title).toContain('asanAI');
			expect(state.bodyText).toContain('Start training');
			expect(state.mainVisible).toBe(true);
			expect(state.layerCount).toBeGreaterThan(0);
		} finally {
			await context.setOffline(false);
		}
	});
});
