# Hop 10 — Handling a callee's errors

A call may end in an error of the operation called. This hop covers what the
caller writes under the call: a handler for each error, what a returned error
without a handler means, and the one line that passes every error on under
its own name. It closes with what happens where nothing is written — which
errors pass up through the caller on their own.

## 10.1 Handlers

When a called function declares thrown exceptions or returned errors, the caller
may (or must, where the contract demands it) describe per-error handling with
`on`:

```hhhop
class Example
	op add(item object) -> bool on fail ExtraError
		steps:
			call .tryToStore()
				on WriteError -> log to console
				on OtherError -> log to console
				on ConnectionError -> fail with ExtraError
				on error -> TBD
```

`on error` is the catch-all.

| Phrase | Meaning |
|---|---|
| `on X -> <action>` | handler for error `X` of the preceding `call` |

## 10.2 A returned error without a handler

A thrown exception the caller
does not handle passes up (§10.4); a returned error cannot (§9.4). A
`call` with no handler for an error its callee may return therefore
leaves that case **open**: it reads as if `on X -> IMPL` stood there
(§3.1) — the implementor decides what happens and reports the choice.
The choice stays within the standing rules: the error is not handed to
the caller's own caller (§9.4), and an `op` lets no undeclared exception
escape (§R2). An author who means the error to be ignored writes that
down — `on WriteError -> ignore` — and in the linter's strict mode a
`call` that leaves a returned error without a handler is a **warning**.

## 10.3 Identity mapping

**Identity mapping: `on * -> fail with *`.** When handling is a pure 1:1
translation — every error the callee may throw or return becomes the
caller's returned error of the same name — the ladder collapses into one
line:

```hhhop
class Example
	op add(item object) -> bool on fail ExtraError | WriteError | OtherError
		steps:
			call .tryToStore()
				on ConnectionError -> fail with ExtraError
				on * -> fail with *
```

`on *` covers every error of the callee — thrown or returned — not caught
by an explicit `on X` at the same call; explicit lines take precedence.
It differs from `on error`: the catch-all gives all errors one shared
handling, while `on *` translates each error separately, preserving its
identity. For the inherited-exception rule (§10.4) `on *` counts as
catching everything it covers — the exceptions leave as returned errors
instead — and a returned error it covers is handled, not left open.
The shorthand loosens nothing in §9.4/§R2: it only replaces the body
ladder — an `op` still lists every error it can return in its `on fail`
header.

## 10.4 What passes up

**Inherited exceptions.** An `fn` or `hlpr` also propagates, without declaring
them, the exceptions of every `call` target in its body, minus those caught
at that call with `on X` / `on error` (§10.1) — computed transitively; for
call cycles, as the fixed point. Its **effective** exception list is the
union of the two declared forms (§9.2) and these inherited ones.

An `op` does not inherit silently: its declared list must cover every
exception it lets escape (§R2). Returned errors (`on fail`, §9.4) never
propagate on their own — passing one on always takes an explicit
`fail with X`.

> **Ahead:** a dependency named with `use`, without a method, passes no
> exceptions on (§11.2).
