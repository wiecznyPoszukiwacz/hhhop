# R6 — Index and tables

Where each word of the language is introduced, and the tables that gather what
the hops introduce piece by piece. Everything here repeats a rule stated in a
hop and adds nothing to it.

## Step phrases

| Phrase | Meaning |
|---|---|
| `call self.method(args)` | invoke a method of this component; `self` is `this` of PHP/JS |
| `call .method(args)` | same — `self` is optional, a leading dot suffices |
| `call dependency.method(args)` | invoke a dependency's method (§11.1) |
| `use <component>` | the implementation draws on this dependency here, method unspecified — a step above `call`; optional trailing prose adds context (`use Logger ~ for the audit trail`); no `on X`, and inherited exceptions (§10.4) do not flow through it |
| `convert x to Type` | convert a value from a primitive to a complex type; the implementor must handle casting **and validation**. From this step on `x` is of `Type` — the name is rebound, and later steps rely on the narrower type |
| `if <condition>` / `else` | branching; the condition may be formal, prose (`if ~ credentials valid`), or a fence (§8.6) |
| `if <condition> -> <action>` | single-line conditional action |
| `match <x>` | branch on which case of a `variant` (§23.2), or which member of an `enum` (§5.3), `<x>` is — a known identifier or prose; the `case` lines stand indented underneath |
| `case <name> as <x>` | one branch of a `match`: a single-line action (`case <name> -> <action>`) or an indented body; `as <x>` is optional and names the case's payload; `else` covers the cases not named |
| `iterate over <xs> as <x>` | loop over `<xs>` — a known identifier, prose, or a call in any dotted form (`iterate over Lexer.tokens(source) as token`) — with the loop's body indented underneath (like under `if`); `as <x>` is optional and names the element. A call subject follows the `call` rules (§11.1, §18.2); its `on X` handlers (§10.1) stand directly under the loop header, ahead of the body |
| `in parallel` | the steps indented underneath have no order between them and all must finish before the next step (§18.3) |
| `iterate over <xs> as <x> in parallel` | the loop's runs have no order between them and all must finish before the next step (§18.5) |
| `throw X` | raise exception `X` at this point (§9.2) |
| `emit E(payload)` | emit event `E` with the given payload at this point (payload must match the event's payload type); a bare `emit E` leaves the payload's source to the implementor |
| `fail with X` | return error `X` as the failure outcome (§9.4) |
| `yield <value>` | hand over `<value>` as the next element of a `stream` operation (§19.1) — the same value forms as `return <value>`; legal only where the header says `stream` |
| `return <value>` | return a value: a literal, a known identifier, prose (`return ~ the sorted list`), or a fence |
| `return` | return without a value — early exit; the natural form for `-> void` |
| `return .method(args)` | return the call's result; `call` rules apply (§11.1, `on X`, §18.2) — also with `dependency.` or an explicit `call` |
| `on X -> <action>` | handler for error `X` of the preceding `call` (§10.1) |
| `transition to <state>` | state-machine transition (§22.2) |
| `super(...)` / `super.method()` | parent calls (§15.3) |

## Kinds

| Kind | What is particular to it | Section |
|---|---|---|
| `class`, `component`, `service`, `executable` | nothing beyond the rules for every component | §2.2 |
| `utility` | only `op`, `fn` and `hlpr` members, the contract sections and `uses:`; no property declarator, no `init` or `deinit`, no `kept` parameter, no `invariants:`, `protocol:`, `concurrency:`, `states:`, `listens:` or `when`; every member is implicitly pure, so no `effects:`, `emits:` or `emit` | §13.4 |
| `external` | must be declared; its members are optional and partial; `on error` on its calls is allowed but never required | §11.3 |
| `interface` | only `op`, `readonly` and `prop` members; of the component-level sections `example:`, `invariants:`, `protocol:`, `visibility:`, `stage:`, `concurrency:` and `additions:`; local `param`, `ref` and `term` declarations; no `uses:`; operations may carry `should:` and `must:`, never `steps:` | §15.4 |
| `pattern` | every member is a role; under a role prose and `should:`, never `steps:` or `must:`; enters no relation but `follows` | §16.1 |
| `app` | at most one per corpus; nothing depends on it; the only home of environment-event handlers; public by nature | §11.4, §21.7, §26.3 |
| `api` | serializable parameter and return types only; no `throw` or `throws:`, no `deferred`, no `view`, no `-> self`, no `&` or `kept` parameters; public by nature | §24.1, §26.3 |

## Declarations

| Declaration | Declares | Section |
|---|---|---|
| `reference lang` | the reference language of the corpus | §4.2 |
| `type` | a named type: a base type plus constraint lines | §5.1 |
| `enum` | a base type and a closed set of named members | §5.3 |
| `struct` | a record of typed fields | §5.4 |
| `variant` | a value that is exactly one of a closed set of named cases | §23.2 |
| `const` | a constant | §5.5 |
| `param` | an entry of the parameter dictionary | §6.2, §25.1 |
| `ref` | a note | §25.2 |
| `term` | a domain term | §25.3 |
| `error` | an error, thrown or returned | §9.1 |
| `bus`, `channel`, `event` | a broker, a channel within it, an event on the channel | §21.1 |
| a kind keyword | a component | §2.1, §2.2 |

## Members

| Member | What it is | Section |
|---|---|---|
| `state` | private property | §2.3 |
| `prop` | public property, read-write by default | §2.3 |
| `readonly` | public property that can only be read | §2.3 |
| `tool` | private member holding an out-of-domain executor | §12.2 |
| `part` | private member holding a domain component this one is composed of | §12.2 |
| `op` | operation intended to be called from outside the component | §2.4 |
| `fn` | operation intended for the component's own internal use | §2.4 |
| `hlpr` | helper | §2.4 |
| `init`, `deinit` | lifecycle members | §12.1 |
| `when` | handler of an event | §21.5 |
| `get()` | accessor section of a `prop` or `readonly` | §12.4 |
| `set(value)` | accessor section of a `prop`; under a `readonly` it is an error | §12.4 |

## Words of a header

| Word | Where it stands | Section |
|---|---|---|
| `extends`, `implements`, `satisfies` | after a component's name | §15.1 |
| `follows` | after a component's name; at the end of a member's declaration | §16.2, §16.3 |
| `continued` | after a component's name, in every fragment but the head; the head alone carries the description, the relations, `visibility:`, `protocol:`, `stage:` and `concurrency:` | §26.2 |
| `<T>` | type parameters, directly after the declared name | §23.4 |
| `= value` | after a parameter, as its default | §6.1, §6.3 |
| `if <cond>`, `otherwise` | after the parameter list of a `when` handler | §21.6 |
| `&` | before a parameter | §14.2 |
| `kept` | before a parameter | §14.3 |
| `?` | after a type; after a bare parameter name | §4.5, §6.1 |
| `deferred` | after `->` | §18.1 |
| `stream` | after `->` | §19.1 |
| `view` | after `->` | §14.1 |
| `self` | as the return type | §14.4 |
| `never` | as the return type | §17.2 |
| `on fail` | after the return type | §9.4 |
| `delegates` | after an operation's name | §17.3 |
| `supplied`, `managed` | after the type of a `state`, `tool` or `part` member | §12.3 |
| `over`, `via` | in a `channel` and in an `event` declaration | §21.1 |

## Sections

| Section | Stands under | Section |
|---|---|---|
| `requires:` | an operation | §7.2 |
| `guarantees` | an operation | §7.3 |
| `effects:` | an operation | §7.4, §13.2 |
| `example:` | an operation; a component, where it holds scenarios | §7.5, §22.5 |
| `invariants:` | a component | §7.6 |
| `params:` | an operation | §6.4 |
| `steps:`, `must:`, `should:` | an operation | §8.1 |
| `throws:` | an operation | §9.2 |
| `uses:` | a component | §11.1 |
| `logs:` | an operation or a component | §13.3 |
| `pace:` | a `stream` operation | §19.5 |
| `concurrency:` | a component | §20.3 |
| `delivery:` | a channel | §21.2 |
| `emits:` | an operation; §26.2 also names it among the component-level list sections | §21.3, §21.4, §26.2 |
| `listens:` | a component | §21.5 |
| `states:` | a component | §22.1 |
| `protocol:` | a component | §22.3 |
| `visibility:` | a component | §26.3 |
| `stage:` | a member or a component | §27.1 |
| `deprecated:` | the item it marks | §27.2 |
| `additions:` | a file or a component | §27.3 |

## Named guarantees

| Guarantee | Section |
|---|---|
| `purity` | §13.1 |
| `read-only` | §13.1 |
| `semi-purity` | §13.1 |
| `idempotency` | §7.3 |
| `cancellation` | §20.1 |
| `atomicity` | §20.2 |

## Index

| Word | Section |
|---|---|
| `` ``` `` | §8.6 |
| `#Name` | §7.7 |
| `&` | §14.2 |
| `*` | §22.3 |
| `+` | §22.3 |
| `->` | §2.4 |
| `//` | §1.3 |
| `<T>` | §23.4 |
| `=` | §6.1, §6.3 |
| `?` | §4.5, §6.1, §22.3 |
| `\|` | §9.4, §21.4, §22.3, §23.1 |
| `~` | §1.4 |
| `abstract` | §R4 |
| `additions:` | §27.3 |
| `api` | §24.1 |
| `app` | §11.4 |
| `Array<T>` | §4.3 |
| `as` | §8.3, §23.3 |
| `ask` | §27.3 |
| `atomicity` | §20.2 |
| `backpressure` | §19.5 |
| `best-effort` | §21.2 |
| `bool` | §4.3 |
| `bus` | §21.1 |
| `bytes` | §4.3 |
| `call` | §8.2 |
| `cancellation` | §20.1 |
| `case` | §23.3 |
| `channel` | §21.1 |
| `class` | §2.2 |
| `component` | §2.2 |
| `concurrency:` | §20.3 |
| `concurrent` | §20.3 |
| `const` | §5.5 |
| `contains` | §5.2 |
| `continued` | §26.2 |
| `convert` | §8.4 |
| `deferred` | §18.1 |
| `deinit` | §12.1 |
| `delegates` | §17.3 |
| `delivery:` | §21.2 |
| `deprecated:` | §27.2 |
| `Dict<K, V>` | §23.5 |
| `duration` | §4.4 |
| `effects:` | §7.4, §13.2 |
| `else` | §8.3, §23.3 |
| `emit` | §21.3 |
| `emits one of:` | §21.4 |
| `emits:` | §21.3 |
| `endsWith` | §5.2 |
| `enum` | §5.3 |
| `error` | §9.1 |
| `event` | §21.1 |
| `example:` | §7.5, §22.5 |
| `exclusiveMax` | §5.2 |
| `exclusiveMin` | §5.2 |
| `executable` | §2.2 |
| `experimental` | §27.1 |
| `extends` | §15.1 |
| `external` | §11.3 |
| `fail with` | §9.4 |
| `float` | §4.3 |
| `fn` | §2.4, §4.3 |
| `follows` | §16.2, §16.3 |
| `format` | §5.2 |
| `get()` | §12.4 |
| `guaranteed` | §21.2, §R4 |
| `guarantees` | §7.3 |
| `h` | §4.4 |
| `hlpr` | §2.4 |
| `i64` | §5.2 |
| `IDC` | §3.1 |
| `idempotency` | §7.3 |
| `IDK` | §3.1 |
| `if` | §8.3, §21.6 |
| `ignore` | §10.2 |
| `IMPL` | §3.1 |
| `implements` | §15.1 |
| `import` | §1.2, §R4 |
| `in parallel` | §18.3, §18.5 |
| `init` | §12.1 |
| `instant` | §4.4 |
| `integer` | §4.3, §5.2 |
| `interface` | §15.4 |
| `internal` | §26.3 |
| `invariants:` | §7.6 |
| `iterate over` | §8.3 |
| `kept` | §14.3 |
| `length` | §5.2 |
| `listens:` | §21.5 |
| `logs:` | §13.3 |
| `lossy` | §19.5 |
| `lowercase` | §5.2 |
| `managed` | §12.3 |
| `Map` | §23.5 |
| `match` | §23.3 |
| `max` | §5.2 |
| `maxItems` | §5.2 |
| `maxLen` | §5.2 |
| `min` | §4.4, §5.2 |
| `minItems` | §5.2 |
| `minLen` | §5.2 |
| `ms` | §4.4 |
| `multipleOf` | §5.2 |
| `must:` | §8.1 |
| `never` | §17.2 |
| `no` | §27.3 |
| `none` | §11.1 |
| `nonEmpty` | §5.2 |
| `nonNegative` | §5.2 |
| `NT` | §25.2 |
| `on` | §10.1 |
| `on *` | §10.3 |
| `on error` | §10.1 |
| `on fail` | §9.4 |
| `on-demand` | §19.5 |
| `one of` | §21.4 |
| `oneOf` | §5.2 |
| `op` | §2.4 |
| `otherwise` | §21.6 |
| `over` | §21.1 |
| `pace:` | §19.5 |
| `param` | §6.2, §25.1 |
| `params:` | §6.4 |
| `part` | §12.2 |
| `pattern` | §16.1 |
| `Pattern.role` | §16.3 |
| `PICK` | §3.1 |
| `planned` | §27.1 |
| `positive` | §5.2 |
| `precision` | §5.2 |
| `prop` | §2.3 |
| `protocol:` | §22.3 |
| `public` | §26.3 |
| `purity` | §13.1 |
| `read-only` | §13.1 |
| `readonly` | §2.3 |
| `Record` | §23.5 |
| `REF` | §25.2 |
| `ref` | §25.2 |
| `reference lang` | §4.2 |
| `regexp` | §5.2 |
| `requires:` | §7.2 |
| `return` | §8.4 |
| `s` | §4.4 |
| `satisfies` | §15.1 |
| `scenario` | §22.5 |
| `secret` | §23.7 |
| `SEE` | §7.7 |
| `Self` | §14.5 |
| `self` | §8.2, §14.4 |
| `semi-purity` | §13.1 |
| `serial` | §20.3 |
| `service` | §2.2 |
| `set(value)` | §12.4 |
| `should:` | §8.1 |
| `since <version>` | §27.1, §R4 |
| `stage:` | §27.1 |
| `startsWith` | §5.2 |
| `state` | §2.3 |
| `state is` | §22.2 |
| `states:` | §22.1 |
| `static` | §R4 |
| `stdlib` | §11.3 |
| `steps:` | §8.1 |
| `stream` | §19.1 |
| `string` | §4.3 |
| `struct` | §5.4 |
| `super` | §15.3 |
| `supplied` | §12.3 |
| `T extends …` | §23.4, §R4 |
| `T[]` | §4.3 |
| `TBD` | §3.1 |
| `term` | §25.3 |
| `throw` | §9.2 |
| `throws:` | §9.2 |
| `tool` | §12.2 |
| `transition to` | §22.2 |
| `trimmed` | §5.2 |
| `type` | §5.1 |
| `u32` | §5.2 |
| `u64` | §5.2 |
| `unbounded` | §19.5 |
| `unguarded` | §20.3 |
| `unique` | §5.2 |
| `uppercase` | §5.2 |
| `use` | §11.2 |
| `uses:` | §11.1 |
| `utility` | §13.4 |
| `variant` | §23.2 |
| `via` | §21.1 |
| `view` | §14.1 |
| `visibility:` | §26.3 |
| `void` | §4.3 |
| `when` | §21.5 |
| `yes` | §27.3 |
| `yield` | §19.2 |
