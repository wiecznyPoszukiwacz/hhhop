# R1 — Diagnostics

Rules stated throughout this document, collected for tooling authors.

There are two severities: **error** and **warning**. Where the document
calls a combination of declarations a **contradiction** — two statements
that cannot both hold, such as `effects:` under `guarantees purity`
(§13.2) — the word names the *kind* of the defect, not a third severity:
every contradiction is an error, and appears in the table below.

**Errors**

| Rule | Section |
|---|---|
| referenced type, error, event, channel, bus, `ref` note, `param` entry, component, or `pattern` is not declared | — |
| two files carrying a corpus-wide directive; a directive repeated with a different value | §26.1 |
| duplicate label definition; `SEE` reference to an undefined label | §7.7 |
| a marker word (`TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`, `SEE`) declared as an identifier | §3.3 |
| repeated enum member name; repeated struct field name | §5.3, §5.4 |
| `enum` base other than `string` or `integer` | §5.3 |
| `const` value that does not parse, mismatches the declared type, or violates its constraints | §5.5 |
| a `param` name resolving to entries of different types in several files | §25.1 |
| `self` return type in a union or combined with `view` | §14.4 |
| `Self` or a marker word bound as a type parameter | §23.4 |
| the same word declared for two `term`s in one scope | §25.3 |
| repeated `variant` case name | §23.2 |
| `match` that neither names every case nor ends in `else`; a `case` naming something the variant does not declare; `as <x>` on a case without a payload | §23.3 |
| `pattern` referenced outside `follows` (`uses:`, `call`/`use` target, `extends`/`implements`/`satisfies`) | §16.1 |
| `steps:` or `must:` under a role of a `pattern` | §16.1 |
| second `app` declaration in the corpus | §11.4 |
| `app` referenced as a dependency (`uses:`, `call`/`use` target, `extends`/`implements`/`satisfies`) | §11.4 |
| environment-event `when` handler outside `app` | §21.7 |
| `utility` declaring anything that presupposes an instance or state — `effects:`, `emits:`, a body `emit`, a property declarator (§2.3, §12.2), `init`/`deinit`, a `kept` parameter, `invariants:`, `protocol:`, `concurrency:`, `states:`, `listens:`/`when` | §13.4 |
| a `continued` fragment repeating what the head declares; a `continued` fragment whose head does not exist | §26.2 |
| `api` op that is `deferred`, returns a `view` or `self`, takes a `&` or `kept` parameter, uses a non-serializable parameter or return type, or throws | §24.1 |
| `set` section under `readonly` | §12.4 |
| `supplied` and `managed` on one member | §12.3 |
| redeclared property name; `fn`/`op`/`hlpr` named like a property; parameter named like a member | §2.5 |
| `init` declaring a return type; `deinit` declaring parameters or a return type | §12.1 |
| `never` in a union or after `deferred`; a formal `return` step in a `-> never` operation | §17.2 |
| qualified enum member whose enum is undeclared, whose member does not exist, or whose enum is not the declared type | §6.3 |
| `kept` used as a parameter name | §14.3 |
| overloaded `fn`/`hlpr`/`op` headers not grouped | §17.1 |
| delegate header carrying parameters or a return type | §17.3 |
| `yield` outside a `stream` operation; `return <value>` in a `stream` operation; `self` or `never` as a stream's element type | §19.1, §19.2 |
| `uses: none` alongside named entries | §7.1 |
| `effects:` combined with `guarantees purity` or `guarantees read-only`; two of `purity`, `read-only`, `semi-purity` on one operation | §13.2 |
| component-level `example:` scenario the `protocol:` expression rejects | §22.5 |
| call step in a component-level `example:` standing outside a `scenario` block | §22.5 |
| `scenario` without a name | §22.5 |
| repeated `scenario` name within one component | §22.5 |
| empty `deprecated:` section (no replacement described) | §27.2 |
| a body emitting two events of one `one of` group in the same run | §21.4 |
| `protocol:` expression naming an operation the component neither declares nor inherits | §22.3 |
| `logs:` alongside `guarantees purity` or `guarantees read-only` | §13.3 |
| `visibility: internal` on an `api` or an `app` | §26.3 |
| `params:` entry naming no parameter of the operation's header | §6.4 |
| `stage: planned` alongside `deprecated:` | §27.1 |
| empty `stage:` section; a `stage:` value outside the defined list | §27.1 |
| `pace:` under an operation that is not a `stream`; empty `pace:` section; a `pace:` value outside the defined list | §19.5 |
| empty `concurrency:` section; a `concurrency:` value outside the defined list | §20.3 |
| non-`deferred` function `call`s a `deferred` one (outside `api` ops) | §18.2 |
| cycle in the `extends`/`implements`/`follows` graph | §15.1 |
| `super.method()` when `method` is not overridden in this class | §15.3 |
| override header that repeats parameters or return type | §15.2 |
| `steps:` inside an `interface` | §15.4 |
| `follows <role>` naming a role that no followed pattern declares | §16.3 |
| `follows <role>` on a member of a component that follows no pattern | §16.3 |
| bare `follows <role>` where two followed patterns declare a role of that name (the qualified `Pattern.role` is required) | §16.3 |
| branch of an `in parallel` block referring to a name bound in a sibling branch | §18.3 |
| two different additions policies for the same element in one scope | §27.3 |

**Warnings**

| Rule | Section |
|---|---|
| `Record` whose key type the reference language rejects, or a `Map` keyed by a compound type — use `Dict` | §23.5 |
| empty dependency list with no `uses: none` (strict mode) | §11.1 |
| role of a followed `pattern` claimed by no member of the follower (strict mode) | §16.3 |
| operation with none of `effects:`, `guarantees purity`, `guarantees read-only`, `guarantees semi-purity` (severity TBD) | §13.2 |
| `otherwise` handler alongside an unfiltered `when` for the same event (can never fire) | §21.6 |
| type parameter shadowing a declared corpus type | §23.4 |
| `in parallel` block with a single branch | §18.3 |
| `call` leaving an error its callee may return without a handler (strict mode) | §10.2 |
| component with `state` or `prop` members and a `deferred` operation or a `when` handler, without a `concurrency:` section (strict mode) | §20.3 |

**Tooling metadata** (informative)

- components with a `deinit` — e.g. JS `using` requirement (§12.1)
- chains of `deprecated` usage (§27.2)
- channels each component requires access to (§21.1)
- the component dependency graph from `uses:` and `call` targets (§11.1)
