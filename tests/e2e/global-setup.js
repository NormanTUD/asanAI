const { chromium } = require('@playwright/test');
const fs = require('fs');
const { attachConsole, saveFailureArtifacts, installE2EInitScript, startLiveScreenCapture, testOverlayInfo } = require('./fixtures');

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

module.exports = async function globalSetup() {
	let createdPasswordFile = null;
	try {
		const passwordFile = '/etc/blogpassword';
		if (!fs.existsSync(passwordFile) || fs.statSync(passwordFile).size === 0) {
			fs.writeFileSync(passwordFile, `e2e-baseline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}\n`, { mode: 0o644 });
			fs.chmodSync(passwordFile, 0o644);
			createdPasswordFile = passwordFile;
		}
	} catch (e) {}
	const cleanupPasswordFile = async () => {
		if (!createdPasswordFile) return;
		try {
			if (fs.existsSync(createdPasswordFile)) fs.unlinkSync(createdPasswordFile);
		} catch (e) {}
		createdPasswordFile = null;
	};
	const baseURL = process.env.E2E_BASE_URL || 'http://localhost/';
	const headed = process.env.E2E_HEADED === '1';
	const browser = await chromium.launch({
		headless: process.env.E2E_XVFB === '1' ? false : !headed,
		slowMo: Number(process.env.E2E_SLOW_MO || (headed ? 15 : 0)),
		args: [
			'--no-sandbox',
			'--disable-setuid-sandbox',
			'--disable-dev-shm-usage',
			'--enable-unsafe-swiftshader',
			'--enable-webgl',
			'--ignore-gpu-blocklist',
			'--use-gl=angle',
			'--use-angle=swiftshader',
			...(headed ? ['--window-position=0,0', '--window-size=1440,1000'] : [])
		]
	});
	const context = await browser.newContext({
		baseURL,
		viewport: { width: 1440, height: 1000 },
		ignoreHTTPSErrors: true
	});
	await installE2EInitScript(context);
	const page = await context.newPage();
	attachConsole(page, null);
	const liveEnabled = process.env.E2E_HEADED === '1' || process.env.E2E_LIVE === '1';
	const stopLiveCapture = liveEnabled && process.env.E2E_LIVE_SCREEN !== '0' ? startLiveScreenCapture(page, () => testOverlayInfo(null, 'global-setup')) : null;
	if (stopLiveCapture) page.__asanaiLiveCaptureStop = stopLiveCapture;
	try {
		const response = await page.goto('index.php', { waitUntil: 'domcontentloaded', timeout: 60000 });
		if (response && response.status() >= 500) {
			throw new Error(`asanAI start page returned HTTP ${response.status()}`);
		}
		await page.waitForFunction(APP_READY, null, { timeout: 180000 });
		await page.waitForSelector('#mainsite', { state: 'visible', timeout: 30000 });
		if (page.__asanaiE2EErrors && page.__asanaiE2EErrors.length && process.env.E2E_ALLOW_BROWSER_ERRORS !== '1') {
			throw new Error('Browser errors during global setup:\n' + page.__asanaiE2EErrors.join('\n'));
		}
	} catch (error) {
		const fatalBrowserError = page.__asanaiFatalBrowserError || '';
		try {
			await saveFailureArtifacts(page, null, 'global-setup-boot-failed');
		} catch (e) {}
		const body = await page.locator('body').innerText().catch(() => '');
		if (stopLiveCapture) {
			if (page.__asanaiLiveCaptureStop === stopLiveCapture) page.__asanaiLiveCaptureStop = null;
			stopLiveCapture();
		}
		await browser.close();
		await cleanupPasswordFile();
		throw new Error(`asanAI E2E global setup failed: ${fatalBrowserError || error.message}\nPage text: ${body.slice(0, 800)}`);
	}
	if (stopLiveCapture) {
		if (page.__asanaiLiveCaptureStop === stopLiveCapture) page.__asanaiLiveCaptureStop = null;
		stopLiveCapture();
	}
	await browser.close();
	if (createdPasswordFile) {
		return async () => { await cleanupPasswordFile(); };
	}
};
