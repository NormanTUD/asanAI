import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
	const m = a.match(/^--([^=]+)=(.*)$/);
	return m ? [m[1], m[2]] : [a.replace(/^--/, ''), '1'];
}));

const reportPath = path.resolve(args.report || process.env.E2E_JSON_REPORT || path.join(__dirname, '../../e2e-artifacts/playwright-report.json'));
const outDir = path.resolve(args['out-dir'] || path.dirname(reportPath));
const groupsPath = path.resolve(args.groups || path.join(__dirname, 'spec-groups.json'));
const timingsPath = path.resolve(args.timings || path.join(outDir, 'test-timings.jsonl'));

let report = null;
try {
	report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
} catch (e) {
	console.error(`[test-stats] Report nicht lesbar: ${reportPath}: ${e.message}`);
	process.exit(0);
}

let completeSpecs = new Set();
try {
	const groups = JSON.parse(fs.readFileSync(groupsPath, 'utf8'));
	completeSpecs = new Set((groups.complete || []).map((s) => String(s).replace(/^specs\//, '')));
} catch (e) {}

const stripAnsi = (value) => String(value || '').replace(/\u001b\[[0-9;]*m/g, '');

const tests = [];
function walkSuite(suite, suiteTitles = []) {
	if (!suite) return;
	const file = String(suite.file || '').replace(/^specs\//, '');
	const titles = suite.title && suite.title !== file ? [...suiteTitles, String(suite.title)] : suiteTitles;
	for (const spec of suite.specs || []) {
		const specFile = String(spec.file || file).replace(/^specs\//, '');
		const specTitle = String(spec.title || '');
		const fullTitle = [...titles, specTitle].filter(Boolean).join(' › ');
		for (const test of spec.tests || []) {
			const results = test.results || [];
			const last = results.length ? results[results.length - 1] : {};
			const status = String(last.status || test.status || 'unknown');
			const errors = Array.isArray(last.errors)
				? last.errors.map((error) => {
					if (!error) return '';
					if (typeof error === 'string') return error;
					return [error.message || error.value || '', error.stack || ''].filter(Boolean).join('\n');
				}).filter(Boolean).join('\n---\n')
				: '';
			tests.push({
				file: specFile,
				title: specTitle,
				fullTitle: fullTitle || specTitle,
				line: Number(spec.line || 0),
				status,
				error: stripAnsi(errors),
				durationMs: Math.max(0, Number(last.duration || 0)),
				complete: completeSpecs.has(specFile)
			});
		}
	}
	for (const child of suite.suites || []) walkSuite(child, titles);
}
for (const suite of report.suites || []) walkSuite(suite);

const sum = (items, fn) => items.reduce((n, x) => n + Number(fn(x) || 0), 0);
const fmtMs = (ms) => {
	const s = Math.max(0, Number(ms) || 0) / 1000;
	if (s < 60) return `${s.toFixed(1)}s`;
	const m = Math.floor(s / 60);
	const rest = Math.round(s % 60);
	return `${m}m ${String(rest).padStart(2, '0')}s`;
};
const statusClass = (status) => {
	if (status === 'passed') return 'passed';
	if (status === 'skipped') return 'skipped';
	if (status === 'failed' || status === 'timedOut' || status === 'interrupted') return 'failed';
	return status;
};

const counts = { passed: 0, failed: 0, skipped: 0, other: 0 };
for (const t of tests) {
	const c = statusClass(t.status);
	if (c === 'passed') counts.passed++;
	else if (c === 'skipped') counts.skipped++;
	else if (c === 'failed') counts.failed++;
	else counts.other++;
}
const totalDurationMs = sum(tests, (t) => t.durationMs);
const avgDurationMs = tests.length ? totalDurationMs / tests.length : 0;
const specMap = new Map();
for (const t of tests) {
	if (!specMap.has(t.file)) specMap.set(t.file, {
		file: t.file,
		complete: t.complete,
		tests: 0,
		passed: 0,
		failed: 0,
		skipped: 0,
		durationMs: 0,
		maxTestMs: 0
	});
	const s = specMap.get(t.file);
	s.tests++;
	const c = statusClass(t.status);
	if (c === 'passed') s.passed++;
	else if (c === 'failed') s.failed++;
	else if (c === 'skipped') s.skipped++;
	s.durationMs += t.durationMs;
	s.maxTestMs = Math.max(s.maxTestMs, t.durationMs);
}
const specs = Array.from(specMap.values()).sort((a, b) => b.durationMs - a.durationMs);
const slowestTests = tests.slice().sort((a, b) => b.durationMs - a.durationMs).slice(0, 12);
const completeTests = tests.filter((t) => t.complete);
const fastTests = tests.filter((t) => !t.complete);
const stats = {
	generatedAt: new Date().toISOString(),
	reportPath,
	tests: tests.length,
	counts,
	totalDurationMs,
	avgDurationMs,
	completeSpecs: completeSpecs.size,
	runCompleteGroup: {
		tests: completeTests.length,
		durationMs: sum(completeTests, (t) => t.durationMs)
	},
	runFastGroup: {
		tests: fastTests.length,
		durationMs: sum(fastTests, (t) => t.durationMs)
	},
	slowestTests: slowestTests.map((t) => ({
		file: t.file,
		line: t.line,
		title: t.title,
		status: t.status,
		durationMs: t.durationMs,
		complete: t.complete
	})),
	specs
};

let timingLines = 0;
try {
	if (fs.existsSync(timingsPath)) timingLines = fs.readFileSync(timingsPath, 'utf8').split(/\r?\n/).filter(Boolean).length;
} catch (e) {}
stats.timingLogLines = timingLines;

const md = [];
md.push('## E2E-Teststatistik');
md.push('');
md.push(`- **Tests:** ${stats.tests} (${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped${counts.other ? `, ${counts.other} other` : ''})`);
md.push(`- **Testdauer gesamt:** ${fmtMs(totalDurationMs)} · **Ø pro Test:** ${fmtMs(avgDurationMs)}`);
md.push(`- **Fast-Gruppe:** ${fastTests.length} Tests in ${fmtMs(stats.runFastGroup.durationMs)}`);
md.push(`- **Complete-Gruppe:** ${completeTests.length} Tests in ${fmtMs(stats.runCompleteGroup.durationMs)} (${completeSpecs.size} Specs als Complete markiert)`);
md.push(`- **Specs gelaufen:** ${specs.length}`);
md.push('');
md.push('### Langsamste Tests');
md.push('');
md.push('| Dauer | Status | Gruppe | Spec | Test |');
md.push('|---:|---|---|---|---|');
for (const t of slowestTests) {
	md.push(`| ${fmtMs(t.durationMs)} | ${t.status} | ${t.complete ? 'complete' : 'fast'} | \`${t.file}:${t.line}\` | ${String(t.title).replace(/\|/g, '\\|').slice(0, 110)} |`);
}
md.push('');
md.push('### Specs nach Dauer');
md.push('');
md.push('| Dauer | Tests | OK | Fehler | Gruppe | Spec |');
md.push('|---:|---:|---:|---:|---|---|');
for (const s of specs.slice(0, 20)) {
	md.push(`| ${fmtMs(s.durationMs)} | ${s.tests} | ${s.passed} | ${s.failed} | ${s.complete ? 'complete' : 'fast'} | \`${s.file}\` |`);
}
md.push('');
const markdown = md.join('\n') + '\n';

try {
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(path.join(outDir, 'test-stats.json'), JSON.stringify(stats, null, 2) + '\n');
	fs.writeFileSync(path.join(outDir, 'test-stats.md'), markdown);
} catch (e) {
	console.error(`[test-stats] Schreiben fehlgeschlagen: ${e.message}`);
}

const failedTests = tests.filter((t) => statusClass(t.status) === 'failed');
const overallLabel = failedTests.length ? 'FAILED' : 'PASSED';
const human = [];
human.push('');
human.push('='.repeat(78));
human.push('E2E TEST SUMMARY (English)');
human.push('='.repeat(78));
human.push(`Result: ${overallLabel}`);
human.push(`Tests: ${tests.length} total | ${counts.passed} passed | ${counts.failed} failed | ${counts.skipped} skipped | ${fmtMs(totalDurationMs)}`);
human.push(`Specs: ${specs.length}`);
human.push('');
human.push('What was tested:');
for (const spec of specs.slice().sort((a, b) => String(a.file).localeCompare(String(b.file)))) {
	human.push(`  ${spec.file}  (${spec.passed}/${spec.tests} passed, ${spec.failed} failed, ${fmtMs(spec.durationMs)})`);
	const specTests = tests.filter((t) => t.file === spec.file);
	for (const t of specTests) {
		const tag = statusClass(t.status) === 'passed' ? 'PASS' : (statusClass(t.status) === 'skipped' ? 'SKIP' : 'FAIL');
		human.push(`    [${tag}] ${t.title} (${fmtMs(t.durationMs)})`);
	}
}
if (failedTests.length) {
	human.push('');
	human.push('Failures and what triggered them:');
	for (const t of failedTests) {
		human.push(`  [FAIL] ${t.file}:${t.line} › ${t.title}`);
		const lines = String(t.error || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 10);
		for (const line of lines) human.push(`    ${line}`);
	}
} else {
	human.push('');
	human.push('Failures: none.');
}
human.push('='.repeat(78));
human.push('');
process.stdout.write(human.join('\n'));
