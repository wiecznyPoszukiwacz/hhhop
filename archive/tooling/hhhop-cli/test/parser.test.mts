/**
 * Tests of Parser on snippets and on the fixture/lab corpus.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SpecLoader } from '../src/loader.mjs';
import { codes, parse } from './helpers.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = join(here, '..', '..', 'test', 'fixtures');
const repoRoot = join(here, '..', '..', '..', '..');

describe('Parser: declarations', () => {
	it('parses reference lang, messaging, type, enum forms, struct, const, param, error', () => {
		const document = parse(`
			reference lang TypeScript
			bus MainBroker
			channel orderEvents Envelope over MainBroker
			event AddedToCart Item via orderEvents
			type ItemId string
				minLen 5
				regexp /[a-f0-9]+$/
			enum Status string
				ready gotowe
				waiting oczekuje na uruchomienie
				ongoing
			enum Location string gdynia = 'Gdynia', london = 'London'
			enum Flag integer
				read = 1
				write = 2
			struct Item
				id ItemId
				wrapAsGift? bool
				addDecorativeRibbon? bool = false
				handler fn() -> void | undefined
			const MAX_AMOUNT integer = 100
			param itemId ItemId
			error TooMuch
				~ raised when too much
			error ParseError
				line integer
		`);
		assert.deepEqual(document.diagnostics, []);
		assert.equal(document.referenceLang, 'TypeScript');
		const kinds = document.declarations.map(declaration => declaration.kind);
		assert.deepEqual(kinds, ['referenceLang', 'bus', 'channel', 'event', 'type', 'enum', 'enum', 'enum', 'struct', 'const', 'param', 'error', 'error']);
		const [, , channel, event, type, status, location, flag, item, constant, , tooMuch, parseError] = document.declarations;
		assert.equal(channel?.over, 'MainBroker');
		assert.equal(channel?.baseType?.name, 'Envelope');
		assert.equal(event?.via, 'orderEvents');
		assert.deepEqual(type?.constraints.map(constraint => [constraint.name, constraint.argument]), [['minLen', '5'], ['regexp', '/[a-f0-9]+$/']]);
		assert.deepEqual(status?.enumMembers.map(member => [member.name, member.value]), [['ready', 'gotowe'], ['waiting', 'oczekuje na uruchomienie'], ['ongoing', 'ongoing']]);
		assert.deepEqual(location?.enumMembers.map(member => [member.name, member.value]), [['gdynia', 'Gdynia'], ['london', 'London']]);
		assert.deepEqual(flag?.enumMembers.map(member => [member.name, member.value]), [['read', '1'], ['write', '2']]);
		assert.deepEqual(item?.fields.map(field => [field.name, field.optional, field.default]), [['id', false, undefined], ['wrapAsGift', true, undefined], ['addDecorativeRibbon', true, 'false'], ['handler', false, undefined]]);
		assert.equal(item?.fields[3]?.type.kind, 'function');
		assert.equal(constant?.value, '100');
		assert.equal(tooMuch?.description.length, 1);
		assert.equal(parseError?.fields[0]?.name, 'line');
	});

	it('parses ref notes, argument-less constraints, open structs and on fail headers (v1)', () => {
		const document = parse(`
			type Tag string
				nonEmpty
				trimmed
			struct Open
				id string
				TBD
			ref sorting
				~ comparator semantics live here
			error WriteError
				~ storage rejected the write
			class Store
				uses: none
				op get(id string) -> object on fail WriteError
					guarantees purity
			utility Helpers
				hlpr fmt(id string) -> string
					guarantees purity
			pattern Singleton
				op getInstance() -> object
					guarantees purity
			class Config follows Singleton
				uses: none
				op fill(&buffer string, tpl fn(&acc string) -> void) -> void
					effects:
						~ mutates buffer
		`);
		assert.deepEqual(document.diagnostics, []);
		const [tag, open, ref, , store, helpers, singleton, config] = document.declarations;
		assert.deepEqual(tag?.constraints.map(constraint => [constraint.name, constraint.argument]), [['nonEmpty', ''], ['trimmed', '']]);
		assert.deepEqual(open?.fields.map(field => field.name), ['id']);
		assert.equal(ref?.kind, 'ref');
		assert.equal(ref?.name, 'sorting');
		const get = store?.members[0];
		assert.equal(get?.header.returnType?.kind, 'object');
		assert.equal(get?.header.onFail?.name, 'WriteError');
		assert.equal(helpers?.kind, 'utility');
		assert.equal(helpers?.members[0]?.header.kind, 'hlpr');
		assert.equal(singleton?.kind, 'pattern');
		assert.deepEqual(config?.relations.map(relation => [relation.relation, relation.target]), [['follows', 'Singleton']]);
		const fill = config?.members[0];
		assert.equal(fill?.header.params[0]?.byRef, true);
		assert.equal(fill?.header.params[1]?.type?.kind, 'function');
	});

	it('parses components: relations, sections, members, accessors, states, listens', () => {
		const document = parse(`
			class LimitedCart extends ShoppingCart implements A, B satisfies C
				uses: none
				listens: orderEvents
				states:
					anonymous -> logged in -> anonymous
				invariants:
					#NoDuplicates no two items share an id
				state contents Item[]
				prop version integer
					get()
						guarantees purity
					set(value)
						effects:
							~ writes
				readonly build integer // public
				constructor(capacity integer)
				op add
					steps:
						call self.validateLimitedAmount(item.amount)
						super(...)
				op login(login string) -> deferred bool
					requires:
						state is anonymous
					throws: TooMuch, Other
					emits: AddedToCart
					guarantees idempotency:
						~ no-op twice
					steps:
						if ~ credentials valid
							transition to logged in
						else
							~ nothing
						call .tryToStore()
							on WriteError -> log to console
							on error -> TBD
					should: do fn stuff
					example:
						~ login('x') -> true
				when AddedToCart(item, event)
					steps:
						decrease payload
		`);
		assert.deepEqual(document.diagnostics, []);
		const cart = document.declarations[0];
		assert.ok(cart);
		assert.deepEqual(cart.relations.map(relation => [relation.relation, relation.target]), [['extends', 'ShoppingCart'], ['implements', 'A'], ['implements', 'B'], ['satisfies', 'C']]);
		assert.deepEqual(cart.sections.map(section => section.kind), ['uses', 'listens', 'states', 'invariants']);
		assert.equal(cart.sections[0]?.noneDeclared, true);
		assert.deepEqual(cart.sections[1]?.names, ['orderEvents']);
		assert.deepEqual(cart.sections[2]?.transitions.map(transition => `${transition.from}>${transition.to}`), ['anonymous>logged in', 'logged in>anonymous']);
		assert.deepEqual(cart.sections[3]?.lines[0]?.labels, ['NoDuplicates']);
		assert.deepEqual(cart.members.map(member => member.header.kind), ['state', 'prop', 'readonly', 'constructor', 'op', 'op', 'when']);
		const version = cart.members[1];
		assert.deepEqual(version?.accessors.map(accessor => accessor.header.kind), ['get', 'set']);
		assert.equal(version?.accessors[0]?.sections[0]?.named, 'purity');
		assert.equal(cart.members[2]?.comment, 'public');
		const add = cart.members[4];
		assert.equal(add?.header.isOverride, true);
		assert.deepEqual(add?.sections[0]?.lines.map(line => line.kind), ['call', 'superCall']);
		const login = cart.members[5];
		assert.ok(login);
		assert.deepEqual(login.sections.map(section => section.kind), ['requires', 'throws', 'emits', 'guarantees', 'steps', 'should', 'example']);
		assert.equal(login.sections[0]?.lines[0]?.stateIs, 'anonymous');
		assert.deepEqual(login.sections[1]?.names, ['TooMuch', 'Other']);
		assert.equal(login.sections[3]?.named, 'idempotency');
		assert.equal(login.sections[3]?.lines.length, 1);
		const steps = login.sections[4]?.lines ?? [];
		assert.deepEqual(steps.map(line => line.kind), ['if', 'else', 'call']);
		assert.equal(steps[0]?.children[0]?.kind, 'transition');
		assert.deepEqual(steps[2]?.children.map(line => line.target), ['WriteError', 'error']);
		assert.equal(login.sections[5]?.inline, 'do fn stuff');
		assert.equal(login.sections[5]?.lines[0]?.kind, 'prose');
		assert.equal(cart.members[6]?.header.kind, 'when');
	});

	it('is forgiving: prose under a member becomes an implicit should, unknown lines are diagnostics, TBD is silent', () => {
		const document = parse(`
			class A
				op x() -> TBD
					~ does things
					~ more things
				op y() -> void
					weird line here
				bogus top thing
			what is this
			#HumanOnly
		`);
		assert.deepEqual(codes(document.diagnostics), ['unknownMember', 'unknownMember', 'unknownTopLevel']);
		const x = document.declarations[0]?.members[0];
		assert.equal(x?.sections.length, 1);
		assert.equal(x?.sections[0]?.kind, 'should');
		assert.equal(x?.sections[0]?.lines.length, 2);
	});

	it('reports syntactic problems without stopping', () => {
		const document = parse(`
			reference lang TypeScript
			reference lang Python
			type Broken
			enum E string a = 'x', b
			struct S
				? oops
			class C
				steps:
					~ misplaced
				op f(a integer)
					requires purity
				guarantees nonsense:
				states:
					only one
			-> dangling
		`);
		assert.deepEqual(codes(document.diagnostics), [
			'duplicateReferenceLang', 'malformedDeclaration', 'malformedEnumMember', 'malformedStructField',
			'sectionOutsideMember', 'unknownMember', 'malformedNamedGuarantee', 'sectionOutsideMember',
			'malformedTransition', 'danglingContinuation',
		]);
	});
});

describe('Parser: corpus', () => {
	it('parses Appendix A of the spec without any syntactic diagnostic', () => {
		const source = readFileSync(join(fixtures, 'appendix-a.hhhop'), 'utf8');
		const document = parse(source);
		assert.deepEqual(document.diagnostics, []);
		assert.equal(document.declarations.filter(declaration => declaration.kind === 'class').length, 1);
	});

	it('parses every lab/*.hhhop file without syntactic errors', async () => {
		const spec = await new SpecLoader().load(join(repoRoot, 'lab'));
		assert.ok(spec.documents.length >= 4);
		for (const document of spec.documents) {
			assert.deepEqual(document.diagnostics.filter(diagnostic => diagnostic.severity === 'error'), [], document.file);
		}
	});
});
