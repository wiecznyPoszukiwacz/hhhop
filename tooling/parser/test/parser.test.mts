/**
 * End-to-end tests of the hhhop parser: the Appendix A example, the
 * parser's own spec-hhhop corpus, error tolerance, and the compiled
 * JSON round-trip.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
	PYTHON, compileToJson, lexFile, parseCompiledJson, parseCorpus, parseTypeExpr,
} from '../src/index.mjs';
import type { Component, Diagnostic, ParseResult } from '../src/types.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/** Loads a fixture file relative to the test directory. */
function fixture(name: string): string {
	return readFileSync(join(here, '..', '..', 'test', 'fixtures', name), 'utf8');
}

/** Formats diagnostics for assertion messages. */
function show(diagnostics: Diagnostic[]): string {
	return diagnostics
		.map(d => `${d.severity} ${d.code} @ ${d.span.file}:${d.span.startLine}: ${d.message}`)
		.join('\n');
}

/** Errors only — warnings are allowed on the clean fixtures. */
function errors(result: ParseResult): Diagnostic[] {
	return result.diagnostics.filter(d => d.severity === 'error');
}

/** Finds a component by name or fails the test. */
function component(result: ParseResult, name: string): Component {
	const found = result.corpus.components.find(c => c.name === name);
	assert.ok(found, `component ${name} not found`);
	return found;
}

test('lexer: comments, prose, labels, fences', () => {
	const lexed = lexFile('t.hhhop', [
		'class A // trailing comment',
		'\t~ prose with // literal slashes',
		'\t#Lbl formal line',
		'\t```sql',
		'\tSELECT 1',
		'\t```',
		'',
	].join('\n'));
	assert.equal(lexed.lines.length, 4);
	assert.equal(lexed.lines[0]?.text, 'class A');
	assert.equal(lexed.lines[1]?.lineKind, 'prose');
	assert.equal(lexed.lines[1]?.text, 'prose with // literal slashes');
	assert.equal(lexed.lines[2]?.label, 'Lbl');
	assert.equal(lexed.lines[3]?.lineKind, 'fence');
	assert.equal(lexed.lines[3]?.fenceLanguage, 'sql');
	assert.equal(lexed.lines[3]?.text, 'SELECT 1');
});

test('appendix A parses without errors', () => {
	const result = parseCorpus(new Map([['appendix-a.hhhop', fixture('appendix-a.hhhop')]]));
	assert.equal(errors(result).length, 0, show(errors(result)));

	assert.equal(result.corpus.referenceLang, 'TypeScript');
	assert.equal(result.corpus.mainFile, 'appendix-a.hhhop');
	assert.equal(result.corpus.errors.length, 3);
	assert.equal(result.corpus.buses.length, 1);
	assert.equal(result.corpus.channels.length, 1);
	assert.equal(result.corpus.events.length, 1);

	const cart = component(result, 'ShoppingCart');
	assert.equal(cart.kind, 'class');
	assert.equal(cart.properties.length, 3);
	assert.equal(cart.properties[2]?.ownership, 'supplied');
	assert.ok(cart.lifecycle.init);
	assert.equal(cart.operations.length, 3);

	const add = cart.operations.find(o => o.name === 'add');
	assert.ok(add);
	assert.equal(add.intent, 'op');
	assert.deepEqual(add.effective.throws, ['TooMuch']);
	assert.deepEqual(add.effective.emits, ['AddedToCart']);

	const validate = cart.operations.find(o => o.name === 'validateItemId');
	assert.ok(validate);
	// Form-2 parameter resolved through the param dictionary (§5.6).
	assert.deepEqual(validate.parameters[0]?.resolvedType, { kind: 'named', name: 'ItemId' });

	const tryToStore = cart.operations.find(o => o.name === 'tryToStore');
	assert.ok(tryToStore);
	assert.deepEqual(tryToStore.effective.returnedErrors, ['WriteError']);
	assert.deepEqual(tryToStore.effective.throws, ['ConnectionError']);

	// tool type contributes to the dependency union (§8.2, §9).
	assert.deepEqual(cart.effective.dependencies, ['CartDb']);

	// Labels are collected corpus-wide (§3.5).
	assert.deepEqual(result.corpus.labels.map(l => l.name).sort(), ['ItemExists', 'NoDuplicates']);
});

test('spec-hhhop corpus parses without errors', () => {
	const dir = join(here, '..', '..', 'spec-hhhop');
	const corpus = new Map<string, string>();
	for (const name of readdirSync(dir)) {
		if (name.endsWith('.hhhop')) corpus.set(name, readFileSync(join(dir, name), 'utf8'));
	}
	assert.equal(corpus.size, 5);
	const result = parseCorpus(corpus);
	assert.equal(errors(result).length, 0, show(errors(result)));

	assert.equal(result.corpus.mainFile, 'main.hhhop');
	const parser = component(result, 'Parser');
	assert.equal(parser.kind, 'utility');
	assert.deepEqual(parser.effective.dependencies, ['Lexer', 'FileParser', 'Resolver']);
	assert.equal(parser.scenarios.length, 2);
	assert.deepEqual(parser.scenarios.map(s => s.name), ['EmptyCorpus', 'BrokenFileStillParses']);

	// The struct model came through: open structs carry their REF marker.
	const corpusStruct = result.corpus.types.find(t => t.name === 'Corpus');
	if (!corpusStruct || corpusStruct.declKind !== 'struct') assert.fail('struct Corpus missing');
	assert.deepEqual(corpusStruct.open, { placeholder: 'REF', ref: 'outputModel' });
});

test('malformed input never throws and keeps the healthy parts', () => {
	const result = parseCorpus(new Map([
		['broken.hhhop', 'class ((((\n\tzzz not a member\nstruct Ok\n\tfield string\n'],
		['healthy.hhhop', 'class Fine\n\top run() -> void\n'],
	]));
	assert.ok(errors(result).length > 0);
	assert.ok(result.corpus.components.some(c => c.name === 'Fine'));
	assert.ok(result.corpus.types.some(t => t.name === 'Ok'));
});

test('undeclared references become diagnostics', () => {
	const result = parseCorpus(new Map([['x.hhhop', [
		'class A',
		'\top run(v Missing) -> void',
		'\t\tsteps:',
		'\t\t\tthrow NotDeclared',
		'\t\t\tcall Ghost.spook()',
	].join('\n')]]));
	const codes = errors(result).map(d => d.code).sort();
	assert.deepEqual(codes, ['undeclared-component', 'undeclared-error', 'undeclared-type']);
});

test('duplicate labels and dangling SEE are reported', () => {
	const result = parseCorpus(new Map([['x.hhhop', [
		'class A',
		'\tinvariants:',
		'\t\t#Same one',
		'\t\t#Same two',
		'\t\t~ see SEE.Nowhere',
	].join('\n')]]));
	const codes = errors(result).map(d => d.code).sort();
	assert.deepEqual(codes, ['duplicate-label', 'undefined-see-target']);
});

test('compiled JSON round-trips deterministically', () => {
	const result = parseCorpus(new Map([['appendix-a.hhhop', fixture('appendix-a.hhhop')]]));
	const json = compileToJson(result);
	const again = parseCompiledJson(json);
	if (!again.ok) assert.fail(again.message);
	assert.deepEqual(again.result.corpus, result.corpus);
	assert.deepEqual(again.result.diagnostics, result.diagnostics);
	// Deterministic: recompiling the reread result yields identical bytes.
	assert.equal(compileToJson(again.result), json);
	// The envelope is validated.
	assert.equal(parseCompiledJson('{"format":"other"}').ok, false);
	assert.equal(parseCompiledJson('not json').ok, false);
});

/** Returns a parsed corpus without source positions and without the directive's own traces. */
function shapeOf(result: ParseResult): unknown {
	const strip = (value: unknown): unknown => {
		if (Array.isArray(value)) return value.map(strip);
		if (value !== null && typeof value === 'object') {
			const out: Record<string, unknown> = {};
			for (const [key, inner] of Object.entries(value)) {
				if (key !== 'span') out[key] = strip(inner);
			}
			return out;
		}
		return value;
	};
	const corpus: Record<string, unknown> = { ...result.corpus };
	delete corpus['referenceLang'];
	delete corpus['mainFile'];
	return strip(corpus);
}

test('python dialect: types written in Python parse to the common model', () => {
	const cases: [string, string][] = [
		['None', 'void'],
		['int', 'integer'],
		['str', 'string'],
		['float', 'float'],
		['bool', 'bool'],
		['bytes', 'bytes'],
		['datetime', 'instant'],
		['timedelta', 'duration'],
		['list[Item]', 'Item[]'],
		['Item | None', 'Item?'],
		['None | Item', 'Item?'],
		['list[Item | None]', 'Item?[]'],
		['list[Item] | None', 'Item[]?'],
		['dict[str, list[int]]', 'Dict<string, integer[]>'],
		['set[Item]', 'set<Item>'],
		['tuple[int, str]', 'tuple<integer, string>'],
		['Page[Item]', 'Page<Item>'],
		['Callable[[Item, int], bool]', 'fn(Item, integer) -> bool'],
		['Callable[[], None]', 'fn() -> void'],
		['Item[]', 'Item[]'],
		['Item?', 'Item?'],
	];
	for (const [python, common] of cases) {
		assert.deepEqual(parseTypeExpr(python, PYTHON), parseTypeExpr(common), `${python} against ${common}`);
	}
	// `int | str | None` is the optional of the union, not a union with an optional member.
	assert.deepEqual(parseTypeExpr('int | str | None', PYTHON), {
		kind: 'optional',
		inner: { kind: 'union', members: [{ kind: 'named', name: 'integer' }, { kind: 'named', name: 'string' }] },
	});
});

test('python dialect: the common notation is unchanged outside it', () => {
	assert.deepEqual(parseTypeExpr('list[Item]'), { kind: 'named', name: 'list[Item]' });
	assert.deepEqual(parseTypeExpr('int'), { kind: 'named', name: 'int' });
	const result = parseCorpus(new Map([['x.hhhop', 'class A\n\top run(v Item | None) -> void\nstruct Item\n\tid string\n']]));
	assert.deepEqual(errors(result).map(d => d.code), ['undeclared-type']);
});

test('python dialect: a corpus parses to the same model as its common-notation twin', () => {
	const python = parseCorpus(new Map([['store.hhhop', fixture('python.hhhop')]]));
	const common = parseCorpus(new Map([['store.hhhop', fixture('python-common.hhhop')]]));
	assert.equal(errors(python).length, 0, show(errors(python)));
	assert.equal(errors(common).length, 0, show(errors(common)));
	assert.equal(python.corpus.referenceLang, 'Python');
	assert.deepEqual(shapeOf(python), shapeOf(common));

	const page = component(python, 'MemoryStore').operations.find(o => o.name === 'page');
	assert.ok(page);
	assert.deepEqual(page.typeParams, ['T']);
});

test('a reference lang without a known vocabulary is a warning and falls back to the default', () => {
	const result = parseCorpus(new Map([['x.hhhop', 'reference lang Cobol\nstruct Item\n\tids Array<string>\n']]));
	assert.equal(errors(result).length, 0, show(errors(result)));
	assert.deepEqual(result.diagnostics.map(d => d.code), ['unknown-reference-lang']);
	assert.equal(result.corpus.referenceLang, 'Cobol');
});

test('lowercase names may contain underscores', () => {
	const result = parseCorpus(new Map([['x.hhhop', [
		'param item_id string',
		'error Too_Much',
		'class Cart',
		'\tstate line_items string[]',
		'\top add_item(item_id, how_many integer = 1) -> bool',
		'\t\tsteps:',
		'\t\t\tcall .check_limit(item_id)',
		'\t\t\titerate over line_items as line_item',
		'\t\t\t\t~ compare',
		'\tfn check_limit(item_id) -> void',
		'\top clear_all delegates Cart.add_item',
	].join('\n')]]));
	// A type-like name keeps the old shape: `Too_Much` is not a valid error name.
	assert.deepEqual(errors(result).map(d => d.code), ['malformed-declaration']);
	const cart = component(result, 'Cart');
	assert.deepEqual(cart.operations.map(o => o.name), ['add_item', 'check_limit', 'clear_all']);
	const add = cart.operations[0];
	assert.ok(add);
	assert.deepEqual(add.parameters.map(p => p.name), ['item_id', 'how_many']);
	assert.deepEqual(add.parameters[0]?.resolvedType, { kind: 'named', name: 'string' });
	const steps = add.sections.find(s => s.kind === 'steps');
	assert.ok(steps);
	const [call, loop] = steps.lines;
	assert.ok(call?.kind === 'step' && call.step.step === 'call');
	assert.equal(call.step.method, 'check_limit');
	assert.ok(loop?.kind === 'step' && loop.step.step === 'iterate');
	assert.equal(loop.step.element, 'line_item');
});

test('python dialect: Python words parse to the same model as the hhhop words', () => {
	const common = [
		'error Empty',
		'error Late',
		'class Loader',
		'\top load(ids string[], strict bool = true) -> deferred string[] on fail Late',
		'\t\tthrows: Empty',
		'\t\tsteps:',
		'\t\t\tif ~ ids is empty -> throw Empty',
		'\t\t\titerate over ids as id in parallel',
		'\t\t\t\tcall .fetch(id)',
		'\t\t\t\t\ton Late -> throw Empty',
		'\t\t\titerate over ~ the ids not yet seen ~ as id',
		'\t\t\t\tthrow Empty',
		'\tfn fetch(id string) -> deferred string on fail Late',
	];
	const python = [
		'reference lang Python',
		'error Empty',
		'error Late',
		'class Loader',
		'\top load(ids list[str], strict bool = True) -> async list[str] on fail Late',
		'\t\traises: Empty',
		'\t\tsteps:',
		'\t\t\tif ~ ids is empty -> raise Empty',
		'\t\t\tfor id in ids in parallel',
		'\t\t\t\tcall .fetch(id)',
		'\t\t\t\t\ton Late -> raise Empty',
		'\t\t\tfor id in ~ the ids not yet seen',
		'\t\t\t\traise Empty',
		'\tfn fetch(id str) -> async str on fail Late',
	];
	const parsed = [common, python].map(lines => parseCorpus(new Map([['x.hhhop', lines.join('\n')]])));
	const [fromCommon, fromPython] = parsed as [ParseResult, ParseResult];
	assert.equal(errors(fromCommon).length, 0, show(errors(fromCommon)));
	assert.equal(errors(fromPython).length, 0, show(errors(fromPython)));

	// A step keeps the text it was written with; everything else is equal.
	const withoutStepText = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (key, inner: unknown) => (
		key === 'text' ? undefined : inner
	)));
	assert.deepEqual(withoutStepText(shapeOf(fromPython)), withoutStepText(shapeOf(fromCommon)));

	const load = component(fromPython, 'Loader').operations[0];
	assert.ok(load);
	assert.equal(load.deferred, true);
	assert.deepEqual(load.effective.throws, ['Empty']);
	assert.deepEqual(load.parameters[1]?.default, { kind: 'literal', raw: 'true' });
});

test('python dialect: its words mean nothing under the default reference language', () => {
	const result = parseCorpus(new Map([['x.hhhop', [
		'error Empty',
		'class Loader',
		'\top load(ids string[]) -> void',
		'\t\tsteps:',
		'\t\t\traise Empty',
		'\t\t\tfor id in ids',
	].join('\n')]]));
	const steps = component(result, 'Loader').operations[0]?.sections.find(s => s.kind === 'steps');
	assert.ok(steps);
	assert.deepEqual(steps.lines.map(l => l.kind), ['prose', 'prose']);
});
