# Hop 21 — Events

Components also talk without calling one another: one emits an event, others
listen for it. This hop covers the three declarations behind an event, what a
failed emission means for the emitter, how an operation declares and marks
what it emits, how a component subscribes and handles what arrives, and the
events that come from the environment rather than from the corpus.

## 21.1 Declaring

Three declarations describe event-driven communication, from infrastructure to
payload:

```hhhop
bus RabbitInstance1

channel orderEvents EventEnvelope over RabbitInstance1

event AddedToCart Item via orderEvents
event ScreenClear void via orderEvents
```

- **`bus`** names a concrete broker instance — a RabbitMQ server, a Valkey
  instance, or even an in-process event emitter.
- **`channel <name> <EnvelopeType> over <bus>`** is the equivalent of a queue or
  exchange within one bus. Its type describes the envelope that listeners
  receive (§21.5).
- **`event <Name> <PayloadType> via <channel>`** declares an event, its payload
  type, and the channel it travels on.

The two prepositions are deliberately different: `over` layers a channel on
infrastructure, `via` routes an event through a channel — mixing them up
should read as wrong.

Emitting and listening are described in §21.3 and §21.5. Tooling should report
which channels each component needs access to.

## 21.2 Delivery

A channel may carry a **`delivery:`** section stating what an emission
failure means to the emitter:

```hhhop
channel orderEvents EventEnvelope over RabbitInstance1
	delivery: best-effort
		~ a publish failure is logged and never fails the emitting operation
```

One value exists today: `best-effort` — an `emit` on this channel never
throws, never fails, and never blocks the emitting operation; a failed
publish is at most logged, and a listener (§21.5) may therefore miss
events — a subscriber that cannot afford to must reconcile through other
means, stated in prose. Without the section, delivery is unspecified and
prose carries the contract, as anywhere. The value catalog is open the
way §5.1 constraint names are; `guaranteed` is deliberately not defined
in v1 (§R4).

## 21.3 Emitting

`throws:` (§9.2) and `emits:` are declared-effect lists tying an operation to
the error catalog (§9.1) and the event catalog (§21.1). The second of the two:

```hhhop
class Example
	op add(item object) -> bool
		emits: AddedToCart
```

| Phrase | Meaning |
|---|---|
| `emit E(payload)` | emit event `E` with the given payload at this point (payload must match the event's payload type); a bare `emit E` leaves the payload's source to the implementor |

`throws:`/`throw X` and `emits:`/`emit E(...)` pair by the §9.3 rule — the
body phrases bind in `must:`/`should:` just as in `steps:`, and the
operation's full lists are the unions of the sections and the body phrases.

## 21.4 Exclusive alternatives

`emits:` may also state **exclusive alternatives** with `one of`:

```hhhop
class Example
	op save(document Document) -> void
		emits one of: DocumentCreated | DocumentPatched
```

The named events exclude each other: one run of the operation may emit
at most one of them, never both. The union alone says what may arrive;
`one of` adds the exclusion. A body that fixes the choice says the same
thing at the exact point — `if ~ creating -> emit DocumentCreated` with
`else -> emit DocumentPatched` — and a body that can emit two events of
one `one of` group in the same run contradicts the section — an
**error**. A `one of` group counts as one entry of the operation's
effective list.

An **ordered pair** of emissions needs no form of its own: two `emit`
steps in `steps:` are already binding in the order given (§8.1) — order
lives in the body, not in `emits:`.

## 21.5 Listening

A component subscribes to a channel with `listens:` and handles events with
`when` members:

```hhhop
class StorageManager
	listens: orderEvents

	when AddedToCart(item, event)
		steps:
			decrease payload
```

`listens:` and `when` pair by the §9.3 rule: `listens:` subscribes to a
channel without fixing the handling, a `when` handler implies listening on
its event's channel (known from the event's `via`, §21.1), and the effective
listening set is the union of both. `listens:` with no handlers is
meaningful: the handling is left to the implementor.

`when` resembles an `op`/`fn`, but it is invoked by the arrival of an event on a
listened channel, and its parameter list is fixed by declarations elsewhere: the
first parameter is the event payload (typed by the `event` declaration), the
second is the envelope (typed by the `channel` declaration). A handler may
declare only the parameters it uses. Whether a handler may start while an
operation of the component is in progress is stated by `concurrency:`
(§20.3).

## 21.6 Filters

A handler may carry a **filter**: `if <cond>` after the parameter list, where
the condition is formal, prose, or a fence, as anywhere a condition is
expected (§8.5, §8.6).
The same event may have several `when` handlers with different filters —
the one repetition of a member name that is neither a collision (§2.5) nor
an overload (§17.1). On arrival, **every** handler whose filter holds runs,
in source order; a `when` without `if` matches every
event. If no handler matches, the event is **ignored** by this component.
On a channel declared `delivery: best-effort` (§21.2), a handler may also
never fire for an event that was emitted — missing is part of the
channel's contract, not a bug in the listener.

The word `otherwise` in place of a filter marks the **default** handler: it
runs only when no other `when` for that event ran. At most one `otherwise`
per event. Alongside an unfiltered `when` (which always runs) an `otherwise`
can never fire — dead code, a **warning**.

```hhhop
class Example
	when AddedToCart(item) if item.amount > 10
		steps:
			~ flag for fraud review
	when AddedToCart(item) otherwise
		steps:
			decrease payload
```

## 21.7 Environment events in `app`

`app` (§11.4) is also the natural home for **environment events**: signals
(`SIGINT`, `SIGUSR1`), process lifecycle, and their kin arrive on an
implicit environment channel that — like `stdlib` — needs no `bus`,
`channel`, or `event` declaration. They are handled with ordinary `when`
members (§21.5); their payload is whatever the environment delivers —
describe it in prose. Such handlers are legal **only in `app`**; tooling
should collect them, alongside `stdlib` calls, as the spec's assumptions
about the environment.
