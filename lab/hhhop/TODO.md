# lab/hhhop — todo i pomysły

Notatnik roboczy do specyfikacji parsera hhhop (i wszystkiego, co przy niej
wypłynie). Plik `.md`, więc nie jest czytany jako część specu (§2 zbiera tylko
`.hhhop`). Punkty odhaczone zostają z datą, żeby była historia.

## Todo

- [ ] `linter.hhhop` — spec lintera w hhhop (reguły §18), tak jak parser ma swój
  spec. Implementacja już istnieje (`tooling/hhhop-cli/src/linter/`), więc to
  odwrotny dogfooding: spisać w hhhop to, co kod już robi, i zobaczyć, czego język
  nie umie wyrazić (np. „reguła = funkcja nad całym AST”, katalog kodów diagnostyk).
- [ ] Decyzja właściciela (do `first.hhhop`): luka 14 — `guarantees copy` /
  `guarantees view` jako nowe named guarantees, czy `-> readonly T[]` z TS, czy
  jedno i drugie.
- [ ] Decyzje właściciela do luk 7–10 z `parser.hhhop` (precedencja `|` vs `->`,
  `//` w prozie, fence wieloliniowy, forma „tylko typ” parametru) — parser
  przyjął robocze reguły, **implementacja je zaszyła** (patrz niżej „Rozbieżności”),
  spec powinien je zatwierdzić lub odrzucić.
- [ ] Przejrzeć `ast.hhhop` pod kątem luki 14: które pola/wyniki są kopią,
  a które żywym widokiem (`Document.lines`, `DiagnosticSink.drain()`), i dopisać
  to prozą, dopóki nie ma składni.
- [ ] Decyzja właściciela: reguła §9.2 „parametr nie może nazywać się jak członek”
  łapie idiomatyczne settery — `take4-console.hhhop:276` `op setSymbol(symbol …)`
  przy `state symbol`, `first.hhhop:291` `op login(login …)`. Czy §9.2 ma wyłączyć
  `state` (prywatne pola), czy autorzy mają pisać `setSymbol(newSymbol …)`? Linter
  na razie zgłasza błąd literalnie wg specu.
- [ ] Uzgodnić `lab/hhhop/*.hhhop` ze specem po implementacji (patrz „Rozbieżności”):
  `Lexer.scan` powinien zwracać też jednostkę wcięcia, `LogicalLine` potrzebuje
  `leading`, `DiagnosticSink` dedupe po (code, span, message). Nie poprawione po cichu.
- [ ] `hhhop dump` pomija `Document.lines` (warstwa bezstratna), żeby JSON był
  strawny — dodać `--lines`, gdy będzie potrzebne narzędziom.

## Pomysły

- **Zakaz pustego `constructor` i `destructor`; pusty `init` dozwolony** (właściciel,
  2026-08-15). Pusty = zadeklarowany, ale bez żadnej sekcji kontraktu. Sama obecność
  `constructor()`/`destructor()` bez treści nic nie mówi (domyślny konstruktor
  istnieje i tak, destruktor bez opisu nie mówi, co zwalnia) — to szum albo
  niedokończona myśl, więc diagnostyka lintera (error/warning do ustalenia).
  `init()` bez treści niesie informację samą obecnością: klasa nie jest tworzona
  przez `new` (§10), więc jest legalny. Przykład do poprawki we własnym specu:
  `DiagnosticSink.constructor()` w `parser.hhhop` jest właśnie taki pusty.
  → **Zaimplementowane** 2026-08-15 jako warning `emptyLifecycleMember` w hhhop-cli;
  łapie też `constructor(capacity integer)` w Appendix A specu v1.
- Named guarantee `reports:` (luka 12) — skrót dla „ta fn dopisuje do sinka
  diagnostyk”, zamiast `effects:` w każdym helperze.
- Konstrukcja `variant` / tagged union (luka 2) — AST jest jej naturalnym
  testem: gdyby istniała, `TypeNode`, `StepLine`, `Declaration` byłyby
  samo-sprawdzalne.
- Fraza `for each <x> in <collection>` w słowniku `steps:` (luka 3).
- Gdy powstanie `linter.hhhop`, tree-sitter w `tooling/` może dostać gramatykę
  strukturalną zamiast token soup — `Block`/`LogicalLine` z `ast.hhhop` to gotowy
  model dla external scannera wcięć.
- Testowy korpus: `lab/*.hhhop` + `spec/` Appendix A jako fixtures dla
  przyszłej implementacji parsera; każda luka z listy → jeden plik „powinno się
  parsować / powinno dać diagnostykę”. → Częściowo zrobione: Appendix A i cały
  `lab/` są fixtures w `tooling/hhhop-cli/test/`; brakuje plików per luka.
- Widok „komponent + kontekst” dla czytelnika-AI (`hhhop context <Klasa>`): klasa
  + typy/błędy/eventy, do których się odwołuje, + jej `param`-y — gotowy fragment
  do promptu „zaimplementuj X”. Drugi przyrost CLI.
- Linia zaczynająca się od `#Label` bez tekstu (`#HumanOnly` w `first.hhhop`) —
  parser traktuje ją jako prozę na każdym poziomie; spec §3.5 mówi tylko o etykiecie
  „w linii”. Warto doprecyzować: etykieta pliku / komponentu jako marker.

## Rozbieżności spec ↔ implementacja (odkryte przy pisaniu hhhop-cli, 2026-08-15)

Zapisane, nie naprawione — decyzja, czy zmienić spec w `lab/hhhop/`, należy do przeglądu.

1. `Lexer.scan(source, file) -> LogicalLine[]` w specu; implementacja musi oddać też
   wykrytą jednostkę wcięcia (`ScanResult {lines, indentUnit, indentWidth}`), bo
   `Parser.checkIndent` bez niej nie odróżni tabów od spacji.
2. `LogicalLine` dostała pole `leading` (surowe białe znaki z początku linii) — bez
   niego nie da się zgłosić `mixedIndentation`/`inconsistentIndent`.
3. `DiagnosticSink.report`: dedupe po (code, span) zbijał kilka różnych naruszeń
   `apiRestriction` na jednym nagłówku w jedno; implementacja dodaje `message` do klucza.
4. Precedencja typów: `fn() -> A | B` = funkcja zwracająca `A | B` (PrecedenceRule ze
   specu) — ale realizacja wymaga sprawdzenia `fn(` *przed* rozbiciem po `|`, czego
   `parseUnion` w specu nie mówi wprost.
5. `malformedStep` ma w implementacji severity **warning** (linia i tak zostaje prozą);
   spec nie przypisuje severity kodom parsera. Warto dopisać severity do
   `DiagnosticCode` w `ast.hhhop` (kolejny brak języka: enum z metadanymi per member).
6. Sekcja `should: inline` — tekst inline staje się pierwszym `StepLine` (jak w specu),
   ale prozą, nie frazą formalną, jeśli nie pasuje — zgodne.
7. `parseSectionHeader('requires purity')` → w specu „null”, implementacja też, ale
   potem linia ląduje w `unknownMember` — komunikat mógłby mówić „named guarantee tylko
   pod guarantees”.

## Zrobione

- 2026-08-15 — `ast.hhhop`, `lexer.hhhop`, `parser.hhhop` (spec parsera w hhhop v1,
  14 luk języka na końcu `parser.hhhop`).
- 2026-08-15 — `tooling/hhhop-cli` 0.1.0: parser wg `lab/hhhop/`, linter (16 reguł
  §18 + pusty constructor/destructor), CLI `check|dump|report`, 45 testów. Cały
  `lab/` parsuje się bez błędów składniowych; linter na `first.hhhop` trafia dokładnie
  w celowo błędne przykłady (redeklaracja `build`, `init`+`constructor`,
  `super.remove()`, `bar`/`baz`, brak typu zwracanego).
