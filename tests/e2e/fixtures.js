const base = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const ui = require('./console-ui');
const { acquireTestLocks } = require('./test-locks');

// Strict allowlist: only browser-internal noise that cannot be fixed in app code.
// Application warnings/errors are always fatal unless a test explicitly opts in.
const BENIGN_CONSOLE_PATTERNS = [
	/Using format enabled by implicitly enabled extension: EXT_float_blend/,
	/Using format enabled by implicitly enabled extension: WEBGL_color_buffer_float/,
	/Third-party cookie will be blocked/i,
	/Slow network is detected/i,
	/DevTools failed to load source map/i,
	/Scripts "build\/three\.js" and "build\/three\.min\.js" are deprecated/i,
	/Automatic fallback to software WebGL has been deprecated/i,
	/^Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true\./
];

const configuredMaxLoadingTime = Number(process.env.E2E_MAX_LOADING_TIME_SECONDS || 120);
const E2E_MAX_LOADING_TIME_SECONDS = Number.isFinite(configuredMaxLoadingTime) && configuredMaxLoadingTime > 0 ? configuredMaxLoadingTime : 120;

function e2eOverlayInit() {
	if (window.__asanaiE2EOverlayInstalled) return;
	window.__asanaiE2EOverlayInstalled = true;
	var host = null;
	var shadow = null;
	var bannerEl = null;
	var errorEl = null;
	var markerLayer = null;
	var currentTitle = '';
	var currentDetail = '';
	var currentError = '';
	var css = [
		'.banner { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); max-width: 92vw; box-sizing: border-box; padding: 7px 12px; border-radius: 8px; border: 2px solid #ff2d2d; background: rgba(8,18,31,.94); color: #fff; font: 600 14px/1.35 system-ui, -apple-system, sans-serif; box-shadow: 0 4px 18px rgba(0,0,0,.45); white-space: normal; overflow-wrap: anywhere; display: none; }',
		'.error { position: fixed; top: 58px; left: 12px; right: 12px; max-height: 42vh; overflow: hidden; box-sizing: border-box; padding: 10px 12px; border-radius: 8px; border: 2px solid #ff5f5f; background: rgba(120,15,15,.96); color: #fff; font: 13px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; box-shadow: 0 4px 20px rgba(0,0,0,.5); display: none; }',
		'.markers { position: fixed; inset: 0; }',
		'.click-marker { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border: 3px solid #ff1e1e; border-radius: 50%; box-sizing: border-box; box-shadow: 0 0 0 5px rgba(255,30,30,.35), 0 0 20px rgba(255,0,0,.85); background: rgba(255,30,30,.12); }',
		'.click-marker::before, .click-marker::after { content: ""; position: absolute; background: #ff1e1e; }',
		'.click-marker::before { left: 50%; top: -8px; bottom: -8px; width: 2px; margin-left: -1px; }',
		'.click-marker::after { top: 50%; left: -8px; right: -8px; height: 2px; margin-top: -1px; }',
		'.click-label { position: absolute; left: 40px; top: 34px; max-width: 320px; padding: 3px 6px; border-radius: 4px; background: rgba(120,10,10,.92); color: #fff; font: 11px/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }'
	].join('\n');
	function render() {
		if (!shadow) return;
		if (bannerEl) {
			bannerEl.textContent = currentTitle ? ('TEST: ' + currentTitle + (currentDetail ? ' · ' + currentDetail : '')) : '';
			bannerEl.style.display = currentTitle ? 'block' : 'none';
		}
		if (errorEl) {
			errorEl.textContent = currentError;
			errorEl.style.display = currentError ? 'block' : 'none';
		}
	}
	function ensureHost() {
		if (host && host.isConnected) return;
		host = document.createElement('asanai-e2e-overlay');
		host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646;overflow:hidden;';
		shadow = host.attachShadow({ mode: 'closed' });
		var style = document.createElement('style');
		style.textContent = css;
		shadow.appendChild(style);
		bannerEl = document.createElement('div');
		bannerEl.className = 'banner';
		shadow.appendChild(bannerEl);
		errorEl = document.createElement('div');
		errorEl.className = 'error';
		shadow.appendChild(errorEl);
		markerLayer = document.createElement('div');
		markerLayer.className = 'markers';
		shadow.appendChild(markerLayer);
		try { (document.documentElement || document).appendChild(host); } catch (e) {}
		render();
	}
	function describeTarget(target) {
		try {
			if (!target || !target.tagName) return '';
			var desc = String(target.tagName).toLowerCase();
			if (target.id) desc += '#' + target.id;
			else if (typeof target.className === 'string' && target.className.trim()) {
				var classes = target.className.trim().split(/\s+/).filter(Boolean).slice(0, 2);
				if (classes.length) desc += '.' + classes.join('.');
			}
			var text = String(target.innerText || target.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
			if (text) desc += ' "' + text + '"';
			return desc;
		} catch (e) {
			return '';
		}
	}
	function addMarker(x, y, label) {
		try {
			ensureHost();
			if (!markerLayer) return;
			while (markerLayer.children.length >= 8) markerLayer.removeChild(markerLayer.firstChild);
			var marker = document.createElement('div');
			marker.className = 'click-marker';
			marker.style.left = Math.round(x) + 'px';
			marker.style.top = Math.round(y) + 'px';
			if (label) {
				var text = document.createElement('span');
				text.className = 'click-label';
				text.textContent = label;
				marker.appendChild(text);
			}
			markerLayer.appendChild(marker);
			setTimeout(function () {
				try { if (marker.parentNode) marker.parentNode.removeChild(marker); } catch (e) {}
			}, 4500);
		} catch (e) {}
	}
	window.__asanaiE2EOverlay = {
		setTest: function (info) {
			info = info || {};
			currentTitle = String(info.title || info || '');
			currentDetail = info.specFile ? String(info.specFile) + (info.line ? ':' + info.line : '') : '';
			ensureHost();
			render();
		},
		setError: function (text) {
			currentError = String(text || '');
			ensureHost();
			render();
		},
		clearError: function () {
			currentError = '';
			render();
		},
		click: function (x, y, label) {
			addMarker(x, y, label);
		}
	};
	if (document.documentElement) ensureHost();
	else document.addEventListener('DOMContentLoaded', ensureHost, { once: true });
	var lastPointerDownAt = 0;
	document.addEventListener('pointerdown', function (event) {
		lastPointerDownAt = Date.now();
		addMarker(event.clientX, event.clientY, describeTarget(event.target));
	}, true);
	document.addEventListener('click', function (event) {
		if (Date.now() - lastPointerDownAt < 500) return;
		var x = Number(event.clientX || 0);
		var y = Number(event.clientY || 0);
		if (!x && !y && event.target && event.target.getBoundingClientRect) {
			var rect = event.target.getBoundingClientRect();
			x = rect.left + rect.width / 2;
			y = rect.top + rect.height / 2;
		}
		if (x || y) addMarker(x, y, describeTarget(event.target));
	}, true);
}

async function installE2EInitScript(target) {
	await target.addInitScript((maxLoadingTimeSeconds) => {
		window.__ASANAI_MAX_LOADING_TIME_SECONDS__ = maxLoadingTimeSeconds;
	}, E2E_MAX_LOADING_TIME_SECONDS);
	await target.addInitScript(e2eOverlayInit);
}

function testOverlayInfo(testInfo, fallbackLabel) {
	let specFile = '';
	if (testInfo && testInfo.file) {
		try {
			specFile = path.relative(path.resolve(__dirname, 'specs'), path.resolve(testInfo.file)).replace(/\\/g, '/');
		} catch (e) {
			specFile = String(testInfo.file);
		}
	}
	return {
		title: testInfo ? String(testInfo.title || '') : String(fallbackLabel || 'global-setup'),
		specFile,
		line: testInfo && testInfo.line ? testInfo.line : ''
	};
}

async function setOverlayTest(page, info) {
	try {
		await page.evaluate((data) => {
			if (window.__asanaiE2EOverlay) window.__asanaiE2EOverlay.setTest(data);
		}, info);
	} catch (e) {}
}

function liveScreenEnabled() {
	return (process.env.E2E_HEADED === '1' || process.env.E2E_LIVE === '1') && process.env.E2E_LIVE_SCREEN !== '0';
}

function liveScreenTarget() {
	return process.env.E2E_LIVE_SCREEN_FILE || path.resolve(__dirname, '../../e2e-artifacts/live-screen.jpg');
}

function startLiveScreenCapture(page, testInfoOrGetter) {
	const target = liveScreenTarget();
	const tmp = target + '.tmp';
	const configuredInterval = Number(process.env.E2E_LIVE_SCREEN_INTERVAL_MS || 600);
	const interval = Number.isFinite(configuredInterval) && configuredInterval > 0 ? configuredInterval : 600;
	try { fs.unlinkSync(target); } catch (e) {}
	const getInfo = () => {
		try {
			return typeof testInfoOrGetter === 'function' ? testInfoOrGetter() : (testInfoOrGetter || {});
		} catch (e) {
			return {};
		}
	};
	let busy = false;
	let active = true;
	const writeShot = async () => {
		if (busy) return;
		busy = true;
		try {
			const url = page.url();
			if (/^https?:\/\//i.test(url || '')) {
				const info = getInfo();
				const readyState = await page.evaluate((overlayInfo) => {
					if (window.__asanaiE2EOverlay) window.__asanaiE2EOverlay.setTest(overlayInfo);
					return document.readyState;
				}, info).catch(() => 'loading');
				if (active && readyState !== 'loading' && readyState !== 'uninitialized') {
					const buffer = await page.screenshot({ type: 'jpeg', quality: 55, timeout: 1200, animations: 'disabled' });
					if (active) {
						fs.mkdirSync(path.dirname(target), { recursive: true });
						fs.writeFileSync(tmp, buffer);
						fs.renameSync(tmp, target);
					}
				}
			}
		} catch (e) {}
		busy = false;
	};
	const timer = setInterval(writeShot, interval);
	if (timer.unref) timer.unref();
	return () => {
		active = false;
		clearInterval(timer);
	};
}

function isBenignConsoleMessage(type, text) {
	if (type === 'warning' && BENIGN_CONSOLE_PATTERNS.some((pattern) => pattern.test(text))) return true;
	if (type === 'error' && /Failed to load source map/i.test(text)) return true;
	return false;
}

function isIgnoredRequestFailure(req, failureText) {
	if (!/ERR_ABORTED/i.test(failureText)) return false;
	const resourceType = String(req.resourceType ? req.resourceType() : '').toLowerCase();
	if (['image', 'stylesheet', 'script', 'font', 'media', 'fetch', 'xhr'].includes(resourceType)) return true;
	return /(?:download|export|\.pdf(?:\?|$)|\.ics(?:\?|$)|\.csv(?:\?|$)|\.zip(?:\?|$))/i.test(req.url());
}

function attachConsole(page, testInfo) {
	const label = testInfo ? testInfo.title : 'setup';
	if (!page.__asanaiE2EErrors) page.__asanaiE2EErrors = [];
	if (!page.__asanaiE2ERequestFailures) page.__asanaiE2ERequestFailures = [];
	if (!page.__asanaiE2EMessageCounts) page.__asanaiE2EMessageCounts = new Map();

	const fail = (kind, text) => {
		if (page.__asanaiClosingForFatalError) return;
		const message = `[browser ${kind}][${label}] ${text}`;
		const allowed = page.__asanaiAllowBrowserErrors || process.env.E2E_ALLOW_BROWSER_ERRORS === '1';
		const count = (page.__asanaiE2EMessageCounts.get(message) || 0) + 1;
		page.__asanaiE2EMessageCounts.set(message, count);
		if (count === 1) {
			if (process.env.E2E_VERBOSE_CONSOLE === '1') {
				ui.logProblem(kind === 'WARNING' ? 'warning' : 'error', message);
			}
			page.__asanaiE2EErrors.push(message);
		} else if (count === 2 && process.env.E2E_VERBOSE_LOGS === '1') {
			ui.logPermanent(ui.dim(`${message} (weitere identische Meldungen werden unterdrückt)`));
		}
		if (!allowed && !page.__asanaiFatalBrowserError) {
			page.__asanaiFatalBrowserError = message;
		}
		if (!allowed && !page.__asanaiClosingForFatalError) {
			page.__asanaiClosingForFatalError = true;
			setImmediate(() => {
				page.close({ runBeforeUnload: false }).catch(() => {});
			});
		}
	};

	page.on('console', (msg) => {
		if (page.__asanaiClosingForFatalError) return;
		const type = msg.type();
		const loc = msg.location ? ` @ ${msg.location().url || ''}:${msg.location().lineNumber || 0}` : '';
		const text = msg.text();
		const line = `[browser][${label}][${type}] ${text}${loc}`;
		const isProblem = (type === 'warning' || type === 'error') && !isBenignConsoleMessage(type, text);
		if (process.env.E2E_VERBOSE_CONSOLE === '1') ui.logPermanent(ui.dim(line));
		if (isProblem) fail(type === 'warning' ? 'WARNING' : 'ERROR', `${text}${loc}`);
	});

	page.on('pageerror', (err) => fail('PAGEERROR', err && err.stack ? err.stack : String(err)));

	page.on('requestfailed', (req) => {
		if (page.__asanaiClosingForFatalError) return;
		const failureText = req.failure() ? req.failure().errorText : '';
		if (isIgnoredRequestFailure(req, failureText)) return;
		const entry = `${req.method()} ${req.url()} ${failureText}`;
		page.__asanaiE2ERequestFailures.push(entry);
		fail('REQUESTFAILED', entry);
	});
}

function assertNoUnexpectedErrors(page) {
	if (page.__asanaiE2EErrors && page.__asanaiE2EErrors.length && !page.__asanaiAllowBrowserErrors && process.env.E2E_ALLOW_BROWSER_ERRORS !== '1') {
		throw new Error(page.__asanaiE2EErrors.join('\n'));
	}
}

function failureArtifactDir() {
	return process.env.E2E_FAILURE_DIR || path.resolve(__dirname, '../../e2e-artifacts/failure-screenshots');
}

async function annotateFailureBanner(page, text) {
	try {
		const appliedToOverlay = await page.evaluate((bannerText) => {
			if (window.__asanaiE2EOverlay) {
				window.__asanaiE2EOverlay.setError(bannerText);
				return true;
			}
			return false;
		}, text);
		if (appliedToOverlay) return;
	} catch (e) {}
	try {
		await page.evaluate((bannerText) => {
			const previous = document.getElementById('asanai-failure-banner');
			if (previous) previous.remove();
			if (!bannerText) return;
			const box = document.createElement('div');
			box.id = 'asanai-failure-banner';
			box.style.cssText = 'position:fixed;left:10px;right:10px;top:10px;z-index:2147483647;max-height:42vh;overflow:auto;background:#fff5f5;color:#7f1d1d;border:2px solid #dc2626;border-radius:8px;padding:10px 12px;font:13px/1.35 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.25);white-space:pre-wrap;';
			box.textContent = bannerText;
			document.body.appendChild(box);
		}, text);
	} catch (e) {}
}

async function saveFailureArtifacts(page, testInfo, label) {
	const dir = failureArtifactDir();
	fs.mkdirSync(dir, { recursive: true });
	const stamp = new Date().toISOString().replace(/[:.]/g, '-');
	const safeLabel = String(label || (testInfo && testInfo.title) || 'failure').replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 80);
	const basePath = `${stamp}_${safeLabel}`;
	const pngPath = path.join(dir, `${basePath}.png`);
	const metaPath = path.join(dir, `${basePath}.json`);
	const htmlPath = path.join(dir, `${basePath}.html`);
	const latestPng = path.join(dir, 'latest-failure.png');
	const latestMeta = path.join(dir, 'latest-failure.json');

	let url = '';
	let title = '';
	let body = '';
	let consoleErrors = [];
	let requestFailures = [];
	const errors = testInfo && Array.isArray(testInfo.errors)
		? testInfo.errors.map((error) => error && (error.message || String(error)))
		: [];
	const fatalBrowserError = page.__asanaiFatalBrowserError || '';
	const errorText = fatalBrowserError ? `${fatalBrowserError}\n${errors.join('\n')}` : errors.join('\n');
	const firstErrorLine = errorText.split('\n').map((line) => line.trim()).filter(Boolean)[0] || '';

	try { url = page.url(); } catch (e) {}
	try { title = await page.title(); } catch (e) {}
	try { body = await page.locator('body').innerText(); } catch (e) {}
	try { consoleErrors = Array.isArray(page.__asanaiE2EErrors) ? page.__asanaiE2EErrors.slice(-20) : []; } catch (e) {}
	try { requestFailures = Array.isArray(page.__asanaiE2ERequestFailures) ? page.__asanaiE2ERequestFailures.slice(-20) : []; } catch (e) {}

	if (!url || url === 'about:blank' || !body.trim()) {
		try {
			const safeText = String(errorText || 'Kein sichtbarer Seiteninhalt.').replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);
			await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><title>E2E-Fehler</title></head><body><h1>E2E-Test fehlgeschlagen</h1><pre>${safeText}</pre></body></html>`);
			url = page.url();
			title = await page.title();
			body = await page.locator('body').innerText().catch(() => '');
		} catch (e) {}
	}

	const phpErrors = body.split(/\r?\n/).map((line) => line.trim()).filter((line) => (
		/Fatal error|Parse error|Warning:|Notice:|Deprecated:|Uncaught (TypeError|Error)|Undefined (array key|variable|property|index)|SQL syntax|Stack trace:/i.test(line)
	)).slice(0, 10);

	let specFile = '';
	if (testInfo && testInfo.file) {
		try {
			specFile = path.relative(path.resolve(__dirname, 'specs'), path.resolve(testInfo.file)).replace(/\\/g, '/');
		} catch (e) {
			specFile = String(testInfo.file);
		}
	}

	const bannerLines = [
		'E2E-Test fehlgeschlagen',
		`Test: ${testInfo ? testInfo.title : (label || 'global-setup')}`,
		firstErrorLine || String(label || 'Unbekannter Fehler'),
		`URL: ${url || '(keine URL)'} - ${title || '(kein Titel)'}`,
		`Details: ${metaPath}`
	];
	try {
		if (typeof page.__asanaiLiveCaptureStop === 'function') {
			page.__asanaiLiveCaptureStop();
			page.__asanaiLiveCaptureStop = null;
		}
	} catch (e) {}
	await setOverlayTest(page, testOverlayInfo(testInfo, label || 'global-setup'));
	await annotateFailureBanner(page, bannerLines.join('\n'));

	try {
		await page.screenshot({ path: pngPath, timeout: 15000, animations: 'disabled' });
		fs.copyFileSync(pngPath, latestPng);
	} catch (e) {
		ui.logPermanent('[failure-artifact] Screenshot fehlgeschlagen: ' + (e && e.message ? e.message : e));
	}
	if (liveScreenEnabled()) {
		try {
			const liveTarget = liveScreenTarget();
			const liveTmp = liveTarget + '.tmp';
			const jpeg = await page.screenshot({ type: 'jpeg', quality: 60, timeout: 5000, animations: 'disabled' });
			fs.mkdirSync(path.dirname(liveTarget), { recursive: true });
			fs.writeFileSync(liveTmp, jpeg);
			fs.renameSync(liveTmp, liveTarget);
		} catch (e) {}
	}
	try {
		const content = await page.content();
		if (content.length <= 3 * 1024 * 1024) fs.writeFileSync(htmlPath, content);
	} catch (e) {}

	const meta = {
		time: new Date().toISOString(),
		title: testInfo ? testInfo.title : (label || 'global-setup'),
		file: testInfo ? testInfo.file : '',
		specFile,
		line: testInfo ? testInfo.line : '',
		scope: process.env.E2E_SCOPE || 'all',
		status: testInfo ? testInfo.status : 'failed',
		url,
		pageTitle: title,
		errors,
		fatalBrowserError,
		consoleErrors,
		requestFailures,
		diagnosis: {
			firstErrorLine,
			fatalBrowserError,
			phpErrors,
			consoleErrors,
			requestFailures
		},
		bodyText: body.slice(0, 8000),
		screenshot: pngPath,
		html: fs.existsSync(htmlPath) ? htmlPath : ''
	};
	fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
	fs.writeFileSync(latestMeta, JSON.stringify(meta, null, 2));

	if (testInfo) {
		const resume = {
			time: meta.time,
			scope: meta.scope,
			specFile,
			title: meta.title,
			titlePath: Array.isArray(testInfo.titlePath) ? testInfo.titlePath : [],
			line: meta.line,
			url,
			pageTitle: title
		};
		const root = path.resolve(dir, '..');
		fs.mkdirSync(root, { recursive: true });
		fs.writeFileSync(path.join(root, 'last-failed-test.json'), JSON.stringify(resume, null, 2));
		fs.writeFileSync(path.join(dir, 'last-failed-test.json'), JSON.stringify(resume, null, 2));
	}

	try {
		if (testInfo && testInfo.attach) {
			await testInfo.attach('failure-screenshot', { path: pngPath, contentType: 'image/png' });
		}
	} catch (e) {}
	ui.logPermanent(ui.dim(`[failure-artifact] Screenshot gespeichert: ${pngPath}`));
	return pngPath;
}

let resumeSpecFile = null;
let resumeTitle = null;
let resumeTitlePath = null;
let resumeMatched = false;
let resumeLoaded = false;

function loadResumeState() {
	if (resumeLoaded) return;
	resumeLoaded = true;
	if (process.env.E2E_CONTINUE_FROM_FAILED !== '1') return;
	const file = process.env.E2E_RESUME_FILE;
	if (!file || !fs.existsSync(file)) return;
	try {
		const data = JSON.parse(fs.readFileSync(file, 'utf8'));
		resumeSpecFile = data.specFile || null;
		resumeTitle = data.title || null;
		resumeTitlePath = Array.isArray(data.titlePath) ? data.titlePath : null;
	} catch (e) {
		ui.logProblem('warning', '[resume] WARNUNG: Resume-Datei nicht lesbar: ' + (e && e.message ? e.message : e));
	}
}

const test = base.test.extend({
	_resumeGate: [async ({}, use, testInfo) => {
		loadResumeState();
		if (resumeSpecFile && resumeTitle) {
			let currentSpec = '';
			try {
				currentSpec = path.relative(path.resolve(__dirname, 'specs'), path.resolve(testInfo.file)).replace(/\\/g, '/');
			} catch (e) {}
			if (currentSpec !== resumeSpecFile || resumeMatched) {
				resumeMatched = true;
			} else {
				const currentTitle = String(testInfo.title || '');
				const currentPath = Array.isArray(testInfo.titlePath) ? testInfo.titlePath : [];
				const matchesTitle = currentTitle === resumeTitle
					|| (resumeTitlePath && resumeTitlePath.length && currentPath.length === resumeTitlePath.length && currentPath.every((value, index) => value === resumeTitlePath[index]));
				if (!matchesTitle) {
					testInfo.skip(true, `Resume: überspringe bereits abgeschlossenen Test (${currentSpec} › ${currentTitle})`);
				} else {
					resumeMatched = true;
				}
			}
		}
		await use();
	}, { auto: true }],
	_resourceLocks: [async ({}, use, testInfo) => {
		const release = await acquireTestLocks(testInfo);
		try {
			await use();
		} finally {
			await release();
		}
	}, { auto: true }],
	_failureScreenshot: [async ({ page, _browserConsole }, use, testInfo) => {
		await use();
		const browserErrors = page.__asanaiE2EErrors
			&& page.__asanaiE2EErrors.length
			&& !page.__asanaiAllowBrowserErrors
			&& process.env.E2E_ALLOW_BROWSER_ERRORS !== '1';
		const failed = (testInfo.status && testInfo.status !== testInfo.expectedStatus)
			|| (testInfo.errors && testInfo.errors.length > 0)
			|| browserErrors;
		if (failed) await saveFailureArtifacts(page, testInfo, testInfo.title);
	}, { auto: true }],
	_browserConsole: [async ({ page }, use, testInfo) => {
		attachConsole(page, testInfo);
		const headed = process.env.E2E_HEADED === '1';
		const delay = Number(process.env.E2E_STEP_DELAY || (headed ? 15 : 0));
		await installE2EInitScript(page);
		await page.addInitScript(({ stepDelay, isHeaded }) => {
			window.__ASANAI_E2E_STEP_DELAY = stepDelay;
			window.__ASANAI_E2E_HEADED = isHeaded;
		}, { stepDelay: delay, isHeaded: headed });
		try {
			await page.bringToFront();
			await page.evaluate(() => { try { window.focus(); } catch (e) {} });
		} catch (e) {}
		await use();
		assertNoUnexpectedErrors(page);
	}, { auto: true }],
	_liveScreen: [async ({ page }, use, testInfo) => {
		if (!liveScreenEnabled()) {
			await use();
			return;
		}
		const stopCapture = startLiveScreenCapture(page, () => testOverlayInfo(testInfo));
		page.__asanaiLiveCaptureStop = stopCapture;
		try {
			await use();
		} finally {
			if (page.__asanaiLiveCaptureStop === stopCapture) page.__asanaiLiveCaptureStop = null;
			stopCapture();
		}
	}, { auto: true }],
	_jsCoverage: [async ({ page }, use, testInfo) => {
		const specRel = path.relative(path.resolve(__dirname, 'specs'), testInfo.file || '').replace(/\\/g, '/');
		const coverageScope = process.env.E2E_JS_COVERAGE_ALL === '1' || specRel.startsWith('frontend/');
		const enabled = process.env.E2E_JS_COVERAGE !== '0' && coverageScope;
		if (enabled) {
			await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: false });
		}
		await use();
		if (!enabled) return;
		if (testInfo.status !== 'passed') {
			try { await page.coverage.stopJSCoverage(); } catch (e) {}
			return;
		}
		try {
			const entries = await page.coverage.stopJSCoverage();
			const dir = process.env.E2E_JS_COVERAGE_DIR || path.resolve(__dirname, '../../e2e-artifacts/js-coverage');
			fs.mkdirSync(dir, { recursive: true });
			const safeTitle = String(testInfo.title).replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 80);
			fs.writeFileSync(path.join(dir, `${process.pid}_${safeTitle}_${Math.random().toString(36).slice(2, 8)}.json`), JSON.stringify({
				title: testInfo.title,
				file: testInfo.file,
				status: testInfo.status,
				entries: entries.map((entry) => ({ url: entry.url, source: entry.source, functions: entry.functions }))
			}));
		} catch (e) {}
	}, { auto: true }]
});

module.exports = { test, expect: base.expect, attachConsole, assertNoUnexpectedErrors, saveFailureArtifacts, installE2EInitScript, startLiveScreenCapture, testOverlayInfo };
