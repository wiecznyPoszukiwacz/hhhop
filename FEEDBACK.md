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

- 2026-08-19 szara-strefa §8.1 "primitive types only" w `api` vs realne payloady:
  walidowany JSON (Record, tablice obiektów, zagnieżdżone struktury) wymusił
  `-> object` + prose zamiast referencji do zadeklarowanego structa — do decyzji:
  "serializable" zamiast "primitive", albo mechanizm "struct przekracza granicę
  jako JSON, convert u odbiorcy" (vcc/backend/prime/spec/features.hhhop)
- 2026-08-19 zgrzyt brak formalnej relacji `op` w `api` -> metoda serwisu, która
  go realizuje (PrimeApi <-> PrimeFlowRunner <-> handlery); mapowanie tylko prose
  w run() — przydałoby się "delegates to" (vcc/backend/prime/spec/app.hhhop)



