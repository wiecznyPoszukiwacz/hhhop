# hhhop Language Specification

**Version 1** · edited from the working draft `first.hhhop` (v0, the cornerstone document)

hhhop is a contract specification language for software. A specification written in
hhhop describes *what* a system promises — types, operations, events, state machines,
and the contracts between them — while the implementation in a target programming
language is produced from the spec by a human or an AI.

---

## Table of contents

1. [Design principles](#1-design-principles)
2. [Documents and files](#2-documents-and-files)
3. [Lexical conventions](#3-lexical-conventions)
4. [The reference language](#4-the-reference-language)
5. [Types](#5-types)
6. [Errors](#6-errors)
7. [Messaging: bus, channel, event](#7-messaging-bus-channel-event)
8. [Components](#8-components)
9. [Properties](#9-properties)
10. [Lifecycle members](#10-lifecycle-members)
11. [Operations and functions](#11-operations-and-functions)
12. [Contract sections](#12-contract-sections)
13. [The steps vocabulary](#13-the-steps-vocabulary)
14. [Asynchrony: deferred](#14-asynchrony-deferred)
15. [Inheritance and interfaces](#15-inheritance-and-interfaces)
16. [State machines](#16-state-machines)
17. [Event listeners](#17-event-listeners)
18. [Diagnostics summary](#18-diagnostics-summary)
19. [Reserved for future versions](#19-reserved-for-future-versions)
- [Appendix A: complete example](#appendix-a-complete-example)
- [Appendix B: editorial notes](#appendix-b-editorial-notes)

---

## 1. Design principles

hhhop is designed around an asymmetric pair of roles:

- **The author is always a human.** Syntax must be fast to write and forgiving:
  little ceremony, short words, optional decorations. Nothing should force the
  author to "write for the parser".
- **The reader is a human or an AI.** Conventions deliberately coincide with
  notations that are massively present in model training corpora and in
  programmers' habits: TypeScript type syntax, design-by-contract vocabulary,
  classic OOP keywords. A reader who knows TypeScript should read hhhop
  "for free". Original inventions are limited to areas where no established
  notation exists (prose markers, labels, `TBD`, contract sections).

A consequence used throughout this document: **where TypeScript has a settled
notation, hhhop takes it verbatim** (`|` unions, `?` optionality, `Map<K, V>`,
`static`, `constructor`, `extends`/`implements`/`satisfies`).

## 2. Documents and files

All `.hhhop` files in a directory **and its subdirectories** are read together and
treated as a single specification. No import statements are needed or currently
supported.

- The keyword `import` is **reserved** for a future version; do not use it as an
  identifier.
- This whole-directory model is provisional and may change.

## 3. Lexical conventions

### 3.1 Blocks and indentation

Structure is expressed by indentation, as in the examples throughout this
document. A declaration owns the more-indented lines that follow it.

### 3.2 Comments

`//` starts a comment that runs to the end of the line.

### 3.3 Prose: `~`

A line of free prose inside a specification is marked with a leading tilde:

```
guarantees:
	~ if returns true, item id is valid and item with that id exists in catalog
```

The tilde is **optional** when the linter has no doubt the line is prose. Prose
may also appear inline where a condition is expected (see §13).

### 3.4 Reference-language fragments: fences

A fragment enclosed in triple backticks is a snippet in the reference language
(§4):

```
steps:
	~ check if item with itemId exists in catalog
	```id.startsWith('foo')```
```

Changing the fence language per-fragment is out of scope for v1 (§19).

### 3.5 Labels: `#Name`

`#Name` attaches a label to a line — typically to a requirement or an invariant,
so it can be referenced elsewhere:

```
requires:
	#ItemExists item.id exists in catalog
```

A label may appear anywhere in the line, including mid-text.

### 3.6 The `TBD` placeholder

`TBD` is a formal placeholder for a detail that is *not yet specified*. Tooling
must not report it as an error: it marks intentional, visible incompleteness
rather than a mistake. `TBD` is positional — placed where a return type would go
it means "return type unknown", not "this whole operation is unspecified":

```
op remove(item Item) -> TBD
```

## 4. The reference language

```
reference lang TypeScript
```

The `reference lang` directive (default when omitted: **TypeScript**) selects the
vocabulary of types and type notation used by the specification. With the default
in effect, all TypeScript types are available: `Map<K, V>`, `Array<T>`,
`Record<K, V>`, literal types such as `true`, and so on.

`reference lang` also selects the default language of fence fragments (§3.4).

**Common types.** Regardless of the reference language, the following are always
valid: `integer`, `float`, `string`, `Array<T>`, `T[]`, `fn() -> void`
(function types, written with `->`).

## 5. Types

### 5.1 Constrained types: `type`

`type` declares a named type as a base type plus constraint lines:

```
type ItemId string
	maxLen 10
	minLen 5
	startsWith ITM
	regexp /[a-f0-9]+$/

type ItemAmount integer
	min 1
	max 999
```

Available constraints include `minLen`, `maxLen`, `startsWith`, `regexp` for
strings and `min`, `max` for numbers. A `regexp` constraint applies to the
**whole** value; the `ItemId` example splits its rules across several lines
purely for illustration.

### 5.2 Union types

The type system supports unions with `|` anywhere a type name may be used:

```
type Identifier integer | string
```

### 5.3 Enumerations: `enum`

An `enum` declares its base type and a closed set of named members.

**Multi-line form.** For string enums the rule is: *the first word is the member
name, everything after it is the value* — multi-word values need no quotes:

```
enum Status string
	ready gotowe
	waiting oczekuje na uruchomienie
	ongoing trwa
```

**Shorthand** when the value equals the name:

```
enum Month string
	jan
	feb
	mar
	apr
```

**Single-line form.** Members are comma-separated `name = value` pairs; string
values **require** quotes (`'` or `"`) in this form only:

```
enum Location string gdynia = 'Gdynia', london = 'London'
```

**Integer enums** use `name = value` in either form:

```
enum Flag integer
	read = 1
	write = 2
	append = 4
	delete = 8

enum SecondaryFlag integer allowed = 1, denied = 2, unknown = 4
```

### 5.4 Structures: `struct`

`struct` declares a record of typed fields. A `?` after the field name marks the
field optional; an optional field may additionally carry a default value:

```
struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift? bool
	addDecorativeRibbon? bool = false
```

Optionality is abstract — "the value may be absent". How an implementation
renders it (`undefined`, `null`, `Option`, `Maybe`) is the target language's
business.

### 5.5 Constants: `const`

```
const MAX_AMOUNT integer = 100
```

### 5.6 The parameter dictionary: `param`

`param` declares a module-level dictionary entry binding a parameter name to a
type. Operations may then use the bare name and omit the type, which also keeps
parameter naming consistent across the spec:

```
param itemAmount ItemAmount
param itemId ItemId

	fn checkIfInCart(itemId) -> bool    // type inferred from the param dictionary
```

## 6. Errors

### 6.1 Declaration: `error`

Every error that can be returned in a `Result<T, E>` **and** every exception that
can be thrown must be declared with `error`. The body is either a prose
description or a list of payload fields:

```
error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum

error ParseError
	line integer
	column integer
```

There is a single catalog of errors: the same declaration may be thrown in one
operation and returned as the `E` of a `Result` in another. Which mechanism an
operation uses is part of *that operation's* contract, visible in its signature
and sections (§6.2, §6.3).

### 6.2 Thrown exceptions: `throws:` and `throw`

An operation that may throw lists the errors in a `throws:` section. Inside
`steps`, the phrase `throw X` marks the point where the exception must be
raised; `X` must appear in `throws:`:

```
	op add(item object) -> bool
		throws: TooMuch
		steps:
			if increased amount > 999 -> throw TooMuch
```

### 6.3 Returned errors: `Result<T, E>`

`Result<T, E>` is first-class: value type first, error type second, unions
allowed in the error position:

```
	fn tryToStore() -> Result<bool, WriteError | InnyError>
		throws: ConnectionError
		should:
			return result with error on failure
			throw ConnectionError when can't connect to cart db
```

An operation may combine both mechanisms, as above: transport-level failures
thrown, domain-level failures returned.

### 6.4 Handling callee errors: `on`

When a called function declares thrown exceptions or returned errors, the caller
may (or must, where the contract demands it) describe per-error handling with
`on`:

```
		steps:
			call .tryToStore()
				on WriteError -> log to console
				on InnyError -> log to console
				on ConnectionError -> return err DodatkowyBlad
				on error -> TBD
```

`on error` is the catch-all. `return err X` means "return a Result carrying
error X".

## 7. Messaging: bus, channel, event

Three declarations describe event-driven communication, from infrastructure to
payload:

```
bus RabbitInstance1

channel orderEvents EventEnvelope over RabbitInstance1

event AddedToCart Item via orderEvents
event ScreenClear void via orderEvents
```

- **`bus`** names a concrete broker instance — a RabbitMQ server, a Valkey
  instance, or even an in-process event emitter.
- **`channel <name> <EnvelopeType> over <bus>`** is the equivalent of a queue or
  exchange within one bus. Its type describes the envelope that listeners
  receive (§17).
- **`event <Name> <PayloadType> via <channel>`** declares an event, its payload
  type, and the channel it travels on.

Emitting and listening are described in §12.7 and §17. Tooling should report
which channels each component needs access to.

## 8. Components

A component declaration opens with a kind keyword and a name:

```
class ShoppingCart
```

`class` may be replaced by another kind when the contract does not concern a
class as a literal code artifact:

| Kind | Meaning |
|---|---|
| `class` | a class in the target language |
| `api` | a remotely callable surface (crosses environment boundaries) |
| `component` | a technically unspecified part of the system |
| `executable` | a binary to run |

The catalog of kinds is not yet closed, but it is meant to be *defined*, not
arbitrary; the likely criterion for adding a kind is its invocation model.

### 8.1 Restrictions on `api`

Operations exposed on an `api` cross the boundary between environments, which
imposes hard restrictions:

- **Primitive parameter and return types only.** A native object cannot cross
  the boundary; values are serialized (e.g. to JSON). Banning complex types
  forces the implementor to convert — and therefore validate — incoming data
  (see `convert` in §13).
- **No `throw` / `throws:`.** An exception cannot travel across a runtime
  boundary.
- **No `static`.**
- **No `deferred`.** A promise (or its equivalent) does not survive the
  environment boundary; asynchrony of the transport is not part of the
  operation's contract (§14).

### 8.2 Dependencies: `uses:`

The `uses:` section lists every component this component depends on. A
`call dependency.method()` may not appear unless `dependency` is listed in
`uses:` — this does not apply to `self` and `super`. A component with no
dependencies may state so explicitly:

```
class LimitedCart extends ShoppingCart
	uses: none
```

A missing `uses:` section is a **warning** in the linter's strict mode. Tooling
gets the component dependency graph directly from these sections.

## 9. Properties

Three declarators cover component state:

```
	state contents Item[]      // private property
	prop build integer         // public property, read-write by default
	readonly version integer   // public property, read-only
```

- **`state`** — private property: `state <name> <Type>`.
- **`prop`** — public property, read-write by default.
- **`readonly`** — public property that can only be read. A `set` section under
  a `readonly` property is an **error**.

### 9.1 Accessors: `get()` / `set(value)`

A `prop` or `readonly` may carry optional accessor sections, described like
operations. `get()` declares no parameters or return type; `set(value)` names
its parameter `value` and declares neither its type nor a return type:

```
	prop version integer
		get()
			// described like an op
		set(value)
			// described like an op
```

**Implementor note.** Getters and setters MUST be implemented with the target
language's native mechanisms where they exist; otherwise follow the project's
convention (e.g. a private `_version` with `getVersion` / `setVersion`).

### 9.2 Name collisions

Member names share one namespace:

- Redeclaring a property name in the same component is an **error**.
- An `fn`/`op` may not share a name with a property — **error**.
- Parameter names may not collide with property or method names — **error**.

> **Invalid example** — both declarations below are errors: `build` is already
> declared as a `prop` in the same class.
>
> ```
> 	prop build integer
> 	readonly build integer     // ✗ redeclaration of build
> 	fn build() -> void         // ✗ method named like a property
> ```

## 10. Lifecycle members

```
	constructor(param integer)
	init(param integer)
	destructor()
```

- **`constructor(...)`** — described like an `op`, but defines no return type.
- **`init(...)`** — like `constructor`, but **private**: such an object cannot be
  created with `new` (the singleton pattern is the typical use). Declaring both
  `init` and `constructor` in one class is an **error**. Tooling: a class using
  `init` instead of a constructor should carry that fact in its metadata.
- **`destructor()`** — defines neither parameters nor a return type. The
  implementor should use the target language's standard mechanism; if the
  language offers no destructor, consult the project owner. Tooling: a class
  with a destructor should carry that in its metadata — e.g. JavaScript requires
  declaring such objects with `using` instead of `const`/`let`.

## 11. Operations and functions

### 11.1 Visibility: `op` vs `fn`

```
	op add(item object) -> bool     // public
	fn validateItemId(id ItemId) -> bool    // private — cannot be called from outside
```

`op` declares a **public** operation; `fn` declares a **private** one. Both share
the same header shape — `name(parameters) -> ReturnType` — and the same contract
sections (§12).

### 11.2 `static`

The `static` modifier before `fn` or `op` marks a static method:

```
	static fn doSth() -> void
```

An `op` on an `api` may not be `static` (§8.1).

### 11.3 Parameter forms

A parameter may be written in four ways:

```
	fn noop(amount ItemAmount) -> void   // 1. name and type — the classic form
	fn noop2(itemAmount) -> void         // 2. name only — type from the param dictionary (§5.6)
	fn noop3(ItemAmount) -> void         // 3. type only — positional
	fn withDefault(amount ItemAmount = 30) -> void   // 4. default value ⇒ optional parameter
```

Form 3 (type only) is allowed **only** when parameters are positional and the
name is never referenced in other sections (`steps`, `requires`, …). Form 4
marks the parameter optional by giving it a default.

> **Invalid example** — a default value does not excuse the return type; omitting
> `->` and the return type here is an error:
>
> ```
> 	fn optionalParam(amount ItemAmount = 30)    // ✗ missing return type
> ```

### 11.4 Overloading

`fn` may be overloaded — `op` may **not**. Overloaded headers must be grouped
one directly after another:

```
	fn foo() -> bar
	fn foo(itemAmount) -> baz
		should: do fn stuff
```

> **Invalid example** — the snippet above is otherwise erroneous: the types
> `bar` and `baz` are not declared anywhere, and every referenced type must be
> declared.

## 12. Contract sections

Sections appear indented under an operation header (or at class level where
noted). All are optional unless a rule below says otherwise.

### 12.1 `requires:` — obligations of the caller

Conditions the caller must satisfy (typically about parameters or state):

```
		requires:
			#ItemExists item.id exists in catalog
```

For state-machine components, `requires:` accepts the formal phrase
`state is <name>` (§16).

### 12.2 `guarantees` — obligations of the implementation

The contract the caller may rely on:

```
		guarantees:
			~ if returns true, item id is valid and item with that id exists in catalog
```

`guarantees` may also carry **named guarantees** — predefined, machine-readable
properties. When the section holds only the named guarantee and no further text,
the colon is omitted:

```
		guarantees purity          // pure function; no colon — nothing follows

		guarantees idempotency:    // named guarantee plus explanatory text
			~ no-op if item is not in cart
```

Named guarantees in v1: **`purity`**, **`idempotency`**.

### 12.3 `effects:` — impact on the environment

Describes how the operation changes the state of its environment:

```
		effects:
			~ alters user's cart contents, writes to db
```

Interaction with purity:

- `effects:` together with `guarantees purity` in one operation — **error**.
- An operation with *neither* `effects:` nor `guarantees purity` — **diagnostic**
  (error or warning; severity to be settled, see Appendix B).

### 12.4 `steps:` vs `should:` — the strict and the loose body

Both sections describe the implementation; they differ in binding force:

- **`steps:`** — mandatory elements of the implementation. Everything listed
  MUST appear in the implementation, **in the order given**. The vocabulary of
  step lines is defined in §13.
- **`should:`** — the loose variant: describes *what* the operation does without
  prescribing *how* or in what exact order.

### 12.5 `example:` — worked examples

Inputs and expected results, as prose or literals:

```
		example:
			~ validateItemId('non-existent') -> false
```

### 12.6 `deprecated:`

Marks the item as deprecated and **must** describe the replacement:

```
	fn clearScreen() -> void
		deprecated:
			~ use your own methods
```

Tooling: builds the chain of deprecated usages.

### 12.7 `throws:`, `emits:`

Declared-effect lists tying an operation to the error catalog (§6.2) and the
event catalog (§7):

```
		throws: TooMuch
		emits: AddedToCart
```

Every `throw X` in the body requires `X` in `throws:`; every `emit E(...)`
requires `E` in `emits:` — in `should:` just as in `steps:`. Violations are
**errors**.

### 12.8 `invariants:` — class level

Conditions that hold between any two `op` invocations:

```
	invariants:
		~ every item in contents has amount within ItemAmount bounds
		#NoDuplicates no two items in contents share an id
```

### 12.9 `uses:`, `listens:`, `states:` — class level

Described in §8.2, §17, and §16 respectively.

## 13. The steps vocabulary

Lines inside `steps:` (and, where applicable, `should:`) use a small vocabulary
of formal phrases; anything else is prose (with optional `~`, §3.3).

| Phrase | Meaning |
|---|---|
| `call self.method(args)` | invoke a method of this component; `self` is `this` of PHP/JS |
| `call .method(args)` | same — `self` is optional, a leading dot suffices |
| `convert x to Type` | convert a value from a primitive to a complex type; the implementor must handle casting **and validation** |
| `if <condition>` / `else` | branching; the condition may be formal or prose (`if ~ credentials valid`) |
| `if <condition> -> <action>` | single-line conditional action |
| `throw X` | raise exception `X` (must be listed in `throws:`) |
| `emit E(payload)` | emit event `E` with the given payload (must be listed in `emits:`; payload must match the event's payload type) |
| `return err X` | return a `Result` carrying error `X` |
| `on X -> <action>` | handler for error `X` of the preceding `call` (§6.4) |
| `transition to <state>` | state-machine transition (§16) |
| `super(...)` / `super.method()` | parent calls (§15.2) |

**Identifier capture in prose.** Inside step lines, words that match a `state`,
`prop`, or `param` name are treated as references to them — `contents push`
refers to the `contents` property.

## 14. Asynchrony: `deferred`

The keyword `deferred` before a return type marks the operation as
asynchronous — "the result arrives later":

```
	fn notifyUser() -> deferred bool
	fn validateCredentials(login Login, password Password)
		-> deferred Result<true, InvalidCredentialsError>
```

`deferred` is agnostic about mechanism: the implementation maps it to a Promise,
Future, goroutine-and-channel, or whatever the target language uses. It composes
with `Result`.

**Propagation rule.** If `steps:` or `should:` contains a `call` to a `deferred`
function, the calling function must itself be `deferred` — **except** an `op` on
an `api`, which cannot be `deferred` at all: a promise does not survive the
environment boundary (§8.1).

## 15. Inheritance and interfaces

### 15.1 The three relations

| Keyword | Meaning |
|---|---|
| `extends` | inherits the implementation and may extend it |
| `implements` | inherits the definition, provides its own implementation |
| `satisfies` | "accidentally" conforms to an interface |

### 15.2 Overriding

When a class overrides a parent's operation, the override header **must omit**
parameters and the return type:

```
class LimitedCart extends ShoppingCart

	op add
		steps:
			call self.validateLimitedAmount(item.amount)
			super(...)
```

- **`super(...)`** — calls the parent's version of *the method being
  overridden* (here: `add`). The three dots are meaningful: they pass the
  parameters through in declaration order.
- **`super.method()`** — calls a named parent method. It is an **error** unless
  the current class overrides `method`; when there is no override, write
  `self.method()` (or `.method()`) instead.

> **Invalid example** — `LimitedCart` does not override `remove`, so:
>
> ```
> 			super.remove()    // ✗ use self.remove() — remove is not overridden here
> ```

### 15.3 `interface`

An interface is described like a class but may contain only `op`, `readonly`,
and `prop` members. Its operations may carry a `should:` section but never
`steps:` — an interface constrains *what*, not *how*:

```
interface ItemContainer
	op add(item object) -> bool
		should:
			~ store the item so that contains(item.id) returns true
```

## 16. State machines

A `states:` section defines the component as a state machine. It lists states
and the permitted transitions in arrow notation; a chain abbreviates several
transitions in one line. State names may contain spaces:

```
class UserStateManager
	states:
		anonymous -> logged in
		logged in -> anonymous
		// or both lines as one chain:
		logged in -> anonymous -> logged in
```

Two formal phrases connect operations to the machine:

- in `requires:` — `state is <name>`: the operation may only be invoked in that
  state;
- in `steps:` — `transition to <name>`: the point where the state changes. The
  transition must be permitted by the `states:` section.

```
	op login(login string, password string) -> deferred bool
		requires:
			state is anonymous
		steps:
			call self.validateCredentials(login, password)
			if ~ credentials valid
				transition to logged in
```

## 17. Event listeners

A component subscribes to a channel with `listens:` and handles events with
`when` members:

```
class StorageManager
	listens: orderEvents

	when AddedToCart(item, event)
		steps:
			decrease payload
```

`when` resembles an `op`/`fn`, but it is invoked by the arrival of an event on a
listened channel, and its parameter list is fixed by declarations elsewhere: the
first parameter is the event payload (typed by the `event` declaration), the
second is the envelope (typed by the `channel` declaration). A handler may
declare only the parameters it uses.

## 18. Diagnostics summary

Rules stated throughout this document, collected for tooling authors.

**Errors**

| Rule | Section |
|---|---|
| referenced type, error, or event is not declared | §5, §6, §7 |
| redeclared property name; `fn`/`op` named like a property; parameter named like a member | §9.2 |
| `set` section under `readonly` | §9 |
| both `init` and `constructor` in one class | §10 |
| `throw X` without `X` in `throws:`; `emit E` without `E` in `emits:` | §12.7 |
| `effects:` combined with `guarantees purity` | §12.3 |
| overloading an `op`; overloaded `fn` headers not grouped | §11.4 |
| optional parameter (with default) but missing return type | §11.3 |
| `call dependency.method()` with `dependency` absent from `uses:` | §8.2 |
| `super.method()` when `method` is not overridden in this class | §15.2 |
| non-`deferred` function `call`s a `deferred` one (outside `api` ops) | §14 |
| `api` op that is `static`, `deferred`, uses complex types, or throws | §8.1 |
| override header that repeats parameters or return type | §15.2 |
| `steps:` inside an `interface` | §15.3 |

**Warnings**

| Rule | Section |
|---|---|
| missing `uses:` section (strict mode) | §8.2 |
| operation with neither `effects:` nor `guarantees purity` (severity TBD) | §12.3 |

**Tooling metadata** (informative)

- classes with `init` instead of `constructor` (§10)
- classes with a `destructor` — e.g. JS `using` requirement (§10)
- chains of `deprecated` usage (§12.6)
- channels each component requires access to (§7)
- the component dependency graph from `uses:` (§8.2)

## 19. Reserved for future versions

Explicitly outside v1:

- per-fragment fence language switching (` ```python ` …) — today a fence is
  always the reference language;
- `since` / `experimental` maturity markers (complementing `deprecated`);
- `import` (§2) — the keyword is reserved.

---

## Appendix A: complete example

A condensed, self-consistent specification exercising most of the language. All
referenced types, errors, and events are declared.

```
reference lang TypeScript

bus MainBroker
channel orderEvents Envelope over MainBroker
event AddedToCart Item via orderEvents

struct Envelope
	topic string

const MAX_AMOUNT integer = 100

type ItemId string
	minLen 5
	maxLen 10
	startsWith ITM

type ItemAmount integer
	min 1
	max 999

struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift? bool = false

param itemId ItemId

error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum
error WriteError
	~ persistent storage rejected the write
error ConnectionError
	~ storage is unreachable

class ShoppingCart
	uses: none

	state contents Item[]
	readonly version integer

	invariants:
		#NoDuplicates no two items in contents share an id

	constructor(capacity integer)

	op add(item object) -> bool
		throws: TooMuch
		emits: AddedToCart
		requires:
			#ItemExists item.id exists in catalog
		steps:
			convert item to Item
			call .validateItemId(item.id)
			if contents contains item with id === item.id
				increase amount in cart
				if increased amount > MAX_AMOUNT -> throw TooMuch
			else
				contents push
				emit AddedToCart(item)
			call .tryToStore()
				on WriteError -> log to console
				on error -> TBD
		effects:
			~ alters user's cart contents, writes to db

	fn validateItemId(itemId) -> bool
		guarantees purity
		example:
			~ validateItemId('non-existent') -> false

	fn tryToStore() -> Result<bool, WriteError>
		throws: ConnectionError
		should:
			return result with error on failure
			throw ConnectionError when storage is unreachable
		effects:
			~ writes to db
```

## Appendix B: editorial notes

Faithfulness notes from the v0 → v1 edit, and questions left open on purpose.
None of these change the language — they mark spots where v0 was silent or
undecided.

1. **Enum separator asymmetry.** Multi-line string enums separate name and value
   with whitespace (`ready gotowe`); multi-line integer enums use `=`
   (`read = 1`). v1 documents both as-is; whether `=` should be uniformly
   optional is undecided.
2. **Severity of the missing `effects:`/`purity` diagnostic.** v0 says
   "error/warning" without choosing; v1 lists it under warnings with an explicit
   *severity TBD*.
3. **The kind catalog** (`class`/`api`/`component`/`executable`) is open by
   design; v0 suggests the invocation model as the criterion for closing it.
4. **v0 examples with undeclared types** (`EventEnvelope`, `Login`, `Password`,
   several error names) were legal only under v0's working-document disclaimer.
   Appendix A declares everything it references; the normative sections keep a
   few undeclared names in short snippets for brevity.
5. **`error` unification.** v0 briefly had separate `error`/`exception`
   declarations and merged them before v1; the merged model is normative (§6.1).
