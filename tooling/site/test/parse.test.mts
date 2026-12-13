/** Tests of the ONBOARDING.md parser: fixture equality, slugs and the structural checks. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstSentence, parseBlocks, parseInline, parseOnboarding, slugOf, StructureError } from '../src/parse.mjs';
import type { SiteModel } from '../src/types.mjs';
import { documentWith, featureLines, FENCES, frozenOnboarding, liveOnboarding, readFixture } from './helpers.mjs';

/** A minimal document that passes every structural check. */
const VALID = documentWith(['# Group A', '', ...featureLines(1, 'First thing'), ...featureLines(2, "Second thing's name")]);

/** Asserts that parsing fails with a `StructureError` whose message matches. */
function assertStructureError(markdown: string, message: RegExp): void {
	assert.throws(() => parseOnboarding(markdown), (error: unknown) => {
		assert.ok(error instanceof StructureError, `expected StructureError, got ${String(error)}`);
		assert.match(error.message, message);
		return true;
	});
}

// features.json is the handoff's reference output with one correction: the
// reference parser mangled bold runs that contain inline code (six segments:
// three in "Reading a spec in one minute", three in feature 16); the fixture
// carries the corrected segments.
test('the frozen ONBOARDING.md parses to exactly features.json', () => {
	const expected = JSON.parse(readFixture('features.json')) as SiteModel;
	assert.deepStrictEqual(parseOnboarding(frozenOnboarding()), expected);
});

test('slugOf reproduces the slug of every fixture feature', () => {
	const expected = JSON.parse(readFixture('features.json')) as SiteModel;
	for (const feature of expected.features) {
		assert.equal(slugOf(feature.n, feature.title), feature.slug);
	}
	assert.equal(slugOf(1, 'Constrained types'), '01-constrained-types');
	assert.equal(slugOf(10, "Handling a callee's errors"), '10-handling-a-callees-errors');
	assert.equal(slugOf(23, 'The body: three binding strengths'), '23-the-body-three-binding-strengths');
});

test('the live ONBOARDING.md passes the structural checks', () => {
	const model = parseOnboarding(liveOnboarding());
	assert.ok(model.groups.length >= 1);
	assert.ok(model.features.length >= 1);
	assert.equal(model.groups.reduce((sum, group) => sum + group.count, 0), model.features.length);
	model.features.forEach((feature, index) => {
		assert.equal(feature.n, index + 1);
		assert.equal(feature.slug, slugOf(feature.n, feature.title));
		assert.ok(feature.py !== undefined, `feature ${feature.n} "${feature.title}": the \`py\` code fence is missing`);
	});
});

test('a feature may carry one Python fragment; without it the model has no `py` key', () => {
	const plain = parseOnboarding(documentWith(['# Group A', '', ...featureLines(1, 'First thing')])).features[0]!;
	assert.ok(!('py' in plain));
	const python = ['```py', 'A = str', '```', ''];
	const withPython = [...featureLines(1, 'First thing'), ...python];
	assert.equal(parseOnboarding(documentWith(['# Group A', '', ...withPython])).features[0]!.py, 'A = str');
	assertStructureError(documentWith(['# Group A', '', ...withPython, ...python]), /feature 1 "First thing": more than one `py` code fence/);
});

test('a minimal well-formed document parses', () => {
	const model = parseOnboarding(VALID);
	assert.deepStrictEqual(model.groups, [{ name: 'Group A', first: 0, intro: [], count: 2 }]);
	assert.equal(model.features.length, 2);
	const first = model.features[0]!;
	assert.deepStrictEqual(first.lede, [{ t: 'Lede of First thing. More text.', c: '' }]);
	assert.equal(first.teaser, 'Lede of First thing.');
	assert.deepStrictEqual(first.offers, [{ kind: 'p', segs: [{ t: 'A keyword ', c: '' }, { t: 'kw', c: 'ic' }, { t: '.', c: '' }] }]);
	assert.deepStrictEqual(first.keywords, ['kw']);
	assert.deepStrictEqual([first.spec, first.ts, first.go], ['type A string', 'type A = string;', 'type A string']);
	assert.deepStrictEqual(first.notes, []);
	assert.equal(model.features[1]!.slug, '02-second-things-name');
	assert.deepStrictEqual(model.oneMinute, [{ kind: 'p', segs: [{ t: 'One minute text.', c: '' }] }]);
	assert.deepStrictEqual(model.alsoInTheLanguage, [{ kind: 'p', segs: [{ t: 'Also text.', c: '' }] }]);
	assert.deepStrictEqual(model.mustAlwaysHonor, [{ kind: 'p', segs: [{ t: 'Must text.', c: '' }] }]);
});

test('the features region does not depend on the name of the first group', () => {
	const model = parseOnboarding(VALID.replace('# Group A', '# Renamed group'));
	assert.equal(model.groups[0]!.name, 'Renamed group');
});

test('group intro and feature notes are kept', () => {
	const region = ['# Group A', '', 'Intro of the group.', '', ...featureLines(1, 'First thing'), 'A note after the code.', ''];
	const model = parseOnboarding(documentWith(region));
	assert.deepStrictEqual(model.groups[0]!.intro, [{ kind: 'p', segs: [{ t: 'Intro of the group.', c: '' }] }]);
	assert.deepStrictEqual(model.features[0]!.notes, [{ kind: 'p', segs: [{ t: 'A note after the code.', c: '' }] }]);
});

test('a heading inside a code fence is code, not structure', () => {
	const region = ['# Group A', '', ...featureLines(1, 'First thing')];
	const at = region.indexOf('type A = string;');
	region.splice(at, 0, '# not a group', '## 9. not a feature');
	const model = parseOnboarding(documentWith(region));
	assert.equal(model.groups.length, 1);
	assert.equal(model.features.length, 1);
	assert.equal(model.features[0]!.ts, '# not a group\n## 9. not a feature\ntype A = string;');
});

test('check: at least one group and one feature exist', () => {
	assertStructureError(documentWith([]), /no feature found/);
	assertStructureError(documentWith(['# Group A', '', 'Only text.', '']), /no feature found/);
});

test('check: every group has a feature', () => {
	const region = ['# Group A', '', ...featureLines(1, 'First thing'), '# Group B', '', 'Text.', ''];
	assertStructureError(documentWith(region), /group "Group B": the group has no features/);
});

test('check: feature numbers run from 1 without gaps', () => {
	const gap = documentWith(['# Group A', '', ...featureLines(1, 'First thing'), ...featureLines(3, 'Third thing')]);
	assertStructureError(gap, /feature 3 "Third thing": feature numbers must run from 1 without gaps.*expected 2/);
	const fromTwo = documentWith(['# Group A', '', ...featureLines(2, 'Second thing')]);
	assertStructureError(fromTwo, /feature 2 "Second thing".*expected 1/);
});

test('check: a feature heading has the form "## N. Title"', () => {
	const region = ['# Group A', '', ...featureLines(1, 'First thing'), '## Unnumbered', '', 'Text.', ''];
	assertStructureError(documentWith(region), /heading "## Unnumbered" on line \d+/);
});

test('check: every feature has a lede', () => {
	const region = ['# Group A', '', '## 1. First thing', '', ...FENCES, ''];
	assertStructureError(documentWith(region), /feature 1 "First thing": the lede paragraph is missing/);
});

test('check: every feature has a "What hhhop offers." paragraph', () => {
	const region = ['# Group A', '', '## 1. First thing', '', 'Only a lede.', '', ...FENCES, ''];
	assertStructureError(documentWith(region), /feature 1 "First thing": the paragraph opening with bold "What hhhop offers\." is missing/);
});

test('check: every feature has exactly one fence of each language', () => {
	for (const lang of ['hhhop', 'ts', 'go']) {
		const lines = featureLines(1, 'First thing');
		const at = lines.indexOf('```' + lang);
		const without = [...lines.slice(0, at), ...lines.slice(at + 3)];
		assertStructureError(documentWith(['# Group A', '', ...without]), new RegExp(`feature 1 "First thing": the \`${lang}\` code fence is missing`));

		const doubled = [...lines, '```' + lang, 'again', '```', ''];
		assertStructureError(documentWith(['# Group A', '', ...doubled]), new RegExp(`feature 1 "First thing": more than one \`${lang}\` code fence`));
	}
	const noFences = ['## 1. First thing', '', 'Lede.', '', '**What hhhop offers.** Text.', ''];
	assertStructureError(documentWith(['# Group A', '', ...noFences]), /feature 1 "First thing": no code fences found/);
	const foreign = [...featureLines(1, 'First thing'), '```php', 'echo 1;', '```', ''];
	assertStructureError(documentWith(['# Group A', '', ...foreign]), /feature 1 "First thing": unexpected `php` code fence/);
});

test('check: text between the fences is not dropped silently', () => {
	const lines = featureLines(1, 'First thing');
	lines.splice(lines.indexOf('```ts'), 0, 'Stray prose.', '');
	assertStructureError(documentWith(['# Group A', '', ...lines]), /feature 1 "First thing": text between the code fences/);
});

test('check: every fence is closed', () => {
	const lines = featureLines(1, 'First thing');
	lines.splice(lines.indexOf('type A = string;') + 1, 1);
	assertStructureError(documentWith(['# Group A', '', ...lines]), /the `ts` code fence opened on line \d+ \(under "1\. First thing"\) is not closed/);

	const last = featureLines(1, 'First thing');
	last.splice(last.lastIndexOf('```'), 1);
	assertStructureError(documentWith(['# Group A', '', ...last]), /the `go` code fence opened on line \d+ \(under "1\. First thing"\) is not closed/);

	assert.throws(() => parseBlocks(['```ts', 'code'], 'section "x"'), /section "x": the `ts` code fence is not closed/);
});

test('check: the three named sections exist', () => {
	assertStructureError(VALID.replace('## Reading a spec in one minute', '## Reading'), /the section "## Reading a spec in one minute" is missing/);
	assertStructureError(VALID.replace('# Also in the language', '# Also'), /the section "# Also in the language" is missing/);
	assertStructureError(VALID.replace('# What the implementor must always honor', '# Must'), /the section "# What the implementor must always honor" is missing/);
});

test('parseInline handles code, bold, italic, links and the fence cell', () => {
	assert.deepStrictEqual(parseInline('a `b` **c** *d* [e](#f) g'), [
		{ t: 'a ', c: '' },
		{ t: 'b', c: 'ic' },
		{ t: ' ', c: '' },
		{ t: 'c', c: 'b' },
		{ t: ' ', c: '' },
		{ t: 'd', c: 'em' },
		{ t: ' e g', c: '' },
	]);
	assert.deepStrictEqual(parseInline('**`steps:`** x'), [{ t: 'steps:', c: 'ic' }, { t: ' x', c: '' }]);
	assert.deepStrictEqual(parseInline('**`~` starts prose.** Text'), [
		{ t: '~', c: 'ic' },
		{ t: ' starts prose.', c: 'b' },
		{ t: ' Text', c: '' },
	]);
	assert.deepStrictEqual(parseInline('**All `.hhhop` files** form'), [
		{ t: 'All ', c: 'b' },
		{ t: '.hhhop', c: 'ic' },
		{ t: ' files', c: 'b' },
		{ t: ' form', c: '' },
	]);
	assert.deepStrictEqual(parseInline('` ```fence``` `'), [{ t: 'fence block', c: 'ic' }]);
});

test('parseInline reads a code span delimited by a longer run of backticks', () => {
	assert.deepStrictEqual(parseInline('starts with `` ``` `` and ends'), [
		{ t: 'starts with ', c: '' },
		{ t: '```', c: 'ic' },
		{ t: ' and ends', c: '' },
	]);
	assert.deepStrictEqual(parseInline("`if ```Date.now() < 1``` `."), [
		{ t: 'if ```Date.now() < 1``` ', c: 'ic' },
		{ t: '.', c: '' },
	]);
	assert.deepStrictEqual(parseInline('**`` a`b `` c**'), [{ t: 'a`b', c: 'ic' }, { t: ' c', c: 'b' }]);
	assert.deepStrictEqual(parseInline('a ` b'), [{ t: 'a ` b', c: '' }]);
});

test('parseBlocks reads lists with continuation lines and tables', () => {
	const blocks = parseBlocks(['- one', '  more', '- two', '', '| A | B |', '|---|---|', '| `x` | y |', '', '---', '', 'para', 'graph'], 'test');
	assert.deepStrictEqual(blocks, [
		{ kind: 'list', items: [[{ t: 'one more', c: '' }], [{ t: 'two', c: '' }]] },
		{ kind: 'table', head: [[{ t: 'A', c: '' }], [{ t: 'B', c: '' }]], rows: [[[{ t: 'x', c: 'ic' }], [{ t: 'y', c: '' }]]] },
		{ kind: 'p', segs: [{ t: 'para graph', c: '' }] },
	]);
});

test('firstSentence stops at the first sentence end', () => {
	assert.equal(firstSentence('One. Two.'), 'One.');
	assert.equal(firstSentence('A system is built from units: classes.'), 'A system is built from units:');
	assert.equal(firstSentence('Version 1.1 is here'), 'Version 1.1 is here');
	assert.equal(firstSentence('No end'), 'No end');
});
