# Hop 26 — Large corpora

A corpus that grows needs some housekeeping. This hop covers the few places
where a file boundary means something and the file that speaks for the whole
corpus, a component whose body is spread over several files, and the section
that says which components belong to the product's public surface.

## 26.1 Files and the main file

The file is a meaningful unit in exactly three places: the `param` dictionary
(§25.1) and `ref` notes (§25.2) resolve component → file → corpus, and a
top-level `additions:` section (§27.3) covers only its own file. Everything
else ignores file boundaries.

**The main file.** Directives that speak for the corpus as a whole —
`reference lang` (§4.2) and future corpus-wide directives — live together
in a single file, the corpus's **main file**. The main file is
designated by content, not by name: whichever file carries a corpus-wide
directive is the main file. Two files carrying such directives is an
**error**; within the main file, repeating a directive with the same
value is a permitted redundancy (as in §25.1), with a different value a
**contradiction**. A corpus whose files carry no directives simply has
no main file — every directive takes its default. A recommendation, not
a rule: name the main file `main.hhhop`, so a reader finds it without
searching. A top-level `additions:` section (§27.3) is deliberately
*not* a corpus-wide directive — it covers its own file wherever it
stands.

## 26.2 A component across files: `continued`

A large component may spread its body over several files. One declaration is
the **head** — an ordinary header carrying everything declared once: the
description, the relations (§15.1), `visibility:` (§26.3), `protocol:`
(§22.3), `stage:` (§27.1), `concurrency:` (§20.3). Every other fragment
repeats the header with `continued` after the name:

```hhhop
class Liber continued
	op compactStorage() -> void
```

The kinds must match, and the fragments form one component: members
sum, and a name collision between fragments is the §2.5 error it would
be in one file; component-level list sections (`uses:`, `emits:`,
`listens:`, `invariants:`) concatenate as repeated sections do (§7.1);
the component scope — a local `param` dictionary (§25.1), local `ref`
notes (§25.2), local terms (§25.3) — covers all fragments, wherever
declared. What the head declares once a continuation may not repeat —
doing so is an **error**. A repeated header *without* `continued` stays
what it is today: a duplicate declaration, an error — the marker is
what distinguishes a deliberate continuation from an accidental name
clash. A `continued` fragment whose head does not exist is an **error**
too.

## 26.3 The public surface: `visibility:`

A component-level section naming the component's place in the product's
public surface:

```hhhop
class SearchManager
	visibility: public
```

Two values exist today: `public` — the component belongs to the surface
offered to the product's consumers; `internal` — it exists for the
product's own components. **Without the section a component is
`internal`** — the safe direction: a forgotten marker keeps a component
out of the published surface, where the gap is noticed, rather than
leaking it silently. Having `op`s proves nothing here: an internal
component serves its `op`s to other components of the same product.
`api` and `app` are public by nature and need no section; `visibility:
internal` on either is a **contradiction**. Visibility is a
section rather than a header keyword so future levels (per-package,
per-consumer) can extend it without touching component headers.

The surface **closes transitively**: every type, error, and event
reachable from a public component's headers — parameter and return
types, `on fail` lists, event payloads — belongs to the surface
automatically, without being marked. Tooling that builds a
public-headers view of the corpus selects the public components plus
this closure.
The types of a public component's `supplied` members (§12.3) join the
closure the same way — they are what the component's user must provide.

On a public component the types of `supplied` members join the surface closure
— the user sees what they must provide; `managed` and unmarked members stay
internal.
