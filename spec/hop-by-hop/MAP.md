# Hop by Hop — mapa akapitów

Każdy akapit `spec/hhhop-spec-v1.2.md` ma tu swój dom w Hop by Hop. Mapa jest
narzędziem kontroli kompletności: forma jest gotowa, gdy żaden wiersz nie ma
pustego pola „Dom” i każdy ma znak w kolumnie „Zapisane”.

- **Zakres:** cały dokument v1.2. Jedyny wyjątek to §21.2 (profil języka
  Python), pominięta decyzją użytkownika z 2026-12-14 — jej wiersz nie ma
  domu i nie liczy się do kompletności.
- **Linie:** numery linii v1.2 według stanu z 2026-12-14 (plik ma 3112 linii).
  Po zmianie źródła miarodajny jest początek akapitu, nie numer.
- **Dom:** adres sekcji z `PLAN.md`. „Lustro” oznacza miejsce, które tylko
  powtarza regułę (jak dziś §18 i §19).
- **Zapisane:** ✓, gdy akapit jest już w tekście hopa.

## Preambuła i spis treści

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1–3 | tytuł, „Version 1.2 · edited from the working draft…” | `README.md` katalogu (tytuł formy; numer wersji źródła) | ✓ |
| 5–8 | „hhhop is a contract specification language for software.” | Hop 1, wstęp | ✓ |
| 12–38 | Table of contents | `README.md` katalogu (spis etapów i hopów) | ✓ |

## §1 Design principles

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 44–55 | „hhhop is designed around an asymmetric pair of roles:” + dwa punkty | 1.1 | ✓ |
| 57–59 | „A consequence used throughout this document: where TypeScript has a settled notation…” | 1.1 | ✓ |

## §2 Documents and files

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 63–65 | „All `.hhhop` files in a directory and its subdirectories…” | 1.2 | ✓ |
| 67–68 | „The keyword `import` is reserved…” | 1.2; lustro R4 | ✓ |
| 69 | „This whole-directory model is provisional…” | 1.2 | ✓ |
| 70–72 | „Declaration order carries no meaning…” | 1.2 | ✓ |
| 73–76 | „The file is a meaningful unit in exactly three places…” | 26.1; zapowiedź w 1.2 | ✓ |
| 78–90 | „**The main file.** Directives that speak for the corpus as a whole…” | 26.1; zapowiedź w 1.2 | ✓ |

## §3.1 Blocks and indentation

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 96–97 | „Structure is expressed by indentation…” | 1.3 | ✓ |

## §3.2 Comments

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 101 | „`//` starts a comment that runs to the end of the line.” | 1.3 | ✓ |
| 103–106 | „A comment carries no specification content…” | 1.3 | ✓ |
| 108–110 | „Inside a prose line `//` is literal text, not a comment…” | 1.4 | ✓ |

## §3.3 Prose: `~`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 114–119 | „A line of free prose inside a specification is marked with a leading tilde:” + przykład | 1.4 | ✓ |
| 121 | „The tilde is optional when the linter has no doubt the line is prose.” | 1.4 | ✓ |
| 121–122 | „Prose may also appear inline where a condition is expected (see §13).” | 8.5 (treść w całości w akapicie 142–156, który mówi to samo szerzej); zapowiedź w 1.4 | ✓ |
| 124–133 | „Prose may also trail a declaration line whose last element is a type expression…” + przykład | 5.6; zapowiedź w 1.4 | ✓ |
| 135–140 | „Type expressions of the reference language contain no `~`…” | 5.6 | ✓ |
| 142–156 | „**Inline prose and its end.**” + trzy punkty | 8.5 | ✓ |
| 158–161 | „A `~` not surrounded by whitespace stays literal inside any prose.” | 8.5 (o prozie kończącej linię to samo mówi w 5.6 akapit 135–140) | ✓ |

## §3.4 Reference-language fragments: fences

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 165–172 | „A fragment enclosed in triple backticks is a snippet in the reference language (§4):” + przykład | 8.6 | ✓ |
| 174–175 | „Like prose (§3.3), a fence may also stand anywhere a condition is expected…” | 8.6 | ✓ |
| 177–180 | „**Multi-line form.** A fence may span several lines, Markdown-style…” | 8.6 | ✓ |
| 182–187 | „Inside a multi-line fence **all lexical rules are suspended**…” | 8.6 | ✓ |
| 189–198 | „**Language tag.** In the multi-line form, a word right after the opening…” + przykład | 8.6 | ✓ |
| 200–202 | „Without a tag the fragment is in the reference language (§4).” | 8.6 | ✓ |

## §3.5 Labels: `#Name`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 206–212 | „`#Name` attaches a label to a line…” + przykład | 7.7 | ✓ |
| 214–217 | „A label may appear anywhere in the line, including mid-text.” | 7.7 | ✓ |

## §3.6 Placeholders

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 221–224 | „A placeholder formally marks a detail that the spec deliberately leaves open.” | 3.1 | ✓ |
| 226–232 | tabela: wiersze `TBD`, `IMPL`, `IDC`, `IDK`, `PICK` | 3.1 | ✓ |
| 233–234 | tabela: wiersze `REF.<name>`, `NT.<name>` | 25.2; zapowiedź w 3.3 | ✓ |
| 236–241 | „Every placeholder except `NT` is positional…” | 3.2 | ✓ |
| 241–242 | „`NT` is the opposite: it occupies no position…” | 25.2 | ✓ |
| 244–248 | przykład: `-> TBD`, `archive(TBD)`, `IMPL` w `steps:` | 3.2 | ✓ |
| 249 | przykład: `NT.sorting` | 25.2 | ✓ |
| 252–258 | „**Prefer a declaration over an inline placeholder**…” | 5.7 | ✓ |
| 260–262 | „A placeholder-typed declaration is nominal and opaque…” | 5.7 | ✓ |
| 263–265 | „In an `api` operation a placeholder type is not an error…” | 24.2 | ✓ |
| 265–266 | „Placeholders compose with unions…” | 23.1; zapowiedź w 5.7 | ✓ |
| 266–268 | „…a trailing placeholder line inside a `struct` means…an open struct.” | 5.7 | ✓ |
| 270–272 | „The marker words…are reserved…” | 3.3 | ✓ |
| 274 | „How each placeholder behaves in the project phase is described in §22.” | 3.4 (odesłanie zastąpione treścią) | ✓ |

## §4 The reference language

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 278–285 | przykład `reference lang TypeScript` + „The `reference lang` directive (default when omitted: **TypeScript**)…” | 4.2 | ✓ |
| 287 | „`reference lang` also selects the default language of fence fragments (§3.4).” | 4.2; odesłanie do 8.6 | ✓ |
| 288–289 | „As a corpus-wide directive, `reference lang` lives in the corpus's main file (§2).” | 4.2; odesłanie do 26.1 | ✓ |
| 291–295 | „**Common types.** Regardless of the reference language, the following are always valid…” | 4.3 (wyliczenie w całości; `instant` i `duration` omówione w 4.4) | ✓ |
| 297–302 | „**Time.** `instant` is a point in time and `duration` a span of it.” | 4.4 | ✓ |
| 304–308 | przykład: `const REQUEST_TIMEOUT`, `fn schedule` | 4.4 | ✓ |
| 310–311 | „An `instant` has no literal form…” | 4.4 | ✓ |
| 313–324 | „**The spec-level map: `Dict<K, V>`.**” | 23.5; zapowiedź w 4.2 i 4.3 | ✓ |
| 326–331 | „**Function types are greedy.**” | 23.6; zapowiedź w 4.3 | ✓ |

## §5 Types (wstęp)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 335–338 | „Type names start with a **capital letter**…” | 4.1 | ✓ |
| 340–348 | „**The rule binds the names the corpus declares**…” | 4.1 | ✓ |
| 350–352 | „A recommendation, not a rule: name array-typed fields and parameters in the plural…” | 4.1 | ✓ |

## §5.1 Constrained types: `type`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 356–368 | „`type` declares a named type as a base type plus constraint lines:” + przykład | 5.1 | ✓ |
| 370–376 | „The known constraints:” + tabela | 5.2 | ✓ |
| 378–381 | „Arguments are comma-separated words; a `regexp` is written bare…” | 5.1 | ✓ |
| 381–384 | „A constraint the catalog does not name is expressed as prose…” | 5.1 | ✓ |
| 386–396 | „**Bit-width limits.**” + przykład `MessageId` | 5.2 | ✓ |
| 398–405 | „**`secret`.** One constraint stands outside the table…” | 23.7; zapowiedź w 5.2 | ✓ |
| 407–415 | przykład: `type ApiKey`, `struct ProviderConfig` | 23.7 | ✓ |
| 417–418 | „Where a constraint line has no place to stand…” | 5.1 | ✓ |
| 420–426 | „**Any base is legal.**” | 23.6; zapowiedź w 5.1 | ✓ |

## §5.2 Union types

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 430 | „The type system supports unions with `\|` anywhere a…” | 23.1 | ✓ |
| 432–434 | przykład: `type Identifier integer \| string` | 23.1 | ✓ |
| 436–438 | „A union says which types a value may have;…” | 23.1 | ✓ |

## §5.3 Enumerations: `enum`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 442–445 | „An `enum` declares its base type and a closed set of named members.” | 5.3 | ✓ |
| 447–455 | „**Multi-line form.**” + przykład `Status` | 5.3 | ✓ |
| 457–465 | „**Shorthand** when the value equals the name:” + przykład `Month` | 5.3 | ✓ |
| 467–472 | „**Single-line form.**” + przykład `Location` | 5.3 | ✓ |
| 474–485 | „**Integer enums** follow the same rule as string enums…” + przykłady `Flag`, `SecondaryFlag` | 5.3 | ✓ |

## §5.4 Structures: `struct`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 489–501 | „`struct` declares a record of typed fields…” + przykład `Item` | 5.4 | ✓ |
| 503–505 | „Optionality is abstract — "the value may be absent".” | 5.4 | ✓ |
| 507–516 | „**Constraint lines.** A field may own indented constraint lines…” + przykład `Grade` | 5.4 | ✓ |
| 518–523 | „The §5.1 catalog and its rules apply unchanged…” | 5.4 | ✓ |
| 525–526 | „Types may be recursive…” | 5.4 | ✓ |

## §5.5 Constants: `const`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 530–532 | przykład `const MAX_AMOUNT integer = 100` | 5.5 | ✓ |
| 534–546 | „A compound value (array, object) is written as **JSON**…” + przykłady | 5.5 | ✓ |
| 548–554 | „Scalars keep the plain forms above…” | 5.5 | ✓ |

## §5.6 The parameter dictionary: `param`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 558–567 | „`param` declares a module-level dictionary entry binding a parameter name to a type.” + przykład | 6.2 | ✓ |
| 569–570 | „A `param` may also be declared **inside a component**…” | 25.1; zapowiedź w 6.2 | ✓ |
| 570–571 | „Dictionary entries live in their own namespace…” | 6.2 | ✓ |
| 571–580 | „…and resolve through three scopes, most local first:” + trzy zakresy | 25.1 | ✓ |
| 582–585 | „A `param` entry may own constraint lines…” | 6.2 | ✓ |
| 585–587 | „An operation may further detail any parameter…in its `params:` section (§12.13).” | 6.2; odesłanie do 6.4 | ✓ |

## §5.7 Notes: `ref`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 591–595 | „`ref <name>` declares a note: a named block of…” | 25.2 | ✓ |
| 598 | przykład: `op sort(items Item[], order REF.sorting) -> Item[]` | 25.2 | ✓ |
| 600–603 | przykład: `ref sorting` | 25.2 | ✓ |
| 606–608 | „Scope follows the parameter dictionary (§5.6): declared top-level, a…” | 25.2 | ✓ |

## §5.8 Optional values: `?`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 612–620 | „A `?` after any type marks the value as optional…” + przykład | 4.5 | ✓ |
| 622–625 | „`?` reads as a postfix on what it directly follows…” | 4.5 | ✓ |

## §5.9 The `Self` type

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 629 | „`Self` denotes the type of the component it appears…” | 14.5 | ✓ |
| 629–634 | „Inside a `pattern` (§8) it reads as the **follower**…” | 16.2 | ✓ |
| 636–638 | przykład: `op clone() -> Self` | 14.5 | ✓ |
| 640–643 | „**Returning the receiver: `-> self`.** Lowercase `self` as the…” | 14.4 | ✓ |
| 645–647 | przykład: `op default(value, description string?) -> self` | 14.4 | ✓ |
| 649–660 | „Identity implies liveness, so combining it with `view` is…” | 14.4 | ✓ |

## §5.10 Type parameters

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 664–666 | „A `type`, `struct` or `variant` declaration, and an `op`/`fn`/`hlpr`…” | 23.4 | ✓ |
| 669 | przykład: `type Result<T> { ok: true; value: T } \| { ok: false; error: CannonError }` | 23.4 | ✓ |
| 671–672 | przykład: `op map<T, U>(r Result<T>, f fn(T) -> U) -> Result<U>` | 23.4 | ✓ |
| 675–686 | „Binding a name is all this buys. Within the…” | 23.4 | ✓ |
| 688–695 | „A type parameter shadows a corpus type of the…” | 23.4 | ✓ |

## §5.11 Domain terms: `term`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 699–700 | „`term <word>` declares a domain term: a word of…” | 25.3 | ✓ |
| 702–706 | przykład: `term basket, baskets` | 25.3 | ✓ |
| 708–720 | „The header names the term and, after commas, its…” | 25.3 | ✓ |

## §5.12 Closed alternatives: `variant`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 724–725 | „A `variant` declares a value that is **exactly one…” | 23.2 | ✓ |
| 727–733 | przykład: `variant ContentBlock` | 23.2 | ✓ |
| 735–739 | „The first word of a line is the case…” | 23.2 | ✓ |
| 741–747 | „This is what separates a variant from a union…” | 23.2 | ✓ |
| 749 | „**Branching: `match`.** A body branches on the case with…” | 23.3 | ✓ |
| 751–758 | przykład: `steps:` | 23.3 | ✓ |
| 760–767 | „Each `case <name>` line takes a single-line action after…” | 23.3 | ✓ |
| 769–772 | „**On an `api`.** A variant crosses the boundary (§8.1)…” | 24.2 | ✓ |

## §6.1 Declaration: `error`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 778–789 | „Every error that can be returned with `on fail` **and** every exception that can be thrown must be declared with `error`.” + przykład | 9.1 | ✓ |
| 791–794 | „There is a single catalog of errors…” | 9.1 | ✓ |

## §6.2 Thrown exceptions: `throws:` and `throw`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 798–803 | „An operation that may throw declares it in either of two ways:” + dwa punkty | 9.2 | ✓ |
| 805–814 | „**What "thrown" means.**” | 9.2 | ✓ |
| 816–824 | „For the caller both forms answer the same question…” | 9.3 | ✓ |
| 826–840 | dwa przykłady `op add` + „The first says `TooMuch` is raised at that point.” | 9.3 | ✓ |
| 842–851 | „This pairing is a pattern of the language, not a local rule…” | 9.3 | ✓ |
| 853–857 | „**Inherited exceptions.**” | 10.4 | ✓ |
| 859–860 | „An `op` does not inherit silently…” | 10.4 | ✓ |
| 860–862 | „Returned errors (`on fail`, §6.3) never propagate on their own…” | 10.4 | ✓ |

## §6.3 Returned errors: `on fail`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 866–876 | „The phrase `on fail` after the return type lists the errors the operation may **return**…” + przykład `fn tryToStore` | 9.4 | ✓ |
| 878–882 | „`bool on fail WriteError` is **not** the union `bool \| WriteError`…” | 9.4 | ✓ |
| 884–888 | „`on fail X`/`fail with X` pair by the §6.2 rule in an `fn` or `hlpr`…” | 9.4 | ✓ |
| 890–891 | „An operation may combine both mechanisms…” | 9.4 | ✓ |
| 893–903 | „**In a language with one error channel**…” | 9.5 | ✓ |

## §6.4 Handling callee errors: `on`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 907–918 | „When a called function declares thrown exceptions or returned errors…” + przykład | 10.1 | ✓ |
| 920 | „`on error` is the catch-all.” | 10.1 | ✓ |
| 920–921 | „`fail with X` means "return error `X` as the operation's failure outcome" (§6.3).” | 9.4 | ✓ |
| 923–932 | „**A returned error without a handler.**” | 10.2 | ✓ |
| 934–944 | „**Identity mapping: `on * -> fail with *`.**” + przykład | 10.3 | ✓ |
| 946–955 | „`on *` covers every error of the callee…” | 10.3 | ✓ |

## §7 Messaging: bus, channel, event

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 959–960 | „Three declarations describe event-driven communication, from infrastructure to…” | 21.1 | ✓ |
| 962–969 | przykład: `bus RabbitInstance1` | 21.1 | ✓ |
| 971–977 | „**`bus`** names a concrete broker instance — a RabbitMQ…” | 21.1 | ✓ |
| 979–981 | „The two prepositions are deliberately different: `over` layers a…” | 21.1 | ✓ |
| 983–984 | „A channel may carry a **`delivery:`** section stating what…” | 21.2 | ✓ |
| 986–990 | przykład: `channel orderEvents EventEnvelope over RabbitInstance1` | 21.2 | ✓ |
| 992–999 | „One value exists today: `best-effort` — an `emit` on…” | 21.2 | ✓ |
| 1001–1002 | „Emitting and listening are described in §12.7 and §17.…” | 21.1 | ✓ |

## §8 Components (bez §8.1 i §8.2)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1006–1010 | „A component declaration opens with a kind keyword and a name:” | 2.1 | ✓ |
| 1012–1026 | „`class` may be replaced by another kind…” + tabela rodzajów | 2.2 (tabela w całości; szczegóły rodzajów przez odesłania); lustro R6 | ✓ |
| 1028–1030 | „Throughout this document, component means a declaration of *any* kind…” | 2.2 | ✓ |
| 1032–1035 | „`utility` members are implicitly pure…” | 13.4 | ✓ |
| 1037–1046 | „A `utility` has no instance and no state…” | 13.4 | ✓ |
| 1048–1057 | „Directly under the component header, prose is welcome as the component's description.” + przykład | 2.1 | ✓ |
| 1059–1082 | „**Split across files: `continued`.**” | 26.2 | ✓ |
| 1084–1087 | „`external` must be declared…” | 11.3 | ✓ |
| 1089–1093 | „`stdlib` is the one component that needs no declaration at all…” | 11.3 | ✓ |
| 1095–1097 | „Together these form a scale of sources…” | 11.3 | ✓ |
| 1099–1108 | „`pattern` names a familiar design shape…” | 16.1 | ✓ |
| 1110–1116 | „A pattern says as much as its author chooses…” | 16.1 | ✓ |
| 1118–1122 | „A member of a follower claims a role in one of two ways…” | 16.3; zapowiedź w 16.1 | ✓ |
| 1124–1153 | przykład: `pattern Collection`, `pattern Singleton` i ich naśladowcy | 16.1 (wzorce), 16.3 (roszczenia) | ✓ |
| 1155–1160 | „Patterns live in the corpus like everything else…” | 16.1 | ✓ |
| 1162–1168 | „A pattern and an `interface` (§15.3) answer different questions.” | 16.4 | ✓ |
| 1170–1177 | „`app` denotes the application under specification as a whole…” | 11.4 | ✓ |
| 1179–1186 | „`app` is also the natural home for environment events…” | 21.7 | ✓ |
| 1188–1190 | „The catalog of kinds is not yet closed…” | 2.2 | ✓ |

## §8.1 Restrictions on `api`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1194–1223 | „Operations exposed on an `api` cross the boundary between…” | 24.1 | ✓ |

## §8.2 Dependencies: `uses:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1227–1231 | „A dependency on another component is declared in either…” | 11.1 | ✓ |
| 1233–1239 | „The pairing follows the §6.2 rule; the component's full…” | 11.1 | ✓ |
| 1241–1244 | przykład: `class LimitedCart extends ShoppingCart` | 11.1 | ✓ |
| 1246–1252 | „**A dependency on an interface.** A dependency may name…” | 15.5 | ✓ |
| 1254–1260 | przykład: `interface Store` | 15.5 | ✓ |
| 1262–1267 | „A component whose dependency list comes out empty —…” | 11.1 | ✓ |

## §9 Properties (bez §9.1)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1271–1279 | „Five declarators cover component state:” + przykład | 2.3 (`state`, `prop`, `readonly`); 12.2 (`tool`, `part`) | ✓ |
| 1281 | „`state` — private property…” | 2.3 | ✓ |
| 1282 | „`prop` — public property, read-write by default.” | 2.3 | ✓ |
| 1283 | „`readonly` — public property that can only be read.” | 2.3 | ✓ |
| 1283–1284 | „A `set` section under a `readonly` property is an error.” | 12.4 | ✓ |
| 1285–1293 | „`tool` — private member holding an out-of-domain executor…” | 12.2 | ✓ |
| 1294–1297 | „`part` — private member holding a domain component this one is composed of…” | 12.2 | ✓ |
| 1299–1315 | „**Ownership.**” + `supplied`, `managed`, sprzeczność obu naraz | 12.3 | ✓ |
| 1316–1320 | „Without a modifier, ownership is unstated…” (także: parametr `init`, suma zależności) | 12.3 | ✓ |
| 1320–1322 | „On a public component (§12.12) the types of `supplied` members join the surface closure…” | 26.3 | ✓ |
| 1324–1326 | „`supplied` says nothing about exclusivity…” | 12.3; odesłanie do 20.3 | ✓ |
| 1328–1329 | „A property declaration may end with `follows <role>`…” | 16.3 (treść w całości w akapicie 2427–2433 z §15.4, który mówi to samo szerzej); zapowiedź w 2.3 | ✓ |

## §9.1 Accessors: `get()` / `set(value)`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1333–1335 | „A `prop` or `readonly` may carry optional accessor sections,…” | 12.4 | ✓ |
| 1337–1343 | przykład: `prop version integer` | 12.4 | ✓ |
| 1345–1347 | „**Implementor note.** Getters and setters MUST be implemented with…” | 12.4 | ✓ |

## §9.2 Name collisions

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1351–1355 | „Member names share one namespace:” + trzy punkty | 2.5 | ✓ |
| 1357–1361 | „The parameter ↔ member rule has two grounds.” | 2.5; odesłanie do 8.5 | ✓ |
| 1363–1365 | „This binds only the parameter ↔ member relation.” | 2.5; odesłanie do 6.2 | ✓ |
| 1367–1374 | „**Invalid example**” | 2.5 | ✓ |

## §10 Lifecycle members

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1378–1381 | przykład: `init(param integer)` | 12.1 | ✓ |
| 1383–1406 | „**`init(...)`** — brings a new instance into a usable…” | 12.1 | ✓ |

## §11.1 Intent: `op`, `fn`, `hlpr`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1412–1416 | przykład: `op add`, `fn validateItemId`, `hlpr formatItemId` | 2.4 | ✓ |
| 1418–1425 | „`op` declares an operation intended to be called from outside the component…” | 2.4 | ✓ |
| 1427–1428 | „A header may bind type parameters…” | 23.4 (treść w całości w akapicie 664–666 z §5.10 i w regule zakresu 677–680); zapowiedź w 2.4 | ✓ |
| 1430–1431 | „A header may end with `follows <role>`…” | 16.3 (treść w całości w akapicie 2427–2433 z §15.4); zapowiedź w 2.4 | ✓ |
| 1433–1441 | „**Never returning.**” | 17.2 | ✓ |
| 1443–1450 | „`hlpr` declares a helper…” | 2.4 | ✓ |

## §11.2 Parameter forms

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1454–1460 | „A parameter may be written in three ways:” + przykład | 6.1 | ✓ |
| 1462–1466 | „A single word in a header's parentheses is **always a name**…” | 6.1 | ✓ |
| 1468–1474 | „In form 2 the bare name may carry a trailing `?`…” | 6.1 | ✓ |
| 1476–1484 | „The default after `=` is a literal, an enum member in qualified form, a fence…or prose:” + przykład | 6.3 | ✓ |
| 1486–1487 | „A placeholder (§3.6) is also legal in the default position…” | 6.3 | ✓ |
| 1489–1494 | „A qualified enum member (`SortDirection.asc`) is fully known…” | 6.3 | ✓ |
| 1496–1501 | „A parameter of any form may additionally carry a leading `&`…” + przykład | 14.2 | ✓ |
| 1503–1513 | „`&` speaks only about mutation. What the operation may hold on to **after** the call is a separate axis.” + przykład `kept` | 14.3; zapowiedź w 14.2 | ✓ |
| 1515–1525 | „`kept` says the operation holds on to the very object it was passed…” | 14.3 | ✓ |
| 1527–1528 | cytat: „`fn optionalParam(amount ItemAmount = 30)` — with the return type omitted the header is legal…” | 6.1 (reguła `-> void` ma dom w 2.4) | ✓ |

## §11.3 Overloading

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1532–1533 | „`fn`, `hlpr`, and `op` may be overloaded. Overloaded headers…” | 17.1 | ✓ |
| 1535–1539 | przykład: `fn foo() -> bar` | 17.1 | ✓ |
| 1541–1545 | „Each overload is its own contract — sections attach…” | 17.1 | ✓ |
| 1547–1550 | przykład: `op name() -> string` | 17.1 | ✓ |
| 1552–1554 | „**Invalid example** — the snippet above is otherwise erroneous:…” | 17.1 | ✓ |

## §11.4 Result ownership: `view`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1558–1560 | „The word `view` after `->`, before the return type,…” | 14.1 | ✓ |
| 1562–1564 | przykład: `op getChars() -> view Char[]` | 14.1 | ✓ |
| 1566–1570 | „Without `view` the caller receives a **fresh copy it…” | 14.1 | ✓ |

## §11.5 Delegation: `delegates`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1574–1577 | „When an operation forwards 1:1 to an operation of…” | 17.3 | ✓ |
| 1579–1587 | przykład: `class SearchManager` | 17.3 | ✓ |
| 1589–1593 | „The delegate's header is **bare** — no parameters, no…” | 17.3 | ✓ |
| 1595–1599 | „Under the delegate the author may add a **delta**:…” | 17.3 | ✓ |
| 1601–1607 | „`op`, `fn` and `hlpr` can all delegate. A delegating…” | 17.3 | ✓ |
| 1609–1611 | „Delegation targets count as dependencies: the union in §8.2…” | 17.3 | ✓ |

## §11.6 A sequence of results: `stream`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1615–1617 | „The word `stream` after `->` marks that the operation…” | 19.1 | ✓ |
| 1619–1622 | przykład: `fn tokens(source string) -> stream Token` | 19.1 | ✓ |
| 1624–1629 | „`-> stream T` differs from `-> T[]` in *when*…” | 19.1 | ✓ |
| 1631–1639 | „**Order of the words.** `deferred`, `stream`, `view` — time,…” | 19.1 | ✓ |
| 1641–1646 | „**Producing: `yield`.** In the body, `yield <value>` (§13) hands…” | 19.2 | ✓ |
| 1648–1653 | przykład: `fn tokens(source string) -> stream Token` | 19.2 | ✓ |
| 1655–1657 | „**Consuming: `iterate over`.** A stream is consumed by `iterate…” | 19.3 | ✓ |
| 1659–1662 | przykład: `iterate over Lexer.tokens(source) as token` | 19.3 | ✓ |
| 1664–1665 | „Iterating over a `deferred stream` is a `call` to…” | 19.3 | ✓ |
| 1667–1669 | „**Pacing.** How far the producer may run ahead of…” | 19.3 | ✓ |
| 1671–1673 | „**Stopping early.** The consumer may stop before the end.…” | 19.3 | ✓ |
| 1675–1679 | „**Failure.** `on fail` (§6.3) and exceptions (§6.2) keep their…” | 19.4 | ✓ |
| 1681–1684 | „**On an `api`.** `-> stream T` is legal on…” | 24.2 | ✓ |

## §12 Contract sections (wstęp)

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1688–1689 | „Sections appear indented under an operation header…” | 7.1 | ✓ |
| 1691–1698 | „Every section has two equivalent forms…” | 7.1 | ✓ |
| 1700–1706 | „A section may be split into several blocks of the same kind…” | 7.1 | ✓ |

## §12.1 `requires:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1710–1715 | „Conditions the caller must satisfy…” + przykład | 7.2 | ✓ |
| 1717–1718 | „For state-machine components, `requires:` accepts the formal phrase `state is <name>` (§16).” | 22.2 (treść w całości w punkcie listy 2473–2475 z §16); zapowiedź w 7.2 | ✓ |

## §12.2 `guarantees`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1722–1727 | „The contract the caller may rely on:” + przykład | 7.3 | ✓ |
| 1729–1738 | „`guarantees` may also carry **named guarantees**…” + przykład | 7.3 | ✓ |
| 1740–1741 | „Named guarantees in v1: …” | 7.3 (lista w całości; pozostałe przez odesłania); lustro R6 | ✓ |
| 1743–1744 | „The first three are rungs of one ladder…” | 13.1 | ✓ |
| 1746–1748 | „`purity` means the operation **changes nothing and reads nothing that can change**…” | 13.1 | ✓ |
| 1750–1754 | „`read-only` means the operation **changes nothing but may look**…” | 13.1 | ✓ |
| 1756–1760 | „`semi-purity` means **business-pure**…” | 13.1 | ✓ |
| 1762–1771 | „`cancellation` means the operation **can be called off while it runs**…” + przykład | 20.1 | ✓ |
| 1773–1789 | „Four things follow from the word:” + cztery punkty | 20.1 | ✓ |
| 1791–1794 | „On a `stream` operation (§11.6) the guarantee completes stopping early…” | 20.1; odesłanie do 19.3 | ✓ |
| 1796–1806 | „`atomicity` means **all or nothing**…” + przykład | 20.2 | ✓ |
| 1808–1816 | „The guarantee covers what the operation can take back.” | 20.2; odesłanie do 20.3 | ✓ |

## §12.3 `effects:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1820–1825 | „Describes how the operation changes the state of its environment:” + przykład | 7.4 | ✓ |
| 1827–1839 | „Interaction with purity:” + cztery punkty | 13.2; zapowiedź w 7.4 | ✓ |

## §12.4 `steps:`, `must:`, `should:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1843–1853 | „The three body sections describe the implementation…” + trzy punkty | 8.1; odesłanie do 18.3 | ✓ |
| 1855–1859 | „All three share the §13 vocabulary.” | 8.1 | ✓ |

## §12.5 `example:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1863–1868 | „Inputs and expected results, as prose or literals:” + przykład | 7.5 | ✓ |
| 1870–1884 | „At **component level**, `example:` holds worked **scenarios**.” + przykład | 22.5; zapowiedź w 7.5 | ✓ |
| 1886–1896 | „The name is the scenario's own…” | 22.5 | ✓ |
| 1898–1904 | „A scenario is a claim about the component…” | 22.5 | ✓ |

## §12.6 `deprecated:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1908 | „Marks the item as deprecated and **must** describe the…” | 27.2 | ✓ |
| 1910–1914 | przykład: `fn clearScreen() -> void` | 27.2 | ✓ |
| 1916 | „Tooling: builds the chain of deprecated usages.” | 27.2 | ✓ |
| 1918–1920 | „An **empty** `deprecated:` is an error — unlike `logs:`…” | 27.2 | ✓ |

## §12.7 `throws:`, `emits:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1924–1930 | „Declared-effect lists tying an operation to the error catalog (§6.2) and the event catalog (§7):” + przykład | 9.2 (`throws:`); 21.3 (`emits:`) | ✓ |
| 1932–1934 | „`throws:`/`throw X` and `emits:`/`emit E(...)` pair by the §6.2 rule…” | 9.3 (`throws:`); 21.3 (`emits:`) | ✓ |
| 1936–1949 | „`emits:` may also state **exclusive alternatives** with `one of`:” + przykład | 21.4 | ✓ |
| 1951–1953 | „An **ordered pair** of emissions needs no form of its own…” | 21.4 | ✓ |

## §12.8 `invariants:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1957–1963 | „Conditions that hold between any two `op` invocations:” + przykład | 7.6 | ✓ |

## §12.9 `uses:`, `listens:`, `states:` — component level

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1967 | „Described in §8.2, §17, and §16 respectively.” | — (samo odesłanie; sekcja znika, jej trzy tematy mają domy 11.1, 21.5 i 22.1) | — |

## §12.10 `protocol:` — component level

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 1971–1974 | „The `protocol:` section states the **temporal contract** between a…” | 22.3 | ✓ |
| 1976–1979 | przykład: `class DbSession` | 22.3 | ✓ |
| 1981–1990 | „The example reads: first `connect`, then any number of…” | 22.3 | ✓ |
| 1992–1996 | „`protocol:` is meant for **linear lifecycles**. When the rules…” | 22.4 | ✓ |

## §12.11 `logs:` — op or component level

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2000–2002 | „The `logs:` section states the **business logging requirements** of…” | 13.3 | ✓ |
| 2004–2009 | przykład: `op add(item object) -> bool` | 13.3 | ✓ |
| 2011–2020 | „This is a contract for the implementor and for…” | 13.3 | ✓ |

## §12.12 `visibility:` — component level

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2024–2025 | „A component-level section naming the component's place in the…” | 26.3 | ✓ |
| 2027–2030 | przykład: `class SearchManager` | 26.3 | ✓ |
| 2032–2042 | „Two values exist today: `public` — the component belongs…” | 26.3 | ✓ |
| 2044–2051 | „The surface **closes transitively**: every type, error, and event…” | 26.3 | ✓ |

## §12.13 `params:`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2055–2066 | „An operation may detail its parameters in a `params:` section…” + przykład | 6.4 | ✓ |
| 2068–2075 | „Every entry must name a parameter of this operation's header…” | 6.4; odesłanie do 25.2 | ✓ |

## §12.14 `stage:` — where an item stands

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2079–2081 | „Marks where an item stands between the document and…” | 27.1 | ✓ |
| 2083–2086 | przykład: `op bulkRemove(ids ItemId[]) -> void` | 27.1 | ✓ |
| 2088–2095 | „`planned` — the item is fully specified but deliberately…” | 27.1 | ✓ |
| 2097–2103 | „`experimental` — the item is implemented, but its contract…” | 27.1 | ✓ |
| 2105–2106 | „Tooling: `report` inventories `planned` and `experimental` items; a…” | 27.1 | ✓ |

## §12.15 `pace:` — pacing of a `stream`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2110–2112 | „A `stream` operation (§11.6) has two parties, each moving…” | 19.5 | ✓ |
| 2114–2118 | przykład: `op chat(prompt Prompt) -> deferred stream Chunk` | 19.5 | ✓ |
| 2120–2131 | „Four values exist today, ordered from the consumer setting…” | 19.5 | ✓ |
| 2133–2138 | „Prose under the value carries what the word leaves…” | 19.5 | ✓ |

## §12.16 `concurrency:` — component level

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2142–2145 | „A component-level section stating what happens when invocations on…” | 20.3 | ✓ |
| 2147–2150 | przykład: `class SessionStore` | 20.3 | ✓ |
| 2152–2163 | „Three values exist today; they differ in who keeps…” | 20.3 | ✓ |
| 2165–2171 | „Under `serial`, a call the running invocation makes on…” | 20.3 | ✓ |
| 2173–2181 | „Without the section the question is unstated: the implementor…” | 20.3 | ✓ |

## §13 The steps vocabulary

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2185–2186 | „Lines inside `steps:` (and `must:`/`should:` alike) use a small vocabulary of formal phrases…” | 8.1; tabela zbiorcza fraz w R6 | ✓ |
| 2190–2192 | wiersze `call self.method(args)`, `call .method(args)`, `call dependency.method(args)` | 8.2 | ✓ |
| 2193 | wiersz `use <component>` | 11.2 | ✓ |
| 2194 | wiersz `convert x to Type` | 8.4 | ✓ |
| 2195–2196 | wiersze `if <condition>` / `else`, `if <condition> -> <action>` | 8.3 | ✓ |
| 2197–2198 | wiersze `match <x>`, `case <name> as <x>` | 23.3 | ✓ |
| 2199 | wiersz `iterate over <xs> as <x>` | 8.3 | ✓ |
| 2200 | wiersz `in parallel` | R6 (tabela fraz kroków); reguła w 18.3 | ✓ |
| 2201 | wiersz `iterate over <xs> as <x> in parallel` | R6 (tabela fraz kroków); reguła w 18.5 | ✓ |
| 2202 | wiersz `throw X` | 9.2 (treść w całości w punkcie listy 802–803, który mówi to samo szerzej) | ✓ |
| 2203 | wiersz `emit E(payload)` | 21.3 | ✓ |
| 2204 | wiersz `fail with X` | 9.4 (treść w całości w zdaniu 920–921 z §6.4) | ✓ |
| 2205 | wiersz `yield <value>` | 19.2 | ✓ |
| 2206–2208 | wiersze `return <value>`, `return`, `return .method(args)` | 8.4 | ✓ |
| 2209 | wiersz `on X -> <action>` | 10.1 | ✓ |
| 2210 | wiersz `transition to <state>` | R6 (tabela fraz kroków); reguła w 22.2 | ✓ |
| 2211 | wiersz `super(...)` / `super.method()` | R6 (tabela fraz kroków); reguła w 15.3 | ✓ |
| 2213–2217 | „The word `call` itself is optional when the line starts directly with the call…” | 8.2 | ✓ |
| 2219–2222 | „**Identifier capture in prose.**” | 8.5 | ✓ |
| 2223–2225 | „`iterate over lines as line` introduces `line` the same way…; `case text as t` introduces `t` likewise…” | 8.5 (`iterate`); 23.3 (`case`) | ✓ |
| 2187–2211 | cała tabela fraz kroków, wiersz po wierszu z adresami Hop by Hop | lustro R6 | ✓ |

## §14 Asynchrony: `deferred`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2229–2230 | „The keyword `deferred` before a return type marks the…” | 18.1 | ✓ |
| 2232–2236 | przykład: `fn notifyUser() -> deferred bool` | 18.1 | ✓ |
| 2238–2242 | „`deferred` is agnostic about mechanism: the implementation maps it…” | 18.1 | ✓ |
| 2244–2247 | „**Propagation rule.** If a body section (§12.4) contains a…” | 18.2 | ✓ |

## §14.1 Parallel steps: `in parallel`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2251–2253 | „`deferred` says the result arrives later; `in parallel` says…” | 18.3 | ✓ |
| 2255–2263 | przykład: `fn checkout(cart Cart) -> deferred Receipt` | 18.3 | ✓ |
| 2265–2282 | „Each line directly under `in parallel` is one branch;…” | 18.3 | ✓ |
| 2284–2289 | „In `steps:` and `must:` the block is an obligation,…” | 18.3 | ✓ |
| 2291–2295 | „`in parallel` does not by itself make the operation…” | 18.3 | ✓ |
| 2297–2307 | „**When a branch fails.** A branch fails when an…” | 18.4 | ✓ |
| 2309–2310 | „Where the independent thing is the runs of a…” | 18.5 | ✓ |
| 2312–2315 | przykład: `iterate over items as item in parallel` | 18.5 | ✓ |
| 2317–2319 | „The runs are unordered, all of them must finish…” | 18.5 | ✓ |

## §15.1 The relations

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2325–2330 | „\| Keyword \| Meaning \|…” | 15.1 | ✓ |
| 2332–2339 | „The three main relations form a scale, from the…” | 15.1 | ✓ |
| 2341–2343 | „A component may follow several patterns, listed after one…” | 16.2 | ✓ |
| 2345–2348 | przykład: `class Registry follows Singleton, Collection` | 16.2 | ✓ |
| 2350–2351 | „The relation graphs must be acyclic: a component that…” | 15.1 | ✓ |

## §15.2 Overriding

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2355–2358 | „When a class overrides a parent's operation, the override…” | 15.2 | ✓ |
| 2360–2367 | przykład: `class LimitedCart extends ShoppingCart` | 15.2 | ✓ |
| 2369–2370 | „When the parent operation is overloaded (§11.3), the bare…” | 15.2 | ✓ |
| 2372–2377 | „**`super(...)`** — calls the parent's version of *the method…” | 15.3 | ✓ |
| 2379–2383 | „**Invalid example** — `LimitedCart` does not override `remove`, so:” + przykład | 15.3 | ✓ |

## §15.3 `interface`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2387–2401 | „An interface is a component kind (§8) with no…” | 15.4 | ✓ |
| 2403–2408 | przykład: `interface ItemContainer` | 15.4 | ✓ |

## §15.4 Claiming a pattern role: `follows`

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2412–2413 | „In a component that follows a pattern (§8), a…” | 16.3 | ✓ |
| 2415–2425 | przykład: `class Stack follows Collection` | 16.3 | ✓ |
| 2427–2433 | „`follows <role>` closes the declaration. On an `op`, `fn`…” | 16.3 | ✓ |
| 2435–2439 | „A member named like a role claims that role…” | 16.3 | ✓ |
| 2441–2445 | „The kind of the member is part of the…” | 16.3 | ✓ |
| 2447–2449 | „The role is looked up in the patterns the…” | 16.3 | ✓ |
| 2451–2454 | „`follows <role>` naming a role that no followed pattern…” | 16.3 | ✓ |

## §16 State machines

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2458–2460 | „A `states:` section defines the component as a state…” | 22.1 | ✓ |
| 2462–2469 | przykład: `class UserStateManager` | 22.1 | ✓ |
| 2471–2485 | „Two formal phrases connect operations to the machine:…” | 22.2 | ✓ |
| 2487–2495 | przykład: `op login(login string, password string) -> deferred bool` | 22.2 | ✓ |

## §17 Event listeners

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2499–2500 | „A component subscribes to a channel with `listens:` and…” | 21.5 | ✓ |
| 2502–2509 | przykład: `class StorageManager` | 21.5 | ✓ |
| 2511–2515 | „`listens:` and `when` pair by the §6.2 rule: `listens:`…” | 21.5 | ✓ |
| 2517–2523 | „`when` resembles an `op`/`fn`, but it is invoked by…” | 21.5 | ✓ |
| 2525–2535 | „A handler may carry a **filter**: `if <cond>` after…” | 21.6 | ✓ |
| 2537–2540 | „The word `otherwise` in place of a filter marks…” | 21.6 | ✓ |
| 2542–2549 | przykład: `when AddedToCart(item) if item.amount > 10` | 21.6 | ✓ |

## §18 Diagnostics summary

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2553 | „Rules stated throughout this document, collected for tooling authors.” | R1 | ✓ |
| 2555–2559 | „There are two severities: **error** and **warning**. Where the…” | R1 | ✓ |
| 2561 | „**Errors**” | R1 | ✓ |
| 2565–2621 | tabela: 57 wierszy, od „referenced type, error, event, channel, bus, `ref` no…” | R1 | ✓ |
| 2623 | „**Warnings**” | R1 | ✓ |
| 2627–2635 | tabela: 9 wierszy, od „`Record` whose key type the reference language reject…” | R1 | ✓ |
| 2637–2642 | „**Tooling metadata** (informative)…” | R1 | ✓ |

## §19 Reserved for future versions

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2646–2653 | „Explicitly outside v1:…” | R4 | ✓ |

## §20 Hard requirements on the implementor

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2659–2660 | „Unlike the suggestions of §21, the rules here are…” | R2 | ✓ |
| 2662–2722 | „**A parameter without `&` must not be mutated** (§11.2)…” | R2 | ✓ |

## §20.1 Additions policy

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2726–2729 | „Whether the implementor may introduce elements **absent from the…” | 27.3 | ✓ |
| 2731–2740 | „\| Element \| Default \|…” | 27.3 | ✓ |
| 2742–2747 | „The author overrides the defaults with an `additions:` section…” | 27.3 | ✓ |
| 2749–2753 | przykład: `additions:` | 27.3 | ✓ |

## §21 Implementation suggestions

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2757–2761 | „This section is non-normative. Where the spec states intent…” | R3 | ✓ |

## §21.1 Profile: default

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2765–2771 | „\| Declarator \| Suggested mapping \|…” | R3 | ✓ |
| 2773–2778 | „For `view` results (§20): TypeScript's `ReadonlyArray` is a good…” | R3 | ✓ |
| 2780–2783 | „For `throws:` (§6.2): the target language's exceptions where it…” | R3 | ✓ |
| 2785–2787 | „For `on fail` (§6.3): implement it as a `Result<T,…” | R3 | ✓ |
| 2789–2793 | „Where `throws:` and `on fail` share one channel (§6.3):…” | R3 | ✓ |
| 2795–2797 | „For `variant` (§5.12): the target language's sum type —…” | R3 | ✓ |
| 2799–2800 | „For `T?` (§5.8): the target language's natural absence —…” | R3 | ✓ |
| 2802–2807 | „For `stream` (§11.6): the target language's lazy sequence —…” | R3 | ✓ |
| 2809–2811 | „For `guarantees cancellation` (§12.2): an `AbortSignal` parameter in…” | R3 | ✓ |
| 2813–2815 | „For `guarantees atomicity` (§12.2): check everything before the first…” | R3 | ✓ |
| 2817–2819 | „For `kept` (§11.2): an ordinary reference in TypeScript, Python…” | R3 | ✓ |
| 2821–2824 | „For `guarantees read-only` (§12.2): `&self` in Rust, against `&mut…” | R3 | ✓ |
| 2826–2830 | „For `concurrency:` (§12.16): `serial` is a mutex around the…” | R3 | ✓ |
| 2832–2834 | „For `Dict<K, V>` (§4): a map keyed by a…” | R3 | ✓ |
| 2836–2837 | „For `bytes` (§4): `Uint8Array` in TypeScript, `bytes` in Python,…” | R3 | ✓ |
| 2839–2842 | „For `secret` (§5.1): masking where values are rendered —…” | R3 | ✓ |
| 2844–2847 | „For `instant` and `duration` (§4): `Date` and a number…” | R3 | ✓ |

## §21.2 Profile: Python

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2851–2936 | cała sekcja (profil języka Python) | — pominięta decyzją użytkownika z 2026-12-14 | — |

## §22 Workflow: author and implementor

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2939–2942 | „A hhhop document passes through two phases:” + „Spec phase” | 27.4; zapowiedź w 3.4 | ✓ |
| 2943–2955 | „Project phase” + lista `IMPL`, `IDC`, `IDK`, `PICK`, `TBD` | 3.4 | ✓ |
| 2957–2958 | „Decisions left open by the spec's intent-only statements…” | 27.4 | ✓ |
| 2960–2968 | „Both phases assume the spec comes before the code… **Spec-after-the-fact**…” | 27.4 | ✓ |
| 2970–2977 | „The spec may also run ahead of a living implementation.” | 27.4 | ✓ |

## §23 What hhhop leaves out — and why

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 2981–2982 | „Constructs deliberately absent from the language, so their absence…” | R4 | ✓ |
| 2984–2997 | „**`static`** — whether a member lives on the instance…” | R4 | ✓ |
| 3000–3002 | przykład: `class Repository` | R4 | ✓ |
| 3005–3010 | „A list of members that every variant must supply,…” | R4 | ✓ |

## Appendix A: complete example

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 3014–3015 | „A condensed, self-consistent specification exercising most of the language.…” | R5 | ✓ |
| 3017–3094 | przykład: `reference lang TypeScript` | R5 | ✓ |

## Appendix B: editorial notes

| Linie | Akapit (początek) | Dom | Zapisane |
|---|---|---|---|
| 3098–3100 | „Faithfulness notes from the v0 → v1 edit, and…” | R7 | ✓ |
| 3102–3112 | „**Severity of the missing `effects:`/`purity` diagnostic.** v0 says…” | R7 | ✓ |

## Tekst nowy (bez źródła w v1.2)

| Sekcja | Co | Zapisane |
|---|---|---|
| Hop 1, wstęp | akapit „This hop covers…” | ✓ |
| 1.2 | nazwanie całości słowem „corpus” przy pierwszym użyciu (v1.2 używa go bez definicji) | ✓ |
| 1.5 | przykład `ShoppingCart` okrojony z Appendix A oraz lista „gdzie to jest wyjaśnione” | ✓ |
| `README.md` | opis formy, zasada adresów, nazwy i obietnice etapów | ✓ |
| Hop 2, wstęp | akapit „A specification is made of components…” | ✓ |
| 2.2 | „see below” w wierszach `utility`, `external` i `app` zastąpione adresem sekcji | ✓ |
| 2.3 | zdanie „Five declarators cover component state. The first three:” (w źródle: „Five declarators cover component state:”) i przykład skrócony do trzech linii | ✓ |
| Hop 3, wstęp | akapit „A specification does not have to settle everything…” | ✓ |
| 3.2 | przykład bez linii `NT.sorting`; akapit urwany przed zdaniem o `NT` | ✓ |
| 3.4 | zdanie „A document passes through two phases…”; „Project phase” jako akapit zamiast punktu listy | ✓ |
| Hop 4, wstęp | akapit „A contract says what goes into an operation and what comes out of it…” | ✓ |
| 4.1 | „when §4 accounts for it” zapisane jako „when §4.2 or §4.3 accounts for it” (jedna sekcja źródła ma tu dwa adresy) | ✓ |
| 4.3, 4.4 | bez pogrubionego początku akapitu (`**Common types.**`, `**Time.**`) — jest tytułem sekcji | ✓ |
| Hop 5, wstęp | akapit „The types of §4.2 and §4.3 come ready-made…” | ✓ |
| 5.1 | adres „(§5.2)” po słowach „the catalog” — w źródle tabela stoi tuż nad tym zdaniem, tu jest w następnej sekcji | ✓ |
| 5.7 | zdanie „A trailing placeholder line inside a `struct` means…” zaczyna się tutaj wielką literą; w źródle jest drugą połową zdania o uniach (pierwsza połowa ma dom w 23.1) | ✓ |
| Hop 6, wstęp | akapit „An operation header lists its parameters between the parentheses…” | ✓ |
| 6.1 | uwaga „`fn optionalParam(amount ItemAmount = 30)` — with the return type omitted…” jako zwykły akapit; w źródle jest cytatem-blokiem, a ten jest tu zarezerwowany dla „Ahead” i „Invalid example” | ✓ |
| 6.2 | zdanie „Dictionary entries live in their own namespace (…).” kończy się na nawiasie; w źródle biegnie dalej („and resolve through three scopes…”, dom w 25.1) | ✓ |
| Hop 7, wstęp | akapit „The header says what an operation takes and what it returns…” | ✓ |
| 7.2, 7.4, 7.5, 7.7 | kontekst przykładu z nagłówkiem operacji: `op add(item object) -> bool` (7.2, 7.4, 7.7) i `fn validateItemId(id ItemId) -> bool` (7.5) — tak te sekcje stoją w Appendix A | ✓ |
| 7.3 | kontekst przykładu nazwanych gwarancji: `hlpr formatItemId(id ItemId) -> string` nad `guarantees purity` i `op remove(id ItemId) -> void` nad `guarantees idempotency:` — nagłówki wzięte z §11.1 i §8, w źródle oba fragmenty stoją bez nagłówka | ✓ |
| 7.6 | zdanie „`invariants:` stands at component level.” — w źródle mówi to tylko nagłówek sekcji („— component level”) | ✓ |
| Hop 8, wstęp | akapit „The contract of §7.1–§7.6 says what an operation does for its caller…” | ✓ |
| 8.1 | zdanie „A body in `steps:`, taken from the complete example (§R5):” i przykład — kroki `op add` z Appendix A bez `requires:`, `effects:` i końcowego `call .tryToStore()` z handlerami; §13 nie ma żadnego przykładu kodu | ✓ |
| 8.1 | „§13” zapisane jako §R6 (tabela zbiorcza fraz); w innych hopach „§13” to §8.1, gdzie słownik jest wprowadzany | ✓ |
| 8.2, 8.3, 8.4 | tabela fraz z §13 podzielona na trzy tabele z powtórzonym nagłówkiem „Phrase / Meaning”; wiersze dosłownie | ✓ |
| 8.5 | „(§13)” przy „an `iterate over` or `match` subject” zapisane jako dwa adresy (§8.3, §23.3); „Trailing prose (above)” jako „Trailing prose (§5.6)”; zdanie o `iterate over lines as line` kończy się kropką, bez części o `case text as t` (dom w 23.3) | ✓ |
| 8.6 | potrójny grawis w tekście zapisany jako kod w linii (`` ``` ``) w trzech miejscach — w źródle stoi goły i w Markdownie dwa pierwsze wystąpienia łączą się w fragment kodu | ✓ |
| 8.6 | kontekst przykładów: `fn validateItemId(id ItemId) -> bool` nad `steps:` z fence oraz `op add(item object) -> bool` nad `example:` z tagiem `sql` — w źródle oba fragmenty stoją bez nagłówka | ✓ |
| Hop 9, wstęp | akapit „An operation does not always succeed…” | ✓ |
| 9.2 | zdanie „`throws:` and `emits:` are declared-effect lists tying an operation to the error catalog (§9.1) and the event catalog (§21.1). The first of the two:” — w źródle równoważnik zdania pod nagłówkiem „`throws:`, `emits:`” („Declared-effect lists tying an operation to…”); przykład skrócony do linii `throws: TooMuch` | ✓ |
| 9.2 | „the error catalog (§6.2)” zapisane jako §9.1, gdzie katalog jest wprowadzany — §6.2 to tutaj sama sekcja 9.2 | ✓ |
| 9.2 | „(the inherited exceptions below)” zapisane jako „(the inherited exceptions, §10.4)” | ✓ |
| 9.2 | kontekst przykładu: `class Example` i `op add(item object) -> bool` nad linią `throws: TooMuch` — w źródle fragment stoi bez nagłówka | ✓ |
| 9.3 | „pair by the §6.2 rule” w akapicie z §12.7 zapisane jako „pair by this rule” — reguła stoi w tej samej sekcji | ✓ |
| 9.3 | „`states:`/`transition to` (§16)” zapisane z adresem §22.2, gdzie stoi zdanie o tej parze | ✓ |
| 9.3, 9.4 | kontekst przykładu: linia `class Example` nad nagłówkiem operacji; wcięcie bez zmian, bo w źródle nagłówek stoi już o poziom w głąb | ✓ |
| 9.4 | zdanie „`fail with X` means "return error `X` as the operation's failure outcome".” bez końcowego „(§6.3)” — adres wskazywałby sekcję, w której zdanie stoi | ✓ |
| 9.5 | początek akapitu „In a language with one error channel” bez pogrubienia — jest tytułem sekcji, a zostaje jako początek zdania | ✓ |
| Hop 10, wstęp | akapit „A call may end in an error of the operation called…” | ✓ |
| 10.1 | wiersz `on X -> <action>` jako tabela z nagłówkiem „Phrase / Meaning”, bez końcowego „(§6.4)” — adres wskazywałby sekcję, w której wiersz stoi | ✓ |
| 10.1, 10.3 | kontekst przykładu: `class Example` i nagłówek operacji nad `steps:` — `op add(item object) -> bool` z Appendix A, uzupełniony o `on fail` z błędami, które ciało zwraca przez `fail with` (10.1: `ExtraError`; 10.3: `ExtraError \| WriteError \| OtherError`), czego od `op` wymaga §9.4; w źródle oba fragmenty stoją bez nagłówka | ✓ |
| 10.2 | bez pogrubionego początku akapitu (`**A returned error without a handler.**`) — jest tytułem sekcji | ✓ |
| 10.4 | „the two declared forms above” zapisane jako „the two declared forms (§9.2)” | ✓ |
| 1.4, 2.3, 2.4, 2.5, 3.2, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4, 7.6 | kontekst przykładu: linia `class Example` nad fragmentem (w 1.4 także nagłówek `fn validateItemId(id ItemId) -> bool`, wzięty z §11.1) i wcięcie o poziom głębiej | ✓ |
| Hop 11, wstęp | akapit „A component rarely works alone. This hop…” | ✓ |
| 11.1 | „§13” zapisane jako „§8.2, §11.2” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 11.1 | „§8” zapisane jako „§11.3, §16.1” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 11.2 | wiersz `use <component>` z tabeli §13 pod powtórzonym nagłówkiem „Phrase / Meaning” | ✓ |
| 11.2 | przykład: krok `use Logger ~ for the audit trail` z wiersza tabeli, pokazany pod nagłówkiem `op add(item object) -> bool` i `steps:` — w źródle fraza nie ma przykładu poza wierszem | ✓ |
| Hop 12, wstęp | akapit „A component comes into being, holds on…” | ✓ |
| 12.1, 12.2, 12.3, 12.4 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 12.2 | zdanie „Five declarators cover component state; the first three are in §2.3. The last two:” (w źródle: „Five declarators cover component state:”) i przykład skrócony do dwóch linii | ✓ |
| 12.3 | bez pogrubionego początku akapitu (`**Ownership.**`) — jest tytułem sekcji | ✓ |
| 12.3 | akapit „The two contradict each other…” kończy się na „dependency union of §11.1.”; w źródle biegnie dalej („On a public component…”, dom w 26.3) | ✓ |
| Hop 13, wstęp | akapit „§7.3 lists the named guarantees and §7.4…” | ✓ |
| 13.1 | „The first three are rungs of one ladder” zapisane jako „The guarantees `purity`, `read-only` and `semi-purity` (§7.3) are rungs of one ladder” — lista, do której odnosi się „the first three”, stoi w 7.3 | ✓ |
| 13.3 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 13.4 | „§9” zapisane jako „§2.3, §12.2” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| Hop 14, wstęp | akapit „A value passes between a caller and…” | ✓ |
| 14.1, 14.2, 14.3, 14.4, 14.5 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 14.4 | bez pogrubionego początku akapitu (``**Returning the receiver: `-> self`.**``) — jest tytułem sekcji | ✓ |
| 14.4 | „The contrast with `Self` above” zapisane jako „The contrast with `Self` (§14.5)” — typ `Self` stoi tu w następnej sekcji | ✓ |
| 14.5 | akapit kończy się po pierwszym zdaniu; dalsza część („Inside a `pattern`…”) ma dom w 16.2, a przykład `op clone() -> Self` stoi tu bezpośrednio po tym zdaniu | ✓ |
| Hop 15, wstęp | akapit „Components are bound to one another by…” | ✓ |
| 15.3 | „(here: `add`)” zapisane jako „(in the example of §15.2: `add`)” — przykład, do którego odnosi się „here”, stoi tu w poprzedniej sekcji | ✓ |
| 15.3 | kontekst błędnego przykładu: `class LimitedCart extends ShoppingCart`, `op add` i `steps:` nad linią `super.remove()` — nagłówki z przykładu w 15.2, w źródle linia stoi sama | ✓ |
| 15.5 | bez pogrubionego początku akapitu (`**A dependency on an interface.**`) — tytuł sekcji mówi to samo; „wherever the union above takes a component” zapisane jako „wherever the dependency union (§11.1) takes a component” | ✓ |
| Hop 16, wstęp | akapit „Some shapes recur: a collection, a singleton,…” | ✓ |
| 16.1 | przykład ograniczony do dwóch deklaracji `pattern`; deklaracje naśladowców z tego samego bloku źródła stoją w 16.3 | ✓ |
| 16.2 | zdanie „A component adopts a pattern by naming it after `follows` in its header (§15.1).” — przypadek podstawowy; w źródle wynika tylko z wiersza `follows` tabeli relacji | ✓ |
| 16.2 | „Inside a `pattern` (§8) it reads as the follower” zapisane jako „Inside a `pattern` the `Self` type (§14.5) reads as the follower”; zdanie kończy się kropką — w źródle dwukropkiem przed przykładem, który stoi w 14.5 | ✓ |
| 16.3 | „by ending its declaration with `follows <role>` (§15.4)” bez adresu — wskazywałby sekcję, w której zdanie stoi | ✓ |
| 16.3 | kolejność: akapit i przykład z §15.4 (2412–2425) przed akapitem i przykładem z §8 (1118–1140) — zdanie ogólne najpierw; z bloku źródła 1136–1153 stoi tu tylko `class ShoppingCart follows Collection`, a linie `class Config follows Singleton` (1150–1152) są pominięte jako identyczne z 2422–2424 | ✓ |
| 16.3 | „§9” zapisane jako „§2.3, §12.2” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| Hop 17, wstęp | akapit „Three things an operation header can do…” | ✓ |
| 17.1 | uwaga „Invalid example — the snippet above is otherwise erroneous…” bezpośrednio pod przykładem `fn foo`, którego dotyczy — w źródle stoi na końcu sekcji, pod drugim przykładem | ✓ |
| 17.1 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 17.2 | bez pogrubionego początku akapitu (`**Never returning.**`) — jest tytułem sekcji | ✓ |
| Hop 18, wstęp | akapit „So far every operation has returned before…” | ✓ |
| 18.1, 18.3 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 18.2 | bez pogrubionego początku akapitu (`**Propagation rule.**`) — jest tytułem sekcji | ✓ |
| 18.3 | „§13” zapisane jako „§8.4, §8.3, §23.3” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 18.3 | „The propagation rule above” zapisane jako „The propagation rule (§18.2)” | ✓ |
| 18.4 | bez pogrubionego początku akapitu (`**When a branch fails.**`) — jest tytułem sekcji | ✓ |
| 18.5 | kontekst przykładu: `class Example`, nagłówek `fn saveAll(items Item[]) -> void` i `steps:` nad pętlą — nagłówek nowy, w źródle pętla stoi sama | ✓ |
| Hop 19, wstęp | akapit „An operation may hand over more than…” | ✓ |
| 19.1, 19.2, 19.5 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 19.2 | bez pogrubionego początku akapitu (``**Producing: `yield`.**``) — jest tytułem sekcji; „`yield <value>` (§13)” bez adresu — wskazywałby sekcję, w której zdanie stoi | ✓ |
| 19.2 | wiersz `yield <value>` z tabeli §13 pod powtórzonym nagłówkiem „Phrase / Meaning” | ✓ |
| 19.3 | kontekst przykładu: `class Example`, nagłówek `fn parse(source string) -> void` i `steps:` nad pętlą — nagłówek nowy, w źródle pętla stoi sama | ✓ |
| 19.4 | bez pogrubionego początku akapitu (`**Failure.**`) — tytuł sekcji mówi to samo | ✓ |
| Hop 20, wstęp | akapit „Three statements about a run that is…” | ✓ |
| 20.1 | „§6” zapisane jako „§9.2, §9.4” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 20.1, 20.2 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| Hop 21, wstęp | akapit „Components also talk without calling one another:…” | ✓ |
| 21.3 | zdanie „`throws:` (§9.2) and `emits:` are declared-effect lists… The second of the two:” — jak w 9.2, w źródle równoważnik zdania pod nagłówkiem „`throws:`, `emits:`”; przykład skrócony do linii `emits: AddedToCart`, pod linią `class Example` i nagłówkiem `op add(item object) -> bool` | ✓ |
| 21.3 | wiersz `emit E(payload)` z tabeli §13 pod powtórzonym nagłówkiem „Phrase / Meaning” | ✓ |
| 21.4 | kontekst przykładu: `class Example` i nagłówek `op save(document Document) -> void` nad linią `emits one of:` — nagłówek nowy, w źródle linia stoi sama | ✓ |
| 21.6 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 21.7 | „`app` is also the natural home…” zapisane jako „`app` (§11.4) is also…” — „also” odnosi się do opisu `app`, który stoi tu w innym hopie | ✓ |
| Hop 22, wstęp | akapit „Some components may be called only in…” | ✓ |
| 22.2 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| Hop 23, wstęp | akapit „The types of §4.2–§5.5 carry most specifications.…” | ✓ |
| 23.1 | zdanie „Placeholders compose with unions (…).” kończy się na nawiasie; w źródle biegnie dalej („and a trailing placeholder line inside a `struct`…”, dom w 5.7) | ✓ |
| 23.3 | bez pogrubionego początku akapitu (``**Branching: `match`.**``) — tytuł sekcji mówi to samo; „A body branches on the case with `match` (§13)” bez adresu — wskazywałby sekcję, w której zdanie stoi | ✓ |
| 23.3 | kontekst przykładu: `class Example` i nagłówek `fn render(block ContentBlock) -> void` nad `steps:` — nagłówek nowy, w źródle fragment zaczyna się od `steps:` | ✓ |
| 23.3 | wiersze `match <x>` i `case <name> as <x>` z tabeli §13 pod powtórzonym nagłówkiem „Phrase / Meaning” | ✓ |
| 23.3 | zdanie „`case text as t` introduces `t` the way `iterate over lines as line` introduces `line` (§8.5), scoped to that case's body.” — w źródle druga połowa zdania o `iterate over` („`case text as t` introduces `t` likewise, scoped to that case's body”), której pierwsza połowa stoi w 8.5 | ✓ |
| 23.4 | kontekst przykładu: linia `class Example` nad dwiema operacjami — w źródle stoją wcięte pod deklaracją `type`, bez nagłówka komponentu | ✓ |
| 23.5 | bez pogrubionego początku akapitu (``**The spec-level map: `Dict<K, V>`.**``) — jest tytułem sekcji | ✓ |
| 23.6 | „the bases the table names” zapisane jako „the bases the table of §5.2 names”, a „an unnamed constraint above” jako „an unnamed constraint (§5.1)” — tabela i reguła stoją tu w innym hopie | ✓ |
| 23.7 | bez pogrubionego początku akapitu (``**`secret`.**``) — tytuł sekcji mówi to samo; „One constraint stands outside the table” zapisane jako „…outside the table of §5.2” | ✓ |
| Hop 24, wstęp | akapit „An `api` is the kind whose operations…” | ✓ |
| 24.1 | „§14” zapisane jako „§18.1, §18.2” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 24.1 | „§11.2” zapisane jako „§14.2, §14.3” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| 24.2 | akapity o `stream` i o `variant` bez pogrubionego początku (``**On an `api`.**``) — w źródle odróżnia on akapit od reszty sekcji, tu jest tematem całego hopa | ✓ |
| 24.2 | zdanie „An `api` operation may delegate only when…” powtórzone z 17.3 (lustro) | ✓ |
| 24.2 | zdanie „An `in parallel` block (§18.3) is available inside an `api` op only while no branch calls anything `deferred`.” — w źródle koniec dłuższego zdania („…and an `in parallel` block is available inside an `api` op (§8.1) only while…”), które ma dom w 18.3 (lustro) | ✓ |
| Hop 25, wstęp | akapit „A corpus builds a vocabulary of its…” | ✓ |
| 25.1 | „Dictionary entries live in their own namespace (…) and resolve through three scopes” zapisane jako „Dictionary entries resolve through three scopes” — część o przestrzeni nazw stoi w 6.2; „A `param` may also be declared” zapisane jako „A `param` (§6.2) may also be declared” | ✓ |
| 25.1 | trzy zakresy jako lista punktowana — w źródle numerowana; podzbiór Markdownu formy nie ma list numerowanych, a kolejność zapowiada zdanie „most local first” | ✓ |
| 25.2 | „`REF.<name>` or `NT.<name>` (§3.6) points to” bez adresu — oba znaczniki stoją w tej samej sekcji | ✓ |
| 25.2 | kontekst przykładu: linia `class Example` nad operacją — w źródle stoi wcięta nad deklaracją `ref`, bez nagłówka komponentu | ✓ |
| 25.2 | wiersze `REF.<name>` i `NT.<name>` pod powtórzonym nagłówkiem tabeli „Placeholder / Reads as / Meaning”, bez adresu „(§5.7)” — wskazywałby sekcję, w której wiersze stoją | ✓ |
| 25.2 | zdanie „Every other placeholder is positional (§3.2).” przed „`NT` is the opposite…” — w źródle zdanie o `NT` stoi tuż po akapicie o placeholderach pozycyjnych | ✓ |
| 25.2 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| Hop 26, wstęp | akapit „A corpus that grows needs some housekeeping.…” | ✓ |
| 26.1 | „The file is a meaningful unit in exactly three places…” jako akapit — w źródle punkt listy | ✓ |
| 26.2 | bez pogrubionego początku akapitu (``**Split across files: `continued`.**``) — tytuł sekcji mówi to samo | ✓ |
| 26.3 | zdanie „On a public component the types of `supplied` members join the surface closure…” (z §9) bez adresu „(§12.12)” — wskazywałby sekcję, w której zdanie stoi | ✓ |
| Hop 27, wstęp | akapit „A specification lives next to code that…” | ✓ |
| 27.1, 27.2 | kontekst przykładu: linia `class Example` nad fragmentem | ✓ |
| 27.4 | punkt „Project phase” bez listy placeholderów: „This is where delegated decisions are made (§3.4).” — w źródle dwukropek i lista, która stoi w 3.4; zdanie „Decisions left open…” jako ciąg dalszy punktu | ✓ |
| R1 | „§11.6” zapisane jako „§19.1, §19.2” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| R1 | wiersz o niezadeklarowanych nazwach: „§5–§8” w kolumnie „Section” zapisane jako „—” — reguła nie ma jednej sekcji, a zakres sekcji źródła nie przekłada się na zakres hopów | ✓ |
| R1 | „a §9 property declarator” zapisane jako „a property declarator (§2.3, §12.2)” | ✓ |
| R2 | „§14.1” zapisane jako „§18.3, §18.4” — jedna sekcja źródła ma tu kilka adresów | ✓ |
| R3 | nagłówek „Profile: default” bez numeru — w źródle „21.1 Profile: default” | ✓ |
| R4 | nagłówki „Reserved for future versions” i „What hhhop leaves out — and why” bez numerów — w źródle §19 i §23 | ✓ |
| R4 | przykład `class Repository` i akapit „A list of members that every variant must supply…” po liście, bez wcięcia — w źródle stoją wewnątrz punktu `abstract`; podzbiór Markdownu formy nie ma bloków wewnątrz punktu listy | ✓ |
| R6 | całość: tabele zbiorcze (rodzaje, deklaracje, składowe, słowa nagłówka, sekcje, nazwane gwarancje) i indeks słów — tekst nowy, zestawiony z hopów; tabela fraz kroków dosłownie z §13 | ✓ |
| R7 | cztery uwagi jako lista punktowana — w źródle numerowana; „Appendix A declares” zapisane jako „The complete example (§R5) declares” | ✓ |
| wszystkie | wiersze „Ahead” (odesłania w przód) | ✓ (hopy 1–27) |
