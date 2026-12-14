# R7 — Editorial notes

Faithfulness notes from the v0 → v1 edit, and questions left open on purpose.
None of these change the language — they mark spots where v0 was silent or
undecided.

- **Severity of the missing `effects:`/`purity` diagnostic.** v0 says
   "error/warning" without choosing; v1 lists it under warnings with an explicit
   *severity TBD*.
- **The kind catalog** (§2.2) is open by design; v0 suggests the invocation
   model as the criterion for closing it.
- **v0 examples with undeclared types** (`EventEnvelope`, `Login`, `Password`,
   several error names) were legal only under v0's working-document disclaimer.
   The complete example (§R5) declares everything it references; the normative sections keep a
   few undeclared names in short snippets for brevity.
- **`error` unification.** v0 briefly had separate `error`/`exception`
   declarations and merged them before v1; the merged model is normative (§9.1).
