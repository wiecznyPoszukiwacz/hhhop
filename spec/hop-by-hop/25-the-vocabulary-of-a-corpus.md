# Hop 25 — The vocabulary of a corpus

A corpus builds a vocabulary of its own: names of parameters, longer
explanations kept out of the way, words of the domain. This hop covers where a
`param` entry is visible, notes and the two markers that point to them, and
domain terms.

## 25.1 `param` scopes

A `param` (§6.2) may also be declared **inside a component** (of any kind,
§2.2) — the entry is then local to that component. Dictionary entries resolve
through three scopes, most local first:

- the **component's** dictionary;
- the **file's** top-level entries — a file-level entry shadows other files;
- the **corpus** (§1.2): all top-level entries of the other files. Exactly one
   entry for the name → it is used; several entries with **different types**
   → the use is an error ("ambiguous — declare it in this file"). Identical
   entries in several files (`param file FilePath`) are a permitted
   redundancy — neither an error nor a warning.

## 25.2 Notes

`ref <name>` declares a note: a named block of arbitrary prose and fences.
Its purpose is to receive the content that `REF.<name>` or `NT.<name>`
points to — the marker sits where space is tight (a parameter type, a return
type, a step), the note holds the full story. `REF` stands *in place of* the
element it describes; `NT` stands *next to* an element that is already there:

```hhhop
class Example
	op sort(items Item[], order REF.sorting) -> Item[]

ref sorting
	~ comparator semantics: orders first by span start, then by span length;
	~ stable for equal keys; see the reference fragment:
	```(a, b) => a.start - b.start || a.length - b.length```
```

| Placeholder | Reads as | Meaning |
|---|---|---|
| `REF.<name>` | see the note | an indirection, not an open decision: the detail **is** specified, but lives in a `ref <name>` note where there is room for long prose or code |
| `NT.<name>` | note attached | like `REF`, but additive: it **replaces nothing** — it stands next to an existing element and attaches the `ref <name>` note to it |

Every other placeholder is positional (§3.2). `NT` is the opposite: it
occupies no position, it annotates the element it stands next to:

```hhhop
class Example
	op sortBy(order Ordering NT.sorting) -> Item[]
```

Scope follows the parameter dictionary (§25.1): declared top-level, a note is
visible corpus-wide (§1.2); declared inside a component, it is local to that
component.

## 25.3 Domain terms: `term`

`term <word>` declares a domain term: a word of the project's language
whose definition the corpus states once.

```hhhop
term basket, baskets
	~ the items a user intends to buy, held per session; the single
	~ source of truth for cart contents
```

The header names the term and, after commas, its other written forms —
inflections, plurals, spelling variants. In prose anywhere in the
term's scope, a word equal to the term's name or one of its forms —
compared case-insensitively — **refers to the term**: a reader and
tooling may follow the word to the definition, and a compiled view
appends the definitions of the terms a document uses. The binding is
documentation, not obligation: prose that uses the word differently is
not an error, and no diagnostic polices word use. Scope follows the
parameter dictionary (§25.1): declared top-level, corpus-wide; declared
inside a component, local to it. Unlike a `ref` note (§25.2), which
attaches where its `REF.`/`NT.` marker stands, a term binds by the bare
word alone. Declaring the same word — name or form — for two terms in
one scope is an **error**: a word cannot mean two things at once.
