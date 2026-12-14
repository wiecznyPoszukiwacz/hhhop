# tooling TODO

Praca narzędziowa wynikająca z decyzji w `spec/hhhop-spec-v1.2.md`.

## Otwarte

- **Linter: stan bez krawędzi wejściowej** (2026-08-22, konsekwencja zniesienia
  zakazu „`state is` nie wprowadza stanu", §16). Po zmianie `state is` po cichu
  tworzy nowy stan, więc literówka w `requires:` nie jest już błędem. Kontrola:
  **warning** dla stanu obecnego w grafie wyłącznie przez `state is` — bez
  żadnej krawędzi wejściowej ani wystąpienia w łańcuchach `states:`.
- **Odwołania do pliku spec po przejściu na v1.2.** `ONBOARDING.md` (linie 7
  i 2302), komentarze w `tooling/parser/` oraz `webpage/` wskazują
  `spec/hhhop-spec-v1.1.md`. Link „Specification" na stronie przestawiony
  2026-12-13 (`@hhhop/site` 0.7.1).
- **Parser: rozjazd między `spec-hhhop/` a `src/`** (2026-12-13, wyszło przy
  próbie odniesień kod ↔ spec). `struct LogicalLine` w
  `tooling/parser/spec-hhhop/lexer.hhhop` ma pole `kind`, a `src/types.mts`
  nazywa je `lineKind` i dodaje `fenceLanguage`, którego w spec nie ma.
  `enum LineKind` wymienia `blank`, a `src/lexer.mts` puste linie pomija —
  do rozstrzygnięcia także wobec gwarancji `#FullCoverage`. Ustalić, która
  strona ma rację, i wyrównać.
- **README: brak `demo/` i `explain/` w strukturze repozytorium** (2026-12-13,
  wyszło przy zakładaniu `tooling/explain`). Lista narzędzi w `README.md`
  kończy się na `site/` i `tree-sitter-hhhop/`; `tooling/demo` (player
  scenariuszy) i `tooling/explain` (objaśniacz kodu) nie są wymienione.
- **Propozycja: statyczna analiza przepływu danych** (2026-12-14, pomysł
  użytkownika z rozmowy o zasadności hhhop; pełny opis w
  `rationale-notes.md`, rozdział 8.1). Dla wskazanego typu, np. imienia
  i nazwiska, raport: gdzie typ występuje (pola struktur, parametry, typy
  zwracane, `state`, `prop`), dokąd jest przekazywany (`call`, §13), czy
  wychodzi zdarzeniem (`emit`, kanał, broker, nasłuchujący, §7 i §17), czy
  opuszcza domenę (`tool`, `external`, §9), czy komponent go zatrzymuje
  (`kept`, §11.2). Trzy werdykty przy każdej pozycji: „płynie”, „może
  płynąć” (po drodze proza, `should:`, `IDC`, `IMPL` albo dodatek dozwolony
  przez §20.1), „brak drogi”. Pierwszy krok: sama osiągalność typu, bez
  zmian w spec. Pytanie o logowanie zostaje poza zasięgiem, bo `logs:` jest
  prozą (§12.11); formalny jest tylko zakaz wynikający z `secret` (§5.1).
- **Propozycja: porównanie nagłówków kontraktu z kodem** (2026-12-14, pomysł
  asystenta z tej samej rozmowy; `rationale-notes.md`, rozdział 8.2).
  Nagłówek operacji istnieje dwa razy, w kontrakcie i w implementacji,
  i nic nie pilnuje ich zgodności. Narzędzie zestawia nazwy, parametry
  i typy zwracane z kodem w języku docelowym i raportuje rozjazdy w obie
  strony, z uwzględnieniem polityki dodatków (§20.1) i `stage: planned`
  (§12.14). Zakres i języki docelowe do ustalenia.
- **Propozycja: pomiar markdown kontra hhhop** (2026-12-14, pomysł asystenta
  z tej samej rozmowy; `rationale-notes.md`, rozdział 8.3). Eksperyment, nie
  narzędzie: to samo zadanie dane AI raz jako szablon markdown z nagłówkami
  „Wymaga / Gwarantuje / Rzuca / Efekty”, raz jako hhhop, i policzenie, ile
  luk model wypełnił po cichu w każdej wersji. Wynik ma rozstrzygnąć, ile
  nadwyżki ponad szablon dają placeholdery i ustalone znaczenie słów.
- **Strona: część referencyjna Hop by Hop** (2026-12-14, po dopisaniu hopów
  11–27 i plików `R1-…md`–`R7-…md` w `spec/hop-by-hop/`). `tooling/site`
  nie zna plików referencyjnych: `readHopByHopSources` czyta tylko
  `NN-*.md`, `README_REFERENCE_LINE` przyjmuje wyłącznie `- RN — Title` bez
  linku, `addressResolver` zawsze oznacza `§RN` jako „pending”,
  a `renderReference` w `pages/hops-index.mts` zakłada, że żadna część nie
  jest napisana. Do zrobienia: format pliku (pierwsza linia `# RN — Title`,
  wstęp, opcjonalne nagłówki `## Tytuł` bez numerów, jak w R3, R4 i R6),
  kontrola tytułu z `PLAN.md` i adresów jak dla hopów, strona na część,
  linki ze spisu, z menu i z adresów `§RN`, widok jednostronicowy, testy.
  Po tym: linki do plików R w `spec/hop-by-hop/README.md` i usunięcie
  z niego zdania „does not link to them yet”. Do sprawdzenia przy okazji:
  szerokie tabele R1 i R6 oraz blok kodu R5 (83 linie) w układzie strony.
