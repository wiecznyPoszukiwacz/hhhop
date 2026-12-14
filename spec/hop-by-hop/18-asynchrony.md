# Hop 18 — Asynchrony

So far every operation has returned before its caller moved on. This hop
covers results that arrive later, what calling such an operation means for the
caller, and steps that have no order between them — as a block and as the runs
of a loop — together with what happens when one of them fails.

## 18.1 `deferred`

The keyword `deferred` before a return type marks the operation as
asynchronous — "the result arrives later":

```hhhop
class Example
	fn notifyUser() -> deferred bool
	fn validateCredentials(login Login, password Password)
		-> deferred true on fail InvalidCredentialsError
```

`deferred` is agnostic about mechanism: the implementation maps it to a Promise,
Future, goroutine-and-channel, or whatever the target language uses. It composes
with `on fail` (§9.4). Combined with `view` (§14.1), `deferred` comes first:
`-> deferred view Char[]`. Before `stream` (§19.1) it says that the
elements arrive later, one by one: `-> deferred stream Chunk`.

## 18.2 The propagation rule

If a body section (§8.1) contains a `call` to a `deferred` function, the
calling function must itself be `deferred` — **except** an `op` on an `api`,
which cannot be `deferred` at all: a promise does not survive the environment
boundary (§24.1).

## 18.3 Parallel steps: `in parallel`

`deferred` says the result arrives later; `in parallel` says several things
happen with no order between them. It is a block header inside a body section
(§8.1) — the steps indented underneath are its **branches**:

```hhhop
class Example
	fn checkout(cart Cart) -> deferred Receipt
		steps:
			in parallel
				call PriceService.quote(cart)
				call StockService.reserve(cart)
				call FraudService.score(cart)
			call Payments.charge(cart)
```

Each line directly under `in parallel` is one branch; a branch that opens its
own indented body — an `if`, an `iterate over`, a `match` — is a single
branch as a whole. The block says three things:

- **no order between branches** — inside `steps:` this is the one place where
  the "in the order given" rule of §8.1 is suspended, and it holds again the
  moment the block ends;
- **a join at the end** — the block occupies one position in the enclosing
  sequence: what precedes it is finished first, and the step after it begins
  only once every branch has finished;
- **independence** — no branch consumes a value another branch produces. A
  branch referring to a name bound in a sibling branch — by `convert`, by
  `iterate over … as` or by `case … as` (§8.4, §8.3, §23.3) — is an error (§R1). Shared
  mutable state is
  beyond what the linter sees: two branches touching the same `prop` are just
  as dependent, and keeping them apart is the author's responsibility, stated
  in prose where it matters. Whether two branches may call the same
  dependency at once is that dependency's `concurrency:` (§20.3).

In `steps:` and `must:` the block is an obligation, not a permission: the
implementation must not make one branch wait for another (§R2). Which
mechanism carries that — `Promise.all`, a task group, threads, a queue — is
the implementor's choice, exactly as with `deferred`; the word claims no
physical simultaneity, only the absence of ordering and the join. In
`should:` it is a suggestion, like everything else in that section.

`in parallel` does not by itself make the operation `deferred`. The
propagation rule (§18.2) applies to the `call`s inside the block exactly as
anywhere else — so a branch calling a `deferred` function makes the enclosing
operation `deferred`, and an `in parallel` block is available inside an `api`
op (§24.1) only while no branch calls anything `deferred`.

## 18.4 When a branch fails

A branch fails when an exception escapes it or a `fail with` is reached in it.
The first failure ends the block: its error leaves the block as it would leave
any step, and the step after the block does not run. The sibling branches are
no longer needed — every call they have in progress that carries `guarantees
cancellation` (§20.1) is called off; whether the rest are awaited or abandoned
is the implementor's decision. Failures of other branches that arrive later
are dropped. A branch that must not bring its siblings down handles its errors
at the call, with `on X` (§10.1) — a `call` inside a branch takes its handlers
as anywhere else. The operation's exception list is the union as always
(§9.3).

## 18.5 Parallel loops

Where the independent thing is the runs of a loop rather than a fixed set of
steps, the same word comes as a trailing modifier:

```hhhop
class Example
	fn saveAll(items Item[]) -> void
		steps:
			iterate over items as item in parallel
				call Store.save(item)
```

The runs are unordered, all of them must finish before the next step, and
`as <x>` stays optional (§8.3). A run that fails ends the loop the way a
failing branch ends a block.
