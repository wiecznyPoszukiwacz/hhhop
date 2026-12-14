# R2 — Hard requirements on the implementor

Unlike the suggestions of §R3, the rules here are normative — an
implementation that violates them does not conform to the spec:

- **A parameter without `&` must not be mutated** (§14.2) — during the
  call, or afterwards where it is `kept`. If the implementation needs to
  modify the value, it works on its own copy.
- **An operation without `view` must return a fresh copy the caller owns**
  (§14.1) — never a live reference to the component's internal state.
- **An operation declared `-> self` must return the receiver itself** (§14.4)
  — the very object it was invoked on, never a copy or another instance.
- **A parameter with `&` is operated on directly** (§14.2) — the operation
  works on the passed object itself, never on a copy, so any mutation is
  visible to the caller.
- **An operation with `view` must return a reference to live state** (§14.1)
  — not a snapshot; the caller may rely on the result reflecting later
  changes.
- **A `stream` operation hands over each element as it is produced**
  (§19.1) — the consumer can act on an element before the next one
  exists. Collecting the whole sequence first and handing it over at once
  does not conform. Where the operation carries `pace:` (§19.5), the
  stated pacing binds as well.
- **An `op` declares every exception it lets escape and every error it can
  return** (§10.4, §9.4): whatever
  arrives from its `call`s is either caught (`on X` / `on error`) or appears
  in the `op`'s own `throws:`/`throw`; every `fail with X` in its body has
  `X` in the `on fail` header. Silent propagation through an `op`
  does not conform; `fn` and `hlpr` propagate silently by design.
- **Branches of an `in parallel` block do not wait for each other** (§18.3, §18.4) —
  in `steps:` and `must:`, no branch's start may be made to depend on another
  branch's completion, and the step following the block begins only once every
  branch has finished. When a branch fails, the cancellable calls its
  siblings have in progress are called off.
- **An operation with `guarantees cancellation` stops when called off**
  (§20.1) — it does not run to its end and discard the result — and
  passes the cancellation on to every cancellable operation it has in
  progress. A caller that gives up waiting for such an operation calls
  it off.
- **The case of a `variant` value is distinguishable at runtime** (§23.2)
  — also when two cases carry the same payload type. A plain untagged
  union does not conform.
- **A returned error is never passed up by default** (§10.4, §9.5) — also
  where the target language carries thrown and returned errors in one
  channel. Handing a callee's error back to one's own caller takes a
  `fail with`; blanket propagation does not conform.
- **A parameter without `kept` is not held on to** (§14.3) — a change the
  caller makes to a passed data value after the call must not reach the
  component's state. How the implementation ensures it — a copy, a move,
  an immutable value — is its own decision.
- **A `kept` parameter is held as the very object passed** (§14.3) — not
  as a copy — so a change the caller makes stays visible to the
  component, and with `&` the component's changes to the caller.
- **A `serial` component runs one invocation at a time** (§20.3) — also
  across the waiting points of a `deferred` operation: a second
  invocation does not start until the first has finished. The one
  exception is §20.3's: operations that change nothing
  (`guarantees purity`, `guarantees read-only`) may overlap among
  themselves, never with one that does.
- **An operation with `guarantees atomicity` leaves no partial change
  behind** (§20.2) — after a failure the component's state and the
  operation's declared effects are as they were before the call, and
  likewise after it is called off, where it also carries
  `guarantees cancellation`.
- **A `secret` value never appears in logs, error messages or diagnostic
  output** (§23.7) — on its own or inside a larger value.
