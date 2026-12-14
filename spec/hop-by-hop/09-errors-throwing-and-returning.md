# Hop 9 — Errors: throwing and returning

An operation does not always succeed. This hop covers how an error is
declared and the two ways an operation ends in one: it throws the error,
which then passes up through every caller that does not handle it, or it
returns the error as its failure outcome, which stays with the caller.
Between the two stands the rule that pairs an open declaration with a
concrete point in the body; the rest of the language follows it too. The hop
closes with target languages that carry both kinds of error in one channel.

## 9.1 Declaring an error: `error`

Every error that can be returned with `on fail` **and** every exception that
can be thrown must be declared with `error`. The body is either a prose
description or a list of payload fields:

```hhhop
error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum

error ParseError
	line integer
	column integer
```

There is a single catalog of errors: the same declaration may be thrown in one
operation and returned with `on fail` in another. Which mechanism an
operation uses is part of *that operation's* contract, visible in its signature
and sections (§9.2, §9.4).

## 9.2 Thrown: `throws:` and `throw`

An operation that may throw declares it in either of two ways:

- `throws: X` — the operation may throw `X`; *where* it is raised is left to
  the implementor;
- `throw X` inside the body (`steps:`/`must:`/`should:`) — marks the exact point at
  which `X` must be raised.

`throws:` and `emits:` are declared-effect lists tying an operation to the
error catalog (§9.1) and the event catalog (§21.1). The first of the two:

```hhhop
class Example
	op add(item object) -> bool
		throws: TooMuch
```

**What "thrown" means.** `throw` and `throws:` name a contract, not a
language feature: the error travels **outside the returned value** and
**propagates by default** — a caller that does not handle it passes it
on: an `fn` or `hlpr` without writing anything, an `op` by declaring it
(the inherited exceptions, §10.4). How the
target carries that is the implementor's decision (§R3): native
exceptions where the language has them, and where it has none, the error
channel the language gives an operation, passed up at each call.
Aborting the program — `panic` and its kin — is not a rendering of
`throw`: a thrown error is one a caller can catch with `on X` (§10.1).

> **Ahead:** `emits:` is in §21.3.

## 9.3 The pairing rule

For the caller both forms answer the same question — can the operation throw
`X` — but they differ in what they say about the place: `throws:` leaves it
open, `throw` fixes it. The operation's full exception list is the union of
its `throws:` section and the `throw` phrases in its body. Marking points in
the body never claims that the marked points are all of them, so a `throws:`
entry naming an error the body also throws is **not** redundant: it keeps the
open form on record, and survives the later removal of any single `throw`.
Either form alone suffices, both together are equally correct, and no
diagnostic attaches to the pairing:

```hhhop
class Example
	op add(item object) -> bool
		steps:
			if increased amount > 999 -> throw TooMuch
```

```hhhop
class Example
	op add(item object) -> bool
		throws: TooMuch
		steps:
			if increased amount > 999 -> throw TooMuch
```

The first says `TooMuch` is raised at that point. The second adds that it may
also be raised at points the spec does not fix.

This pairing is a pattern of the language, not a local rule: one declaration
states the **open form** (a section, or a header clause like `on fail`), the
other fixes the **concrete point or handling** (a body phrase, or a member
like `when`), the effective list is the union of the two, and naming the
same thing in both forms is legal and draws no diagnostic — the concrete
form never claims to exhaust the places, so the open entry stays on record.
The same rule governs
`on fail`/`fail with` (§9.4), `uses:`/`call` (§11.1), `emits:`/`emit`
(§21.3), `states:`/`transition to` (§22.2), and `listens:`/`when` (§21.5);
each site states only what differs from it.

`throws:`/`throw X` and `emits:`/`emit E(...)` pair by this rule — the
body phrases bind in `must:`/`should:` just as in `steps:`, and the
operation's full lists are the unions of the sections and the body phrases.

## 9.4 Returned: `on fail` and `fail with`

The phrase `on fail` after the return type lists the errors the operation may
**return** (as opposed to throw); several errors form a union with `|`. In the
header `on fail` comes after the return type, and only a `follows <role>`
claim (§16.3) may come after it: `-> deferred view T on fail X`.

```hhhop
class Example
	fn tryToStore() -> bool on fail WriteError | OtherError
		should:
			return result with error on failure
			throw ConnectionError when can't connect to cart db
```

`bool on fail WriteError` is **not** the union `bool | WriteError`: it is a
**result** — exactly one of a success carrying the value or a failure
carrying the error, and the two sides are distinguishable at runtime. The
notation replaces v0's `Result<T, E>`; the suggested implementation mapping
is in §R3.

`fail with X` means "return error `X` as the operation's failure outcome".

`on fail X`/`fail with X` pair by the §9.3 rule in an `fn` or `hlpr` — the
effective result type is computed from their union. An `op` is stricter,
and the difference is one of **requirement**, not of redundancy: every
error it can return must appear in its `on fail` header (§R2), so there
the header entry is obligatory and the body phrase only pinpoints the place.

An operation may combine both mechanisms, as above: transport-level failures
thrown, domain-level failures returned.

> **Ahead:** `deferred` is in §18.1 and `view` in §14.1. `fail with` also
> stands as the action of a handler for a callee's error (§10.1).

## 9.5 Languages with one error channel

In a language with one error channel — Go's `error` return, Rust's
`Result` — both mechanisms may end up in the same place. The distinction
is then kept by the spec, not by the runtime: the callee's contract says
of every error whether it is thrown or returned, so the calling code
knows without asking. What the implementation owes is the behaviour:
every declared error stays distinguishable from every other, so that an
`on X` handler (§10.1) can pick it out; a thrown error passes up through a
caller that does not handle it; a returned error leaves the caller only
through a `fail with` (§10.4). Whether the two classes are also kept
apart in the types — a nested result, one error type with two groups —
is the implementor's decision (§R3).
