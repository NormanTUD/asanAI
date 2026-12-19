import fs from 'fs';
import path from 'path';

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
	const match = arg.match(/^--([^=]+)=(.*)$/);
	return match ? [match[1], match[2]] : [arg.replace(/^--/, ''), '1'];
}));

const dir = args.dir || 'e2e-artifacts/js-coverage';
const summaryFile = args.summary || path.join(path.dirname(dir), 'js-coverage-summary.md');
const jsonFile = args.json || path.join(path.dirname(dir), 'js-coverage.json');
const projectRoot = path.resolve(args.root || path.join(path.dirname(new URL(import.meta.url).pathname), '../..'));

const EXCLUDED_PREFIXES = [
	'libs/',
	'tf/',
	'matomo/',
	'cosmo/',
	'cosmo_ok/',
	'blog/',
	'tests/',
	'node_modules/',
	'presentation/',
	'praesentation/',
	'poster/',
	'manual/'
];

function isExcluded(file) {
	if (EXCLUDED_PREFIXES.some((prefix) => file.startsWith(prefix))) return true;
	return /(?:\.min\.js|\.min\.mjs)$/i.test(file);
}

const files = new Map();

function collectRanges(functions, out) {
	for (const fn of functions || []) {
		for (const range of fn.ranges || []) out.push(range);
		if (fn.children && fn.children.length) collectRanges(fn.children, out);
	}
}

function coveredRanges(entry) {
	const length = String(entry.source || '').length;
	const ranges = [];
	collectRanges(entry.functions, ranges);
	const points = new Map();
	for (const range of ranges) {
		const start = Math.max(0, Math.min(length, Number(range.startOffset ?? range.start ?? 0)));
		const end = Math.max(0, Math.min(length, Number(range.endOffset ?? range.end ?? 0)));
		if (end <= start) continue;
		const item = { start, end, count: Number(range.count) || 0 };
		if (!points.has(start)) points.set(start, { add: [], remove: [] });
		if (!points.has(end)) points.set(end, { add: [], remove: [] });
		points.get(start).add.push(item);
		points.get(end).remove.push(item);
	}
	const positions = [...points.keys()].sort((a, b) => a - b);
	const active = new Set();
	const covered = [];
	for (let index = 0; index < positions.length; index++) {
		const position = positions[index];
		const events = points.get(position);
		for (const range of events.remove) active.delete(range);
		for (const range of events.add) active.add(range);
		if (index === positions.length - 1) break;
		const next = positions[index + 1];
		if (next <= position || !active.size) continue;
		let innermost = null;
		for (const range of active) {
			if (!innermost || (range.end - range.start) < (innermost.end - innermost.start)) innermost = range;
		}
		if (innermost && innermost.count > 0) {
			if (covered.length && covered[covered.length - 1][1] >= position) covered[covered.length - 1][1] = next;
			else covered.push([position, next]);
		}
	}
	return covered;
}

function sourcePathFromUrl(rawUrl) {
	try {
		const url = new URL(rawUrl);
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
		const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
		if (!relative || !relative.endsWith('.js')) return null;
		if (isExcluded(relative)) return null;
		const absolute = path.join(projectRoot, relative);
		if (!fs.existsSync(absolute)) return null;
		return relative.replace(/\\/g, '/');
	} catch (e) {
		return null;
	}
}

if (fs.existsSync(dir)) {
	for (const fileName of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) {
		let data;
		try { data = JSON.parse(fs.readFileSync(path.join(dir, fileName), 'utf8')); } catch (e) { continue; }
		for (const entry of data.entries || []) {
			const relative = sourcePathFromUrl(entry.url);
			if (!relative) continue;
			if (!files.has(relative)) files.set(relative, { source: entry.source || '', ranges: [] });
			const record = files.get(relative);
			if (!record.source && entry.source) record.source = entry.source;
			for (const [start, end] of coveredRanges(entry)) record.ranges.push({ start, end });
		}
	}
}

let totalBytes = 0;
let coveredBytes = 0;
const rows = [];
for (const [file, record] of [...files.entries()].sort()) {
	const length = Buffer.byteLength(record.source, 'utf8');
	const merged = [];
	for (const range of record.ranges.sort((a, b) => a.start - b.start || a.end - b.end)) {
		if (range.end <= range.start) continue;
		if (!merged.length || range.start > merged[merged.length - 1].end) merged.push({ start: range.start, end: range.end });
		else merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, range.end);
	}
	const covered = Math.min(length, merged.reduce((sum, range) => {
		const start = Math.min(Math.max(range.start, 0), length);
		const end = Math.min(range.end, length);
		return sum + Math.max(0, end - start);
	}, 0));
	totalBytes += length;
	coveredBytes += covered;
	rows.push({ file, total: length, covered, percent: length ? (100 * covered / length) : 100 });
}

const overall = totalBytes ? (100 * coveredBytes / totalBytes) : 0;
const summary = [
	'', '## Browser JS coverage (Playwright)', '',
	`**Overall first-party JS coverage: ${overall.toFixed(1)}%** (${coveredBytes} of ${totalBytes} bytes in ${rows.length} files)`, '',
	'| File | Coverage | Covered / Total |', '|---|---:|---:|',
	...rows.map((row) => `| \`${row.file}\` | ${row.percent.toFixed(1)}% | ${row.covered} / ${row.total} |`),
	''
].join('\n');

fs.mkdirSync(path.dirname(summaryFile), { recursive: true });
fs.writeFileSync(summaryFile, summary);
fs.writeFileSync(jsonFile, JSON.stringify({ overall, totalBytes, coveredBytes, files: rows }, null, 2));
console.log(summary);
