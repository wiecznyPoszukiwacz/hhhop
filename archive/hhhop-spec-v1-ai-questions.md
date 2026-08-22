# hhhop spec v1 → v1-ai: open questions and inconsistencies

Companion to `hhhop-spec-v1-ai.md`. Every `→ Qn` marker in that document points
here. **Nothing below is decided** — each entry lists the observation and the
options as seen from the v1 text. Numbering is stable; do not renumber, append.

## A. Lexical / parsing ambiguity

**Q1 — When is `~` optional?** v1: "optional when the linter has no doubt the
line is prose". Undefined for a parser and for an AI reader.
Options: (a) `~` mandatory; (b) formal rule "a line is formal iff its first
token is a steps keyword (`call convert if else throw emit return on transition
super state`), otherwise prose — `~` cosmetic"; (c) keep fuzzy, linter decides.

**Q2 — `#Label` position.** v1: "may appear anywhere in the line, including
mid-text". Collides with `#` inside regexps, prose, hex colours.
Options: (a) line-start only; (b) anywhere, `#` escaped in regexp; (c) as is.

**Q3 — Three meanings of "state".** `state contents Item[]` (private property),
`states:` (machine section), `state is X` (requires phrase). Same word, three
grammatical roles.
Options: rename the property declarator (`field`, `private`, `var`); rename the
phrase (`in state X`); accept the overload.

**Q4 — Builtin type catalog is not closed.** §4 lists `integer float string
Array<T> T[] fn() -> void`; examples additionally use `bool`, `object`, `void`,
`Result<T,E>`, literal `true`. TypeScript's own name is `boolean`, not `bool`.
Also: is `deferred` a type constructor or a header modifier?
Needed: one table of builtin type names, and a statement about `Result`,
`deferred`, `void`, `object`.

**Q5 — `api`: "primitive types only" is undefined.** JSON-serialisable? Arrays
and records of primitives? Is `Result<T,E>` allowed on an `api` op (it must be —
`throws:` is banned there — but v1 does not say so)?

**Q6 — `call dependency.method()`: what is `dependency`?** `uses:` lists
component *names*; is `call ShoppingCart.add()` by type name, or by some
instance name? Where would an instance name be declared?

**Q7 — `deferred` propagation vs `api`.** v1 §14: "the calling function must
itself be deferred — except an op on an api, which cannot be deferred at all".
Two readings: (a) an `api` op MAY call a `deferred` fn and stays un-marked;
(b) an `api` op MAY NOT call a `deferred` fn.

**Q8 — Missing inheritance rules.** No diagnostic for: class `implements` an
interface but lacks one of its `op`s; `extends`/`implements` name not declared
(E01 speaks of types/errors/events, not components); interface extending
interface; multiple `implements`/`satisfies`.

**Q9 — Modality vocabulary.** v1 mixes `MUST`, `must`, `should`, "typically",
"may (or must, where the contract demands it)", "likely criterion".
Option: RFC 2119 (MUST/SHOULD/MAY) consistently; drop hedges or turn them into
Q entries.

## B. Notation consistency

**Q10 — `=` in literals / enum forms.** `const X integer = 100`; struct default
`= false`; integer enum members `read = 1`; multi-line string enum members
*without* `=` (`ready gotowe`); single-line enum requires quotes. (v1 App. B
note 1.)
Options: `=` optional everywhere, value = rest of line; `=` mandatory
everywhere; drop the single-line form.

**Q11 — Optionality of struct fields vs parameters.** Parameter: default value
⇒ optional (form 4). Struct field: `?` marks optional, default is *additional*.
Does a struct field with a default but no `?` count as optional?
Option: unify — default ⇒ optional; `?` = optional without default.

**Q12 — `guarantees purity` without colon.** A one-off syntactic quirk ("colon
omitted when nothing follows"). Options: keep, express as grammar
`guarantees [name][:]`; always require colon.

**Q13 — `over` vs `via`.** `channel … over <bus>`, `event … via <channel>` —
two prepositions for one "carried on" relation. Keep (deliberate distinction) or
unify.

**Q14 — `example:` shape.** Prose today (`~ validateItemId('non-existent') ->
false`). A formal `input -> output` line would be cheap and testable.

**Q15 — Identifier capture in prose.** §13: words matching a `state`/`prop`/
`param` name are references. Informative for tooling, or does it feed
diagnostics? Risk of false positives on common words (`version`, `contents`).

**Q16 — List-valued sections.** `throws: TooMuch`, `emits: AddedToCart`,
`listens: orderEvents`, `uses: none`. Never stated: comma-separated inline?
multi-line indented form allowed? `|` allowed in `throws:`? What may appear in
`uses:` — components only, or also buses/channels?

**Q17 — Severity of "neither `effects:` nor `guarantees purity`".** v0
"error/warning"; v1 lists as warning, severity TBD. (v1 App. B note 2.)

**Q18 — Kind catalog** (`class api component executable`) open by design;
criterion for adding a kind = invocation model. (v1 App. B note 3.)

**Q19 — `fn` overload of meaning.** `fn` = private operation keyword *and*
function-type constructor (`fn() -> void`).

**Q20 — `reference lang`.** Two-word directive (all other keywords are single).
Only TypeScript is actually specified; behaviour with another value undefined.

## C. Semantic gaps

**Q21 — Overrides.** May an override change visibility (`fn` → `op`)? May a
`fn` be overridden? Overload + override interplay? May the override add
sections, or does it replace the parent's contract entirely?

**Q22 — Which sections are allowed on which member.** v1 says `constructor`,
`get()`, `set(value)`, `when` are "described like an op". Do W02
(`effects`/`purity`), `throws:`, `emits:`, `deprecated:` apply to them? Does
`deprecated:` apply to classes, properties, types?

**Q23 — `on` handlers.** Allowed only under `call` in `steps:`, or also in
`should:`? Must every declared callee error be handled, or is handling
optional ("may (or must, where the contract demands it)")? Is `on error`
required when the callee declares errors?

**Q24 — `if` / `else` forms.** `if cond` block, `if cond -> action` single
line, `else`. Is `else if` allowed? Is `else -> action` allowed?

**Q25 — Order semantics of prose in `steps:`.** "Everything listed MUST appear
in the implementation, in the order given" — does this bind prose lines the
same as formal ones?

**Q26 — Where may `TBD` appear?** v1 shows return-type position and `on error
-> TBD`. Whole section (`steps: TBD`)? Whole member? Constraint value?

**Q27 — `type` constraint vocabulary.** "Available constraints include …" —
open list. Per-base-type closed list needed for a linter. Also: `startsWith
ITM` unquoted vs `regexp /…/` delimited — literal syntax per constraint. Can a
union type (`type Identifier integer | string`) carry constraints?

**Q28 — Module-level namespaces.** May a `type`, `error`, `event`, component,
`param`, `bus`, `channel` share a name? One namespace or several?

**Q29 — Fences.** Inline fence inside a step line vs whole-line fence;
multi-line fences?

**Q30 — Whole-directory model** provisional; `import` reserved (v1 §2).

**Q31 — `static` on properties.** `static` is defined only before `fn`/`op`.
Static `prop`/`readonly`/`state`?

**Q32 — `when` handlers.** Parameter names free (positional)? Return type
absent (example) — normative? May a `when` be `deferred`? May a class have two
`when` for the same event?

## D. Editorial choices already applied in the PoC (reversible)

Not questions — decisions taken to produce `hhhop-spec-v1-ai.md`; listed so
they can be undone:

- Table of contents dropped (headings suffice for a model).
- Appendix B (v0→v1 faithfulness notes) dropped; its open items are Q10, Q17,
  Q18; its notes 4–5 are history, not norm.
- Diagnostics table made **normative** with stable IDs (`E01…`, `W01…`,
  `M1…`); prose sections only reference IDs.
- Members and contract sections presented as tables instead of prose sections.
- A line-oriented EBNF-style grammar added (§5), derived from v1 examples.
- Appendix A extended with `enum`, `interface`, `extends`+override, `api`,
  `states:`, `listens:`/`when`, `deferred` — using only constructs v1 defines.
