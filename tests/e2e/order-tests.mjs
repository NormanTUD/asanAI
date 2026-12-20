#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
	const match = arg.match(/^--([^=]+)=(.*)$/);
	return match ? [match[1], match[2]] : [arg.replace(/^--/, ''), '1'];
}));

const inputFile = args.input || '';
const graphFile = path.resolve(args.graph || process.env.E2E_TEST_GRAPH || path.join(__dirname, 'test-graph.json'));
const durationsFile = path.resolve(args.durations || process.env.E2E_DURATIONS_FILE || path.join(__dirname, '../../e2e-artifacts/test-durations.json'));
const planOut = args['plan-out'] ? path.resolve(args['plan-out']) : '';
const firstSpec = args.first ? args.first : '';

function readJson(file, fallback) {
	try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}

function normalizeSpec(value) {
	return String(value || '')
		.trim()
		.replace(/\\/g, '/')
		.replace(/^\.\//, '')
		.replace(/^specs\//, '');
}

function readInput() {
	if (inputFile) {
		try {
			return fs.readFileSync(inputFile, 'utf8').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
		} catch (e) {
			return [];
		}
	}
	const stdin = fs.readFileSync(0, 'utf8');
	return stdin.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

const rawInputs = readInput();
if (!rawInputs.length) {
	process.exit(0);
}
const graph = readJson(graphFile, { specs: [] });
const durations = readJson(durationsFile, { tests: {} });
const testDurations = durations && durations.tests && typeof durations.tests === 'object' ? durations.tests : {};
const graphSpecs = new Map();
for (const spec of graph.specs || []) {
	if (spec && spec.file) graphSpecs.set(normalizeSpec(spec.file), spec);
}

const inputByNormalized = new Map();
for (const original of rawInputs) {
	const normalized = normalizeSpec(original);
	if (!normalized || inputByNormalized.has(normalized)) continue;
	inputByNormalized.set(normalized, original);
}

function estimateSpec(spec) {
	const tests = Array.isArray(spec.tests) ? spec.tests : [];
	let total = 0;
	let known = 0;
	for (const test of tests) {
		const key = `${spec.file}|${test.title}`;
		const entry = testDurations[key];
		if (entry && Number.isFinite(Number(entry.durationMs)) && Number(entry.durationMs) >= 0) {
			total += Number(entry.durationMs);
			known++;
		}
	}
	if (known > 0) {
		if (known < tests.length) total += Math.round((total / known) * (tests.length - known));
		return { estimatedMs: Math.max(1, Math.round(total)), measuredTests: known, totalTests: tests.length };
	}
	const fallback = spec.complete ? 60000 : 12000;
	return { estimatedMs: fallback, measuredTests: 0, totalTests: tests.length };
}

const entries = [];
for (const [normalized, original] of inputByNormalized.entries()) {
	const spec = graphSpecs.get(normalized);
	const estimate = spec ? estimateSpec(spec) : { estimatedMs: 12000, measuredTests: 0, totalTests: 0 };
	entries.push({
		original,
		normalized,
		id: spec ? spec.id : `spec:${normalized}`,
		spec,
		estimatedMs: estimate.estimatedMs,
		measuredTests: estimate.measuredTests,
		totalTests: estimate.totalTests,
		dependencies: []
	});
}
const entryById = new Map(entries.map((entry) => [entry.id, entry]));
for (const entry of entries) {
	if (!entry.spec) continue;
	const deps = new Set();
	for (const dependency of entry.spec.dependsOn || []) {
		const depId = String(dependency).startsWith('spec:') ? String(dependency) : `spec:${normalizeSpec(dependency)}`;
		if (depId !== entry.id && entryById.has(depId)) deps.add(depId);
	}
	for (const edge of graph.edges || []) {
		if (!edge || edge.kind !== 'dependsOn' || edge.to !== entry.id) continue;
		const depId = String(edge.from).startsWith('spec:') ? String(edge.from) : `spec:${normalizeSpec(edge.from)}`;
		if (depId !== entry.id && entryById.has(depId)) deps.add(depId);
	}
	entry.dependencies = Array.from(deps).sort();
}

const remaining = new Map(entries.map((entry) => [entry.id, entry]));
const completed = new Set();
const ordered = [];
const compare = (a, b) => (a.estimatedMs - b.estimatedMs) || String(a.normalized).localeCompare(String(b.normalized));

while (remaining.size) {
	const ready = Array.from(remaining.values()).filter((entry) => entry.dependencies.every((dep) => !entryById.has(dep) || completed.has(dep)));
	if (!ready.length) {
		const rest = Array.from(remaining.values()).sort(compare);
		for (const entry of rest) ordered.push(entry);
		break;
	}
	ready.sort(compare);
	const next = ready[0];
	ordered.push(next);
	completed.add(next.id);
	remaining.delete(next.id);
}

if (firstSpec) {
	const firstNormalized = normalizeSpec(firstSpec);
	const index = ordered.findIndex((entry) => entry.normalized === firstNormalized);
	if (index > 0) {
		const candidate = ordered[index];
		if (!candidate.dependencies || candidate.dependencies.length === 0) {
			ordered.splice(index, 1);
			ordered.unshift(candidate);
		}
	}
}

if (planOut) {
	try {
		fs.mkdirSync(path.dirname(planOut), { recursive: true });
		fs.writeFileSync(planOut, JSON.stringify({
			schemaVersion: 1,
			generatedAt: new Date().toISOString(),
			graph: graphFile,
			durations: durationsFile,
			order: ordered.map((entry, index) => ({
				position: index + 1,
				spec: entry.normalized,
				id: entry.id,
				estimatedMs: entry.estimatedMs,
				measuredTests: entry.measuredTests,
				totalTests: entry.totalTests,
				dependencies: entry.dependencies
			}))
		}, null, 2) + '\n');
	} catch (e) {}
}

process.stdout.write(ordered.map((entry) => entry.original).join('\n') + (ordered.length ? '\n' : ''));
