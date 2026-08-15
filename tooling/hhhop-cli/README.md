# hhhop-cli

Parser, linter and command-line tool for the [hhhop](../../README.md) contract
specification language. Implemented in TypeScript after the hhhop specification of
the parser itself in [`lab/hhhop/`](../../lab/hhhop/) — the language describes the
tool that reads it.

No runtime dependencies; Node ≥ 20.

## Usage

```
npm install
npm run build
node dist/src/cli.mjs check ../../lab          # or: npm link && hhhop check ../../lab
```

```
hhhop check <path>    parse + lint every .hhhop under <path> (a directory or one file)
hhhop dump <path>     print the AST as JSON (--json = compact)
hhhop report <path>   TBD inventory, dependency graph (uses:), channels per component,
                      init/destructor metadata, deprecated members and their callers

  --strict            also report advisory diagnostics (missing uses:, prose without ~)
  --json              machine-readable output
  --no-color          disable colours
```

Exit codes: `0` clean (warnings allowed), `1` at least one error, `2` usage or I/O problem.

Diagnostics print as `file:line:col: severity[code]: message`; the codes are listed in
`src/types.mts` (`ParserDiagnosticCode`, `LinterDiagnosticCode`).

## Architecture

| Module | hhhop spec class | Role |
|---|---|---|
| `src/lexer.mts` | `Lexer` (lexer.hhhop) | physical lines → `LogicalLine[]`: indentation, `//` comments (fence/regexp/string aware), `~` prose, fences, `#Label`s |
| `src/blocks.mts` | `BlockBuilder` | indentation tree, `->` continuation lines |
| `src/typeExpr.mts` | `TypeExpressionParser` | TS-flavoured type text → `TypeNode` (unions, generics, arrays, `fn(...) -> T`, `Result`, `deferred`, `TBD`) |
| `src/headers.mts` | `HeaderParser` | member headers: properties, op/fn/when, lifecycle, accessors, the four parameter forms |
| `src/steps.mts` | `StepParser` | §13 vocabulary (`call`, `if … ->`, `throw`, `emit`, `on`, `transition to`, `super`, …); everything else is prose |
| `src/parser.mts` | `Parser` | one file → `Document`: declarations, sections, members; never throws for file content |
| `src/loader.mts` | `SpecLoader` | whole-directory model (§2), deterministic file order |
| `src/linter/` | — | semantic rules of §18 (+ ideas from `lab/hhhop/TODO.md`), one object per rule in `RULES` |
| `src/report.mts` | — | tooling metadata of §18 + TBD inventory |
| `src/cli.mts` | — | thin command layer |

The parser is deliberately **forgiving** (every problem becomes a diagnostic and parsing
continues) and **lossless** (`Document.lines` keeps every input line with its span).

## Development

```
npm test          # build + node:test (unit tests, spec Appendix A, lab/*.hhhop corpus, one test per lint rule)
```

Adding a linter rule: write a `LintRule` object in `src/linter/rules*.mts`, add it to `RULES`
in `src/linter/index.mts`, add a code to `LinterDiagnosticCode`, add a test in
`test/linter.test.mts`.
