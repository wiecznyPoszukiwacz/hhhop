# hhhop — feedback early adoptera

Notatnik zgrzytów z realnego użycia. Jedna linia = jeden wpis; po powrocie do
prac nad językiem wpisy przechodzą do `lab/hhhop/TODO.md` /
`spec/hhhop-gray-areas.md` i są stąd usuwane.

Format wpisu:

```
- [data] [typ] opis (plik/kontekst, jeśli jest)
```

Typy: `brak` — nie dało się czegoś zapisać · `zgrzyt` — dało się, ale bolało ·
`pomysł` — usprawnienie · `bug-cli` — parser/linter niezgodny ze spec ·
`szara-strefa` — spec milczy, trzeba było zgadywać.

## Wpisy

- 2026-08-18 spec - nie ma możliwości oznaczenia klasy jako 'prywatnej/external/internal' - chodzi o budowanie publicznych nagłówków; jeżeli wybierzemy każdą klasę która ma op, może to nie być prawda
- 2026-08-18 tooling - kompilacja całej spec tylko do publicznych nagłówków (tylko api i klasy/componenty z op) z selekcją informacji (np. requires, guarantees etc)
- 2026-08-18 spec - diff wbudowany w spec; przykład: planujemy nowe zmiany i aktualizujemy spec; nowe rzeczy poprzedzamy markerami diffa, żeby wiedzieć co powstało a nie jest zaimplementowane; potem krok ackeptacji zmian/oznaczania, że zrobione
- 2026-08-18 spec - tooling - matching spec z src code (czy kod ma coś więcej, czy czegoś w kodzie brakuje)
- 2026-08-18 spec - zachęta do 1-2 zdania opisu dla op i fn i hlpr
- 2026-08-18 spec - zachęta do łączenia throws: i emits: (itp) w formę onelinerów, chodć multiline są formalnie poprawne; odpuszczenie: dla onelinerów; 
- 2026-08-18 spec - formalny sposób na dopisanie szczegółów parametru
- 2026-08-17 bug-cli interpreter jako typ traktuje całą linię aż do końca - nie można więc 
  dodać prozy za typem
- 2026-08-17 pomysł - do defaultowych typów dodać date
- 2026-08-17 domyślna nazwa pliku na typy, domyślna nazwa pliku na errory, auto-move między plikami
- 2026-08-17 nie wiadomo jak traktować exceptions i errors z wywoływanych metod -> czy powinny być jawnie deklarowane na górze? a może automatycznie
- 2026-08-17 syntaxhl dla must, hlpr, invariant
- 2026-08-17 raportować nieużywane typy i errory
- 2026-08-17 dictionary -> definicje słów z prozy
- 2026-08-17 jak opisywać kompozycję? słówko tool dla store (np. mysql)
- 2026-08-17 jak podejść do dependency injection?


- 2026-08-16 szara-strefa wielolinijkowa unia pod `type` (linie od `|`) — parser
  akceptuje od hhhop-cli 0.2.0, spec tego nie sankcjonuje (lab/zod-hhhop/issues.hhhop:143)
- 2026-08-16 bug-cli reguły §9.2 vs wzorzec fluent accessors: lab/commander łamie
  `memberNamedLikeProperty`/`parameterNamedLikeMember` masowo — do decyzji, czy to
  treść lab, czy reguła do złagodzenia (lab/commander-hhhop/command.hhhop)
- 2026-08-19 szara-strefa §8.1 "primitive types only" w `api` vs realne payloady:
  walidowany JSON (Record, tablice obiektów, zagnieżdżone struktury) wymusił
  `-> object` + prose zamiast referencji do zadeklarowanego structa — do decyzji:
  "serializable" zamiast "primitive", albo mechanizm "struct przekracza granicę
  jako JSON, convert u odbiorcy" (vcc/backend/prime/spec/features.hhhop)
- 2026-08-19 zgrzyt brak formalnej relacji `op` w `api` -> metoda serwisu, która
  go realizuje (PrimeApi <-> PrimeFlowRunner <-> handlery); mapowanie tylko prose
  w run() — przydałoby się "delegates to" (vcc/backend/prime/spec/app.hhhop)
