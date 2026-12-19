const { test, expect } = require('../../fixtures');
const { BASE_URL, gotoApp, getAppCounters, assertNoPhpFailure } = require('../../helpers');

test.describe('Toolkit: Boot, App-Shell und URL-Konfiguration', () => {
	test('Startseite bootet vollständig, offline-fähig und ohne externe Requests', async ({ page }) => {
		test.setTimeout(240000);
		const requests = [];
		page.on('request', (request) => requests.push(request.url()));

		const response = await gotoApp(page, 'index.php');
		await assertNoPhpFailure(page, response);

		const state = await page.evaluate(() => {
			const visible = (id) => {
				const element = document.getElementById(id);
				return !!element && element.offsetParent !== null;
			};
			return {
				title: document.title,
				lang: document.documentElement.lang,
				description: (document.querySelector('meta[name="description"]') || {}).content || '',
				manifestHref: (document.querySelector('link[rel="manifest"]') || {}).href || '',
				bootSettled: window.boot_settled,
				finishedLoading: window.finished_loading,
				webgl: window.has_webgl,
				webglContext: !!(document.createElement('canvas').getContext('webgl') || document.createElement('canvas').getContext('experimental-webgl')),
				layerCount: model && Array.isArray(model.layers) ? model.layers.length : 0,
				dataset: $('#dataset').val(),
				datasetOptions: $('#dataset option').map((i, el) => el.value).get(),
				inputShape: $('#inputShape').val(),
				outputShape: $('#outputShape').val(),
				ribbonVisible: $('#ribbon').is(':visible'),
				mainsiteVisible: $('#mainsite').is(':visible'),
				predictTabVisible: visible('predict_tab_label'),
				visualizationTabVisible: visible('visualization_tab_label'),
				summaryTabVisible: visible('summary_tab_label'),
				codeTabVisible: visible('code_tab_label')
			};
		});

		expect(state.bootSettled).toBe(true);
		expect(state.finishedLoading).toBe(true);
		expect(state.webgl, 'WebGL muss im E2E-Browser verfügbar sein').toBe(true);
		expect(state.webglContext, 'WebGL-Kontext muss erzeugt werden können').toBe(true);
		expect(state.layerCount).toBeGreaterThan(0);
		expect(state.title).toContain('asanAI');
		expect(state.lang).toBeTruthy();
		expect(state.description).toContain('Neural Networks');
		expect(state.manifestHref).toContain('manifest.json');
		expect(state.datasetOptions).toEqual(expect.arrayContaining(['and_xor', 'egg_shape', 'signs']));
		expect(state.inputShape).toBeTruthy();
		expect(state.outputShape).toBeTruthy();
		expect(state.ribbonVisible).toBe(true);
		expect(state.mainsiteVisible).toBe(true);
		expect(state.predictTabVisible).toBe(true);
		expect(state.visualizationTabVisible).toBe(true);
		expect(state.summaryTabVisible).toBe(true);
		expect(state.codeTabVisible).toBe(true);

		const counters = await getAppCounters(page);
		expect(counters.errors, 'App-Fehler beim Boot').toBe(0);
		expect(counters.warnings, 'App-Warnungen beim Boot').toBe(0);

		const origin = new URL(BASE_URL).origin;
		const external = requests.filter((rawUrl) => {
			try {
				const url = new URL(rawUrl);
				if (url.protocol === 'data:' || url.protocol === 'blob:') return false;
				return url.origin !== origin;
			} catch (e) {
				return false;
			}
		});
		expect(external, 'Externe Requests verletzen Offline-First').toEqual([]);
	});

	test('URL-Parameter wählen Architektur und Schalter ohne Fehler', async ({ page }) => {
		test.setTimeout(240000);
		const response = await gotoApp(page, 'index.php?architecture=and_xor&no_jump_to_interesting_tab=1');
		await assertNoPhpFailure(page, response);

		const state = await page.evaluate(() => ({
			dataset: $('#dataset').val(),
			inputShape: get_input_shape(),
			inputIsImage: input_shape_is_image(),
			jumpChecked: $('#jump_to_interesting_tab').is(':checked'),
			layerCount: model.layers.length
		}));

		expect(state.dataset).toBe('and_xor');
		expect(JSON.stringify(state.inputShape)).toBe('[2]');
		expect(state.inputIsImage).toBe(false);
		expect(state.jumpChecked).toBe(false);
		expect(state.layerCount).toBeGreaterThan(0);
	});
});
