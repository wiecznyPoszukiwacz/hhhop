/** Tests of the fuzzy scorer and full-text search. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fuzzyScore, searchSymbols, searchText } from '../src/client/search.mjs';
import type { SymbolEntry } from '../src/client/types.mjs';

/** Shorthand for a symbol entry with just a name. */
function sym(name: string): SymbolEntry {
	return { name, id: name, kind: 'type' };
}

test('fuzzyScore matches subsequences case-insensitively', () => {
	assert.notEqual(fuzzyScore('lgn', 'login'), undefined);
	assert.notEqual(fuzzyScore('LGN', 'login'), undefined);
	assert.equal(fuzzyScore('xyz', 'login'), undefined);
	assert.equal(fuzzyScore('', 'anything'), 0);
});

test('fuzzyScore prefers word starts and consecutive runs', () => {
	const wordStart = fuzzyScore('log', 'Genie.login')!;
	const scattered = fuzzyScore('log', 'dialogFooBarg')!;
	assert.ok(wordStart > scattered);
});

test('searchSymbols returns best matches first, capped at the limit', () => {
	const symbols = [sym('Login'), sym('LoginProcess'), sym('Backlog'), sym('Token')];
	const hits = searchSymbols('login', symbols, 2);
	assert.equal(hits.length, 2);
	assert.equal(hits[0]!.name, 'Login');
});

test('searchText finds lines by substring with 1-based positions', () => {
	const sources = { 'a.hhhop': 'service Auth\n\top login() -> void\n' };
	const hits = searchText('op login', sources);
	assert.equal(hits.length, 1);
	assert.deepEqual(hits[0], { file: 'a.hhhop', line: 2, text: 'op login() -> void' });
	assert.equal(searchText('', sources).length, 0);
});
