# hhhop — feedback z projektu s2-serene

> Striage'owane do `lab/hhhop/TODO-spec.md` / `lab/hhhop/TODO-tooling.md` /
> `spec/hhhop-gray-areas.md`
> 2026-08-19; plik pozostaje jako notatka źródłowa sesji.

Uwagi zebrane podczas pisania i iterowania specyfikacji `s2-serene/doc/architecture.hhhop`
(biblioteka wyszukiwania: SearchManager + SearchEngine + Meilisearch) względem spec języka
`hhhop-spec-v1.md`. Kolejność wg wagi: najpierw braki, które spowodowały realne problemy,
potem obserwacje z lektury spec.

## Zderzenia z praktyki

### 1. Delegacja operacji między komponentami (najboleśniejsze)

`SearchManager` ma ~10 opów będących delegacjami 1:1 do `SearchEngine` (ta sama nazwa,
niemal ta sama sygnatura, plus lookup silnika). hhhop nie ma sposobu wyrażenia tego
zbiorczo — każdy op przepisany ręcznie z pełnym kontraktem: `throws:`, `on fail`,
`effects:`. Skutek: dryf. W kolejnych iteracjach spec realnie zgubiliśmy:

- propagację `MissingDocument` z silnika do managera (update/remove),
- `throws:` na opach managera, choć silnik deklarował wyjątki,
- spójność typów zwrotnych (`bool` vs `void` w register).

Propozycja do rozważenia: konstrukcja w duchu
`delegates SearchEngine.* via getEngine` (lub per-op `delegates SearchEngine.search`),
z automatycznym dziedziczeniem `throws:`/`on fail`/`effects:` celu plus możliwością
dopisania własnych (np. `on fail NoIndexForDataset` z lookupu).

### 2. Propagacja błędów widoczna tylko przy formalnym `call`

§20 wymaga, by `op` deklarował wszystko, co przepuszcza — ale check działa tylko, gdy
body zawiera formalne `call X.m()`. Nasze delegacje miały body czysto prozą
(`~ pass down to search engine supporting index`), więc tooling nie miałby szans wykryć
brakującego `throws:`. Zachęta do formalnych `call` istnieje, ale przy wielu delegacjach
to boilerplate — patrz pkt 1; oba braki się składają.

### 3. Mapa po wartości klucza

Użyliśmy `Record<DatasetPointer, SearchResult>` — w TS (reference lang) niemożliwe:
klucz `Record` musi być `string | number | symbol`. `Map<DatasetPointer, T>` też nie
ratuje (równość referencyjna). Na poziomie spec chodzi o "mapę po wartości klucza
strukturalnego" — pojęcie, którego hhhop nie ma, a dziedzicząc typy TS dziedziczy też
ich ograniczenie. Propozycja: natywny typ mapy spec-level z równością strukturalną
klucza; mapowanie na target language to decyzja implementora (§21).

### 4. Constraint lines poza `type`

Chcieliśmy `score integer` z `min 0` / `max 100` bezpośrednio na polu structa.
§5.1 definiuje constrainty tylko pod deklaracją `type`; pod polem struct formalnie
nieokreślone, choć to naturalne miejsce i autor odruchowo tak pisze. Obejście
(nazwany `type Score integer`) działa, ale mnoży jednorazowe typy. Propozycja:
dopuścić constraint lines pod polem `struct` i parametrem (te same tabele co §5.1).

### 5. Anonimowe structy w parametrach

Użyliśmy `documents {uid DocumentPointer, document Document}[]` — składnia TS, którą
reference lang "przemyca", ale §5.4 zna wyłącznie nazwane `struct`. Nieokreślone, czy
to legalne, jak działa z `param` dictionary, optionalnością pól itd. Do rozstrzygnięcia:
zalegalizować (z definicją) albo jawnie zakazać.

### 6. Członek enuma jako wartość / default

Brak formy `= SortDirection.asc` (ani `= asc`) w pozycji defaultu parametru czy pola.
Musieliśmy pisać fence: `` direction SortDirection = ```'asc'``` `` — działa, ale to
obejście; wartość jest przecież w pełni znana i walidowalna (analogia do `const`, §5.5).

## Obserwacje z lektury spec

### 7. Brak generyk własnych

Komponenty i typy nie mogą być parametryczne (`class Cache<T>`). Generyki TS wolno
*używać*, nie *deklarować*. Dla bibliotek uniwersalnych szybko zaboli.

### 8. `IMPL` bez kanału powrotnego

`IMPL` = "implementor decyduje i raportuje wybór" (§3.6, §22) — ale język nie ma
miejsca, gdzie decyzja wraca do spec (odpowiednik `DECIDED <co wybrano>`). Wybór ląduje
w rozmowie/CHANGELOG, a spec zostaje z wiecznym `IMPL`. Propozycja: dopuszczalna
adnotacja rozstrzygnięcia przy placeholderze albo konwencja `ref`-note.

### 9. `init` a błędy

§10: `init` "described like an op, but defines no return type". Nieokreślone, czy może
mieć `throws:` / `on fail` — a konstrukcja bywa zawodna (u nas: `Meilisearch.init(host,
apiKey)` — zły host, zła autoryzacja). `throws:` wydaje się naturalne; `on fail` wymaga
decyzji (co znaczy "wynik" initu?).

### 10. Kontrakty wydajnościowe

Complexity / latency (`O(n)`, "p95 < 100 ms") — wyłącznie prose. Być może celowo, ale
§23 tego nie wymienia; przydałaby się choć konwencja (nazwana gwarancja? sekcja
`performance:`?), żeby autorzy pisali to jednolicie.

### 11. Scenariusze testowe ponad poziomem opa

`example:` jest per op i jednolinijkowe. Brak konstrukcji na scenariusz
międzyoperacyjny na poziomie komponentu (sekwencja: `registerSearchEngine` →
`registerDocument` → `search` → oczekiwany wynik) — naturalny generator testów
integracyjnych i doprecyzowanie `protocol:` (§12.10) o konkretne dane.

## Podsumowanie priorytetów

| # | Brak | Waga |
|---|---|---|
| 1+2 | delegacja + propagacja błędów bez formalnego `call` | wysoka — spowodowały realne błędy w spec |
| 3 | mapa po wartości klucza strukturalnego | wysoka — typ zwrotny głównego opa nieimplementowalny wprost |
| 4 | constrainty na polach struct | średnia — łatwe obejście, częsta potrzeba |
| 5, 6 | anonimowe structy, enum jako default | średnia — niedookreślenia, nie dziury |
| 7–11 | generyki, kanał powrotny IMPL, init/throws, performance, scenariusze | niska/średnia — do dyskusji przy v2 |
