const { test, expect } = require('../../fixtures');
const {
	gotoApp,
	setDatasetAndWait,
	setDataOriginAndWait,
	setOptimizerLearningRate,
	trainForEpochs,
	openPredictTab,
	predictOwnData,
	withNoNewAppErrors
} = require('../../helpers');

test.describe('Toolkit: tiefer CSV-Trainingslauf', () => {
	test('Training auf selbst erzeugter x²-CSV lernt und liefert endliche Vorhersagen', async ({ page }) => {
		test.setTimeout(480000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');
		await setDataOriginAndWait(page, 'csv');

		const csvReady = await page.evaluate(async () => {
			$('#csv_custom_start').val('-10');
			$('#csv_custom_end').val('10');
			$('#csv_custom_stepsize').val('1');
			$('#csv_custom_fn').val('x**2');
			load_csv_custom_function();
			const started = Date.now();
			while (Date.now() - started < 30000) {
				if (window.csv_allow_training && $('#x_y_shape_preview').text().trim().length > 0) break;
				await delay(100);
			}
			await wait_for_updated_page(3);
			return {
				allow: !!window.csv_allow_training,
				lines: String($('#csv_file').val()).trim().split('\n').length
			};
		});
		expect(csvReady.allow).toBe(true);
		expect(csvReady.lines).toBeGreaterThan(15);

		await withNoNewAppErrors(page, async () => {
			await setOptimizerLearningRate(page, 0.01);
			const trained = await trainForEpochs(page, 3);
			expect(trained.ok, trained.error || 'CSV-Training fehlgeschlagen').toBe(true);
			expect(trained.epochs).toBe(3);
			expect(trained.modelIsTrained).toBe(true);
		}, 'CSV-Training');

		const predictions = await page.evaluate(async () => {
			const results = [];
			for (const value of [[[0]], [[1]], [[-1]]]) {
				const input = tensor(value);
				const output = await get_model_predict(input);
				const array = array_sync(output);
				await dispose(input);
				await dispose(output);
				results.push(array);
			}
			return results;
		});
		for (const result of predictions) {
			const value = Array.isArray(result) ? result[0][0] : result;
			expect(Number.isFinite(Number(value))).toBe(true);
		}
		const zeroPrediction = Array.isArray(predictions[0]) ? predictions[0][0][0] : predictions[0];
		expect(Number(zeroPrediction)).toBeGreaterThan(-5);
		expect(Number(zeroPrediction)).toBeLessThan(5);

		await openPredictTab(page);
		const prediction = await predictOwnData(page, '0');
		expect(prediction.errorVisible).toBe(false);
		expect(prediction.predictionText.trim().length).toBeGreaterThan(0);
	});
});
