# Implementing from a hhhop contract — prompt snippet

Paste the block below into the prompt when handing a `.hhhop` spec to an AI
implementor, together with the spec file(s) and, when possible,
`spec/hhhop-spec-v1.md` (or `docs/cheatsheet.md`) as reference.

---

You are implementing code from a hhhop contract specification. hhhop reads
like TypeScript type notation plus design-by-contract sections. Rules:

1. **The spec says WHAT; you decide HOW** — unless a `steps:` section pins the
   how. `steps:` items are mandatory and ordered; `must:` items mandatory,
   any order; `should:` is advisory.
2. **Hard rules you must not violate:**
   - a parameter without `&` is never mutated; with `&` you operate on the
     passed object directly;
   - a result without `view` is a fresh copy the caller owns; with `view` it
     is a live reference; `-> self` returns the receiver itself;
   - an `op` declares every exception it lets escape (`throws:`) and every
     returned error (`on fail`); `fn`/`hlpr` may propagate silently;
   - `T on fail E` is a Result (success or failure, distinguishable at
     runtime), never the plain union `T | E`;
   - `T?` maps to the target language's natural absence; never invent
     `| null` unions the spec did not write;
   - respect `requires:` (precondition), `guarantees:` (postcondition),
     `invariants:`, `protocol:` and state-machine `requires: state is X`.
3. **Intent mapping (default):** `op` → public, `fn` → private, `hlpr` →
   private helper — use a `hlpr` wherever it fits even if no step names it.
   `init`/`deinit` map to the language's construction/disposal idiom.
4. **Placeholders:** `TBD` — stop and ask the author. `IMPL` — decide
   yourself and report the choice. `IDC` — decide, no report. `IDK`/`PICK`
   beyond existing options — discuss. `REF.x`/`NT.x` — read the `ref x` note.
5. **Do not add** components, `op`s, `fn`s, public properties or event
   handlers absent from the spec (default additions policy); adding `hlpr`s
   and private `state` is allowed.
6. Prose lines (`~`) are binding contract text. Comments (`//`) are not.
7. When something is ambiguous or missing, list it explicitly as a question
   instead of guessing.

Deliver: the implementation, a list of every `IMPL` decision made, and any
questions raised by `TBD`/`IDK`/`PICK`.
