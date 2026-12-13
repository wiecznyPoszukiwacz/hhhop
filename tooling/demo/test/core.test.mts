/**
 * Tests of the core: validation of a scenario document, application of
 * diffs along every path, and navigation.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { applyParts, applyStep, countLines, countMarks, emptyPanes, linkMap, panesOn, parseScenario, Player, replay, ScenarioError, sideOf, trailOf, validateScenario } from '../src/index.mjs';
import type { PaneState, PartRef, Scenario, ScenarioIssue, TrailStop } from '../src/index.mjs';

/** Root of the `@hhhop/demo` package (this file runs from `dist/test`). */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Returns a fresh copy of the sample scenario, as parsed JSON. */
function sample(): Scenario {
	return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'scenarios', 'sample.json'), 'utf8')) as Scenario;
}

/** Returns a fresh copy of the scenario that removes lines, as parsed JSON. */
function removal(): Scenario {
	return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'scenarios', 'removal.json'), 'utf8')) as Scenario;
}

/** Returns a fresh copy of the scenario of several files, as parsed JSON. */
function files(): Scenario {
	return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'scenarios', 'files.json'), 'utf8')) as Scenario;
}

/** Returns a fresh copy of the scenario of an order, as parsed JSON. */
function order(): Scenario {
	return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'scenarios', 'order.json'), 'utf8')) as Scenario;
}

/** Returns the ids of the panes of `panes` that hold a line: the files there are at the moment. */
function filled(panes: PaneState[]): string[] {
	return panes.filter((pane) => pane.lines.length > 0).map((pane) => pane.id);
}

/**
 * Returns the sample scenario with a second pane on either side,
 * `types` and `errors`, both empty until the step `limit` puts lines
 * into them.
 */
function severalFiles(): Scenario {
	const scenario = sample();
	scenario.panes.splice(1, 0, { id: 'types', title: 'types.hhhop', language: 'hhhop', side: 'source' });
	scenario.panes.push({ id: 'errors', title: 'errors.ts', language: 'ts' });
	const diffs = scenario.steps['limit']?.diffs ?? {};
	diffs['types'] = [{ op: 'insert', after: null, lines: [{ id: 'kind', text: 'type Kind string' }, '', '\tmaxLen 3'] }];
	diffs['errors'] = [{ op: 'insert', after: null, lines: [{ text: 'export type Kind = string', from: ['kind'] }] }];
	return scenario;
}

/** Returns the content of the pane `id` as one text. */
function textOf(panes: PaneState[], id: string): string {
	const pane = panes.find((candidate) => candidate.id === id);
	assert.ok(pane, `pane ${id}`);
	return pane.lines.map((line) => line.text).join('\n');
}

/** Returns the sample scenario after `change` modified it, with the problems validation finds in it. */
function issuesAfter(change: (scenario: Scenario) => void): ScenarioIssue[] {
	const scenario = sample();
	change(scenario);
	return validateScenario(scenario);
}

/** Returns where `part` is in its step and where its note stands, without the text of the note. */
function placeOf(part: PartRef | undefined): Omit<PartRef, 'note'> | undefined {
	return part && { number: part.number, count: part.count, pane: part.pane, after: part.after };
}

/** Returns the steps of `trail` as texts, e.g. `limit: ahead`. */
function statuses(trail: TrailStop[]): string[] {
	return trail.map((stop) => `${stop.id}: ${stop.status}`);
}

/** Returns the codes of `issues`. */
function codes(issues: ScenarioIssue[]): string[] {
	return issues.map((issue) => issue.code);
}

test('the sample scenario is valid', () => {
	assert.deepEqual(validateScenario(sample()), []);
	assert.equal(parseScenario(sample()).id, 'sample');
});

test('the removal scenario is valid and removes what it says', () => {
	const scenario = removal();
	assert.deepEqual(validateScenario(scenario), []);
	const [spec, code] = replay(scenario, ['limited', 'unlimited']);
	assert.ok(spec && code);
	assert.deepEqual(spec.removed.map((line) => line.id), ['gap', 'toomuch', 'toomuch.prose']);
	assert.deepEqual(code.removed.map((line) => line.id), ['ts.result', 'ts.gap', 'ts.limit', 'ts.ok']);
});

test('the scenario of several files is valid, and its files come and go', () => {
	const scenario = files();
	assert.deepEqual(validateScenario(scenario), []);
	assert.deepEqual([panesOn(scenario, 'source'), panesOn(scenario, 'derived')], [['spec', 'types'], ['code', 'itemid', 'errors', 'result']]);

	const start = replay(scenario, ['one-file']);
	assert.deepEqual(filled(start), ['spec', 'code', 'itemid', 'errors']);

	// Declarations that move to another file of the specification touch no line of the code and keep their links.
	const split = replay(scenario, ['one-file', 'split']);
	assert.deepEqual(filled(split), ['spec', 'types', 'code', 'itemid', 'errors']);
	assert.deepEqual(countLines(scenario, [split]), { source: 10, sourcePanes: 2, derived: 0, derivedPanes: 0 });
	assert.equal(textOf(split, 'spec'), [
		'component Cart',
		'\t~ Holds the products a user wants to buy.',
		'',
		'\top add(id ItemId)',
		'\t\tthrows: TooMuch',
	].join('\n'));
	assert.deepEqual(linkMap(split).get('toomuch'), linkMap(start).get('toomuch'));
	assert.deepEqual(linkMap(split).get('toomuch'), ['ts.limit', 'err.class']);

	// A file goes with its last line, and another comes with its first.
	const returned = replay(scenario, ['one-file', 'split', 'returned']);
	assert.deepEqual(filled(returned), ['spec', 'types', 'code', 'itemid', 'result']);
	assert.deepEqual(countLines(scenario, [returned]), { source: 2, sourcePanes: 1, derived: 10, derivedPanes: 3 });

	const last = replay(scenario, ['one-file', 'split', 'returned', 'max-items']);
	assert.deepEqual(countLines(scenario, [last]), { source: 3, sourcePanes: 2, derived: 2, derivedPanes: 1 });
	assert.deepEqual([returned, last].map((panes) => countMarks(scenario, panes).map((mark) => mark.lines)), [[2], [1]]);
});

test('the scenario of an order is valid, loses its guesses step by step and ends with one, on the bus', () => {
	const scenario = order();
	assert.deepEqual(validateScenario(scenario), []);
	assert.deepEqual([panesOn(scenario, 'source'), panesOn(scenario, 'derived')], [['spec', 'events'], ['code', 'bus']]);

	const path = ['prose', 'states', 'transitions', 'refusals', 'events'];
	const states = path.map((_, index) => replay(scenario, path.slice(0, index + 1)));
	assert.deepEqual(states.map((panes) => countMarks(scenario, panes).map((mark) => mark.lines)), [[6], [5], [2], [0], [1]]);

	// The second file of each side comes with the last step only.
	assert.deepEqual(states.map(filled), [['spec', 'code'], ['spec', 'code'], ['spec', 'code'], ['spec', 'code'], ['spec', 'events', 'code', 'bus']]);

	// The guess that is left is the line made from the declaration of the bus.
	const last = states[states.length - 1]!;
	const guessed = last.flatMap((pane) => pane.lines.filter((line) => line.marks.includes('guess')).map((line) => line.id));
	assert.deepEqual(guessed, ['ts.bus']);
	assert.deepEqual(linkMap(last).get('bus'), ['ts.bus']);
});

test('the start step builds the initial content from empty panes', () => {
	const panes = replay(sample(), ['prose']);
	assert.equal(textOf(panes, 'spec'), [
		'component Cart',
		'\t~ Holds the products a user wants to buy.',
		'',
		'\top add(id string)',
	].join('\n'));
	assert.equal(textOf(panes, 'code'), [
		'export class Cart {',
		'\tprivate items: string[] = []',
		'',
		'\tpublic add(id: string): void {',
		'\t\tif (this.items.length >= 50) return',
		'\t\tthis.items.push(id)',
		'\t}',
		'}',
	].join('\n'));
});

test('the full path applies every diff', () => {
	const panes = replay(sample(), ['prose', 'item-id', 'limit']);
	assert.equal(textOf(panes, 'spec'), [
		'component Cart',
		'\t~ Holds the products a user wants to buy.',
		'',
		'\top add(id ItemId) -> void on fail TooMuch',
		'',
		'type ItemId string',
		'\tmaxLen 10',
		'\tstartsWith ITM',
		'',
		'error TooMuch',
		'\t~ adding the product would exceed the cart\'s limit',
	].join('\n'));
	assert.equal(textOf(panes, 'code'), [
		'export type AddResult = { ok: true } | { ok: false; error: \'TooMuch\' }',
		'',
		'export type ItemId = string & { readonly brand: \'ItemId\' }',
		'',
		'export function toItemId(value: string): ItemId {',
		'\tif (value.length > 10) throw new RangeError(\'ItemId: longer than 10 characters\')',
		'\tif (!value.startsWith(\'ITM\')) throw new RangeError(\'ItemId: does not start with ITM\')',
		'\treturn value as ItemId',
		'}',
		'',
		'export class Cart {',
		'\tprivate items: ItemId[] = []',
		'',
		'\tpublic add(id: ItemId): AddResult {',
		'\t\tif (this.items.length >= 50) return { ok: false, error: \'TooMuch\' }',
		'\t\tthis.items.push(id)',
		'\t\treturn { ok: true }',
		'\t}',
		'}',
	].join('\n'));
});

test('a path that skips the optional step applies the later diff as well', () => {
	const panes = replay(sample(), ['prose', 'limit']);
	assert.equal(textOf(panes, 'spec'), [
		'component Cart',
		'\t~ Holds the products a user wants to buy.',
		'',
		'\top add(id string) -> void on fail TooMuch',
		'',
		'error TooMuch',
		'\t~ adding the product would exceed the cart\'s limit',
	].join('\n'));
	assert.equal(textOf(panes, 'code'), [
		'export type AddResult = { ok: true } | { ok: false; error: \'TooMuch\' }',
		'',
		'export class Cart {',
		'\tprivate items: string[] = []',
		'',
		'\tpublic add(id: string): AddResult {',
		'\t\tif (this.items.length >= 50) return { ok: false, error: \'TooMuch\' }',
		'\t\tthis.items.push(id)',
		'\t\treturn { ok: true }',
		'\t}',
		'}',
	].join('\n'));
});

test('a state records what its last step inserted, changed and removed', () => {
	const scenario = sample();
	const spec = replay(scenario, ['prose', 'item-id']).find((pane) => pane.id === 'spec');
	assert.ok(spec);
	assert.deepEqual(spec.inserted, ['~item-id/spec/0', 'itemid', 'itemid.max', 'itemid.prefix']);
	assert.deepEqual(spec.changed, ['add']);
	assert.deepEqual(spec.removed, []);

	scenario.steps['limit']?.diffs['code']?.push({ op: 'remove', lines: ['ts.push'] });
	const code = replay(scenario, ['prose', 'limit']).find((pane) => pane.id === 'code');
	assert.ok(code);
	assert.deepEqual(code.removed.map((line) => line.text), ['\t\tthis.items.push(id)']);
	assert.ok(!code.lines.some((line) => line.id === 'ts.push'));
});

test('lines keep their marks and origins, and a set replaces only what it names', () => {
	const code = replay(sample(), ['prose', 'item-id', 'limit']).find((pane) => pane.id === 'code');
	assert.ok(code);
	const limit = code.lines.find((line) => line.id === 'ts.limit');
	assert.deepEqual(limit?.marks, ['guess']);
	assert.deepEqual(limit?.from, ['toomuch']);
	assert.deepEqual(code.lines.find((line) => line.id === 'ts.add')?.from, ['add', 'itemid']);
});

test('the last step of the sample takes a guess away, on either path', () => {
	const full = replay(sample(), ['prose', 'item-id', 'limit', 'max-items']);
	assert.equal(textOf(full, 'spec'), [
		'const MAX_ITEMS integer = 50',
		'',
		'component Cart',
		'\t~ Holds the products a user wants to buy.',
		'',
		'\top add(id ItemId) -> void on fail TooMuch',
		'\t\tmust:',
		'\t\t\tif the cart holds MAX_ITEMS products -> fail with TooMuch',
		'',
		'type ItemId string',
		'\tmaxLen 10',
		'\tstartsWith ITM',
		'',
		'error TooMuch',
		'\t~ adding the product would exceed the cart\'s limit',
	].join('\n'));
	assert.equal(textOf(full, 'code').split('\n')[0], 'const MAX_ITEMS = 50');

	for (const path of [['prose', 'item-id', 'limit', 'max-items'], ['prose', 'limit', 'max-items']]) {
		const scenario = sample();
		const before = replay(scenario, path.slice(0, -1));
		const after = replay(scenario, path);
		assert.deepEqual(countMarks(scenario, before).map((mark) => mark.lines), [2]);
		assert.deepEqual(countMarks(scenario, after).map((mark) => mark.lines), [1]);
		assert.deepEqual(after.find((pane) => pane.id === 'code')?.lines.find((line) => line.id === 'ts.limit'), {
			id: 'ts.limit',
			text: '\t\tif (this.items.length >= MAX_ITEMS) return { ok: false, error: \'TooMuch\' }',
			marks: [],
			from: ['add.full', 'toomuch'],
		});
	}
});

test('links join a line with its origins and with the lines made from it', () => {
	const links = linkMap(replay(sample(), ['prose', 'item-id']));
	assert.deepEqual(links.get('itemid'), ['~item-id/code/0', '~item-id/code/2', 'ts.add']);
	assert.deepEqual(links.get('ts.add'), ['add', 'itemid']);
	assert.deepEqual(links.get('add'), ['ts.add', 'ts.push']);
	assert.deepEqual(links.get('itemid.max'), ['~item-id/code/3']);
	assert.equal(links.has('ts.items'), false);
	assert.equal(links.has('~prose/spec/0'), false);
});

test('applying a step leaves the given panes as they were', () => {
	const scenario = sample();
	const before = applyStep(scenario, emptyPanes(scenario), 'prose');
	const snapshot = JSON.stringify(before);
	applyStep(scenario, before, 'item-id');
	assert.equal(JSON.stringify(before), snapshot);
});

test('the player moves forward along the transitions, back and to the start', () => {
	const player = new Player(parseScenario(sample()));
	assert.deepEqual(player.state.path, ['prose']);
	assert.deepEqual(player.state.next, [
		{ id: 'item-id', name: 'Tighten the Id type' },
		{ id: 'limit', name: 'Return an error over the limit' },
	]);
	assert.equal(player.state.canGoBack, false);
	assert.equal(player.back().stepId, 'prose');

	const second = player.advance('item-id');
	assert.equal(second.step.name, 'Tighten the Id type');
	assert.deepEqual(second.next.map((next) => next.id), ['limit']);
	assert.equal(second.canGoBack, true);

	const last = player.advance('limit');
	assert.deepEqual(last.path, ['prose', 'item-id', 'limit']);
	assert.deepEqual(last.next, [{ id: 'max-items', name: 'Name the limit' }]);
	assert.throws(() => player.advance('item-id'), /cannot be reached/);

	const back = player.back();
	assert.deepEqual(back.path, ['prose', 'item-id']);
	assert.deepEqual(back.panes, replay(sample(), ['prose', 'item-id']));
	assert.deepEqual(player.restart().path, ['prose']);
	assert.deepEqual(player.state.panes, replay(sample(), ['prose']));
});

test('the player counts the lines each step touched and the lines touched so far', () => {
	const player = new Player(parseScenario(sample()));
	assert.deepEqual(player.state.stepCount, { source: 0, sourcePanes: 0, derived: 0, derivedPanes: 0 });
	assert.deepEqual(player.state.totalCount, { source: 0, sourcePanes: 0, derived: 0, derivedPanes: 0 });

	const second = player.advance('item-id');
	assert.deepEqual(second.stepCount, { source: 4, sourcePanes: 1, derived: 8, derivedPanes: 1 });
	assert.deepEqual(second.totalCount, { source: 4, sourcePanes: 1, derived: 8, derivedPanes: 1 });

	const last = player.advance('limit');
	assert.deepEqual(last.stepCount, { source: 3, sourcePanes: 1, derived: 4, derivedPanes: 1 });
	assert.deepEqual(last.totalCount, { source: 7, sourcePanes: 1, derived: 12, derivedPanes: 1 });

	assert.deepEqual(player.back().totalCount, { source: 4, sourcePanes: 1, derived: 8, derivedPanes: 1 });
	assert.deepEqual(player.restart().totalCount, { source: 0, sourcePanes: 0, derived: 0, derivedPanes: 0 });
});

test('a removed line is counted and a blank one is not', () => {
	const scenario = sample();
	scenario.steps['limit']?.diffs['code']?.push({ op: 'remove', lines: ['ts.push', '~prose/code/1'] });
	assert.deepEqual(countLines(scenario, [replay(scenario, ['prose', 'limit'])]), { source: 3, sourcePanes: 1, derived: 5, derivedPanes: 1 });
});

test('a pane stands on the side it names, and without one the first pane is the source', () => {
	const scenario = sample();
	assert.deepEqual(scenario.panes.map((pane, index) => sideOf(pane, index)), ['source', 'derived']);
	assert.deepEqual([panesOn(scenario, 'source'), panesOn(scenario, 'derived')], [['spec'], ['code']]);

	const files = severalFiles();
	assert.deepEqual(validateScenario(files), []);
	assert.deepEqual([panesOn(files, 'source'), panesOn(files, 'derived')], [['spec', 'types'], ['code', 'errors']]);
	files.panes[0]!.side = 'derived';
	assert.deepEqual(panesOn(files, 'source'), ['types']);
});

test('the counter sets all source panes against all derived ones, and counts the panes touched on either side', () => {
	const scenario = severalFiles();
	assert.deepEqual(countLines(scenario, [replay(scenario, ['prose'])]), { source: 3, sourcePanes: 1, derived: 7, derivedPanes: 1 });
	assert.deepEqual(countLines(scenario, [replay(scenario, ['prose', 'limit'])]), { source: 5, sourcePanes: 2, derived: 5, derivedPanes: 2 });

	const player = new Player(parseScenario(scenario));
	player.advance('item-id');
	assert.deepEqual(player.advance('limit').totalCount, { source: 9, sourcePanes: 2, derived: 13, derivedPanes: 2 });
});

test('a step is applied part by part, and every part has its note and the place of it', () => {
	const scenario = parseScenario(sample());
	const start = replay(scenario, ['prose']);

	const first = applyParts(scenario, start, 'item-id', 1);
	assert.deepEqual(placeOf(first.part), { number: 1, count: 4, pane: 'spec', after: 'add' });
	assert.equal(first.part?.note, 'The parameter gets a type of its own instead of a bare string.');
	assert.deepEqual(first.panes.map((pane) => [pane.changed, pane.inserted.length]), [[['add'], 0], [[], 0]]);

	const second = applyParts(scenario, start, 'item-id', 2);
	assert.deepEqual(placeOf(second.part), { number: 2, count: 4, pane: 'spec', after: 'itemid.prefix' });
	assert.deepEqual(second.panes.map((pane) => [pane.changed, pane.inserted.length]), [[['add'], 4], [[], 0]]);

	const third = applyParts(scenario, start, 'item-id', 3);
	assert.deepEqual(placeOf(third.part), { number: 3, count: 4, pane: 'code', after: '~item-id/code/7' });
	assert.deepEqual(third.panes.map((pane) => [pane.changed, pane.inserted.length]), [[['add'], 4], [[], 8]]);

	// The last part takes the operation without a note that follows its own.
	const fourth = applyParts(scenario, start, 'item-id', 4);
	assert.deepEqual(placeOf(fourth.part), { number: 4, count: 4, pane: 'code', after: 'ts.items' });
	assert.deepEqual(fourth.panes, applyStep(scenario, start, 'item-id'));
	assert.deepEqual(applyParts(scenario, start, 'item-id', 9), fourth);

	// A step without notes is one part and has no note to show.
	const whole = applyParts(scenario, emptyPanes(scenario), 'prose', 1);
	assert.equal(whole.part, undefined);
	assert.deepEqual(whole.panes, start);
});

test('the note of a removal stands under the nearest line above that stays', () => {
	const removal = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'scenarios', 'removal.json'), 'utf8')) as Scenario;
	const before = replay(removal, ['limited']);
	assert.deepEqual(placeOf(applyParts(removal, before, 'unlimited', 2).part), { number: 2, count: 4, pane: 'spec', after: 'add' });
	assert.deepEqual(placeOf(applyParts(removal, before, 'unlimited', 3).part), { number: 3, count: 4, pane: 'code', after: null });

	// A note whose line goes later in the same part moves up.
	const scenario = parseScenario({
		format: 'hhhop-demo/1',
		id: 'notes',
		title: 'Notes',
		panes: [{ id: 'text', title: 'text', language: 'text' }],
		start: 'three',
		steps: {
			three: { name: 'Three', description: '', diffs: { text: [{ op: 'insert', after: null, lines: [{ id: 'one', text: '1' }, { id: 'two', text: '2' }, { id: 'three', text: '3' }] }] }, next: ['one', 'none'] },
			one: { name: 'One', description: '', diffs: { text: [{ op: 'set', line: 'two', text: 'II', note: 'A note.' }, { op: 'remove', lines: ['two'] }] }, next: [] },
			none: { name: 'None', description: '', diffs: { text: [{ op: 'set', line: 'two', text: 'II', note: 'A note.' }, { op: 'remove', lines: ['two', 'one'] }] }, next: [] },
		},
	});
	const three = replay(scenario, ['three']);
	assert.equal(applyParts(scenario, three, 'one', 1).part?.after, 'one');
	assert.equal(applyParts(scenario, three, 'none', 1).part?.after, null);
});

test('as a tutorial the player enters a step at its first part and proceeds part by part', () => {
	const scenario = parseScenario(sample());
	const player = new Player(scenario, { tutor: true });
	assert.equal(player.state.part, undefined);
	assert.deepEqual(player.state.next.map((next) => next.id), ['item-id', 'limit']);

	let state = player.advance('item-id');
	assert.deepEqual(placeOf(state.part), { number: 1, count: 4, pane: 'spec', after: 'add' });
	assert.deepEqual(state.next, []);
	assert.deepEqual(state.stepCount, { source: 1, sourcePanes: 1, derived: 0, derivedPanes: 0 });
	assert.throws(() => player.advance('limit'), /cannot be reached/);

	state = player.proceed();
	assert.equal(state.part?.number, 2);
	assert.deepEqual(state.stepCount, { source: 4, sourcePanes: 1, derived: 0, derivedPanes: 0 });
	player.proceed();
	state = player.proceed();
	assert.equal(state.part?.number, 4);
	assert.deepEqual(state.next.map((next) => next.id), ['limit']);
	assert.deepEqual(state.panes, replay(scenario, ['prose', 'item-id']));
	assert.deepEqual(state.stepCount, new Player(scenario).advance('item-id').stepCount);
	assert.deepEqual(player.proceed(), state);

	// Going back leaves all the parts of a step at once, and the step before is shown whole.
	assert.equal(player.advance('limit').part?.number, 1);
	state = player.back();
	assert.equal(state.stepId, 'item-id');
	assert.equal(state.part, undefined);
	assert.deepEqual(state.next.map((next) => next.id), ['limit']);
	assert.deepEqual(state.panes, replay(scenario, ['prose', 'item-id']));
});

test('outside a tutorial the notes change nothing', () => {
	const player = new Player(parseScenario(sample()));
	const state = player.advance('item-id');
	assert.equal(state.part, undefined);
	assert.deepEqual(state.next.map((next) => next.id), ['limit']);
	assert.deepEqual(player.proceed(), state);
});

test('the player moves forward without a choice: to the first of the next steps, or to the next part', () => {
	const player = new Player(parseScenario(sample()));
	assert.equal(player.forward()?.stepId, 'item-id');
	assert.equal(player.forward()?.stepId, 'limit');
	assert.equal(player.forward()?.stepId, 'max-items');
	assert.equal(player.forward(), undefined);
	assert.deepEqual(player.state.path, ['prose', 'item-id', 'limit', 'max-items']);

	// In a tutorial the parts of a step come first, then the step after it.
	const tutor = new Player(parseScenario(sample()), { tutor: true });
	const seen: string[] = [];
	for (let state = tutor.forward(); state; state = tutor.forward()) seen.push(`${state.stepId} ${state.part?.number}/${state.part?.count}`);
	assert.deepEqual(seen, [
		'item-id 1/4', 'item-id 2/4', 'item-id 3/4', 'item-id 4/4',
		'limit 1/4', 'limit 2/4', 'limit 3/4', 'limit 4/4',
		'max-items 1/4', 'max-items 2/4', 'max-items 3/4', 'max-items 4/4',
	]);
});

test('the trail lists every step with where it stands relative to the path taken', () => {
	const player = new Player(parseScenario(sample()));
	assert.deepEqual(player.state.trail, [
		{ id: 'prose', name: 'Start', status: 'current' },
		{ id: 'item-id', name: 'Tighten the Id type', status: 'ahead' },
		{ id: 'limit', name: 'Return an error over the limit', status: 'ahead' },
		{ id: 'max-items', name: 'Name the limit', status: 'ahead' },
	]);
	assert.deepEqual(statuses(player.advance('item-id').trail), ['prose: taken', 'item-id: current', 'limit: ahead', 'max-items: ahead']);
	assert.deepEqual(statuses(player.advance('limit').trail), ['prose: taken', 'item-id: taken', 'limit: current', 'max-items: ahead']);

	// A step left out on the way can no longer be reached.
	player.restart();
	assert.deepEqual(statuses(player.advance('limit').trail), ['prose: taken', 'item-id: skipped', 'limit: current', 'max-items: ahead']);
});

test('the trail puts a step behind the steps that lead to it, whatever the order of the document', () => {
	const scenario = sample();
	scenario.steps = Object.fromEntries(Object.entries(scenario.steps).reverse());
	assert.deepEqual(statuses(trailOf(scenario, ['prose'])), ['prose: current', 'item-id: ahead', 'limit: ahead', 'max-items: ahead']);

	// Steps as far from the start step as each other keep the order of the document.
	scenario.steps['item-id']!.next = [];
	assert.deepEqual(statuses(trailOf(scenario, ['prose', 'item-id'])), ['prose: taken', 'limit: skipped', 'item-id: current', 'max-items: skipped']);
});

test('the player returns to a step of the path and leaves the steps taken after it', () => {
	const scenario = parseScenario(sample());
	const player = new Player(scenario);
	const start = player.state;
	const second = player.advance('item-id');
	player.advance('limit');
	assert.deepEqual(player.backTo('item-id'), second);
	assert.throws(() => player.backTo('item-id'), /is not on the path behind "item-id"/);
	assert.throws(() => player.backTo('limit'), /is not on the path behind "item-id"/);
	assert.deepEqual(player.backTo('prose'), start);

	// In a tutorial the step returned to is shown whole.
	const tutor = new Player(scenario, { tutor: true });
	tutor.advance('limit');
	const back = tutor.backTo('prose');
	assert.equal(back.part, undefined);
	assert.deepEqual(back.next.map((next) => next.id), ['item-id', 'limit']);
});

test('the legend counts the lines that carry each of its marks', () => {
	const player = new Player(parseScenario(removal()));
	assert.deepEqual(player.state.marks, [{ id: 'guess', label: 'Guessed by the AI', lines: 1 }]);
	assert.deepEqual(player.advance('unlimited').marks, [{ id: 'guess', label: 'Guessed by the AI', lines: 0 }]);

	// The marks come in the order of the legend, and one no line carries is listed too.
	const scenario = sample();
	scenario.marks = { todo: { label: 'Still open' }, guess: { label: 'Guessed by the AI' } };
	assert.deepEqual(countMarks(scenario, replay(scenario, ['prose'])).map((mark) => [mark.id, mark.lines]), [['todo', 0], ['guess', 2]]);

	// Without a legend nothing is counted.
	delete scenario.marks;
	assert.deepEqual(new Player(parseScenario(scenario)).state.marks, []);
});

test('in a tutorial the legend counts the lines as far as the step is shown', () => {
	const player = new Player(parseScenario(removal()), { tutor: true });
	let state = player.advance('unlimited');
	assert.equal(state.part?.pane, 'spec');
	assert.deepEqual(state.marks.map((mark) => mark.lines), [1]);
	while (state.part && state.part.number < state.part.count) state = player.proceed();
	assert.deepEqual(state.marks.map((mark) => mark.lines), [0]);
});

test('validation reports a legend of the wrong shape', () => {
	const list = issuesAfter((scenario) => {
		(scenario as unknown as Record<string, unknown>)['marks'] = ['guess'];
	});
	assert.deepEqual(list.map((issue) => [issue.code, issue.where]), [['invalid-field', 'marks']]);

	const entries = issuesAfter((scenario) => {
		(scenario as unknown as Record<string, unknown>)['marks'] = { guess: 'Guessed by the AI', todo: { label: '' } };
	});
	assert.deepEqual(entries.map((issue) => [issue.code, issue.where]), [['invalid-field', 'marks.guess'], ['invalid-field', 'marks.todo.label']]);
});

test('validation reports a note that is not a text', () => {
	const empty = issuesAfter((scenario) => {
		const [op] = scenario.steps['limit']?.diffs['spec'] ?? [];
		if (op) op.note = '';
	});
	assert.deepEqual(empty.map((issue) => [issue.code, issue.where]), [['invalid-field', 'steps.limit.diffs.spec[0].note']]);
});

test('validation reports a document of the wrong shape', () => {
	assert.deepEqual(codes(validateScenario(null)), ['invalid-field']);
	assert.deepEqual(codes(issuesAfter((scenario) => { (scenario as { format: string }).format = 'hhhop-demo/2'; })), ['unsupported-format']);
	assert.deepEqual(codes(issuesAfter((scenario) => { scenario.panes.push({ id: 'spec', title: 'again', language: 'hhhop' }); })), ['duplicate-pane']);
	const wrongSide = issuesAfter((scenario) => { (scenario.panes[1] as { side?: string }).side = 'left'; });
	assert.deepEqual(wrongSide.map((issue) => [issue.code, issue.where]), [['invalid-field', 'panes[1].side']]);
	const sourceBehind = issuesAfter((scenario) => { scenario.panes.push({ id: 'more', title: 'more.hhhop', language: 'hhhop', side: 'source' }); });
	assert.deepEqual(sourceBehind.map((issue) => [issue.code, issue.where]), [['misplaced-pane', 'panes[2].side']]);
	const unknownPane = issuesAfter((scenario) => { scenario.steps['limit']!.diffs['tests'] = []; });
	assert.deepEqual(unknownPane.map((issue) => [issue.code, issue.where]), [['unknown-pane', 'steps.limit.diffs.tests']]);
	const twoAnchors = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['spec']![1] = { op: 'insert', after: 'add', before: null, lines: ['x'] };
	});
	assert.deepEqual(twoAnchors.map((issue) => [issue.code, issue.where]), [['invalid-field', 'steps.limit.diffs.spec[1]']]);
	const reservedId = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['spec']![1] = { op: 'insert', before: null, lines: [{ id: '~mine', text: 'x' }] };
	});
	assert.deepEqual(reservedId.map((issue) => issue.where), ['steps.limit.diffs.spec[1].lines[0].id']);
	const emptySet = issuesAfter((scenario) => { scenario.steps['limit']!.diffs['spec']![0] = { op: 'set', line: 'add' }; });
	assert.deepEqual(codes(emptySet), ['invalid-field']);
});

test('validation reports a broken step graph', () => {
	const unknownTarget = issuesAfter((scenario) => { scenario.steps['limit']!.next = ['checkout']; });
	assert.deepEqual(unknownTarget.map((issue) => [issue.code, issue.where]), [['unknown-step', 'steps.limit.next[0]']]);
	assert.deepEqual(codes(issuesAfter((scenario) => { scenario.start = 'intro'; })), ['unknown-step']);
	const cycle = issuesAfter((scenario) => { scenario.steps['limit']!.next = ['item-id']; });
	assert.deepEqual(codes(cycle), ['cycle']);
	assert.match(cycle[0]?.message ?? '', /item-id -> limit -> item-id/);
	const unreachable = issuesAfter((scenario) => {
		scenario.steps['extra'] = { name: 'Extra', description: '', diffs: {}, next: [] };
	});
	assert.deepEqual(unreachable.map((issue) => [issue.code, issue.where]), [['unreachable-step', 'steps.extra']]);
	assert.deepEqual(codes(issuesAfter((scenario) => { scenario.steps['limit']!.next = ['constructor']; })), ['unknown-step']);
});

test('validation replays every path and names the one a diff fails on', () => {
	const onePath = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['spec']![0] = { op: 'set', line: 'add', replace: { find: 'id string', with: 'id string?' } };
	});
	assert.deepEqual(onePath, [{
		code: 'fragment-missing',
		message: 'the line "add" does not contain "id string"',
		where: 'steps.limit.diffs.spec[0]',
		path: ['prose', 'item-id', 'limit'],
	}]);

	const bothPaths = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['code']!.push({ op: 'remove', lines: ['ts.missing'] });
	});
	assert.deepEqual(bothPaths.map((issue) => [issue.code, issue.path]), [['unknown-line', ['prose', 'item-id', 'limit']]]);

	const ambiguous = issuesAfter((scenario) => {
		scenario.steps['item-id']!.diffs['spec']![0] = { op: 'set', line: 'add', replace: { find: 'd', with: 'x' } };
	});
	assert.deepEqual(codes(ambiguous), ['fragment-ambiguous']);

	const duplicate = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['code']!.push({ op: 'insert', before: null, lines: [{ id: 'add', text: 'x' }] });
	});
	assert.deepEqual(codes(duplicate), ['duplicate-line']);

	const dangling = issuesAfter((scenario) => {
		scenario.steps['limit']!.diffs['spec']!.push({ op: 'remove', lines: ['toomuch'] });
	});
	assert.deepEqual(dangling.map((issue) => [issue.code, issue.where]), [['dangling-origin', 'steps.limit']]);
});

test('parseScenario throws an error that carries every problem', () => {
	const scenario = sample();
	scenario.steps['limit']!.next = ['checkout', 'payment'];
	assert.throws(() => parseScenario(scenario), (error: unknown) => {
		assert.ok(error instanceof ScenarioError);
		assert.equal(error.issues.length, 2);
		assert.match(error.message, /steps\.limit\.next\[0\].*and 1 more/);
		return true;
	});
});

/**
 * Returns a scenario whose step `start` inserts two lines of one group
 * of variants, a declaration and a call of it, and whose step `pin`
 * settles both.
 */
function drifting(): Scenario {
	return {
		format: 'hhhop-demo/1',
		id: 'drifting',
		title: 'Drifting names',
		panes: [
			{ id: 'spec', title: 'a.hhhop', language: 'hhhop' },
			{ id: 'code', title: 'a.ts', language: 'ts' },
		],
		start: 'start',
		steps: {
			start: {
				name: 'Start',
				description: '',
				diffs: {
					spec: [{ op: 'insert', after: null, lines: [{ id: 'ask', text: '~ look a product up' }] }],
					code: [{ op: 'insert', after: null, lines: [
						{ id: 'decl', text: 'find(sku)', from: ['ask'], variants: { group: 'lookup', texts: ['lookup(sku)', 'get(sku)'] } },
						{ id: 'call', text: 'catalogue.find(sku)', variants: { group: 'lookup', texts: ['catalogue.lookup(sku)', 'catalogue.get(sku)'] } },
					] }],
				},
				next: ['pin'],
			},
			pin: {
				name: 'Pin',
				description: '',
				diffs: {
					code: [
						{ op: 'set', line: 'decl', variants: null },
						{ op: 'set', line: 'call', text: 'catalogue.find(sku) // pinned' },
					],
				},
				next: [],
			},
		},
	};
}

test('a line carries its variants until a set takes them away or gives it a new content', () => {
	const scenario = parseScenario(drifting());
	const [, code] = replay(scenario, ['start']);
	assert.deepEqual(code?.lines.map((line) => line.variants), [
		{ group: 'lookup', texts: ['lookup(sku)', 'get(sku)'] },
		{ group: 'lookup', texts: ['catalogue.lookup(sku)', 'catalogue.get(sku)'] },
	]);
	const [, pinned] = replay(scenario, ['start', 'pin']);
	assert.deepEqual(pinned?.lines.map((line) => line.variants), [undefined, undefined]);
	assert.deepEqual(pinned?.changed, ['decl', 'call']);
});

test('a set of marks leaves the variants of a line, and a set may give new ones with a new content', () => {
	const scenario = drifting();
	scenario.steps['pin']!.diffs['code'] = [
		{ op: 'set', line: 'decl', marks: ['guess'] },
		{ op: 'set', line: 'call', text: 'shop.find(sku)', variants: { group: 'lookup', texts: ['shop.lookup(sku)', 'shop.get(sku)'] } },
	];
	const [, code] = replay(parseScenario(scenario), ['start', 'pin']);
	assert.deepEqual(code?.lines.map((line) => line.variants?.texts), [['lookup(sku)', 'get(sku)'], ['shop.lookup(sku)', 'shop.get(sku)']]);
});

test('validation reports variants of the wrong shape and a group whose lines differ in their number', () => {
	const shape = drifting();
	shape.steps['start']!.diffs['code'] = [{ op: 'insert', after: null, lines: [{ text: 'find(sku)', variants: { group: '', texts: [] } }] }];
	assert.deepEqual(validateScenario(shape).map((issue) => [issue.code, issue.where]), [['invalid-field', 'steps.start.diffs.code[0].lines[0].variants']]);
	const uneven = drifting();
	uneven.steps['pin']!.diffs['code'] = [{ op: 'set', line: 'call', variants: { group: 'lookup', texts: ['catalogue.lookup(sku)'] } }];
	assert.deepEqual(validateScenario(uneven).map((issue) => [issue.code, issue.where]), [['uneven-variants', 'steps.pin']]);
});
