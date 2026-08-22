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

- [2026-08-21] [szara-strefa] `ref` wewnątrz `class` odrzucany przez CLI (`unknownMember`), choć spec daje ref scope „komponent → plik → korpus" — jeśli komponentowy `ref` ma być legalny tylko w `component`, spec powinien to powiedzieć; jeśli w każdym rodzaju komponentu, CLI się myli (liber spec/liber.hhhop, nota `#Precondition` — przeniesiona na top-level jako obejście)
- [2026-08-21] [brak] nie da się zapisać opcjonalnego parametru gołą nazwą ze słownika param: `document?` → `malformedParameter`; trzeba porzucić słownik i pisać `document string?` — brakuje formy „sama nazwa + ?" (liber spec/liber.hhhop, op GetOperations)
- [2026-08-21] [bug-cli] `?` psuje test prymitywności w restrykcjach api: `string?` / `bool?` flagowane jako „not primitive" (§8.1), choć bazą jest prymityw — opcjonalność nie powinna zmieniać klasyfikacji typu (liber spec/liber.hhhop, api LiberNuc: GetDictionary, InvokeOperation, GetOperations i in.)



