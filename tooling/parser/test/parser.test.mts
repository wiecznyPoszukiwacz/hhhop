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
	compileToJson, lexFile, parseCompiledJson, parseCorpus,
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
