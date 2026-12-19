const fs = require('fs');
const path = require('path');
const { test, expect } = require('../../fixtures');
const { PROJECT_ROOT } = require('../../helpers');

const SKIP_PREFIXES = [
	'.git', 'tests', 'e2e-artifacts', 'debuglogs', 'matomo', 'cosmo_ok', 'node_modules',
	'libs', 'tf', 'poster', 'screens',
	'blog/tests', 'blog/tools', 'blog/vendor', 'blog/rag', 'blog/rag_data', 'blog/todo',
	'blog/test', 'blog/coq', 'blog/nanoGPT', 'blog/lndw', 'blog/lndw_history', 'blog/py',
	'blog/darkmode-ci', 'blog/analytics_data', 'blog/facts', 'blog/atlas_data',
	'blog/history_presentation', 'blog/llm_interpretability_papers',
	'presentation/Graphics', 'presentation/new_graphics'
];

const DANGEROUS_PHP_PATTERNS = [
	{ name: 'eval-variable', re: /\beval\s*\(\s*\$/ },
	{ name: 'include-superglobal', re: /\b(?:include|require)(?:_once)?\s*\(?\s*\$_/ },
	{ name: 'command-exec', re: /\b(?:system|shell_exec|passthru|proc_open|popen)\s*\(/ },
	{ name: 'exec-call', re: /(?:^|[^>])\bexec\s*\(/i },
	{ name: 'unserialize', re: /\bunserialize\s*\(/ },
	{ name: 'create-function', re: /\bcreate_function\s*\(/ },
	{ name: 'extract-superglobal', re: /\bextract\s*\(\s*\$_/ },
	{ name: 'parse-str-one-arg', re: /\bparse_str\s*\(\s*\$[A-Za-z_][A-Za-z0-9_]*\s*\)/ },
	{ name: 'direct-echo-superglobal', re: /\b(?:echo|print|printf)\s+(?:\(\s*)?\$_(?:GET|POST|REQUEST|COOKIE)\b/i },
	{ name: 'short-echo-superglobal', re: /<\?=\s*\$_(?:GET|POST|REQUEST|COOKIE)\b/i },
	{ name: 'header-superglobal', re: /\bheader\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
	{ name: 'file-read-superglobal', re: /\b(?:file_get_contents|readfile|fopen)\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
	{ name: 'file-write-superglobal', re: /\b(?:file_put_contents|fwrite|move_uploaded_file|copy|rename|unlink)\s*\([^;]*\$_(?:GET|POST|REQUEST|COOKIE)/i },
	{ name: 'sql-superglobal', re: /\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^;\n]{0,250}\$_(?:GET|POST|REQUEST|COOKIE)/i },
	{ name: 'display-errors-on', re: /display_errors\s*[=,]\s*['"]?(?:1|On)/i },
	{ name: 'phpinfo', re: /\bphpinfo\s*\(/i },
	{ name: 'mysql-legacy', re: /\b(?:mysql|mysqli)_(?:query|real_escape_string)\s*\(/i },
	{ name: 'preg-eval-modifier', re: /preg_replace\s*\(\s*['"][^'"]*\/[a-z]*e[a-z]*['"]/i },
	{ name: 'echo-host-header', re: /\b(?:echo|print)\s+(?:\(\s*)?\$_SERVER\s*\[\s*['"]HTTP_HOST['"]\s*\]/i }
];

const ALLOWED_PHP_SINKS = [
	{ file: 'functions.php', name: 'command-exec', snippet: /shell_exec\("git log -n 1 --pretty=format:%H -- \$file \| cat"\)/ },
	{ file: 'traindata/zip.php', name: 'command-exec', snippet: /system\(\$command, \$returnCode\)/ },
	{ file: 'php_files/current_status.php', name: 'command-exec', snippet: /system\(/ }
];

const DANGEROUS_JS_PATTERNS = [
	{ name: 'localStorage-clear', re: /\blocalStorage\.clear\s*\(/ },
	{ name: 'sessionStorage-clear', re: /\bsessionStorage\.clear\s*\(/ },
	{ name: 'new-function', re: /\bnew\s+Function\s*\(/ },
	{ name: 'eval-dynamic-source', re: /\beval\s*\(\s*(?:location|window\.location|URLSearchParams|document\.|localStorage|sessionStorage|atob\(|decodeURIComponent|unescape\()/i },
	{ name: 'document-cookie-from-url', re: /document\.cookie\s*=\s*[^;\n]*(?:location\.|URLSearchParams|document\.referrer)/i },
	{ name: 'external-fetch-literal', re: /(?:fetch|XMLHttpRequest\.open)\s*\(\s*['"](?:https?:)?\/\//i },
	{ name: 'innerhtml-from-untrusted-source', re: /\.innerHTML\s*=\s*[^;\n]*(?:location\.(?:search|hash|href)|URLSearchParams|document\.(?:referrer|cookie)|localStorage|sessionStorage)/i }
];

const ALLOWED_JS_SINKS = [
	{ file: 'data.js', name: 'new-function' },
	{ file: 'blog/eoy/demos/deep3d.js', name: 'new-function' }
];

function isExcluded(rel) {
	return SKIP_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix + '/'))
		|| rel.split('/').some((segment) => segment.startsWith('.'));
}

function discoverSource(extension) {
	const results = [];
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
			const full = path.join(dir, entry.name);
			const rel = path.relative(PROJECT_ROOT, full).replace(/\\/g, '/');
			if (!rel || isExcluded(rel)) continue;
			if (entry.isDirectory()) walk(full);
			else if (entry.isFile() && entry.name.endsWith(extension)) results.push(rel);
		}
	};
	walk(PROJECT_ROOT);
	return results.sort();
}

function findMatches(rel, text, patterns) {
	const results = [];
	const lines = text.split(/\r?\n/);
	for (const pattern of patterns) {
		const regex = new RegExp(pattern.re.source, pattern.re.flags.includes('g') ? pattern.re.flags : pattern.re.flags + 'g');
		let match;
		while ((match = regex.exec(text)) !== null) {
			const lineNumber = text.slice(0, match.index).split(/\r?\n/).length;
			results.push({
				file: rel,
				name: pattern.name,
				line: lineNumber,
				snippet: (lines[lineNumber - 1] || '').trim()
			});
		}
	}
	return results;
}

test.describe('Statischer Sicherheits-Audit für zukünftige und bestehende PHP-/JS-Risiken', () => {
	test('scannt automatisch allen serverseitigen PHP-Code auf gefährliche Sinks und Taint-Muster', async () => {
		test.setTimeout(120000);
		const files = discoverSource('.php');
		const violations = [];
		let scannedBlocks = 0;

		for (const rel of files) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			const blockRegex = /<\?php([\s\S]*?)(?:\?>|$)/g;
			let blockMatch;
			while ((blockMatch = blockRegex.exec(source)) !== null) {
				scannedBlocks++;
				const before = source.slice(0, blockMatch.index + 5);
				const baseLine = before.split(/\r?\n/).length - 1;
				const block = blockMatch[1];
				const matches = findMatches(rel, block, DANGEROUS_PHP_PATTERNS);
				for (const match of matches) {
					const allowed = ALLOWED_PHP_SINKS.some((allow) => (
						allow.file === match.file
						&& allow.name === match.name
						&& (!allow.snippet || allow.snippet.test(match.snippet))
					));
					if (!allowed) {
						violations.push({
							file: rel,
							name: match.name,
							line: baseLine + match.line,
							snippet: match.snippet
						});
					}
				}
			}
		}

		expect(scannedBlocks).toBeGreaterThan(50);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Gefährliche PHP-Sinks gefunden:\n${message}`).toEqual([]);
	});

	test('scannt automatisch allen first-party JavaScript-Code auf unsichere dynamische Senken', async () => {
		test.setTimeout(120000);
		const files = discoverSource('.js').filter((rel) => !/\.min\.js$/i.test(rel));
		const violations = [];
		let scanned = 0;

		for (const rel of files) {
			const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
			scanned++;
			const matches = findMatches(rel, source, DANGEROUS_JS_PATTERNS);
			for (const match of matches) {
				const allowed = ALLOWED_JS_SINKS.some((allow) => allow.file === match.file && allow.name === match.name);
				if (!allowed) violations.push(match);
			}
		}

		expect(scanned).toBeGreaterThan(40);
		const message = violations.slice(0, 50).map((v) => `${v.file}:${v.line} [${v.name}] ${v.snippet}`).join('\n');
		expect(violations.slice(0, 50), `Gefährliche JS-Sinks gefunden:\n${message}`).toEqual([]);
	});

	test('prüft Sicherheitsheader für Admin-/Session-Seiten und Root-App auf Clickjacking/CSP/nosniff', async ({ request }) => {
		test.setTimeout(120000);
		const problems = [];
		const adminPages = ['blog/stats.php', 'blog/feedback.php?embed=1', 'blog/questions.php'];
		for (const page of adminPages) {
			const response = await request.get(page, { failOnStatusCode: false, timeout: 20000 });
			const headers = response.headers();
			const csp = String(headers['content-security-policy'] || '');
			if (!headers['x-frame-options']) problems.push(`${page}: X-Frame-Options fehlt`);
			if (!csp) problems.push(`${page}: Content-Security-Policy fehlt`);
			if (/unsafe-eval/i.test(csp)) problems.push(`${page}: CSP erlaubt unsafe-eval`);
			if (!/frame-ancestors/i.test(csp)) problems.push(`${page}: CSP frame-ancestors fehlt`);
			if (!String(headers['x-content-type-options'] || '').toLowerCase().split(/\s*,\s*/).includes('nosniff')) problems.push(`${page}: nosniff fehlt`);
			const cache = String(headers['cache-control'] || '').toLowerCase();
			if (!cache.includes('no-store') && !cache.includes('no-cache')) problems.push(`${page}: Cache-Control no-store/no-cache fehlt`);
		}

		const root = await request.get('index.php');
		const rootHeaders = root.headers();
		if (rootHeaders['cross-origin-opener-policy'] !== 'same-origin') problems.push('index.php: COOP fehlt');
		if (rootHeaders['cross-origin-embedder-policy'] !== 'require-corp') problems.push('index.php: COEP fehlt');
		if (rootHeaders['x-content-type-options'] !== 'nosniff') problems.push('index.php: nosniff fehlt');
		if (!rootHeaders['referrer-policy']) problems.push('index.php: Referrer-Policy fehlt');

		expect(problems, `Sicherheitsheader-Probleme:\n${problems.join('\n')}`).toEqual([]);
	});
});
