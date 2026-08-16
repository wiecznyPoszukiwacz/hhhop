# hhhop Language Specification — v1, AI-oriented edition

Same language as `hhhop-spec-v1.md`; restructured for machine readers: grammar +
tables + normative diagnostics + one full example. Where v1 is ambiguous this
text does **not** decide — it marks `→ Qn` (see `hhhop-spec-v1-ai-questions.md`).

hhhop is a contract specification language: a spec describes *what* a system
promises (types, operations, events, state machines, contracts); a human or an
AI produces the implementation in a target language.

**Notation.** Grammar in §5 is line-oriented EBNF: `BLOCK(x)` = the
more-indented lines following the current line; `[x]` optional; `x*` / `x+`
repetition; `'kw'` terminal; `Name` identifier; `Type` type expression; `list`
= one or more names (separator → Q16). Rule IDs `E##` (error), `W##` (warning),
`M#` (tooling metadata) are defined in §11 and are the single source of truth.
Modality words are used as in v1 (→ Q9).

## 1. Principles

- Author is always a human: low ceremony, short words, optional decorations.
- Reader is a human or an AI: notation borrowed from TypeScript, design-by-contract, classic OOP.
- Where TypeScript has a settled notation, hhhop takes it verbatim: `|`, `?`, `Map<K, V>`, `static`, `constructor`, `extends` / `implements` / `satisfies`.
- Inventions only where no notation exists: prose `~`, labels `#`, `TBD`, contract sections.

## 2. Files

All `.hhhop` files in a directory **and its subdirectories** form one spec. No
imports; `import` is a reserved word. Model provisional (→ Q30).

## 3. Lexical

| Element | Form | Notes |
|---|---|---|
| Block | indentation | a declaration owns the more-indented lines that follow |
| Comment | `// …` | to end of line |
| Prose line | `~ text` | `~` optional when the line is unambiguously prose (→ Q1); prose may also stand where a condition is expected (`if ~ credentials valid`) |
| Fence | ```` ```code``` ```` | fragment in the reference language (§4); per-fence language switch is v2 (§12); inline vs whole-line → Q29 |
| Label | `#Name` | attaches a label to a line (typically a `requires:` or `invariants:` line) so it can be referenced elsewhere; may appear anywhere in the line (→ Q2) |
| Placeholder | `TBD` | intentional, visible incompleteness — **not** an error; positional: `-> TBD` means "return type unknown", not "operation unspecified" (→ Q26) |

## 4. Reference language and builtin types

`reference lang <Name>` — file-level directive; default and only specified value:
`TypeScript` (→ Q20). Selects the type vocabulary and the fence language.

| Always valid | With TypeScript (default) | Used in v1 examples, undefined (→ Q4) |
|---|---|---|
| `integer` `float` `string` `Array<T>` `T[]` `fn() -> void` (function types use `->`) | every TS type: `Map<K, V>`, `Record<K, V>`, literal types (`true`), … | `bool` `object` `void` |

- `Result<T, E>` — first-class; value type first, error type second; unions allowed in `E`.
- `deferred Type` — in return position; "result arrives later" (§10.1).
- `A | B` — union, anywhere a type may stand.

## 5. Grammar

```
file          := ( directive | topDecl )*
directive     := 'reference lang' Name

topDecl       := typeDecl | enumDecl | structDecl | constDecl | paramDecl
               | errorDecl | busDecl | channelDecl | eventDecl
               | componentDecl | interfaceDecl

typeDecl      := 'type' Name Type  BLOCK( constraint* )
constraint    := 'minLen' N | 'maxLen' N | 'startsWith' text | 'regexp' /re/   // string
               | 'min' N | 'max' N                                            // number
                                                                             // list open → Q27
enumDecl      := 'enum' Name Type ( BLOCK( enumMember* ) | inlineMember (',' inlineMember)* )
enumMember    := Name                    // value == name
               | Name text-to-eol        // string enum: first word = name, rest = value, no quotes
               | Name '=' integer        // integer enum
inlineMember  := Name '=' literal        // single-line form: string values MUST be quoted ' or "
                                         // asymmetry → Q10
structDecl    := 'struct' Name  BLOCK( field* )
field         := Name ['?'] Type ['=' literal]      // '?' = optional; default only with '?' (→ Q11)
constDecl     := 'const' Name Type '=' literal
paramDecl     := 'param' Name Type                  // module-level parameter dictionary
errorDecl     := 'error' Name  BLOCK( prose* | field* )
busDecl       := 'bus' Name
channelDecl   := 'channel' Name Type 'over' Name    // Type = envelope; last Name = bus
eventDecl     := 'event' Name Type 'via' Name       // Type = payload; last Name = channel

componentDecl := kind Name ['extends' Name] ['implements' Name] ['satisfies' Name]   // (→ Q8, Q31)
                 BLOCK( classSection* member* )
kind          := 'class' | 'api' | 'component' | 'executable'
interfaceDecl := 'interface' Name  BLOCK( ( 'op' header opBody | 'prop' propDecl | 'readonly' propDecl )* )

classSection  := 'uses:' ( 'none' | list )
               | 'listens:' list
               | 'states:' BLOCK( chain* )
               | 'invariants:' BLOCK( condLine* )
chain         := stateName ( '->' stateName )+      // state names may contain spaces

member        := property | lifecycle | operation | handler
property      := ( 'state' | 'prop' | 'readonly' ) propDecl
propDecl      := Name Type [ BLOCK( accessor* ) ]
accessor      := ( 'get()' | 'set(value)' ) opBody  // no types, no return type
lifecycle     := ( 'constructor(' [params] ')' | 'init(' [params] ')' | 'destructor()' ) opBody
operation     := ['static'] ( 'op' | 'fn' ) header opBody
               | ( 'op' | 'fn' ) Name opBody         // override: no params, no return type (§10.3)
header        := Name '(' [params] ')' '->' ['deferred'] Type
params        := param ( ',' param )*
param         := Name Type                           // 1. classic
               | Name                                // 2. type from param dictionary
               | Type                                // 3. positional only, name never referenced
               | Name Type '=' literal               // 4. default ⇒ optional
handler       := 'when' Name '(' [Name [',' Name]] ')' opBody   // 1st = payload, 2nd = envelope
opBody        := BLOCK( section* )                   // sections: §8
condLine      := ['#Name'] ( formalCondition | prose )
```

## 6. Declarations — one example each

```
type ItemId string
	minLen 5
	maxLen 10
	startsWith ITM
	regexp /[a-f0-9]+$/        // applies to the WHOLE value

type Identifier integer | string

enum Status string
	ready gotowe
	waiting oczekuje na uruchomienie
enum Month string
	jan
	feb
enum Location string gdynia = 'Gdynia', london = 'London'
enum Flag integer
	read = 1
	write = 2
enum SecondaryFlag integer allowed = 1, denied = 2

struct Item
	id ItemId
	amount ItemAmount
	wrapAsGift? bool
	addDecorativeRibbon? bool = false

const MAX_AMOUNT integer = 100

param itemId ItemId
	fn checkIfInCart(itemId) -> bool     // type inferred from the dictionary

error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum
error ParseError
	line integer
	column integer

bus RabbitInstance1
channel orderEvents EventEnvelope over RabbitInstance1
event AddedToCart Item via orderEvents
event ScreenClear void via orderEvents
```

Semantics:

- **Optionality is abstract** ("may be absent"); rendering (`undefined`/`null`/`Option`) is the target's business.
- **`param`** lets operations use the bare name and omit the type; keeps naming consistent across the spec.
- **`error`** — single catalog: every error returned in a `Result<T, E>` **and** every thrown exception must be declared (E01). Whether an operation throws or returns a given error is that operation's contract (`throws:` / signature).
- **`bus`** = concrete broker instance (RabbitMQ, Valkey, in-process emitter). **`channel`** = queue/exchange within one bus; its type is the envelope listeners receive. **`event`** = payload type + channel. Tooling reports which channels each component needs (M4).

## 7. Components and members

### 7.1 Kinds

| Kind | Meaning |
|---|---|
| `class` | a class in the target language |
| `api` | remotely callable surface, crosses environment boundaries |
| `component` | technically unspecified part of the system |
| `executable` | a binary to run |

Catalog open but *defined*; likely criterion for a new kind: its invocation model (→ Q18).

**`api` restrictions** (E12): primitive parameter and return types only (→ Q5) —
values are serialized, so the implementor must `convert` and thereby validate;
no `throw`/`throws:`; no `static`; no `deferred` (transport asynchrony is not
part of the contract).

**`uses:`** — every component this one depends on; `call dependency.method()`
requires `dependency` in `uses:` (E09) — not for `self`/`super`; `uses: none`
allowed; missing section is W01. Tooling derives the dependency graph (M5).
(Naming of `dependency` → Q6.)

### 7.2 Members

| Declarator | Visibility | Header | Body | Notes |
|---|---|---|---|---|
| `state` | private | `Name Type` | — | property (→ Q3) |
| `prop` | public rw | `Name Type` | `get()` / `set(value)` opBodies | |
| `readonly` | public ro | `Name Type` | `get()` only | `set` under `readonly` = E03 |
| `constructor` | — | `(params)`, no return type | sections | like an `op` |
| `init` | private | `(params)`, no return type | sections | object not creatable with `new` (singleton); with `constructor` in one class = E04; M1 |
| `destructor` | — | `()` — no params, no return | sections | target's standard mechanism, else ask project owner; M2 (JS: `using`) |
| `op` | public | `header` | sections | not overloadable (E07) |
| `fn` | private | `header` | sections | overloadable; overloads grouped consecutively (E07) |
| `static op/fn` | as above | | | not on `api` (E12); on properties → Q31 |
| `when` | — | `Name(payload, envelope)` | sections | invoked by event arrival on a listened channel; may declare only the params it uses (§10.5, → Q32) |

Rules:

- One member namespace: redeclared property; `fn`/`op` named like a property; parameter named like a property/method — all E02.
- Return type is always required on `op`/`fn`, also with a default parameter (E08). Parameter form 3 (type only) only when positional and never referenced in sections.
- Getters/setters MUST use the target language's native mechanism where it exists; else project convention (`_version` + `getVersion`/`setVersion`).
- Which sections apply to `constructor`/accessors/`when` → Q22.

## 8. Contract sections

All optional unless a rule says otherwise. `op` level unless marked class.

| Section | Level | Content | Rules |
|---|---|---|---|
| `requires:` | op | caller obligations: condLines; formal phrase `state is <name>` (§10.4) | |
| `guarantees:` | op | implementation obligations: prose | |
| `guarantees <named>[:]` | op | named guarantee, v1: `purity`, `idempotency`; colon omitted when nothing follows (→ Q12) | `purity` + `effects:` = E06 |
| `effects:` | op | impact on environment: prose | neither `effects:` nor `guarantees purity` = W02 |
| `steps:` | op | mandatory implementation elements, **in the given order** (→ Q25); vocabulary §9 | |
| `should:` | op | loose body: *what*, not *how*/order; §9 keywords still bind (`throw`, `emit`) | |
| `example:` | op | inputs → expected results, prose or literals (→ Q14) | |
| `deprecated:` | op (item) | must name the replacement (→ Q22) | M3 |
| `throws:` | op | error list (→ Q16) | every `throw X` needs `X` here — E05; banned on `api` — E12 |
| `emits:` | op | event list (→ Q16) | every `emit E(...)` needs `E` here — E05; in `should:` as in `steps:` |
| `invariants:` | class | conditions holding between any two `op` invocations; condLines | |
| `uses:` | class | §7.1 | E09, W01 |
| `listens:` | class | channels (§10.5) | |
| `states:` | class | transition chains (§10.4) | |

## 9. Steps vocabulary

Lines in `steps:` (and, where applicable, `should:`) are formal if they use a
phrase below; anything else is prose (→ Q1).

| Phrase | Meaning |
|---|---|
| `call self.method(args)` / `call .method(args)` | invoke own method; `self` = `this`; leading dot suffices |
| `call dependency.method(args)` | invoke a dependency (`uses:`, E09) |
| `convert x to Type` | primitive → complex; implementor handles casting **and validation** |
| `if <cond>` + block / `else` | branching; cond formal or prose (→ Q24) |
| `if <cond> -> <action>` | single-line conditional |
| `throw X` | raise `X`; `X` in `throws:` (E05) |
| `emit E(payload)` | emit `E`; `E` in `emits:` (E05); payload matches event type |
| `return err X` | return a `Result` carrying error `X` |
| `on X -> <action>` | handler for error `X` of the preceding `call`; `on error` = catch-all (→ Q23) |
| `transition to <state>` | state-machine transition (§10.4) |
| `super(...)` / `super.method()` | parent calls (§10.3) |
| ```` ```code``` ```` | reference-language fragment |

**Identifier capture.** Words in step lines matching a `state`/`prop`/`param`
name are references to them — `contents push` refers to `contents` (→ Q15).

## 10. Semantic rules

### 10.1 `deferred`

`-> deferred T`: asynchronous result; mechanism-agnostic (Promise, Future,
goroutine+channel, …); composes with `Result` (`-> deferred Result<true, E>`).
**Propagation**: if `steps:`/`should:` `call`s a `deferred` function, the caller
must be `deferred` (E11) — except an `api` op, which cannot be `deferred` at
all (→ Q7).

### 10.2 Errors

- `throws: X` + `throw X` in body — exception path.
- `-> Result<T, E>` + `return err X` — returned path; `E` may be a union.
- Both may combine in one op (transport failures thrown, domain failures returned).
- Caller side: `on X -> action` lines under the `call`; `on error` catch-all; `TBD` allowed as action.

### 10.3 Inheritance and interfaces

| Keyword | Meaning |
|---|---|
| `extends` | inherits implementation, may extend it |
| `implements` | inherits definition, own implementation |
| `satisfies` | "accidentally" conforms to an interface |

- Override header MUST omit parameters and return type: `op add` (E13) (→ Q21).
- `super(...)` — parent's version of *the method being overridden*; `...` passes parameters through in declaration order.
- `super.method()` — named parent method; E10 unless the current class overrides `method`; otherwise write `self.method()` / `.method()`.
- `interface`: only `op`, `readonly`, `prop`; ops may have `should:` but never `steps:` (E14). Conformance rules → Q8.

### 10.4 State machines

`states:` lists permitted transitions (`a -> b`; chain `a -> b -> a` = several
transitions; names may contain spaces). `requires: state is <name>` restricts
invocation to that state; `steps: transition to <name>` marks the change; the
transition must be permitted by `states:`.

### 10.5 Event listeners

`listens: <channel>` subscribes the component. `when Event(payload, envelope)`
handles arrivals: parameter 1 typed by the `event` declaration, parameter 2 by
the `channel` declaration; a handler may declare only the parameters it uses.

## 11. Diagnostics (normative)

| ID | Rule | Ref |
|---|---|---|
| E01 | referenced type, error, or event not declared | §4, §6 |
| E02 | redeclared property; `fn`/`op` named like a property; parameter named like a member | §7.2 |
| E03 | `set` section under `readonly` | §7.2 |
| E04 | both `init` and `constructor` in one class | §7.2 |
| E05 | `throw X` without `X` in `throws:`; `emit E` without `E` in `emits:` | §8 |
| E06 | `effects:` combined with `guarantees purity` | §8 |
| E07 | overloading an `op`; overloaded `fn` headers not grouped consecutively | §7.2 |
| E08 | parameter with default value but missing return type | §7.2 |
| E09 | `call dependency.method()` with `dependency` absent from `uses:` | §7.1 |
| E10 | `super.method()` when `method` is not overridden in this class | §10.3 |
| E11 | non-`deferred` function `call`s a `deferred` one (outside `api` ops) | §10.1 |
| E12 | `api` op that is `static`, `deferred`, uses complex types, or throws | §7.1 |
| E13 | override header repeats parameters or return type | §10.3 |
| E14 | `steps:` inside an `interface` | §10.3 |
| W01 | missing `uses:` section (strict mode) | §7.1 |
| W02 | operation with neither `effects:` nor `guarantees purity` (severity TBD → Q17) | §8 |
| M1 | class using `init` instead of `constructor` | §7.2 |
| M2 | class with a `destructor` (e.g. JS `using`) | §7.2 |
| M3 | chains of `deprecated` usage | §8 |
| M4 | channels each component requires access to | §6 |
| M5 | component dependency graph from `uses:` | §7.1 |

`TBD` never produces a diagnostic (§3).

## 12. Reserved for future versions

Per-fence language switching (```` ```python ````); `since` / `experimental`
maturity markers; `import`.

## Appendix A: complete example

Self-consistent; every referenced type, error, event, and component is declared.
Comments marked `Qn` touch open questions.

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

enum Status string
	ready gotowe
	waiting oczekuje na uruchomienie

enum Flag integer
	read = 1
	write = 2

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
error InvalidCredentials
	~ login/password pair rejected

interface ItemContainer
	op add(item object) -> bool
		should:
			~ store the item so that contains(item.id) returns true

class ShoppingCart implements ItemContainer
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

class LimitedCart extends ShoppingCart
	uses: none

	op add
		steps:
			call self.validateLimitedAmount(item.amount)
			super(...)
		effects:
			~ as ShoppingCart.add

	fn validateLimitedAmount(amount ItemAmount) -> bool
		guarantees purity

api CartApi
	uses: ShoppingCart

	op addItem(itemId string, amount integer) -> Result<bool, TooMuch>    // Result on api → Q5
		steps:
			convert itemId to ItemId
			convert amount to ItemAmount
			~ build Item from itemId and amount
			call ShoppingCart.add(item)                                    // dependency naming → Q6
				on TooMuch -> return err TooMuch
		effects:
			~ delegates to ShoppingCart

class UserStateManager
	uses: none
	states:
		anonymous -> logged in -> anonymous

	op login(login string, password string) -> deferred bool
		requires:
			state is anonymous
		steps:
			call .validateCredentials(login, password)
			if ~ credentials valid
				transition to logged in
		effects:
			~ changes session state

	fn validateCredentials(login string, password string)
		-> deferred Result<true, InvalidCredentials>
		effects:
			~ reads user store

class StorageManager
	uses: none
	listens: orderEvents

	when AddedToCart(item, event)
		steps:
			~ decrease stock for item.id
		effects:
			~ writes to stock db
```
