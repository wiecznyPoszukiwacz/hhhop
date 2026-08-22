/**
 * Tests of HeaderParser and StepParser.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DiagnosticSink, spanAt } from '../src/diagnostics.mjs';
import { HeaderParser } from '../src/headers.mjs';
import { Lexer } from '../src/lexer.mjs';
import { StepParser } from '../src/steps.mjs';
import { TypeExpressionParser } from '../src/typeExpr.mjs';
import type { LogicalLine } from '../src/types.mjs';

const span = spanAt('t.hhhop', 1, 1);

/**
 * Creates a fresh header parser with its sink.
 * @returns Parser and sink.
 */
function makeHeaders(): { headers: HeaderParser; sink: DiagnosticSink } {
	const sink = new DiagnosticSink();
	const types = new TypeExpressionParser(sink);
	return { headers: new HeaderParser(sink, types), sink };
}

describe('HeaderParser', () => {
	it('parses operations with the four parameter forms', () => {
		const { headers, sink } = makeHeaders();
		const header = headers.parseMember('static fn f(amount ItemAmount, itemAmount, ItemAmount, x ItemAmount = 30, h fn() -> void) -> deferred bool', span);
		assert.ok(header);
		assert.equal(header.kind, 'fn');
		assert.equal(header.name, 'f');
		assert.equal(header.isStatic, true);
		assert.deepEqual(header.params.map(parameter => parameter.form), ['nameAndType', 'nameOnly', 'typeOnly', 'withDefault', 'nameAndType']);
		assert.equal(header.params[3]?.default, '30');
		assert.equal(header.params[4]?.type?.kind, 'function');
		assert.equal(header.returnType?.deferred, true);
		assert.deepEqual(sink.drain(), []);
	});

	it('recognises overrides, when handlers, lifecycle and accessors', () => {
		const { headers, sink } = makeHeaders();
		assert.equal(headers.parseMember('op add', span)?.isOverride, true);
		const when = headers.parseMember('when AddedToCart(item, event)', span);
		assert.equal(when?.kind, 'when');
		assert.deepEqual(when?.params.map(parameter => parameter.name), ['item', 'event']);
		assert.equal(headers.parseMember('constructor(capacity integer)', span)?.params.length, 1);
		assert.equal(headers.parseMember('destructor()', span)?.kind, 'destructor');
		assert.equal(headers.parseMember('get()', span)?.kind, 'get');
		assert.equal(headers.parseMember('set(value)', span)?.params[0]?.name, 'value');
		assert.equal(headers.parseMember('state contents Item[]', span)?.propertyType?.kind, 'array');
		assert.equal(headers.parseMember('steps:', span), null);
		assert.equal(headers.parseMember('increase amount', span), null);
		assert.deepEqual(sink.drain(), []);
	});

	it('reports malformed headers; an omitted return type reads as void (§11.1)', () => {
		const { headers, sink } = makeHeaders();
		headers.parseMember('fn optionalParam(amount ItemAmount = 30)', span);
		headers.parseMember('static when X()', span);
		headers.parseMember('constructor(x integer) -> void', span);
		headers.parseMember('set(other)', span);
		assert.deepEqual(sink.drain().map(diagnostic => diagnostic.code), ['malformedHeader', 'malformedHeader', 'malformedHeader']);
	});
});

/**
 * Builds a code LogicalLine for step tests.
 * @param text Line text.
 * @returns The line.
 */
function line(text: string): LogicalLine {
	return { file: 't.hhhop', number: 1, indent: 0, kind: 'code', text, labels: new Lexer().extractLabels(text), raw: text, leading: '', span };
}

describe('StepParser', () => {
	const make = (): { steps: StepParser; sink: DiagnosticSink } => {
		const sink = new DiagnosticSink();
		return { steps: new StepParser(sink, new TypeExpressionParser(sink)), sink };
	};

	it('recognises the §13 vocabulary', () => {
		const { steps, sink } = make();
		const call = steps.matchPhrase('call self.validateItemId(item.id)', 'steps', line('x'), span);
		assert.equal(call.kind, 'call');
		assert.equal(call.target, 'self');
		assert.equal(call.method, 'validateItemId');
		assert.equal(call.arguments, 'item.id');
		assert.equal(steps.matchPhrase('call .tryToStore()', 'steps', line('x'), span).target, '');
		assert.equal(steps.matchPhrase('call Dep.m(a, b)', 'steps', line('x'), span).target, 'Dep');
		const action = steps.matchPhrase('if increased amount > 999 -> throw TooMuch', 'steps', line('x'), span);
		assert.equal(action.kind, 'ifAction');
		assert.equal(action.condition, 'increased amount > 999');
		assert.equal(action.action, 'throw TooMuch');
		assert.equal(steps.matchPhrase('if ~ credentials valid', 'steps', line('x'), span).kind, 'if');
		assert.equal(steps.matchPhrase('else', 'steps', line('x'), span).kind, 'else');
		assert.equal(steps.matchPhrase('throw TooMuch', 'steps', line('x'), span).target, 'TooMuch');
		assert.equal(steps.matchPhrase('emit AddedToCart(item)', 'steps', line('x'), span).arguments, 'item');
		assert.equal(steps.matchPhrase('return err DodatkowyBlad', 'steps', line('x'), span).kind, 'returnErr');
		const on = steps.matchPhrase('on ConnectionError -> return err DodatkowyBlad', 'steps', line('x'), span);
		assert.equal(on.kind, 'on');
		assert.equal(on.target, 'ConnectionError');
		assert.equal(steps.matchPhrase('transition to logged in', 'steps', line('x'), span).stateName, 'logged in');
		assert.equal(steps.matchPhrase('super(...)', 'steps', line('x'), span).kind, 'superCall');
		assert.equal(steps.matchPhrase('super.remove()', 'steps', line('x'), span).method, 'remove');
		assert.equal(steps.matchPhrase('convert item to Item', 'steps', line('x'), span).typeName?.name, 'Item');
		assert.equal(steps.matchPhrase('state is anonymous', 'requires', line('x'), span).stateIs, 'anonymous');
		assert.equal(steps.matchPhrase('increase amount in cart', 'steps', line('x'), span).kind, 'prose');
		assert.equal(steps.matchPhrase('return the items sorted', 'steps', line('x'), span).kind, 'prose');
		assert.deepEqual(sink.drain(), []);
	});

	it('reports malformedStep for a formal keyword with a broken remainder', () => {
		const { steps, sink } = make();
		assert.equal(steps.matchPhrase('on WriteError log it', 'steps', line('x'), span).kind, 'prose');
		assert.equal(steps.matchPhrase('call something', 'steps', line('x'), span).kind, 'prose');
		assert.deepEqual(sink.drain().map(diagnostic => diagnostic.code), ['malformedStep', 'malformedStep']);
	});
});
