# Hop 20 — Cancellation, atomicity, concurrency

Three statements about a run that is not simply left undisturbed from start to
end: that an operation can be called off while it runs, that a failed run
leaves nothing behind, and — for a component as a whole — what happens when
two invocations on one instance would overlap in time.

## 20.1 `guarantees cancellation`

`cancellation` means the operation **can be called off while it runs**:
whoever started it may withdraw the request, and the operation then stops
at the earliest point it can instead of running to its end — steps not
yet begun do not run.

```hhhop
class Example
	op run(task Task) -> deferred Report
		guarantees cancellation:
			~ the model request in flight is aborted; tool calls already made stand
```

Four things follow from the word:

- **Calling off is not a failure.** The party that cancels has given up
  the result, so nothing stands for it in `throws:` or `on fail` (§9.2, §9.4) and
  no `on X` handler (§10.1) sees it.
- **Cancellation travels down, not up.** An operation that is called off
  calls off, in turn, every operation with this guarantee that it has in
  progress; what happens to a callee without it is the implementor's
  decision. Calling a cancellable operation obliges the caller to
  nothing — unlike `deferred` (§18.2), the guarantee does not propagate to
  callers.
- **What is left behind is prose.** Whether work already done is rolled
  back or stands is said under the guarantee, as above.
- **Giving up is calling off.** A caller that stops waiting for the
  operation — a time limit, stated in prose (`~ give up after
  REQUEST_TIMEOUT`) — calls it off. Abandoning the wait while the
  operation runs on does not conform.

On a `stream` operation (§19.3) the guarantee completes stopping early:
once the consumer stops, the producer stops producing. Like `deferred`,
the word claims no mechanism — a token, a signal, a context parameter,
dropping the pending result — that is the implementor's decision (§R3).

## 20.2 `guarantees atomicity`

`atomicity` means **all or nothing**: an operation that ends in failure —
a thrown exception (§9.2) or a returned error (§9.4) — leaves everything
as it found it: the component's state and every effect the operation
declares (§7.4). Nothing of a failed call remains for a later call to
trip over.

```hhhop
class Example
	op checkout(cart Cart) -> Receipt on fail PaymentDeclined
		guarantees atomicity:
			~ a declined payment releases the reserved stock
```

The guarantee covers what the operation can take back. An effect that
cannot be undone — an event already emitted, a request already sent —
must not happen before the last point at which the operation can still
fail; where that order is impossible, the guarantee does not fit and
prose states the weaker promise. An operation called off under
`guarantees cancellation` did not complete either: with both guarantees,
calling it off leaves no trace. `atomicity` speaks about the state
**after** the failure; what another invocation may see meanwhile is
`concurrency:` (§20.3).

## 20.3 `concurrency:`

A component-level section stating what happens when invocations on one
instance — its `op`s and its `when` handlers (§21.5) — would overlap in
time: a second call arriving from another thread or task, or while a
`deferred` operation (§18.1) is still waiting for its result.

```hhhop
class SessionStore
	concurrency: serial
```

Three values exist today; they differ in who keeps invocations apart:

- `serial` — the component does: invocations run one at a time, and one
  that arrives while another is in progress waits its turn. Callers may
  call at any moment; every invocation starts with the `invariants:`
  (§7.6) holding;
- `concurrent` — nobody has to: invocations may overlap, and the
  component keeps its invariants regardless. What an invocation may
  observe of another one in progress is said in prose;
- `unguarded` — the callers do: the component assumes its invocations
  never overlap, and letting them overlap is the caller's breach, like a
  call sequence the `protocol:` (§22.3) rejects.

Under `serial`, a call the running invocation makes on its own component
(`call .method()`, §8.2) is part of that invocation and does not wait.
Operations that change nothing — `guarantees purity` or
`guarantees read-only` (§13.1) — cannot disturb one another, so the
implementation may let them overlap among themselves. How any of this is
carried — a lock, a queue, an actor, a single-threaded runtime — is the
implementor's decision (§R3).

Without the section the question is unstated: the implementor decides,
or prose does. Where it is most likely to matter — a component that
declares `state` or `prop` members together with a `deferred` operation
or a `when` handler — a missing section is a **warning** in the linter's
strict mode. A `utility` (§13.4) has no state to guard and takes no
section; the warning also passes over a `pattern`, which is never
instantiated, and an `external`, whose declaration is partial by design.
An empty `concurrency:` and a value outside this list are each
an **error**.
