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

- 2026-08-16 szara-strefa wielolinijkowa unia pod `type` (linie od `|`) — parser
  akceptuje od hhhop-cli 0.2.0, spec tego nie sankcjonuje (lab/zod-hhhop/issues.hhhop:143)
- 2026-08-16 bug-cli reguły §9.2 vs wzorzec fluent accessors: lab/commander łamie
  `memberNamedLikeProperty`/`parameterNamedLikeMember` masowo — do decyzji, czy to
  treść lab, czy reguła do złagodzenia (lab/commander-hhhop/command.hhhop)
