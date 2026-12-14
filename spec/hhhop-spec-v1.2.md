# hhhop Language Specification

**Version 1.2** · edited from the working draft `first.hhhop` (v0, the cornerstone document)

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
20. [Hard requirements on the implementor](#20-hard-requirements-on-the-implementor)
21. [Implementation suggestions](#21-implementation-suggestions)
22. [Workflow: author and implementor](#22-workflow-author-and-implementor)
23. [What hhhop leaves out — and why](#23-what-hhhop-leaves-out--and-why)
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
  notation exists (prose markers, labels, placeholders (§3.6), contract
  sections).

A consequence used throughout this document: **where TypeScript has a settled
notation, hhhop takes it verbatim** (`|` unions, `?` optionality, `Map<K, V>`,
`extends`/`implements`/`satisfies`).

## 2. Documents and files

All `.hhhop` files in a directory **and its subdirectories** are read together and
treated as a single specification. No import statements are needed or currently
supported.

- The keyword `import` is **reserved** for a future version; do not use it as an
  identifier.
- This whole-directory model is provisional and may change.
- Declaration order carries no meaning: a name may be referenced before its
  declaration, in the same file or another — the corpus is read as a whole,
  and recursive references (§5.4) fall out of the same rule.
- The file is a meaningful unit in exactly three places: the `param`
  dictionary (§5.6) and `ref` notes (§5.7) resolve component → file → corpus,
  and a top-level `additions:` section (§20.1) covers only its own file.
  Everything else ignores file boundaries.

**The main file.** Directives that speak for the corpus as a whole —
`reference lang` (§4) and future corpus-wide directives — live together
in a single file, the corpus's **main file**. The main file is
designated by content, not by name: whichever file carries a corpus-wide
directive is the main file. Two files carrying such directives is an
**error**; within the main file, repeating a directive with the same
value is a permitted redundancy (as in §5.6), with a different value a
**contradiction**. A corpus whose files carry no directives simply has
no main file — every directive takes its default. A recommendation, not
a rule: name the main file `main.hhhop`, so a reader finds it without
searching. A top-level `additions:` section (§20.1) is deliberately
*not* a corpus-wide directive — it covers its own file wherever it
stands.

## 3. Lexical conventions

### 3.1 Blocks and indentation

Structure is expressed by indentation, as in the examples throughout this
document. A declaration owns the more-indented lines that follow it.

### 3.2 Comments

`//` starts a comment that runs to the end of the line.

A comment carries **no specification content** — for contract text the
language has prose (§3.3). Comments serve decoration (section separators) and
the author's notes about the work, never about the contract; a reader (or a
tool) may drop them without losing any of the spec's meaning.

Inside a prose line `//` is literal text, not a comment — `~ see
https://example.com/docs` keeps its URL. A comment can start only outside
prose.

### 3.3 Prose: `~`

A line of free prose inside a specification is marked with a leading tilde:

```
guarantees:
	~ if returns true, item id is valid and item with that id exists in catalog
```

The tilde is **optional** when the linter has no doubt the line is prose. Prose
may also appear inline where a condition is expected (see §13).

Prose may also **trail** a declaration line whose last element is a type
expression — a struct field (§5.4), a `state`/`prop` (§9), a `param`
entry (§5.6), a header's return type (§11.2), or the header's closing
parenthesis when the return type is omitted: the `~` ends the type
expression and the prose runs to the end of the line.

```
struct Commit
	expectedVersion Version? ~ omit to skip the version check
```

Type expressions of the reference language contain no `~`, so the first
`~` after the type is unambiguous; within the prose further `~` are
literal. Inside a header's parentheses `~` stays illegal — a parameter's
details go to the `params:` section (§12.13) or a note (§5.7). A prose
default (`= ~ …`, §11.2) already owns the rest of its line and cannot be
combined with trailing prose — use a note or `params:`.

**Inline prose and its end.** Where a condition (§13), a call argument
(a call step, §13; a scenario call, §12.5), or an `iterate over` or
`match` subject (§13) is expected, prose may stand in place of the element.
Such inline prose ends, whichever comes first:

- at a standalone `~` — one surrounded by whitespace — which closes
  the prose explicitly and the line continues as syntax:
  `iterate over ~ the .hhhop entries of corpus ~ as file in parallel`;
- in an argument position, at the first `,` or `)` that does not
  belong to it: parentheses opened within the prose are matched inside
  it, and a `,` or `)` they enclose stays literal; after the
  terminating `,` the next argument begins, after the terminating `)`
  the line continues as syntax — a scenario's `-> <expected>` tail
  (§12.5), an `on X` handler (§6.4);
- at the end of the line.

A `~` not surrounded by whitespace stays literal inside any prose.
Trailing prose (above) is unaffected: it owns the rest of its line,
and every further `~` in it is literal. Declaration headers are
likewise unaffected: inside a header's parentheses `~` stays illegal.

### 3.4 Reference-language fragments: fences

A fragment enclosed in triple backticks is a snippet in the reference language
(§4):

```
steps:
	~ check if item with itemId exists in catalog
	```id.startsWith('foo')```
```

Like prose (§3.3), a fence may also stand anywhere a condition is expected:
`if ```Date.now() < 122220000``` `.

**Multi-line form.** A fence may span several lines, Markdown-style: the
opening line's content starts with ``` and has no closing ``` later in the
same line; the closing ``` stands alone on its line. When in doubt, Markdown's
fenced-code-block rules decide. The single-line form stays as above.

Inside a multi-line fence **all lexical rules are suspended** — indentation is
not nesting, `//` is not a comment, `#X` is not a label, `~` is not prose,
`->` is not a continuation, an empty line is not a block boundary; everything
is literal content. The opening line's indentation is subtracted from every
content line (dedent); a line indented shallower than the opening still
belongs to the fence. An unclosed fence runs to the end of the file.

**Language tag.** In the multi-line form, a word right after the opening ```
names the language of **that** fragment — any word, as in Markdown:

````
	example:
		```sql
		SELECT id, amount
		FROM cart_items
		```
````

Without a tag the fragment is in the reference language (§4). The single-line
form takes no tag — a word after the backticks would be ambiguous with
content.

### 3.5 Labels: `#Name`

`#Name` attaches a label to a line — typically to a requirement or an invariant,
so it can be referenced elsewhere:

```
requires:
	#ItemExists item.id exists in catalog
```

A label may appear anywhere in the line, including mid-text. Elsewhere the
labeled line is referenced with `SEE.<name>` (`SEE.ItemExists`), a marker in
the `REF`/`NT` style (§3.6). Defining the same label twice in the corpus is
an error, as is a `SEE` reference to a label that is never defined.

### 3.6 Placeholders: `TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`

A placeholder formally marks a detail that the spec deliberately leaves open.
Tooling must not report a placeholder as an error: it is intentional, visible
incompleteness rather than a mistake. The placeholders differ in *who owns the
open decision* and how much freedom comes with it:

| Placeholder | Reads as | Meaning |
|---|---|---|
| `TBD` | to be decided | no decision yet; the **author** will make it |
| `IMPL` | implementor decides | the decision is delegated to the **implementor**, and the author wants to know what was chosen |
| `IDC` | I don't care | delegated to the **implementor**; the author does not need to hear about the choice |
| `IDK` | I don't know | the author is **unable** to decide; to be settled together (§22) |
| `PICK` | pick one of the existing | delegated to the **implementor**, but constrained to what the spec or project already provides — nothing new is introduced |
| `REF.<name>` | see the note | an indirection, not an open decision: the detail **is** specified, but lives in a `ref <name>` note (§5.7) where there is room for long prose or code |
| `NT.<name>` | note attached | like `REF`, but additive: it **replaces nothing** — it stands next to an existing element and attaches the `ref <name>` note (§5.7) to it |

Every placeholder except `NT` is positional and may stand in place of **any**
element of the language — a type, a parameter, a step, a section's content,
a whole member. Its meaning is exactly as wide as what it replaces: placed
where a return type would go it means "return type unknown", not "this whole
operation is unspecified"; placed where a member would go it means the whole
member. `NT` is the opposite: it occupies no position, it annotates the
element it stands next to:

```
op remove(item Item) -> TBD
op archive(TBD) -> void        // parameters unknown
	steps:
		IMPL                      // body left to the implementor
op sortBy(order Ordering NT.sorting) -> Item[]
```

**Prefer a declaration over an inline placeholder** when the language has a
declaration for the kind of the open decision: a delegated type is
`type UserData IMPL`, a delegated value `const RETRIES integer = IMPL` — the
name enters the spec's namespaces with the usual reference checking, and the
declaration is the one place to state requirements (constraint lines, §5.1,
prose included). Inline placeholders remain for positions without a
declaration, and for one-offs.

A placeholder-typed declaration is **nominal and opaque**: `type A IMPL` and
`type B IMPL` are two separate decisions even if the implementor picks the
same shape, and the spec cannot address its members formally — prose only.
In an `api` operation a placeholder type is not an error; the §8.1
restriction transfers onto the decision (the chosen shape must be
serializable). Placeholders compose with unions (`type R IMPL | null` —
part of the shape is delegated), and a trailing placeholder line inside a
`struct` means "further fields, the decision's owner decides" — an open
struct.

The marker words — `TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`, and
`SEE` (§3.5) — are **reserved**: declaring one as an identifier (a type, an
error, a member, a parameter, a label…) is an error.

How each placeholder behaves in the project phase is described in §22.

## 4. The reference language

```
reference lang TypeScript
```

The `reference lang` directive (default when omitted: **TypeScript**) selects the
vocabulary of types and type notation used by the specification. With the default
in effect, all TypeScript types are available: `Map<K, V>`, `Array<T>`,
`Record<K, V>`, literal types such as `true`, and so on.

`reference lang` also selects the default language of fence fragments (§3.4).
As a corpus-wide directive, `reference lang` lives in the corpus's main
file (§2).

**Python as the reference language.** `reference lang Python` lets a
corpus be written in Python's type vocabulary and notation. Each
spelling below is another way to write the common form beside it: the
two mean the same and may be mixed, and tooling reads both into one
model.

| Python | Common form |
|---|---|
| `None` | `void` |
| `int`, `str` | `integer`, `string` |
| `float`, `bool`, `bytes` | the same words |
| `datetime`, `timedelta` | `instant`, `duration` |
| `list[T]` | `T[]` |
| `T \| None` | `T?` (§5.8) |
| `dict[K, V]` | `Dict<K, V>` |
| `Callable[[A, B], R]` | `fn(A, B) -> R` |
| `set[T]`, `tuple[A, B]`, `Any`, `Never` | Python's own; no common form |

Generics take brackets throughout: an instance (`Page[Item]`) and the
type parameters a declaration binds (§5.10) — `struct Page[T]`,
`op map[T, U](…)`. `A | B | None` is the optional of the union `A | B`.
Under any other reference language these spellings mean nothing
special: `list[Item]` is not a type expression there, and `None` is an
undeclared name.

The same directive admits five of Python's words where hhhop has one of
its own. Each stands for exactly the hhhop word beside it, and hhhop's
word stays valid:

| Python | hhhop | Where |
|---|---|---|
| `raise X` | `throw X` | a step (§6.2, §13) |
| `raises:` | `throws:` | a section (§6.2) |
| `-> async T` | `-> deferred T` | a return type (§14) |
| `for <x> in <xs>` | `iterate over <xs> as <x>` | a step (§13); `in parallel` follows as usual |
| `True`, `False` | `true`, `false` | a literal |

Nothing else of the language changes its spelling: declarators, section
names and the remaining step phrases are hhhop's under every reference
language. A corpus is easier to read when it keeps to one spelling of
each pair.

A `reference lang` value tooling has no vocabulary for is a **warning**
(§18); the default vocabulary then applies.

**Common types.** Regardless of the reference language, the following are always
valid: `bool`, `integer`, `float`, `string`, `bytes`, `instant`,
`duration`, `void`, `Array<T>`, `T[]`, `fn() -> void` (function types,
written with `->`). `bytes` is a finite sequence of octets — binary data
that is not text.

**Time.** `instant` is a point in time and `duration` a span of it.
Neither carries a unit, an epoch or a time zone: how they are represented
is the implementor's decision (§21.1), with at least millisecond
precision. A `duration` literal is a number followed by its unit — `ms`,
`s`, `min` or `h` — and stands wherever a value does: a default (§11.2),
a constant (§5.5), a step.

```
const REQUEST_TIMEOUT duration = 30s

	fn schedule(delay duration = 100ms) -> void
```

An `instant` has no literal form: a concrete one is written in prose or
a fence (`~ the moment the request arrived`).

**The spec-level map: `Dict<K, V>`.** `Dict<K, V>` is a common type as
well: a finite mapping from keys to values whose key equality is
**structural** — two keys are the same key when their values are equal,
field by field, not when they are the same object. It exists because the
reference language has nothing to borrow here: TypeScript's `Record`
confines keys to `string | number | symbol`, and `Map` compares keys by
reference. Use `Dict` whenever the key is a struct or other compound
value (`Dict<DatasetPointer, SearchResult>`); how a target renders it is
the implementor's decision (§21.1). `Map` and `Record` keep their
TypeScript meaning; a `Record` whose key type the reference language
would reject, or a `Map` keyed by a compound type, is a linter
**warning** pointing to `Dict` (§18).

**Function types are greedy.** Everything after a function type's `->` up to
the end of the type expression is its return type: `fn() -> A | B` is a
function returning the union, `fn() -> Item[]` a function returning an
array — a trailing `[]`, `?`, or `|` never applies to the function type
itself. To speak about a collection *of* functions, use the generic form:
`Array<fn(ZodSchema) -> void>`.

## 5. Types

Type names start with a **capital letter**; parameter and property names start
with a lowercase one (constants stay SCREAMING_CASE, §5.5). This is normative —
a bare word's case immediately tells type from name, for the reader and for
tooling alike.

Past its first letter a lowercase name is letters, digits and
underscores, so `itemId` and `item_id` are both names; which style a
corpus uses is its own choice, best made once. A type name has no
underscore.

**The rule binds the names the corpus declares** — those of a `type`,
`struct`, `enum`, `variant`, `error`, `term`, and of a component — not the ones it
borrows. The common types of §4 (`bool`, `integer`, `float`, `string`,
`bytes`, `instant`, `duration`, `void`) and every type the reference language brings with it (`object`,
`never`, literal types such as `true`, and their kin) keep the spelling
they have there, lowercase included; so do the type constructor `fn` (§4)
and the return type `self` (§5.9). For tooling the test is therefore the
catalog, not the case: a lowercase word in a type position is a type when
§4 accounts for it, and a name otherwise.

A recommendation, not a rule: name array-typed fields
and parameters in the plural (`items Item[]`, `lines LogicalLine[]`) —
English irregulars (`children`, `data`) are why no tool will ever enforce it.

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

The known constraints:

| Base | Constraints |
|---|---|
| `string` | `minLen`, `maxLen`, `length N`, `startsWith`, `endsWith`, `contains`, `nonEmpty`, `oneOf a, b, c`, `format <name>` (e.g. `email`, `url`, `uuid`, `iso8601` — any word, like a fence tag), `trimmed`, `lowercase`, `uppercase`, `regexp` |
| numbers | `min`, `max`, `exclusiveMin`, `exclusiveMax`, `integer` (for a `float` base), `positive`, `nonNegative`, `multipleOf`, `precision` |
| `T[]` | `minItems`, `maxItems`, `nonEmpty`, `unique` |

Arguments are comma-separated words; a `regexp` is written bare, without
quotes, and matches anywhere in the value — anchor with `^` and `$` when the
pattern is meant to cover the **whole** value (the `ItemId` example splits its
rules across several lines purely for illustration). A constraint the
catalog does not name is expressed as prose — a `~` line among the
constraints (`~ divisible by the tenant's page size`) — which tooling
cannot check but the implementor must honor.

**Bit-width limits.** On an `integer` base, `min` and `max` also accept a
width in place of a number: `i64` stands for a signed 64-bit integer,
`u32` for an unsigned 32-bit one. Under `max` the word means the largest
value that width holds (2^63 − 1, 2^32 − 1), under `min` the smallest
(−2^63, 0):

```
type MessageId integer
	min 0
	max u64
```

**`secret`.** One constraint stands outside the table: it speaks about
handling rather than about valid values, and applies to any base.
A `secret` value must never surface where nobody sent it — a log line
(§12.11), an error message, a trace, a debug rendering — whether on its
own or inside a larger value. It does not stop the value from travelling
where the contract sends it: a parameter, a returned field, an event
payload carry it as written. How a target enforces this is the
implementor's decision (§21.1).

```
type ApiKey string
	secret

struct ProviderConfig
	name string
	password string
		secret
```

Where a constraint line has no place to stand — a `state`, a return
type — name the type and use the name.

**Any base is legal.** The base of a `type` declaration is not limited to the
bases the table names: any type of the reference language may stand there —
a function type (`type ParseArgFn fn(string, ItemId) -> bool`), a union
(§5.2), a generic instance. The constraint catalog applies only to the bases
the table lists; under any other base a constraint line — `secret`
aside — is prose (`~`): a requirement the implementor must honor and
tooling cannot check, exactly like an unnamed constraint above.

### 5.2 Union types

The type system supports unions with `|` anywhere a type name may be used:

```
type Identifier integer | string
```

A union says which types a value may have; it promises nothing about
telling them apart at runtime. Where the consumer must branch on which
alternative it received, declare a `variant` (§5.12).

### 5.3 Enumerations: `enum`

An `enum` declares its base type and a closed set of named members. Member
names must be unique within the enum — a repeated name is an **error**;
repeated *values* are legal. The base type is `string` or `integer` —
nothing else.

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

**Integer enums** follow the same rule as string enums — the first word is the
member name, what follows is the value:

```
enum Flag integer
	read 1
	write 2
	append 4
	delete 8

enum SecondaryFlag integer allowed = 1, denied = 2, unknown = 4
```

### 5.4 Structures: `struct`

`struct` declares a record of typed fields; a repeated field name is an
**error**. A `?` after the field's type marks
the field optional (§5.8). A default value implies optionality, as in
parameters (§11.2) — an explicit `?` next to a default is redundant but
legal:

```
struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift bool?
	addDecorativeRibbon bool = false
```

Optionality is abstract — "the value may be absent". How an implementation
renders it (`undefined`, `null`, `Option`, `Maybe`) is the target language's
business.

**Constraint lines.** A field may own indented constraint lines, exactly
as a `type` declaration does (§5.1) — the field's type then reads as that
base plus the constraints, an anonymous constrained type:

```
struct Grade
	score integer
		min 0
		max 100
```

The §5.1 catalog and its rules apply unchanged: an unnamed constraint is
prose, a base outside the table makes every constraint line but `secret`
prose, and on
an optional field (`?`, §5.8) the constraints bind the value when it is
present. A constraint block that recurs across fields is a signal to name
the type (§5.1).

Types may be recursive: a type may reference itself, directly or through
another type (`struct Block` with a field `children Block[]`).

### 5.5 Constants: `const`

```
const MAX_AMOUNT integer = 100
```

A compound value (array, object) is written as **JSON** — inline after `=`
for one-liners, or as the `const` block's indented children for longer
values:

```
const SECTION_KEYWORDS string[] = ["requires", "guarantees", "steps"]

const DEFAULT_CONFIG Config
	{
		"retries": 3,
		"timeoutMs": 5000
	}
```

Scalars keep the plain forms above (`= 100`, `= 'abc'`). JSON is the one
deliberate departure from "no special characters": it buys validation against
the declared type for free (`string[]` ↔ an array of strings, a `struct` ↔ an
object with its fields, an enum member ↔ its name as a string).
A value that does not parse, does not match the declared type, or violates
its constraints (§5.1) is an **error** — a constant's value is fully known,
so everything about it is checkable.

### 5.6 The parameter dictionary: `param`

`param` declares a module-level dictionary entry binding a parameter name to a
type. Operations may then use the bare name and omit the type, which also keeps
parameter naming consistent across the spec:

```
param itemAmount ItemAmount
param itemId ItemId

	fn checkIfInCart(itemId) -> bool    // type inferred from the param dictionary
```

A `param` may also be declared **inside a component** (of any kind, §8) — the
entry is then local to that component. Dictionary entries live in their own
namespace (a `param` name never collides with types or members) and resolve
through three scopes, most local first:

1. the **component's** dictionary;
2. the **file's** top-level entries — a file-level entry shadows other files;
3. the **corpus** (§2): all top-level entries of the other files. Exactly one
   entry for the name → it is used; several entries with **different types**
   → the use is an error ("ambiguous — declare it in this file"). Identical
   entries in several files (`param file FilePath`) are a permitted
   redundancy — neither an error nor a warning.

A `param` entry may own constraint lines, like a `type` declaration
(§5.1) and a struct field (§5.4): `param score integer` with `min 0`
beneath binds the name to an anonymous constrained type, and every
operation using the name in form 2 (§11.2) inherits the constraints. An
operation may further detail any parameter — including an inline-typed
one — in its `params:` section (§12.13).

### 5.7 Notes: `ref`

`ref <name>` declares a note: a named block of arbitrary prose and fences.
Its purpose is to receive the content that `REF.<name>` or `NT.<name>` (§3.6)
points to — the marker sits where space is tight (a parameter type, a return
type, a step), the note holds the full story. `REF` stands *in place of* the
element it describes; `NT` stands *next to* an element that is already there:

```
	op sort(items Item[], order REF.sorting) -> Item[]

ref sorting
	~ comparator semantics: orders first by span start, then by span length;
	~ stable for equal keys; see the reference fragment:
	```(a, b) => a.start - b.start || a.length - b.length```
```

Scope follows the parameter dictionary (§5.6): declared top-level, a note is
visible corpus-wide (§2); declared inside a component, it is local to that
component.

### 5.8 Optional values: `?`

A `?` after any type marks the value as optional: "there may be no value —
and that is not an error" (the third outcome, next to a value and a failure,
§6.3). It is allowed wherever a type appears — a return type, a `state`/`prop`,
a parameter, a struct field, a generic argument:

```
	fn parseMember(line LogicalLine) -> MemberHeader?
	state phase BlinkPhase?
```

`?` reads as a postfix on what it directly follows: `Item?[]` is an array of
optional items, `Item[]?` an optional array. Like struct-field optionality
(§5.4), the concept is abstract — do not spell `| null` or `| undefined` in
types; how absence is rendered is the implementor's decision (§21.1).

### 5.9 The `Self` type

`Self` denotes the type of the component it appears in. Inside a `pattern`
(§8) it reads as the **follower**: a role written with `Self` speaks about
whichever component follows the pattern. A role's declaration is
illustrative and is never compared with the follower's, so nothing is
checked through it — `Self` there only lets the pattern name the follower
without knowing it:

```
	op clone() -> Self
```

**Returning the receiver: `-> self`.** Lowercase `self` as the return type
declares that the operation returns **the very object it was invoked on** —
the fluent-interface contract (TypeScript's `option(): this`, transliterated
onto the word hhhop already uses for the receiver, §13):

```
	op default(value, description string?) -> self
```

Identity implies liveness, so combining it with `view` is a
**contradiction**; `-> deferred self` is legal (the receiver arrives later).
`self` stands only as the whole return type — never in a union: like
`never` (§11.1) it is a contract statement, not type algebra, and an
operation that may return the receiver *or something else* promises
nothing a fluent chain could rely on. Under
inheritance it behaves like TypeScript's `this`-type: in an extending
component the chain keeps the most derived type. An `api` op cannot
return `self` (§8.1 — the receiver does not survive serialization). The
contrast with `Self` above: `clone() -> Self` promises a fresh object of
this type; `-> view Self` a live view of *some* object of this type; when
that object is the receiver, say so with `-> self`.

### 5.10 Type parameters

A `type`, `struct` or `variant` declaration, and an `op`/`fn`/`hlpr` header, may bind
**type parameters**: capitalized names in `<>` directly after the declared
name.

```
type Result<T> { ok: true; value: T } | { ok: false; error: CannonError }

	op map<T, U>(r Result<T>, f fn(T) -> U) -> Result<U>
	op flatten<T>(r Result<Result<T>>) -> Result<T>
```

Binding a name is all this buys. Within the declaration's scope — the
header and constraint lines or fields of a `type`/`struct`, the cases of a
`variant`, the whole member for an `op`/`fn`/`hlpr` (header, sections,
steps) — the parameter
counts as a declared type (§18); outside it, the usual undeclared-name
error applies. Two members binding the same letter bind two unrelated
parameters. There is no constraint syntax (`T extends …` is reserved,
§19 — state bounds in prose) and no inference rules of hhhop's own: how
instantiation behaves is the reference language's business (§4), and an
argument at a use site is an ordinary type expression — `Result<Item>`,
`Result<Result<T>>`, the reference language's special types
(`Result<never>`) verbatim.

A type parameter shadows a corpus type of the same name for its scope —
legal, but a linter warning, so short corpus type names stay findable.
`Self` (§5.9) and the marker words (§3.6) cannot be bound as parameters:
the marker words are reserved identifiers everywhere (§3.6), and `Self`
already has a fixed meaning in every component — shadowing it inside a
header would betray the one word a reader never checks.
Components are not parametric in v1 (`class Cache<T>` is out of scope; a
parametric `type` for the payload is the workaround).

### 5.11 Domain terms: `term`

`term <word>` declares a domain term: a word of the project's language
whose definition the corpus states once.

```
term basket, baskets
	~ the items a user intends to buy, held per session; the single
	~ source of truth for cart contents
```

The header names the term and, after commas, its other written forms —
inflections, plurals, spelling variants. In prose anywhere in the
term's scope, a word equal to the term's name or one of its forms —
compared case-insensitively — **refers to the term**: a reader and
tooling may follow the word to the definition, and a compiled view
appends the definitions of the terms a document uses. The binding is
documentation, not obligation: prose that uses the word differently is
not an error, and no diagnostic polices word use. Scope follows the
parameter dictionary (§5.6): declared top-level, corpus-wide; declared
inside a component, local to it. Unlike a `ref` note (§5.7), which
attaches where its `REF.`/`NT.` marker stands, a term binds by the bare
word alone. Declaring the same word — name or form — for two terms in
one scope is an **error**: a word cannot mean two things at once.

### 5.12 Closed alternatives: `variant`

A `variant` declares a value that is **exactly one of a closed set of
named cases**, each with a payload of its own or none:

```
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

This is what separates a variant from a union (§5.2). `TextBlock | ToolUse`
says which types a value may have and nothing about telling them apart;
a variant promises that **which case a value is can always be asked at
runtime**. How — a tag field, a native sum type, a type test — is the
implementor's decision (§21.1), so the spec never spells a discriminator
field. An `enum` (§5.3) is the neighbouring construct: named members
with a value each and no payload.

**Branching: `match`.** A body branches on the case with `match` (§13):

```
		steps:
			match block
				case text as t -> call .renderText(t)
				case toolUse as use
					call Tools.run(use)
				else -> ~ skip the block
```

Each `case <name>` line takes a single-line action after `->` or an
indented body, like `if` (§13); `as <x>` is optional and names the
payload for that body. `else` stands for every case not named. Because
the set is closed, a `match` must cover it: one that neither names every
case nor ends in `else` is an **error**, and so is a `case` naming
something the variant does not declare, or `as <x>` on a case without a
payload. The same step branches on an `enum` — the lines name members,
and there is nothing to bind.

**On an `api`.** A variant crosses the boundary (§8.1) when every payload
does. How the case is marked in the serialized form is the implementor's
decision — state it in prose when the other side is not built from the
same spec.

## 6. Errors

### 6.1 Declaration: `error`

Every error that can be returned with `on fail` **and** every exception that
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
operation and returned with `on fail` in another. Which mechanism an
operation uses is part of *that operation's* contract, visible in its signature
and sections (§6.2, §6.3).

### 6.2 Thrown exceptions: `throws:` and `throw`

An operation that may throw declares it in either of two ways:

- `throws: X` — the operation may throw `X`; *where* it is raised is left to
  the implementor;
- `throw X` inside the body (`steps:`/`must:`/`should:`) — marks the exact point at
  which `X` must be raised.

**What "thrown" means.** `throw` and `throws:` name a contract, not a
language feature: the error travels **outside the returned value** and
**propagates by default** — a caller that does not handle it passes it
on: an `fn` or `hlpr` without writing anything, an `op` by declaring it
(the inherited exceptions below). How the
target carries that is the implementor's decision (§21.1): native
exceptions where the language has them, and where it has none, the error
channel the language gives an operation, passed up at each call.
Aborting the program — `panic` and its kin — is not a rendering of
`throw`: a thrown error is one a caller can catch with `on X` (§6.4).

For the caller both forms answer the same question — can the operation throw
`X` — but they differ in what they say about the place: `throws:` leaves it
open, `throw` fixes it. The operation's full exception list is the union of
its `throws:` section and the `throw` phrases in its body. Marking points in
the body never claims that the marked points are all of them, so a `throws:`
entry naming an error the body also throws is **not** redundant: it keeps the
open form on record, and survives the later removal of any single `throw`.
Either form alone suffices, both together are equally correct, and no
diagnostic attaches to the pairing:

```
	op add(item object) -> bool
		steps:
			if increased amount > 999 -> throw TooMuch
```

```
	op add(item object) -> bool
		throws: TooMuch
		steps:
			if increased amount > 999 -> throw TooMuch
```

The first says `TooMuch` is raised at that point. The second adds that it may
also be raised at points the spec does not fix.

This pairing is a pattern of the language, not a local rule: one declaration
states the **open form** (a section, or a header clause like `on fail`), the
other fixes the **concrete point or handling** (a body phrase, or a member
like `when`), the effective list is the union of the two, and naming the
same thing in both forms is legal and draws no diagnostic — the concrete
form never claims to exhaust the places, so the open entry stays on record.
The same rule governs
`on fail`/`fail with` (§6.3), `uses:`/`call` (§8.2), `emits:`/`emit`
(§12.7), `states:`/`transition to` (§16), and `listens:`/`when` (§17);
each site states only what differs from it.

**Inherited exceptions.** An `fn` or `hlpr` also propagates, without declaring
them, the exceptions of every `call` target in its body, minus those caught
at that call with `on X` / `on error` (§6.4) — computed transitively; for
call cycles, as the fixed point. Its **effective** exception list is the
union of the two declared forms above and these inherited ones.

An `op` does not inherit silently: its declared list must cover every
exception it lets escape (§20). Returned errors (`on fail`, §6.3) never
propagate on their own — passing one on always takes an explicit
`fail with X`.

### 6.3 Returned errors: `on fail`

The phrase `on fail` after the return type lists the errors the operation may
**return** (as opposed to throw); several errors form a union with `|`. In the
header `on fail` comes after the return type, and only a `follows <role>`
claim (§15.4) may come after it: `-> deferred view T on fail X`.

```
	fn tryToStore() -> bool on fail WriteError | OtherError
		should:
			return result with error on failure
			throw ConnectionError when can't connect to cart db
```

`bool on fail WriteError` is **not** the union `bool | WriteError`: it is a
**result** — exactly one of a success carrying the value or a failure
carrying the error, and the two sides are distinguishable at runtime. The
notation replaces v0's `Result<T, E>`; the suggested implementation mapping
is in §21.1.

`on fail X`/`fail with X` pair by the §6.2 rule in an `fn` or `hlpr` — the
effective result type is computed from their union. An `op` is stricter,
and the difference is one of **requirement**, not of redundancy: every
error it can return must appear in its `on fail` header (§20), so there
the header entry is obligatory and the body phrase only pinpoints the place.

An operation may combine both mechanisms, as above: transport-level failures
thrown, domain-level failures returned.

**In a language with one error channel** — Go's `error` return, Rust's
`Result` — both mechanisms may end up in the same place. The distinction
is then kept by the spec, not by the runtime: the callee's contract says
of every error whether it is thrown or returned, so the calling code
knows without asking. What the implementation owes is the behaviour:
every declared error stays distinguishable from every other, so that an
`on X` handler (§6.4) can pick it out; a thrown error passes up through a
caller that does not handle it; a returned error leaves the caller only
through a `fail with` (§6.2). Whether the two classes are also kept
apart in the types — a nested result, one error type with two groups —
is the implementor's decision (§21.1).

### 6.4 Handling callee errors: `on`

When a called function declares thrown exceptions or returned errors, the caller
may (or must, where the contract demands it) describe per-error handling with
`on`:

```
		steps:
			call .tryToStore()
				on WriteError -> log to console
				on OtherError -> log to console
				on ConnectionError -> fail with ExtraError
				on error -> TBD
```

`on error` is the catch-all. `fail with X` means "return error `X` as the
operation's failure outcome" (§6.3).

**A returned error without a handler.** A thrown exception the caller
does not handle passes up (§6.2); a returned error cannot (§6.3). A
`call` with no handler for an error its callee may return therefore
leaves that case **open**: it reads as if `on X -> IMPL` stood there
(§3.6) — the implementor decides what happens and reports the choice.
The choice stays within the standing rules: the error is not handed to
the caller's own caller (§6.3), and an `op` lets no undeclared exception
escape (§20). An author who means the error to be ignored writes that
down — `on WriteError -> ignore` — and in the linter's strict mode a
`call` that leaves a returned error without a handler is a **warning**.

**Identity mapping: `on * -> fail with *`.** When handling is a pure 1:1
translation — every error the callee may throw or return becomes the
caller's returned error of the same name — the ladder collapses into one
line:

```
		steps:
			call .tryToStore()
				on ConnectionError -> fail with ExtraError
				on * -> fail with *
```

`on *` covers every error of the callee — thrown or returned — not caught
by an explicit `on X` at the same call; explicit lines take precedence.
It differs from `on error`: the catch-all gives all errors one shared
handling, while `on *` translates each error separately, preserving its
identity. For the inherited-exception rule (§6.2) `on *` counts as
catching everything it covers — the exceptions leave as returned errors
instead — and a returned error it covers is handled, not left open.
The shorthand loosens nothing in §6.3/§20: it only replaces the body
ladder — an `op` still lists every error it can return in its `on fail`
header.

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

The two prepositions are deliberately different: `over` layers a channel on
infrastructure, `via` routes an event through a channel — mixing them up
should read as wrong.

A channel may carry a **`delivery:`** section stating what an emission
failure means to the emitter:

```
channel orderEvents EventEnvelope over RabbitInstance1
	delivery: best-effort
		~ a publish failure is logged and never fails the emitting operation
```

One value exists today: `best-effort` — an `emit` on this channel never
throws, never fails, and never blocks the emitting operation; a failed
publish is at most logged, and a listener (§17) may therefore miss
events — a subscriber that cannot afford to must reconcile through other
means, stated in prose. Without the section, delivery is unspecified and
prose carries the contract, as anywhere. The value catalog is open the
way §5.1 constraint names are; `guaranteed` is deliberately not defined
in v1 (§19).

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
| `service` | a long-lived, single-responsibility instance called in-process by other components (e.g. wired via DI) |
| `utility` | a container of pure, stateless functions — no instance; see below |
| `external` | a module from outside the project (an npm package, …) — opaque by design; see below |
| `interface` | a contract other components implement, described from the outside only — no implementation of its own; see §15.3 |
| `pattern` | a named design shape — never instantiated, absent from the dependency graph; states what to expect of a component that adopts it with `follows` (§15.1, §15.4) |
| `app` | the application being written, as a whole — the root of the dependency graph; at most one per corpus; see below |

Throughout this document, **component** means a declaration of *any* kind
from this table — a rule stated for components applies to every kind
alike, unless it names a specific kind.

**`utility`** members are implicitly pure: every `op`/`fn`/`hlpr` behaves as
if it declared `guarantees purity` — writing it out is redundant, and an
`effects:` section, an `emits:` section, or a body `emit` in a `utility`
member is a **contradiction** (§12.3).

A `utility` has **no instance and no state**, so every construct that
presupposes either is a **contradiction** in it: the property declarators
`state`, `prop`, `readonly`, `tool` and `part` (§9), the lifecycle members
`init` and `deinit` (§10), a `kept` parameter (§11.2), and the
component-level sections that speak of a life between calls —
`invariants:` (§12.8), `protocol:` (§12.10), `concurrency:` (§12.16),
`states:` (§16), and `listens:`/`when` (§17). What remains is what a
container of functions needs:
`op`/`fn`/`hlpr` members, the contract sections of §12, and `uses:` (§8.2) —
a pure function may still call another.

Directly under the component header, prose is welcome as the component's
**description**. Describe the component's task and purpose in at most four
sentences — and remember it is prose (§3.3) that carries this content, not a
comment after the name (§3.2):

```
class ShoppingCart
	~ Holds the items a user intends to buy and enforces the cart limits.
	~ The single source of truth for cart contents within a session.
```

**Split across files: `continued`.** A large component may spread its
body over several files. One declaration is the **head** — an ordinary
header carrying everything declared once: the description, the
relations (§15.1), `visibility:` (§12.12), `protocol:` (§12.10),
`stage:` (§12.14), `concurrency:` (§12.16). Every other fragment repeats
the header with `continued` after the name:

```
class Liber continued
	op compactStorage() -> void
```

The kinds must match, and the fragments form one component: members
sum, and a name collision between fragments is the §9.2 error it would
be in one file; component-level list sections (`uses:`, `emits:`,
`listens:`, `invariants:`) concatenate as repeated sections do (§12);
the component scope — a local `param` dictionary (§5.6), local `ref`
notes (§5.7), local terms (§5.11) — covers all fragments, wherever
declared. What the head declares once a continuation may not repeat —
doing so is an **error**. A repeated header *without* `continued` stays
what it is today: a duplicate declaration, an error — the marker is
what distinguishes a deliberate continuation from an accidental name
clash. A `continued` fragment whose head does not exist is an **error**
too.

**`external`** must be declared — the corpus then carries an explicit list of
outside dependencies. Its members are optional and partial: declare only what
the project actually uses. Its exceptions are unknown, so `on error` on its
calls is allowed but never required.

**`stdlib`** is the one component that needs **no declaration at all**: the
target environment's standard library. `call stdlib.foo()` is always legal;
what exists in it is defined by the reference language (§4). Like `external`,
its exceptions are unknown. Tooling should collect `stdlib` calls as the
spec's assumptions about the environment.

Together these form a scale of sources: project components (full, checkable
contract) → `stdlib` (the environment; opaque today, may gain library specs)
→ `external` (opaque by design).

**`pattern`** names a familiar design shape — or the one way a project has
agreed to realize it. It is documentation for two readers: the author of a
component that adopts it with `follows` learns what to build and how, and
the user of that component learns what to expect of it. Each member of a
pattern is a **role**: the follower must declare a member that fulfills the
intent stated in the role's prose. The role's shape is illustrative — its
name, its kind, its type, and for an operation its parameters and return
type; the follower's member may differ in all of them. Nothing is
inherited: the follower declares its members in full, and its own
declarations remain its only contract.

A pattern says as much as its author chooses, about the outside and the
inside alike. Operations say what a follower offers; a `state`, a `tool` or
an `fn` says how it is built, and every follower owes that member too.
Under a role, prose states the intent and `should:` (§12.4) carries hints
on how to fulfill it. `steps:` and `must:` are not allowed there — they
would dictate the implementation line by line, and that remains the
follower's own.

A member of a follower claims a role in one of two ways: by having the
role's name, or by ending its declaration with `follows <role>` (§15.4). An
explicit `follows` takes precedence over the name. Several members may
claim the same role. A role claimed by no member is a **warning** in the
linter's strict mode.

```
pattern Collection
	~ Holds elements of one kind.
	op add<T>(element T) -> void
		~ puts an element into the collection
	op remove<T>(element T) -> void
		~ takes an element out
	op find<T>(key string) -> T?
		~ returns the matching element, if any
	op all<T>() -> T[]
		~ returns the elements

class ShoppingCart follows Collection
	op add(item Item, amount ItemAmount = 1) -> bool    // claims add by name
	op remove(id ItemId) -> void                        // claims remove by name
	op lookup(id ItemId) -> Item? follows find          // renamed, explicit
	op all() -> view Item[]                             // claims all by name

pattern Singleton
	~ exactly one instance exists per process; clients cannot create one
	~ themselves
	state instance Self?
		~ holds the one instance once it exists
	op getInstance() -> Self
		~ gives access to the one instance

class Config follows Singleton
	state current Config? follows instance
	op get() -> view Config follows getInstance
```

Patterns live in the corpus like everything else (§2) — a `patterns.hhhop`
file is a natural home; `follows` naming an undeclared pattern is the usual
undeclared-name error. `follows` is also the **only** relation a pattern
enters: naming one in `uses:`, as a `call`/`use` target, or after
`extends`/`implements`/`satisfies` is an error — a pattern is documentation,
not a component to depend on.

A pattern and an `interface` (§15.3) answer different questions. An
interface describes a component from the outside only: it fixes exact names
and signatures, conformance to it is checked, and how the inside is built
is of no concern to it. A pattern looks inside as well: it hints at what a
follower does and how it is built. It fixes no shape, and shape is never
checked — whether a claiming member really fulfills its role is judged by
the reader, like any binding `~` line.

**`app`** denotes the application under specification as a whole — the
product the corpus (§2) describes. At most one `app` per corpus; a second
declaration is an error. It is the root of the dependency graph: `app` may
depend on project components (`uses:`, `call`, `use`), but nothing depends
on it — `app` in a `uses:` section, as a `call`/`use` target, or after
`extends`/`implements`/`satisfies` is an error, the mirror image of the
`pattern` rule. Its `op`s are the application's outward capabilities;
prose and delegation (`use X`, `call X.m()`) are their natural body.

`app` is also the natural home for **environment events**: signals
(`SIGINT`, `SIGUSR1`), process lifecycle, and their kin arrive on an
implicit environment channel that — like `stdlib` — needs no `bus`,
`channel`, or `event` declaration. They are handled with ordinary `when`
members (§17); their payload is whatever the environment delivers —
describe it in prose. Such handlers are legal **only in `app`**; tooling
should collect them, alongside `stdlib` calls, as the spec's assumptions
about the environment.

The catalog of kinds is not yet closed, but it is meant to be *defined*, not
arbitrary; the criterion for adding a kind is its invocation model and the
source it comes from.

### 8.1 Restrictions on `api`

Operations exposed on an `api` cross the boundary between environments, which
imposes hard restrictions:

- **Serializable parameter and return types only.** A value crosses the
  boundary as data (e.g. JSON), never as a native object. Primitives
  (`bytes`, `instant` and `duration` among them, encoded as the format requires),
  enums, declared structs and variants (§5.12), and arrays of these are legal — a struct here
  describes the **serialized shape**, not an object with behavior;
  function types and anything carrying behavior or identity are not.
  The declared type does not relieve the implementor of anything: the
  wire carries untyped data, so incoming values must still be converted —
  and therefore validated — against the declared type (see `convert` in
  §13).
- **No `throw` / `throws:`.** An exception cannot travel across a runtime
  boundary. Exceptions arriving from the operation's `call`s must therefore
  all be caught (`on X` / `on error` / `on *`, §6.4). When the mapping is
  1:1, `on * -> fail with *` (§6.4) collapses the per-exception ladder.
- **No `deferred`.** A promise (or its equivalent) does not survive the
  environment boundary; asynchrony of the transport is not part of the
  operation's contract (§14). `stream` (§11.6) is not affected: an `api`
  op may return `-> stream T`, never `-> deferred stream T`.
- **No `view`.** A live view of component state does not survive
  serialization; an `api` result is inherently a snapshot the caller owns
  (§11.4).
- **No `-> self`.** The receiver is an identity, and identity does not
  survive serialization; the caller holds a copy, never the object the
  operation ran on (§5.9).
- **No `&` or `kept` parameters.** The operation receives a serialized
  copy, so a mutation could never reach the caller's object, and there is
  no object to share (§11.2).

### 8.2 Dependencies: `uses:`

A dependency on another component is declared in either of two ways:

- `uses: D` — the component depends on `D`, without fixing where the
  dependency is used;
- `call D.method()` in a body — marks a concrete use.

The pairing follows the §6.2 rule; the component's full dependency list is
the union of its `uses:` section, the targets of its `call` and `use` steps
(§13; `self` and `super` aside), the targets of its delegates (§11.5), and
the types of its `tool` and `part` members (§9). Any one of them suffices:
nothing in a body or a member declaration obliges the author to add a
`uses:` entry, and nothing obliges removing one.
A component with no dependencies may state so explicitly:

```
class LimitedCart extends ShoppingCart
	uses: none
```

**A dependency on an interface.** A dependency may name an `interface`
(§15.3), wherever the union above takes a component. It reads: the
component needs *some* component that implements or satisfies the
interface (§15.1); which one, the spec does not say. The component may
rely only on what the interface declares, so any such component will do.
Which one it gets is settled outside the contract, like all wiring (§9);
a spec that means one particular component names that component.

```
interface Store
	op get(key string) -> string?

class Cache
	uses: Store
```

A component whose dependency list comes out empty — no `uses:` section and
nothing in the body to derive one from — is a **warning** in the linter's
strict mode; `uses: none` settles it. Three kinds are exempt, having no
implementation in the corpus to depend from: `interface` (§15.3),
`external` and `pattern` (§8). Tooling derives the
component dependency graph from the union above.

## 9. Properties

Five declarators cover component state:

```
	state contents Item[]      // private property
	prop build integer         // public property, read-write by default
	readonly version integer   // public property, read-only
	tool db MySqlStore managed     // private out-of-domain executor
	part parser LineParser         // private domain part of this component
```

- **`state`** — private property: `state <name> <Type>`.
- **`prop`** — public property, read-write by default.
- **`readonly`** — public property that can only be read. A `set` section under
  a `readonly` property is an **error**.
- **`tool`** — private member holding an **out-of-domain executor**: the
  component uses it instrumentally — it issues requests and consumes
  results without understanding the tool's inner logic (a store, a
  database session, an HTTP client). `tool` states the member's role,
  not its mechanics: a class extracted from this component in a refactor
  and held the same way is **not** a tool — its logic is the component's
  own domain; declare it `part` or plain `state`. Tooling may summarize
  a `tool` dependency to its headers where a domain dependency is shown
  in full.
- **`part`** — private member holding a **domain component this one is
  composed of** — typically a class extracted from it in a refactor.
  Delegation (§11.5) is the natural way to re-expose a part's
  operations.

**Ownership.** A `state`, `tool`, or `part` member may carry one of two
modifiers after its type:

```
	tool cache RedisClient supplied
	tool db MySqlStore managed
```

- **`supplied`** — the environment provides a ready instance (a
  constructor argument, a setter, a container — the wiring mechanism is
  never part of the contract, §21); the component neither creates nor
  closes it.
- **`managed`** — the component owns the lifecycle: it creates or opens
  the instance (typically in `init`, §10) and closes it (in `deinit`),
  honoring the target's `protocol:` (§12.10) where one exists.

The two contradict each other — both on one member is an **error**.
Without a modifier, ownership is unstated: the implementor decides
(§21), or prose does. A dependency listed among `init`'s parameters is
supplied implicitly (§10); repeating `supplied` on the member is then
redundant but legal. `tool` and `part` targets count toward the
dependency union of §8.2. On a public component (§12.12) the types of
`supplied` members join the surface closure — the user sees what they
must provide; `managed` and unmarked members stay internal.

`supplied` says nothing about exclusivity: the environment may hand the
same instance to several holders. Whether they may use it at the same
time is stated by the instance's own `concurrency:` (§12.16).

A property declaration may end with `follows <role>`, claiming a role of a
pattern the component follows; see §15.4.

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
- An `fn`/`op`/`hlpr` may not share a name with a property — **error**.
- Parameter names may not collide with property or method names — **error**.

The parameter ↔ member rule has two grounds. A name that fits a parameter
rarely fits a property or a method anyway — the collision almost always
signals a naming problem, not a real need. And §13's identifier capture
requires it: a word in a step line must resolve to exactly one thing, so a
parameter may not shadow a member.

This binds only the parameter ↔ member relation. The same parameter name in
two different operations of one component is **not** a collision — it is
normal, and the `param` dictionary (§5.6) actively encourages it.

> **Invalid example** — both declarations below are errors: `build` is already
> declared as a `prop` in the same component.
>
> ```
> 	prop build integer
> 	readonly build integer     // ✗ redeclaration of build
> 	fn build() -> void         // ✗ method named like a property
> ```

## 10. Lifecycle members

```
	init(param integer)
	deinit()
```

- **`init(...)`** — brings a new instance into a usable state. Described like an
  `op`, but declares no return type at all — not even the implicit `-> void`
  of §11.1. This is a statement of intent only: the
  mechanism by which instances come into existence — constructor, factory,
  dependency injection — is the implementor's decision (§21). Like an `op`,
  `init` may carry contract sections (§12), including `throws:` — a
  construction that can fail throws, and a body `throw X` is legal. `on
  fail` is not available: what `init` produces is an instance, not a value
  returned to the caller, so a failed construction leaves nothing to carry
  the failure back — whether the target surfaces that as a throwing
  constructor or a result-returning factory is part of the same §21
  decision.
  A dependency listed among `init`'s parameters is thereby **supplied**
  (§9): the caller provides a ready instance, and the component neither
  creates nor closes it.
- **`deinit()`** — releases the instance and its resources. Declares neither
  parameters nor a return type — not even the implicit `-> void` of §11.1.
  Parameters would have no caller to supply them: release is invoked by the
  target's mechanism (a destructor, `Symbol.dispose`, `Drop`), none of which
  passes arguments — whatever teardown needs, the instance already holds.
  The mechanism is likewise the implementor's decision (§21); if the target
  language offers none, consult the project owner. Tooling: a component with
  a `deinit` should carry that in its metadata — e.g. JavaScript requires
  declaring such objects with `using` instead of `const`/`let`.

## 11. Operations and functions

### 11.1 Intent: `op`, `fn`, `hlpr`

```
	op add(item object) -> bool     // intended to be called from outside
	fn validateItemId(id ItemId) -> bool    // internal to the component
	hlpr formatItemId(id ItemId) -> string  // small helper, incidental to the main flow
```

`op` declares an operation **intended to be called from outside the component**;
`fn` declares one **intended for the component's own internal use**. This is a
statement of intent, not of access control: how (and whether) the target
language enforces it is the implementor's decision (§21). Both share the same
header shape — `name(parameters) -> ReturnType` — and the same contract
sections (§12). The return type may be omitted: a header without
`-> ReturnType` reads as `-> void` — the natural form for operations that
return nothing.

A header may bind type parameters between the name and the parentheses —
`op map<T, U>(…)` — scoped to the whole member; see §5.10.

A header may end with `follows <role>`, claiming a role of a pattern the
component follows; see §15.4.

**Never returning.** The reference language's `never` may stand as the return
type: the operation does not return control normally — every path ends in a
thrown exception, in terminating the process, or in not terminating at all.
Code after a call to such an operation is unreachable, and the caller may
rely on that. `never` is a contract statement, not type algebra: it is legal
solely as the **whole** return type — never in a union, never after
`deferred` (a promise of a result that cannot arrive) — and a formal
`return` step (§13) in the body of a `-> never` operation is a
**contradiction**.

`hlpr` declares a **helper**: a small function that is not part of the main
data flow. It shares the header shape and contract sections of `op`/`fn`, and
its intent is internal, like `fn`. What sets it apart is how it binds the
implementation: a helper does not have to be named with `call` in `steps:` or
`should:` sections. Instead, its mere existence creates a pull — the
implementor should use it wherever it fits, as if its use were written into
every applicable `should:` (which, of course, is exactly what the author
avoids writing out).

### 11.2 Parameter forms

A parameter may be written in three ways:

```
	fn noop(amount ItemAmount) -> void   // 1. name and type — the classic form
	fn noop2(itemAmount) -> void         // 2. name only — type from the param dictionary (§5.6)
	fn withDefault(amount ItemAmount = 30) -> void   // 3. default value ⇒ optional parameter
```

A single word in a header's parentheses is **always a name** — form 2, with
the type resolved from the `param` dictionary (§5.6); there is no "type only"
form in operation headers (inside function *types*, like `fn(Item) -> bool`,
a bare type is fine). Form 3 marks the parameter optional by giving it a
default.

In form 2 the bare name may carry a trailing `?` — `fn update(pointer,
expectedVersion?)` — marking the parameter optional: the type still
resolves from the `param` dictionary (§5.6), and the `?` applies to that
type exactly as if it had been written out (`expectedVersion Version?`,
§5.8). When the dictionary entry's type is already optional, the extra
`?` is redundant but legal, like an explicit `?` next to a default
(§5.4).

The default after `=` is a literal, an enum member in qualified form, a
fence with an expression in the reference language, or prose:

```
	fn schedule(delay Millis = 100) -> void
	fn sort(direction SortDirection = SortDirection.asc) -> void
	fn stamp(now Millis = ```Date.now()```) -> void
	fn greet(name string = ~ the current user's display name) -> void
```

A placeholder (§3.6) is also legal in the default position — `= TBD` marks a
default the author has not decided yet.

A qualified enum member (`SortDirection.asc`) is fully known, so
everything about it is checkable, as with a constant's value (§5.5): the
enum must be declared, the member must exist in it, and the parameter's
(or field's, §5.4) declared type must be that enum or a union containing
it — each violation is an **error**. A bare member name (`= asc`) is not
a form.

A parameter of any form may additionally carry a leading `&`, marking that the
operation **mutates the passed object** (the C++/PHP by-reference convention):

```
	op fill(&buffer Cell[], char string) -> void
```

`&` speaks only about mutation. What the operation may
hold on to **after** the call is a separate axis. By default it holds on
to nothing of the caller's: a change the caller makes to a passed data
value — a struct, an array, a map — after the call never reaches the
component. This mirrors the result side, where the caller receives a
copy unless the header says `view` (§11.4). The word `kept` before a
parameter, in any of its forms, lifts the default:

```
	op configure(kept options Options) -> void
```

`kept` says the operation holds on to the very object it was passed:
from then on caller and component share it, and a change the caller
makes is seen by the component. The component itself changes the object
only where the parameter also carries `&` (`kept &buffer Cell[]` — held
on to and mutated, now or later); without `&` it only reads it. Like the
marker words (§3.6), `kept` cannot
be a parameter name — using it as one is an **error**. Components and
functions have no copy to speak of —
a collaborator or a callback handed in is always the thing itself, and a
dependency among `init`'s parameters is supplied (§10); `kept` on any of
them is redundant but legal.

> `fn optionalParam(amount ItemAmount = 30)` — with the return type omitted
> the header is legal and reads as `-> void` (§11.1).

### 11.3 Overloading

`fn`, `hlpr`, and `op` may be overloaded. Overloaded headers must be grouped
one directly after another:

```
	fn foo() -> bar
	fn foo(itemAmount) -> baz
		should: do fn stuff
```

Each overload is its own contract — sections attach to the header they stand
under. The grouping is what tells an overload from an accidental duplicate
(§9.2) — like `continued` for components (§8), adjacency is the declared
intent — and the reader sees the whole variant set in one place. The canonical use on an `op` is the arity-distinguished
getter/setter, ubiquitous in fluent APIs:

```
	op name() -> string
	op name(str string) -> self
```

> **Invalid example** — the snippet above is otherwise erroneous: the types
> `bar` and `baz` are not declared anywhere, and every referenced type must be
> declared.

### 11.4 Result ownership: `view`

The word `view` after `->`, before the return type, marks that the caller
receives a **live view** of the component's state: it must not be mutated and
it reflects later changes.

```
	op getChars() -> view Char[]
```

Without `view` the caller receives a **fresh copy it owns** — free to mutate,
a snapshot. This is the default, so there is no `copy` keyword. With
`deferred`, time comes before identity: `-> deferred view Char[]` (§14).
TypeScript's `readonly` in the type is allowed verbatim as a complement — it
says "do not mutate", not "live vs snapshot".

### 11.5 Delegation: `delegates`

When an operation forwards 1:1 to an operation of a dependency, redeclaring
the whole contract by hand invites drift — a signature or exception changed
in the target silently diverges from the copy. A **delegate** declares the
forwarding instead:

```
class SearchManager
	uses: SearchEngine

	op search delegates SearchEngine.search
	op update delegates SearchEngine.update
		on fail NoIndexForDataset
		~ resolves the engine for the dataset before delegating
```

The delegate's header is **bare** — no parameters, no return type, like an
override header (§15.2): the signature and the contract — parameters, return
type, `throws:`, `on fail`, `effects:`, `deferred`, `stream`, `view` — are those of
the target. The local name may differ from the target's
(`op registerDocument delegates SearchEngine.register`).

Under the delegate the author may add a **delta**: prose, and additional
`throws:` or `on fail` entries (a lookup that finds the target instance can
fail on its own). The delta only ever adds; to change anything the target
declares — narrow a signature, reshape steps — write a regular operation
with a `call` instead of a delegate.

`op`, `fn` and `hlpr` can all delegate. A delegating `op` satisfies §20's
explicitness through the reference: its public contract is the target's
contract plus the delta, and tooling (`dump`, `context`, a compiled
public view) presents delegates expanded. How the implementation reaches the
target instance — a stored reference, a lookup, an injected factory — is
the implementor's decision (§21); when the route matters contractually,
state it in the delta's prose.

Delegation targets count as dependencies: the union in §8.2 includes them.
An `api` operation may delegate only when the target's contract satisfies
§8.1's restrictions itself.

### 11.6 A sequence of results: `stream`

The word `stream` after `->` marks that the operation hands over **a
sequence of values, one at a time**, instead of a single result. The type
after it is the type of one element:

```
	fn tokens(source string) -> stream Token
	op chat(prompt Prompt) -> deferred stream Chunk on fail ModelError
```

`-> stream T` differs from `-> T[]` in *when* the values exist: an array
is complete at the moment it is returned; a stream's elements are handed
over as they are produced — the consumer can act on one before the next
exists, and the sequence need not ever end. Like `deferred` (§14), the
word is agnostic about mechanism: a generator, an iterator, a channel, a
callback — that is the implementor's decision (§21.1).

**Order of the words.** `deferred`, `stream`, `view` — time, multiplicity,
identity: `-> deferred stream view Row`. Everything after them is the
element type, so `-> stream Item[]` is a stream of arrays and
`-> stream Item?` a stream of optional items. `deferred` before `stream`
says the elements arrive later: the consumer may have to wait for each
next element, and for the end. Without it every element is available as
soon as it is asked for. `view` speaks about each element — a live view
(§11.4) instead of a copy the consumer owns. `self` (§5.9) and `never`
(§11.1) cannot be element types — either is an **error**.

**Producing: `yield`.** In the body, `yield <value>` (§13) hands over the
next element at that point; the stream ends when the body ends, or at a
bare `return`. `yield` outside a `stream` operation is an **error**, and
`return <value>` in a `stream` operation is a **contradiction** — a
stream has elements, not a result. A body written in prose needs no
`yield` at all.

```
	fn tokens(source string) -> stream Token
		steps:
			iterate over ~ the lexemes of source ~ as lexeme
				yield ~ the token for lexeme
```

**Consuming: `iterate over`.** A stream is consumed by `iterate over`
with the call as its subject (§13); the loop's body runs once per
element, in the order the elements were produced:

```
			iterate over Lexer.tokens(source) as token
				call .accept(token)
```

Iterating over a `deferred stream` is a `call` to a `deferred` operation,
so the propagation rule of §14 applies to the consumer.

**Pacing.** How far the producer may run ahead of the consumer, and what
happens to elements the consumer is too slow to take, is stated by the
`pace:` section (§12.15).

**Stopping early.** The consumer may stop before the end. The producer's
steps after the last element taken are then not guaranteed to run; an
operation that must release something regardless says so in prose.

**Failure.** `on fail` (§6.3) and exceptions (§6.2) keep their meaning,
with one addition: the failure may arrive at any point of the sequence,
not only at its start. A stream that fails ends there; the elements
handed over before it stand. `fail with X` and `throw X` in the body mark
the point.

**On an `api`.** `-> stream T` is legal on an `api` op (§8.1): the
elements cross the boundary one by one, each as serialized data, and the
transport that carries them is not part of the contract.
`-> deferred stream T` is not legal there, as `deferred` never is.

## 12. Contract sections

Sections appear indented under an operation header (or at component level where
noted). All are optional unless a rule below says otherwise.

Every section has two equivalent forms: the **block form** (content indented
underneath) and the **one-line form** — content on the header line, after the
colon (`uses: none`, `should: do fn stuff`, `throws: TooMuch`). The one-line
form carries exactly one line of content: for `steps:` a single step with the
full §13 vocabulary, for a named guarantee (`guarantees purity: …`) the name
plus its description. Both forms may even meet: the inline content counts as
the first line, indented children follow. The colon itself is dropped only
when nothing follows at all (`guarantees purity`, §12.2).

A section may be split into several blocks of the same kind — they are read
as **one section**, concatenated in source order; this is not an error —
`throws:`/`emits:` under one operation sum their names. The rule covers
component-level sections too: `uses:` in two places is the union, `states:`
is the sum of the transitions. `uses: none` alongside named entries is a
**contradiction**. The
relative order of *different* sections carries no meaning.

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

Named guarantees in v1: **`purity`**, **`read-only`**, **`semi-purity`**,
**`idempotency`**, **`cancellation`**, **`atomicity`**.

The first three are rungs of one ladder — how much an operation may
touch — and an operation names at most one of them.

`purity` means the operation **changes nothing and reads nothing that can
change**: its result depends on its arguments alone, so the same
arguments give the same result at any time.

`read-only` means the operation **changes nothing but may look** — at the
component's state, at a dependency, at a store. Its result can differ
between two calls only because something else changed in between, never
because of the call itself. An operation that returns a `view` (§11.4) of
the component's state is read-only, not pure.

`semi-purity` means **business-pure**: no effect the caller or the domain
cares about; technically something may still happen — a log write, a report
to a diagnostic sink, a metric. At this level of abstraction *what exactly*
is not essential; an author who cares adds prose
(`guarantees semi-purity: ~ reports to DiagnosticSink`).

`cancellation` means the operation **can be called off while it runs**:
whoever started it may withdraw the request, and the operation then stops
at the earliest point it can instead of running to its end — steps not
yet begun do not run.

```
	op run(task Task) -> deferred Report
		guarantees cancellation:
			~ the model request in flight is aborted; tool calls already made stand
```

Four things follow from the word:

- **Calling off is not a failure.** The party that cancels has given up
  the result, so nothing stands for it in `throws:` or `on fail` (§6) and
  no `on X` handler (§6.4) sees it.
- **Cancellation travels down, not up.** An operation that is called off
  calls off, in turn, every operation with this guarantee that it has in
  progress; what happens to a callee without it is the implementor's
  decision. Calling a cancellable operation obliges the caller to
  nothing — unlike `deferred` (§14), the guarantee does not propagate to
  callers.
- **What is left behind is prose.** Whether work already done is rolled
  back or stands is said under the guarantee, as above.
- **Giving up is calling off.** A caller that stops waiting for the
  operation — a time limit, stated in prose (`~ give up after
  REQUEST_TIMEOUT`) — calls it off. Abandoning the wait while the
  operation runs on does not conform.

On a `stream` operation (§11.6) the guarantee completes stopping early:
once the consumer stops, the producer stops producing. Like `deferred`,
the word claims no mechanism — a token, a signal, a context parameter,
dropping the pending result — that is the implementor's decision (§21.1).

`atomicity` means **all or nothing**: an operation that ends in failure —
a thrown exception (§6.2) or a returned error (§6.3) — leaves everything
as it found it: the component's state and every effect the operation
declares (§12.3). Nothing of a failed call remains for a later call to
trip over.

```
	op checkout(cart Cart) -> Receipt on fail PaymentDeclined
		guarantees atomicity:
			~ a declined payment releases the reserved stock
```

The guarantee covers what the operation can take back. An effect that
cannot be undone — an event already emitted, a request already sent —
must not happen before the last point at which the operation can still
fail; where that order is impossible, the guarantee does not fit and
prose states the weaker promise. An operation called off under
`guarantees cancellation` did not complete either: with both guarantees,
calling it off leaves no trace. `atomicity` speaks about the state
**after** the failure; what another invocation may see meanwhile is
`concurrency:` (§12.16).

### 12.3 `effects:` — impact on the environment

Describes how the operation changes the state of its environment:

```
		effects:
			~ alters user's cart contents, writes to db
```

Interaction with purity:

- `effects:` together with `guarantees purity` or `guarantees read-only`
  in one operation — **error**.
- Two of `guarantees purity`, `guarantees read-only`,
  `guarantees semi-purity` together — **error**: an operation stands on
  one rung (§12.2).
- `effects:` together with `guarantees semi-purity` is **legal**: `effects:`
  then describes the technical effects (`~ writes to the audit log`) while
  `semi-purity` says the business state is untouched.
- An operation with *none* of `effects:`, `guarantees purity`,
  `guarantees read-only`, `guarantees semi-purity` — a **warning** whose
  severity is still under review (Appendix B).

### 12.4 `steps:`, `must:`, `should:` — three binding strengths

The three body sections describe the implementation; they differ in binding
force (RFC 2119 scale):

- **`steps:`** — mandatory elements of the implementation. Everything listed
  MUST appear in the implementation, **in the order given**. The vocabulary of
  step lines is defined in §13. The single exception to the ordering is an
  `in parallel` block (§14.1), which suspends it for its own branches.
- **`must:`** — hard requirements without ordering: everything listed MUST
  appear, but in any order, and the list does not claim to be complete.
- **`should:`** — a suggestion: describes *what* the operation does; the
  implementor may do it differently or leave parts out.

All three share the §13 vocabulary. Formal phrases bind in every section:
wherever the implementation does follow a listed `throw`/`emit`/`call`, its
rules apply, and the effective lists (§6.2, §8.2) count all three sections.
The sections may coexist under one operation — an ordered core in `steps:`,
unordered obligations in `must:`, suggestions in `should:`.

### 12.5 `example:` — worked examples

Inputs and expected results, as prose or literals:

```
		example:
			~ validateItemId('non-existent') -> false
```

At **component level**, `example:` holds worked **scenarios**. A
`scenario <Name>` line opens one and names it; its calls are its indented
block — operation calls with concrete data, in order, each line a call
step (§13) with an optional `-> <expected>` tail stating the expected
result, the same arrow the per-op form uses. Several scenarios live
under one section:

```
class SearchManager
	example:
		scenario RegisterThenSearch
			.registerSearchEngine(~ an engine indexing dataset ds)
			.registerDocument(ds, doc)
			.search(ds, 'hello') -> ~ exactly one hit: doc
```

The name is the scenario's own — a word, unique among the component's
scenarios; it lives in its own namespace, so it never collides with a
type or a member, as a `param` name does not (§5.6). Prose directly
under the `scenario` header says what the run is meant to show; a label
(§3.5) on a call step inside the block labels that step, as a label does
everywhere else. A component-level `example:` holds `scenario` blocks
and prose and nothing else — a call step standing outside a scenario is
an **error**, and so is a `scenario` without a name — a call step is
meaningful only as part of a run: outside a scenario it belongs to no
sequence, offers no name for tooling or a `protocol:` check to address,
and does not say what it is meant to show.

A scenario is a claim about the component, so it is checked against what
the component declares: every called name must be an `op` of the
component (the usual undeclared-name error), and where a `protocol:`
(§12.10) exists, the scenario's call sequence must be one the expression
accepts — a rejected scenario is an **error**. Scenarios are the natural
seed of integration tests; tooling may hand them to the implementor as
test skeletons.

### 12.6 `deprecated:`

Marks the item as deprecated and **must** describe the replacement:

```
	fn clearScreen() -> void
		deprecated:
			~ use your own methods
```

Tooling: builds the chain of deprecated usages.

An **empty** `deprecated:` is an error — unlike `logs:` (§12.11), the
section has no meaningful empty form; without a replacement the reader is
told only "don't", never "what instead".

### 12.7 `throws:`, `emits:`

Declared-effect lists tying an operation to the error catalog (§6.2) and the
event catalog (§7):

```
		throws: TooMuch
		emits: AddedToCart
```

`throws:`/`throw X` and `emits:`/`emit E(...)` pair by the §6.2 rule — the
body phrases bind in `must:`/`should:` just as in `steps:`, and the
operation's full lists are the unions of the sections and the body phrases.

`emits:` may also state **exclusive alternatives** with `one of`:

```
		emits one of: DocumentCreated | DocumentPatched
```

The named events exclude each other: one run of the operation may emit
at most one of them, never both. The union alone says what may arrive;
`one of` adds the exclusion. A body that fixes the choice says the same
thing at the exact point — `if ~ creating -> emit DocumentCreated` with
`else -> emit DocumentPatched` — and a body that can emit two events of
one `one of` group in the same run contradicts the section — an
**error**. A `one of` group counts as one entry of the operation's
effective list.

An **ordered pair** of emissions needs no form of its own: two `emit`
steps in `steps:` are already binding in the order given (§12.4) — order
lives in the body, not in `emits:`.

### 12.8 `invariants:` — component level

Conditions that hold between any two `op` invocations:

```
	invariants:
		~ every item in contents has amount within ItemAmount bounds
		#NoDuplicates no two items in contents share an id
```

### 12.9 `uses:`, `listens:`, `states:` — component level

Described in §8.2, §17, and §16 respectively.

### 12.10 `protocol:` — component level

The `protocol:` section states the **temporal contract** between a
component's operations as a single sequence expression: operation names
composed with `*` (zero or more), `+` (one or more), `?` (optional),
parentheses for grouping and `|` for alternatives:

```
class DbSession
	protocol: connect (query | execute)* close
```

The example reads: first `connect`, then any number of `query`/`execute`,
then `close` — and `close` is required, because the expression does not mark
it optional. Callers must invoke the operations in an order the expression
accepts; the implementor may rely on it. Every name in the expression must
be an `op` the component declares or inherits (`extends`, `implements` —
§15) — an unknown name is the usual undeclared-name error. Nothing is
inherited through `follows` (§8): a follower's operations are its own
declarations, and the expression uses their names, not the role names. As
anywhere, prose can stand in for
the expression (`protocol: ~ close after every session`).

`protocol:` is meant for **linear lifecycles**. When the rules outgrow one
readable line — branching states, conditions — use the full state machine
(§16) instead; do not use both for the same operations.
A component-level `example:` scenario (§12.5) is the expression made
concrete — its call sequence must be one the expression accepts.

### 12.11 `logs:` — op or component level

The `logs:` section states the **business logging requirements** of an
operation: what must be recorded, on which outcome, at what level, with which
fields — in prose:

```
	op add(item object) -> bool
		logs:
			~ on success: info, userId and cartId
			~ on TooMuch: warning with the requested amount
```

This is a contract for the implementor and for audit, not a description of
the logging machinery. At component level the section applies to every
operation of the component. A `logs:` requirement never reaches into a
`secret` value (§5.1): where a logged value contains one, it is left out
or masked. An **empty** `logs:` is meaningful, not noise:
the operation's execution MUST be logged; what and how is the
implementation's choice. Logging is an effect, so `logs:` alongside
`guarantees purity` or `guarantees read-only` is a **contradiction** —
the natural pairing for a business-pure operation that must log is
`guarantees semi-purity` (§12.2).

### 12.12 `visibility:` — component level

A component-level section naming the component's place in the product's
public surface:

```
class SearchManager
	visibility: public
```

Two values exist today: `public` — the component belongs to the surface
offered to the product's consumers; `internal` — it exists for the
product's own components. **Without the section a component is
`internal`** — the safe direction: a forgotten marker keeps a component
out of the published surface, where the gap is noticed, rather than
leaking it silently. Having `op`s proves nothing here: an internal
component serves its `op`s to other components of the same product.
`api` and `app` are public by nature and need no section; `visibility:
internal` on either is a **contradiction**. Visibility is a
section rather than a header keyword so future levels (per-package,
per-consumer) can extend it without touching component headers.

The surface **closes transitively**: every type, error, and event
reachable from a public component's headers — parameter and return
types, `on fail` lists, event payloads — belongs to the surface
automatically, without being marked. Tooling that builds a
public-headers view of the corpus selects the public components plus
this closure.
The types of a public component's `supplied` members (§9) join the
closure the same way — they are what the component's user must provide.

### 12.13 `params:` — per-parameter details

An operation may detail its parameters in a `params:` section: entries
address the header's parameters **by name**, and each entry may carry
trailing prose, indented constraint lines (§5.1), or both:

```
	op grade(score integer, comment string?) -> Grade
		params:
			score ~ percentile, not raw points
				min 0
				max 100
			comment ~ shown to the student verbatim
```

Every entry must name a parameter of this operation's header — an
unknown name is an **error**, which catches typos and entries orphaned
by a rename. The entry does not restate the type: the type lives in the
header or the `param` dictionary (§5.6); the section only adds detail.
Constraint lines follow §5.1 and §5.4 unchanged — the parameter's type
is the base, and on an optional parameter the constraints bind the value
when it is present. For a story too long for a section, a note (§5.7)
still serves.

### 12.14 `stage:` — where an item stands

Marks where an item stands between the document and reality. The section
fits a member or a component; on a component it covers the component and
everything in it. Two values exist today:

```
	op bulkRemove(ids ItemId[]) -> void
		stage: planned
```

`planned` — the item is fully specified but deliberately not yet
implemented: the spec runs ahead of the code. A planned item is **not
yet an obligation** on the implementor (§20); it becomes one when the
author removes the section — the acceptance step of §22. Types, errors,
and events introduced only for a planned item need no marker of their
own: the item's marker covers what it pulls in. `planned` alongside
`deprecated:` (§12.6) is a **contradiction** — an item cannot be retired
before it exists.

`experimental` — the item is implemented, but its contract may still
change without the care §12.6 promises a deprecated item's users; rely
on it accordingly. Without the section an item is simply part of the
contract — there is no `stable` value to write. An **empty** `stage:` is
an error, and so is a value outside this list; stage is a section rather
than a header keyword for the same reason as `visibility:` (§12.12) —
here the future value is `since <version>` (§19).

Tooling: `report` inventories `planned` and `experimental` items; a
spec↔code comparison reads `planned` as "expected to be missing" (§22).

### 12.15 `pace:` — pacing of a `stream`

A `stream` operation (§11.6) has two parties, each moving at its own
speed. The `pace:` section states what happens when the consumer is
slower than the producer:

```
	op chat(prompt Prompt) -> deferred stream Chunk
		pace: backpressure
			~ at most 64 chunks ahead of the consumer
```

Four values exist today, ordered from the consumer setting the pace to
the producer setting it:

- `on-demand` — nothing is produced ahead: the producer works on the next
  element only once the consumer asks for it, so the work and the effects
  of producing never happen for an element nobody takes;
- `backpressure` — the producer may run ahead, but only by a bounded
  amount; past the bound it waits for the consumer. No element is lost;
- `unbounded` — the producer never waits and no element is lost: whatever
  the consumer has not taken yet is kept, without a bound;
- `lossy` — the producer never waits, and elements may be dropped when
  the consumer falls behind; those that arrive keep their order.

Prose under the value carries what the word leaves open — the bound of
`backpressure`, which elements `lossy` drops. Without the section the
pacing is unspecified: the implementor decides and prose carries the
contract, as with a channel's `delivery:` (§7). `pace:` under an
operation that is not a `stream`, an empty `pace:`, and a value outside
this list are each an **error**.

### 12.16 `concurrency:` — component level

A component-level section stating what happens when invocations on one
instance — its `op`s and its `when` handlers (§17) — would overlap in
time: a second call arriving from another thread or task, or while a
`deferred` operation (§14) is still waiting for its result.

```
class SessionStore
	concurrency: serial
```

Three values exist today; they differ in who keeps invocations apart:

- `serial` — the component does: invocations run one at a time, and one
  that arrives while another is in progress waits its turn. Callers may
  call at any moment; every invocation starts with the `invariants:`
  (§12.8) holding;
- `concurrent` — nobody has to: invocations may overlap, and the
  component keeps its invariants regardless. What an invocation may
  observe of another one in progress is said in prose;
- `unguarded` — the callers do: the component assumes its invocations
  never overlap, and letting them overlap is the caller's breach, like a
  call sequence the `protocol:` (§12.10) rejects.

Under `serial`, a call the running invocation makes on its own component
(`call .method()`, §13) is part of that invocation and does not wait.
Operations that change nothing — `guarantees purity` or
`guarantees read-only` (§12.2) — cannot disturb one another, so the
implementation may let them overlap among themselves. How any of this is
carried — a lock, a queue, an actor, a single-threaded runtime — is the
implementor's decision (§21.1).

Without the section the question is unstated: the implementor decides,
or prose does. Where it is most likely to matter — a component that
declares `state` or `prop` members together with a `deferred` operation
or a `when` handler — a missing section is a **warning** in the linter's
strict mode. A `utility` (§8) has no state to guard and takes no
section; the warning also passes over a `pattern`, which is never
instantiated, and an `external`, whose declaration is partial by design.
An empty `concurrency:` and a value outside this list are each
an **error**.

## 13. The steps vocabulary

Lines inside `steps:` (and `must:`/`should:` alike) use a small vocabulary
of formal phrases; anything else is prose (with optional `~`, §3.3).

| Phrase | Meaning |
|---|---|
| `call self.method(args)` | invoke a method of this component; `self` is `this` of PHP/JS |
| `call .method(args)` | same — `self` is optional, a leading dot suffices |
| `call dependency.method(args)` | invoke a dependency's method (§8.2) |
| `use <component>` | the implementation draws on this dependency here, method unspecified — a step above `call`; optional trailing prose adds context (`use Logger ~ for the audit trail`); no `on X`, and inherited exceptions (§6.2) do not flow through it |
| `convert x to Type` | convert a value from a primitive to a complex type; the implementor must handle casting **and validation**. From this step on `x` is of `Type` — the name is rebound, and later steps rely on the narrower type |
| `if <condition>` / `else` | branching; the condition may be formal, prose (`if ~ credentials valid`), or a fence (§3.4) |
| `if <condition> -> <action>` | single-line conditional action |
| `match <x>` | branch on which case of a `variant` (§5.12), or which member of an `enum` (§5.3), `<x>` is — a known identifier or prose; the `case` lines stand indented underneath |
| `case <name> as <x>` | one branch of a `match`: a single-line action (`case <name> -> <action>`) or an indented body; `as <x>` is optional and names the case's payload; `else` covers the cases not named |
| `iterate over <xs> as <x>` | loop over `<xs>` — a known identifier, prose, or a call in any dotted form (`iterate over Lexer.tokens(source) as token`) — with the loop's body indented underneath (like under `if`); `as <x>` is optional and names the element. A call subject follows the `call` rules (§8.2, §14); its `on X` handlers (§6.4) stand directly under the loop header, ahead of the body |
| `in parallel` | the steps indented underneath have no order between them and all must finish before the next step (§14.1) |
| `iterate over <xs> as <x> in parallel` | the loop's runs have no order between them and all must finish before the next step (§14.1) |
| `throw X` | raise exception `X` at this point (§6.2) |
| `emit E(payload)` | emit event `E` with the given payload at this point (payload must match the event's payload type); a bare `emit E` leaves the payload's source to the implementor |
| `fail with X` | return error `X` as the failure outcome (§6.3) |
| `yield <value>` | hand over `<value>` as the next element of a `stream` operation (§11.6) — the same value forms as `return <value>`; legal only where the header says `stream` |
| `return <value>` | return a value: a literal, a known identifier, prose (`return ~ the sorted list`), or a fence |
| `return` | return without a value — early exit; the natural form for `-> void` |
| `return .method(args)` | return the call's result; `call` rules apply (§8.2, `on X`, §14) — also with `dependency.` or an explicit `call` |
| `on X -> <action>` | handler for error `X` of the preceding `call` (§6.4) |
| `transition to <state>` | state-machine transition (§16) |
| `super(...)` / `super.method()` | parent calls (§15.2) |

The word `call` itself is optional when the line starts directly with the
call: `self.method(args)`, `.method(args)`, `super.method(args)` and
`dependency.method(args)` at the start of a step line are call steps, not
prose, exactly as if `call` were written. A bare `method(args)` — no dot, no
prefix — remains prose.

**Identifier capture in prose.** Inside step lines, words that match a `state`,
`prop`, `readonly`, `param`, or `const` name are treated as references to
them — `contents push` refers to the `contents` property, `> MAX_AMOUNT` to
the constant.
`iterate over lines as line` introduces `line` the same way, scoped to the
loop's indented body; `case text as t` introduces `t` likewise, scoped to
that case's body.

## 14. Asynchrony: `deferred`

The keyword `deferred` before a return type marks the operation as
asynchronous — "the result arrives later":

```
	fn notifyUser() -> deferred bool
	fn validateCredentials(login Login, password Password)
		-> deferred true on fail InvalidCredentialsError
```

`deferred` is agnostic about mechanism: the implementation maps it to a Promise,
Future, goroutine-and-channel, or whatever the target language uses. It composes
with `on fail` (§6.3). Combined with `view` (§11.4), `deferred` comes first:
`-> deferred view Char[]`. Before `stream` (§11.6) it says that the
elements arrive later, one by one: `-> deferred stream Chunk`.

**Propagation rule.** If a body section (§12.4) contains a `call` to a `deferred`
function, the calling function must itself be `deferred` — **except** an `op` on
an `api`, which cannot be `deferred` at all: a promise does not survive the
environment boundary (§8.1).

### 14.1 Parallel steps: `in parallel`

`deferred` says the result arrives later; `in parallel` says several things
happen with no order between them. It is a block header inside a body section
(§12.4) — the steps indented underneath are its **branches**:

```
	fn checkout(cart Cart) -> deferred Receipt
		steps:
			in parallel
				call PriceService.quote(cart)
				call StockService.reserve(cart)
				call FraudService.score(cart)
			call Payments.charge(cart)
```

Each line directly under `in parallel` is one branch; a branch that opens its
own indented body — an `if`, an `iterate over`, a `match` — is a single
branch as a whole. The block says three things:

- **no order between branches** — inside `steps:` this is the one place where
  the "in the order given" rule of §12.4 is suspended, and it holds again the
  moment the block ends;
- **a join at the end** — the block occupies one position in the enclosing
  sequence: what precedes it is finished first, and the step after it begins
  only once every branch has finished;
- **independence** — no branch consumes a value another branch produces. A
  branch referring to a name bound in a sibling branch — by `convert`, by
  `iterate over … as` or by `case … as` (§13) — is an error (§18). Shared
  mutable state is
  beyond what the linter sees: two branches touching the same `prop` are just
  as dependent, and keeping them apart is the author's responsibility, stated
  in prose where it matters. Whether two branches may call the same
  dependency at once is that dependency's `concurrency:` (§12.16).

In `steps:` and `must:` the block is an obligation, not a permission: the
implementation must not make one branch wait for another (§20). Which
mechanism carries that — `Promise.all`, a task group, threads, a queue — is
the implementor's choice, exactly as with `deferred`; the word claims no
physical simultaneity, only the absence of ordering and the join. In
`should:` it is a suggestion, like everything else in that section.

`in parallel` does not by itself make the operation `deferred`. The
propagation rule above applies to the `call`s inside the block exactly as
anywhere else — so a branch calling a `deferred` function makes the enclosing
operation `deferred`, and an `in parallel` block is available inside an `api`
op (§8.1) only while no branch calls anything `deferred`.

**When a branch fails.** A branch fails when an exception escapes it or a
`fail with` is reached in it. The first failure ends the block: its error
leaves the block as it would leave any step, and the step after the block
does not run. The sibling branches are no longer needed — every call
they have in progress that carries `guarantees cancellation` (§12.2) is
called off; whether the rest are awaited or abandoned is the
implementor's decision. Failures of other branches that arrive later are
dropped. A branch that must not bring its siblings down handles its
errors at the call, with `on X` (§6.4) — a `call` inside a branch takes
its handlers as anywhere else. The operation's exception list is the
union as always (§6.2).

Where the independent thing is the runs of a loop rather than a fixed set of
steps, the same word comes as a trailing modifier:

```
			iterate over items as item in parallel
				call Store.save(item)
```

The runs are unordered, all of them must finish before the next step, and
`as <x>` stays optional (§13). A run that fails ends the loop the way a
failing branch ends a block.

## 15. Inheritance and interfaces

### 15.1 The relations

| Keyword | Meaning |
|---|---|
| `extends` | inherits the implementation and may extend it |
| `implements` | inherits the definition, provides its own implementation |
| `satisfies` | "accidentally" conforms to an interface |
| `follows` | adopts a `pattern` (§8): the component owes a member for each of the pattern's roles, in a shape of its own (§15.4) |

The three main relations form a scale, from the tightest bond to the
loosest:

| Relation | What it fixes |
|---|---|
| `extends` | the implementation: the child inherits it |
| `implements` | exact names and signatures: the interface, checked |
| `follows` | intent only: what a member is for and a hint at how; names, kinds and signatures are the follower's own |

A component may follow several patterns, listed after one `follows` and
separated by commas, and may combine `follows` with the other relations;
`follows` then comes last:

```
class Registry follows Singleton, Collection
class IsonBridge extends StasisApplication follows TwoLegCallback
```

The relation graphs must be acyclic: a component that reaches itself through
any chain of `extends`/`implements`/`follows` is an error.

### 15.2 Overriding

When a class overrides a parent's operation, the override header **must omit**
parameters and the return type — the same anti-drift rule that keeps a
delegate's header bare (§11.5): the signature has one source, the parent,
and a copy could silently diverge:

```
class LimitedCart extends ShoppingCart

	op add
		steps:
			call self.validateLimitedAmount(item.amount)
			super(...)
```

When the parent operation is overloaded (§11.3), the bare header overrides
the **whole group** — hhhop offers no way to override a single overload.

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

An interface is a component kind (§8) with no implementation of its own.
It is described like a class but may contain only `op`, `readonly`, and
`prop` members, plus the component-level sections `example:` (§12.5),
`invariants:` (§12.8), `protocol:` (§12.10), `visibility:` (§12.12),
`stage:` (§12.14), `concurrency:` (§12.16) and `additions:` (§20.1).
Local `param`, `ref` and `term` declarations (§5.6, §5.7, §5.11) are
available as in any component. A `protocol:` or a `concurrency:` on an
interface is what its users rely on, so every component that implements
it honours it, and a scenario of its `example:` holds for each of them.
An interface takes no `uses:` section — what an implementation depends
on is the implementation's own affair — while other components may
depend on the interface (§8.2). Its
operations may carry `should:` and `must:` sections but never `steps:` — an
interface constrains *what*, not *how*, and ordering the implementation's
elements is already *how*:

```
interface ItemContainer
	op add(item object) -> bool
		should:
			~ store the item so that contains(item.id) returns true
```

### 15.4 Claiming a pattern role: `follows`

In a component that follows a pattern (§8), a member claims one of the
pattern's roles — it states which intent of the pattern it fulfills:

```
class Stack follows Collection
	op push(item Item) -> void follows add
	op pop() -> Item on fail Empty follows remove
	op search(id ItemId) -> Item? follows find
	readonly all Item[]                     // claims all by name

class Config follows Singleton
	state current Config? follows instance
	op get() -> view Config follows getInstance
```

`follows <role>` closes the declaration. On an `op`, `fn` or `hlpr` it
comes after the return type and any `on fail`; on a property (§9), after
the type and any ownership modifier — `tool db MySqlStore managed follows
store`. A bare delegate header (§11.5) takes it in the same place:
`op search delegates SearchEngine.search follows find`. It sits in the
declaration, not in a section, so that headers-only views show it, as they
show `delegates`.

A member named like a role claims that role without writing `follows`, and
there is no opt-out: a follower whose `add` means something else has to
rename it. An explicit `follows` takes precedence over the name, so a
member named `add` that ends with `follows all` claims `all` only. Several
members may claim the same role (`add` and `addAll`).

The kind of the member is part of the shape, like its name: a `readonly`
may claim a role the pattern wrote as a `prop` or as an `op`. Lifecycle
members (§10) claim a role only by name — `init` and `deinit` cannot be
named otherwise. An override (§15.2) does not repeat `follows`: the claim
belongs to the parent's declaration, and the override keeps it.

The role is looked up in the patterns the component follows. When two of
them declare a role of the same name, the bare name is an error and the
qualified form `Pattern.role` is required.

`follows <role>` naming a role that no followed pattern declares is an
error, and so is `follows` on a member of a component that follows no
pattern. The declaration is never compared with the role's: a claim states
intent, and whether the member fulfills it is judged by the reader (§8).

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
  state. Like `transition to`, the phrase introduces its state into the
  component's state graph — a state only, no edge;
- in `steps:` — `transition to <name>`: the point where the state changes. The
  transition does not have to be pre-declared: the pair follows the §6.2
  rule, extended by a third contributor — the component's state graph is
  the union of the `states:` chains,
  the `transition to` phrases in bodies (each adds its state and edge),
  and the `state is` phrases in `requires:`
  (each adds its state, though as a caller obligation it stands outside
  the §6.2 pairing itself).
  A `states:` section with no `transition to` in any body is meaningful:
  the placement is left to the implementor.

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

`listens:` and `when` pair by the §6.2 rule: `listens:` subscribes to a
channel without fixing the handling, a `when` handler implies listening on
its event's channel (known from the event's `via`, §7), and the effective
listening set is the union of both. `listens:` with no handlers is
meaningful: the handling is left to the implementor.

`when` resembles an `op`/`fn`, but it is invoked by the arrival of an event on a
listened channel, and its parameter list is fixed by declarations elsewhere: the
first parameter is the event payload (typed by the `event` declaration), the
second is the envelope (typed by the `channel` declaration). A handler may
declare only the parameters it uses. Whether a handler may start while an
operation of the component is in progress is stated by `concurrency:`
(§12.16).

A handler may carry a **filter**: `if <cond>` after the parameter list, where
the condition is formal, prose, or a fence, as anywhere a condition is
expected (§3.3, §3.4).
The same event may have several `when` handlers with different filters —
the one repetition of a member name that is neither a collision (§9.2) nor
an overload (§11.3). On arrival, **every** handler whose filter holds runs,
in source order; a `when` without `if` matches every
event. If no handler matches, the event is **ignored** by this component.
On a channel declared `delivery: best-effort` (§7), a handler may also
never fire for an event that was emitted — missing is part of the
channel's contract, not a bug in the listener.

The word `otherwise` in place of a filter marks the **default** handler: it
runs only when no other `when` for that event ran. At most one `otherwise`
per event. Alongside an unfiltered `when` (which always runs) an `otherwise`
can never fire — dead code, a **warning**.

```
	when AddedToCart(item) if item.amount > 10
		steps:
			~ flag for fraud review
	when AddedToCart(item) otherwise
		steps:
			decrease payload
```

## 18. Diagnostics summary

Rules stated throughout this document, collected for tooling authors.

There are two severities: **error** and **warning**. Where the document
calls a combination of declarations a **contradiction** — two statements
that cannot both hold, such as `effects:` under `guarantees purity`
(§12.3) — the word names the *kind* of the defect, not a third severity:
every contradiction is an error, and appears in the table below.

**Errors**

| Rule | Section |
|---|---|
| referenced type, error, event, channel, bus, `ref` note, `param` entry, component, or `pattern` is not declared | §5–§8 |
| two files carrying a corpus-wide directive; a directive repeated with a different value | §2 |
| duplicate label definition; `SEE` reference to an undefined label | §3.5 |
| a marker word (`TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`, `SEE`) declared as an identifier | §3.6 |
| repeated enum member name; repeated struct field name | §5.3, §5.4 |
| `enum` base other than `string` or `integer` | §5.3 |
| `const` value that does not parse, mismatches the declared type, or violates its constraints | §5.5 |
| a `param` name resolving to entries of different types in several files | §5.6 |
| `self` return type in a union or combined with `view` | §5.9 |
| `Self` or a marker word bound as a type parameter | §5.10 |
| the same word declared for two `term`s in one scope | §5.11 |
| repeated `variant` case name | §5.12 |
| `match` that neither names every case nor ends in `else`; a `case` naming something the variant does not declare; `as <x>` on a case without a payload | §5.12 |
| `pattern` referenced outside `follows` (`uses:`, `call`/`use` target, `extends`/`implements`/`satisfies`) | §8 |
| `steps:` or `must:` under a role of a `pattern` | §8 |
| second `app` declaration in the corpus | §8 |
| `app` referenced as a dependency (`uses:`, `call`/`use` target, `extends`/`implements`/`satisfies`) | §8 |
| environment-event `when` handler outside `app` | §8 |
| `utility` declaring anything that presupposes an instance or state — `effects:`, `emits:`, a body `emit`, a §9 property declarator, `init`/`deinit`, a `kept` parameter, `invariants:`, `protocol:`, `concurrency:`, `states:`, `listens:`/`when` | §8 |
| a `continued` fragment repeating what the head declares; a `continued` fragment whose head does not exist | §8 |
| `api` op that is `deferred`, returns a `view` or `self`, takes a `&` or `kept` parameter, uses a non-serializable parameter or return type, or throws | §8.1 |
| `set` section under `readonly` | §9 |
| `supplied` and `managed` on one member | §9 |
| redeclared property name; `fn`/`op`/`hlpr` named like a property; parameter named like a member | §9.2 |
| `init` declaring a return type; `deinit` declaring parameters or a return type | §10 |
| `never` in a union or after `deferred`; a formal `return` step in a `-> never` operation | §11.1 |
| qualified enum member whose enum is undeclared, whose member does not exist, or whose enum is not the declared type | §11.2 |
| `kept` used as a parameter name | §11.2 |
| overloaded `fn`/`hlpr`/`op` headers not grouped | §11.3 |
| delegate header carrying parameters or a return type | §11.5 |
| `yield` outside a `stream` operation; `return <value>` in a `stream` operation; `self` or `never` as a stream's element type | §11.6 |
| `uses: none` alongside named entries | §12 |
| `effects:` combined with `guarantees purity` or `guarantees read-only`; two of `purity`, `read-only`, `semi-purity` on one operation | §12.3 |
| component-level `example:` scenario the `protocol:` expression rejects | §12.5 |
| call step in a component-level `example:` standing outside a `scenario` block | §12.5 |
| `scenario` without a name | §12.5 |
| repeated `scenario` name within one component | §12.5 |
| empty `deprecated:` section (no replacement described) | §12.6 |
| a body emitting two events of one `one of` group in the same run | §12.7 |
| `protocol:` expression naming an operation the component neither declares nor inherits | §12.10 |
| `logs:` alongside `guarantees purity` or `guarantees read-only` | §12.11 |
| `visibility: internal` on an `api` or an `app` | §12.12 |
| `params:` entry naming no parameter of the operation's header | §12.13 |
| `stage: planned` alongside `deprecated:` | §12.14 |
| empty `stage:` section; a `stage:` value outside the defined list | §12.14 |
| `pace:` under an operation that is not a `stream`; empty `pace:` section; a `pace:` value outside the defined list | §12.15 |
| empty `concurrency:` section; a `concurrency:` value outside the defined list | §12.16 |
| non-`deferred` function `call`s a `deferred` one (outside `api` ops) | §14 |
| cycle in the `extends`/`implements`/`follows` graph | §15.1 |
| `super.method()` when `method` is not overridden in this class | §15.2 |
| override header that repeats parameters or return type | §15.2 |
| `steps:` inside an `interface` | §15.3 |
| `follows <role>` naming a role that no followed pattern declares | §15.4 |
| `follows <role>` on a member of a component that follows no pattern | §15.4 |
| bare `follows <role>` where two followed patterns declare a role of that name (the qualified `Pattern.role` is required) | §15.4 |
| branch of an `in parallel` block referring to a name bound in a sibling branch | §14.1 |
| two different additions policies for the same element in one scope | §20.1 |

**Warnings**

| Rule | Section |
|---|---|
| `Record` whose key type the reference language rejects, or a `Map` keyed by a compound type — use `Dict` | §4 |
| `reference lang` names a language tooling has no vocabulary for | §4 |
| empty dependency list with no `uses: none` (strict mode) | §8.2 |
| role of a followed `pattern` claimed by no member of the follower (strict mode) | §8 |
| operation with none of `effects:`, `guarantees purity`, `guarantees read-only`, `guarantees semi-purity` (severity TBD) | §12.3 |
| `otherwise` handler alongside an unfiltered `when` for the same event (can never fire) | §17 |
| type parameter shadowing a declared corpus type | §5.10 |
| `in parallel` block with a single branch | §14.1 |
| `call` leaving an error its callee may return without a handler (strict mode) | §6.4 |
| component with `state` or `prop` members and a `deferred` operation or a `when` handler, without a `concurrency:` section (strict mode) | §12.16 |

**Tooling metadata** (informative)

- components with a `deinit` — e.g. JS `using` requirement (§10)
- chains of `deprecated` usage (§12.6)
- channels each component requires access to (§7)
- the component dependency graph from `uses:` and `call` targets (§8.2)

## 19. Reserved for future versions

Explicitly outside v1:

- `import` (§2) — the keyword is reserved;
- constraints on type parameters (`T extends …`, §5.10) and parametric
  components (`class Cache<T>`);
- `guaranteed` delivery on channels (§7);
- the `since <version>` value of `stage:` (§12.14) — the section exists,
  the corpus versioning it presumes does not.

---

## 20. Hard requirements on the implementor

Unlike the suggestions of §21, the rules here are normative — an
implementation that violates them does not conform to the spec:

- **A parameter without `&` must not be mutated** (§11.2) — during the
  call, or afterwards where it is `kept`. If the implementation needs to
  modify the value, it works on its own copy.
- **An operation without `view` must return a fresh copy the caller owns**
  (§11.4) — never a live reference to the component's internal state.
- **An operation declared `-> self` must return the receiver itself** (§5.9)
  — the very object it was invoked on, never a copy or another instance.
- **A parameter with `&` is operated on directly** (§11.2) — the operation
  works on the passed object itself, never on a copy, so any mutation is
  visible to the caller.
- **An operation with `view` must return a reference to live state** (§11.4)
  — not a snapshot; the caller may rely on the result reflecting later
  changes.
- **A `stream` operation hands over each element as it is produced**
  (§11.6) — the consumer can act on an element before the next one
  exists. Collecting the whole sequence first and handing it over at once
  does not conform. Where the operation carries `pace:` (§12.15), the
  stated pacing binds as well.
- **An `op` declares every exception it lets escape and every error it can
  return** (§6.2, §6.3): whatever
  arrives from its `call`s is either caught (`on X` / `on error`) or appears
  in the `op`'s own `throws:`/`throw`; every `fail with X` in its body has
  `X` in the `on fail` header. Silent propagation through an `op`
  does not conform; `fn` and `hlpr` propagate silently by design.
- **Branches of an `in parallel` block do not wait for each other** (§14.1) —
  in `steps:` and `must:`, no branch's start may be made to depend on another
  branch's completion, and the step following the block begins only once every
  branch has finished. When a branch fails, the cancellable calls its
  siblings have in progress are called off.
- **An operation with `guarantees cancellation` stops when called off**
  (§12.2) — it does not run to its end and discard the result — and
  passes the cancellation on to every cancellable operation it has in
  progress. A caller that gives up waiting for such an operation calls
  it off.
- **The case of a `variant` value is distinguishable at runtime** (§5.12)
  — also when two cases carry the same payload type. A plain untagged
  union does not conform.
- **A returned error is never passed up by default** (§6.2, §6.3) — also
  where the target language carries thrown and returned errors in one
  channel. Handing a callee's error back to one's own caller takes a
  `fail with`; blanket propagation does not conform.
- **A parameter without `kept` is not held on to** (§11.2) — a change the
  caller makes to a passed data value after the call must not reach the
  component's state. How the implementation ensures it — a copy, a move,
  an immutable value — is its own decision.
- **A `kept` parameter is held as the very object passed** (§11.2) — not
  as a copy — so a change the caller makes stays visible to the
  component, and with `&` the component's changes to the caller.
- **A `serial` component runs one invocation at a time** (§12.16) — also
  across the waiting points of a `deferred` operation: a second
  invocation does not start until the first has finished. The one
  exception is §12.16's: operations that change nothing
  (`guarantees purity`, `guarantees read-only`) may overlap among
  themselves, never with one that does.
- **An operation with `guarantees atomicity` leaves no partial change
  behind** (§12.2) — after a failure the component's state and the
  operation's declared effects are as they were before the call, and
  likewise after it is called off, where it also carries
  `guarantees cancellation`.
- **A `secret` value never appears in logs, error messages or diagnostic
  output** (§5.1) — on its own or inside a larger value.

### 20.1 Additions policy

Whether the implementor may introduce elements **absent from the spec** is
governed by the additions policy. Per element kind the policy is `yes` (may
add freely), `no` (may not add), or `ask` (to be settled with the author in
the project phase, §22). The language defaults:

| Element | Default |
|---|---|
| `component` (any kind of §8) | `no` |
| `op` | `no` |
| `fn` | `no` |
| `hlpr` | `yes` |
| `prop` | `no` |
| `readonly` | `no` |
| `state` | `yes` |
| `when` | `no` |

The author overrides the defaults with an `additions:` section — top-level it
covers **its own file** (it does not carry across files), under a component
header it covers that component. Entries are `<element> <policy>` lines; the
more local wins: component over file over the defaults above. Within one
scope, identical duplicate entries are a permitted redundancy (as in §5.6);
two different policies for the same element are a **contradiction**.

```
additions:
	op ask
	state no
```

## 21. Implementation suggestions

This section is non-normative. Where the spec states intent — such as `op`
being intended for outside callers and `fn` for internal use (§11.1) — the
mapping onto the target language's access-control mechanisms is left to the
implementor. The profiles below are ready-made mappings a project may adopt
as a convention.

### 21.1 Profile: default

| Declarator | Suggested mapping |
|---|---|
| `op` | `public` |
| `fn` | `private` |
| `hlpr` | `private` — or a module-local free function, where the language allows it |
| `init` | `constructor` — a `static` factory method is an equally good fit |
| `deinit` | `destructor`, where the language has one |

For `view` results (§20): TypeScript's `ReadonlyArray` is a good vehicle — it
exposes the live state while blocking mutation at the type level. In Rust
a shared borrow (`&T`) satisfies `view` as long as the caller does not
hold it across a change to the component — a borrow is never stale; a
view that must outlive such a change takes a shared handle
(`Rc<RefCell<T>>`, `Arc<RwLock<T>>`).

For `throws:` (§6.2): the target language's exceptions where it has them
(TypeScript, Python). Where it has none, the error an operation returns
next to its result and the caller passes up — Go's `error` return, Rust's
`Result` with `?` — not `panic`.

For `on fail` (§6.3): implement it as a `Result<T, E>` type — a discriminated
success/failure pair (Rust's `Result`, an `Either`, or a project-local
TypeScript `Result<T, E>`), **not** as the plain union `T | E`.

Where `throws:` and `on fail` share one channel (§6.3): Rust can keep
them apart as a nested result — `Result<Result<T, E>, Thrown>` — or fold
them into one error `enum` with a case per declared error; Go as
distinct error types or sentinel values, told apart with `errors.Is` /
`errors.As`.

For `variant` (§5.12): the target language's sum type — an `enum` with
data in Rust, a discriminated union in TypeScript, a tagged union of
dataclasses in Python, a sealed interface with one type per case in Go.

For `T?` (§5.8): the target language's natural absence — `undefined`/`null`
in TypeScript, `null` in PHP, `Option<T>` in Rust.

For `stream` (§11.6): the target language's lazy sequence — a generator
or `Iterable<T>` in TypeScript, an iterator in Python and Rust, `iter.Seq`
in Go; for `deferred stream`, its asynchronous counterpart —
`AsyncIterable<T>`, an async iterator, a `Stream`, a channel. A `pace:`
value (§12.15) narrows the choice: `on-demand` wants a pull-based form (a
generator, an iterator), `backpressure` a bounded channel or queue.

For `guarantees cancellation` (§12.2): an `AbortSignal` parameter in
TypeScript, a `context.Context` parameter in Go, task cancellation in
Python's `asyncio`, dropping the future or a cancellation token in Rust.

For `guarantees atomicity` (§12.2): check everything before the first
change, or change a copy and put it in place only on success; for a
store, a transaction.

For `kept` (§11.2): an ordinary reference in TypeScript, Python and Go
(in Go, a pointer); in Rust a shared handle (`Rc`/`Arc`) or a borrow
whose lifetime the component carries.

For `guarantees read-only` (§12.2): `&self` in Rust, against `&mut self`
for an operation whose `effects:` reach the component's own state. The
other three languages have no marker for it; there the guarantee binds
the body.

For `concurrency:` (§12.16): `serial` is a mutex around the instance in
Go and Rust, an async lock or a promise queue in TypeScript and Python's
`asyncio`. `unguarded` is `&mut self` in Rust and plain code elsewhere.
`concurrent` asks for state that is safe to share — `Send + Sync` in
Rust, internal locking or lock-free structures elsewhere.

For `Dict<K, V>` (§4): a map keyed by a canonical serialization of the
key, or the language's structural-equality map where one exists (Python
`dict` with tuple keys, Rust `HashMap` via `Eq`/`Hash`).

For `bytes` (§4): `Uint8Array` in TypeScript, `bytes` in Python, `[]byte`
in Go, `Vec<u8>` in Rust; in a text format such as JSON, base64.

For `secret` (§5.1): masking where values are rendered — a log formatter
that knows the secret fields — or a wrapper type whose default text
rendering is masked: a masking `toString` in TypeScript, `String()` in
Go, `__repr__` in Python, `Debug` in Rust.

For `instant` and `duration` (§4): `Date` and a number of milliseconds in
TypeScript, `datetime` and `timedelta` in Python, `time.Time` and
`time.Duration` in Go, `SystemTime` and `Duration` in Rust. On the wire:
an ISO 8601 string with an offset, and a whole number of milliseconds.

### 21.2 Profile: Python

A mapping for Python 3.12 or later, checked with a static type checker.
It narrows the default profile (§21.1); where the two differ, a project
that adopts this profile follows this one.

**Names.** hhhop names are camelCase; Python members, parameters, functions
and modules are `snake_case` (`wrapAsGift` → `wrap_as_gift`). Type names
keep their capitalization, constants keep SCREAMING_CASE, enumeration
members become `UPPER_CASE`. A name that would shadow a builtin gets a
name of its own: a parameter `id` becomes `item_id`, an error
`ConnectionError` becomes `StoreConnectionError`.

**Common types (§4).** A spec is written in hhhop's type vocabulary
whatever the target; these are the Python spellings.

| hhhop | Python |
|---|---|
| `void` | `None` — as a return type `-> None`, as the success side of a result `Result[None, E]` |
| `never` (§11.1) | `typing.Never` |
| `bool` | `bool` |
| `integer` | `int` |
| `float` | `float` |
| `string` | `str` |
| `bytes` | `bytes` |
| `instant` | a timezone-aware `datetime.datetime` |
| `duration` | `datetime.timedelta` |
| `T[]`, `Array<T>` | `list[T]`; `collections.abc.Sequence[T]` for a `view` (below) |
| `Dict<K, V>` | `dict[K, V]`, with a hashable key: a `tuple`, or a `frozen` dataclass |
| `fn(A, B) -> R` | `collections.abc.Callable[[A, B], R]` |
| `T?` (§5.8) | `T \| None` |

`void` and absence share one spelling in Python: an operation `-> T?`
and one `-> void` both may hand back `None`. The spec keeps them apart;
the annotation shows which is meant — `T | None` against `None`.

| Construct | Suggested mapping |
|---|---|
| `type` with constraints (§5.1) | `typing.NewType` plus a `parse_…` function that checks the constraints and raises `ValueError` |
| union `A \| B` (§5.2) | `type X = A \| B` |
| `enum` (§5.3) | `enum.StrEnum` or `enum.IntEnum` |
| `struct` (§5.4) | `@dataclass`; `kw_only=True` keeps the declared field order when an optional field precedes a required one; field constraints are checked in `__post_init__` |
| an optional parameter or field (§5.8) | defaults to `None` |
| `const` (§5.5) | a module-level name annotated `Final`; a compound value is immutable — a `tuple`, a `frozenset`, a `frozen` dataclass |
| type parameters (§5.10) | the bracket syntax: `class Page[T]`, `def map_page[T, U](…)` |
| `error` (§6.1) | a subclass of `Exception`; payload fields are attributes set in `__init__` |
| `throws:` (§6.2) | `raise`; the docstring names what may escape (`Raises TooMuch.`) |
| `on fail` (§6.3) | two frozen dataclasses, `Ok[T]` and `Err[E]`, and `type Result[T, E] = Ok[T] \| Err[E]` |
| `class`, `service` (§8) | a class; a `service` is instantiated once, where the application is wired |
| `utility` (§8) | a module of functions, with no class |
| `external` (§8) | an `import` |
| `state` (§9) | an attribute with a leading underscore, set in `__init__` |
| `readonly` (§9) | a `@property` without a setter |
| `prop` (§9) | a plain attribute; a `@property` with a setter once it has a `get()` or `set(value)` section |
| `tool` / `part` … `supplied` (§9) | a parameter of `__init__` |
| `tool` / `part` … `managed` (§9) | created in `__init__`, released in `close()` |
| `init` (§10) | `__init__`; a `classmethod` factory where bringing the instance up is `deferred` |
| `deinit` (§10) | `close()` together with `__enter__`/`__exit__`, so that callers can use `with`; `aclose()` and `async with` where it is `deferred`. Never `__del__` |
| `op` (§11.1) | a method without an underscore |
| `fn` (§11.1) | a method with a leading underscore |
| `hlpr` (§11.1) | a module-level function with a leading underscore |
| a default value (§11.2) | a Python default; never a mutable object |
| `&` parameter (§11.2) | changed in place (`buffer.extend(…)`), never rebound |
| overloads (§11.3) | `typing.overload` headers, one per contract, above a single body |
| a fresh result (§11.4) | a new object: `list(…)`, `dataclasses.replace(…)`, `copy.deepcopy(…)` for nested data |
| `view` (§11.4) | the live object, annotated with a type that has no mutators: `Sequence[T]`, `Mapping[K, V]`, `Set[T]` from `collections.abc` |
| `-> self` and `Self` (§5.9) | both are annotated `typing.Self`, which names the class only; `-> self` binds the body to `return self` |
| `deferred` (§14) | `async def` |
| `in parallel` (§14.1) | `asyncio.TaskGroup` |
| `extends` (§15.1) | a subclass; an override carries `typing.override` and calls `super().name(…)` |
| `interface` (§15.3) | a `typing.Protocol` |
| `implements` (§15.3) | the class lists the `Protocol` among its bases |
| `satisfies` (§15.3) | nothing is declared; a `Protocol` is structural |
| `states:` (§16) | an `enum.Enum` of the states, held in a private attribute |

Three points where Python cannot carry the contract in a declaration, so
the implementation carries it:

- **Access is a convention.** A leading underscore asks callers to stay
  out and nothing stops them; the same holds for a constructor that a
  `pattern` reserves (§15.4).
- **A `view` is read-only for the type checker only.** At runtime the
  caller holds the live, mutable object. Where that is too weak, return
  `types.MappingProxyType` for a mapping or a `tuple` rebuilt on change
  for a sequence.
- **`requires:`, `guarantees:` and `invariants:` have no syntax.** They go
  into the docstring of the operation or the class, in those words.

## 22. Workflow: author and implementor

A hhhop document passes through two phases:

- **Spec phase** — the author writes the specification, marking open details
  with the placeholders of §3.6.
- **Project phase** — the author and the implementor turn the spec into an
  implementation plan. This is where delegated decisions are made:

  - `IMPL` — the implementor decides and reports the choice back to the
    author.
  - `IDC` — the implementor decides; no report is expected.
  - `IDK` — triggers a conversation between author and implementor with the
    goal of settling on a concrete solution.
  - `PICK` — the implementor chooses among options that already exist in the
    spec or project; introducing anything new turns the choice back into a
    conversation, as with `IDK`.
  - `TBD` — remains the author's to resolve; an unresolved `TBD` entering the
    project phase is a signal to the author, not a task for the implementor.

  Decisions left open by the spec's intent-only statements (§11.1, §10) and
  the suggestion profiles of §21 are made in this phase as well.

Both phases assume the spec comes before the code, but the workflow also
runs in reverse. **Spec-after-the-fact** — writing a hhhop document for
code that already exists — turns the language's obligations into an
audit checklist: the rule that every thrown exception is declared (§6.1)
surfaces code throwing anonymous errors, `uses:` (§8.2) surfaces
unstated dependencies, and every placeholder (§3.6) marks a decision the
code made silently. Drift found while writing the document is the method
working, not a failure of it; the finished spec is then the contract the
code is held to.

The spec may also run ahead of a living implementation. The author
drafts a change directly in the document and marks the new items
`stage: planned` (§12.14): the pending surface stays visible to every
reader and to tooling instead of hiding in a diff. Accepting the work is
removing the marker — from that moment the item binds the implementor
like any other. Together with the additions policy (§20.1) this gives a
spec↔code comparison both directions: §20.1 explains code the spec does
not have, `planned` explains spec the code does not have yet.

## 23. What hhhop leaves out — and why

Constructs deliberately absent from the language, so their absence is not
mistaken for an oversight.

- **`static`** — whether a member lives on the instance or on the class is an
  implementation decision, not part of the contract. If a specification truly
  needs to force a member to be static, say so in prose (e.g. in `guarantees:`
  or a `~` line); the language offers no keyword for it.
- **A default member declarator** — every member names its kind explicitly
  (`op`, `fn`, `hlpr`, `prop`, `state`, …); no kind is "assumed" so its word
  could be dropped. The declarators carry real content (intent §11.1, the
  helper pull §11.1, the additions policy §20.1), and bare lines are already
  spoken for — prose without `~` (§3.3) and call steps without `call` (§13).
- **`abstract`** — the word covers two things, and each already has a home.
  A base that carries shared implementation is an ordinary class that
  others `extends` (§15.1). That it must never be instantiated, or that
  every child must override a member, is said in prose — like `static`,
  the language offers no keyword for it:

  ```
  class Repository
  	~ never instantiated directly; every extending class overrides validate
  	fn validate(record object) -> void
  ```

  A list of members that every variant must supply, with no shared
  implementation behind it, is a `pattern` (§8): each follower owes a
  member for every role (§15.4). When callers also need the base as a
  type, add an `interface` (§15.3). Whether the target code realizes any
  of this as an abstract base class is the implementor's decision — the
  mechanics stay out of the contract.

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
	wrapAsGift bool = false

param itemId ItemId

error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum
error WriteError
	~ persistent storage rejected the write
error ConnectionError
	~ storage is unreachable

external CartDb
	op write(items Item[]) -> bool

class ShoppingCart
	state contents Item[]
	readonly version integer
	tool db CartDb supplied

	invariants:
		#NoDuplicates no two items in contents share an id

	init(capacity integer)

	op add(item object) -> bool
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
		guarantees read-only
		example:
			~ validateItemId('non-existent') -> false

	fn tryToStore() -> bool on fail WriteError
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

1. **Severity of the missing `effects:`/`purity` diagnostic.** v0 says
   "error/warning" without choosing; v1 lists it under warnings with an explicit
   *severity TBD*.
2. **The kind catalog** (§8) is open by design; v0 suggests the invocation
   model as the criterion for closing it.
3. **v0 examples with undeclared types** (`EventEnvelope`, `Login`, `Password`,
   several error names) were legal only under v0's working-document disclaimer.
   Appendix A declares everything it references; the normative sections keep a
   few undeclared names in short snippets for brevity.
4. **`error` unification.** v0 briefly had separate `error`/`exception`
   declarations and merged them before v1; the merged model is normative (§6.1).
