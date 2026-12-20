const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { PROJECT_ROOT, PHP_ERROR_PATTERN, requestGetWithRetry } = require('../../helpers');

const SKIP_PREFIXES = [
	'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
	'libs', 'tf', 'poster', 'screens',
	'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
	'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
	'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
	'blog/history_presentation', 'blog/llm_interpretability_papers',
	'presentation/Graphics', 'presentation/new_graphics'
];

const SKIP_URLS = new Set([
	'error.php',
	'blog/asanai_blog_proxy.php'
]);

const SPECIAL_BLOG_GET_PATHS = new Set([
	'blog/stats.php',
	'blog/feedback.php',
	'blog/feedback_track.php',
	'blog/track.php',
	'blog/ask.php',
	'blog/questions.php'
]);

const COMMON_GET_PARAMS = [
	'q', 'id', 'page', 'path', 'lang', 'dataset', 'name', 'url', 'redirect', 'next', 'return',
	'file', 'view', 'tab', 'action', 'search', 'code', 'datum', 'date', 'height', 'slug',
	'lesson', 'f', 'w', 'h', 'fmt', 'ar', 'mode', 'theme', 'embed', 'open', 'range', 'status',
	'health', 'grounded', 'reaction', 'sort', 'order', 'format', 'callback', 'template'
];

const SQL_ERROR_PATTERN = /(?:SQLSTATE\[|PDOException|mysqli_sql_exception|SQLite3?Exception|sqlite3?\.? error|unrecognized token:|You have an error in your SQL|SQL syntax[^<]{0,80}(?:error|near)|near\s+"[^"]+":\s+syntax error)/i;

const SENSITIVE_MARKERS = ['root:x:0:0', '[core]', 'REF: refs/', 'LOCAL_PORT', 'function checkElementsInAllowedTypes', 'function _js'];

function isExcluded(rel) {
	return SKIP_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
		|| rel.split('/').some((segment) => segment.startsWith('.'));
}

function discoverFiles(extensions) {
	const results = [];
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
			const full = path.join(dir, entry.name);
			const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
			if (!rel || isExcluded(rel)) continue;
			if (entry.isDirectory()) {
				walk(full);
			} else if (entry.isFile() && extensions.includes(path.extname(entry.name).toLowerCase())) {
				results.push(rel);
			}
		}
	};
	walk(PROJECT_ROOT);
	return results.sort();
}

function urlForFile(rel) {
	if (rel.startsWith('blog/') && rel.endsWith('.php') && !SPECIAL_BLOG_GET_PATHS.has(rel)) {
		return rel.slice(0, -4);
	}
	return rel;
}

function hasAny(text, markers) {
	return markers.find((marker) => text.includes(marker));
}

async function runInBatches(items, batchSize, worker) {
	for (let index = 0; index < items.length; index += batchSize) {
		await Promise.all(items.slice(index, index + batchSize).map(worker));
	}
}

function extractGetParams(rel, includeCommon) {
	const params = new Set();
	const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
	const regex = /\$_(?:GET|REQUEST)\s*\[\s*['"]([A-Za-z0-9_.-]+)['"]\s*\]/g;
	let match;
	while ((match = regex.exec(source)) !== null && params.size < 35) {
		params.add(match[1]);
	}
	if (includeCommon) {
		for (const name of COMMON_GET_PARAMS) {
			if (params.size >= 45) break;
			params.add(name);
		}
	} else if (rel.startsWith('blog/')) {
		for (const name of ['showall', 'open']) params.add(name);
	}
	return Array.from(params);
}

test.describe('Automatischer Sicherheits-Scan: alle Seiten, Parameter, Dateien und Unterseiten', () => {
	test('alle automatisch gefundenen PHP/HTML-Seiten laden ohne Serverfehler, Leaks oder Header-Lücken', async ({ request }) => {
		test.setTimeout(420000);
		const files = discoverFiles(['.php', '.html', '.htm']).filter((rel) => !SKIP_URLS.has(rel));
		const problems = [];
		let checked = 0;

		await runInBatches(files, 6, async (rel) => {
			const url = urlForFile(rel);
			try {
				const response = await requestGetWithRetry(request, url, { failOnStatusCode: false, timeout: 20000 });
				checked++;
				const status = response.status();
				const headers = response.headers();
				const body = await response.text().catch(() => '');
				if (status >= 500) problems.push(`${rel} (${url}): HTTP ${status}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel} (${url}): PHP error text in response`);
				if (/^\s*<\?php/i.test(body)) problems.push(`${rel} (${url}): PHP source code leaked`);
				const marker = hasAny(body, SENSITIVE_MARKERS);
				if (marker) problems.push(`${rel} (${url}): sensitive marker "${marker}" leaked`);
				if ((headers['content-type'] || '').toLowerCase().includes('text/html') && /Index of \//i.test(body)) {
					problems.push(`${rel} (${url}): directory listing exposed`);
				}
				const nosniff = String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/);
				if (!nosniff.includes('nosniff')) {
					problems.push(`${rel} (${url}): missing X-Content-Type-Options: nosniff`);
				}
				if (headers['x-powered-by']) {
					problems.push(`${rel} (${url}): exposes X-Powered-By`);
				}
			} catch (e) {
				problems.push(`${rel} (${url}): request failed: ${e.message}`);
			}
		});

		expect(checked, 'Es müssen automatisch viele Seiten gefunden und geprüft werden').toBeGreaterThan(40);
		expect(problems.slice(0, 40), `Sicherheits-/Stabilitätsprobleme auf automatisch gefundenen Seiten:\n${problems.join('\n')}`).toEqual([]);
	});

	test('fuzzet alle PHP-Endpunkte mit XSS-, SQLi- und Traversal-Payloads über automatisch erkannte GET-Parameter', async ({ request }) => {
		test.setTimeout(480000);
		const files = discoverFiles(['.php'])
			.filter((rel) => !SKIP_URLS.has(rel))
			.filter((rel) => rel !== 'blog/ask.php');
		const payloads = [
			{ name: 'xss', value: '"><svg/onload=window.__e2e_xss=1><script>window.__e2e_xss=2</script>' },
			{ name: 'sqli', value: '\' OR \'1\'=\'1\' -- ' },
			{ name: 'traversal', value: '../../../../../../etc/passwd' }
		];
		const problems = [];
		let requests = 0;

		const checkResponse = async (rel, url, label, options = {}) => {
			try {
				const response = await requestGetWithRetry(request, url, { failOnStatusCode: false, timeout: 20000, ...options });
				requests++;
				const status = response.status();
				const headers = response.headers();
				const body = await response.text().catch(() => '');
				const contentType = String(headers['content-type'] || '').toLowerCase();
				if (status >= 500) problems.push(`${rel} [${label}]: HTTP ${status}`);
				if (status === 414) problems.push(`${rel} [${label}]: Query zu lang (414)`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel} [${label}]: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${rel} [${label}]: SQL error text`);
				const marker = hasAny(body, SENSITIVE_MARKERS);
				if (marker) problems.push(`${rel} [${label}]: sensitive marker "${marker}"`);
				if (contentType.includes('text/html')) {
					if (body.includes('<script>window.__e2e_xss=2</script>') || body.includes('<svg/onload=window.__e2e_xss=1>')) {
						problems.push(`${rel} [${label}]: unescaped payload reflected in HTML`);
					}
				}
			} catch (e) {
				problems.push(`${rel} [${label}]: request failed: ${e.message}`);
			}
		};

		await runInBatches(files, 5, async (rel) => {
			const url = urlForFile(rel);
			const isBlogLesson = rel.startsWith('blog/');
			const params = extractGetParams(rel, !isBlogLesson);
			if (isBlogLesson && params.length <= 2) {
				const query = new URLSearchParams({
					q: payloads[0].value,
					search: payloads[1].value,
					path: payloads[2].value,
					lang: payloads[0].value,
					file: payloads[2].value,
					showall: payloads[0].value,
					open: payloads[1].value
				});
				await checkResponse(rel, `${url}?${query.toString()}`, 'combined');
				return;
			}
			for (const payload of payloads) {
				for (let offset = 0; offset < params.length; offset += 16) {
					const query = new URLSearchParams();
					for (const key of params.slice(offset, offset + 16)) query.set(key, payload.value);
					await checkResponse(rel, `${url}?${query.toString()}`, payload.name);
				}
			}
		});

		expect(requests).toBeGreaterThan(300);
		expect(problems.slice(0, 50), `Payload-Fuzzing schlug an:\n${problems.join('\n')}`).toEqual([]);
	});

	test('findet sensible Dateien, Dotfiles, Backups und Quellcode-Reste automatisch und prüft sie auf Web-Exposure', async ({ request }) => {
		test.setTimeout(240000);
		const sensitiveFiles = [];
		const walk = (dir) => {
			for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
				if (entry.name === '.git' || entry.name === 'matomo' || entry.name === 'cosmo_ok' || entry.name === 'tests' || entry.name === 'e2e-artifacts') continue;
				const full = path.join(dir, entry.name);
				const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
				if (entry.isDirectory()) {
					if (entry.name === 'node_modules' || entry.name === 'libs' || entry.name === 'tf') continue;
					walk(full);
					continue;
				}
				if (!entry.isFile()) continue;
				if (/^\./.test(entry.name)
					|| /\.(?:sqlite|sqlite3|db|log|bak|old|orig|swp|save|tmp)$/i.test(entry.name)
					|| /^(?:id_rsa|id_ed25519|Thumbs\.db)$/i.test(entry.name)) {
					sensitiveFiles.push(rel);
				}
			}
		};
		walk(PROJECT_ROOT);

		const backupPaths = [
			'index.php.bak', 'index.php~', 'index.php.old', 'index.php.save', 'index.php.swp',
			'.env.bak', '.env.local', '.env.production', '.DS_Store', 'Thumbs.db',
			'config.php', 'phpinfo.php', 'info.php', 'server-status', 'server-info', '.svn/entries',
			'composer.lock', 'package-lock.json', 'yarn.lock', 'web.config', 'crossdomain.xml',
			'.gitignore', '.dockerignore', 'AGENTS.md', 'CONTRIBUTING.md',
			'%2eenv', '.%65nv', '.ENV', '.git%2fconfig', '.gitignore%00.txt',
			'blog/.user.ini', 'blog/.search_cache.json', 'blog/analytics_data/analytics.sqlite',
			'index.php/../.env', 'libs/..%2f..%2f.env'
		];
		const problems = [];
		for (const rel of Array.from(new Set(sensitiveFiles.concat(backupPaths))).sort()) {
			try {
				const response = await request.get(rel, { failOnStatusCode: false, timeout: 15000 });
				const status = response.status();
				const body = await response.text().catch(() => '');
				if (status === 200) problems.push(`${rel}: HTTP 200 (direkt erreichbar)`);
				if (status >= 500) problems.push(`${rel}: HTTP ${status}`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${rel}: PHP error text`);
				const marker = hasAny(body, SENSITIVE_MARKERS.concat(['AWS_SECRET', 'DB_PASSWORD', 'PRIVATE KEY']));
				if (marker) problems.push(`${rel}: secret marker "${marker}" leaked`);
			} catch (e) {
				problems.push(`${rel}: request failed: ${e.message}`);
			}
		}
		expect(problems.slice(0, 40), `Sensible Dateien/Backups sind erreichbar:\n${problems.join('\n')}`).toEqual([]);
	});

	test('prüft Blog-APIs auf SQL-Injection, offene Redirects, CRLF-Header-Injection und kaputte JSON-Bodies', async ({ request }) => {
		test.setTimeout(240000);
		const problems = [];
		const sqlPayloads = [
			'\' OR \'1\'=\'1\' -- ',
			'"; DROP TABLE pageviews; --',
			'\' UNION SELECT password FROM users --'
		];
		const targets = [
			'blog/search.php',
			'blog/fact_lookup.php',
			'blog/stats.php',
			'blog/feedback.php',
			'blog/questions.php',
			'blog/headings.php',
			'blog/literature.php'
		];
		for (const target of targets) {
			for (const payload of sqlPayloads) {
				const qs = new URLSearchParams({ q: payload, search: payload, query: payload, path: payload, lesson: payload, lang: payload });
				const response = await request.get(`${target}?${qs.toString()}`, { failOnStatusCode: false, timeout: 20000 });
				const status = response.status();
				const body = await response.text().catch(() => '');
				if (status >= 500) problems.push(`${target}: HTTP ${status} für SQLi`);
				if (PHP_ERROR_PATTERN.test(body)) problems.push(`${target}: PHP error text`);
				if (SQL_ERROR_PATTERN.test(body)) problems.push(`${target}: SQL error text`);
				if (hasAny(body, SENSITIVE_MARKERS)) problems.push(`${target}: sensitive marker leaked`);
			}
		}

		const redirectTargets = [
			'blog/feedback.php',
			'blog/stats.php',
			'blog/questions.php',
			'cosmo/index.php'
		];
		for (const target of redirectTargets) {
			for (const parameter of ['url', 'redirect', 'next', 'return', 'continue', 'redirect_url']) {
				const qs = new URLSearchParams({ [parameter]: 'https://evil.example/phish', language: 'https://evil.example/phish' });
				const response = await request.get(`${target}?${qs.toString()}`, { failOnStatusCode: false, timeout: 15000 });
				const location = response.headers()['location'] || '';
				if (/^(?:https?:)?\/\/evil\.example/i.test(location)) {
					problems.push(`${target}?${parameter}: offener Redirect nach ${location}`);
				}
			}
		}

		for (const target of ['blog/stats.php', 'blog/feedback.php', 'blog/questions.php', 'cosmo/index.php']) {
			const response = await request.get(`${target}?x=%0d%0aX-Injected:%20yes`, { failOnStatusCode: false, timeout: 15000 });
			if (response.headers()['x-injected']) problems.push(`${target}: CRLF-Header-Injection`);
			const body = await response.text().catch(() => '');
			if (PHP_ERROR_PATTERN.test(body)) problems.push(`${target}: PHP error bei CRLF-Payload`);
		}

		const jsonBodies = [
			'{',
			'null',
			'[]',
			'{"question":',
			'{"action":"delete","id":"1 OR 1=1","password":"x"}',
			'{"event":"view","token":"' + 'a'.repeat(32) + '","sections":"x"}',
			'<script>window.__e2e_xss=3</script>',
			'A'.repeat(130000)
		];
		for (const target of ['blog/track.php', 'blog/feedback_track.php', 'blog/ask.php']) {
			for (const body of jsonBodies) {
				const response = await request.post(target, {
					headers: { 'Content-Type': 'application/json' },
					data: body,
					failOnStatusCode: false,
					timeout: 20000
				});
				const status = response.status();
				const text = await response.text().catch(() => '');
				if (status >= 500) problems.push(`${target}: HTTP ${status} bei kaputtem JSON`);
				if (PHP_ERROR_PATTERN.test(text)) problems.push(`${target}: PHP error text bei kaputtem JSON`);
				if (SQL_ERROR_PATTERN.test(text)) problems.push(`${target}: SQL error text bei kaputtem JSON`);
				if (hasAny(text, SENSITIVE_MARKERS)) problems.push(`${target}: sensitive marker bei kaputtem JSON`);
			}
		}

		expect(problems.slice(0, 50), `Blog-/API-Sicherheitsprobleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
