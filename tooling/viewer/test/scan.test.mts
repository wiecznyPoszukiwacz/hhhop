/** Tests of corpus scanning (directory walk and glob handling). */

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { isGlobPattern, scanCorpus } from '../src/server/scan.mjs';

const root = mkdtempSync(join(tmpdir(), 'hhhop-viewer-scan-'));
mkdirSync(join(root, 'sub'));
writeFileSync(join(root, 'a.hhhop'), 'class A\n');
writeFileSync(join(root, 'sub', 'b.hhhop'), 'class B\n');
writeFileSync(join(root, 'sub', 'ignored.txt'), 'not hhhop\n');

after(() => rmSync(root, { recursive: true, force: true }));

test('glob detection', () => {
	assert.equal(isGlobPattern('spec/**/*.hhhop'), true);
	assert.equal(isGlobPattern('spec/dir'), false);
});

test('directory scan finds .hhhop files recursively with relative keys', () => {
	const { baseDir, corpus } = scanCorpus(root);
	assert.equal(baseDir, root);
	assert.deepEqual([...corpus.keys()], ['a.hhhop', 'sub/b.hhhop']);
	assert.equal(corpus.get('a.hhhop'), 'class A\n');
});

test('glob scan anchors keys at the working directory', () => {
	const { corpus } = scanCorpus('sub/*.hhhop', root);
	assert.deepEqual([...corpus.keys()], ['sub/b.hhhop']);
});

test('single file target scans just that file', () => {
	const { baseDir, corpus } = scanCorpus(join(root, 'a.hhhop'));
	assert.equal(baseDir, root);
	assert.deepEqual([...corpus.keys()], ['a.hhhop']);
});
