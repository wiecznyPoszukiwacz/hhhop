/**
 * Tests of TypeExpressionParser.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DiagnosticSink, spanAt } from '../src/diagnostics.mjs';
import { splitTopLevel, TypeExpressionParser } from '../src/typeExpr.mjs';

const span = spanAt('t.hhhop', 1, 1);

describe('splitTopLevel', () => {
	it('ignores separators inside brackets and quotes', () => {
		assert.deepEqual(splitTopLevel('Map<string, StyleId> | null', '|'), ['Map<string, StyleId>', 'null']);
		assert.deepEqual(splitTopLevel('a, Map<K, V>, c', ','), ['a', 'Map<K, V>', 'c']);
		assert.deepEqual(splitTopLevel("x = 'a,b', y", ','), ["x = 'a,b'", 'y']);
		assert.deepEqual(splitTopLevel('fn(a, b) -> void, c', ','), ['fn(a, b) -> void', 'c']);
		assert.deepEqual(splitTopLevel('', ','), []);
	});
});

describe('TypeExpressionParser', () => {
	const make = (): { parser: TypeExpressionParser; sink: DiagnosticSink } => {
		const sink = new DiagnosticSink();
		return { parser: new TypeExpressionParser(sink), sink };
	};

	it('parses named, generic, array and union types', () => {
		const { parser } = make();
		const node = parser.parse('Map<string, Item[]> | null', span);
		assert.equal(node.kind, 'union');
		assert.equal(node.args[0]?.kind, 'named');
		assert.equal(node.args[0]?.name, 'Map');
		assert.equal(node.args[0]?.args[1]?.kind, 'array');
		assert.equal(node.args[0]?.args[1]?.element?.name, 'Item');
		assert.equal(node.args[1]?.name, 'null');
		assert.equal(node.text, 'Map<string, Item[]> | null');
	});

	it('parses Result, deferred, TBD, object and literals', () => {
		const { parser } = make();
		const result = parser.parse('deferred Result<true, WriteError | InnyError>', span);
		assert.equal(result.deferred, true);
		assert.equal(result.name, 'Result');
		assert.equal(result.args[0]?.kind, 'literal');
		assert.equal(result.args[1]?.kind, 'union');
		assert.equal(parser.parse('TBD', span).kind, 'tbd');
		assert.equal(parser.parse('object', span).kind, 'object');
		assert.equal(parser.parse("'Gdynia'", span).kind, 'literal');
	});

	it('applies the PrecedenceRule for function types', () => {
		const { parser } = make();
		const node = parser.parse('fn() -> void | undefined', span);
		assert.equal(node.kind, 'function');
		assert.equal(node.returns?.kind, 'union');
		const wrapped = parser.parse('(fn() -> void) | undefined', span);
		assert.equal(wrapped.kind, 'union');
		assert.equal(wrapped.args[0]?.kind, 'function');
		const withParams = parser.parse('fn(item Item, n integer) -> bool', span);
		assert.deepEqual(withParams.args.map(arg => arg.name), ['Item', 'integer']);
	});

	it('parses postfix ? interleaved with [] (§5.8)', () => {
		const { parser, sink } = make();
		const optionalArray = parser.parse('Item[]?', span);
		assert.equal(optionalArray.kind, 'optional');
		assert.equal(optionalArray.element?.kind, 'array');
		const arrayOfOptional = parser.parse('Item?[]', span);
		assert.equal(arrayOfOptional.kind, 'array');
		assert.equal(arrayOfOptional.element?.kind, 'optional');
		assert.equal(parser.parse('string?', span).kind, 'optional');
		assert.deepEqual(sink.drain(), []);
	});

	it('reports malformedTypeExpression and still returns a node', () => {
		const { parser, sink } = make();
		const node = parser.parse('Map<string', span);
		assert.equal(node.kind, 'named');
		assert.equal(node.text, 'Map<string');
		assert.deepEqual(sink.drain().map(diagnostic => diagnostic.code), ['malformedTypeExpression']);
	});
});
