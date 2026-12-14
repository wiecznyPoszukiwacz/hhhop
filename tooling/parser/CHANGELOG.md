# Changelog — @hhhop/parser

## 0.2.0 — 2026-12-13

`reference lang` is honoured: a corpus may be written in Python's type
vocabulary and notation.

- New module `dialect.mts`: one `Dialect` per reference language — its
  built-in type names and the spellings it adds. `parseCorpus` finds the
  corpus's directive before parsing and reads every file in that
  dialect.
- Under `reference lang Python`: `None`, `int`, `str`, `datetime`,
  `timedelta`, `list[T]`, `T | None`, `dict[K, V]` and
  `Callable[[A], R]` parse to the same model as `void`, `integer`,
  `string`, `instant`, `duration`, `T[]`, `T?`, `Dict<K, V>` and
  `fn(A) -> R`. Generics and type parameters take brackets
  (`Page[Item]`, `struct Page[T]`, `op map[T, U](…)`). The common
  notation stays valid beside them.
- Under `reference lang Python` five words of Python are read as the
  hhhop word each stands for: `raise X` (`throw X`), `raises:`
  (`throws:`), `-> async T` (`-> deferred T`), `for x in xs`
  (`iterate over xs as x`), and the literals `True` / `False`. A step
  keeps the text it was written with; its parsed form is the common
  one.
- The model is unchanged: nothing downstream of the parser sees which
  dialect a corpus used, apart from `corpus.referenceLang`.
- `parseFile` and `parseTypeExpr` take an optional dialect; without it
  they behave as before.
- Lowercase names may contain underscores (`record_note`, `item_id`,
  `.try_to_store()`), under every reference language: operations,
  `param` entries, called methods, `as` bindings, `ref` notes, labels,
  buses and channels. Until now such an operation header was a
  `malformed-header` error. Type names are unchanged.
- New warning `unknown-reference-lang` for a directive value without a
  dialect; the TypeScript vocabulary then applies, as it did silently
  until now.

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
