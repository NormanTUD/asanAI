const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost/';
const PROJECT_ROOT = path.resolve(__dirname, '../..');

const APP_READY = () => (
	typeof boot_settled !== 'undefined'
	&& boot_settled === true
	&& typeof finished_loading !== 'undefined'
	&& finished_loading === true
	&& typeof model !== 'undefined'
	&& !!model
	&& Array.isArray(model.layers)
	&& model.layers.length > 0
);

const NO_OVERLAY_AND_IDLE = () => (
	typeof boot_settled !== 'undefined'
	&& boot_settled === true
	&& typeof finished_loading !== 'undefined'
	&& finished_loading === true
	&& typeof model !== 'undefined'
	&& !!model
	&& Array.isArray(model.layers)
	&& model.layers.length > 0
	&& document.querySelectorAll('.overlay').length === 0
	&& window.currently_running_change_data_origin === 0
	&& window.is_setting_config === false
);

const PHP_ERROR_PATTERN = /(?:Fatal|Parse) error:[^\n]*\bin\s+\S+\.php(?:\s+on line\s+\d+|:\d+)|Warning:\s+[^\n]*\bin\s+\S+\s+on line\b|Notice:\s+[^\n]*\bin\s+\S+\s+on line\b|Deprecated:\s+[^\n]*\bin\s+\S+\s+on line\b|Uncaught (?:TypeError|Error|Exception)|Call to undefined function|Undefined array key|Undefined variable|Undefined property|Undefined index|Trying to access array offset on|Cannot access offset|Attempt to read property|foreach\(\) argument must be of type|count\(\): Argument #1|implode\(\): Argument #1|mysqli_sql_exception/i;

function assertNoPhpText(text, context = 'response') {
	const body = String(text || '');
	const match = body.match(PHP_ERROR_PATTERN);
	if (!match) return;
	const lines = body.split(/\r?\n/).filter((line) => PHP_ERROR_PATTERN.test(line)).slice(0, 12);
	throw new Error(`Unerwarteter PHP-Fehler in ${context}\nTreffer: ${match[0]}\n${lines.join('\n') || body.slice(0, 1500)}`);
}

async function assertNoPhpFailure(page, response = null, context = '') {
	const url = page.url();
	let body = '';
	try { body = await page.locator('body').innerText(); } catch (e) {}
	if (response && response.status() >= 500) {
		throw new Error(`HTTP ${response.status()} auf ${url}${context ? ' (' + context + ')' : ''}\n${body.slice(0, 1500)}`);
	}
	try {
		assertNoPhpText(body, url);
	} catch (error) {
		throw new Error(`${error.message}\n${context ? 'Kontext: ' + context : ''}`);
	}
}

function assertNoBrowserErrors(page) {
	if (page.__asanaiE2EErrors && page.__asanaiE2EErrors.length && !page.__asanaiAllowBrowserErrors && process.env.E2E_ALLOW_BROWSER_ERRORS !== '1') {
		throw new Error('Unerwartete Browser-Fehler/Warnungen:\n' + page.__asanaiE2EErrors.join('\n'));
	}
}

async function waitForAppReady(page, timeout = 180000) {
	await page.waitForFunction(APP_READY, null, { timeout });
	await page.waitForSelector('#mainsite', { state: 'visible', timeout: 30000 });
}

async function gotoApp(page, route = 'index.php', options = {}) {
	const response = await page.goto(route, { waitUntil: 'domcontentloaded', timeout: options.timeout || 60000 });
	await waitForAppReady(page, options.readyTimeout || 180000);
	if (options.waitUntilIdle !== false) {
		await page.waitForFunction(NO_OVERLAY_AND_IDLE, null, { timeout: options.idleTimeout || 60000 });
	}
	await assertNoPhpFailure(page, response, options.context || route);
	return response;
}

async function getAppCounters(page) {
	return page.evaluate(() => ({
		errors: Number(window.num_errs || 0),
		warnings: Number(window.num_wrns || 0)
	}));
}

async function getRecentDebugLog(page, limit = 8) {
	return page.evaluate((count) => {
		const entries = Array.isArray(window._full_debug_log) ? window._full_debug_log.slice(-count) : [];
		return entries.map((entry) => ({
			type: entry.type,
			message: Array.isArray(entry.log) ? entry.log.map((value) => {
				try { return typeof value === 'object' ? JSON.stringify(value) : String(value); } catch (e) { return String(value); }
			}).join(' ') : String(entry.log),
			stacktrace: entry.stacktrace || ''
		}));
	}, limit).catch(() => []);
}

async function withNoNewAppErrors(page, action, label = 'Aktion') {
	const before = await getAppCounters(page);
	const result = await action();
	const after = await getAppCounters(page);
	if (after.errors > before.errors || after.warnings > before.warnings) {
		const recent = await getRecentDebugLog(page, 10);
		throw new Error(`${label} hat neue App-Fehler/Warnungen erzeugt (errors ${before.errors}->${after.errors}, warnings ${before.warnings}->${after.warnings})\nLetzte Debug-Einträge:\n${recent.map((entry) => `- [${entry.type}] ${entry.message}`).join('\n')}`);
	}
	return result;
}

async function setDatasetAndWait(page, datasetName) {
	await page.evaluate((name) => {
		$('#dataset').val(name).trigger('change');
	}, datasetName);
	await page.waitForFunction((name) => (
		$('#dataset').val() === name
		&& typeof boot_settled !== 'undefined'
		&& boot_settled === true
		&& typeof finished_loading !== 'undefined'
		&& finished_loading === true
		&& typeof model !== 'undefined'
		&& !!model
		&& Array.isArray(model.layers)
		&& model.layers.length > 0
		&& document.querySelectorAll('.overlay').length === 0
		&& window.currently_running_change_data_origin === 0
		&& window.is_setting_config === false
	), datasetName, { timeout: 120000 });
	await page.evaluate(async () => { await wait_for_updated_page(3); });
}

async function setDataOriginAndWait(page, origin) {
	await page.evaluate((value) => {
		$('#data_origin').val(value).trigger('change');
	}, origin);
	await page.waitForFunction((value) => (
		$('#data_origin').val() === value
		&& document.querySelectorAll('.overlay').length === 0
		&& window.currently_running_change_data_origin === 0
		&& window.is_setting_config === false
		&& typeof boot_settled !== 'undefined'
		&& boot_settled === true
		&& typeof finished_loading !== 'undefined'
		&& finished_loading === true
	), origin, { timeout: 120000 });
	await page.evaluate(async () => { await wait_for_updated_page(3); });
}

async function setModelDataset(page, datasetName) {
	await page.evaluate((name) => {
		$('#model_dataset').val(name).trigger('change');
	}, datasetName);
	await page.waitForFunction((name) => (
		$('#model_dataset').val() === name
		&& document.querySelectorAll('.overlay').length === 0
		&& window.currently_running_change_data_origin === 0
		&& window.is_setting_config === false
		&& typeof boot_settled !== 'undefined'
		&& boot_settled === true
		&& typeof finished_loading !== 'undefined'
		&& finished_loading === true
	), datasetName, { timeout: 120000 });
	await page.evaluate(async () => { await wait_for_updated_page(3); });
}

async function setOptimizerLearningRate(page, learningRate = 0.01) {
	await page.evaluate((value) => {
		set_adam_lr(value);
	}, learningRate);
}

async function trainForEpochs(page, epochs = 2) {
	return page.evaluate(async (wantedEpochs) => {
		set_epochs(wantedEpochs);
		await wait_for_updated_page(3);
		const history = await train_neural_network();
		if (!history) {
			return { ok: false, error: 'train_neural_network returned null', modelIsTrained: !!window.model_is_trained };
		}
		const historyValues = history.history || {};
		const validationKeys = Object.keys(historyValues).filter((key) => key.indexOf('val_') === 0);
		return {
			ok: true,
			epochs: Array.isArray(history.epoch) ? history.epoch.length : -1,
			hasHistory: !!history.history,
			hasParams: !!history.params,
			hasValidationData: validationKeys.some((key) => Array.isArray(historyValues[key]) && historyValues[key].length > 0),
			modelIsTrained: !!window.model_is_trained
		};
	}, epochs);
}

async function openPredictTab(page) {
	await page.evaluate(() => { $('#predict_tab_label').trigger('click'); });
	await page.waitForSelector('#predict_tab', { state: 'visible', timeout: 20000 });
	await page.waitForSelector('#predict_own_data', { state: 'visible', timeout: 20000 });
}

async function predictOwnData(page, input) {
	return page.evaluate(async (value) => {
		$('#predict_own_data').val(value);
		await predict_own_data_and_repredict();
		return {
			errorVisible: $('#predict_error').is(':visible'),
			errorText: $('#predict_error').text(),
			predictionHtml: $('#prediction_non_image').html(),
			predictionText: $('#prediction_non_image').text()
		};
	}, input);
}

function debugLogDir() {
	return process.env.E2E_DEBUGLOG_DIR || path.join(PROJECT_ROOT, 'debuglogs');
}

function listDebugLogFiles() {
	try {
		return fs.readdirSync(debugLogDir()).filter((name) => name.endsWith('.txt')).sort();
	} catch (e) {
		return [];
	}
}

function cleanupDebugLogFiles(preexistingFiles) {
	const keep = new Set(preexistingFiles || []);
	let removed = 0;
	for (const name of listDebugLogFiles()) {
		if (keep.has(name)) continue;
		try {
			fs.unlinkSync(path.join(debugLogDir(), name));
			removed++;
		} catch (e) {}
	}
	return removed;
}

function isTransientRequestError(error) {
	const message = String(error && error.message ? error.message : error || '');
	return /socket hang up|ECONNRESET|EPIPE|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/i.test(message);
}

async function requestGetWithRetry(request, url, options = {}, attempts = 3) {
	let lastError = null;
	for (let attempt = 0; attempt < attempts; attempt++) {
		try {
			return await request.get(url, options);
		} catch (error) {
			lastError = error;
			if (!isTransientRequestError(error) || attempt === attempts - 1) break;
			await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
		}
	}
	throw lastError;
}

module.exports = {
	BASE_URL,
	PROJECT_ROOT,
	APP_READY,
	PHP_ERROR_PATTERN,
	assertNoPhpText,
	assertNoPhpFailure,
	assertNoBrowserErrors,
	waitForAppReady,
	gotoApp,
	getAppCounters,
	getRecentDebugLog,
	withNoNewAppErrors,
	setDatasetAndWait,
	setDataOriginAndWait,
	setModelDataset,
	setOptimizerLearningRate,
	trainForEpochs,
	openPredictTab,
	predictOwnData,
	debugLogDir,
	listDebugLogFiles,
	cleanupDebugLogFiles,
	isTransientRequestError,
	requestGetWithRetry
};
