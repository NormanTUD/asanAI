import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
	const match = arg.match(/^--([^=]+)=(.*)$/);
	return match ? [match[1], match[2]] : [arg.replace(/^--/, ''), '1'];
}));

function walkSpecs(dir, out = []) {
	if (!fs.existsSync(dir)) return out;
	for (const name of fs.readdirSync(dir).sort()) {
		const full = path.join(dir, name);
		const stat = fs.statSync(full);
		if (stat.isDirectory()) walkSpecs(full, out);
		else if (name.endsWith('.spec.js')) out.push(full);
	}
	return out;
}

const specFiles = walkSpecs(path.join(__dirname, 'specs'))
	.map((file) => path.relative(__dirname, file).replace(/\\/g, '/'))
	.sort();
const specContents = new Map();
for (const relative of specFiles) {
	try { specContents.set(relative, fs.readFileSync(path.join(__dirname, relative), 'utf8')); } catch (e) { specContents.set(relative, ''); }
}

const changedFile = args.files || process.env.E2E_CHANGED_FILES_FILE || '';
let changed = [];
if (changedFile && fs.existsSync(changedFile)) {
	changed = fs.readFileSync(changedFile, 'utf8').split(/\r?\n/).map((line) => line.trim().replace(/\\/g, '/')).filter(Boolean);
} else if (args['changed-files']) {
	changed = String(args['changed-files']).split(',').map((line) => line.trim().replace(/\\/g, '/')).filter(Boolean);
}
changed = Array.from(new Set(changed));
if (!changed.length) {
	if (process.env.E2E_VERBOSE_LOGS === '1') console.error('[Changed] Keine geänderten Dateien gefunden.');
	process.exit(0);
}

const ALL_TRIGGER_RE = [
	/^index\.php$/,
	/^functions\.php$/,
	/^initializing\.php$/,
	/^main\.js$/,
	/^variables\.js$/,
	/^model\.js$/,
	/^train\.js$/,
	/^predict\.js$/,
	/^data\.js$/,
	/^data_origin\.js$/,
	/^gui\.js$/,
	/^layers_gui\.js$/,
	/^updated_page\.js$/,
	/^summary\.js$/,
	/^python_code\.js$/,
	/^csv\.js$/,
	/^custom_images\.js$/,
	/^translations\.(?:php|js)$/,
	/^php_files\//,
	/^tabs\//,
	/^css\//,
	/^visualizer\//,
	/^api\//,
	/^\.htaccess$/,
	/^manifest\.json$/,
	/^sw\.js$/,
	/^pwa\.js$/,
	/^offline\.html$/,
	/^tests\/e2e\/(?:helpers\.js|fixtures\.js|global-setup\.js|playwright\.config\.js|run-docker\.sh|docker-entrypoint\.sh|progress-reporter\.js|console-ui\.js|build-test-graph\.mjs|order-tests\.mjs|test-graph\.config\.json|test-graph\.json|test-locks\.js|asanai-control-server\.mjs|asanai-control\.html|asanai-background\.html|select-tests\.mjs|spec-groups\.json|test-stats\.mjs|js-coverage-report\.mjs|php-coverage-report\.mjs|php_coverage_bootstrap\.php|package\.json|Dockerfile)$/
];

function addReferencing(token, selected) {
	for (const [relative, content] of specContents) {
		if (content.includes(token)) selected.add(relative);
	}
}

const selected = new Set();
let selectAll = false;

for (const file of changed) {
	if (!file) continue;
	const normalized = file.replace(/^\.\//, '');
	if (ALL_TRIGGER_RE.some((pattern) => pattern.test(normalized))) {
		selectAll = true;
		break;
	}
	if (normalized.startsWith('tests/e2e/specs/') && normalized.endsWith('.spec.js')) {
		const relative = normalized.slice('tests/e2e/'.length);
		if (specFiles.includes(relative)) selected.add(relative);
		continue;
	}
	if (/^[^/]+\.(?:php|js)$/.test(normalized) || /^traindata\//.test(normalized)) {
		addReferencing(normalized, selected);
		if (/^[^/]+\.(?:php|js)$/.test(normalized)) {
			addReferencing(normalized.replace(/\.(?:php|js)$/, ''), selected);
		}
		continue;
	}
	if (/\.(?:png|jpe?g|gif|svg|ico|woff2?|ttf|pdf|y4m)$/i.test(normalized)) continue;
	if (normalized.startsWith('tests/') || /\.(?:php|sh|sql)$/i.test(normalized)) {
		selectAll = true;
		break;
	}
}

if (selectAll) {
	for (const relative of specFiles) selected.add(relative);
}

const result = Array.from(selected).sort();
if (process.env.E2E_VERBOSE_LOGS === '1') console.error(`[Changed] ${changed.length} geänderte Datei(en) → ${result.length} relevante Spec(s)${selectAll ? ' (alle, wegen gemeinsamer Datei)' : ''}`);
if (process.env.E2E_VERBOSE_LOGS === '1') for (const relative of result) console.error(`[Changed]   - ${relative}`);
process.stdout.write(result.join('\n') + (result.length ? '\n' : ''));
