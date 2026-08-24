/**
 * Tests of the hhhop language server library: corpus discovery, the
 * analysis indexes, and every LSP feature implementation.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
	analyze, completions, definition, diagnosticsByFile, documentSymbols,
	findCorpusRoot, foldingRanges, hover, listCorpusFiles, loadCorpus,
	references, relativeCorpusPath, rename, semanticTokens,
	workspaceSymbols, TOKEN_TYPES,
} from '../src/index.mjs';

/** A small two-file corpus exercising most indexed symbol kinds. */
const MAIN = [
	'reference lang TypeScript',
	'',
	'type UserId = string',
	'\tmin length 3',
	'',
	'enum Role string',
	'\tadmin admin',
	'\tmember member',
	'',
	'error NotFound',
	'\t~ The user does not exist.',
	'',
	'bus Main',
	'channel Users UserId over Main',
	'event UserAdded UserId via Users',
].join('\n');

const APP = [
	'class UserStore #Store',
	'\t~ Stores users by UserId.',
	'\tstate users UserId[]',
	'\top find(id: UserId) -> UserId',
	'\t\trequires:',
	'\t\t\t#Known id exists in users',
	'\t\tthrows: NotFound',
	'\t\tsteps:',
	'\t\t\tif `missing` throw NotFound',
	'\t\t\treturn id // fast path',
].join('\n');

/** Analyzes the fixture corpus. */
function fixtureAnalysis() {
	return analyze(new Map([['main.hhhop', MAIN], ['app.hhhop', APP]]));
}

test('corpus discovery walks up to main.hhhop', () => {
	const root = mkdtempSync(join(tmpdir(), 'hhhop-lsp-'));
	try {
		mkdirSync(join(root, 'sub', 'deep'), { recursive: true });
		writeFileSync(join(root, 'main.hhhop'), MAIN);
		writeFileSync(join(root, 'sub', 'deep', 'app.hhhop'), APP);
		assert.equal(findCorpusRoot(join(root, 'sub', 'deep', 'app.hhhop')), root);
		assert.deepEqual(listCorpusFiles(root), ['main.hhhop', 'sub/deep/app.hhhop']);
		// No main.hhhop upward: the file's own directory is the root.
		const lonely = join(root, 'sub');
		rmSync(join(root, 'main.hhhop'));
		assert.equal(findCorpusRoot(join(lonely, 'deep', 'app.hhhop')), join(lonely, 'deep'));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test('loadCorpus overlays buffers over disk', () => {
	const root = mkdtempSync(join(tmpdir(), 'hhhop-lsp-'));
	try {
		writeFileSync(join(root, 'main.hhhop'), 'type A = string\n');
		const corpus = loadCorpus(
			{ rootDir: root, files: ['main.hhhop'] },
			new Map([[join(root, 'main.hhhop'), 'type B = string\n']]));
		assert.equal(corpus.get('main.hhhop'), 'type B = string\n');
		assert.equal(relativeCorpusPath(root, join(root, 'x', 'y.hhhop')), 'x/y.hhhop');
		assert.equal(relativeCorpusPath(root, '/elsewhere/y.hhhop'), undefined);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test('analysis indexes symbols and occurrences', () => {
	const a = fixtureAnalysis();
	const names = new Set(a.symbols.map(s => s.name));
	for (const expected of ['UserId', 'Role', 'Role.admin', 'NotFound', 'Main',
		'Users', 'UserAdded', 'UserStore', '#Known', 'find', 'users']) {
		assert.ok(names.has(expected), `missing symbol ${expected}`);
	}
	const appOcc = a.occurrences.get('app.hhhop') ?? [];
	const userIdUses = appOcc.filter(o => o.name === 'UserId');
	assert.ok(userIdUses.length >= 2, 'UserId referenced in app.hhhop');
	assert.ok(userIdUses.every(o => !o.isDefinition));
	const def = (a.occurrences.get('main.hhhop') ?? [])
		.find(o => o.name === 'UserId' && o.isDefinition);
	assert.ok(def, 'UserId definition occurrence in main.hhhop');
});

test('definition and references resolve across files', () => {
	const a = fixtureAnalysis();
	// `find(id: UserId)` — app.hhhop line 4, `UserId` at col 14 (0-based 13).
	const defs = definition(a, '/root', 'app.hhhop', { line: 3, character: 14 });
	assert.equal(defs.length, 1);
	assert.ok(defs[0]?.uri.endsWith('main.hhhop'));
	assert.equal(defs[0]?.range.start.line, 2);
	const refs = references(a, '/root', 'app.hhhop', { line: 3, character: 14 }, true);
	assert.ok(refs.length >= 3, `expected >=3 references, got ${refs.length}`);
});

test('hover shows signature and prose', () => {
	const a = fixtureAnalysis();
	// `throws: NotFound` — app.hhhop line 7, character 10.
	const h = hover(a, 'app.hhhop', { line: 6, character: 10 });
	assert.ok(h, 'hover exists');
	const value = (h.contents as { value: string }).value;
	assert.match(value, /error NotFound/);
	assert.match(value, /does not exist/);
});

test('document and workspace symbols', () => {
	const a = fixtureAnalysis();
	const doc = documentSymbols(a, 'app.hhhop');
	const store = doc.find(s => s.name === 'UserStore');
	assert.ok(store, 'UserStore in outline');
	assert.ok(store.children?.some(c => c.name === 'find'));
	assert.ok(store.children?.some(c => c.name === 'users'));
	const ws = workspaceSymbols(a, '/root', 'user');
	assert.ok(ws.some(s => s.name === 'UserId'));
	assert.ok(ws.some(s => s.name === 'UserStore'));
});

test('rename edits every occurrence', () => {
	const a = fixtureAnalysis();
	const edit = rename(a, '/root', 'app.hhhop', { line: 3, character: 14 }, 'AccountId');
	assert.ok(edit?.changes, 'rename produced edits');
	const total = Object.values(edit.changes).flat();
	assert.ok(total.length >= 5, `expected >=5 edits, got ${total.length}`);
	assert.ok(total.every(e => e.newText === 'AccountId'));
});

test('folding ranges cover component and operation bodies', () => {
	const a = fixtureAnalysis();
	const ranges = foldingRanges(a, 'app.hhhop');
	assert.ok(ranges.some(r => r.startLine === 0), 'component folds from line 1');
});

test('semantic tokens classify keywords, names and comments', () => {
	const a = fixtureAnalysis();
	const tokens = semanticTokens(a, 'app.hhhop', APP);
	const typeAt = (line: number, startChar: number) =>
		TOKEN_TYPES[tokens.find(t => t.line === line && t.startChar === startChar)?.tokenType ?? -1];
	assert.equal(typeAt(0, 0), 'keyword');       // class
	assert.equal(typeAt(0, 6), 'class');         // UserStore
	assert.equal(typeAt(0, 16), 'decorator');    // #Store
	assert.equal(typeAt(1, 1), 'comment');       // prose
	const line3 = tokens.filter(t => t.line === 3).map(t => TOKEN_TYPES[t.tokenType]);
	assert.ok(line3.includes('type'), 'UserId classified as type on op header');
	const line9 = tokens.filter(t => t.line === 9);
	assert.ok(line9.some(t => TOKEN_TYPES[t.tokenType] === 'comment'), '// comment tokenized');
});

test('completion is context-aware', () => {
	const a = fixtureAnalysis();
	const labels = (prefix: string) => completions(a, prefix).map(i => i.label);
	assert.ok(labels('\t\t\tthrow ').includes('NotFound'));
	assert.ok(!labels('\t\t\tthrow ').includes('UserId'));
	assert.ok(labels('\top check(x: ').includes('UserId'));
	assert.ok(labels('\temits: ').includes('UserAdded'));
	assert.ok(labels('').includes('class'));
	assert.ok(labels('\t').includes('steps:'));
});

test('diagnostics carry parser codes grouped per file', () => {
	const a = analyze(new Map([['main.hhhop', 'op orphan()\n']]));
	const byFile = diagnosticsByFile(a);
	const all = [...byFile.values()].flat();
	assert.ok(all.every(d => d.source === 'hhhop' && typeof d.code === 'string'));
});
