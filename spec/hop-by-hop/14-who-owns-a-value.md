# Hop 14 — Who owns a value

A value passes between a caller and a component in both directions, and each
time the question is who owns it afterwards. This hop covers the result — a
copy by default, a live view on request — the two things an operation may do
with an argument beyond reading it, an operation that returns the very object
it was invoked on, and the type that names the component itself.

## 14.1 Results: `view`

The word `view` after `->`, before the return type, marks that the caller
receives a **live view** of the component's state: it must not be mutated and
it reflects later changes.

```hhhop
class Example
	op getChars() -> view Char[]
```

Without `view` the caller receives a **fresh copy it owns** — free to mutate,
a snapshot. This is the default, so there is no `copy` keyword. With
`deferred`, time comes before identity: `-> deferred view Char[]` (§18.1).
TypeScript's `readonly` in the type is allowed verbatim as a complement — it
says "do not mutate", not "live vs snapshot".

## 14.2 Mutating an argument: `&`

A parameter of any form may additionally carry a leading `&`, marking that the
operation **mutates the passed object** (the C++/PHP by-reference convention):

```hhhop
class Example
	op fill(&buffer Cell[], char string) -> void
```

> **Ahead:** `&` speaks only about mutation; what the operation may hold on
> to after the call is a separate axis (§14.3).

## 14.3 Holding on to an argument: `kept`

`&` speaks only about mutation. What the operation may
hold on to **after** the call is a separate axis. By default it holds on
to nothing of the caller's: a change the caller makes to a passed data
value — a struct, an array, a map — after the call never reaches the
component. This mirrors the result side, where the caller receives a
copy unless the header says `view` (§14.1). The word `kept` before a
parameter, in any of its forms, lifts the default:

```hhhop
class Example
	op configure(kept options Options) -> void
```

`kept` says the operation holds on to the very object it was passed:
from then on caller and component share it, and a change the caller
makes is seen by the component. The component itself changes the object
only where the parameter also carries `&` (`kept &buffer Cell[]` — held
on to and mutated, now or later); without `&` it only reads it. Like the
marker words (§3.3), `kept` cannot
be a parameter name — using it as one is an **error**. Components and
functions have no copy to speak of —
a collaborator or a callback handed in is always the thing itself, and a
dependency among `init`'s parameters is supplied (§12.1); `kept` on any of
them is redundant but legal.

## 14.4 Returning the receiver: `-> self`

Lowercase `self` as the return type declares that the operation returns **the
very object it was invoked on** — the fluent-interface contract (TypeScript's
`option(): this`, transliterated onto the word hhhop already uses for the
receiver, §8.2):

```hhhop
class Example
	op default(value, description string?) -> self
```

Identity implies liveness, so combining it with `view` is a
**contradiction**; `-> deferred self` is legal (the receiver arrives later).
`self` stands only as the whole return type — never in a union: like
`never` (§17.2) it is a contract statement, not type algebra, and an
operation that may return the receiver *or something else* promises
nothing a fluent chain could rely on. Under
inheritance it behaves like TypeScript's `this`-type: in an extending
component the chain keeps the most derived type. An `api` op cannot
return `self` (§24.1 — the receiver does not survive serialization). The
contrast with `Self` (§14.5): `clone() -> Self` promises a fresh object of
this type; `-> view Self` a live view of *some* object of this type; when
that object is the receiver, say so with `-> self`.

> **Ahead:** `deferred` is in §18.1, inheritance in §15.1 and `api` in
> §24.1.

## 14.5 The `Self` type

`Self` denotes the type of the component it appears in.

```hhhop
class Example
	op clone() -> Self
```

> **Ahead:** inside a `pattern`, `Self` reads as the follower (§16.2).
