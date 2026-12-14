# R3 — Implementation suggestions

This section is non-normative. Where the spec states intent — such as `op`
being intended for outside callers and `fn` for internal use (§2.4) — the
mapping onto the target language's access-control mechanisms is left to the
implementor. The profiles below are ready-made mappings a project may adopt
as a convention.

## Profile: default

| Declarator | Suggested mapping |
|---|---|
| `op` | `public` |
| `fn` | `private` |
| `hlpr` | `private` — or a module-local free function, where the language allows it |
| `init` | `constructor` — a `static` factory method is an equally good fit |
| `deinit` | `destructor`, where the language has one |

For `view` results (§R2): TypeScript's `ReadonlyArray` is a good vehicle — it
exposes the live state while blocking mutation at the type level. In Rust
a shared borrow (`&T`) satisfies `view` as long as the caller does not
hold it across a change to the component — a borrow is never stale; a
view that must outlive such a change takes a shared handle
(`Rc<RefCell<T>>`, `Arc<RwLock<T>>`).

For `throws:` (§9.2): the target language's exceptions where it has them
(TypeScript, Python). Where it has none, the error an operation returns
next to its result and the caller passes up — Go's `error` return, Rust's
`Result` with `?` — not `panic`.

For `on fail` (§9.4): implement it as a `Result<T, E>` type — a discriminated
success/failure pair (Rust's `Result`, an `Either`, or a project-local
TypeScript `Result<T, E>`), **not** as the plain union `T | E`.

Where `throws:` and `on fail` share one channel (§9.5): Rust can keep
them apart as a nested result — `Result<Result<T, E>, Thrown>` — or fold
them into one error `enum` with a case per declared error; Go as
distinct error types or sentinel values, told apart with `errors.Is` /
`errors.As`.

For `variant` (§23.2): the target language's sum type — an `enum` with
data in Rust, a discriminated union in TypeScript, a tagged union of
dataclasses in Python, a sealed interface with one type per case in Go.

For `T?` (§4.5): the target language's natural absence — `undefined`/`null`
in TypeScript, `null` in PHP, `Option<T>` in Rust.

For `stream` (§19.1): the target language's lazy sequence — a generator
or `Iterable<T>` in TypeScript, an iterator in Python and Rust, `iter.Seq`
in Go; for `deferred stream`, its asynchronous counterpart —
`AsyncIterable<T>`, an async iterator, a `Stream`, a channel. A `pace:`
value (§19.5) narrows the choice: `on-demand` wants a pull-based form (a
generator, an iterator), `backpressure` a bounded channel or queue.

For `guarantees cancellation` (§20.1): an `AbortSignal` parameter in
TypeScript, a `context.Context` parameter in Go, task cancellation in
Python's `asyncio`, dropping the future or a cancellation token in Rust.

For `guarantees atomicity` (§20.2): check everything before the first
change, or change a copy and put it in place only on success; for a
store, a transaction.

For `kept` (§14.3): an ordinary reference in TypeScript, Python and Go
(in Go, a pointer); in Rust a shared handle (`Rc`/`Arc`) or a borrow
whose lifetime the component carries.

For `guarantees read-only` (§13.1): `&self` in Rust, against `&mut self`
for an operation whose `effects:` reach the component's own state. The
other three languages have no marker for it; there the guarantee binds
the body.

For `concurrency:` (§20.3): `serial` is a mutex around the instance in
Go and Rust, an async lock or a promise queue in TypeScript and Python's
`asyncio`. `unguarded` is `&mut self` in Rust and plain code elsewhere.
`concurrent` asks for state that is safe to share — `Send + Sync` in
Rust, internal locking or lock-free structures elsewhere.

For `Dict<K, V>` (§23.5): a map keyed by a canonical serialization of the
key, or the language's structural-equality map where one exists (Python
`dict` with tuple keys, Rust `HashMap` via `Eq`/`Hash`).

For `bytes` (§4.3): `Uint8Array` in TypeScript, `bytes` in Python, `[]byte`
in Go, `Vec<u8>` in Rust; in a text format such as JSON, base64.

For `secret` (§23.7): masking where values are rendered — a log formatter
that knows the secret fields — or a wrapper type whose default text
rendering is masked: a masking `toString` in TypeScript, `String()` in
Go, `__repr__` in Python, `Debug` in Rust.

For `instant` and `duration` (§4.4): `Date` and a number of milliseconds in
TypeScript, `datetime` and `timedelta` in Python, `time.Time` and
`time.Duration` in Go, `SystemTime` and `Duration` in Rust. On the wire:
an ISO 8601 string with an offset, and a whole number of milliseconds.
