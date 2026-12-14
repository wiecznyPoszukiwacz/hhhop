# Hop 24 — Remote surfaces: `api`

An `api` is the kind whose operations are called from another environment
(§2.2). Whatever crosses that boundary crosses as data, and this rules out a
good part of what the earlier hops introduced. This hop covers the six
restrictions, and then what remains available.

## 24.1 The six restrictions

Operations exposed on an `api` cross the boundary between environments, which
imposes hard restrictions:

- **Serializable parameter and return types only.** A value crosses the
  boundary as data (e.g. JSON), never as a native object. Primitives
  (`bytes`, `instant` and `duration` among them, encoded as the format requires),
  enums, declared structs and variants (§23.2), and arrays of these are legal — a struct here
  describes the **serialized shape**, not an object with behavior;
  function types and anything carrying behavior or identity are not.
  The declared type does not relieve the implementor of anything: the
  wire carries untyped data, so incoming values must still be converted —
  and therefore validated — against the declared type (see `convert` in
  §8.4).
- **No `throw` / `throws:`.** An exception cannot travel across a runtime
  boundary. Exceptions arriving from the operation's `call`s must therefore
  all be caught (`on X` / `on error` / `on *`, §10.1). When the mapping is
  1:1, `on * -> fail with *` (§10.3) collapses the per-exception ladder.
- **No `deferred`.** A promise (or its equivalent) does not survive the
  environment boundary; asynchrony of the transport is not part of the
  operation's contract (§18.1, §18.2). `stream` (§19.1) is not affected: an `api`
  op may return `-> stream T`, never `-> deferred stream T`.
- **No `view`.** A live view of component state does not survive
  serialization; an `api` result is inherently a snapshot the caller owns
  (§14.1).
- **No `-> self`.** The receiver is an identity, and identity does not
  survive serialization; the caller holds a copy, never the object the
  operation ran on (§14.4).
- **No `&` or `kept` parameters.** The operation receives a serialized
  copy, so a mutation could never reach the caller's object, and there is
  no object to share (§14.2, §14.3).

## 24.2 What still works

`-> stream T` is legal on an `api` op (§24.1): the elements cross the boundary
one by one, each as serialized data, and the transport that carries them is
not part of the contract. `-> deferred stream T` is not legal there, as
`deferred` never is.

A variant crosses the boundary (§24.1) when every payload does. How the case
is marked in the serialized form is the implementor's decision — state it in
prose when the other side is not built from the same spec.

In an `api` operation a placeholder type is not an error; the §24.1
restriction transfers onto the decision (the chosen shape must be
serializable).

An `api` operation may delegate only when the target's contract satisfies
§24.1's restrictions itself.

An `in parallel` block (§18.3) is available inside an `api` op only while no
branch calls anything `deferred`.
