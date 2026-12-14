# hhhop parser — specification

Status: draft · Target: TypeScript · Runs in: browser and Node
Language source of truth: `spec/hhhop-spec-v1.1.md` — on any divergence,
that document wins and this one is wrong.

## 1. Purpose

The parser turns a **corpus** of `.hhhop` files (§2 of the language spec:
a directory and its subdirectories read as a single specification) into a
tree of plain JavaScript objects: components containing operations,
properties, contract sections, and so on — plus a flat list of
diagnostics. It is the foundation for every other tool: linter, compiled
views, dependency graphs, editors.

## 2. Hard constraints

- **TypeScript, ESM.** Source in `.mts`, imports use `.mjs` (NodeNext).
  Full types everywhere; public API types live in `types.mts`.
- **Browser-first.** The core has **zero Node API dependencies** — no
  `fs`, no `path`, no `process`. "A directory" is therefore an
  abstraction (§3); a thin Node adapter may be added later as a separate
  entry point, outside the core.
- **Zero runtime dependencies** in the core.
- **Never throws on bad input.** Malformed source produces diagnostics
  and a best-effort partial result, not an exception (§6).

## 3. Input: `SourceCorpus`

The parser does not read files. The caller hands it the corpus content:

```ts
/** A corpus: relative POSIX paths (`a/b.hhhop`) mapped to file content. */
type SourceCorpus = ReadonlyMap<string, string>;

function parseCorpus(corpus: SourceCorpus): ParseResult;
```

- Keys are corpus-relative paths with `/` separators; the parser never
  interprets them beyond (a) identity, (b) file-scoped resolution rules
  (`param` §5.6, `ref` §5.7, file-level `additions:` §20.1).
- Only `.hhhop` entries are parsed; other keys are ignored.
- Declaration order carries no meaning (§2 of the language spec), so the
  parse is two-phase: **per-file structural parse** first, then
  **corpus-wide resolution** (names, labels, main-file directives).

Environment adapters (out of core, later): `corpusFromDirectory(path)`
for Node, `corpusFromFileList(FileList)` for the browser.

## 4. Pipeline

```
text ──► lexer ──► logical lines ──► file parse ──► corpus resolve ──► ParseResult
```

1. **Lexer / line reader** — splits each file into **logical lines**
   with: indentation depth, comment stripping (`//` outside prose and
   fences, §3.2), prose detection (`~`, §3.3), single- and multi-line
   fences with all lexical rules suspended inside (§3.4), labels
   (`#Name`, §3.5), placeholder markers (§3.6).
2. **File parse** — builds declarations from the line tree: top-level
   declarations (`type`, `struct`, `enum`, `const`, `error`, `param`,
   `ref`, `term`, `bus`, `channel`, `event`, components of every kind,
   `reference lang`), component members, contract sections, step lines
   (§13 vocabulary; anything else is prose).
3. **Corpus resolve** — merges files: `continued` fragments (§8), the
   main-file rule (§2), name resolution against the declared catalogs,
   `param`/`ref`/`term` scope chains (component → file → corpus),
   label/`SEE` matching, effective-list unions (§6.2 pairing rule:
   `throws:`+`throw`, `on fail`+`fail with`, `uses:`+`call`/`use`,
   `emits:`+`emit`, `states:`+`transition to`, `listens:`+`when`).

The parser owns phases 1–3 and the diagnostics that fall out of them
naturally (structural errors, duplicate names, unresolved references).
Deeper semantic checks of §18 (contradiction rules, `api` restrictions,
protocol checking) belong to a **linter layer** built on the parser's
output — out of scope for this document, but the output model must carry
enough information for it (spans, raw section text, resolved references).

## 5. Output model

All output objects are **plain serializable data** — no methods, no
class instances, no cycles: parent→child references only; cross-links
(a resolved type, a `call` target) are by **name/id**, not object
reference. `JSON.stringify(result)` must work.

Every node carries a `span`:

```ts
interface Span {
	file: string;        // corpus path
	startLine: number;   // 1-based
	startCol: number;    // 1-based
	endLine: number;
	endCol: number;
}
```

### 5.1 Top level

```ts
interface ParseResult {
	corpus: Corpus;
	diagnostics: Diagnostic[];
}

interface Corpus {
	referenceLang: string;          // default 'TypeScript' (§4); selects the dialect the corpus is read in
	mainFile?: string;              // §2; absent when no directives
	components: Component[];
	types: TypeDecl[];              // type, struct, enum aggregated
	constants: ConstDecl[];
	errors: ErrorDecl[];
	params: ParamDecl[];            // top-level param dictionary
	refs: RefDecl[];
	terms: TermDecl[];
	buses: BusDecl[];
	channels: ChannelDecl[];
	events: EventDecl[];
	labels: LabelDecl[];            // #Name definitions, corpus-wide
}
```

### 5.2 Components

```ts
type ComponentKind =
	'class' | 'api' | 'component' | 'executable' | 'service' |
	'utility' | 'external' | 'pattern' | 'app' | 'interface';

interface Component {
	kind: ComponentKind;
	name: string;
	span: Span;
	description: ProseBlock?;            // prose under the header (§8)
	relations: {                          // §15.1
		extends?: string;
		implements: string[];
		satisfies: string[];
		follows: string[];
	};
	continuedFrom?: string;               // head component name, §8
	properties: Property[];               // state/prop/readonly/tool/part (§9)
	lifecycle: { init?: Operation; deinit?: Operation };  // §10
	operations: Operation[];              // op/fn/hlpr, incl. delegates
	listeners: WhenHandler[];             // §17
	sections: ComponentSections;          // uses/emits/listens/invariants/
	                                      // protocol/visibility/states/
	                                      // example/logs/stage (§12, §16)
	params: ParamDecl[];                  // component-local dictionary
	refs: RefDecl[];
	terms: TermDecl[];
	effective: {                          // §6.2-rule unions, resolved
		dependencies: string[];             // §8.2 union
		listensChannels: string[];          // §17 union
		stateGraph: { states: string[]; edges: [string, string][] }; // §16
	};
}
```

### 5.3 Operations

```ts
type OperationIntent = 'op' | 'fn' | 'hlpr' | 'init' | 'deinit' |
	'get' | 'set' | 'when';

interface Operation {
	intent: OperationIntent;
	name: string;
	span: Span;
	typeParams: string[];                 // §5.10
	parameters: Parameter[];              // §11.2
	returnType?: TypeExpr;                // absent ⇒ void (§11.1)
	deferred: boolean;                    // §14
	view: boolean;                        // §11.4
	returnsSelf: boolean;                 // -> self (§5.9)
	onFail: TypeExpr[];                   // §6.3 header list
	delegates?: { target: string };       // 'Component.op' (§11.5)
	override: boolean;                    // bare header under extends (§15.2)
	sections: OperationSections;          // requires/guarantees/effects/
	                                      // steps/must/should/example/
	                                      // deprecated/throws/emits/logs/
	                                      // params/stage (§12)
	effective: {
		throws: string[];                   // §6.2 union (declared forms;
		                                    // transitive fn/hlpr inheritance
		                                    // is the linter's job)
		returnedErrors: string[];           // §6.3 union
		emits: string[];                    // §12.7 union
	};
}

interface Parameter {
	name: string;
	span: Span;
	type?: TypeExpr;          // absent in form 2 before resolution;
	                          // resolvedType filled from param dictionary
	resolvedType?: TypeExpr;
	optional: boolean;        // ? or default (§5.8, §11.2)
	byRef: boolean;           // & (§11.2)
	default?: DefaultValue;   // literal | enum member | fence | prose | placeholder
}
```

### 5.4 Sections, steps, prose

Contract sections are kept **structurally where the language is formal,
verbatim where it is prose**:

```ts
interface Section {
	kind: string;             // 'requires' | 'guarantees' | 'steps' | …
	span: Span;
	lines: SectionLine[];     // concatenation of repeated blocks (§12)
}

type SectionLine = ProseLine | StepLine | FenceLine;

interface StepLine {                     // §13 vocabulary, discriminated
	step: CallStep | UseStep | ConvertStep | IfStep | IterateStep |
	      ParallelStep | ThrowStep | EmitStep | FailWithStep |
	      ReturnStep | OnHandlerStep | TransitionStep | SuperStep;
	label?: string;                       // #Name (§3.5)
	span: Span;
	children: SectionLine[];              // indented body (if/iterate/parallel)
}
```

Prose keeps its exact text plus recognized captures (identifier capture,
§13; term references, §5.11) as annotations, never as rewrites.
Placeholders (§3.6) are first-class values usable wherever the model has
a type, a default, a step, or a member: `{ placeholder: 'TBD' | 'IMPL' |
'IDC' | 'IDK' | 'PICK' } | { placeholder: 'REF' | 'NT'; ref: string }`.

### 5.5 Type expressions

`TypeExpr` is a small AST mirroring §4–§5: named type (with type
arguments), union, optional (`?`), array, function type (greedy `->`,
§4), literal type, placeholder, `Self`/`self`. Constrained declarations
(`type`, struct fields, `param`) carry their constraint lines as
`{ name: string; args: string[] } | ProseLine` — the §5.1 catalog is not
validated by the parser (linter's job), only shaped.

## 6. Diagnostics

```ts
interface Diagnostic {
	severity: 'error' | 'warning';
	code: string;              // stable, e.g. 'duplicate-label'
	message: string;
	span: Span;
	related?: { span: Span; message: string }[];  // e.g. the other duplicate
}
```

- **Collect, never throw.** The parser accumulates diagnostics and keeps
  parsing; a broken declaration yields a partial node or is skipped, and
  the rest of the file is still parsed.
- Placeholders are **never** diagnostics (§3.6).
- The parser emits only the diagnostics inherent to phases 1–3
  (structural malformation, duplicate declarations, unresolved names,
  §2 main-file conflicts, `continued` without a head). The full §18
  catalog is the linter layer's contract, not this parser's.

## 7. Module layout

```
tooling/parser/
	parser-spec.md          this document
	src/
		types.mts             public output model (all interfaces above)
		lexer.mts             logical lines, fences, prose, labels
		file-parser.mts       declarations and members of one file
		resolver.mts          corpus merge and name resolution
		index.mts             parseCorpus() and public re-exports
	test/                   mirrors src/
```

## 8. Non-goals

- Linting beyond structural/resolution diagnostics (§18 catalog).
- Compiled views, dependency-graph rendering, test-skeleton generation —
  consumers of `ParseResult`, not parts of it.
- Watching, incremental reparse — v1 parses the whole corpus each call.
- Node/browser IO adapters — separate, later, outside the core.
