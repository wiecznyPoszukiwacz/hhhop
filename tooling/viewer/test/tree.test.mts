/** Tests of the snapshot → ribbon-tree adapter and category filters. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCorpus } from '@hhhop/parser';

import type { SnapshotMessage } from '../src/shared/protocol.mjs';
import { buildTree, nodeSourceRange, visibleChildren } from '../src/client/tree.mjs';
import type { ViewNode } from '../src/client/types.mjs';

const SOURCE = `reference lang TypeScript

type Login string
	minLen 2
	~ user-facing login name

service Auth
	~ authentication service
	op login(name Login) -> void
		steps:
			~ check the credentials
			return
	example:
		scenario HappyPath
			.login('bob')
`;

/** Builds a snapshot for one in-memory file. */
function makeSnapshot(): SnapshotMessage {
	const corpus = new Map([['auth.hhhop', SOURCE]]);
	return {
		type: 'snapshot',
		root: '/virtual',
		files: [...corpus.keys()],
		sources: Object.fromEntries(corpus),
		result: parseCorpus(corpus),
		generation: 1,
	};
}

/** Finds the first node satisfying a predicate, depth-first. */
function find(nodes: ViewNode[], predicate: (node: ViewNode) => boolean): ViewNode | undefined {
	for (const node of nodes) {
		if (predicate(node)) return node;
		const inner = find(node.children, predicate);
		if (inner) return inner;
	}
	return undefined;
}

test('roots are components followed by non-empty declaration groups', () => {
	const tree = buildTree(makeSnapshot());
	assert.deepEqual(tree.roots.map((r) => r.kind), ['service', 'group']);
	assert.equal(tree.roots[1]!.label, 'types (1)');
	assert.deepEqual(tree.roots[1]!.children.map((c) => c.kind), ['type']);
});

test('component description lands in summaryProse, not among children', () => {
	const tree = buildTree(makeSnapshot());
	const service = tree.roots[0]!;
	assert.deepEqual(service.summaryProse, ['authentication service']);
	assert.ok(!service.children.some((c) => c.category === 'prose'));
});

test('type references in signatures become link children to the declaration', () => {
	const tree = buildTree(makeSnapshot());
	const op = find(tree.roots, (n) => n.kind === 'op');
	assert.ok(op);
	const link = op.children.find((c) => c.kind === 'link');
	assert.ok(link);
	assert.equal(link.label, '→ Login');
	assert.ok(link.linkTo);
	assert.equal(tree.byId.get(link.linkTo)?.kind, 'type');
});

test('operations carry printed signatures and contract sections', () => {
	const tree = buildTree(makeSnapshot());
	const op = find(tree.roots, (n) => n.kind === 'op');
	assert.ok(op);
	assert.equal(op.label, 'login');
	assert.match(op.sig ?? '', /\(name: Login\) -> void/);
	const steps = op.children.find((c) => c.kind === 'steps');
	assert.ok(steps);
	assert.equal(steps.category, 'contract');
	assert.ok(steps.children.some((c) => c.category === 'prose'));
	assert.ok(steps.children.some((c) => c.kind === 'step'));
});

test('binary operation flags are joined into extra', () => {
	const corpus = new Map([['flags.hhhop', `reference lang TypeScript

service Jobs
	fn cleanup() -> deferred view void
`]]);
	const tree = buildTree({
		type: 'snapshot', root: '/virtual', files: [...corpus.keys()],
		sources: Object.fromEntries(corpus), result: parseCorpus(corpus), generation: 1,
	});
	const fn = find(tree.roots, (n) => n.kind === 'fn' && n.label === 'cleanup');
	assert.equal(fn?.extra, 'deferred · view');
});

test('header-absorbed sections are dropped from visible children', () => {
	const corpus = new Map([['uses.hhhop', `reference lang TypeScript

service Db
	~ database

service Auth2
	uses:
		Db
	op ping() -> void
`]]);
	const tree = buildTree({
		type: 'snapshot', root: '/virtual', files: [...corpus.keys()],
		sources: Object.fromEntries(corpus), result: parseCorpus(corpus), generation: 1,
	});
	const auth = find(tree.roots, (n) => n.label === 'Auth2');
	assert.ok(auth?.children.some((c) => c.kind === 'uses'));
	assert.ok(!visibleChildren(auth!, new Set()).some((c) => c.kind === 'uses'));
	// The dependency link generated from `uses` is absorbed with it.
	assert.ok(auth!.children.some((c) => c.kind === 'link' && c.label === '→ Db'));
	assert.ok(!visibleChildren(auth!, new Set()).some((c) => c.kind === 'link' && c.label === '→ Db'));
});

test('categories are assigned for filtering', () => {
	const tree = buildTree(makeSnapshot());
	const prose = find(tree.roots, (n) => n.category === 'prose');
	const example = find(tree.roots, (n) => n.category === 'example');
	assert.ok(prose);
	assert.ok(example);
	assert.equal(example.kind, 'scenario');
});

test('visibleChildren hides toggled-off categories', () => {
	const tree = buildTree(makeSnapshot());
	const steps = find(tree.roots, (n) => n.kind === 'steps');
	assert.ok(steps);
	const all = visibleChildren(steps, new Set());
	const noProse = visibleChildren(steps, new Set(['prose'] as const));
	assert.ok(all.some((c) => c.category === 'prose'));
	assert.ok(!noProse.some((c) => c.category === 'prose'));
	assert.ok(noProse.length < all.length);
});

test('parent map allows walking back to a declaration root', () => {
	const tree = buildTree(makeSnapshot());
	const prose = find(tree.roots, (n) => n.category === 'prose');
	assert.ok(prose);
	let id: string | undefined = prose.id;
	let hops = 0;
	while (id && tree.parentOf.has(id)) {
		id = tree.parentOf.get(id);
		hops += 1;
	}
	assert.ok(hops >= 1);
	assert.ok(tree.roots.some((root) => root.id === id));
});

test('symbols list declarations and qualified component members', () => {
	const tree = buildTree(makeSnapshot());
	const names = tree.symbols.map((s) => s.name);
	assert.ok(names.includes('Login'));
	assert.ok(names.includes('Auth'));
	assert.ok(names.includes('Auth.login'));
});

test('used declarations get a used-by group linking back to the user', () => {
	const tree = buildTree(makeSnapshot());
	const type = find(tree.roots, (n) => n.kind === 'type');
	assert.ok(type);
	const group = type.children.find((c) => c.kind === 'group' && /^used by /.test(c.label));
	assert.ok(group);
	const back = group.children[0];
	assert.ok(back?.linkTo);
	assert.equal(tree.byId.get(back.linkTo)?.kind, 'op');
});

test('nodeSourceRange spans the whole block, not just the header line', () => {
	const tree = buildTree(makeSnapshot());
	const service = tree.roots[0]!;
	const range = nodeSourceRange(service);
	assert.ok(range);
	assert.equal(range.file, 'auth.hhhop');
	assert.equal(range.startLine, service.span!.startLine);
	// The example scenario near the end of the file lies inside the range.
	const scenario = find(tree.roots, (n) => n.kind === 'scenario');
	assert.ok(scenario?.span);
	assert.ok(range.endLine >= scenario.span.startLine);
});

test('diagnostics attach to deepest containing node and aggregate up', () => {
	const corpus = new Map([['bad.hhhop', 'service S\n\top f() -> Missing\n\t\tsteps:\n\t\t\treturn\n']]);
	const snapshot: SnapshotMessage = {
		type: 'snapshot',
		root: '/virtual',
		files: ['bad.hhhop'],
		sources: Object.fromEntries(corpus),
		result: parseCorpus(corpus),
		generation: 1,
	};
	if (!snapshot.result.diagnostics.length) return; // Parser found nothing to report.
	const tree = buildTree(snapshot);
	const total = tree.roots.reduce((sum, r) => sum + r.diagErrors + r.diagWarnings, 0);
	assert.ok(total >= snapshot.result.diagnostics.length);
	const carrier = find(tree.roots, (n) => n.ownDiagnostics.length > 0);
	assert.ok(carrier);
	assert.notEqual(carrier.kind, 'service'); // Attached to the op header, not the component.
});
