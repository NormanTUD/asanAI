const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LOCK_ROOT = process.env.E2E_LOCK_DIR || '/tmp/asanai-e2e-locks';
const LOCK_TIMEOUT_MS = (() => {
	const value = Number(process.env.E2E_LOCK_TIMEOUT_MS || 600000);
	return Number.isFinite(value) && value > 0 ? value : 600000;
})();
const LOCK_STALE_MS = (() => {
	const value = Number(process.env.E2E_LOCK_STALE_MS || 30 * 60 * 1000);
	return Number.isFinite(value) && value > 0 ? value : 30 * 60 * 1000;
})();
const MUTEX_STALE_MS = 5000;

let cachedGraph = null;

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function graphPath() {
	const candidates = [
		process.env.E2E_TEST_GRAPH,
		path.resolve(__dirname, '../../e2e-artifacts/test-graph.json'),
		path.resolve(__dirname, 'test-graph.json')
	].filter(Boolean);
	for (const candidate of candidates) {
		if (fs.existsSync(candidate)) return candidate;
	}
	return '';
}

function loadGraph() {
	if (cachedGraph) return cachedGraph;
	const file = graphPath();
	if (!file) {
		throw new Error('E2E-Testgraph fehlt. Bitte `node tests/e2e/build-test-graph.mjs` ausführen.');
	}
	const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
	if (!parsed || !Array.isArray(parsed.specs)) {
		throw new Error(`E2E-Testgraph ist ungültig: ${file}`);
	}
	cachedGraph = parsed;
	return cachedGraph;
}

function specFileFor(testInfo) {
	return path.relative(path.resolve(__dirname, 'specs'), path.resolve(testInfo.file || '')).replace(/\\/g, '/');
}

function resourcesForTest(testInfo) {
	const specFile = specFileFor(testInfo);
	const graph = loadGraph();
	const spec = graph.specs.find((entry) => entry && entry.file === specFile);
	if (!spec) {
		throw new Error(`Spec ${specFile} ist nicht im E2E-Testgraphen. Bitte \`node tests/e2e/build-test-graph.mjs\` ausführen.`);
	}
	return Array.isArray(spec.resources) ? spec.resources.slice() : [];
}

function safeResourceName(resourceId) {
	return String(resourceId || 'unknown').replace(/[^A-Za-z0-9_.-]+/g, '_');
}

function pidAlive(pid) {
	const value = Number(pid);
	if (!Number.isFinite(value) || value <= 0) return false;
	try {
		process.kill(value, 0);
		return true;
	} catch (e) {
		return e && e.code === 'EPERM';
	}
}

function ownerAlive(owner, now) {
	if (!owner || typeof owner !== 'object') return false;
	if (!pidAlive(owner.pid)) return false;
	const acquired = Date.parse(owner.acquiredAt || '');
	if (Number.isFinite(acquired) && now - acquired > LOCK_STALE_MS) return false;
	return true;
}

function readState(file) {
	try {
		const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
		if (!parsed || typeof parsed !== 'object') return { readers: [], writer: null };
		return {
			readers: Array.isArray(parsed.readers) ? parsed.readers : [],
			writer: parsed.writer || null
		};
	} catch (e) {
		return { readers: [], writer: null };
	}
}

function writeState(file, state) {
	const tmp = `${file}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
	fs.writeFileSync(tmp, JSON.stringify(state));
	fs.renameSync(tmp, file);
}

function pruneState(state, now) {
	const before = JSON.stringify(state);
	state.readers = state.readers.filter((owner) => ownerAlive(owner, now));
	if (state.writer && !ownerAlive(state.writer, now)) state.writer = null;
	return before !== JSON.stringify(state);
}

async function acquireMutex(mutexDir) {
	const deadline = Date.now() + 10000;
	for (;;) {
		try {
			fs.mkdirSync(mutexDir);
			return;
		} catch (e) {
			if (!e || e.code !== 'EEXIST') throw e;
			try {
				const stat = fs.statSync(mutexDir);
				if (Date.now() - stat.mtimeMs > MUTEX_STALE_MS) {
					fs.rmSync(mutexDir, { recursive: true, force: true });
					continue;
				}
			} catch (e2) {}
			if (Date.now() > deadline) throw new Error(`Ressourcen-Lock-Mutex blockiert: ${mutexDir}`);
			await sleep(25);
		}
	}
}

function releaseMutex(mutexDir) {
	try { fs.rmSync(mutexDir, { recursive: true, force: true }); } catch (e) {}
}

function holderDescription(state) {
	const holders = [];
	if (state.writer) holders.push(`exklusiv ${state.writer.spec || '?'} (PID ${state.writer.pid || '?'})`);
	for (const reader of state.readers) holders.push(`shared ${reader.spec || '?'} (PID ${reader.pid || '?'})`);
	return holders.length ? holders.join(', ') : 'unbekannt';
}

async function acquireOne(resourceId, mode, ownerBase) {
	const base = path.join(LOCK_ROOT, safeResourceName(resourceId));
	fs.mkdirSync(base, { recursive: true });
	const mutexDir = path.join(base, 'mutex');
	const stateFile = path.join(base, 'state.json');
	const owner = {
		...ownerBase,
		token: crypto.randomBytes(12).toString('hex'),
		mode,
		acquiredAt: new Date().toISOString()
	};
	const start = Date.now();
	for (;;) {
		let granted = false;
		await acquireMutex(mutexDir);
		try {
			const state = readState(stateFile);
			const pruned = pruneState(state, Date.now());
			const canAcquire = mode === 'shared'
				? !state.writer
				: !state.writer && state.readers.length === 0;
			if (canAcquire) {
				if (mode === 'shared') state.readers.push(owner);
				else state.writer = owner;
				writeState(stateFile, state);
				granted = true;
			} else if (pruned) {
				writeState(stateFile, state);
			}
			if (!granted && Date.now() - start > LOCK_TIMEOUT_MS) {
				const holders = holderDescription(state);
				throw new Error(`Ressourcen-Lock ${resourceId} (${mode}) nach ${Math.round((Date.now() - start) / 1000)}s nicht erhalten; belegt durch ${holders}.`);
			}
		} finally {
			releaseMutex(mutexDir);
		}
		if (granted) return owner;
		await sleep(80 + Math.floor(Math.random() * 140));
	}
}

async function releaseOne(resourceId, owner) {
	const base = path.join(LOCK_ROOT, safeResourceName(resourceId));
	const mutexDir = path.join(base, 'mutex');
	const stateFile = path.join(base, 'state.json');
	if (!fs.existsSync(stateFile)) return;
	await acquireMutex(mutexDir);
	try {
		const state = readState(stateFile);
		if (state.writer && state.writer.token === owner.token) state.writer = null;
		state.readers = state.readers.filter((reader) => reader.token !== owner.token);
		writeState(stateFile, state);
	} finally {
		releaseMutex(mutexDir);
	}
}

async function acquireTestLocks(testInfo) {
	if (process.env.E2E_RESOURCE_LOCKS === '0') return async () => {};
	if (testInfo && testInfo.status === 'skipped') return async () => {};
	const resources = resourcesForTest(testInfo);
	if (!resources.length) return async () => {};
	const specFile = specFileFor(testInfo);
	const worker = Number.isFinite(Number(testInfo.parallelIndex)) ? Number(testInfo.parallelIndex) : (Number(testInfo.workerIndex) || 0);
	const ownerBase = {
		pid: process.pid,
		worker,
		spec: specFile,
		title: String(testInfo.title || '')
	};
	const ordered = resources.slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
	const acquired = [];
	const start = Date.now();
	try {
		for (const resource of ordered) {
			const mode = resource.mode === 'shared' ? 'shared' : 'exclusive';
			const owner = await acquireOne(resource.id, mode, ownerBase);
			acquired.push({ resourceId: resource.id, owner });
		}
	} catch (error) {
		for (const item of acquired.reverse()) {
			try { await releaseOne(item.resourceId, item.owner); } catch (e) {}
		}
		throw error;
	}
	const waited = Date.now() - start;
	if (waited > 50 && testInfo && typeof testInfo.setTimeout === 'function') {
		try {
			const currentTimeout = Number(testInfo.timeout);
			if (Number.isFinite(currentTimeout) && currentTimeout > 0) {
				testInfo.setTimeout(currentTimeout + waited);
			}
		} catch (e) {}
	}
	return async () => {
		for (const item of acquired.slice().reverse()) {
			try { await releaseOne(item.resourceId, item.owner); } catch (e) {}
		}
	};
}

module.exports = {
	acquireTestLocks,
	resourcesForTest,
	loadGraph,
	graphPath
};
