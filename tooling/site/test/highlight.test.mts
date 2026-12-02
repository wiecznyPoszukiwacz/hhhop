/** Tests of the syntax highlighter: fixture equality and the round-trip invariant. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { highlight, lexLine } from '../src/highlight.mjs';
import { parseOnboarding } from '../src/parse.mjs';
import type { CodeLanguage, CodeLine, SiteModel } from '../src/types.mjs';
import { frozenOnboarding, liveOnboarding, readFixture } from './helpers.mjs';

/** Expected lines of one feature in highlight.json. */
interface FeatureLines {
	spec: CodeLine[];
	ts: CodeLine[];
	go: CodeLine[];
}

/** The three fragments of a feature with the language each is lexed as. */
const FRAGMENTS: readonly (readonly ['spec' | 'ts' | 'go', CodeLanguage])[] = [['spec', 'hhhop'], ['ts', 'ts'], ['go', 'go']];

/** Asserts the round-trip invariant for every line of every code fragment of a model. */
function assertRoundTrip(model: SiteModel): void {
	const fragments: [string, CodeLanguage][] = model.features.flatMap((feature) =>
		FRAGMENTS.map(([field, language]): [string, CodeLanguage] => [feature[field], language]));
	for (const block of model.oneMinute) {
		if (block.kind === 'code') fragments.push([block.text, 'hhhop']);
	}
	for (const [text, language] of fragments) {
		const sourceLines = text.split('\n');
		const lines = highlight(text, language);
		assert.equal(lines.length, sourceLines.length);
		lines.forEach((line, index) => {
			const source = sourceLines[index]!;
			const withoutTabs = source.replace(/^\t+/, '');
			assert.equal(line.tabs, source.length - withoutTabs.length);
			assert.equal(line.toks.map((token) => token.t).join(''), withoutTabs === '' ? ' ' : withoutTabs);
		});
	}
}

test('every code line of the frozen ONBOARDING.md highlights to exactly highlight.json', () => {
	const expected = JSON.parse(readFixture('highlight.json')) as Record<string, FeatureLines>;
	const model = JSON.parse(readFixture('features.json')) as SiteModel;
	assert.deepStrictEqual(Object.keys(expected).sort(), model.features.map((feature) => feature.slug).sort());
	for (const feature of model.features) {
		for (const [field, language] of FRAGMENTS) {
			assert.deepStrictEqual(highlight(feature[field], language), expected[feature.slug]![field], `${feature.slug} ${field}`);
		}
	}
});

test('round trip: joined tokens give back the line without its leading tabs (frozen document)', () => {
	assertRoundTrip(parseOnboarding(frozenOnboarding()));
});

test('round trip: joined tokens give back the line without its leading tabs (live document)', () => {
	assertRoundTrip(parseOnboarding(liveOnboarding()));
});

test('hhhop: declaration, section, prose, placeholder and phrase tokens', () => {
	assert.deepStrictEqual(lexLine('op add(item Item) -> bool', 'hhhop'), [
		{ t: 'op', c: 'k' },
		{ t: ' add(item Item) -> bool', c: '' },
	]);
	assert.deepStrictEqual(lexLine('requires:', 'hhhop'), [{ t: 'requires:', c: 'k2' }]);
	assert.deepStrictEqual(lexLine('if ~ too many -> throw TooMuch', 'hhhop'), [
		{ t: 'if', c: 'k3' },
		{ t: ' ', c: '' },
		{ t: '~ too many', c: 'p' },
		{ t: ' -> ', c: '' },
		{ t: 'throw', c: 'k3' },
		{ t: ' TooMuch', c: '' },
	]);
	assert.deepStrictEqual(lexLine('format IMPL // later', 'hhhop'), [
		{ t: 'format ', c: '' },
		{ t: 'IMPL', c: 'm' },
		{ t: ' ', c: '' },
		{ t: '// later', c: 'cm' },
	]);
});

test('code: keywords, strings, comments and a marked comment', () => {
	assert.deepStrictEqual(lexLine("const a = 'x'; // note", 'ts'), [
		{ t: 'const', c: 'dk' },
		{ t: ' a = ', c: '' },
		{ t: "'x'", c: 'ds' },
		{ t: '; ', c: '' },
		{ t: '// note', c: 'dc' },
	]);
	assert.deepStrictEqual(lexLine('// IMPL chose UUIDv7', 'go'), [
		{ t: '// ', c: 'dc' },
		{ t: 'IMPL', c: 'dm' },
		{ t: ' chose UUIDv7', c: 'dc' },
	]);
});

test('an empty line is one space token and tabs are counted, not kept', () => {
	assert.deepStrictEqual(highlight('a\n\n\t\tb', 'ts'), [
		{ tabs: 0, toks: [{ t: 'a', c: '' }] },
		{ tabs: 0, toks: [{ t: ' ', c: '' }] },
		{ tabs: 2, toks: [{ t: 'b', c: '' }] },
	]);
});
