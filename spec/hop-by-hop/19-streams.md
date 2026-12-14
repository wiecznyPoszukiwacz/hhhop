# Hop 19 — Streams

An operation may hand over more than one result. This hop covers a result that
is a sequence delivered one element at a time: how such an operation is
declared, how its body produces the elements, how a caller consumes them and
may stop early, what a failure in the middle of the sequence means, and what
happens when the two sides move at different speeds.

## 19.1 `stream`

The word `stream` after `->` marks that the operation hands over **a
sequence of values, one at a time**, instead of a single result. The type
after it is the type of one element:

```hhhop
class Example
	fn tokens(source string) -> stream Token
	op chat(prompt Prompt) -> deferred stream Chunk on fail ModelError
```

`-> stream T` differs from `-> T[]` in *when* the values exist: an array
is complete at the moment it is returned; a stream's elements are handed
over as they are produced — the consumer can act on one before the next
exists, and the sequence need not ever end. Like `deferred` (§18.1), the
word is agnostic about mechanism: a generator, an iterator, a channel, a
callback — that is the implementor's decision (§R3).

**Order of the words.** `deferred`, `stream`, `view` — time, multiplicity,
identity: `-> deferred stream view Row`. Everything after them is the
element type, so `-> stream Item[]` is a stream of arrays and
`-> stream Item?` a stream of optional items. `deferred` before `stream`
says the elements arrive later: the consumer may have to wait for each
next element, and for the end. Without it every element is available as
soon as it is asked for. `view` speaks about each element — a live view
(§14.1) instead of a copy the consumer owns. `self` (§14.4) and `never`
(§17.2) cannot be element types — either is an **error**.

## 19.2 Producing: `yield`

In the body, `yield <value>` hands over the next element at that point; the
stream ends when the body ends, or at a bare `return`. `yield` outside a
`stream` operation is an **error**, and `return <value>` in a `stream`
operation is a **contradiction** — a stream has elements, not a result. A body
written in prose needs no `yield` at all.

```hhhop
class Example
	fn tokens(source string) -> stream Token
		steps:
			iterate over ~ the lexemes of source ~ as lexeme
				yield ~ the token for lexeme
```

| Phrase | Meaning |
|---|---|
| `yield <value>` | hand over `<value>` as the next element of a `stream` operation (§19.1) — the same value forms as `return <value>`; legal only where the header says `stream` |

## 19.3 Consuming and stopping early

**Consuming: `iterate over`.** A stream is consumed by `iterate over`
with the call as its subject (§8.3); the loop's body runs once per
element, in the order the elements were produced:

```hhhop
class Example
	fn parse(source string) -> void
		steps:
			iterate over Lexer.tokens(source) as token
				call .accept(token)
```

Iterating over a `deferred stream` is a `call` to a `deferred` operation,
so the propagation rule of §18.2 applies to the consumer.

**Pacing.** How far the producer may run ahead of the consumer, and what
happens to elements the consumer is too slow to take, is stated by the
`pace:` section (§19.5).

**Stopping early.** The consumer may stop before the end. The producer's
steps after the last element taken are then not guaranteed to run; an
operation that must release something regardless says so in prose.

> **Ahead:** with `guarantees cancellation` the producer stops producing
> once the consumer stops (§20.1).

## 19.4 Failure inside a stream

`on fail` (§9.4) and exceptions (§9.2) keep their meaning, with one addition:
the failure may arrive at any point of the sequence, not only at its start. A
stream that fails ends there; the elements handed over before it stand. `fail
with X` and `throw X` in the body mark the point.

## 19.5 Pacing: `pace:`

A `stream` operation (§19.1) has two parties, each moving at its own
speed. The `pace:` section states what happens when the consumer is
slower than the producer:

```hhhop
class Example
	op chat(prompt Prompt) -> deferred stream Chunk
		pace: backpressure
			~ at most 64 chunks ahead of the consumer
```

Four values exist today, ordered from the consumer setting the pace to
the producer setting it:

- `on-demand` — nothing is produced ahead: the producer works on the next
  element only once the consumer asks for it, so the work and the effects
  of producing never happen for an element nobody takes;
- `backpressure` — the producer may run ahead, but only by a bounded
  amount; past the bound it waits for the consumer. No element is lost;
- `unbounded` — the producer never waits and no element is lost: whatever
  the consumer has not taken yet is kept, without a bound;
- `lossy` — the producer never waits, and elements may be dropped when
  the consumer falls behind; those that arrive keep their order.

Prose under the value carries what the word leaves open — the bound of
`backpressure`, which elements `lossy` drops. Without the section the
pacing is unspecified: the implementor decides and prose carries the
contract, as with a channel's `delivery:` (§21.2). `pace:` under an
operation that is not a `stream`, an empty `pace:`, and a value outside
this list are each an **error**.
