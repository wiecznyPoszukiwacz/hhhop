# Hop 12 — Lifecycle, tools and parts

A component comes into being, holds on to other things while it lives, and is
released. This hop covers the two lifecycle members, the two declarators for
what a component holds — an executor from outside its domain and a part of its
own — who creates and closes what is held, and the accessor sections of a
public property.

## 12.1 `init` and `deinit`

```hhhop
class Example
	init(param integer)
	deinit()
```

- **`init(...)`** — brings a new instance into a usable state. Described like an
  `op`, but declares no return type at all — not even the implicit `-> void`
  of §2.4. This is a statement of intent only: the
  mechanism by which instances come into existence — constructor, factory,
  dependency injection — is the implementor's decision (§R3). Like an `op`,
  `init` may carry contract sections (§7.1), including `throws:` — a
  construction that can fail throws, and a body `throw X` is legal. `on
  fail` is not available: what `init` produces is an instance, not a value
  returned to the caller, so a failed construction leaves nothing to carry
  the failure back — whether the target surfaces that as a throwing
  constructor or a result-returning factory is part of the same §R3
  decision.
  A dependency listed among `init`'s parameters is thereby **supplied**
  (§12.3): the caller provides a ready instance, and the component neither
  creates nor closes it.
- **`deinit()`** — releases the instance and its resources. Declares neither
  parameters nor a return type — not even the implicit `-> void` of §2.4.
  Parameters would have no caller to supply them: release is invoked by the
  target's mechanism (a destructor, `Symbol.dispose`, `Drop`), none of which
  passes arguments — whatever teardown needs, the instance already holds.
  The mechanism is likewise the implementor's decision (§R3); if the target
  language offers none, consult the project owner. Tooling: a component with
  a `deinit` should carry that in its metadata — e.g. JavaScript requires
  declaring such objects with `using` instead of `const`/`let`.

## 12.2 `tool` and `part`

Five declarators cover component state; the first three are in §2.3. The last
two:

```hhhop
class Example
	tool db MySqlStore managed     // private out-of-domain executor
	part parser LineParser         // private domain part of this component
```

- **`tool`** — private member holding an **out-of-domain executor**: the
  component uses it instrumentally — it issues requests and consumes
  results without understanding the tool's inner logic (a store, a
  database session, an HTTP client). `tool` states the member's role,
  not its mechanics: a class extracted from this component in a refactor
  and held the same way is **not** a tool — its logic is the component's
  own domain; declare it `part` or plain `state`. Tooling may summarize
  a `tool` dependency to its headers where a domain dependency is shown
  in full.
- **`part`** — private member holding a **domain component this one is
  composed of** — typically a class extracted from it in a refactor.
  Delegation (§17.3) is the natural way to re-expose a part's
  operations.

> **Ahead:** the word `managed` after the member's type in the example is an
> ownership modifier (§12.3).

## 12.3 Ownership

A `state`, `tool`, or `part` member may carry one of two modifiers after its
type:

```hhhop
class Example
	tool cache RedisClient supplied
	tool db MySqlStore managed
```

- **`supplied`** — the environment provides a ready instance (a
  constructor argument, a setter, a container — the wiring mechanism is
  never part of the contract, §R3); the component neither creates nor
  closes it.
- **`managed`** — the component owns the lifecycle: it creates or opens
  the instance (typically in `init`, §12.1) and closes it (in `deinit`),
  honoring the target's `protocol:` (§22.3) where one exists.

The two contradict each other — both on one member is an **error**.
Without a modifier, ownership is unstated: the implementor decides
(§R3), or prose does. A dependency listed among `init`'s parameters is
supplied implicitly (§12.1); repeating `supplied` on the member is then
redundant but legal. `tool` and `part` targets count toward the
dependency union of §11.1.

`supplied` says nothing about exclusivity: the environment may hand the
same instance to several holders. Whether they may use it at the same
time is stated by the instance's own `concurrency:` (§20.3).

> **Ahead:** on a public component the types of `supplied` members belong to
> its surface (§26.3).

## 12.4 Accessors

A `prop` or `readonly` may carry optional accessor sections, described like
operations. `get()` declares no parameters or return type; `set(value)` names
its parameter `value` and declares neither its type nor a return type:

```hhhop
class Example
	prop version integer
		get()
			// described like an op
		set(value)
			// described like an op
```

A `set` section under a `readonly` property is an **error**.

**Implementor note.** Getters and setters MUST be implemented with the target
language's native mechanisms where they exist; otherwise follow the project's
convention (e.g. a private `_version` with `getVersion` / `setVersion`).
