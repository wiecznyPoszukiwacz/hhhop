# R4 — Reserved and left out

## Reserved for future versions

Explicitly outside v1:

- `import` (§1.2) — the keyword is reserved;
- constraints on type parameters (`T extends …`, §23.4) and parametric
  components (`class Cache<T>`);
- `guaranteed` delivery on channels (§21.2);
- the `since <version>` value of `stage:` (§27.1) — the section exists,
  the corpus versioning it presumes does not.

## What hhhop leaves out — and why

Constructs deliberately absent from the language, so their absence is not
mistaken for an oversight.

- **`static`** — whether a member lives on the instance or on the class is an
  implementation decision, not part of the contract. If a specification truly
  needs to force a member to be static, say so in prose (e.g. in `guarantees:`
  or a `~` line); the language offers no keyword for it.
- **A default member declarator** — every member names its kind explicitly
  (`op`, `fn`, `hlpr`, `prop`, `state`, …); no kind is "assumed" so its word
  could be dropped. The declarators carry real content (intent §2.4, the
  helper pull §2.4, the additions policy §27.3), and bare lines are already
  spoken for — prose without `~` (§1.4) and call steps without `call` (§8.2).
- **`abstract`** — the word covers two things, and each already has a home.
  A base that carries shared implementation is an ordinary class that
  others `extends` (§15.1). That it must never be instantiated, or that
  every child must override a member, is said in prose — like `static`,
  the language offers no keyword for it:

```hhhop
class Repository
	~ never instantiated directly; every extending class overrides validate
	fn validate(record object) -> void
```

A list of members that every variant must supply, with no shared
implementation behind it, is a `pattern` (§16.1): each follower owes a
member for every role (§16.3). When callers also need the base as a
type, add an `interface` (§15.4). Whether the target code realizes any
of this as an abstract base class is the implementor's decision — the
mechanics stay out of the contract.
