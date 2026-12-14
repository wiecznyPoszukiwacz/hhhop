# Hop 17 — More on operations

Three things an operation header can do beyond naming parameters and a result:
share its name with other headers, promise that the operation never returns,
and take its whole contract from an operation of a dependency.

## 17.1 Overloading

`fn`, `hlpr`, and `op` may be overloaded. Overloaded headers must be grouped
one directly after another:

```hhhop
class Example
	fn foo() -> bar
	fn foo(itemAmount) -> baz
		should: do fn stuff
```

> **Invalid example** — the snippet above is otherwise erroneous: the types
> `bar` and `baz` are not declared anywhere, and every referenced type must be
> declared.

Each overload is its own contract — sections attach to the header they stand
under. The grouping is what tells an overload from an accidental duplicate
(§2.5) — like `continued` for components (§26.2), adjacency is the declared
intent — and the reader sees the whole variant set in one place. The canonical use on an `op` is the arity-distinguished
getter/setter, ubiquitous in fluent APIs:

```hhhop
class Example
	op name() -> string
	op name(str string) -> self
```

## 17.2 Never returning: `-> never`

The reference language's `never` may stand as the return type: the operation
does not return control normally — every path ends in a thrown exception, in
terminating the process, or in not terminating at all. Code after a call to
such an operation is unreachable, and the caller may rely on that. `never` is
a contract statement, not type algebra: it is legal solely as the **whole**
return type — never in a union, never after `deferred` (a promise of a result
that cannot arrive) — and a formal `return` step (§8.4) in the body of a `->
never` operation is a **contradiction**.

> **Ahead:** `deferred` is in §18.1.

## 17.3 Delegation: `delegates`

When an operation forwards 1:1 to an operation of a dependency, redeclaring
the whole contract by hand invites drift — a signature or exception changed
in the target silently diverges from the copy. A **delegate** declares the
forwarding instead:

```hhhop
class SearchManager
	uses: SearchEngine

	op search delegates SearchEngine.search
	op update delegates SearchEngine.update
		on fail NoIndexForDataset
		~ resolves the engine for the dataset before delegating
```

The delegate's header is **bare** — no parameters, no return type, like an
override header (§15.2): the signature and the contract — parameters, return
type, `throws:`, `on fail`, `effects:`, `deferred`, `stream`, `view` — are those of
the target. The local name may differ from the target's
(`op registerDocument delegates SearchEngine.register`).

Under the delegate the author may add a **delta**: prose, and additional
`throws:` or `on fail` entries (a lookup that finds the target instance can
fail on its own). The delta only ever adds; to change anything the target
declares — narrow a signature, reshape steps — write a regular operation
with a `call` instead of a delegate.

`op`, `fn` and `hlpr` can all delegate. A delegating `op` satisfies §R2's
explicitness through the reference: its public contract is the target's
contract plus the delta, and tooling (`dump`, `context`, a compiled
public view) presents delegates expanded. How the implementation reaches the
target instance — a stored reference, a lookup, an injected factory — is
the implementor's decision (§R3); when the route matters contractually,
state it in the delta's prose.

Delegation targets count as dependencies: the union in §11.1 includes them.
An `api` operation may delegate only when the target's contract satisfies
§24.1's restrictions itself.

> **Ahead:** `deferred` is in §18.1 and `stream` in §19.1.
