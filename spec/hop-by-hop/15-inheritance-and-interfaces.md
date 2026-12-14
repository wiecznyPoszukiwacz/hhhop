# Hop 15 — Inheritance and interfaces

Components are bound to one another by more than calls. This hop covers the
relations a component header may state, how an inherited operation is
overridden and how the parent's version is called, the kind that has no
implementation of its own, and a dependency that names such a kind, leaving
open which component stands behind it.

## 15.1 The relations

| Keyword | Meaning |
|---|---|
| `extends` | inherits the implementation and may extend it |
| `implements` | inherits the definition, provides its own implementation |
| `satisfies` | "accidentally" conforms to an interface |
| `follows` | adopts a `pattern` (§16.1): the component owes a member for each of the pattern's roles, in a shape of its own (§16.3) |

The three main relations form a scale, from the tightest bond to the
loosest:

| Relation | What it fixes |
|---|---|
| `extends` | the implementation: the child inherits it |
| `implements` | exact names and signatures: the interface, checked |
| `follows` | intent only: what a member is for and a hint at how; names, kinds and signatures are the follower's own |

The relation graphs must be acyclic: a component that reaches itself through
any chain of `extends`/`implements`/`follows` is an error.

> **Ahead:** `follows` and patterns are the subject of §16.1–§16.3.

## 15.2 Overriding

When a class overrides a parent's operation, the override header **must omit**
parameters and the return type — the same anti-drift rule that keeps a
delegate's header bare (§17.3): the signature has one source, the parent,
and a copy could silently diverge:

```hhhop
class LimitedCart extends ShoppingCart

	op add
		steps:
			call self.validateLimitedAmount(item.amount)
			super(...)
```

When the parent operation is overloaded (§17.1), the bare header overrides
the **whole group** — hhhop offers no way to override a single overload.

## 15.3 Parent calls

- **`super(...)`** — calls the parent's version of *the method being
  overridden* (in the example of §15.2: `add`). The three dots are meaningful: they pass the
  parameters through in declaration order.
- **`super.method()`** — calls a named parent method. It is an **error** unless
  the current class overrides `method`; when there is no override, write
  `self.method()` (or `.method()`) instead.

> **Invalid example** — `LimitedCart` does not override `remove`, so:
>
> ```hhhop
> class LimitedCart extends ShoppingCart
> 	op add
> 		steps:
> 			super.remove()    // ✗ use self.remove() — remove is not overridden here
> ```

## 15.4 `interface`

An interface is a component kind (§2.2) with no implementation of its own.
It is described like a class but may contain only `op`, `readonly`, and
`prop` members, plus the component-level sections `example:` (§22.5),
`invariants:` (§7.6), `protocol:` (§22.3), `visibility:` (§26.3),
`stage:` (§27.1), `concurrency:` (§20.3) and `additions:` (§27.3).
Local `param`, `ref` and `term` declarations (§25.1, §25.2, §25.3) are
available as in any component. A `protocol:` or a `concurrency:` on an
interface is what its users rely on, so every component that implements
it honours it, and a scenario of its `example:` holds for each of them.
An interface takes no `uses:` section — what an implementation depends
on is the implementation's own affair — while other components may
depend on the interface (§15.5). Its
operations may carry `should:` and `must:` sections but never `steps:` — an
interface constrains *what*, not *how*, and ordering the implementation's
elements is already *how*:

```hhhop
interface ItemContainer
	op add(item object) -> bool
		should:
			~ store the item so that contains(item.id) returns true
```

## 15.5 Depending on an interface

A dependency may name an `interface` (§15.4), wherever the dependency union
(§11.1) takes a component. It reads: the component needs *some* component that
implements or satisfies the interface (§15.1); which one, the spec does not
say. The component may rely only on what the interface declares, so any such
component will do. Which one it gets is settled outside the contract, like all
wiring (§12.3); a spec that means one particular component names that
component.

```hhhop
interface Store
	op get(key string) -> string?

class Cache
	uses: Store
```
