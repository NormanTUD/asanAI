import fs from 'fs';
import path from 'path';

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
	const match = arg.match(/^--([^=]+)=(.*)$/);
	return match ? [match[1], match[2]] : [arg.replace(/^--/, ''), '1'];
}));

const dir = args.dir || 'e2e-artifacts/php-coverage';
const summaryFile = args.summary || path.join(path.dirname(dir), 'e2e-php-coverage-summary.md');
const jsonFile = args.json || path.join(path.dirname(dir), 'e2e-php-coverage.json');
const projectRoot = path.resolve(args.root || '/var/www/html');

const EXCLUDED_PREFIXES = [
	'tests/',
	'matomo/',
	'cosmo/',
	'cosmo_ok/',
	'blog/',
	'libs/',
	'tf/'
];

function isExcluded(relative) {
	if (EXCLUDED_PREFIXES.some((prefix) => relative.startsWith(prefix))) return true;
	return !relative.endsWith('.php');
}

function relativePhpPath(rawPath) {
	const normalized = path.resolve(rawPath);
	const relative = path.relative(projectRoot, normalized).replace(/\\/g, '/');
	if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
	if (isExcluded(relative)) return null;
	return relative;
}

const files = new Map();

if (fs.existsSync(dir)) {
	for (const fileName of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) {
		let data;
		try { data = JSON.parse(fs.readFileSync(path.join(dir, fileName), 'utf8')); } catch (e) { continue; }
		for (const [rawFile, lineHits] of Object.entries(data || {})) {
			const relative = relativePhpPath(rawFile);
			if (!relative || !lineHits || typeof lineHits !== 'object') continue;
			if (!files.has(relative)) files.set(relative, new Map());
			const lines = files.get(relative);
			for (const [line, state] of Object.entries(lineHits)) {
				const lineNumber = Number(line);
				const stateNumber = Number(state);
				if (!Number.isFinite(lineNumber) || stateNumber === -2) continue;
				const previous = lines.get(lineNumber);
				if (stateNumber === 1 || previous === undefined) lines.set(lineNumber, stateNumber);
				else if (previous !== 1) lines.set(lineNumber, stateNumber);
			}
		}
	}
}

let totalLines = 0;
let coveredLines = 0;
const rows = [];
for (const [file, lines] of [...files.entries()].sort()) {
	const total = lines.size;
	const covered = [...lines.values()].filter((state) => state === 1).length;
	totalLines += total;
	coveredLines += covered;
	rows.push({ file, total, covered, percent: total ? (100 * covered / total) : 100 });
}

const overall = totalLines ? (100 * coveredLines / totalLines) : 0;
const summary = [
	'', '## PHP coverage (Xdebug + Playwright E2E)', '',
	`**Overall first-party PHP line coverage: ${overall.toFixed(1)}%** (${coveredLines} of ${totalLines} executable lines in ${rows.length} files)`, '',
	'| File | Coverage | Covered / Total |', '|---|---:|---:|',
	...rows.map((row) => `| \`${row.file}\` | ${row.percent.toFixed(1)}% | ${row.covered} / ${row.total} |`),
	''
].join('\n');

fs.mkdirSync(path.dirname(summaryFile), { recursive: true });
fs.writeFileSync(summaryFile, summary);
fs.writeFileSync(jsonFile, JSON.stringify({ overall, totalLines, coveredLines, files: rows }, null, 2));
console.log(summary);
