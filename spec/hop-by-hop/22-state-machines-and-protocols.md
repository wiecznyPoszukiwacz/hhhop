# Hop 22 — State machines and protocols

Some components may be called only in a certain order. This hop covers the two
ways to state that — a state machine with named states and transitions, and a
single expression over the names of the operations — how to choose between
them, and scenarios: named runs of calls that show a component at work and are
checked against what it declares.

## 22.1 `states:`

A `states:` section defines the component as a state machine. It lists states
and the permitted transitions in arrow notation; a chain abbreviates several
transitions in one line. State names may contain spaces:

```hhhop
class UserStateManager
	states:
		anonymous -> logged in
		logged in -> anonymous
		// or both lines as one chain:
		logged in -> anonymous -> logged in
```

## 22.2 Tying operations to states

Two formal phrases connect operations to the machine:

- in `requires:` — `state is <name>`: the operation may only be invoked in that
  state. Like `transition to`, the phrase introduces its state into the
  component's state graph — a state only, no edge;
- in `steps:` — `transition to <name>`: the point where the state changes. The
  transition does not have to be pre-declared: the pair follows the §9.3
  rule, extended by a third contributor — the component's state graph is
  the union of the `states:` chains,
  the `transition to` phrases in bodies (each adds its state and edge),
  and the `state is` phrases in `requires:`
  (each adds its state, though as a caller obligation it stands outside
  the §9.3 pairing itself).
  A `states:` section with no `transition to` in any body is meaningful:
  the placement is left to the implementor.

```hhhop
class Example
	op login(login string, password string) -> deferred bool
		requires:
			state is anonymous
		steps:
			call self.validateCredentials(login, password)
			if ~ credentials valid
				transition to logged in
```

## 22.3 `protocol:`

The `protocol:` section states the **temporal contract** between a
component's operations as a single sequence expression: operation names
composed with `*` (zero or more), `+` (one or more), `?` (optional),
parentheses for grouping and `|` for alternatives:

```hhhop
class DbSession
	protocol: connect (query | execute)* close
```

The example reads: first `connect`, then any number of `query`/`execute`,
then `close` — and `close` is required, because the expression does not mark
it optional. Callers must invoke the operations in an order the expression
accepts; the implementor may rely on it. Every name in the expression must
be an `op` the component declares or inherits (`extends`, `implements` —
§15.1) — an unknown name is the usual undeclared-name error. Nothing is
inherited through `follows` (§16.1): a follower's operations are its own
declarations, and the expression uses their names, not the role names. As
anywhere, prose can stand in for
the expression (`protocol: ~ close after every session`).

## 22.4 Protocol or state machine?

`protocol:` is meant for **linear lifecycles**. When the rules outgrow one
readable line — branching states, conditions — use the full state machine
(§22.1) instead; do not use both for the same operations.
A component-level `example:` scenario (§22.5) is the expression made
concrete — its call sequence must be one the expression accepts.

## 22.5 Scenarios

At **component level**, `example:` holds worked **scenarios**. A
`scenario <Name>` line opens one and names it; its calls are its indented
block — operation calls with concrete data, in order, each line a call
step (§8.2) with an optional `-> <expected>` tail stating the expected
result, the same arrow the per-op form uses. Several scenarios live
under one section:

```hhhop
class SearchManager
	example:
		scenario RegisterThenSearch
			.registerSearchEngine(~ an engine indexing dataset ds)
			.registerDocument(ds, doc)
			.search(ds, 'hello') -> ~ exactly one hit: doc
```

The name is the scenario's own — a word, unique among the component's
scenarios; it lives in its own namespace, so it never collides with a
type or a member, as a `param` name does not (§6.2). Prose directly
under the `scenario` header says what the run is meant to show; a label
(§7.7) on a call step inside the block labels that step, as a label does
everywhere else. A component-level `example:` holds `scenario` blocks
and prose and nothing else — a call step standing outside a scenario is
an **error**, and so is a `scenario` without a name — a call step is
meaningful only as part of a run: outside a scenario it belongs to no
sequence, offers no name for tooling or a `protocol:` check to address,
and does not say what it is meant to show.

A scenario is a claim about the component, so it is checked against what
the component declares: every called name must be an `op` of the
component (the usual undeclared-name error), and where a `protocol:`
(§22.3) exists, the scenario's call sequence must be one the expression
accepts — a rejected scenario is an **error**. Scenarios are the natural
seed of integration tests; tooling may hand them to the implementor as
test skeletons.
