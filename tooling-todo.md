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
