# Hop 11 — Dependencies

A component rarely works alone. This hop covers how a component states what it
depends on — a section, a call, or a step that names a dependency without a
method — where dependencies from outside the project come from, and the
component at the root of the dependency graph: the application itself.

## 11.1 `uses:` and `call`

A dependency on another component is declared in either of two ways:

- `uses: D` — the component depends on `D`, without fixing where the
  dependency is used;
- `call D.method()` in a body — marks a concrete use.

The pairing follows the §9.3 rule; the component's full dependency list is
the union of its `uses:` section, the targets of its `call` and `use` steps
(§8.2, §11.2; `self` and `super` aside), the targets of its delegates (§17.3), and
the types of its `tool` and `part` members (§12.2). Any one of them suffices:
nothing in a body or a member declaration obliges the author to add a
`uses:` entry, and nothing obliges removing one.
A component with no dependencies may state so explicitly:

```hhhop
class LimitedCart extends ShoppingCart
	uses: none
```

A component whose dependency list comes out empty — no `uses:` section and
nothing in the body to derive one from — is a **warning** in the linter's
strict mode; `uses: none` settles it. Three kinds are exempt, having no
implementation in the corpus to depend from: `interface` (§15.4),
`external` and `pattern` (§11.3, §16.1). Tooling derives the
component dependency graph from the union above.

> **Ahead:** a dependency may name an `interface`, leaving open which
> component implements it (§15.5).

## 11.2 `use <component>`

| Phrase | Meaning |
|---|---|
| `use <component>` | the implementation draws on this dependency here, method unspecified — a step above `call`; optional trailing prose adds context (`use Logger ~ for the audit trail`); no `on X`, and inherited exceptions (§10.4) do not flow through it |

```hhhop
class Example
	op add(item object) -> bool
		steps:
			use Logger ~ for the audit trail
```

## 11.3 Outside sources

**`external`** must be declared — the corpus then carries an explicit list of
outside dependencies. Its members are optional and partial: declare only what
the project actually uses. Its exceptions are unknown, so `on error` on its
calls is allowed but never required.

**`stdlib`** is the one component that needs **no declaration at all**: the
target environment's standard library. `call stdlib.foo()` is always legal;
what exists in it is defined by the reference language (§4.2). Like `external`,
its exceptions are unknown. Tooling should collect `stdlib` calls as the
spec's assumptions about the environment.

Together these form a scale of sources: project components (full, checkable
contract) → `stdlib` (the environment; opaque today, may gain library specs)
→ `external` (opaque by design).

## 11.4 The application: `app`

**`app`** denotes the application under specification as a whole — the
product the corpus (§1.2) describes. At most one `app` per corpus; a second
declaration is an error. It is the root of the dependency graph: `app` may
depend on project components (`uses:`, `call`, `use`), but nothing depends
on it — `app` in a `uses:` section, as a `call`/`use` target, or after
`extends`/`implements`/`satisfies` is an error, the mirror image of the
`pattern` rule. Its `op`s are the application's outward capabilities;
prose and delegation (`use X`, `call X.m()`) are their natural body.

> **Ahead:** the `pattern` rule that this one mirrors is in §16.1. Events of
> the environment, which only an `app` may handle, are in §21.7.
