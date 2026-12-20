const { test, expect } = require('../../fixtures');
const { gotoApp, setDatasetAndWait, setModelDataset, withNoNewAppErrors } = require('../../helpers');

test.describe('Toolkit: Datensätze und Modellzustand', () => {
	test('Datensatzwechsel aktualisiert Eingabeform, Bildmodus und Modell konsistent', async ({ page }) => {
		test.setTimeout(300000);
		await gotoApp(page);

		const initial = await page.evaluate(() => ({
			dataset: $('#dataset').val(),
			inputIsImage: input_shape_is_image(),
			inputShape: get_input_shape(),
			layerCount: model && model.layers ? model.layers.length : 0
		}));
		expect(initial.dataset).toBe('signs');
		expect(initial.inputIsImage).toBe(true);
		expect(initial.inputShape.length).toBe(3);
		expect(initial.layerCount).toBeGreaterThan(0);

		await withNoNewAppErrors(page, async () => {
			await setDatasetAndWait(page, 'and_xor');
			const andXor = await page.evaluate(() => ({
				dataset: $('#dataset').val(),
				inputIsImage: input_shape_is_image(),
				inputShape: get_input_shape(),
				outputShape: $('#outputShape').val(),
				modelDatasetOptions: $('#model_dataset option').map((i, el) => el.value).get(),
				layerCount: model && model.layers ? model.layers.length : 0
			}));
			expect(andXor.dataset).toBe('and_xor');
			expect(andXor.inputIsImage).toBe(false);
			expect(JSON.stringify(andXor.inputShape)).toBe('[2]');
			expect(andXor.outputShape).toContain('1');
			expect(andXor.modelDatasetOptions).toEqual(expect.arrayContaining(['and', 'xor']));
			expect(andXor.layerCount).toBeGreaterThan(0);

			await setModelDataset(page, 'xor');
			expect(await page.evaluate(() => $('#model_dataset').val())).toBe('xor');

			await setDatasetAndWait(page, 'egg_shape');
			const eggShape = await page.evaluate(() => ({
				dataset: $('#dataset').val(),
				inputIsImage: input_shape_is_image(),
				inputShape: get_input_shape(),
				layerCount: model && model.layers ? model.layers.length : 0
			}));
			expect(eggShape.dataset).toBe('egg_shape');
			expect(eggShape.inputIsImage).toBe(false);
			expect(JSON.stringify(eggShape.inputShape)).toBe('[2]');
			expect(eggShape.layerCount).toBeGreaterThan(0);

			await setDatasetAndWait(page, 'signs');
			const signs = await page.evaluate(() => ({
				dataset: $('#dataset').val(),
				inputIsImage: input_shape_is_image(),
				inputShape: get_input_shape(),
				layerCount: model && model.layers ? model.layers.length : 0
			}));
			expect(signs.dataset).toBe('signs');
			expect(signs.inputIsImage).toBe(true);
			expect(signs.inputShape.length).toBe(3);
			expect(signs.inputShape[0]).toBe(40);
			expect(signs.inputShape[1]).toBe(40);
			expect(signs.layerCount).toBeGreaterThan(0);
			return true;
		}, 'Datensatzwechsel');
	});
});
