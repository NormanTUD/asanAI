const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN } = require('../../helpers');

const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', '<?php', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

async function withTempPassword(fn) {
	const passwordFile = '/etc/blogpassword';
	const originalExists = fs.existsSync(passwordFile);
	let originalContent = null;
	let originalMode = null;
	if (originalExists) {
		originalContent = fs.readFileSync(passwordFile);
		originalMode = fs.statSync(passwordFile).mode & 0o777;
	}
	const password = `e2e-client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	try {
		fs.writeFileSync(passwordFile, password + '\n', { mode: 0o644 });
		fs.chmodSync(passwordFile, 0o644);
	} catch (e) {
		console.log('[client-security-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
		return null;
	}
	try {
		return await fn(password);
	} finally {
		try {
			if (originalExists) {
				fs.writeFileSync(passwordFile, originalContent);
				if (originalMode !== null) fs.chmodSync(passwordFile, originalMode);
			} else if (fs.existsSync(passwordFile)) {
				fs.unlinkSync(passwordFile);
			}
		} catch (e) {
			console.log('[client-security-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
		}
	}
}

async function loginWithBrowser(page, password) {
	await page.goto(new URL('blog/stats.php', BASE_URL).toString(), { waitUntil: 'domcontentloaded', timeout: 60000 });
	await page.waitForSelector('#password', { state: 'visible', timeout: 15000 });
	await page.fill('#password', password);
	await Promise.all([
		page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null),
		page.click('form button[type="submit"]')
	]);
	await page.waitForFunction(() => document.body && document.body.innerText.includes('Sign out'), null, { timeout: 15000 });
}

test.describe('Client-Angriffsflächen: postMessage, Service-Worker-Cache, Clickjacking, HttpOnly-Cookies, Passwort-Persistenz', () => {
	test('Fremde postMessage-/MessageEvent-Payloads lösen weder DOM-XSS noch Storage- oder Prototype-Änderungen aus', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		page.on('dialog', (dialog) => { dialog.dismiss().catch(() => {}); });
		const marker = `__e2e_msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const payload = `"><img src=x onerror="window.${marker}=1"><script>window.${marker}=2</script>`;
		const messages = [
			payload,
			{ type: 'height', val: payload },
			{ type: 'lesson-ready', html: payload },
			{ type: 'ls-nav-state', prev: payload, next: payload },
			{ type: 'cache-urls', urls: [`https://evil.example/${marker}.js`, '/tests/e2e/fixtures.js', '/api/save_error_log.php', 'javascript:alert(1)'] },
			{ type: 'CACHE_PAGE', page: `https://evil.example/${marker}`, assets: [payload] },
			JSON.parse('{"__proto__":{"polluted":"1"}}'),
			JSON.parse('{"constructor":{"prototype":{"polluted":"2"}}}')
		];
		const problems = [];

		for (const route of ['index.php?architecture=and_xor&no_jump_to_interesting_tab=1', 'blog/transformer']) {
			await page.goto(new URL(route, BASE_URL).toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
			await page.waitForTimeout(500);
			await page.evaluate(({ list, checkMarker }) => {
				try { localStorage.setItem('e2e_message_sentinel', 'keep-me'); } catch (e) {}
				for (const data of list) {
					try { window.postMessage(data, '*'); } catch (e) {}
					try {
						window.dispatchEvent(new MessageEvent('message', {
							data,
							origin: 'https://evil.example',
							source: null
						}));
					} catch (e) {}
				}
				window.dispatchEvent(new MessageEvent('message', {
					data: { type: 'height', val: 'X' },
					origin: 'null',
					source: null
				}));
				if (checkMarker) window.__e2e_message_marker = checkMarker;
			}, { list: messages, checkMarker: marker });
			await page.waitForTimeout(500);
			const result = await page.evaluate((checkMarker) => ({
				flag: window[checkMarker],
				injected: document.querySelectorAll('img[src="x"], svg[onload], script[src="x"]').length,
				scriptsWithMarker: Array.from(document.querySelectorAll('script')).filter((script) => (script.textContent || '').includes(checkMarker)).length,
				polluted: ({}).polluted !== undefined
					|| (({}).constructor && ({}).constructor.prototype && ({}).constructor.prototype.polluted !== undefined),
				sentinel: localStorage.getItem('e2e_message_sentinel'),
				bodyHasPayload: document.body ? document.body.innerHTML.includes('onerror="window.' + checkMarker) : false
			}), marker);
			if (result.flag !== undefined) problems.push(`${route}: XSS-Flag ${result.flag}`);
			if (result.injected !== 0) problems.push(`${route}: injizierte Elemente ${result.injected}`);
			if (result.scriptsWithMarker !== 0) problems.push(`${route}: Payload-Skript im DOM`);
			if (result.polluted) problems.push(`${route}: Prototype Pollution über MessageEvent`);
			if (result.sentinel !== 'keep-me') problems.push(`${route}: localStorage-Sentinel verändert`);
			if (result.bodyHasPayload) problems.push(`${route}: Payload im DOM`);
		}

		expect(problems.slice(0, 40), `postMessage-/MessageEvent-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Service-Worker-Message-Handler ignoriert Cache-Poisoning für fremde, private und interne URLs', async ({ page }) => {
		test.setTimeout(240000);
		page.__asanaiAllowBrowserErrors = true;
		await page.goto('index.php?architecture=and_xor&no_jump_to_interesting_tab=1', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
		const state = await page.evaluate(async () => {
			if (!('serviceWorker' in navigator)) return { unsupported: true };
			const registration = await Promise.race([
				navigator.serviceWorker.ready,
				new Promise((resolve) => setTimeout(() => resolve(null), 20000))
			]);
			const worker = registration && (registration.active || registration.waiting || navigator.serviceWorker.controller);
			if (!worker) return { noWorker: true };
			const targets = [
				'https://evil.example/poison.js',
				'http://127.0.0.1:9999/internal.js',
				'javascript:alert(1)',
				'data:text/html,<script>alert(1)</script>',
				'/tests/e2e/fixtures.js',
				'/api/save_error_log.php',
				'/stats.php',
				'/feedback',
				'/questions',
				'/blog/transformer',
				'/debuglogs/secret.txt'
			];
			worker.postMessage({ type: 'cache-urls', urls: targets });
			worker.postMessage({ type: 'cache-urls', urls: 'not-an-array' });
			worker.postMessage({ type: 'cache-urls', urls: ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>'] });
			await new Promise((resolve) => setTimeout(resolve, 1200));
			const cached = [];
			for (const target of targets) {
				let absolute;
				try { absolute = new URL(target, location.href).href; } catch (e) { continue; }
				if (await caches.match(absolute, { ignoreSearch: true })) cached.push(target);
			}
			return { keys: await caches.keys(), cached };
		});
		expect(state.unsupported, 'Service Worker API fehlt').not.toBe(true);
		expect(state.noWorker, 'Kein aktiver Service Worker verfügbar').not.toBe(true);
		expect(state.keys.some((key) => key.startsWith('asanai-pwa-')), 'Toolkit-Service-Worker-Cache fehlt').toBe(true);
		expect(state.cached, 'Gefährliche/private URLs wurden in den Cache geschrieben').toEqual([]);
	});

	test('Clickjacking-Schutz blockiert Framing von Admin-Seiten, erlaubt aber den vorgesehenen Feedback-Embed', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		const harnessName = `e2e_frame_harness_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.html`;
		const harnessPath = path.join(PROJECT_ROOT, harnessName);
		fs.writeFileSync(harnessPath, `<!doctype html><html><body>
<iframe id="stats" src="/blog/stats.php"></iframe>
<iframe id="feedback" src="/blog/feedback.php?embed=1"></iframe>
<iframe id="questions" src="/blog/questions.php"></iframe>
</body></html>`);
		const problems = [];
		try {
			await page.goto(new URL(harnessName, BASE_URL).toString(), { waitUntil: 'domcontentloaded', timeout: 60000 });
			await page.waitForTimeout(2000);
			const frames = await page.evaluate(() => {
				const read = (id) => {
					const frame = document.getElementById(id);
					let text = '';
					let accessible = false;
					try {
						const doc = frame && frame.contentDocument;
						accessible = !!doc;
						text = doc && doc.body ? String(doc.body.innerText || '') : '';
					} catch (e) {
						accessible = false;
					}
					return { accessible, text };
				};
				return { stats: read('stats'), feedback: read('feedback'), questions: read('questions') };
			});
			if (frames.stats.text.includes('Access only with the administrator password') || frames.stats.text.includes('Sign out')) {
				problems.push('blog/stats.php wurde trotz X-Frame-Options/CSP in einen Frame geladen');
			}
			if (frames.questions.text.includes('Sign in through the analytics dashboard first') || frames.questions.text.includes('Sign out')) {
				problems.push('blog/questions.php wurde trotz X-Frame-Options/CSP in einen Frame geladen');
			}
			if (!frames.feedback.accessible || !frames.feedback.text.includes('The same password as the analytics dashboard')) {
				problems.push('blog/feedback.php?embed=1 ist im vorgesehenen same-origin Embed nicht nutzbar');
			}
		} finally {
			try { fs.unlinkSync(harnessPath); } catch (e) {}
		}

		expect(problems.slice(0, 20), `Clickjacking-/Framing-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Browser gibt HttpOnly-Admin-/Session-Cookies nicht an JavaScript frei und scoped sie auf /blog/', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		await withTempPassword(async (password) => {
			const problems = [];
			await loginWithBrowser(page, password);
			const result = await page.evaluate(() => ({
				adminVisible: document.body.innerText.includes('Sign out'),
				cookieString: document.cookie,
				passwordInputs: document.querySelectorAll('input[type="password"]').length
			}));
			if (!result.adminVisible) problems.push('Admin-Dashboard nach Login nicht sichtbar');
			for (const name of ['mnstats', 'mn_stats_admin', 'mn_stats_exclude']) {
				if (new RegExp('(?:^|;\\s*)' + name + '=').test(result.cookieString)) {
					problems.push(`${name} ist trotz HttpOnly über document.cookie lesbar`);
				}
			}
			const cookies = await page.context().cookies();
			for (const name of ['mnstats', 'mn_stats_admin']) {
				const cookie = cookies.find((item) => item.name === name);
				if (!cookie) {
					problems.push(`Cookie ${name} fehlt nach Login`);
					continue;
				}
				if (!cookie.httpOnly) problems.push(`Cookie ${name} ist nicht HttpOnly`);
				if (!String(cookie.path || '').startsWith('/blog')) {
					problems.push(`Cookie ${name} hat unerwarteten Path ${cookie.path}`);
				}
				if (String(cookie.path || '') === '/') problems.push(`Cookie ${name} ist zu breit auf / gesetzt`);
			}
			if (result.passwordInputs !== 0) problems.push('Passwortfeld ist nach Login weiterhin sichtbar');

			expect(problems.slice(0, 30), `HttpOnly-/Cookie-Scope-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('Browser persistiert das Admin-Passwort nicht in URL, DOM, Storage oder History', async ({ page }) => {
		test.setTimeout(180000);
		page.__asanaiAllowBrowserErrors = true;
		await withTempPassword(async (password) => {
			const problems = [];
			await loginWithBrowser(page, password);
			const result = await page.evaluate((secret) => {
				const values = Array.from(document.querySelectorAll('input, textarea')).map((el) => String(el.value || ''));
				const local = [];
				for (let i = 0; i < localStorage.length; i++) local.push(localStorage.key(i) + '=' + localStorage.getItem(localStorage.key(i)));
				const session = [];
				for (let i = 0; i < sessionStorage.length; i++) session.push(sessionStorage.key(i) + '=' + sessionStorage.getItem(sessionStorage.key(i)));
				const resources = performance.getEntriesByType ? performance.getEntriesByType('resource').map((entry) => entry.name) : [];
				return {
					inHtml: document.documentElement.outerHTML.includes(secret),
					inText: document.body.innerText.includes(secret),
					inUrl: location.href.includes(secret),
					inValues: values.some((value) => value.includes(secret)),
					inLocalStorage: local.some((entry) => entry.includes(secret)),
					inSessionStorage: session.some((entry) => entry.includes(secret)),
					inResources: resources.some((entry) => entry.includes(secret)),
					inHistoryState: JSON.stringify(history.state || null).includes(secret),
					inWindowName: String(window.name || '').includes(secret)
				};
			}, password);
			for (const [key, value] of Object.entries(result)) {
				if (value) problems.push(`Passwort gefunden in ${key}`);
			}
			expect(problems.slice(0, 20), `Passwort-Persistenz-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});
});
