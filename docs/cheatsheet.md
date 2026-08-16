# hhhop cheatsheet (spec v1)

One page. Details: `spec/hhhop-spec-v1.md` (§ references below).

## File model
All `.hhhop` files in a directory tree are one spec; no imports; declaration
order irrelevant (§2). Structure = indentation. `//` comment (decoration only,
never contract content); `~` prose (tilde optional when unambiguous);
` ```expr``` ` fence = reference-language snippet (default TypeScript);
`#Label` labels a line, referenced as `SEE.Label` (§3).

## Placeholders (§3.6)
`TBD` author will decide · `IMPL` implementor decides, reports back ·
`IDC` implementor decides, no report · `IDK` nobody knows, discuss ·
`PICK` implementor picks among existing options · `REF.name` detail lives in
`ref name` note · `NT.name` attaches note without replacing anything.
Any placeholder can stand in place of any element (type, param, step, member).

## Types (§5)
```
type ItemId string          // constrained type; constraint lines under it
	minLen 5
	startsWith ITM
type Identifier integer | string
enum Status string          // first word = member name, rest = value
	ready gotowe
struct Item
	id ItemId
	wrapAsGift bool?         // ? = optional; = default also implies optional
const MAX_AMOUNT integer = 100   // compound values as JSON
param itemId ItemId         // dictionary: ops may write (itemId) w/o type
ref sorting                 // named note for REF./NT. markers
	~ long prose here
```
TypeScript type notation verbatim: `|`, `?`, `Map<K,V>`, `T[]`, `fn(A) -> B`.
Type names Capitalized, params/props lowercase, consts SCREAMING_CASE.

## Errors (§6)
```
error TooMuch
	~ description or payload fields
```
Thrown: `throws: X` (section) or `throw X` (exact point in body).
Returned: `-> bool on fail X | Y` (a Result, not a union); body: `fail with X`.
Caller handling: `on X -> action`, `on error -> ...` under a `call`.
An `op` must declare everything it lets escape; `fn`/`hlpr` propagate silently.

## Events (§7, §17)
```
bus MainBroker
channel orderEvents Envelope over MainBroker
event AddedToCart Item via orderEvents
```
Emit: `emits: E` or body `emit E(payload)`. Listen: `listens: channel` and/or
`when AddedToCart(payload, envelope)` members, optional filter
`when E(p) if p.amount > 10`, default handler `when E(p) otherwise`.

## Components (§8)
Kinds: `class`, `api` (remote surface, primitives only, no throw/deferred/
view/&), `component`, `executable`, `service`, `utility` (pure, stateless),
`external` (outside dependency, partial members), `pattern` (adopted via
`follows`), `app` (the whole application, max one). `stdlib` needs no
declaration. Prose right under the header = component description (≤4 sentences).

```
class ShoppingCart extends Base implements Iface follows Singleton
	uses: none                    // or list; body `call X.m()` also counts
	state contents Item[]         // private
	prop build integer            // public read-write; get()/set(value) sections
	readonly version integer      // public read-only
	init(capacity integer)        // lifecycle; deinit() likewise
	invariants:
		#NoDuplicates no two items share an id
```

## Operations (§11)
```
	op add(item object) -> bool         // op = for outside callers
	fn check(itemId) -> bool            // fn = internal; type from param dict
	hlpr fmt(id ItemId) -> string       // helper: use wherever it fits
	op fill(&buffer Cell[]) -> void     // & = mutates the argument
	fn f(amount ItemAmount = 30)        // default ⇒ optional; no -> ⇒ void
```
Return modifiers: `-> deferred T` (async), `-> view T` (live view; default is
owned copy), `-> self` (fluent, returns receiver), `-> never`, `-> T?`.
Order: `-> deferred view T on fail X`. Overloads must be grouped.
Override header repeats nothing: `op add` + `super(...)` passes params through.

## Contract sections (§12)
Under an op: `requires:` (caller's obligations), `guarantees:` (+ named:
`guarantees purity` / `semi-purity` / `idempotency:`), `effects:` (env impact —
each op needs effects: OR purity OR semi-purity), `steps:` (mandatory, ordered),
`must:` (mandatory, unordered), `should:` (suggestion), `example:`,
`deprecated:` (replacement required), `throws:`, `emits:`, `logs:`.
Component-level: `invariants:`, `uses:`, `listens:`, `states:`,
`protocol: connect (query | execute)* close`, `logs:`, `additions:`.
One-line form: `should: do the thing`. Same-kind sections concatenate.

## Steps vocabulary (§13) — anything else is prose
```
call .method(args)            // self-call; `call` word optional, dot suffices
call dep.method(args)         // dependency call
use Logger ~ for audit        // dependency, method unspecified
convert x to Item             // cast + validate
if <cond> -> throw TooMuch    // cond may be prose or ```fence```
iterate over lines as line    // body indented underneath
emit E(payload) · throw X · fail with X · return <value> · return .m()
on X -> action                // under a call
transition to logged in       // state machines (§16); requires: state is <name>
super(...) · super.method()
```

## State machines (§16)
```
	states:
		anonymous -> logged in -> anonymous     // chains allowed; spaces in names
```
Graph = `states:` chains ∪ `transition to` in bodies. `requires: state is X`
never introduces a state.

## Rules of thumb
- Prefer declarations over inline placeholders: `type UserData IMPL`.
- Prose is a first-class contract; write `~` when in doubt.
- `hhhop check --strict <path>` before sharing; warnings are advisory.
