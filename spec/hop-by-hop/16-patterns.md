# Hop 16 — Patterns

Some shapes recur: a collection, a singleton, the one way a project has agreed
to build a certain thing. This hop covers the declaration that names such a
shape, how a component adopts it, how the component's members say which part
of the shape they fulfil, and when a pattern is the right tool and when an
interface is.

## 16.1 `pattern` and its roles

**`pattern`** names a familiar design shape — or the one way a project has
agreed to realize it. It is documentation for two readers: the author of a
component that adopts it with `follows` learns what to build and how, and
the user of that component learns what to expect of it. Each member of a
pattern is a **role**: the follower must declare a member that fulfills the
intent stated in the role's prose. The role's shape is illustrative — its
name, its kind, its type, and for an operation its parameters and return
type; the follower's member may differ in all of them. Nothing is
inherited: the follower declares its members in full, and its own
declarations remain its only contract.

A pattern says as much as its author chooses, about the outside and the
inside alike. Operations say what a follower offers; a `state`, a `tool` or
an `fn` says how it is built, and every follower owes that member too.
Under a role, prose states the intent and `should:` (§8.1) carries hints
on how to fulfill it. `steps:` and `must:` are not allowed there — they
would dictate the implementation line by line, and that remains the
follower's own.

```hhhop
pattern Collection
	~ Holds elements of one kind.
	op add<T>(element T) -> void
		~ puts an element into the collection
	op remove<T>(element T) -> void
		~ takes an element out
	op find<T>(key string) -> T?
		~ returns the matching element, if any
	op all<T>() -> T[]
		~ returns the elements

pattern Singleton
	~ exactly one instance exists per process; clients cannot create one
	~ themselves
	state instance Self?
		~ holds the one instance once it exists
	op getInstance() -> Self
		~ gives access to the one instance
```

Patterns live in the corpus like everything else (§1.2) — a `patterns.hhhop`
file is a natural home; `follows` naming an undeclared pattern is the usual
undeclared-name error. `follows` is also the **only** relation a pattern
enters: naming one in `uses:`, as a `call`/`use` target, or after
`extends`/`implements`/`satisfies` is an error — a pattern is documentation,
not a component to depend on.

> **Ahead:** how a member of a follower claims a role is in §16.3, and how a
> pattern differs from an `interface`, in §16.4.

## 16.2 Adopting a pattern: `follows`

A component adopts a pattern by naming it after `follows` in its header
(§15.1).

A component may follow several patterns, listed after one `follows` and
separated by commas, and may combine `follows` with the other relations;
`follows` then comes last:

```hhhop
class Registry follows Singleton, Collection
class IsonBridge extends StasisApplication follows TwoLegCallback
```

Inside a `pattern` the `Self` type (§14.5) reads as the **follower**: a role
written with `Self` speaks about whichever component follows the pattern. A
role's declaration is illustrative and is never compared with the follower's,
so nothing is checked through it — `Self` there only lets the pattern name the
follower without knowing it.

## 16.3 Claiming a role

In a component that follows a pattern (§16.1), a member claims one of the
pattern's roles — it states which intent of the pattern it fulfills:

```hhhop
class Stack follows Collection
	op push(item Item) -> void follows add
	op pop() -> Item on fail Empty follows remove
	op search(id ItemId) -> Item? follows find
	readonly all Item[]                     // claims all by name

class Config follows Singleton
	state current Config? follows instance
	op get() -> view Config follows getInstance
```

A member of a follower claims a role in one of two ways: by having the
role's name, or by ending its declaration with `follows <role>`. An
explicit `follows` takes precedence over the name. Several members may
claim the same role. A role claimed by no member is a **warning** in the
linter's strict mode.

```hhhop
class ShoppingCart follows Collection
	op add(item Item, amount ItemAmount = 1) -> bool    // claims add by name
	op remove(id ItemId) -> void                        // claims remove by name
	op lookup(id ItemId) -> Item? follows find          // renamed, explicit
	op all() -> view Item[]                             // claims all by name
```

`follows <role>` closes the declaration. On an `op`, `fn` or `hlpr` it
comes after the return type and any `on fail`; on a property (§2.3, §12.2), after
the type and any ownership modifier — `tool db MySqlStore managed follows
store`. A bare delegate header (§17.3) takes it in the same place:
`op search delegates SearchEngine.search follows find`. It sits in the
declaration, not in a section, so that headers-only views show it, as they
show `delegates`.

A member named like a role claims that role without writing `follows`, and
there is no opt-out: a follower whose `add` means something else has to
rename it. An explicit `follows` takes precedence over the name, so a
member named `add` that ends with `follows all` claims `all` only. Several
members may claim the same role (`add` and `addAll`).

The kind of the member is part of the shape, like its name: a `readonly`
may claim a role the pattern wrote as a `prop` or as an `op`. Lifecycle
members (§12.1) claim a role only by name — `init` and `deinit` cannot be
named otherwise. An override (§15.2) does not repeat `follows`: the claim
belongs to the parent's declaration, and the override keeps it.

The role is looked up in the patterns the component follows. When two of
them declare a role of the same name, the bare name is an error and the
qualified form `Pattern.role` is required.

`follows <role>` naming a role that no followed pattern declares is an
error, and so is `follows` on a member of a component that follows no
pattern. The declaration is never compared with the role's: a claim states
intent, and whether the member fulfills it is judged by the reader (§16.4).

## 16.4 Pattern or interface?

A pattern and an `interface` (§15.4) answer different questions. An
interface describes a component from the outside only: it fixes exact names
and signatures, conformance to it is checked, and how the inside is built
is of no concern to it. A pattern looks inside as well: it hints at what a
follower does and how it is built. It fixes no shape, and shape is never
checked — whether a claiming member really fulfills its role is judged by
the reader, like any binding `~` line.
