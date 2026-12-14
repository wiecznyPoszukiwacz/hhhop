# Hop 23 — Advanced types

The types of §4.2–§5.5 carry most specifications. This hop covers the rest of
the type system: unions, a closed set of named cases and the step that
branches on them, type parameters, a map with compound keys, two rules about
function types and unusual bases, and the constraint that marks a value as one
that must not leak.

## 23.1 Union types: `|`

The type system supports unions with `|` anywhere a type name may be used:

```hhhop
type Identifier integer | string
```

A union says which types a value may have; it promises nothing about
telling them apart at runtime. Where the consumer must branch on which
alternative it received, declare a `variant` (§23.2).

Placeholders compose with unions (`type R IMPL | null` — part of the shape is
delegated).

## 23.2 Closed alternatives: `variant`

A `variant` declares a value that is **exactly one of a closed set of
named cases**, each with a payload of its own or none:

```hhhop
variant ContentBlock
	text TextBlock
	toolUse ToolUse
	thinking string
	redacted
```

The first word of a line is the case name; the type after it, if any, is
the case's payload — any type expression, and a case with several fields
takes a declared `struct` (§5.4). A repeated case name is an **error**;
two cases may share a payload type — the name tells them apart, not the
type.

This is what separates a variant from a union (§23.1). `TextBlock | ToolUse`
says which types a value may have and nothing about telling them apart;
a variant promises that **which case a value is can always be asked at
runtime**. How — a tag field, a native sum type, a type test — is the
implementor's decision (§R3), so the spec never spells a discriminator
field. An `enum` (§5.3) is the neighbouring construct: named members
with a value each and no payload.

## 23.3 Branching on a case

A body branches on the case with `match`:

```hhhop
class Example
	fn render(block ContentBlock) -> void
		steps:
			match block
				case text as t -> call .renderText(t)
				case toolUse as use
					call Tools.run(use)
				else -> ~ skip the block
```

Each `case <name>` line takes a single-line action after `->` or an
indented body, like `if` (§8.3); `as <x>` is optional and names the
payload for that body. `else` stands for every case not named. Because
the set is closed, a `match` must cover it: one that neither names every
case nor ends in `else` is an **error**, and so is a `case` naming
something the variant does not declare, or `as <x>` on a case without a
payload. The same step branches on an `enum` — the lines name members,
and there is nothing to bind.

| Phrase | Meaning |
|---|---|
| `match <x>` | branch on which case of a `variant` (§23.2), or which member of an `enum` (§5.3), `<x>` is — a known identifier or prose; the `case` lines stand indented underneath |
| `case <name> as <x>` | one branch of a `match`: a single-line action (`case <name> -> <action>`) or an indented body; `as <x>` is optional and names the case's payload; `else` covers the cases not named |

`case text as t` introduces `t` the way `iterate over lines as line`
introduces `line` (§8.5), scoped to that case's body.

## 23.4 Type parameters

A `type`, `struct` or `variant` declaration, and an `op`/`fn`/`hlpr` header, may bind
**type parameters**: capitalized names in `<>` directly after the declared
name.

```hhhop
type Result<T> { ok: true; value: T } | { ok: false; error: CannonError }

class Example
	op map<T, U>(r Result<T>, f fn(T) -> U) -> Result<U>
	op flatten<T>(r Result<Result<T>>) -> Result<T>
```

Binding a name is all this buys. Within the declaration's scope — the
header and constraint lines or fields of a `type`/`struct`, the cases of a
`variant`, the whole member for an `op`/`fn`/`hlpr` (header, sections,
steps) — the parameter
counts as a declared type (§R1); outside it, the usual undeclared-name
error applies. Two members binding the same letter bind two unrelated
parameters. There is no constraint syntax (`T extends …` is reserved,
§R4 — state bounds in prose) and no inference rules of hhhop's own: how
instantiation behaves is the reference language's business (§4.2), and an
argument at a use site is an ordinary type expression — `Result<Item>`,
`Result<Result<T>>`, the reference language's special types
(`Result<never>`) verbatim.

A type parameter shadows a corpus type of the same name for its scope —
legal, but a linter warning, so short corpus type names stay findable.
`Self` (§14.5) and the marker words (§3.3) cannot be bound as parameters:
the marker words are reserved identifiers everywhere (§3.3), and `Self`
already has a fixed meaning in every component — shadowing it inside a
header would betray the one word a reader never checks.
Components are not parametric in v1 (`class Cache<T>` is out of scope; a
parametric `type` for the payload is the workaround).

## 23.5 The spec-level map: `Dict<K, V>`

`Dict<K, V>` is a common type (§4.3) as well: a finite mapping from keys to
values whose key equality is **structural** — two keys are the same key when
their values are equal, field by field, not when they are the same object. It
exists because the reference language has nothing to borrow here: TypeScript's
`Record` confines keys to `string | number | symbol`, and `Map` compares keys
by reference. Use `Dict` whenever the key is a struct or other compound value
(`Dict<DatasetPointer, SearchResult>`); how a target renders it is the
implementor's decision (§R3). `Map` and `Record` keep their TypeScript
meaning; a `Record` whose key type the reference language would reject, or a
`Map` keyed by a compound type, is a linter **warning** pointing to `Dict`
(§R1).

## 23.6 Function types and other bases

**Function types are greedy.** Everything after a function type's `->` up to
the end of the type expression is its return type: `fn() -> A | B` is a
function returning the union, `fn() -> Item[]` a function returning an
array — a trailing `[]`, `?`, or `|` never applies to the function type
itself. To speak about a collection *of* functions, use the generic form:
`Array<fn(ZodSchema) -> void>`.

**Any base is legal.** The base of a `type` declaration is not limited to the
bases the table of §5.2 names: any type of the reference language may stand there —
a function type (`type ParseArgFn fn(string, ItemId) -> bool`), a union
(§23.1), a generic instance. The constraint catalog applies only to the bases
the table lists; under any other base a constraint line — `secret`
aside — is prose (`~`): a requirement the implementor must honor and
tooling cannot check, exactly like an unnamed constraint (§5.1).

## 23.7 Sensitive values: `secret`

One constraint stands outside the table of §5.2: it speaks about handling
rather than about valid values, and applies to any base. A `secret` value must
never surface where nobody sent it — a log line (§13.3), an error message, a
trace, a debug rendering — whether on its own or inside a larger value. It
does not stop the value from travelling where the contract sends it: a
parameter, a returned field, an event payload carry it as written. How a
target enforces this is the implementor's decision (§R3).

```hhhop
type ApiKey string
	secret

struct ProviderConfig
	name string
	password string
		secret
```
