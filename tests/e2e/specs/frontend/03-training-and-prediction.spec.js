const { test, expect } = require('../../fixtures');
const {
	gotoApp,
	setDatasetAndWait,
	setModelDataset,
	setOptimizerLearningRate,
	trainForEpochs,
	openPredictTab,
	predictOwnData,
	withNoNewAppErrors
} = require('../../helpers');

test.describe('Toolkit: Training und Vorhersage', () => {
	test('kurzes Training, Live-Metriken und Prognose funktionieren', async ({ page }) => {
		test.setTimeout(420000);
		await gotoApp(page);
		await setDatasetAndWait(page, 'and_xor');
		await setModelDataset(page, 'and');

		await withNoNewAppErrors(page, async () => {
			await setOptimizerLearningRate(page, 0.01);
			const result = await trainForEpochs(page, 2);
			expect(result.ok, result.error || 'Training fehlgeschlagen').toBe(true);
			expect(result.epochs).toBe(2);
			expect(result.hasHistory).toBe(true);
			expect(result.hasParams).toBe(true);
			expect(result.modelIsTrained).toBe(true);
		}, 'Training');

		const trainingState = await page.evaluate(() => ({
			modelIsTrained: window.model_is_trained,
			historyLength: Array.isArray(training_logs_epoch && training_logs_epoch.loss && training_logs_epoch.loss.x)
				? training_logs_epoch.loss.x.length
				: 0,
			startedTraining: window.started_training,
			errors: Number(window.num_errs || 0),
			warnings: Number(window.num_wrns || 0)
		}));
		expect(trainingState.modelIsTrained).toBe(true);
		expect(trainingState.historyLength).toBeGreaterThanOrEqual(2);
		expect(trainingState.startedTraining).toBe(false);
		expect(trainingState.errors).toBe(0);
		expect(trainingState.warnings).toBe(0);

		await openPredictTab(page);
		const prediction = await withNoNewAppErrors(page, () => predictOwnData(page, '1,1'), 'gültige Prognose');
		expect(prediction.errorVisible).toBe(false);
		expect(prediction.predictionText.trim().length).toBeGreaterThan(0);

		const invalid = await predictOwnData(page, 'asdftestpred');
		expect(invalid.errorVisible).toBe(true);
		expect(invalid.errorText.trim().length).toBeGreaterThan(0);

		const injected = await predictOwnData(page, '<img src=x onerror="window.__xss=alert(\'x\')"> 1,1');
		expect(injected.errorVisible).toBe(false);
		expect(await page.evaluate(() => window.__xss)).toBeUndefined();
		expect(await page.locator('img[src="x"]').count()).toBe(0);
	});
});
