const { defineConfig } = require('@playwright/test');

const scope = process.env.E2E_SCOPE || 'all';
const testMatch = scope === 'backend'
	? 'backend/**/*.spec.js'
	: scope === 'frontend'
		? 'frontend/**/*.spec.js'
		: ['backend/**/*.spec.js', 'frontend/**/*.spec.js'];

const progressReporter = require.resolve('./progress-reporter.js');
const configuredWorkers = Number(process.env.E2E_WORKERS || 1);
const workers = Number.isFinite(configuredWorkers) && configuredWorkers > 0 ? Math.floor(configuredWorkers) : 1;

module.exports = defineConfig({
	testDir: './specs',
	testMatch,
	timeout: 180 * 1000,
	expect: { timeout: 15 * 1000 },
	fullyParallel: false,
	workers,
	retries: 0,
	maxFailures: (process.env.E2E_KEEP_GOING === '0' || process.env.E2E_FAIL_FAST === '1') ? 1 : 0,
	globalSetup: require.resolve('./global-setup.js'),
	reporter: [
		[progressReporter, { file: process.env.E2E_PROGRESS_FILE || '' }],
		['html', { outputFolder: process.env.E2E_HTML_REPORT || 'playwright-report', open: 'never' }],
		['json', { outputFile: process.env.E2E_JSON_REPORT || 'playwright-report.json' }]
	],
	outputDir: process.env.E2E_OUTPUT_DIR || 'playwright-artifacts',
	use: {
		baseURL: process.env.E2E_BASE_URL || 'http://localhost/',
		headless: process.env.E2E_XVFB === '1' ? false : process.env.E2E_HEADED !== '1',
		launchOptions: {
			slowMo: Number(process.env.E2E_SLOW_MO || (process.env.E2E_HEADED === '1' ? 15 : 0)),
			env: { ...process.env, DISPLAY: process.env.DISPLAY || ':99' },
			args: [
				'--no-sandbox',
				'--disable-setuid-sandbox',
				'--disable-dev-shm-usage',
				'--enable-unsafe-swiftshader',
				'--enable-webgl',
				'--ignore-gpu-blocklist',
				'--use-gl=angle',
				'--use-angle=swiftshader',
				...(process.env.E2E_HEADED === '1' ? [
					'--window-position=0,0',
					'--window-size=1600,1100'
				] : [])
			]
		},
		viewport: { width: 1440, height: 1000 },
		ignoreHTTPSErrors: true,
		actionTimeout: 20000,
		navigationTimeout: 60000,
		trace: process.env.E2E_TRACE === '1' ? 'retain-on-failure' : 'off',
		screenshot: 'only-on-failure',
		video: process.env.E2E_VIDEO === '1' ? 'retain-on-failure' : 'off'
	}
});
