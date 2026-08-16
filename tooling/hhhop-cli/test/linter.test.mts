/**
 * Tests of the linter — one case per rule, plus a clean baseline.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { codes, dedent, lint } from './helpers.mjs';

/** Declarations reused by many snippets so that only the rule under test fires. */
const PRELUDE = `
	bus MainBroker
	channel orderEvents Envelope over MainBroker
	event AddedToCart Item via orderEvents
	struct Envelope
		topic string
	struct Item
		id string
	error TooMuch
		~ too much
	error WriteError
		~ write failed
	param itemId string
`;

/**
 * Lints PRELUDE + snippet and returns only linter/parser codes that are not the baseline warning noise.
 * @param snippet Snippet appended to the prelude.
 * @param strict Strict mode.
 * @returns Codes.
 */
function check(snippet: string, strict: boolean = false): string[] {
	return codes(lint(`${dedent(PRELUDE)}${dedent(snippet)}`, strict)).filter(code => code !== 'missingEffectsOrPurity');
}

describe('Linter', () => {
	it('is silent on a clean component', () => {
		assert.deepEqual(check(`
			class Cart
				uses: none
				state contents Item[]
				op add(item Item) -> bool
					throws: TooMuch
					emits: AddedToCart
					steps:
						if too many -> throw TooMuch
						emit AddedToCart(item)
					effects:
						~ mutates contents
				fn check(itemId) -> bool
					guarantees purity
		`), []);
	});

	it('undeclared type / error / event / channel / bus / dependency', () => {
		const found = check(`
			channel other Envelope over NoBus
			event Ghost Payload via nowhere
			class A
				uses: Missing
				listens: nochannel
				state x Unknown
				op f(a NoType) -> Result<bool, NoError>
					throws: NoError2
					emits: NoEvent
					steps:
						convert a to NoType2
						throw NoError3
						emit NoEvent2
						on NoError4 -> TBD
						return err NoError5
					effects:
						~ x
				when NoEvent3(payload)
					effects:
						~ y
		`);
		const count = (code: string): number => found.filter(item => item === code).length;
		assert.equal(count('undeclaredBus'), 1);
		assert.equal(count('undeclaredChannel'), 2);
		assert.equal(count('undeclaredDependency'), 1);
		assert.equal(count('undeclaredType'), 4, 'Payload, Unknown, NoType, NoType2');
		assert.equal(count('undeclaredError'), 5, 'NoError..NoError5');
		assert.equal(count('undeclaredEvent'), 3, 'NoEvent, NoEvent2, NoEvent3');
		assert.equal(count('throwNotDeclared'), 1);
		assert.equal(count('emitNotDeclared'), 1);
		assert.equal(found.length, 18);
	});

	it('nameOnly parameter without a param dictionary entry', () => {
		assert.deepEqual(check(`
			class A
				uses: none
				op f(unknownName) -> void
					effects:
						~ x
		`), ['undeclaredType']);
	});

	it('duplicate declarations', () => {
		assert.deepEqual(check(`
			struct Item
				other string
			param itemId string
		`), ['duplicateDeclaration', 'duplicateDeclaration']);
	});

	it('name collisions §9.2 and overloading §11.4', () => {
		assert.deepEqual(check(`
			class A
				uses: none
				prop build integer
				readonly build integer
				fn build() -> void
					guarantees purity
				op go(build integer) -> void
					effects:
						~ x
				op go(other integer) -> void
					effects:
						~ x
				fn over() -> void
					guarantees purity
				fn between() -> void
					guarantees purity
				fn over(itemId) -> void
					guarantees purity
		`), ['duplicateMember', 'memberNamedLikeProperty', 'parameterNamedLikeMember', 'overloadsNotGrouped']);
	});

	it('set on readonly, init + constructor, empty constructor/destructor', () => {
		assert.deepEqual(check(`
			class A
				uses: none
				readonly v integer
					set(value)
						effects:
							~ x
				constructor()
				init()
				destructor()
		`), ['setOnReadonly', 'emptyLifecycleMember', 'initAndConstructor', 'emptyLifecycleMember']);
		assert.deepEqual(check(`
			class B
				uses: none
				init()
		`), []);
	});

	it('throw/emit not declared, effects with purity', () => {
		assert.deepEqual(check(`
			class A
				uses: none
				op f() -> void
					steps:
						throw TooMuch
						if x -> emit AddedToCart(item)
					guarantees purity
					effects:
						~ x
		`), ['throwNotDeclared', 'emitNotDeclared', 'effectsWithPurity']);
	});

	it('missing effects/purity is a warning', () => {
		assert.deepEqual(codes(lint(`
			class A
				uses: none
				op f() -> void
		`)), ['missingEffectsOrPurity']);
	});

	it('call without uses, super rules', () => {
		assert.deepEqual(check(`
			class Base
				uses: none
				op add(item Item) -> bool
					effects:
						~ x
				op remove(item Item) -> bool
					effects:
						~ x
			class Derived extends Base
				uses: none
				op add
					steps:
						call Store.save(item)
						super.remove()
						super(...)
				fn helper() -> void
					steps:
						super(...)
					effects:
						~ x
		`), ['callWithoutUses', 'superMethodNotOverridden', 'superMethodNotOverridden']);
	});

	it('override header repeating parameters', () => {
		assert.deepEqual(check(`
			class Base
				uses: none
				op add(item Item) -> bool
					effects:
						~ x
			class Derived extends Base
				uses: none
				op add(item Item) -> bool
					effects:
						~ x
		`), ['overrideRepeatsHeader']);
	});

	it('deferred propagation', () => {
		assert.deepEqual(check(`
			class Store
				uses: none
				op save() -> deferred bool
					effects:
						~ x
			class A
				uses: Store
				fn slow() -> deferred bool
					effects:
						~ x
				op sync() -> bool
					steps:
						call .slow()
						call Store.save()
					effects:
						~ x
				op ok() -> deferred bool
					steps:
						call .slow()
					effects:
						~ x
			api Remote
				uses: Store
				op fetch() -> bool
					steps:
						call Store.save()
					effects:
						~ x
		`), ['deferredNotPropagated', 'deferredNotPropagated']);
	});

	it('api restrictions', () => {
		assert.deepEqual(check(`
			api Remote
				uses: none
				static op a() -> deferred Item
					throws: TooMuch
					steps:
						throw TooMuch
					effects:
						~ x
				op b(item Item, n integer) -> string
					effects:
						~ x
		`), ['apiRestriction', 'apiRestriction', 'apiRestriction', 'apiRestriction', 'apiRestriction'], 'static, deferred, throws (section + step, deduplicated), return type, parameter type');
	});

	it('interface shape and steps in interface', () => {
		assert.deepEqual(check(`
			interface Container
				op add(item Item) -> bool
					steps:
						~ store it
				fn hidden() -> void
				state x integer
		`), ['stepsInInterface', 'interfaceMemberKind', 'interfaceMemberKind']);
	});

	it('deprecated without replacement', () => {
		assert.deepEqual(check(`
			class A
				uses: none
				fn old() -> void
					deprecated:
					guarantees purity
				fn older() -> void
					deprecated:
						~ use new()
					guarantees purity
		`), ['deprecatedWithoutReplacement']);
	});

	it('missing uses: only in strict mode', () => {
		const snippet = `
			class A
				op f() -> void
					guarantees purity
		`;
		assert.deepEqual(check(snippet), []);
		assert.deepEqual(check(snippet, true), ['missingUses']);
	});

	it('state machines: unknown state and forbidden transition', () => {
		assert.deepEqual(check(`
			class U
				uses: none
				states:
					anonymous -> logged in
					logged in -> anonymous
				op login() -> bool
					requires:
						state is anonymous
					steps:
						transition to logged in
					effects:
						~ x
				op weird() -> bool
					requires:
						state is limbo
					steps:
						transition to nowhere
					effects:
						~ x
				op loop() -> bool
					requires:
						state is anonymous
					steps:
						transition to anonymous
					effects:
						~ x
			class NoMachine
				uses: none
				op go() -> void
					steps:
						transition to somewhere
					effects:
						~ x
		`), ['unknownState', 'unknownState', 'transitionNotPermitted', 'unknownState']);
	});

	it('listener without listens', () => {
		assert.deepEqual(check(`
			class S
				uses: none
				when AddedToCart(item)
					effects:
						~ x
			class T
				uses: none
				listens: orderEvents
				when AddedToCart(item)
					effects:
						~ x
		`), ['listenerWithoutListens']);
	});

	it('reports an undeclared error in on fail', () => {
		assert.deepEqual(check(`
			class Store
				uses: none
				op get(id string) -> object on fail Missing
					guarantees purity
			class Ok
				uses: none
				op fetch(id string) -> object on fail WriteError
					guarantees purity
		`), ['undeclaredError']);
	});
});
