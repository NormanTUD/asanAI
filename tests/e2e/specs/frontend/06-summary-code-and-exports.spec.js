const fs = require('fs');
const { test, expect } = require('../../fixtures');
const { gotoApp, setDatasetAndWait, withNoNewAppErrors } = require('../../helpers');

test.describe('Toolkit: Modellübersicht, Code-Exporte und Downloads', () => {
	test('Summary-Tabelle, Export-Downloads und Python/HTML-Code werden erzeugt', async ({ page }) => {
		test.setTimeout(300000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');

		await withNoNewAppErrors(page, async () => {
			const summary = await page.evaluate(async () => {
				$('#summary_tab_label').trigger('click');
				await delay(250);
				write_model_summary();
				await delay(250);
				const table = document.getElementById('summary_table');
				return {
					exists: !!table,
					rows: table ? table.querySelectorAll('tr').length : 0,
					text: $('#summary').text(),
					exportButtons: document.querySelectorAll('.summary-export-btn').length,
					layerData: Array.isArray(window._summary_layer_data) ? window._summary_layer_data.length : 0,
					modelLayers: model && model.layers ? model.layers.length : 0
				};
			});
			expect(summary.exists).toBe(true);
			expect(summary.rows).toBeGreaterThanOrEqual(summary.layerData + 4);
			expect(summary.layerData).toBeGreaterThan(0);
			expect(summary.modelLayers).toBe(summary.layerData);
			expect(summary.text).toContain('Total params');
			expect(summary.text).toContain('Trainable params');
			expect(summary.exportButtons).toBeGreaterThanOrEqual(4);

			const exports = [
				{ format: 'markdown', filename: 'model_summary.md', fragment: '| Layer (type)' },
				{ format: 'csv', filename: 'model_summary.csv', fragment: 'Layer,Type' },
				{ format: 'latex', filename: 'model_summary.tex', fragment: '\\begin' }
			];
			for (const item of exports) {
				const [download] = await Promise.all([
					page.waitForEvent('download', { timeout: 15000 }),
					page.locator(`.summary-export-btn[data-format="${item.format}"]`).click()
				]);
				expect(download.suggestedFilename()).toBe(item.filename);
				const filePath = await download.path();
				const content = fs.readFileSync(filePath, 'utf8');
				expect(content).toContain(item.fragment);
			}

			const codeState = await page.evaluate(async () => {
				$('#code_tab_label').trigger('click');
				await delay(200);
				$('#python_tab_label').trigger('click');
				await delay(250);
				const python = $('#python').text();
				const expert = $('#python_expert').text();
				$('#python_expert_tab_label').trigger('click');
				await delay(150);
				const expertVisible = $('#python_expert_tab').is(':visible');
				$('#html_tab_label').trigger('click');
				await delay(150);
				const html = $('#html').text();
				const htmlVisible = $('#html_tab').is(':visible');
				return { python, expert, html, expertVisible, htmlVisible };
			});
			expect(codeState.python.length).toBeGreaterThan(100);
			expect(codeState.python).toContain('asanai.install_tensorflow');
			expect(codeState.python).toContain('model = tf.keras.models.load_model');
			expect(codeState.expert.length).toBeGreaterThan(100);
			expect(codeState.expert).toContain('tf.keras.Sequential');
			expect(codeState.expertVisible).toBe(true);
			expect(codeState.html).toContain('<html>');
			expect(codeState.html).toContain('tf.loadLayersModel');
			expect(codeState.htmlVisible).toBe(true);
			return true;
		}, 'Summary/Code/Export');
	});
});
