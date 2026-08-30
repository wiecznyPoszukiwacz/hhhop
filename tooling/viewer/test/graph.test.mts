/** Tests of the symbol-graph extraction and layout step. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCorpus } from '@hhhop/parser';

import type { SnapshotMessage } from '../src/shared/protocol.mjs';
import { buildGraph, declarationOf, stepLayout } from '../src/client/graph.mjs';
import { buildTree } from '../src/client/tree.mjs';

const SOURCE = `type Login string
	~ user-facing login name

service Auth
	~ authentication service
	op login(name Login) -> void
		steps:
			return
`;

/** Builds the view tree for the in-memory fixture. */
function makeTree(): ReturnType<typeof buildTree> {
	const corpus = new Map([['auth.hhhop', SOURCE]]);
	const snapshot: SnapshotMessage = {
		type: 'snapshot',
		root: '/virtual',
		files: [...corpus.keys()],
		sources: Object.fromEntries(corpus),
		result: parseCorpus(corpus),
		generation: 1,
	};
	return buildTree(snapshot);
}

test('buildGraph extracts declaration nodes and aggregated edges', () => {
	const tree = makeTree();
	const graph = buildGraph(tree);
	const labels = graph.nodes.map((n) => n.label);
	assert.ok(labels.includes('Auth'));
	assert.ok(labels.includes('Login'));
	const auth = graph.nodes.findIndex((n) => n.label === 'Auth');
	const login = graph.nodes.findIndex((n) => n.label === 'Login');
	const edge = graph.edges.find((e) => e.from === auth && e.to === login);
	assert.ok(edge);
	assert.ok(edge.weight >= 1);
	assert.ok(graph.nodes[auth]!.degree >= 1);
});

test('declarationOf maps members to their component and decls to themselves', () => {
	const tree = makeTree();
	const service = tree.roots.find((r) => r.kind === 'service')!;
	const op = service.children.find((c) => c.kind === 'op')!;
	assert.equal(declarationOf(tree, op.id), service.id);
	assert.equal(declarationOf(tree, service.id), service.id);
	const group = tree.roots.find((r) => r.kind === 'group')!;
	const type = group.children[0]!;
	assert.equal(declarationOf(tree, type.id), type.id);
});

test('stepLayout separates coincident nodes and keeps positions finite', () => {
	const graph = buildGraph(makeTree());
	for (const node of graph.nodes) {
		node.x = 0;
		node.y = 0;
		node.vx = 0;
		node.vy = 0;
	}
	for (let i = 0; i < 50; i++) stepLayout(graph, 1);
	const [a, b] = graph.nodes;
	assert.ok(a && b);
	const distance = Math.hypot(a.x - b.x, a.y - b.y);
	assert.ok(distance > 1);
	for (const node of graph.nodes) {
		assert.ok(Number.isFinite(node.x));
		assert.ok(Number.isFinite(node.y));
	}
});
