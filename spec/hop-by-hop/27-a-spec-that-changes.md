# Hop 27 — A spec that changes

A specification lives next to code that changes, and changes with it. This hop
covers how an item is marked as not yet built or not yet settled, how one is
retired, what the implementor may add that the spec does not mention, and the
workflow that ties the author, the implementor and the document together.

## 27.1 `stage:`

Marks where an item stands between the document and reality. The section
fits a member or a component; on a component it covers the component and
everything in it. Two values exist today:

```hhhop
class Example
	op bulkRemove(ids ItemId[]) -> void
		stage: planned
```

`planned` — the item is fully specified but deliberately not yet
implemented: the spec runs ahead of the code. A planned item is **not
yet an obligation** on the implementor (§R2); it becomes one when the
author removes the section — the acceptance step of §27.4. Types, errors,
and events introduced only for a planned item need no marker of their
own: the item's marker covers what it pulls in. `planned` alongside
`deprecated:` (§27.2) is a **contradiction** — an item cannot be retired
before it exists.

`experimental` — the item is implemented, but its contract may still
change without the care §27.2 promises a deprecated item's users; rely
on it accordingly. Without the section an item is simply part of the
contract — there is no `stable` value to write. An **empty** `stage:` is
an error, and so is a value outside this list; stage is a section rather
than a header keyword for the same reason as `visibility:` (§26.3) —
here the future value is `since <version>` (§R4).

Tooling: `report` inventories `planned` and `experimental` items; a
spec↔code comparison reads `planned` as "expected to be missing" (§27.4).

## 27.2 `deprecated:`

Marks the item as deprecated and **must** describe the replacement:

```hhhop
class Example
	fn clearScreen() -> void
		deprecated:
			~ use your own methods
```

Tooling: builds the chain of deprecated usages.

An **empty** `deprecated:` is an error — unlike `logs:` (§13.3), the
section has no meaningful empty form; without a replacement the reader is
told only "don't", never "what instead".

## 27.3 The additions policy

Whether the implementor may introduce elements **absent from the spec** is
governed by the additions policy. Per element kind the policy is `yes` (may
add freely), `no` (may not add), or `ask` (to be settled with the author in
the project phase, §27.4). The language defaults:

| Element | Default |
|---|---|
| `component` (any kind of §2.2) | `no` |
| `op` | `no` |
| `fn` | `no` |
| `hlpr` | `yes` |
| `prop` | `no` |
| `readonly` | `no` |
| `state` | `yes` |
| `when` | `no` |

The author overrides the defaults with an `additions:` section — top-level it
covers **its own file** (it does not carry across files), under a component
header it covers that component. Entries are `<element> <policy>` lines; the
more local wins: component over file over the defaults above. Within one
scope, identical duplicate entries are a permitted redundancy (as in §25.1);
two different policies for the same element are a **contradiction**.

```hhhop
additions:
	op ask
	state no
```

## 27.4 Workflow

A hhhop document passes through two phases:

- **Spec phase** — the author writes the specification, marking open details
  with the placeholders of §3.1.
- **Project phase** — the author and the implementor turn the spec into an
  implementation plan. This is where delegated decisions are made (§3.4).
  Decisions left open by the spec's intent-only statements (§2.4, §12.1) and
  the suggestion profiles of §R3 are made in this phase as well.

Both phases assume the spec comes before the code, but the workflow also
runs in reverse. **Spec-after-the-fact** — writing a hhhop document for
code that already exists — turns the language's obligations into an
audit checklist: the rule that every thrown exception is declared (§9.1)
surfaces code throwing anonymous errors, `uses:` (§11.1) surfaces
unstated dependencies, and every placeholder (§3.1) marks a decision the
code made silently. Drift found while writing the document is the method
working, not a failure of it; the finished spec is then the contract the
code is held to.

The spec may also run ahead of a living implementation. The author
drafts a change directly in the document and marks the new items
`stage: planned` (§27.1): the pending surface stays visible to every
reader and to tooling instead of hiding in a diff. Accepting the work is
removing the marker — from that moment the item binds the implementor
like any other. Together with the additions policy (§27.3) this gives a
spec↔code comparison both directions: §27.3 explains code the spec does
not have, `planned` explains spec the code does not have yet.
