# Changelog — @hhhop/parser

## 0.1.0 — 2026-08-22

First increment: the browser-safe core of the hhhop parser, per
`parser-spec.md` and the `spec-hhhop/` corpus.

- `parseCorpus(SourceCorpus) -> ParseResult` — corpus in (map of paths
  to content), plain serializable component objects plus a flat
  diagnostics list out; never throws on malformed input.
- Pipeline modules: `lexer.mts` (logical lines, prose, fences, labels),
  `file-parser.mts` (declarations, members, sections, §13 steps),
  `resolver.mts` (continued merge, main-file rule, name resolution,
  §6.2 effective-list unions).
- `compile.mts` — the native compiled form: `compileToJson` produces
  deterministic JSON with a `{ format, formatVersion }` envelope;
  `parseCompiledJson` reads it back with validation (lossless
  round-trip, covered by tests).
- Spans (1-based) on every node; stable diagnostic codes — groundwork
  for the web editor and the language server.
- Known limits of this increment: top-level `additions:` sections are
  skipped structurally (linter's concern), exception inheritance is not
  computed transitively, and the §18 semantic catalog beyond
  structure/name-resolution belongs to a future linter layer.
