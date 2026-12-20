const { test, expect } = require('../../fixtures');
const {
	gotoApp,
	setDatasetAndWait,
	setDataOriginAndWait,
	withNoNewAppErrors
} = require('../../helpers');

test.describe('Toolkit: eigene Daten (CSV und Tensor)', () => {
	test('CSV-Funktion erzeugt Vorschau, Formen und Trainierbarkeit', async ({ page }) => {
		test.setTimeout(300000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');

		await withNoNewAppErrors(page, async () => {
			await setDataOriginAndWait(page, 'csv');
			const state = await page.evaluate(async () => {
				$('#csv_custom_fn').val('x**2');
				load_csv_custom_function();
				const started = Date.now();
				while (Date.now() - started < 30000) {
					if (window.csv_allow_training && $('#x_y_shape_preview').text().trim().length > 0) break;
					await delay(100);
				}
				await wait_for_updated_page(3);
				return {
					csvAllowTraining: !!window.csv_allow_training,
					csvText: $('#csv_file').val(),
					previewText: $('#x_y_shape_preview').text().trim(),
					inputShape: get_input_shape(),
					ownCsvVisible: $('#own_csv_tab').is(':visible'),
					lineCount: String($('#csv_file').val()).split('\n').filter((line) => line.trim().length > 0).length
				};
			});

			expect(state.csvAllowTraining).toBe(true);
			expect(state.csvText).toContain('x,y');
			expect(state.lineCount).toBeGreaterThan(10);
			expect(state.previewText.length).toBeGreaterThan(0);
			expect(JSON.stringify(state.inputShape)).toBe('[1]');
			expect(state.ownCsvVisible).toBe(true);
		}, 'CSV-Daten');
	});

	test('eigene Bilder: Kategorien, Zeichenflächen und Hinzufügen funktionieren', async ({ page }) => {
		test.setTimeout(300000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');

		await withNoNewAppErrors(page, async () => {
			await setDataOriginAndWait(page, 'image');
			const initial = await page.evaluate(() => ({
				labels: $('.own_image_label').length,
				canvases: $('#own_images_container canvas').length,
				origin: $('#data_origin').val(),
				ownImagesVisible: $('#own_images_tab').is(':visible'),
				trainDisabled: $('.train_neural_network_button').first().prop('disabled')
			}));
			expect(initial.origin).toBe('image');
			expect(initial.labels).toBeGreaterThanOrEqual(2);
			expect(initial.canvases).toBeGreaterThanOrEqual(2);
			expect(initial.ownImagesVisible).toBe(true);
			expect(initial.trainDisabled).toBe(true);

			const afterAdd = await page.evaluate(async () => {
				$('.add_category').trigger('click');
				const started = Date.now();
				while (Date.now() - started < 15000 && $('.own_image_label').length < 3) {
					await delay(100);
				}
				await wait_for_updated_page(3);
				return {
					labels: $('.own_image_label').length,
					canvases: $('#own_images_container canvas').length,
					labelValues: $('.own_image_label').map((i, el) => el.value).get()
				};
			});
			expect(afterAdd.labels).toBeGreaterThanOrEqual(3);
			expect(afterAdd.canvases).toBeGreaterThanOrEqual(3);
			expect(new Set(afterAdd.labelValues).size).toBe(afterAdd.labelValues.length);
		}, 'eigene Bilder');
	});

	test('Tensor-Uploads setzen Formen und geben Training frei', async ({ page }) => {
		test.setTimeout(300000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');

		await withNoNewAppErrors(page, async () => {
			await setDataOriginAndWait(page, 'tensordata');
			await page.setInputFiles('#upload_x_file', {
				name: 'x.txt',
				mimeType: 'text/plain',
				buffer: Buffer.from('# shape: (1, 2)\n1 0\n# New slice\n0 1\n# New slice\n1 1\n# New slice\n0 0\n')
			});
			await page.waitForFunction(() => (
				typeof x_file === 'string'
				&& x_file.includes('1 0')
				&& JSON.stringify(get_input_shape()) === '[2]'
			), null, { timeout: 30000 });

			await page.setInputFiles('#upload_y_file', {
				name: 'y.txt',
				mimeType: 'text/plain',
				buffer: Buffer.from('# shape: (1, 1)\n0\n# New slice\n1\n# New slice\n1\n# New slice\n0\n')
			});
			await page.waitForFunction(() => (
				typeof y_file === 'string'
				&& y_file.includes('0')
				&& window.y_shape !== null
			), null, { timeout: 30000 });

			const state = await page.evaluate(async () => {
				await wait_for_updated_page(3);
				return {
					xFile: x_file,
					yFile: y_file,
					inputShape: get_input_shape(),
					yShape: String(window.y_shape),
					trainDisabled: $('.train_neural_network_button').first().prop('disabled')
				};
			});
			expect(state.xFile).toContain('# shape:');
			expect(state.yFile).toContain('# shape:');
			expect(JSON.stringify(state.inputShape)).toBe('[2]');
			expect(state.yShape).toBe('1');
			expect(state.trainDisabled).toBe(false);
		}, 'Tensor-Uploads');
	});
});
