const fs = require('fs');
const path = require('path');
const ui = require('./console-ui');

const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

class ProgressReporter {

	specFileOf(test) {
		if (!test || !test.location || !test.location.file) return '';
		try {
			return path.relative(path.resolve(__dirname, 'specs'), path.resolve(test.location.file)).replace(/\\/g, '/');
		} catch (e) {
			return String(test.location.file);
		}
	}

	testMeta(test) {
		const titlePath = test && typeof test.titlePath === 'function' ? test.titlePath() : [];
		return {
			title: String((test && test.title) || ''),
			specFile: this.specFileOf(test),
			line: test && test.location && test.location.line ? Number(test.location.line) : '',
			titlePath: Array.isArray(titlePath) ? titlePath.filter((x) => x !== '' && x !== null && typeof x !== 'undefined').map(String) : []
		};
	}

	writeResume(test, status = 'running') {
		if (!test) return;
		const meta = this.testMeta(test);
		const payload = {
			time: new Date().toISOString(),
			scope: process.env.E2E_SCOPE || 'all',
			specFile: meta.specFile,
			title: meta.title,
			titlePath: meta.titlePath,
			line: meta.line,
			url: '',
			pageTitle: '',
			status
		};
		for (const target of [this.resumeFile, this.resumeFailureFile]) {
			try {
				fs.mkdirSync(path.dirname(target), { recursive: true });
				const tmp = target + '.tmp.' + process.pid;
				fs.writeFileSync(tmp, JSON.stringify(payload, null, 2));
				fs.renameSync(tmp, target);
			} catch (e) {}
		}
	}

	constructor(options = {}) {
		this.file = options.file || process.env.E2E_PROGRESS_FILE || path.resolve(__dirname, '../../e2e-artifacts/progress.json');
		this.total = 0;
		this.completed = 0;
		this.current = null;
		this.currentFile = '';
		this.currentLine = '';
		this.currentTitlePath = [];
		this.currentStartedAt = null;
		this.currentStartedMs = null;
		this.workerCount = 1;
		this.workerStates = new Map();
		this.activeTests = new Map();
		this.testRecords = [];
		this.testRecordById = new Map();
		this.testRecordByComposite = new Map();
		this.testRecordByObject = new Map();
		this.startedAt = new Date().toISOString();
		this.startedMs = Date.now();
		this.last = null;
		this.status = 'starting';
		this.tests = [];
		this.resumeFile = process.env.E2E_RESUME_STATE_FILE || path.join(path.dirname(this.file), 'last-failed-test.json');
		this.resumeFailureFile = path.join(path.dirname(this.file), 'failure-screenshots', 'last-failed-test.json');
		this.timingsFile = process.env.E2E_TIMINGS_FILE || path.join(path.dirname(this.file), 'test-timings.jsonl');
		this.failureLogDir = process.env.E2E_FAILURE_LOG_DIR || path.join(path.dirname(this.file), 'failure-logs');
		this.durationsFile = process.env.E2E_DURATIONS_FILE || path.join(path.dirname(this.file), 'test-durations.json');
		this.durations = this.loadDurations();
		this.liveOutput = null;
		this.failures = [];
		this.firstFailure = null;
		this.counts = { passed: 0, failed: 0, skipped: 0, timedOut: 0, interrupted: 0, other: 0 };
		this.specStats = {};
		this.recent = [];
		this.slowest = [];
		this.tickTimer = null;
		this.specOrder = [];
		this.spinnerIndex = 0;
		this.lastProgressWrite = 0;
		this.hadError = false;
	}

	loadDurations() {
		try {
			const parsed = JSON.parse(fs.readFileSync(this.durationsFile, 'utf8'));
			if (parsed && typeof parsed === 'object' && parsed.tests && typeof parsed.tests === 'object') {
				return { schemaVersion: 1, tests: parsed.tests };
			}
		} catch (e) {}
		return { schemaVersion: 1, tests: {} };
	}

	writeDurations() {
		try {
			fs.mkdirSync(path.dirname(this.durationsFile), { recursive: true });
			const tmp = this.durationsFile + '.tmp.' + process.pid;
			fs.writeFileSync(tmp, JSON.stringify({
				schemaVersion: 1,
				updatedAt: new Date().toISOString(),
				tests: this.durations.tests
			}, null, 2) + '\n');
			fs.renameSync(tmp, this.durationsFile);
		} catch (e) {}
	}

	recordDuration(meta, status, durationMs) {
		if (!meta || !meta.specFile || !meta.title) return;
		if (status === 'skipped') return;
		const key = `${meta.specFile}|${meta.title}`;
		this.durations.tests[key] = {
			durationMs: Math.max(0, Math.round(Number(durationMs) || 0)),
			status,
			updatedAt: new Date().toISOString()
		};
		this.writeDurations();
	}

	workerIndexFrom(result) {
		const raw = result && typeof result === 'object'
			? (result.parallelIndex !== undefined && result.parallelIndex !== null ? result.parallelIndex : result.workerIndex)
			: 0;
		const value = Number(raw);
		return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
	}

	ensureWorker(index) {
		const id = Number.isFinite(Number(index)) && Number(index) >= 0 ? Math.floor(Number(index)) : 0;
		if (id >= this.workerCount) this.workerCount = id + 1;
		if (!this.workerStates.has(id)) {
			this.workerStates.set(id, {
				id,
				active: false,
				current: null,
				currentFile: '',
				currentLine: '',
				currentTitlePath: [],
				currentStartedAt: null,
				currentStartedMs: null,
				last: null,
				liveOutput: '',
				passed: 0,
				failed: 0,
				skipped: 0
			});
		}
		return this.workerStates.get(id);
	}

	establishTestRecords() {
		this.testRecords = [];
		this.testRecordById = new Map();
		this.testRecordByComposite = new Map();
		this.testRecordByObject = new Map();
		for (const test of this.tests) {
			const meta = this.testMeta(test);
			const baseId = `${meta.specFile}:${meta.line}`;
			let id = baseId;
			let suffix = 2;
			while (this.testRecordById.has(id)) id = `${baseId}#${suffix++}`;
			const record = {
				id,
				key: `${meta.specFile}|${meta.line}|${meta.title}`,
				test,
				specFile: meta.specFile,
				line: meta.line,
				title: meta.title,
				titlePath: meta.titlePath,
				status: 'pending',
				worker: null,
				durationMs: 0,
				startedAt: null,
				finishedAt: null,
				error: ''
			};
			this.testRecords.push(record);
			this.testRecordById.set(id, record);
			this.testRecordByComposite.set(record.key, record);
			this.testRecordByObject.set(test, record);
		}
	}

	findTestRecord(test, meta) {
		let record = this.testRecordByObject.get(test)
			|| this.testRecordByComposite.get(`${meta.specFile}|${meta.line}|${meta.title}`);
		if (record) return record;
		const baseId = `${meta.specFile}:${meta.line}`;
		let id = baseId;
		let suffix = 2;
		while (this.testRecordById.has(id)) id = `${baseId}#${suffix++}`;
		record = {
			id,
			key: `${meta.specFile}|${meta.line}|${meta.title}`,
			test,
			specFile: meta.specFile,
			line: meta.line,
			title: meta.title,
			titlePath: meta.titlePath,
			status: 'pending',
			worker: null,
			durationMs: 0,
			startedAt: null,
			finishedAt: null,
			error: ''
		};
		this.testRecords.push(record);
		this.testRecordById.set(id, record);
		this.testRecordByComposite.set(record.key, record);
		this.testRecordByObject.set(test, record);
		return record;
	}

	syncLegacyCurrent() {
		const activeWorkers = Array.from(this.workerStates.values())
			.filter((worker) => worker.active)
			.sort((a, b) => a.id - b.id);
		const worker = activeWorkers.length ? activeWorkers[0] : null;
		if (!worker) {
			this.current = null;
			this.currentFile = '';
			this.currentLine = '';
			this.currentTitlePath = [];
			this.currentStartedAt = null;
			this.currentStartedMs = null;
			return;
		}
		this.current = worker.current;
		this.currentFile = worker.currentFile;
		this.currentLine = worker.currentLine;
		this.currentTitlePath = worker.currentTitlePath;
		this.currentStartedAt = worker.currentStartedAt;
		this.currentStartedMs = worker.currentStartedMs;
	}

	formatDuration(ms) {
		const totalSeconds = Math.max(0, Math.round(Number(ms || 0) / 1000));
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		const pad = (value) => String(value).padStart(2, '0');
		return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
	}

	formatElapsed(ms) {
		const value = Math.max(0, Number(ms) || 0);
		if (value < 60000) return `${(value / 1000).toFixed(1)}s`;
		return this.formatDuration(value);
	}

	currentSpecOrdinal() {
		const index = this.specOrder.indexOf(this.currentFile);
		return index >= 0 ? index + 1 : 0;
	}

	buildProgressLine() {
		const now = Date.now();
		const total = Math.max(0, this.total);
		const completed = Math.min(total, this.completed);
		const ratio = total > 0 ? Math.min(1, completed / total) : 0;
		const elapsed = Math.max(0, now - this.startedMs);
		const remaining = Math.max(0, total - completed);
		const average = completed > 0 ? elapsed / completed : 0;
		const eta = completed > 0 && remaining > 0 ? Math.round(average * remaining) : (remaining === 0 ? 0 : null);
		const columns = Math.max(40, Number(process.stdout.columns) || 120);
		const barWidth = columns >= 130 ? 32 : columns >= 100 ? 26 : columns >= 70 ? 18 : 12;
		const filled = Math.round(ratio * barWidth);
		let bar = '';
		for (let index = 0; index < filled; index++) bar += ui.barCell(index, barWidth);
		if (filled > 0 && ui.useColor) bar += ui.reset();
		if (filled < barWidth) bar += ui.dim('░'.repeat(barWidth - filled));
		const failedTotal = this.counts.failed + this.counts.timedOut + this.counts.interrupted + this.counts.other;
		const counts = [
			ui.green(`✓ ${this.counts.passed}`),
			failedTotal > 0 ? ui.red(`✘ ${failedTotal}`) : ui.dim('✘ 0')
		];
		if (this.counts.skipped > 0) counts.push(ui.dim(`↷ ${this.counts.skipped}`));
		const spinner = SPINNER[this.spinnerIndex % SPINNER.length];
		const specOrdinal = this.currentSpecOrdinal();
		const specLabel = specOrdinal > 0 ? `Spec ${specOrdinal}/${this.specOrder.length}` : `Specs ${this.specOrder.length}`;
		const activeWorkers = Array.from(this.workerStates.values())
			.filter((worker) => worker.active)
			.sort((a, b) => a.id - b.id);
		const workerLabel = this.workerCount > 1 ? ` · ${ui.dim(`⚙ ${activeWorkers.length}/${this.workerCount}`)}` : '';
		const etaLabel = eta !== null ? ` · ETA ${this.formatDuration(eta)}` : '';
		return `${ui.cyan(spinner)} ${ui.dim('[')}${bar}${ui.dim(']')} ${ui.bold(`${completed}/${total}`)} ${ui.dim(`${Math.round(ratio * 100)}%`)} · ${counts.join(' ')}${workerLabel} · ${ui.dim(specLabel)} · ${ui.dim(`⏱ ${this.formatDuration(elapsed)}${etaLabel}`)}`;
	}

	buildInfoLine() {
		const activeWorkers = Array.from(this.workerStates.values())
			.filter((worker) => worker.active)
			.sort((a, b) => a.id - b.id);
		if (activeWorkers.length) {
			const pieces = [];
			for (const worker of activeWorkers.slice(0, this.workerCount > 1 ? 3 : 1)) {
				const elapsed = Math.max(0, Date.now() - (worker.currentStartedMs || Date.now()));
				const where = `${worker.currentFile || '?'}${worker.currentLine ? ':' + worker.currentLine : ''}`;
				let piece = `${ui.cyan('▶')} ${ui.bold(`W${worker.id + 1}`)} ${ui.cyan(where)} › ${worker.current || '?'} ${ui.dim(`(${this.formatElapsed(elapsed)})`)}`;
				if (worker.liveOutput) piece += ` ${ui.dim('· out:')} ${worker.liveOutput}`;
				pieces.push(piece);
			}
			if (activeWorkers.length > 3) pieces.push(ui.dim(`+${activeWorkers.length - 3} weitere Worker`));
			return pieces.join(ui.dim('  │  '));
		}
		if (this.last) {
			const info = this.last.status === 'passed'
				? ui.green('✓')
				: (this.last.status === 'skipped' ? ui.yellow('⊘') : ui.red('✗'));
			const where = `${this.last.specFile || '?'}${this.last.line ? ':' + this.last.line : ''}`;
			return `${ui.dim('Letzter Test:')} ${info} ${where} › ${this.last.title || '?'} ${ui.dim(`(${this.formatElapsed(this.last.durationMs)})`)}`;
		}
		return ui.dim('Bereit für den nächsten Test …');
	}

	renderProgress() {
		ui.drawProgress([this.buildProgressLine(), this.buildInfoLine()]);
	}

	formatFailure(entry) {
		const lines = [];
		lines.push(`${ui.red(ui.bold('✘ Test fehlgeschlagen'))} ${ui.dim(`${entry.specFile}:${entry.line}`)} · ${ui.bold(entry.title)}`);
		lines.push(ui.dim(`  ${entry.status} · ${(entry.durationMs / 1000).toFixed(2)}s · ${entry.time}`));
		const errorLines = String(entry.error || '(keine Fehlermeldung verfügbar)')
			.split(/\r?\n/)
			.map((line) => line.replace(/\s+$/, ''));
		while (errorLines.length && !errorLines[0].trim()) errorLines.shift();
		while (errorLines.length && !errorLines[errorLines.length - 1].trim()) errorLines.pop();
		const visible = errorLines.slice(0, 40);
		for (const rawLine of visible) {
			const line = rawLine.length > 400 ? rawLine.slice(0, 399) + '…' : rawLine;
			lines.push(`  ${ui.red('│')} ${line}`);
		}
		if (errorLines.length > visible.length) {
			lines.push(ui.dim(`  … ${errorLines.length - visible.length} weitere Zeilen in der Logdatei`));
		}
		lines.push(ui.dim(`  Log: ${entry.logFile}`));
		return lines.join('\n');
	}

	formatSummary() {
		const failedTotal = this.counts.failed + this.counts.timedOut + this.counts.interrupted + this.counts.other;
		const notRun = Math.max(0, this.total - this.completed);
		const ok = failedTotal === 0 && this.status === 'passed' && !this.hadError;
		const headline = ok ? ui.green(ui.bold('✔ E2E bestanden')) : ui.red(ui.bold('✘ E2E fehlgeschlagen'));
		const pieces = [];
		if (this.counts.passed > 0) pieces.push(ui.green(`✓ ${this.counts.passed} bestanden`));
		if (failedTotal > 0) pieces.push(ui.red(`✘ ${failedTotal} fehlgeschlagen`));
		if (this.counts.skipped > 0) pieces.push(ui.dim(`↷ ${this.counts.skipped} übersprungen`));
		if (notRun > 0) pieces.push(ui.dim(`◌ ${notRun} nicht gelaufen`));
		if (this.workerCount > 1) pieces.push(ui.dim(`⚙ ${this.workerCount} Worker`));
		const duration = this.formatDuration(Date.now() - this.startedMs);
		return `${headline}  ${pieces.join(' · ')}${pieces.length ? '  ·  ' : ''}${ui.dim(duration)}`;
	}

	slowWarning() {
		const slow = Object.values(this.specStats)
			.filter((spec) => spec.durationMs >= 30000)
			.sort((a, b) => b.durationMs - a.durationMs)
			.slice(0, 3);
		if (!slow.length) return '';
		const label = (ms) => (ms >= 60000 ? `${(ms / 60000).toFixed(1)}m` : `${Math.round(ms / 1000)}s`);
		return ui.yellow(`⚠ Langsame Specs: ${slow.map((spec) => `${spec.file} (${label(spec.durationMs)})`).join(', ')}`);
	}

	write(extra = {}) {
		const now = Date.now();
		const elapsedMs = Math.max(0, now - this.startedMs);
		const remaining = Math.max(0, this.total - this.completed);
		const averageMs = this.completed > 0 ? elapsedMs / this.completed : 0;
		const etaMs = this.completed > 0 && remaining > 0 && this.total > 0 ? Math.round(averageMs * remaining) : null;
		const currentElapsedMs = this.current && this.currentStartedMs ? Math.max(0, now - this.currentStartedMs) : 0;
		const currentSpec = this.currentFile && this.specStats[this.currentFile] ? this.specStats[this.currentFile] : null;
		const failedTotal = this.counts.failed + this.counts.timedOut + this.counts.interrupted;
		const workers = Array.from(this.workerStates.values())
			.sort((a, b) => a.id - b.id)
			.map((worker) => ({
				id: worker.id,
				active: worker.active,
				current: worker.current,
				currentFile: worker.currentFile,
				currentLine: worker.currentLine,
				currentTitlePath: worker.currentTitlePath,
				currentStartedAt: worker.currentStartedAt,
				currentElapsedMs: worker.active && worker.currentStartedMs ? Math.max(0, now - worker.currentStartedMs) : 0,
				liveOutput: worker.liveOutput || '',
				last: worker.last,
				passed: worker.passed,
				failed: worker.failed,
				skipped: worker.skipped
			}));
		const tests = this.testRecords.map((record) => ({
			id: record.id,
			specFile: record.specFile,
			line: record.line,
			title: record.title,
			status: record.status,
			worker: record.worker,
			durationMs: record.durationMs,
			startedAt: record.startedAt,
			finishedAt: record.finishedAt,
			error: record.error || ''
		}));
		const data = {
			startedAt: this.startedAt,
			updatedAt: new Date().toISOString(),
			total: this.total,
			completed: this.completed,
			remaining,
			elapsedMs,
			averageMs: Math.round(averageMs),
			etaMs,
			etaSeconds: etaMs !== null ? Math.round(etaMs / 1000) : null,
			current: this.current,
			currentFile: this.currentFile,
			currentLine: this.currentLine,
			currentTitlePath: this.currentTitlePath,
			currentStartedAt: this.currentStartedAt,
			currentElapsedMs,
			currentSpec,
			last: this.last,
			status: this.status,
			passed: this.counts.passed,
			failed: this.counts.failed,
			failedTotal,
			skipped: this.counts.skipped,
			timedOut: this.counts.timedOut,
			interrupted: this.counts.interrupted,
			other: this.counts.other,
			counts: { ...this.counts },
			recent: this.recent,
			slowest: this.slowest,
			specs: Object.values(this.specStats),
			specsTotal: Object.keys(this.specStats).length,
			specsCompleted: Object.values(this.specStats).filter((s) => s.total > 0 && s.completed >= s.total).length,
			workerCount: this.workerCount,
			activeWorkers: workers.filter((worker) => worker.active).length,
			workers,
			tests,
			run: {
				scope: process.env.E2E_SCOPE || 'all',
				baseURL: process.env.E2E_BASE_URL || '',
				headed: process.env.E2E_HEADED === '1'
			},
			...extra
		};
		try {
			fs.mkdirSync(path.dirname(this.file), { recursive: true });
			const tmp = this.file + '.tmp.' + process.pid;
			fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
			fs.renameSync(tmp, this.file);
		} catch (e) {}
	}

	startTick() {
		if (this.tickTimer) return;
		this.lastProgressWrite = Date.now();
		this.tickTimer = setInterval(() => {
			if (!this.activeTests.size) return;
			this.spinnerIndex++;
			this.renderProgress();
			const now = Date.now();
			if (now - this.lastProgressWrite >= 1000) {
				this.lastProgressWrite = now;
				this.write();
			}
		}, 120);
		if (this.tickTimer && typeof this.tickTimer.unref === 'function') this.tickTimer.unref();
	}

	stopTick() {
		if (this.tickTimer) {
			clearInterval(this.tickTimer);
			this.tickTimer = null;
		}
	}

	extractSteps(result) {
		const out = [];
		const walk = (steps, depth = 0) => {
			if (!Array.isArray(steps) || depth > 6) return;
			for (const s of steps) {
				if (!s) continue;
				const durationMs = Math.round(Number(s.duration || 0));
				if (durationMs > 0 && s.title) {
					out.push({
						title: String(s.title).slice(0, 240),
						category: String(s.category || ''),
						durationMs,
						error: s.error ? String(s.error.message || s.error.value || '').slice(0, 300) : undefined
					});
				}
				if (Array.isArray(s.steps)) walk(s.steps, depth + 1);
			}
		};
		walk(result && result.steps, 0);
		return out.slice(-16);
	}

	summaryOf(test, result) {
		const meta = this.testMeta(test);
		const status = String((result && result.status) || 'failed');
		const resultErrors = result && Array.isArray(result.errors) ? result.errors : [];
		const firstError = resultErrors.length ? resultErrors[0] : (result && result.error ? result.error : null);
		const errorMessage = firstError ? String(firstError.message || firstError.value || firstError).slice(0, 500) : '';
		return {
			title: meta.title,
			specFile: meta.specFile,
			line: meta.line,
			titlePath: meta.titlePath,
			status,
			durationMs: Math.round(Number((result && result.duration) || 0)),
			retry: Number((result && result.retry) || 0),
			error: errorMessage || undefined,
			steps: this.extractSteps(result)
		};
	}

	onBegin(config, suite) {
		this.tests = suite.allTests();
		this.total = this.tests.length;
		this.failures = [];
		this.firstFailure = null;
		const configuredWorkers = Number(config && config.workers);
		this.workerCount = Number.isFinite(configuredWorkers) && configuredWorkers > 0 ? Math.floor(configuredWorkers) : 1;
		this.workerStates = new Map();
		for (let index = 0; index < this.workerCount; index++) this.ensureWorker(index);
		this.activeTests = new Map();
		this.establishTestRecords();
		try {
			fs.mkdirSync(path.dirname(this.timingsFile), { recursive: true });
			fs.writeFileSync(this.timingsFile, '');
		} catch (e) {}
		try {
			fs.rmSync(this.failureLogDir, { recursive: true, force: true });
			fs.mkdirSync(this.failureLogDir, { recursive: true });
			this.writeFailureSummary();
		} catch (e) {}
		this.specStats = {};
		this.specOrder = [];
		for (const t of this.tests) {
			const file = this.specFileOf(t);
			if (!file) continue;
			if (!this.specStats[file]) {
				this.specStats[file] = { file, total: 0, completed: 0, passed: 0, failed: 0, skipped: 0, timedOut: 0, interrupted: 0, durationMs: 0, current: '' };
				this.specOrder.push(file);
			}
			this.specStats[file].total++;
		}
		this.status = 'running';
		ui.start();
		this.write();
	}

	handleOutput(chunk, test, result, stream) {
		const text = typeof chunk === 'string' ? chunk : (chunk && typeof chunk.toString === 'function' ? chunk.toString('utf8') : String(chunk || ''));
		const lines = ui.stripAnsi(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
		if (!lines.length) return;
		let workerIndex = null;
		const record = test ? (this.testRecordByObject.get(test) || null) : null;
		if (record && Number.isFinite(Number(record.worker))) workerIndex = Number(record.worker);
		if (workerIndex === null && result) workerIndex = this.workerIndexFrom(result);
		if (workerIndex === null) {
			const active = Array.from(this.workerStates.values()).filter((worker) => worker.active).sort((a, b) => a.id - b.id);
			if (active.length) workerIndex = active[0].id;
		}
		const worker = workerIndex !== null ? this.ensureWorker(workerIndex) : null;
		const lastLine = lines[lines.length - 1].slice(0, 260);
		let visibleOutput = '';
		for (const line of lines) {
			if (/^\[failure-artifact\]/.test(line)) ui.logPermanent(ui.dim(line));
			else if (/^\[browser /.test(line)) ui.logProblem(/\[browser WARNING\]/.test(line) ? 'warning' : 'error', line);
			else if (/^\[resume\] WARNUNG/.test(line)) ui.logProblem('warning', line);
			else visibleOutput = line;
		}
		if (worker) {
			worker.liveOutput = (stream === 'stderr' ? '! ' : '') + (visibleOutput || lastLine);
		}
		this.liveOutput = { worker: worker ? worker.id : 0, line: visibleOutput || lastLine, time: Date.now() };
		if (process.env.E2E_VERBOSE_LOGS === '1' && visibleOutput) ui.logPermanent(ui.dim(`[${stream}] ${visibleOutput}`));
		if (this.activeTests.size) this.renderProgress();
	}

	onStdOut(chunk, test, result) {
		this.handleOutput(chunk, test, result, 'stdout');
	}

	onStdErr(chunk, test, result) {
		this.handleOutput(chunk, test, result, 'stderr');
	}

	onTestBegin(test, result) {
		const meta = this.testMeta(test);
		const record = this.findTestRecord(test, meta);
		const workerIndex = this.workerIndexFrom(result);
		const worker = this.ensureWorker(workerIndex);
		const startedAt = new Date().toISOString();
		const startedMs = Date.now();
		worker.active = true;
		worker.current = meta.title;
		worker.currentFile = meta.specFile;
		worker.currentLine = meta.line;
		worker.currentTitlePath = meta.titlePath;
		worker.currentStartedAt = startedAt;
		worker.currentStartedMs = startedMs;
		worker.liveOutput = '';
		record.status = 'running';
		record.worker = workerIndex;
		record.startedAt = startedAt;
		record.finishedAt = null;
		record.durationMs = 0;
		record.error = '';
		this.activeTests.set(record.id, { record, workerIndex });
		this.syncLegacyCurrent();
		if (meta.specFile && this.specStats[meta.specFile]) {
			this.specStats[meta.specFile].current = meta.title;
		}
		const resumeFile = process.env.E2E_RESUME_FILE || this.resumeFile;
		if (!fs.existsSync(resumeFile)) this.writeResume(test, 'running');
		this.write();
		this.renderProgress();
		this.startTick();
	}

	errorTextOf(result) {
		const list = [];
		if (result && Array.isArray(result.errors)) list.push(...result.errors);
		else if (result && result.error) list.push(result.error);
		return list.map((err) => {
			if (!err) return '';
			if (typeof err === 'string') return err;
			return [err.message || err.value || '', err.stack || ''].filter(Boolean).join('\n');
		}).filter(Boolean).join('\n---\n');
	}

	writeFailureSummary() {
		const lines = [];
		lines.push(`# Fehlgeschlagene Tests (${this.failures.length})`);
		lines.push('');
		if (!this.failures.length) {
			lines.push('Keine fehlgeschlagenen Tests.');
		}
		this.failures.forEach((f, idx) => {
			lines.push(`${idx + 1}. [${f.status}] ${f.specFile}:${f.line} — ${f.title}`);
			lines.push(`   Dauer: ${(f.durationMs / 1000).toFixed(2)}s · Zeit: ${f.time}`);
			lines.push(`   Log: ${f.logFile}`);
			if (f.error) {
				lines.push('   Fehler:');
				for (const line of String(f.error).split(/\r?\n/).slice(0, 12)) lines.push(`     ${line}`);
			}
			lines.push('');
		});
		try {
			fs.mkdirSync(this.failureLogDir, { recursive: true });
			fs.writeFileSync(path.join(this.failureLogDir, 'summary.log'), lines.join('\n') + '\n');
			fs.writeFileSync(path.join(this.failureLogDir, 'summary.json'), JSON.stringify({
				generatedAt: new Date().toISOString(),
				count: this.failures.length,
				failures: this.failures
			}, null, 2) + '\n');
		} catch (e) {}
	}

	registerFailure(test, result, summary, status) {
		const meta = this.testMeta(test);
		const errorText = this.errorTextOf(result);
		const index = this.failures.length + 1;
		const safeSpec = String(meta.specFile || 'unknown').replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 90);
		const logName = `${String(index).padStart(3, '0')}-${safeSpec}-${meta.line || 0}.log`;
		const logPath = path.join(this.failureLogDir, logName);
		const entry = {
			time: new Date().toISOString(),
			status,
			specFile: meta.specFile,
			line: meta.line,
			title: meta.title,
			titlePath: meta.titlePath,
			durationMs: summary.durationMs,
			retry: summary.retry,
			error: errorText,
			logFile: path.relative(path.dirname(this.file), logPath).replace(/\\/g, '/')
		};
		const body = [
			`Test: ${entry.title}`,
			`Spec: ${entry.specFile}:${entry.line}`,
			`Titelpfad: ${entry.titlePath.join(' › ')}`,
			`Status: ${entry.status}`,
			`Dauer: ${(entry.durationMs / 1000).toFixed(2)}s`,
			`Zeit: ${entry.time}`,
			'',
			'Fehlerdetails:',
			errorText || '(keine Fehlermeldung verfügbar)',
			''
		].join('\n');
		try {
			fs.mkdirSync(this.failureLogDir, { recursive: true });
			fs.writeFileSync(logPath, body);
		} catch (e) {}
		this.failures.push(entry);
		if (!this.firstFailure) {
			this.firstFailure = {
				time: entry.time,
				scope: process.env.E2E_SCOPE || 'all',
				specFile: meta.specFile,
				title: meta.title,
				titlePath: meta.titlePath,
				line: meta.line,
				url: '',
				pageTitle: '',
				status: 'failed'
			};
		}
		this.writeFailureSummary();
		if (process.env.E2E_VERBOSE_LOGS === '1') {
			ui.logPermanent(`[failure-log] ${entry.logFile} — ${entry.specFile}:${entry.line} › ${entry.title}`);
		}
		return entry;
	}

	onTestEnd(test, result) {
		ui.clearProgress();
		this.completed++;
		const status = String((result && result.status) || 'failed');
		if (status === 'passed') this.counts.passed++;
		else if (status === 'skipped') this.counts.skipped++;
		else if (status === 'timedOut') this.counts.timedOut++;
		else if (status === 'interrupted') this.counts.interrupted++;
		else if (status === 'failed') this.counts.failed++;
		else this.counts.other++;
		const summary = this.summaryOf(test, result);
		const meta = this.testMeta(test);
		this.recordDuration(meta, status, summary.durationMs);
		const record = this.findTestRecord(test, meta);
		const rawWorker = result && typeof result === 'object'
			? (result.parallelIndex !== undefined && result.parallelIndex !== null ? result.parallelIndex : result.workerIndex)
			: undefined;
		const workerIndex = rawWorker !== undefined && rawWorker !== null && Number.isFinite(Number(rawWorker))
			? Math.floor(Number(rawWorker))
			: (Number.isFinite(Number(record.worker)) ? Number(record.worker) : 0);
		const worker = this.ensureWorker(workerIndex);
		let failureEntry = null;
		if (status !== 'passed' && status !== 'skipped') {
			failureEntry = this.registerFailure(test, result, summary, status);
		}
		record.status = status;
		record.worker = workerIndex;
		record.durationMs = summary.durationMs;
		record.finishedAt = new Date().toISOString();
		record.error = summary.error ? String(summary.error).split(/\r?\n/)[0].slice(0, 300) : '';
		worker.active = false;
		worker.current = null;
		worker.currentFile = '';
		worker.currentLine = '';
		worker.currentTitlePath = [];
		worker.currentStartedAt = null;
		worker.currentStartedMs = null;
		worker.liveOutput = '';
		worker.last = {
			title: summary.title,
			specFile: summary.specFile,
			line: summary.line,
			status,
			durationMs: summary.durationMs,
			time: record.finishedAt
		};
		if (status === 'passed') worker.passed++;
		else if (status === 'skipped') worker.skipped++;
		else worker.failed++;
		this.activeTests.delete(record.id);
		this.syncLegacyCurrent();
		this.last = summary;
		const file = summary.specFile;
		if (file && this.specStats[file]) {
			const st = this.specStats[file];
			st.completed++;
			if (status === 'passed') st.passed++;
			else if (status === 'skipped') st.skipped++;
			else if (status === 'timedOut') st.timedOut++;
			else if (status === 'interrupted') st.interrupted++;
			else st.failed++;
			st.durationMs += summary.durationMs;
			if (st.current === summary.title) st.current = '';
		}
		try {
			const timing = {
				time: new Date().toISOString(),
				specFile: summary.specFile,
				line: summary.line,
				title: summary.title,
				status,
				durationMs: summary.durationMs,
				retry: summary.retry
			};
			fs.mkdirSync(path.dirname(this.timingsFile), { recursive: true });
			fs.appendFileSync(this.timingsFile, JSON.stringify(timing) + '\n');
			if (process.env.E2E_VERBOSE_LOGS === '1') {
				ui.logPermanent(`[timing] ${(summary.durationMs / 1000).toFixed(2)}s ${status} ${summary.specFile}${summary.line ? ':' + summary.line : ''} › ${summary.title}`);
			}
		} catch (e) {}
		this.recent.unshift({ ...summary, steps: undefined, error: undefined });
		if (this.recent.length > 25) this.recent.length = 25;
		if (summary.durationMs > 0) {
			this.slowest.push({ title: summary.title, specFile: summary.specFile, line: summary.line, status, durationMs: summary.durationMs });
			this.slowest.sort((a, b) => b.durationMs - a.durationMs);
			if (this.slowest.length > 10) this.slowest.length = 10;
		}
		if (status === 'passed') {
			const nextRecord = this.testRecords.find((entry) => entry && (entry.status === 'pending' || entry.status === 'running') && entry.test);
			if (nextRecord) {
				this.writeResume(nextRecord.test, 'pending');
				if (process.env.E2E_VERBOSE_LOGS === '1') {
					ui.logPermanent(`[resume] Fortschritt gespeichert: weiter bei ${nextRecord.specFile || '?'} › ${nextRecord.title || '?'}`);
				}
			}
		}
		this.write();
		if (failureEntry) ui.logPermanent(this.formatFailure(failureEntry));
		if (this.activeTests.size > 0) {
			this.spinnerIndex++;
			this.renderProgress();
			this.startTick();
		} else {
			this.stopTick();
		}
	}

	onEnd(result) {
		this.stopTick();
		ui.stop();
		this.status = result && result.status ? result.status : 'finished';
		this.current = null;
		this.currentStartedAt = null;
		this.currentStartedMs = null;
		this.activeTests.clear();
		for (const worker of this.workerStates.values()) {
			worker.active = false;
			worker.current = null;
			worker.currentFile = '';
			worker.currentLine = '';
			worker.currentTitlePath = [];
			worker.currentStartedAt = null;
			worker.currentStartedMs = null;
		}
		if (this.firstFailure) {
			for (const target of [this.resumeFile, this.resumeFailureFile]) {
				try {
					fs.mkdirSync(path.dirname(target), { recursive: true });
					const tmp = target + '.tmp.' + process.pid;
					fs.writeFileSync(tmp, JSON.stringify(this.firstFailure, null, 2));
					fs.renameSync(tmp, target);
				} catch (e) {}
			}
		}
		this.write({ done: true, finishedAt: new Date().toISOString() });
		ui.logPermanent('');
		ui.logPermanent(this.formatSummary());
		const slowWarning = this.slowWarning();
		if (slowWarning) ui.logPermanent(slowWarning);
	}

	onError(error) {
		this.hadError = true;
		this.stopTick();
		ui.stop();
		const message = error && error.message ? error.message : String(error || 'Unbekannter Fehler');
		const stack = error && error.stack ? String(error.stack) : '';
		const lines = [ui.red(ui.bold('✘ E2E interner Fehler'))];
		lines.push(`  ${message}`);
		if (stack && !stack.includes(message)) {
			for (const line of stack.split(/\r?\n/).slice(0, 10)) lines.push(`  ${ui.red('│')} ${line}`);
		}
		ui.logPermanent(lines.join('\n'));
	}
}

module.exports = ProgressReporter;
