# Hop by Hop — plan podziału

Plan alternatywnej formy specyfikacji hhhop: kompletnej, ale ułożonej w
kolejności, w jakiej czytelnik potrzebuje kolejnych cech języka. Pełny tytuł
formy: „hhhop, Hop by Hop”; rozdział nazywa się „hop”.

Źródłem prawdy pozostaje `spec/hhhop-spec-v1.2.md`. Ten katalog jest formą
w budowie — merytorycznie ma być zgodny ze źródłem, różni się układem.

## Głębokość

Trzy poziomy, z czego adres ma dwa.

| Poziom | Czym jest | Ile | W adresie |
|---|---|---|---|
| Etap | grupa hopów z obietnicą „po nim umiesz X” | 5 + część referencyjna | nie |
| Hop | jeden plik, jedno posiedzenie (ok. 50–180 linii) | 27 | tak |
| Sekcja | jedna cecha języka | 125 | tak |

- **Dlaczego nie dwa:** 27 plików bez etapów to płaska lista; czytelnik nie wie, gdzie może przerwać.
- **Dlaczego nie cztery:** sekcja to jedna cecha, średnio 25 linii; pod nią zostają tylko pojedyncze reguły, które wystarczy wyróżnić pogrubionym początkiem akapitu.
- **Dlaczego etap poza adresem:** odwołanie ma postać `§14.3`. Granice etapów są najbardziej umowne, więc przesunięcie hopa między etapami nie może psuć odwołań ani ścieżek.

## Zasady planu

- **Jeden dom.** Każda cecha ma dokładnie jedną sekcję z pełnym opisem; wcześniejsze hopy tylko ją zapowiadają.
- **Odesłania w przód.** Wczesne zdanie może być niepełne, nigdy fałszywe, a niepełność jest oznaczona w tym samym zdaniu.
- **Reguły-listy** (`utility`, `interface`, `api`, `continued`) stoją przy swoim rodzaju i odsyłają w przód; tabela zbiorcza jest w R6.
- **Tytuły po angielsku**, bo to przyszłe nagłówki; źródło w nawiasie to sekcja v1.2.

## Konwencje zapisu

Hop jest jednocześnie tekstem do czytania w Markdownie i wejściem renderera
(`tooling/site`), więc jego zapis jest sztywny. Renderer odrzuca plik, który
od niego odbiega.

- **Plik:** `NN-tytul-w-kebab-case.md`, nazwa wynika z numeru i tytułu. Pierwsza linia to `# Hop N — Tytuł`, sekcje to `## N.M Tytuł`, numerowane od 1 bez luk. Między tytułem a pierwszą sekcją stoi wstęp bez własnego adresu.
- **Adres:** zwykły tekst `§N.M` w numeracji Hop by Hop, bez linków; część referencyjna ma adresy `§R1`–`§R7`. Zakres to dwa adresy: `§7.2–§7.4`. Renderer zamienia adresy na linki, a adres spoza planu przerywa budowanie.
- **Odesłanie w przód:** cytat-blok na końcu sekcji, zaczynający się od `**Ahead:**`.
- **Przykład błędny:** cytat-blok zaczynający się od `**Invalid example**`, jak w v1.2.
- **Kod:** blok ze znacznikiem `hhhop`, `ts` albo `go`; wcięcia tabulatorami.
- **Kontekst przykładu:** przykład pokazuje, gdzie się go wpisuje. Fragment, który w v1.2 stoi sam (składowe, sekcje, kroki), dostaje tu otoczenie: składowe stoją w `class Example`, a sekcje i kroki dodatkowo pod nagłówkiem operacji. Przykłady z własną nazwaną deklaracją (`class ShoppingCart`) zostają bez zmian.
- **Podzbiór Markdownu:** nagłówki dwóch poziomów, akapity, listy punktowane jednego poziomu, tabele, bloki kodu, cytaty-bloki; w linii kod, pogrubienie i kursywa.
- **Tekst normatywny:** zdania v1.2 dosłownie, zmieniają się tylko numery `§`. Pogrubiony początek akapitu, który stał się tytułem sekcji (`**Time.**` nad sekcją „Time”), znika. Każdy tekst nowy jest wymieniony w `MAP.md`.
- **Nawigacja:** hop nie zawiera linii „następny”. Kolejność wynika z numerów, a spis etapów i hopów jest w `README.md`.
- **Trzy miejsca tytułu:** tytuł hopa stoi w pliku hopa, w `README.md` i w tym planie; tytuł sekcji w pliku hopa i w planie. Renderer sprawdza, że są identyczne.

## Plan

### Etap I — Pierwszy kontrakt
Po nim: opis komponentu prozą, z jawnie otwartymi decyzjami. Ok. 250 linii.

**Hop 1 — What hhhop is**
- 1.1 Roles and design principles — autor-człowiek, czytelnik człowiek lub AI; notacja TypeScript brana dosłownie (§1)
- 1.2 The corpus — wszystkie pliki `.hhhop` katalogu i podkatalogów czytane razem; brak importów; kolejność deklaracji bez znaczenia; model tymczasowy (§2)
- 1.3 Layout — bloki przez wcięcia; komentarze `//` (§3.1, §3.2)
- 1.4 Prose: `~` — linia prozy, tylda opcjonalna, `//` wewnątrz prozy (§3.3)
- 1.5 A first spec — krótki kompletny przykład (tekst nowy, okrojony Appendix A)

**Hop 2 — Components and their members**
- 2.1 Declaring a component — rodzaj + nazwa; opis prozą pod nagłówkiem (§8)
- 2.2 Kinds — `class`, `component`, `service`, `executable` omówione; `utility`, `external`, `interface`, `pattern`, `app`, `api` wymienione z odesłaniem; „component” znaczy każdy rodzaj; katalog otwarty (§8)
- 2.3 Properties — `state`, `prop`, `readonly` (§9)
- 2.4 Operations — `op`, `fn`, `hlpr`: intencja, nagłówek `name(parameters) -> ReturnType`, pominięty typ to `-> void`, „pull” helpera (§11.1)
- 2.5 Name collisions — jedna przestrzeń nazw składowych; parametr a składowa (§9.2)

**Hop 3 — Leaving things open**
- 3.1 Placeholders — `TBD`, `IMPL`, `IDC`, `IDK`, `PICK`: kto jest właścicielem decyzji (§3.6)
- 3.2 Where a placeholder stands — zakres równy temu, co zastępuje: typ, parametr, krok, treść sekcji, cała składowa (§3.6)
- 3.3 Reserved marker words — `TBD`, `IMPL`, `IDC`, `IDK`, `PICK`, `REF`, `NT`, `SEE` (§3.6)
- 3.4 What happens to an open decision — zachowanie każdego placeholdera w fazie projektu (§22)

### Etap II — Precyzyjny kontrakt jednego komponentu
Po nim: typy, parametry, sekcje kontraktu, ciało operacji, błędy. Ok. 770 linii.

**Hop 4 — Types: built-in and borrowed**
- 4.1 Names of types and of values — wielka litera dla typów, mała dla nazw, SCREAMING_CASE dla stałych; nazwy zapożyczone (`object`, `never`, `true`) zachowują pisownię; zalecenie liczby mnogiej (§5)
- 4.2 The reference language — dyrektywa `reference lang`, domyślnie TypeScript; `Map<K, V>`, `Record<K, V>`, typy literałowe (§4)
- 4.3 Common types — `bool`, `integer`, `float`, `string`, `bytes`, `void`, `Array<T>`, `T[]`, typy funkcyjne `fn() -> void` (§4)
- 4.4 Time — `instant`, `duration`; literały z jednostką `ms`, `s`, `min`, `h` (§4)
- 4.5 Optional values: `?` — postfiks; `Item?[]` a `Item[]?`; bez `| null` (§5.8)

**Hop 5 — Declaring types and constants**
- 5.1 Constrained types: `type` — baza + linie ograniczeń; argumenty; ograniczenie prozą; gdzie linia ograniczenia nie ma miejsca (§5.1)
- 5.2 The constraint catalog — tekst: `minLen`, `maxLen`, `length`, `startsWith`, `endsWith`, `contains`, `nonEmpty`, `oneOf`, `format`, `trimmed`, `lowercase`, `uppercase`, `regexp`; liczby: `min`, `max`, `exclusiveMin`, `exclusiveMax`, `integer`, `positive`, `nonNegative`, `multipleOf`, `precision`, szerokości `i64`, `u32`, `u64`; tablice: `minItems`, `maxItems`, `unique` (§5.1)
- 5.3 Enumerations: `enum` — baza `string` albo `integer`; forma wieloliniowa, skrót, forma jednoliniowa `name = value` (§5.3)
- 5.4 Structures: `struct` — pola, `?`, wartość domyślna, ograniczenia na polu, typy rekurencyjne (§5.4)
- 5.5 Constants: `const` — skalar; wartość złożona jako JSON; pełna sprawdzalność (§5.5)
- 5.6 Prose after a type — proza kończąca linię deklaracji (§3.3)
- 5.7 A delegated type or value — `type X IMPL`, `const X = IMPL`; nominalność i nieprzezroczystość; otwarty `struct` (§3.6)

**Hop 6 — Parameters and results**
- 6.1 Three parameter forms — nazwa i typ; sama nazwa; wartość domyślna `=`; `?` przy samej nazwie (§11.2)
- 6.2 The parameter dictionary: `param` — wpis, osobna przestrzeń nazw, linie ograniczeń (§5.6)
- 6.3 Default values — literał, kwalifikowany element enuma, fence, proza, placeholder (§11.2)
- 6.4 Per-parameter details: `params:` (§12.13)

**Hop 7 — The contract of an operation**
- 7.1 Sections — forma blokowa i jednoliniowa; sekcja w kilku blokach; kolejność sekcji bez znaczenia (§12)
- 7.2 `requires:` — obowiązki wywołującego (§12.1)
- 7.3 `guarantees` — proza; nazwane gwarancje i ich składnia; `idempotency` (§12.2)
- 7.4 `effects:` — wpływ na otoczenie (§12.3)
- 7.5 `example:` — przykłady przy operacji (§12.5)
- 7.6 `invariants:` — poziom komponentu (§12.8)
- 7.7 Labels: `#Name` and `SEE.<name>` (§3.5)

**Hop 8 — The body**
- 8.1 Three binding strengths — `steps:`, `must:`, `should:` (§12.4)
- 8.2 Calls — `call self.method(args)`, `call .method(args)`, `call dependency.method(args)`; słowo `call` opcjonalne (§13)
- 8.3 Branching and loops — `if` / `else`, `if <condition> -> <action>`, `iterate over <xs> as <x>` (§13)
- 8.4 Values — `convert x to Type`; `return <value>`, `return`, `return .method(args)` (§13)
- 8.5 Prose inside a step — przechwytywanie identyfikatorów; proza w miejscu warunku lub argumentu i gdzie się kończy (§13, §3.3)
- 8.6 Fences — fragment w języku referencyjnym: forma jednoliniowa, wieloliniowa, tag języka (§3.4)

**Hop 9 — Errors: throwing and returning**
- 9.1 Declaring an error: `error` — opis prozą albo pola ładunku; jeden katalog (§6.1)
- 9.2 Thrown: `throws:` and `throw` — forma otwarta i konkretny punkt; co znaczy „thrown” (§6.2, §12.7)
- 9.3 The pairing rule — forma otwarta + punkt konkretny, lista efektywna to suma; wzorzec całego języka (§6.2)
- 9.4 Returned: `on fail` and `fail with` — miejsce w nagłówku; wynik, nie unia; oba mechanizmy naraz (§6.3)
- 9.5 Languages with one error channel (§6.3)

**Hop 10 — Handling a callee's errors**
- 10.1 Handlers — `on X -> <action>`, `on error` (§6.4, §13)
- 10.2 A returned error without a handler — niejawne `IMPL`; `ignore`; ostrzeżenie w trybie ścisłym (§6.4)
- 10.3 Identity mapping — `on * -> fail with *` (§6.4)
- 10.4 What passes up — `fn` i `hlpr` dziedziczą wyjątki wywołań; `op` deklaruje wszystko; błąd zwrócony nie propaguje sam (§6.2, §6.3)

### Etap III — System komponentów
Po nim: zależności, cykl życia, czystość, własność wartości, dziedziczenie, wzorce. Ok. 660 linii.

**Hop 11 — Dependencies**
- 11.1 `uses:` and `call` — suma zależności; `uses: none`; ostrzeżenie o pustej liście (§8.2)
- 11.2 `use <component>` — krok bez wskazania metody (§13)
- 11.3 Outside sources — `external`, `stdlib`; skala źródeł (§8)
- 11.4 The application: `app` — korzeń grafu, co najwyżej jedna (§8)

**Hop 12 — Lifecycle, tools and parts**
- 12.1 `init` and `deinit` (§10)
- 12.2 `tool` and `part` — wykonawca spoza domeny a część domenowa (§9)
- 12.3 Ownership — `supplied`, `managed` (§9)
- 12.4 Accessors — `get()`, `set(value)` (§9.1, §9)

**Hop 13 — Effects and purity**
- 13.1 The purity ladder — `purity`, `read-only`, `semi-purity`; co najwyżej jeden szczebel (§12.2)
- 13.2 `effects:` against the ladder — błędy, legalne pary, ostrzeżenie o braku deklaracji (§12.3)
- 13.3 `logs:` — wymagania logowania; pusta sekcja ma znaczenie (§12.11)
- 13.4 `utility` — niejawnie czyste; bez instancji i stanu (§8)

**Hop 14 — Who owns a value**
- 14.1 Results: `view` — kopia domyślnie, żywy widok na życzenie (§11.4)
- 14.2 Mutating an argument: `&` (§11.2)
- 14.3 Holding on to an argument: `kept` (§11.2)
- 14.4 Returning the receiver: `-> self` (§5.9)
- 14.5 The `Self` type (§5.9)

**Hop 15 — Inheritance and interfaces**
- 15.1 The relations — `extends`, `implements`, `satisfies`; skala; graf acykliczny (§15.1)
- 15.2 Overriding — goły nagłówek; przeciążona grupa w całości (§15.2)
- 15.3 Parent calls — `super(...)`, `super.method()` (§15.2, §13)
- 15.4 `interface` — dozwolone składowe i sekcje; bez `steps:`, bez `uses:` (§15.3)
- 15.5 Depending on an interface (§8.2)

**Hop 16 — Patterns**
- 16.1 `pattern` and its roles (§8)
- 16.2 Adopting a pattern: `follows` — kilka wzorców; kolejność z innymi relacjami; `Self` w roli (§15.1, §5.9)
- 16.3 Claiming a role — przez nazwę, `follows <role>`, `Pattern.role`; miejsce w deklaracji (§15.4, §8, §9, §11.1)
- 16.4 Pattern or interface? (§8)

**Hop 17 — More on operations**
- 17.1 Overloading (§11.3)
- 17.2 Never returning: `-> never` (§11.1)
- 17.3 Delegation: `delegates` — goły nagłówek; delta (§11.5)

### Etap IV — Czas, zdarzenia, stan
Po nim: asynchronia, strumienie, współbieżność, zdarzenia, maszyny stanów. Ok. 550 linii.

**Hop 18 — Asynchrony**
- 18.1 `deferred` — „wynik przyjdzie później” (§14)
- 18.2 The propagation rule (§14)
- 18.3 Parallel steps: `in parallel` — gałęzie, brak kolejności, złączenie, niezależność (§14.1)
- 18.4 When a branch fails (§14.1)
- 18.5 Parallel loops — `iterate over <xs> as <x> in parallel` (§14.1, §13)

**Hop 19 — Streams**
- 19.1 `stream` — ciąg wyników; kolejność słów `deferred`, `stream`, `view` (§11.6)
- 19.2 Producing: `yield` (§11.6, §13)
- 19.3 Consuming and stopping early (§11.6)
- 19.4 Failure inside a stream (§11.6)
- 19.5 Pacing: `pace:` — `on-demand`, `backpressure`, `unbounded`, `lossy` (§12.15)

**Hop 20 — Cancellation, atomicity, concurrency**
- 20.1 `guarantees cancellation` (§12.2)
- 20.2 `guarantees atomicity` (§12.2)
- 20.3 `concurrency:` — `serial`, `concurrent`, `unguarded` (§12.16)

**Hop 21 — Events**
- 21.1 Declaring — `bus`, `channel` … `over`, `event` … `via` (§7)
- 21.2 Delivery — `delivery:`, `best-effort` (§7)
- 21.3 Emitting — `emits:` i `emit E(payload)` (§12.7, §13)
- 21.4 Exclusive alternatives — `emits one of:`; para uporządkowana (§12.7)
- 21.5 Listening — `listens:` i `when` (§17)
- 21.6 Filters — `if <cond>`, `otherwise` (§17)
- 21.7 Environment events in `app` (§8)

**Hop 22 — State machines and protocols**
- 22.1 `states:` — stany, przejścia, łańcuchy (§16)
- 22.2 Tying operations to states — `state is <name>`, `transition to <state>` (§16, §12.1, §13)
- 22.3 `protocol:` — wyrażenie sekwencji z `*`, `+`, `?`, nawiasami i `|` (§12.10)
- 22.4 Protocol or state machine? (§12.10)
- 22.5 Scenarios — `example:` na poziomie komponentu, `scenario <Name>` (§12.5)

### Etap V — Zaawansowane typy i duże korpusy
Po nim: unie, warianty, parametry typu, `api`, organizacja i ewolucja korpusu. Ok. 460 linii.

**Hop 23 — Advanced types**
- 23.1 Union types: `|` (§5.2, §3.6)
- 23.2 Closed alternatives: `variant` (§5.12)
- 23.3 Branching on a case — `match <x>`, `case <name> as <x>`, `else`; także na `enum` (§5.12, §13)
- 23.4 Type parameters — `<>` po nazwie deklaracji albo operacji (§5.10, §11.1)
- 23.5 The spec-level map: `Dict<K, V>` — ostrzeżenie dla `Map` i `Record` (§4)
- 23.6 Function types and other bases — zachłanność typu funkcyjnego; dowolna baza `type` (§4, §5.1)
- 23.7 Sensitive values: `secret` (§5.1)

**Hop 24 — Remote surfaces: `api`**
- 24.1 The six restrictions — typy serializowalne; bez `throw`, `deferred`, `view`, `-> self`, `&`, `kept` (§8.1)
- 24.2 What still works — `stream`, `variant`, typ-placeholder, delegacja, `in parallel` (§11.6, §5.12, §3.6, §11.5, §14.1)

**Hop 25 — The vocabulary of a corpus**
- 25.1 `param` scopes — komponent → plik → korpus (§5.6)
- 25.2 Notes — `ref <name>`, `REF.<name>`, `NT.<name>` (§5.7, §3.6)
- 25.3 Domain terms: `term` (§5.11)

**Hop 26 — Large corpora**
- 26.1 Files and the main file — plik jako jednostka w trzech miejscach; plik główny, `main.hhhop` (§2)
- 26.2 A component across files: `continued` (§8)
- 26.3 The public surface: `visibility:` — `public`, `internal`; domknięcie powierzchni (§12.12, §9)

**Hop 27 — A spec that changes**
- 27.1 `stage:` — `planned`, `experimental` (§12.14)
- 27.2 `deprecated:` (§12.6)
- 27.3 The additions policy — `additions:` z wartościami `yes`, `no`, `ask` (§20.1)
- 27.4 Workflow — faza spec, faza projektu, spec po fakcie, spec przed kodem (§22)

### Część referencyjna
Ok. 420 linii oraz indeks.

- R1 Diagnostics — błędy, ostrzeżenia, metadane dla narzędzi (§18)
- R2 Hard requirements on the implementor (§20)
- R3 Implementation suggestions — profil domyślny (§21, §21.1)
- R4 Reserved and left out — `import`, `T extends …`, `class Cache<T>`, `guaranteed`, `since <version>`; `static`, `abstract`, brak domyślnego deklaratora (§19, §23)
- R5 Complete example (Appendix A)
- R6 Index and tables — słowo kluczowe → sekcja; tabele zbiorcze: rodzaje, deklaratory, sekcje, frazy kroków, nazwane gwarancje, „co wolno w którym rodzaju”
- R7 Editorial notes (Appendix B)

## Sprawdzenie kompletności

Stan na 2026-12-13, względem `spec/hhhop-spec-v1.2.md`.

- **Słowa kluczowe:** wszystkie 189 słów języka z v1.2 (deklaratory, sekcje, wartości sekcji, frazy kroków, ograniczenia, placeholdery, typy wspólne) występują w planie.
- **Sekcje v1.2:** każda numerowana sekcja ma dom, poza §12.9, która zawiera same odesłania i znika. §3, §6, §11 i §15 to puste nagłówki zbiorcze.
- **Czego to nie sprawdza:** mapy „akapit → sekcja”. Plan gwarantuje, że każda cecha ma miejsce, a nie że każde zdanie v1.2 zostało przypisane. Ta mapa to następny krok, przed pisaniem pierwszego hopa.

## Decyzje w planie, które najłatwiej podważyć

- **`call dependency.method()` w hopie 8, a `uses:` dopiero w 11.** Wywołanie zależności jest potrzebne od pierwszego ciała; lista zależności to już porządkowanie.
- **Scenariusze w 22.5, przy `protocol:`.** Są sprawdzane względem protokołu i używają składni kroków; alternatywą jest hop 8.
- **`secret` w 23.7, `logs:` w 13.3.** `secret` jest formalnie ograniczeniem typu (hop 5), ale początkujący go nie potrzebuje.
- **`api` jako hop 24.** Każde z sześciu ograniczeń odnosi się do zaawansowanej cechy, więc nie da się go postawić wcześniej.
