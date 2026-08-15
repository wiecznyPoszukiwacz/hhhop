# Changelog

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
