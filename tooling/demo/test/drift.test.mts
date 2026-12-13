/**
 * Tests of the drift of lines with variants: the content a line shows
 * at a position, the groups of a state, and the pick of the next turn.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { driftedText, driftGroups, driftPause, MAX_DRIFT_PAUSE, MIN_DRIFT_PAUSE, nextTurn } from '../src/drift.mjs';
import type { Line, PaneState } from '../src/index.mjs';

/** Returns a line with the content `text` and, when `group` is given, with `texts` as its variants in that group. */
function lineOf(id: string, text: string, group?: string, texts: string[] = []): Line {
	return { id, text, marks: [], from: [], ...(group === undefined ? {} : { variants: { group, texts } }) };
}

/** Returns a pane that holds `lines`. */
function paneOf(lines: Line[]): PaneState {
	return { id: 'code', lines, inserted: [], changed: [], removed: [] };
}

test('a line shows its own content at position 0 and its variants from 1 on; a line without variants never changes', () => {
	const line = lineOf('decl', 'find(sku)', 'lookup', ['lookup(sku)', 'get(sku)']);
	assert.deepEqual([0, 1, 2, 3].map((position) => driftedText(line, position)), ['find(sku)', 'lookup(sku)', 'get(sku)', 'find(sku)']);
	assert.equal(driftedText(lineOf('end', '}'), 2), '}');
});

test('the groups of a state are the groups its lines name, each with the number of its variants', () => {
	const panes = [paneOf([lineOf('a', 'find()', 'lookup', ['get()', 'fetch()']), lineOf('b', '}'), lineOf('c', 'all()', 'list', ['list()'])])];
	assert.deepEqual([...driftGroups(panes)], [['lookup', 2], ['list', 1]]);
});

test('the next turn takes a group to a position other than the one it has', () => {
	const groups = new Map([['lookup', 2], ['list', 1]]);
	assert.deepEqual(nextTurn(groups, new Map(), () => 0), { group: 'lookup', position: 1 });
	assert.deepEqual(nextTurn(groups, new Map([['lookup', 1]]), () => 0), { group: 'lookup', position: 2 });
	assert.deepEqual(nextTurn(groups, new Map([['lookup', 2]]), () => 0), { group: 'lookup', position: 0 });
	assert.deepEqual(nextTurn(groups, new Map([['list', 1]]), () => 0.99), { group: 'list', position: 0 });
	for (const current of [0, 1, 2]) {
		for (const random of [0, 0.3, 0.6, 0.99]) {
			assert.notEqual(nextTurn(new Map([['lookup', 2]]), new Map([['lookup', current]]), () => random)?.position, current);
		}
	}
	assert.equal(nextTurn(new Map(), new Map(), () => 0.5), undefined);
});

test('the pause before a turn lies between the shortest and the longest one', () => {
	assert.equal(driftPause(() => 0), MIN_DRIFT_PAUSE);
	assert.ok(driftPause(() => 0.999) < MAX_DRIFT_PAUSE);
});
