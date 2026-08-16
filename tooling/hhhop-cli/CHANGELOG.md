# Changelog

## 0.2.0 — 2026-08-16

Spec v1 alignment, first batch — the constructs that block everyday writing:

- Postfix `?` optional types (§5.8), interleaved with `[]`; a `Type?` struct field
  marks the field optional like `name?` does.
- `-> T on fail E | F` return headers (§6.3): parsed into `MemberHeader.onFail`,
  errors validated against the `error` catalog.
- `ref <name>` note declarations (§5.7), top-level; own namespace for duplicates.
- Argument-less constraint lines (`nonEmpty`, `trimmed`, …) in `type` (§5.1).
- Open structs: a trailing placeholder line (`TBD`/`IMPL`/…) is legal (§3.6).
- Component kinds `service`, `utility`, `external`, `pattern`, `app` (§8) and the
  `follows` relation (§15.1); `hlpr` members (§11.1), linted like `fn`.
- `&` by-reference parameters (§11.2) in member headers and function types.
- `must:` sections (§12.4); `guarantees semi-purity` (§12.2); `-> view T` and `-> self`
  return headers (§11.4, §5.9); `deferred` in function-type returns (§14).
- An omitted return type reads as `-> void` (§11.1) — `missingReturnType` removed.
- `op` overloading is legal (§11.3) — `opOverloaded` removed; grouping still enforced.
- Multi-line union base types under `type` (child lines starting with `|`) accepted —
  a gray area pending a spec decision.

Known gaps vs v1 are tracked in `lab/hhhop/TODO.md`.

## 0.1.0 — 2026-08-15

First increment: parser + linter + CLI.

- Parser after `lab/hhhop/{ast,lexer,parser}.hhhop`: Lexer, BlockBuilder,
  TypeExpressionParser, HeaderParser, StepParser, Parser, SpecLoader. Forgiving and
  lossless; 23 syntactic diagnostic codes; `TBD` is never a diagnostic.
- Linter with 16 rule objects covering spec §18: undeclared types/errors/events/channels/
  buses/dependencies, duplicate declarations, name collisions (§9.2), `set` on `readonly`,
  `init` + `constructor`, empty `constructor`/`destructor` (warning, TODO.md idea),
  `throw`/`emit` vs `throws:`/`emits:`, `effects:` vs `guarantees purity` (+ missing both,
  warning), op overloading and ungrouped fn overloads, `call dep.m()` without `uses:`,
  `super` rules, deferred propagation, `api` restrictions, override headers, interface
  shape, `deprecated:` without replacement, missing `uses:` (strict), state machines,
  listeners without `listens:`.
- CLI `hhhop check|dump|report` with `--strict`, `--json`, `--no-color`; exit codes 0/1/2.
- Tests (node:test): unit tests per layer, spec Appendix A fixture, `lab/*.hhhop` corpus,
  one test per lint rule, CLI smoke tests.
