#!/usr/bin/env node
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const specsRoot = path.join(__dirname, 'specs');
const defaultConfigPath = path.join(__dirname, 'test-graph.config.json');
const defaultGroupsPath = path.join(__dirname, 'spec-groups.json');
const defaultOutPath = path.join(__dirname, 'test-graph.json');

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
	const match = arg.match(/^--([^=]+)=(.*)$/);
	return match ? [match[1], match[2]] : [arg.replace(/^--/, ''), '1'];
}));

const configPath = path.resolve(args.config || defaultConfigPath);
const groupsPath = path.resolve(args.groups || defaultGroupsPath);
const outPath = path.resolve(args.out || defaultOutPath);
const checkOnly = args.check === '1';

function readJson(file, fallback) {
	try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}

function walkSpecs(dir, out = []) {
	if (!fs.existsSync(dir)) return out;
	for (const name of fs.readdirSync(dir).sort()) {
		const full = path.join(dir, name);
		const stat = fs.statSync(full);
		if (stat.isDirectory()) walkSpecs(full, out);
		else if (stat.isFile() && name.endsWith('.spec.js')) out.push(full);
	}
	return out;
}

function parseTests(source, file) {
	const tests = [];
	const pattern = /^[ \t]*test(?:\.(?:skip|only|fixme|slow))?\(\s*(['"])(.*?)\1/gm;
	let match;
	while ((match = pattern.exec(source)) !== null) {
		const line = source.slice(0, match.index).split(/\r?\n/).length;
		tests.push({
			id: `${file}:${line}`,
			file,
			line,
			title: match[2],
			resources: []
		});
	}
	return tests;
}

function resourcesForSpec(source, file, resourceRules) {
	const found = [];
	for (const resource of resourceRules) {
		let mode = '';
		if (Array.isArray(resource.exclusiveSpecs) && resource.exclusiveSpecs.includes(file)) {
			mode = 'exclusive';
		} else if (Array.isArray(resource.sharedSpecs) && resource.sharedSpecs.includes(file)) {
			mode = 'shared';
		} else if (Array.isArray(resource.exclusivePatterns) && resource.exclusivePatterns.some((pattern) => source.includes(pattern))) {
			mode = 'exclusive';
		} else if (Array.isArray(resource.sharedPatterns) && resource.sharedPatterns.some((pattern) => source.includes(pattern))) {
			mode = 'shared';
		}
		if (mode) found.push({ id: resource.id, mode });
	}
	return found.sort((a, b) => a.id.localeCompare(b.id));
}

function modeForResource(resourceId, resources) {
	const match = resources.find((item) => item.id === resourceId);
	return match ? match.mode : '';
}

function main() {
	const config = readJson(configPath, null);
	if (!config) {
		console.error(`[test-graph] Konfiguration nicht lesbar: ${configPath}`);
		process.exit(2);
	}
	const groups = readJson(groupsPath, { complete: [] });
	const complete = new Set((groups.complete || []).map((value) => String(value).replace(/^specs\//, '')));
	const resourceRules = Array.isArray(config.resources) ? config.resources : [];

	const specFiles = walkSpecs(specsRoot);
	const specs = [];
	const specById = new Map();
	const hash = crypto.createHash('sha256');

	for (const absoluteFile of specFiles) {
		const relativeFile = path.relative(specsRoot, absoluteFile).replace(/\\/g, '/');
		const source = fs.readFileSync(absoluteFile, 'utf8');
		const tests = parseTests(source, relativeFile);
		const resources = resourcesForSpec(source, relativeFile, resourceRules);
		for (const test of tests) test.resources = resources.map((item) => ({ ...item }));
		const suite = relativeFile.startsWith('frontend/') ? 'frontend' : 'backend';
		const id = `spec:${relativeFile}`;
		const spec = {
			id,
			file: relativeFile,
			suite,
			complete: complete.has(relativeFile),
			parallelRisk: resources.length > 0,
			resources,
			dependsOn: [],
			conflictsWith: [],
			tests
		};
		specs.push(spec);
		specById.set(id, spec);
		hash.update(relativeFile);
		hash.update('\0');
		hash.update(source);
		hash.update('\0');
	}
	hash.update(JSON.stringify(config));
	hash.update(JSON.stringify(groups));

	const conflicts = [];
	for (const resource of resourceRules) {
		const users = [];
		for (const spec of specs) {
			const mode = modeForResource(resource.id, spec.resources);
			if (mode) users.push({ spec, mode });
		}
		if (!users.length) continue;
		for (let i = 0; i < users.length; i++) {
			for (let j = i + 1; j < users.length; j++) {
				const left = users[i];
				const right = users[j];
				if (left.mode !== 'exclusive' && right.mode !== 'exclusive') continue;
				const a = left.spec.id < right.spec.id ? left.spec.id : right.spec.id;
				const b = left.spec.id < right.spec.id ? right.spec.id : left.spec.id;
				conflicts.push({ a, b, resource: resource.id });
				const specA = specById.get(a);
				const specB = specById.get(b);
				if (specA && !specA.conflictsWith.includes(b)) specA.conflictsWith.push(b);
				if (specB && !specB.conflictsWith.includes(a)) specB.conflictsWith.push(a);
			}
		}
	}
	for (const spec of specs) spec.conflictsWith.sort();

	const edges = [];
	for (const spec of specs) {
		for (const resource of spec.resources) {
			edges.push({
				from: spec.id,
				to: `resource:${resource.id}`,
				kind: 'uses',
				resource: resource.id,
				mode: resource.mode
			});
		}
		for (const dependency of spec.dependsOn) {
			edges.push({ from: dependency, to: spec.id, kind: 'dependsOn' });
		}
	}
	for (const dependency of Array.isArray(config.dependsOn) ? config.dependsOn : []) {
		if (!dependency || !dependency.from || !dependency.to) continue;
		const fromId = dependency.from.startsWith('spec:') ? dependency.from : `spec:${dependency.from}`;
		const toId = dependency.to.startsWith('spec:') ? dependency.to : `spec:${dependency.to}`;
		if (!specById.has(fromId) || !specById.has(toId)) continue;
		if (!specById.get(toId).dependsOn.includes(fromId)) specById.get(toId).dependsOn.push(fromId);
		edges.push({ from: fromId, to: toId, kind: 'dependsOn', reason: dependency.reason || '' });
	}

	const resources = resourceRules.map((resource) => {
		const users = specs
			.filter((spec) => modeForResource(resource.id, spec.resources))
			.map((spec) => ({ spec: spec.id, mode: modeForResource(resource.id, spec.resources) }));
		return {
			id: resource.id,
			label: resource.label,
			path: resource.path,
			description: resource.description,
			specs: users
		};
	});

	const graph = {
		schemaVersion: 1,
		generatedBy: 'tests/e2e/build-test-graph.mjs',
		sourceHash: hash.digest('hex'),
		summary: {
			specs: specs.length,
			tests: specs.reduce((count, spec) => count + spec.tests.length, 0),
			backendSpecs: specs.filter((spec) => spec.suite === 'backend').length,
			frontendSpecs: specs.filter((spec) => spec.suite === 'frontend').length,
			completeSpecs: specs.filter((spec) => spec.complete).length,
			fastSpecs: specs.filter((spec) => !spec.complete).length,
			resources: resources.length,
			conflicts: conflicts.length,
			parallelSafeSpecs: specs.filter((spec) => spec.resources.length === 0).length
		},
		environment: config.environment || [],
		resources,
		specs,
		conflicts,
		edges
	};

	const serialized = JSON.stringify(graph, null, 2) + '\n';
	if (checkOnly) {
		const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
		if (existing !== serialized) {
			console.error(`[test-graph] veraltet: ${outPath}`);
			process.exit(1);
		}
		console.log(`[test-graph] aktuell: ${graph.summary.specs} Specs, ${graph.summary.tests} Tests, ${graph.summary.conflicts} Konflikte`);
		return;
	}
	fs.mkdirSync(path.dirname(outPath), { recursive: true });
	fs.writeFileSync(outPath, serialized);
	console.log(`[test-graph] ${graph.summary.specs} Specs, ${graph.summary.tests} Tests, ${graph.summary.resources} Ressourcen, ${graph.summary.conflicts} Konflikte → ${path.relative(projectRoot, outPath) || outPath}`);
}

main();
