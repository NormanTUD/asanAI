const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { BASE_URL, PROJECT_ROOT, PHP_ERROR_PATTERN, requestGetWithRetry } = require('../../helpers');

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;
const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', 'function checkElementsInAllowedTypes', 'function _js', 'e2eOverlayInit'];

function hasAny(text, markers) {
	return markers.find((marker) => String(text || '').includes(marker));
}

function extractCsrf(html) {
	const match = String(html || '').match(/name="csrf"\s+value="([^"]+)"/);
	return match ? match[1] : '';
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
	const password = `e2e-stored-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	try {
		fs.writeFileSync(passwordFile, password + '\n', { mode: 0o644 });
		fs.chmodSync(passwordFile, 0o644);
	} catch (e) {
		console.log('[stored-security-test] Passwortdatei nicht schreibbar, Test wird übersprungen: ' + e.message);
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
			console.log('[stored-security-test] Passwortdatei konnte nicht wiederhergestellt werden: ' + e.message);
		}
	}
}

test.describe('Stored-XSS in Admin-Feedback, Lesson-Shell-Array-Robustheit, statische HTTP-Server-Sinks', () => {
	test('Gespeichertes Feedback mit XSS-Payloads wird im Admin-Dashboard escaped und sicher gelöscht', async ({ request }) => {
		test.setTimeout(180000);
		try {
			if (fs.existsSync('/var/www')) {
				fs.mkdirSync('/var/www/.asanai-blog', { recursive: true, mode: 0o777 });
				fs.chmodSync('/var/www/.asanai-blog', 0o777);
			}
		} catch (e) {}
		await withTempPassword(async (password) => {
			const problems = [];
			const pageResponse = await request.get('blog/transformer', { failOnStatusCode: false, timeout: 25000 });
			const pageBody = await pageResponse.text().catch(() => '');
			const configMatch = pageBody.match(/window\.__MNFeedback=(\{[^\n]*\});/);
			if (!configMatch) {
				console.log('[stored-security-test] Feedback-Konfiguration nicht verfügbar (DB nicht schreibbar); Test übersprungen');
				return;
			}
			const config = JSON.parse(configMatch[1]);
			const marker = `stored-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
			const payload = `<img src=x onerror="window.__fb_stored_xss=1"><script>window.__fb_stored_xss=2</script>`;
			let feedbackId = 0;
			let adminBody = '';

			try {
				const post = await request.post('blog/feedback_track.php', {
					headers: { 'Content-Type': 'application/json' },
					data: JSON.stringify({
						path: config.slug,
						token: config.token,
						reaction: 'helpful',
						comment: `comment ${marker} ${payload}`,
						block_text: `block ${marker} ${payload}`,
						block_html: `<p>${payload}<b>allowed</b></p>`,
						selection: { text: `selection ${marker} ${payload}`, html: `<span>${payload}</span>` }
					}),
					failOnStatusCode: false,
					timeout: 20000
				});
				const postBody = await post.text().catch(() => '');
				if (post.status() >= 500) problems.push(`feedback_track: HTTP ${post.status()}`);
				if (PHP_ERROR_PATTERN.test(postBody)) problems.push('feedback_track: PHP error text');
				if (SQL_ERROR_PATTERN.test(postBody)) problems.push('feedback_track: SQL error text');
				try {
					const parsed = JSON.parse(postBody);
					if (!parsed.ok) problems.push(`feedback_track: nicht gespeichert (${postBody.slice(0, 120)})`);
					feedbackId = Number(parsed.id || 0);
				} catch (e) {
					problems.push('feedback_track: ungültiges JSON');
				}

				const loginPage = await request.get('blog/stats.php', { failOnStatusCode: false, timeout: 20000 });
				const loginHtml = await loginPage.text().catch(() => '');
				const csrf = extractCsrf(loginHtml);
				if (!csrf) {
					problems.push('Login: CSRF-Token fehlt');
				} else {
					const login = await request.post('blog/stats.php', {
						form: { action: 'login', password, csrf },
						failOnStatusCode: false,
						timeout: 20000
					});
					if (login.status() >= 500) problems.push(`Login: HTTP ${login.status()}`);

					const adminPage = await request.get(
						`blog/feedback.php?embed=1&tab=all&path=${encodeURIComponent(config.slug)}`,
						{ failOnStatusCode: false, timeout: 20000 }
					);
					adminBody = await adminPage.text().catch(() => '');
					if (adminPage.status() !== 200) problems.push(`Feedback-Admin: HTTP ${adminPage.status()}`);
					if (PHP_ERROR_PATTERN.test(adminBody)) problems.push('Feedback-Admin: PHP error text');
					if (SQL_ERROR_PATTERN.test(adminBody)) problems.push('Feedback-Admin: SQL error text');
					if (!adminBody.includes(marker)) problems.push('Feedback-Admin: gespeicherter Marker nicht sichtbar');
					for (const raw of [
						`<img src=x onerror="window.__fb_stored_xss=1">`,
						`<script>window.__fb_stored_xss=2</script>`,
						`onerror="window.__fb_stored_xss=1"`,
						`<script>window.__fb_stored_xss`
					]) {
						if (adminBody.includes(raw)) problems.push(`Feedback-Admin: unescaped Payload ${raw}`);
					}
					if (!adminBody.includes('&lt;img src=x onerror=')) problems.push('Feedback-Admin: HTML-Escaping des Kommentars/Blocks fehlt');
					if (adminBody.includes('window.__fb_stored_xss=2</script>')) problems.push('Feedback-Admin: Script-Tag nicht escaped');

					const csrfAdmin = extractCsrf(adminBody);
					if (feedbackId > 0 && csrfAdmin) {
						const del = await request.post('blog/feedback.php?embed=1', {
							form: { action: 'delete', id: String(feedbackId), csrf: csrfAdmin },
							failOnStatusCode: false,
							timeout: 20000
						});
						if (del.status() >= 500) problems.push(`Feedback löschen: HTTP ${del.status()}`);
						const delBody = await del.text().catch(() => '');
						if (PHP_ERROR_PATTERN.test(delBody)) problems.push('Feedback löschen: PHP error text');
					} else if (feedbackId > 0) {
						problems.push('Feedback löschen: CSRF-Token im Admin-Dashboard nicht gefunden');
					}
				}
			} finally {
				if (feedbackId > 0 && adminBody) {
					const csrfAdmin = extractCsrf(adminBody);
					if (csrfAdmin) {
						await request.post('blog/feedback.php?embed=1', {
							form: { action: 'delete', id: String(feedbackId), csrf: csrfAdmin },
							failOnStatusCode: false,
							timeout: 20000
						}).catch(() => null);
					}
				}
			}

			expect(problems.slice(0, 40), `Stored-Feedback-XSS-Probleme:\n${problems.join('\n')}`).toEqual([]);
		});
	});

	test('Lesson-Shell verarbeitet Array-Parameter in showall/open auf allen Lektionen ohne Fehler oder Crash', async ({ request }) => {
		test.setTimeout(420000);
		const blogDir = path.join(PROJECT_ROOT, 'blog');
		const special = new Set([
			'index.php', 'index_full.php', 'functions.php', 'asanai_blog_proxy.php',
			'stats.php', 'feedback.php', 'feedback_track.php', 'track.php',
			'ask.php', 'questions.php', 'image.php', 'headings.php', 'search.php'
		]);
		const lessons = fs.readdirSync(blogDir)
			.filter((name) => name.endsWith('.php') && !special.has(name) && !name.startsWith('.'))
			.sort();
		const payload = '"><svg/onload=window.__lesson_array_xss=1><script>window.__lesson_array_xss=2</script>';
		const query = new URLSearchParams();
		query.append('showall[]', payload);
		query.append('showall[a][b]', payload);
		query.append('open[]', payload);
		query.append('open[a][b]', payload);
		const problems = [];
		let checked = 0;

		for (let offset = 0; offset < lessons.length; offset += 4) {
			await Promise.all(lessons.slice(offset, offset + 4).map(async (name) => {
				const slug = name.slice(0, -4);
				try {
					const response = await requestGetWithRetry(request, `${BASE_URL.replace(/\/+$/, '')}/blog/${slug}?${query.toString()}`, {
						failOnStatusCode: false,
						timeout: 30000
					});
					checked++;
					const headers = response.headers();
					const body = await response.text().catch(() => '');
					if (response.status() >= 500) problems.push(`${name}: HTTP ${response.status()}`);
					if (PHP_ERROR_PATTERN.test(body)) problems.push(`${name}: PHP error text`);
					if (SQL_ERROR_PATTERN.test(body)) problems.push(`${name}: SQL error text`);
					if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${name}: sensitiver Marker`);
					if (/^\s*<\?php\b/.test(body)) problems.push(`${name}: PHP-Quellcode geleakt`);
					if (headers['x-injected'] || headers['pwned']) problems.push(`${name}: Header-Injection`);
					if (String(headers['content-type'] || '').toLowerCase().includes('text/html') && body.includes(payload)) {
						problems.push(`${name}: unescaped Array-Payload in HTML`);
					}
					if (hasAny(body, ['window.__lesson_array_xss=2</script>', '<svg/onload=window.__lesson_array_xss=1'])) {
						problems.push(`${name}: XSS-Payload im HTML`);
					}
				} catch (e) {
					problems.push(`${name}: request failed: ${e.message}`);
				}
			}));
		}

		expect(checked).toBeGreaterThan(60);
		expect(problems.slice(0, 50), `Lesson-Shell-Array-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});

	test('Statischer Audit: keine direkten HTTP-Server-Superglobals in Ausgabe, Headern oder Cookies', async () => {
		test.setTimeout(120000);
		const skipPrefixes = [
			'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
			'libs', 'tf', 'poster', 'screens', 'presentation',
			'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
			'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
			'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
			'blog/history_presentation', 'blog/llm_interpretability_papers'
		];
		const excluded = (rel) => skipPrefixes.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
			|| rel.split('/').some((segment) => segment.startsWith('.'));
		const files = [];
		const walk = (dir) => {
			for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
				if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
				const full = path.join(dir, entry.name);
				const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
				if (!rel || excluded(rel)) continue;
				if (entry.isDirectory()) walk(full);
				else if (entry.isFile() && entry.name.endsWith('.php')) files.push(rel);
			}
		};
		walk(PROJECT_ROOT);

		const patterns = [
			{ name: 'echo-http-server', re: /\b(?:echo|print|printf)\s*(?:\(\s*)?[^;\n]*\$_SERVER\s*\[\s*['"]HTTP_/i },
			{ name: 'header-http-server', re: /\bheader\s*\([^;]*\$_SERVER\s*\[\s*['"]HTTP_/i },
			{ name: 'setcookie-http-server', re: /\bsetcookie\s*\([^;]*\$_SERVER\s*\[\s*['"]HTTP_/i },
			{ name: 'header-request-uri', re: /\bheader\s*\([^;]*\$_SERVER\s*\[\s*['"]REQUEST_URI/i },
			{ name: 'cookie-http-server-danger', re: /\$_(?:GET|POST|REQUEST|COOKIE)\s*\[[^\]]+\][^;\n]*(?:header|setcookie)\s*\(/i }
		];
		const violations = [];
		let scannedBlocks = 0;

		for (const rel of files) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			const blockRegex = /<\?php([\s\S]*?)(?:\?>|$)/g;
			let blockMatch;
			while ((blockMatch = blockRegex.exec(source)) !== null) {
				scannedBlocks++;
				const block = blockMatch[1];
				const baseLine = source.slice(0, blockMatch.index).split(/\r?\n/).length;
				for (const pattern of patterns) {
					const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
					let match;
					while ((match = regex.exec(block)) !== null) {
						const line = baseLine + block.slice(0, match.index).split(/\r?\n/).length - 1;
						const snippet = block.slice(match.index, match.index + 140).split(/\r?\n/)[0].trim();
						violations.push({ file: rel, line, name: pattern.name, snippet });
					}
				}
			}
		}

		expect(scannedBlocks).toBeGreaterThan(100);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `HTTP-Server-Superglobal-Auffälligkeiten:\n${message}`).toEqual([]);
	});
});
