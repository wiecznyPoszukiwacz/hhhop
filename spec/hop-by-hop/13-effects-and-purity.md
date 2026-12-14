# Hop 13 — Effects and purity

§7.3 lists the named guarantees and §7.4 introduces the section for effects.
This hop covers the three guarantees that say how much an operation may touch,
how they combine with `effects:`, the section for logging requirements, and
the component kind whose members are pure without saying so.

## 13.1 The purity ladder

The guarantees `purity`, `read-only` and `semi-purity` (§7.3) are rungs of one
ladder — how much an operation may touch — and an operation names at most one
of them.

`purity` means the operation **changes nothing and reads nothing that can
change**: its result depends on its arguments alone, so the same
arguments give the same result at any time.

`read-only` means the operation **changes nothing but may look** — at the
component's state, at a dependency, at a store. Its result can differ
between two calls only because something else changed in between, never
because of the call itself. An operation that returns a `view` (§14.1) of
the component's state is read-only, not pure.

`semi-purity` means **business-pure**: no effect the caller or the domain
cares about; technically something may still happen — a log write, a report
to a diagnostic sink, a metric. At this level of abstraction *what exactly*
is not essential; an author who cares adds prose
(`guarantees semi-purity: ~ reports to DiagnosticSink`).

## 13.2 `effects:` against the ladder

Interaction with purity:

- `effects:` together with `guarantees purity` or `guarantees read-only`
  in one operation — **error**.
- Two of `guarantees purity`, `guarantees read-only`,
  `guarantees semi-purity` together — **error**: an operation stands on
  one rung (§13.1).
- `effects:` together with `guarantees semi-purity` is **legal**: `effects:`
  then describes the technical effects (`~ writes to the audit log`) while
  `semi-purity` says the business state is untouched.
- An operation with *none* of `effects:`, `guarantees purity`,
  `guarantees read-only`, `guarantees semi-purity` — a **warning** whose
  severity is still under review (§R7).

## 13.3 `logs:`

The `logs:` section states the **business logging requirements** of an
operation: what must be recorded, on which outcome, at what level, with which
fields — in prose:

```hhhop
class Example
	op add(item object) -> bool
		logs:
			~ on success: info, userId and cartId
			~ on TooMuch: warning with the requested amount
```

This is a contract for the implementor and for audit, not a description of
the logging machinery. At component level the section applies to every
operation of the component. A `logs:` requirement never reaches into a
`secret` value (§23.7): where a logged value contains one, it is left out
or masked. An **empty** `logs:` is meaningful, not noise:
the operation's execution MUST be logged; what and how is the
implementation's choice. Logging is an effect, so `logs:` alongside
`guarantees purity` or `guarantees read-only` is a **contradiction** —
the natural pairing for a business-pure operation that must log is
`guarantees semi-purity` (§13.1).

## 13.4 `utility`

**`utility`** members are implicitly pure: every `op`/`fn`/`hlpr` behaves as
if it declared `guarantees purity` — writing it out is redundant, and an
`effects:` section, an `emits:` section, or a body `emit` in a `utility`
member is a **contradiction** (§13.2).

A `utility` has **no instance and no state**, so every construct that
presupposes either is a **contradiction** in it: the property declarators
`state`, `prop`, `readonly`, `tool` and `part` (§2.3, §12.2), the lifecycle members
`init` and `deinit` (§12.1), a `kept` parameter (§14.3), and the
component-level sections that speak of a life between calls —
`invariants:` (§7.6), `protocol:` (§22.3), `concurrency:` (§20.3),
`states:` (§22.1), and `listens:`/`when` (§21.5). What remains is what a
container of functions needs:
`op`/`fn`/`hlpr` members, the contract sections of §7.1, and `uses:` (§11.1) —
a pure function may still call another.
