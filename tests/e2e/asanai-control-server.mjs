import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = Number(process.env.E2E_CONTROL_PORT || 6081);
const PROGRESS_FILE = process.env.E2E_PROGRESS_FILE || '/var/www/html/e2e-artifacts/progress.json';
const LIVE_PROGRESS_FILE = process.env.E2E_LIVE_PROGRESS_FILE || '/var/www/html/e2e-artifacts/live-progress.json';
const PID_FILE = '/tmp/asanai-e2e-runner.pid';
const PAUSE_FILE = '/tmp/asanai-e2e-paused';
const FINISH_FILE = '/tmp/asanai-e2e-finish';
const KEEP_OPEN = process.env.E2E_KEEP_OPEN === '1';
const BACKGROUND_FILE = fileURLToPath(new URL('./asanai-background.html', import.meta.url));
const CONTROL_HTML = fileURLToPath(new URL('./asanai-control.html', import.meta.url));
const LIVE_PLACEHOLDER = fileURLToPath(new URL('./live-placeholder.svg', import.meta.url));
const FALLBACK_PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1000" viewBox="0 0 1440 1000"><rect width="1440" height="1000" fill="#08121f"/><text x="720" y="500" text-anchor="middle" fill="#cfe0f5" font-family="sans-serif" font-size="34">Kein Browser-Bild für diesen Schritt</text></svg>`;
const FAILURE_DIR = process.env.E2E_FAILURE_DIR || path.join(path.dirname(PROGRESS_FILE), 'failure-screenshots');
const FAILURE_PNG = path.join(FAILURE_DIR, 'latest-failure.png');
const FAILURE_META = path.join(FAILURE_DIR, 'latest-failure.json');
const LIVE_SCREEN = process.env.E2E_LIVE_SCREEN_FILE || path.join(path.dirname(PROGRESS_FILE), 'live-screen.jpg');
const TEST_GRAPH_FILE = process.env.E2E_TEST_GRAPH || path.join(path.dirname(PROGRESS_FILE), 'test-graph.json');
const FALLBACK_TEST_GRAPH_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'test-graph.json');
let stoppedPid = null;

function cors(res) {
	res.setHeader('Access-Control-Allow-Origin', '*');
	res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
	res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res, status, data) {
	cors(res);
	res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
	res.end(JSON.stringify(data));
}

function readProgress() {
	try { return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8')); } catch (e) { return null; }
}

function readLiveProgress() {
	try { return JSON.parse(fs.readFileSync(LIVE_PROGRESS_FILE, 'utf8')); } catch (e) { return null; }
}

function readTestGraph() {
	for (const file of [TEST_GRAPH_FILE, FALLBACK_TEST_GRAPH_FILE]) {
		try {
			const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
			if (parsed && Array.isArray(parsed.specs)) return parsed;
		} catch (e) {}
	}
	return null;
}

function readFailure() {
	try {
		const stat = fs.statSync(FAILURE_PNG);
		if (!stat.isFile()) return { available: false };
		let meta = null;
		try { meta = JSON.parse(fs.readFileSync(FAILURE_META, 'utf8')); } catch (e) {}
		const summary = meta && typeof meta === 'object' ? {
			time: meta.time || '',
			title: meta.title || '',
			specFile: meta.specFile || '',
			line: meta.line || '',
			status: meta.status || 'failed',
			url: meta.url || '',
			pageTitle: meta.pageTitle || '',
			firstErrorLine: meta.diagnosis && meta.diagnosis.firstErrorLine ? meta.diagnosis.firstErrorLine : ''
		} : null;
		return {
			available: true,
			mtimeMs: Math.round(stat.mtimeMs),
			size: stat.size,
			url: `/latest-failure.png?ts=${Math.round(stat.mtimeMs)}`,
			meta: summary
		};
	} catch (e) {
		return { available: false };
	}
}

function stateData(extra = {}) {
	const progress = readProgress();
	if (progress && progress.currentStartedAt) {
		const started = Date.parse(progress.currentStartedAt);
		if (Number.isFinite(started)) {
			progress.currentElapsedMs = Math.max(Number(progress.currentElapsedMs || 0), Math.max(0, Date.now() - started));
		}
	}
	if (progress && Array.isArray(progress.workers)) {
		for (const worker of progress.workers) {
			if (!worker || !worker.active || !worker.currentStartedAt) continue;
			const started = Date.parse(worker.currentStartedAt);
			if (Number.isFinite(started)) {
				worker.currentElapsedMs = Math.max(Number(worker.currentElapsedMs || 0), Math.max(0, Date.now() - started));
			}
		}
	}
	let live = readLiveProgress();
	if (live && live.startedAt) {
		const started = Date.parse(live.startedAt);
		if (Number.isFinite(started)) live.elapsedMs = Math.max(Number(live.elapsedMs || 0), Math.max(0, Date.now() - started));
	}
	if (!live && progress && progress.current) {
		const total = Number(progress.total || 0);
		const done = Number(progress.completed || 0);
		live = {
			label: 'Aktueller Test',
			current: done,
			total,
			percent: total > 0 ? Math.round(100 * done / total) : 0,
			detail: progress.current,
			elapsedMs: Number(progress.currentElapsedMs || 0),
			etaMs: progress.etaMs ?? null,
			startedAt: progress.currentStartedAt || progress.startedAt,
			done: false,
			fallback: true
		};
	}
	let liveScreen = { available: false };
	try {
		const stat = fs.statSync(LIVE_SCREEN);
		if (stat.isFile() && stat.size > 0) liveScreen = { available: true, mtimeMs: Math.round(stat.mtimeMs), size: stat.size };
	} catch (e) {}
	if (!liveScreen.available) {
		let mtimeMs = 0;
		let size = 0;
		try {
			const stat = fs.statSync(LIVE_PLACEHOLDER);
			if (stat.isFile() && stat.size > 0) {
				mtimeMs = Math.round(stat.mtimeMs);
				size = stat.size;
			}
		} catch (e) {}
		liveScreen = { available: true, mtimeMs, size, placeholder: true };
	}
	return {
		serverTime: new Date().toISOString(),
		paused: isPaused(),
		keepOpen: KEEP_OPEN,
		finished: fs.existsSync(FINISH_FILE),
		progress,
		live,
		failure: readFailure(),
		liveScreen,
		...extra
	};
}

function readPid() {
	try {
		const pid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
		return Number.isFinite(pid) && pid > 0 ? pid : null;
	} catch (e) {
		return null;
	}
}

function stopGroup(pid) {
	if (!pid) return;
	try {
		if (stoppedPid !== pid) {
			process.kill(-pid, 'SIGSTOP');
			stoppedPid = pid;
			console.log(`[control] Tests pausiert (PGID ${pid})`);
		}
	} catch (e) {
		try {
			process.kill(pid, 'SIGSTOP');
			stoppedPid = pid;
		} catch (e2) {}
	}
}

function continueGroup() {
	if (!stoppedPid) return;
	try { process.kill(-stoppedPid, 'SIGCONT'); } catch (e) { try { process.kill(stoppedPid, 'SIGCONT'); } catch (e2) {} }
	console.log(`[control] Tests fortgesetzt (PGID ${stoppedPid})`);
	stoppedPid = null;
}

function isPaused() {
	return fs.existsSync(PAUSE_FILE);
}

function tick() {
	const pid = readPid();
	if (isPaused()) stopGroup(pid);
	else if (stoppedPid) continueGroup();
}

setInterval(tick, 300);

const server = http.createServer((req, res) => {
	const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
	if (req.method === 'OPTIONS') {
		cors(res);
		res.writeHead(204);
		res.end();
		return;
	}
	if (req.method === 'GET' && (url.pathname === '/asanai-control.html' || url.pathname === '/live')) {
		try {
			const html = fs.readFileSync(CONTROL_HTML, 'utf8');
			res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
			res.end(html);
		} catch (e) {
			res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
			res.end('Control page missing');
		}
		return;
	}
	if (req.method === 'GET' && url.pathname === '/') {
		res.writeHead(302, { Location: '/live' + url.search, 'Cache-Control': 'no-store' });
		res.end();
		return;
	}
	if (url.pathname === '/state' && req.method === 'GET') {
		json(res, 200, stateData());
		return;
	}
	if (url.pathname === '/graph' && req.method === 'GET') {
		const graph = readTestGraph();
		if (!graph) {
			json(res, 404, { error: 'test graph not available' });
			return;
		}
		json(res, 200, graph);
		return;
	}
	if (url.pathname === '/background' && req.method === 'GET') {
		try {
			const html = fs.readFileSync(BACKGROUND_FILE, 'utf8');
			res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
			res.end(html);
		} catch (e) {
			res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
			res.end('Background page missing');
		}
		return;
	}
	if (url.pathname === '/latest-failure.png' && req.method === 'GET') {
		try {
			const stat = fs.statSync(FAILURE_PNG);
			if (!stat.isFile()) throw new Error('not a file');
			cors(res);
			res.writeHead(200, {
				'Content-Type': 'image/png',
				'Content-Length': stat.size,
				'Cache-Control': 'no-store'
			});
			fs.createReadStream(FAILURE_PNG).pipe(res);
		} catch (e) {
			cors(res);
			res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
			res.end(JSON.stringify({ error: 'no latest failure screenshot' }));
		}
		return;
	}
	if (url.pathname === '/live-screen.jpg' && req.method === 'GET') {
		try {
			const stat = fs.statSync(LIVE_SCREEN);
			if (!stat.isFile() || stat.size === 0) throw new Error('not found');
			cors(res);
			res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': stat.size, 'Cache-Control': 'no-store' });
			fs.createReadStream(LIVE_SCREEN).pipe(res);
		} catch (e) {
			let svg = Buffer.from(FALLBACK_PLACEHOLDER_SVG);
			try {
				const stat = fs.statSync(LIVE_PLACEHOLDER);
				if (stat.isFile() && stat.size > 0) svg = fs.readFileSync(LIVE_PLACEHOLDER);
			} catch (e2) {}
			cors(res);
			res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Content-Length': svg.length, 'Cache-Control': 'no-store' });
			res.end(svg);
		}
		return;
	}
	if (url.pathname === '/latest-failure.json' && req.method === 'GET') {
		try {
			json(res, 200, JSON.parse(fs.readFileSync(FAILURE_META, 'utf8')));
		} catch (e) {
			json(res, 404, { error: 'no latest failure metadata' });
		}
		return;
	}
	if (url.pathname === '/finish' && req.method === 'POST') {
		try { fs.writeFileSync(FINISH_FILE, new Date().toISOString()); } catch (e) {}
		try { if (stoppedPid) continueGroup(); } catch (e) {}
		json(res, 200, stateData({ paused: false, finished: true }));
		return;
	}
	if (url.pathname === '/pause' && (req.method === 'POST' || req.method === 'GET')) {
		try { fs.writeFileSync(PAUSE_FILE, new Date().toISOString()); } catch (e) {}
		tick();
		json(res, 200, stateData({ paused: true }));
		return;
	}
	if (url.pathname === '/resume' && (req.method === 'POST' || req.method === 'GET')) {
		try { if (fs.existsSync(PAUSE_FILE)) fs.unlinkSync(PAUSE_FILE); } catch (e) {}
		tick();
		json(res, 200, stateData({ paused: false }));
		return;
	}
	json(res, 404, { error: 'not found' });
});

server.listen(PORT, '0.0.0.0', () => {
	console.log(`[control] Server läuft auf Port ${PORT}`);
});
