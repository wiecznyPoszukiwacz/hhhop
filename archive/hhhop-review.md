# hhhop Review Markers

**Draft 0** · companion to the hhhop Language Specification v1 (`hhhop-spec-v1.md`)

Review markers are a small set of line prefixes that let a **reviewer** propose
changes to a hhhop specification *inside the specification itself*, without
performing the changes. A proposal is written as the line the reviewer wants to
see, placed next to the line it replaces. Tooling then applies what can be
applied mechanically (renames, retypes, added and removed parameters — including
every place in the specification that has to follow), and leaves the rest,
clearly marked, for an AI or the author.

The reviewer writes hhhop, not a patch language. The reviewer never edits the
original lines.

---

## Table of contents

1. [Purpose and model](#1-purpose-and-model)
2. [Where markers may appear](#2-where-markers-may-appear)
3. [The marker family](#3-the-marker-family)
4. [Anatomy of an entry](#4-anatomy-of-an-entry)
5. [Identity: `>:` versus `>-` + `>+`](#5-identity--versus---)
6. [What tooling applies](#6-what-tooling-applies)
7. [What tooling refuses: `>!`](#7-what-tooling-refuses-)
8. [After `apply`](#8-after-apply)
9. [Notes without an anchor](#9-notes-without-an-anchor)
10. [Effect on the parser and the linter](#10-effect-on-the-parser-and-the-linter)
11. [Worked example](#11-worked-example)
12. [Open questions](#12-open-questions)

---

## 1. Purpose and model

A review of a specification produces three kinds of remarks:

- **mechanical** — the change is fully determined by a before/after pair
  (rename `scan` to `tokenize`, change the type of `Token.text`, drop a
  parameter). One intent, many edits: the definition, every `call`, every
  `uses:`, `throws:`, example, in every file of the directory;
- **intentional** — the change is described, its shape may be shown, but the
  full edit needs judgement ("make this `deferred` and propagate", "split this
  struct into a union");
- **discussion** — a question or an objection with no concrete edit attached.

Review markers hold all three in one notation and are consumed in **two
phases**:

1. **Tooling** (`hhhop apply`) reads every marked entry,
   applies the mechanical ones — with propagation across the whole
   specification directory (spec §2) — and annotates the ones it could not
   apply.
2. **An AI or the author** reads what is left. Anything still marked is theirs;
   anything no longer marked has been done. Tooling's annotations say why an
   entry was left.

Both phases read the same file. There is no separate review document, no
addressing scheme, no base-version hash: the original line stands next to the
proposal, and the proposal's position *is* its address.

## 2. Where markers may appear

A marker is a `>` immediately followed by one of `:` `+` `-` `~` `?` `!`, at
the **start of a line after its indentation**. The marker is followed by a
single space and then the payload.

- Markers are recognised in `.hhhop` files only, in every file of the
  specification directory.
- Markers are **not** recognised inside fences (spec §3.4); fence content is
  verbatim.
- A line starting with `>` in v1 hhhop has no other meaning: `>` occurs only
  mid-line (`->`, `Map<K, V>`), so the prefix is unambiguous.
- The marker sits at the indentation of the line it refers to (or, for `>+`, at
  the indentation the new line will have). A marked block therefore reads like
  the specification it modifies.

## 3. The marker family

| Marker | Written by | Meaning |
|---|---|---|
| `>:` | reviewer | **replacement**: this is how the line directly above should read. The entity keeps its identity (§5). |
| `>+` | reviewer | **insertion**: a new line (or block) that does not exist in the original. |
| `>-` | reviewer | **removal**: the payload is a copy of the line directly above; that line (with its block) is to be removed. |
| `>~` | reviewer | **rationale / note**: prose attached to the entry directly above, or a free note (§9). |
| `>?` | reviewer | **question**: prose that asks rather than proposes; same attachment rule as `>~`. Never applied. |
| `>!` | tooling, or reviewer | **not applied / do not apply**: the entry directly above is left for phase 2; the payload says why. Written by tooling after `apply`, or by the reviewer up front to keep an entry away from the mechanical phase. |

`>~`, `>?` and `>!` carry prose. `>:`, `>+` and `>-` carry hhhop: their payload
is parsed with the same parser as the surrounding specification.

## 4. Anatomy of an entry

An **entry** is one of `>:`, `>+`, `>-` together with the lines it depends on:

- **`>:`** — stands **directly below** the original line (old, then new — as in
  a diff). The children of the original block, if any, follow the `>:` line and
  belong to the original; they are unchanged unless they carry markers of their
  own.
- **`>+`** — stands where the new line belongs. If the new line opens a block,
  its children follow it at deeper indentation; they inherit the marker from the
  header (a marked header owns its block). Children need no markers of their
  own; a `>+` repeated on a child (`\t\t>+ guarantees:` under `\t>+ fn …`) is
  **allowed and ignored** — the canonical form is without, the quoted-mail form
  is tolerated.
- **`>-`** — stands directly below the original line and repeats it verbatim.
  Removing a header removes its whole block. The copy is redundant for the
  parser but makes the entry self-describing (`grep '>-'` shows what
  disappears).
- **`>~` / `>?`** — attach to the **directly preceding** marker line (`>:`,
  `>+`, `>-`, or another `>~`/`>?` in the same run). A `>~`/`>?` whose preceding
  line is not marked is a free note (§9).
- **`>!`** — stands directly below the entry it refers to (after the entry's
  `>~`/`>?` lines, if any). Tooling appends it when it refuses an entry (§7);
  a reviewer may write it up front on an entry that should skip the mechanical
  phase — tooling honours an existing `>!` and leaves the entry alone.

**Replacing a whole block** (a `guarantees:` section rewritten from scratch, a
`steps:` list reordered) has no dedicated form: `>-` on the section header
removes the old block, `>+` with the new header and its children inserts the
new one. Section headers carry no identity (§5), so nothing is lost by
removing and re-adding them.

```
	op scan(source, file) -> LogicalLine[]
	>: op tokenize(source, file) -> LogicalLine[]
	>~ scan suggests a one-shot pass; the op is called per document, and
	>~ "tokenize" is what every reader will look for
		throws: EmptyPath
		requires:
			~ source is decoded text (UTF-8 already applied); a BOM, if present, is skipped
```

One original line may carry **at most one** `>:` for tooling to act on. Several
`>:` lines under one original are legal (the reviewer offers variants) but are
refused as a whole (§7); the AI or author picks.

## 5. Identity: `>:` versus `>-` + `>+`

The two ways of writing "this line becomes that line" mean different things:

- **`>:` says: the same thing, changed.** The entity on the original line keeps
  its identity; whatever changed about it (name, type, parameter list) is a
  change *of that entity* and propagates to every reference.
- **`>-` followed by `>+` says: a different thing in this place.** The old
  entity is gone, a new one appears; nothing is propagated. Dangling references
  to the removed entity are for the linter to report and for phase 2 to fix.

The rule holds everywhere, not only at definitions:

- `>:` under `call .scan(src)` changing the callee to `.tokenize(src)` is a
  **rename of `scan`** — global, propagated — exactly as if written at the
  definition.
- To change *this one call* to a different operation, write `>-` with the old
  call and `>+` with the new one.
- Other references inside steps — `throw X`, `emit E`, `on X`, `transition to
  S` — are **not** treated as rename sites by tooling: a `>:` that changes the
  name in one of them is refused (`>! ambiguous`, §7) rather than propagated or
  applied locally. The reviewer renames an error, event or state at its
  declaration (`>:` under `error X`, `event E`, the state list of §16), and
  changes a single step with `>-`/`>+`. Only `call` (and `super.`) is a
  rename site among references; this asymmetry is deliberate — call sites are
  where reviewers actually notice a bad name.
- Moving a member between components is `>-` at the old place and `>+` at the
  new one. Tooling does not infer a move from a matching pair; references to
  the old location dangle until phase 2.

## 6. What tooling applies

Tooling parses the original line and the `>:` payload as hhhop and compares
their ASTs. The difference determines the operation; nothing is declared by the
reviewer.

**Recognised as mechanical, applied with propagation across the directory:**

| Difference | Operation | Propagates to |
|---|---|---|
| declaration name (`class`, `struct`, `type`, `enum`, `error`, `event`, `interface`) | rename | every reference: types, `uses:`, `throws:`, `emits:`, `extends`/`implements`, `on X`, `throw X`, `emit X`, examples |
| member name (`op`, `fn`, `prop`, field, constant, state) | rename | every `call`, `super.`, `get`/`set`, identifier capture in steps (spec §13), transitions |
| parameter or field type | retype | nothing (references do not carry the type) — the result is linted (§10) |
| parameter added / removed / reordered | signature change | every `call` site — added parameters with a default need nothing at call sites; without a default the call site is left with `>!` |
| return type | retype | nothing; linted |
| callee name in a `call` line | rename of the callee (§5) | as for member name |

**Parameter matching between old and new header** (heuristic, in this order):

1. same position **and** same type → the same parameter, possibly renamed;
2. same name → the same parameter, possibly retyped or moved;
3. otherwise → not the same parameter; if the header change cannot be explained
   as a set of the above plus pure additions and removals, the entry is refused
   (§7). The reviewer disambiguates with `>-`/`>+`, or in two rounds.

**Recognised as mechanical, no propagation:**

- `>-` — remove the line and its block;
- `>+` — insert the line and its block;
- `>:` on a line that carries no identity (prose `~`, a `requires:` condition,
  a `guarantees` line, a step) — plain replacement of that line. A prose run
  spanning several `~` lines is several lines: replace them one by one with
  `>:` each, or `>-` the old lines and `>+` the new ones — there is no
  "replace the run" form.

**Everything else** is intentional and is left for phase 2 with `>!`.

Entries are applied in **one pass**, all against the original text; the
reviewer writes every entry in the names of the *original* specification and
need not think about order. Cascades ("rename type `T` to `U`, and this field
already says `U`") resolve because renames are applied to the whole result,
including other entries' payloads. The result is then linted (§10).

## 7. What tooling refuses: `>!`

When tooling does not apply an entry it leaves the entry untouched and appends
one `>!` line with a short reason. Reasons (provisional vocabulary — the text is
for humans, the first word for grep):

| `>!` | when |
|---|---|
| `>! intent: <what>` | the diff is not one of the mechanical operations of §6 (e.g. `deferred` added — spec §14 propagation is a judgement call) |
| `>! ambiguous: <what>` | parameter matching failed (§6), the entry mixes a propagating change with local ones, or a name changed inside `throw`/`emit`/`on`/`transition to` (§5) |
| `>! variants: N` | more than one `>:` under one original |
| `>! conflict: <what>` | the line would be rewritten both by propagation from another entry and by its own `>:` (e.g. a renamed op is called on a line that also carries `>:`) |
| `>! call site: <op>` | a parameter without default was added and this call has to supply it |
| `>! not found` | reserved — cannot occur when the original stands next to the proposal, kept for tooling that reads entries from elsewhere |
| `>! <anything>` written by the reviewer | honoured as-is: the entry is skipped by tooling and goes straight to phase 2 |

Mixed entries are refused rather than split: `>:` under
`call .scan(src)` proposing `call .tokenize(src, true)` combines a rename
(propagating) with a local change of arguments; tooling does not guess which
half the reviewer meant and answers `>! ambiguous`. The reviewer writes the
rename at the definition and the argument change as `>-`/`>+`.

A reviewer may pre-empt tooling with a `>!` of their own — "do not attempt
this mechanically" — using the same position and any reason text. Tooling does
not distinguish its own `>!` from the reviewer's: an entry with a `>!` below it
is skipped. This is also the cheap way to hand a `>:` that *would* be
mechanical to phase 2 on purpose (e.g. the reviewer wants the AI to reconsider
the surrounding prose while renaming).

Phase 2 treats every remaining marked entry as its work and removes the markers
it resolves. It does not remove `>!` lines it has not resolved.

## 8. After `apply`

Tooling writes the result **in place**, into the same files. For every entry it
applied:

- the original line is replaced by the `>:` payload (or removed for `>-`, or the
  `>+` payload is inserted);
- the entry's `>~` and `>?` lines are removed with it;
- propagated edits are made wherever they land, in every file.

Nothing marks an applied entry afterwards: **a marker that is gone is an entry
that was applied**. History belongs to version control — a review is a branch
or a commit, and `hhhop apply --dry-run` shows the resulting diff without
writing.

Rationale (`>~`) does not survive into the specification: the specification
says what is promised, not why it was changed. `hhhop review` prints a summary
of all markers in the directory (entries, their `>~`/`>?`, tooling's `>!`)
without touching any file — before `apply` as a table of contents of the
review, after it as the material for a commit message or a pull request. That
is a reporting feature, not part of the file format.

## 9. Notes without an anchor

A `>~` or `>?` line whose directly preceding line carries no marker is a **free
note**. It is a remark about its vicinity — the block it stands in, or the file
if it stands before the first declaration — and is never applied. Free notes
are how a reviewer records observations that have no single line to attach to
("this component has no error handling story", "the three files disagree on
what a Span covers", "a section on X is missing").

Tooling leaves free notes untouched; phase 2 resolves and removes them.

## 10. Effect on the parser and the linter

- **Parser**: a marked line is a new kind of line in the AST (not a comment —
  the payload must be parsed for the diff). It is retained losslessly and
  excluded from the meaning of the specification. Recognition is by **prefix
  alone**: outside a fence, a line whose first non-indentation characters are
  `>` followed by one of `: + - ~ ? !` is a marker line, decided before comment
  splitting, label extraction and the prose heuristic of spec §3.3 (a `~`-less
  prose line never starts with `>` in practice, and the rule makes that a
  guarantee rather than an observation). Its indentation is measured after the
  marker is stripped, so block structure is computed as if the marker were
  absent. Children of a `>+` header without their own markers are the
  marked block's children, not the surrounding original's.
- **Linter**: a file with markers is linted in **two views** — the *base view*
  (markers ignored) and the *proposed view* (all `>:`, `>+`, `>-` applied
  naively, without propagation). Diagnostics of the proposed view tell the
  reviewer whether the proposal parses and whether it references declared
  names, before anyone applies it. Diagnostics that appear only in the proposed
  view and would be cured by propagation (a renamed op still called by its old
  name elsewhere) are expected and should be reported as such, not as errors.
- **Review linter** (rules on the markers themselves; provisional):
  - `>:` or `>-` without an original line directly above → error;
  - `>-` payload not identical to the line above → warning;
  - `>!` without an entry directly above it → warning (a reviewer's `>!` is
    legal, but it must sit under something);
  - marker inside a fence → not a marker, no diagnostic.
- **After `apply`**: the resulting specification is linted as usual; dangling
  references from `>-`/`>+` pairs, missing arguments at refused call sites, and
  anything phase 2 has to finish show up there.

## 11. Worked example

Original (`lexer.hhhop`, abridged) with a reviewer's markers:

```
class Lexer // physical lines -> LogicalLine[]; stateless between scan() calls

	op scan(source, file) -> LogicalLine[]
	>: op tokenize(source, file, strict bool = false) -> LogicalLine[]
	>~ per-document call, "tokenize" reads better; strict is needed for §18 strict mode
		throws: EmptyPath
		steps:
			if file is empty -> throw EmptyPath
			>: if file is empty -> throw EmptyFilePath
			>~ every other error name in this directory ends in Path/Name/Kind
			call .detectIndentUnit(physical)
			>? does detectIndentUnit belong here or in Parser? it is the only
			>? place that looks at more than one line

	fn splitComment(text) -> RawText
	>- fn splitComment(text) -> RawText
	>~ unused since comments are kept in LogicalLine.raw

	>+ fn stripComment(text) -> RawText
	>~ replaces splitComment; returns text without the trailing comment
		guarantees:
			~ TBD
```

(In the last block only the header carries the marker; `guarantees:` and its
prose are the inserted `fn`'s children by indentation. The reviewer may also
prefix them with `>+` — tolerated, ignored, §4.)

After phase 1 (`hhhop apply`):

- `scan` → `tokenize` everywhere in the directory; `strict` added — it has a
  default, so call sites are untouched;
- `throw EmptyPath` → `throw EmptyFilePath`: **refused**, `>! ambiguous: name
  changed in throw — rename at error EmptyPath, or >-/>+ for this step` (§5,
  §7). The entry stays for phase 2; a reviewer who meant the rename writes `>:`
  under `error EmptyPath` next time;
- `splitComment` removed; `stripComment` inserted; the `call .splitComment(...)`
  in `steps:` now dangles → linter error, phase 2 fixes it;
- the `>?` about `detectIndentUnit` remains for phase 2.

## 12. Open questions

None at the time of writing. Everything raised while drafting was resolved
on 2026-08-15: markers on `>+` children — allowed and ignored (§4);
whole-block replacement — `>-`/`>+`, no dedicated form (§4);
`throw`/`emit`/`on`/`transition` as rename sites — refused with `>!` (§5, §7);
reviewer-written `>!` — honoured (§3, §7); multi-line prose runs — `>:` per
line or `>-`/`>+` on the run, no dedicated form (§6); command names —
`hhhop apply`, `hhhop apply --dry-run`, `hhhop review` (§1, §8); marker
recognition — by prefix, before the prose heuristic (§10).

New questions found by the implementation go to `lab/hhhop/TODO.md`.
