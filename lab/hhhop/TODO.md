# lab/hhhop — todo i pomysły

Notatnik roboczy do specyfikacji parsera hhhop (i wszystkiego, co przy niej
wypłynie). Plik `.md`, więc nie jest czytany jako część specu (§2 zbiera tylko
`.hhhop`). Punkty odhaczone zostają z datą, żeby była historia.

## Todo

- [ ] **Odłożone propozycje rozluźnień dla komfortu autora** (sesja 2026-08-16,
  po recenzji spec-v1; dwie z listy weszły do spec: default w polu struct
  implikuje opcjonalność §5.4, gołe `emit E` §13): (1) **`deferred` wyliczane
  dla `fn`/`hlpr`** — jak efektywne `throws:`/`on fail`; `op` deklaruje jawnie,
  jawne+wyliczone = redundancja-warning (§14); (3) **diagnostyka „brak
  `effects:`/`purity`/`semi-purity`" tylko w trybie strict** — zamyka też
  pytanie B.1 z Appendix B (§12.3, §18); (4) **powtórzony nagłówek w override:
  zgodny z rodzicem = warning zamiast błędu, niezgodny = błąd** (§15.2, §18);
  (6) **rodzina redundancja-warningów (`throws:`+`throw`, `uses:`+`call`,
  `listens:`+`when`, `states:`+`transition`) przeniesiona do strict** (§18).
  Rozważone i odrzucone w sesji: opuszczanie `()` w bezargumentowych
  nagłówkach (kolizja ze składnią override §15.2), luzowanie JSON-a w `const`
  (§5.5 celowo sztywny).
- [ ] `linter.hhhop` — spec lintera w hhhop (reguły §18), tak jak parser ma swój
  spec. Implementacja już istnieje (`tooling/hhhop-cli/src/linter/`), więc to
  odwrotny dogfooding: spisać w hhhop to, co kod już robi, i zobaczyć, czego język
  nie umie wyrazić (np. „reguła = funkcja nad całym AST”, katalog kodów diagnostyk).
- [ ] **Luka 14 z `parser.hhhop` (copy vs view)** — problem: kontrakt operacji
  zwracającej obiekt/kolekcję nie umie powiedzieć, czy wołający dostaje świeżą
  kopię (własność, migawka, wolno mutować) czy żywy widok na stan komponentu (nie
  mutować, odzwierciedla późniejsze zmiany); lustrzanie dla parametrów — czy
  operacja mutuje/zatrzymuje przekazany obiekt. `purity` mówi o efektach
  wywołania, nie o tożsamości wyniku. Dowody (wszystko prozą, różnymi słowami):
  take4 `getSize()` „returns a copy”, `getChars()`/`getStyleIds()` „readonly view
  of the live buffer”, `register(attrs)` „append a copy of attrs”; `parser.hhhop`
  `drain()` świeża lista, `Document.lines is exactly Lexer.scan's output` — ta
  sama lista czy kopia? Aliasing to najczęstsze źródło błędów implementora
  (`return this.items` vs kopia), testy często nie łapią. Dla `api` (serializacja)
  i prymitywów pytanie znika. Rozważane: named guarantees `copy`/`view` (+
  `retains:` dla parametrów), `-> readonly T[]` z TS (mówi „nie mutuj”, nie mówi
  „żywy vs migawka” — uzupełnia, nie zastępuje), tylko proza (niesprawdzalne).
  **Decyzja właściciela (2026-08-15): informacja ma być w pobliżu parametrów
  i typu zwracanego, nie w `guarantees`** — czytelniej dla człowieka:
  (a) **`view` po `->`, przed typem**, gdy op zwraca widok: `op getChars() ->
  view Char[]`; bez słowa = kopia / własność wołającego (domyślne, więc `copy`
  nie potrzebuje słowa); z `deferred`: `-> deferred view Char[]` (kolejność do
  ustalenia; sugestia: czas, potem tożsamość); (b) **`&` przy parametrze**, gdy
  op mutuje parametr (konwencja C++/PHP „przez referencję”): `op fill(&buffer
  Cell[], char)` — pozycja do ustalenia (sugestia: przed nazwą, bo dotyczy
  parametru, nie typu). Uwaga: „mutuje” (`&`) to inna oś niż „zatrzymuje
  referencję po wywołaniu” (callback, obiekt konfiguracji — `attachDismiss(handler)`);
  to drugie zostaje prozą albo dostanie osobne słowo później. `readonly` w typie
  (TS) — dopuszczalne verbatim jako uzupełnienie, bez reguł. Linter (notice/
  warning, nigdy error): `view`/`&` na prymitywie lub `void` → notice; `view` na
  `api` → notice; `view` + `effects:` mutujące tę samą kolekcję → warning;
  strict: op zwracająca obiekt/kolekcję bez rozstrzygnięcia — nie zgłaszać
  (domyślne = kopia jest rozstrzygnięciem). Skutki: §11 (nagłówek: `&` w §11.3
  formy parametrów, `view` obok `deferred` w §14 lub nowy §11.x), §18,
  `HeaderParser.parseParameter` (`&`), `TypeExpressionParser.parse` (`view` obok
  `deferred`; pole `view bool` w `TypeNode` lub `MemberHeader`), `Parameter.byRef`
  w `ast.hhhop`, linter (reguły wyżej), tree-sitter, przepisanie take4 (`getSize`
  bez zmian = kopia, proza zbędna; `getChars`/`getStyleIds` → `-> view …`;
  `register` — kopiuje = domyślne), `parser.hhhop` (`Document.lines` — rozstrzygnąć:
  `view` na wynik `scan`), fixtures, luka 14 zamknięta.
- [x] (2026-08-16) **Zrealizowane wcześniej w spec** — §5.4 ma już zdanie
  „Types may be recursive: a type may reference itself, directly or through
  another type"; zostaje tylko część toolingowa (fixture z rekurencją).
  Oryginalny punkt:
  **Luka 1 z `parser.hhhop` (rekurencyjne struktury)** — `Block.children Block[]`,
  `TypeNode.args TypeNode[]`, `StepLine.children StepLine[]`: v1 nic nie mówi o
  strukturze odwołującej się do siebie; przyjęto, że legalne (TS pozwala,
  „przy wątpliwościach rozstrzyga TypeScript”). Do zrobienia: jedno zdanie w
  §5.4 („a struct may reference itself, directly or through another type”),
  linter — nic (undeclaredType już nie zgłasza własnej nazwy?) — sprawdzić
  fixture z rekurencją; luka 1 zamknięta.
- [ ] **Luka 2 z `parser.hhhop` + take4 (unie oznakowane / pola warunkowe)** —
  `TypeNode`, `StepLine`, `Declaration` to „`kind` enum + worek opcjonalnych pól
  znaczących per kind” pilnowany prozą; take4 `CursorBlink.onMs` „required only
  when mode === custom” — pole warunkowe tylko jako `?` z prozą. Kandydaci:
  konstrukcja `variant <Name>` z gałęziami po dyskryminatorze (`when kind is
  call` / `case call:` + pola), albo `struct X` z blokami warunkowymi (`if kind
  is call` jako sekcja pól), albo unia struktur `type StepLine CallLine |
  IfLine | …` (już wyrażalna! — koszt: N struktur + wspólne pola powtórzone;
  TS-owo poprawne). Do rozważenia, czy v2 potrzebuje nowej konstrukcji, czy
  wystarczy zalecenie „unia struktur + wspólne pola przez … (brak `extends` dla
  struct — kolejna mini-luka)”. AST parsera to naturalny test: po decyzji
  przepisać `ast.hhhop` i zobaczyć, czy się czyta. Dziś tylko w „Pomysłach”.
  **Decyzja właściciela (2026-08-16): temat świadomie zignorowany** — unia
  struktur (c) już wyraża unie oznakowane, pola warunkowe zostają prozą;
  dokładanie `variant`/`if` w typach idzie pod prąd kierunku odchudzania
  języka. Koszt (brak diagnostyki `kind`↔pola) zaakceptowany. Alternatywna
  droga na pełne wyrażenie intencji: załączane pliki źródłowe (punkt niżej).
- [ ] **Załączanie plików źródłowych do spec** (właściciel, 2026-08-16) —
  eskalacja mechanizmu fence (§3.4): fragment → blok wieloliniowy z tagiem
  (decyzja już jest, punkt o fence'ach) → cały plik w danym języku dołączony
  do dokumentu spec jako sposób na pełne wyrażenie intencji tam, gdzie hhhop
  nie wystarcza (np. unie oznakowane z luki 2). **Nacisk: załączony plik może
  być twardym wymuszeniem wobec implementatora** — dwa sztandarowe przypadki:
  (1) autor chce wymusić dokładnie taki, a nie inny kształt/kod na
  implementatorze (plik = część normatywna kontraktu, nie ilustracja);
  (2) autor dołącza `.d.ts` zewnętrznej biblioteki — typy środowiska stają się
  wiążące. Do zaprojektowania: składnia dołączenia (deklaracja w dokumencie?
  konwencja katalogu przy korpusie §2?), oznaczenie statusu załącznika
  (normatywny wzorzec / przykład / szkic — może placeholderami §3.6 albo
  tagiem), relacja do §20 (twarde wymagania) i §22 (project phase), zachowanie
  toolingu (parser nie parsuje treści, ale `context`/`report` powinny załącznik
  pokazać i policzyć). (luka z take4; archiwum
  `braki-jezyka-propozycje.md` §9) — `now Millis = Date.now()`, `options = {}`
  nie mają składni v1; take4 pisze `= TBD` z komentarzem. Propozycja z archiwum:
  po `=` dopuścić te same mechanizmy co w ciałach — fence (`= ```Date.now()```)
  lub prozę (`= ~ current timestamp`); nowe opcje z tej sesji: `= stdlib.Date.
  now()` (punkt o `stdlib` — wywołanie bez deklaracji) i JSON dla `= {}` (punkt
  o stałych złożonych). Do rozstrzygnięcia: która forma; `HeaderParser.
  parseParameter` (default verbatim — już bezstratne, tylko klasyfikacja:
  literał / JSON / fence / proza / wywołanie), linter (`TBD` w default =
  inwentarz TBD w `report`), §11.3, fixtures, poprawka take4 (3 miejsca).
- [x] (2026-08-20) **Rozstrzygnięte: `experimental` weszło jako wartość
  `stage:` (§12.14)**; braku sekcji nie oznacza się (`stable` się nie
  pisze); `since <version>` zostaje w §19 (wymaga wersjonowania korpusu);
  droga etykietowa odrzucona — §3.5 wymusza unikalność etykiet.
  Oryginalny punkt:
  **Markery dojrzałości `since` / `experimental` / `stable`** (§19 „poza v1”,
  archiwum `konstrukcje-do-dodania.md` §11) — razem z `deprecated:` (§12.6)
  dają pełny cykl życia elementu specu; pasują do zasady formularza (rubryka
  „status”). Niski priorytet; do rozważenia jako sekcja (`since: 1.2`) czy
  etykieta (`#Experimental`) — etykiety już są (§3.5), więc może wystarczy
  konwencja + `report` zbierający `#Experimental`. Wpis, żeby nie zginęło.
- [ ] **Filtry nasłuchu i wiązanie payloadu** (archiwum §9) — `emit AddedToCart(item)`
  jest w §13/§17 (payload jako argument), ale filtr po stronie odbiorcy (`when
  AddedToCart if payload.amount > 10`) nie wszedł do v1. Sprawdzić, czy
  potrzebne (praktyka z take4/first: `when` bez filtrów wystarcza?) — jeśli tak,
  składnia `when E(payload) if <cond>` lub `requires:` pod handlerem (już
  wyrażalne prozą/formalnie w `requires:` — może wystarczy zalecenie). Niski
  priorytet.
- [ ] **Sekcje pozafunkcjonalne `perf:` / `security:`** (archiwum §12) — prozą, jako
  rubryki checklisty dla implementatora; archiwum: „nie rozbudowywać, dopóki
  praktyka nie wymusi”. Po decyzji o `logs:` (pierwsza taka rubryka) i zasadzie
  formularza — wrócić do pytania: otwarty katalog sekcji „miękkich” (proza,
  bez słownika, bez reguł lintera poza obecnością w strict) czy zamknięty
  z listą? Rekomendacja: zamknięta lista, dodawana punktowo (`logs:` teraz,
  `perf:`/`security:` gdy zajdzie potrzeba), bo `unknownSection` jest cenną
  diagnostyką literówek.
  Praktyka zaczęła wymuszać: s2-serene §10 (2026-08-17) — complexity/latency
  (`O(n)`, „p95 < 100 ms") wyłącznie prozą, §23 tematu nie wymienia;
  potrzebna choć konwencja (nazwana gwarancja? sekcja `performance:`),
  żeby autorzy pisali jednolicie.
- [ ] **`call` obowiązkowe czy opcjonalne** (archiwum `uwagi-slowa-kluczowe.md`) —
  §13: linia bez `call` (`self.validateLimitedAmount(x)`) jest prozą, więc nie
  podlega §8.2 (`uses:`), `on X`, dziedziczeniu `throws:` ani `use`. Wobec
  reguł opartych na `call` (kilka punktów wyżej) warto: linter strict —
  linia prozy w `steps:` wyglądająca jak wywołanie (`ident.ident(`, `.ident(`)
  → notice „czy to miało być `call`?” (analogicznie do `proseWithoutTilde`).
  Alternatywa (opcjonalne `call`, gdy linia jednoznacznie wygląda na wywołanie)
  — odrzucić: przeczy „`~` opcjonalna, gdy linter nie ma wątpliwości” w drugą
  stronę i komplikuje `matchPhrase`.
  **Decyzja właściciela (2026-08-16): odwrócona — weszła do spec.** `call`
  opcjonalne, gdy linia zaczyna się wprost od wywołania z kropką/prefiksem
  (`self.m(`, `.m(`, `super.m(`, `Dep.m(`); gołe `ident(` zostaje prozą.
  Ponadto `call` i `uses:` rozłączone jak `throw`/`throws:` — pełna lista
  zależności = suma `uses:` i celów `call`, redundancja = warning, dawny błąd
  „call bez `uses:`” usunięty (§8.2, §13, §18). Tooling do synchronizacji
  (`matchPhrase`, `callWithoutUses`) — element zbiorczy niżej.
- [ ] **Appendix B specu do domknięcia**: B.1 (asymetria separatora enumów) —
  rozstrzygnąć razem z punktem „enumy numeryczne tracą `=`”; B.2 (severity
  „bez `effects:` i bez `purity`”) — razem z punktem o poziomach raportowania
  i `semi-purity`/`logs:` (obniżenie o 1); B.3 (katalog rodzajów otwarty) —
  po dodaniu `service`/utility/`stdlib`/`external` tabela §8 do przebudowy wg
  kryterium „model wywołania i źródło”; B.4/B.5 — bez zmian.
- [ ] **Synchronizacja narzędzi po serii decyzji (element zbiorczy)** — każda z
  decyzji wyżej wymienia skutki osobno; po zamknięciu paczki (spec v2 draft):
  (1) `spec/` — nowe wydanie z numerem, Appendix A i §18 przepisane;
  (2) `tooling/hhhop-cli` — parser/linter/`dump`/`report`/`context`, bump
  wersji + CHANGELOG, fixtures per luka (brakujące pliki „powinno się parsować /
  powinno dać diagnostykę”); (3) `tooling/tree-sitter-hhhop` — słowa kluczowe
  (`view`, `&`, `iterate`, `must:`, `logs:`, `semi-purity`, `service`,
  `external`, `use`, `hlpr`, `invariants:`, warianty `return` — braki
  `must:`/`hlpr`/`invariants:` w podświetlaniu zgłosił też early-adopter
  2026-08-17), fence wieloliniowy z tagiem (injection),
  komentarz po białym znaku — gramatyka strukturalna z external scannerem, gdy
  `Block`/`LogicalLine` z `ast.hhhop` się ustabilizują (Pomysły); (4) `lab/`
  — przepisać `parser.hhhop`/`lexer.hhhop`/`ast.hhhop`/take4/`first.hhhop` na
  nową składnię i sprawdzić, ile luk zniknęło; (5) `archive/` — oznaczyć, które
  propozycje weszły. Trzymać tu listę, żeby nic nie wypadło między plikami.
- [ ] Decyzje właściciela do luk 7–10 z `parser.hhhop` (precedencja `|` vs `->`,
  `//` w prozie, fence wieloliniowy, forma „tylko typ” parametru) — parser
  przyjął robocze reguły, **implementacja je zaszyła** (patrz niżej „Rozbieżności”),
  spec powinien je zatwierdzić lub odrzucić. → Luka 9 rozstrzygnięta (poniżej);
  luka 8 częściowo — patrz decyzja o komentarzach.
- [ ] **Decyzja właściciela (2026-08-15): komentarze `//` nie niosą żadnej treści
  specyfikacji** — od tego są znaczniki prozy (`~`). `//` służy do dekoracji
  (separatory sekcji pliku) i zapisków autora o pracy, nie o kontrakcie.
  Do zrobienia: dopisać do §3.2 specu; przejrzeć `lab/hhhop/*.hhhop`, gdzie
  komentarze końcowe niosą treść kontraktu (`class Lexer // physical lines ->
  LogicalLine[]; stateless…`, `param source string // full text…`, `state
  strictMode bool // also report…`) i przenieść ją do prozy; w AST pola
  `Member.comment` / `Declaration.comment` przestają być „documentation” — mogą
  zostać jako warstwa bezstratna, ale `hhhop dump`/`context` nie powinny ich
  traktować jak opisu. Luka 8 (`//` w prozie, URL-e): **domknięta (2026-08-16)**
  — w linii prozy `//` jest dosłowne (URL-e bezpieczne), komentarz zaczyna się
  tylko poza prozą; całość wpisana do §3.2. Zostaje część toolingowa
  (przegląd `lab/hhhop/*.hhhop`, pola `comment` w AST, lexer `splitComment`).
- [ ] **Decyzja właściciela (2026-08-15): fence ``` może być wielolinijkowy** —
  zamyka lukę 9 z `parser.hhhop`; **w razie wątpliwości składnię rozstrzyga
  Markdown** (fenced code blocks). Problem: §3.4 ma tylko przykład jednoliniowy,
  implementacja daje `unterminatedFence`, gdy fence nie zamyka się w tej samej
  linii — dłuższy fragment (kilka linii w `example:`, wzorcowa implementacja
  kroku) da się dziś zapisać tylko jako serię jednoliniowych fence'ów (N
  `StepLine`, zepsute wcięcia). Nie jest to banalne, bo lexer działa liniowo
  (jedyny wyjątek: `glueContinuations` dla `->`), a wewnątrz fence'a **zawieszone
  są wszystkie reguły**: wcięcie ≠ zagnieżdżenie, `//` ≠ komentarz, `#X` ≠
  etykieta, `~` ≠ proza, `->` ≠ kontynuacja, pusta linia ≠ `blank` — fence
  trzeba rozpoznać w `scan`, przed `splitComment`, nie w `BlockBuilder`.
  Ustalenia (wg Markdown): (1) **kształt** — otwarcie: treść po wcięciu zaczyna
  się od ``` i nie ma zamknięcia dalej w tej linii; zamknięcie: **samodzielne**
  ``` w linii (nie inline na końcu); forma jednoliniowa zostaje jak dziś;
  (2) **wcięcie treści** — od każdej linii wnętrza odejmuje się wcięcie linii
  otwierającej (dedent); płycej wcięta linia to nadal treść (fence ma
  pierwszeństwo), strict może dać notice; wcięcie fence'a jako `LogicalLine` =
  wcięcie otwarcia; (3) **reprezentacja** — jedna `LogicalLine` typu `fence`,
  `text` = treść bez backticków, linie sklejone `\n` po dedencie, `span` od
  otwarcia do zamknięcia (sprawdzić, czy `Span` w `ast.hhhop` ma `endLine`;
  numeracja `Document.lines` z dziurami jak przy `glueContinuations`);
  (4) **brak zamknięcia** — `unterminatedFence` (error) na linii otwierającej,
  treść do końca pliku (jak Markdown; surowe, ale jednoznaczne — inaczej się
  nie da, bo wcięcia zawieszone); (5) `//`, `#`, `~`, `->` wewnątrz dosłowne;
  (6) miejsca legalności bez zmian (jeden `StepLine`/opis).
  **Zmiana języka per fence** (właściciel, 2026-08-15 — uchyla wykluczenie
  z §19): tag po otwarciu jak w Markdown — ```` ```php ```` / ```` ```json ```` /
  ```` ```sql ```` — oznacza język **tego** fragmentu; bez tagu = `reference lang`
  (§4). Do ustalenia: czy tag musi być znaną nazwą (katalog jak `LangName`) czy
  dowolnym słowem (Markdown: dowolne — rekomendacja: dowolne, linter nie
  sprawdza), gdzie ląduje w AST (`StepLine.lang?`), czy forma jednoliniowa też
  ma tag (```` ```sql SELECT 1``` ```` — dwuznaczne z treścią zaczynającą się od
  słowa; Markdown nie ma jednoliniowych fence'ów z tagiem → rekomendacja: tag
  tylko w wieloliniowym), tree-sitter injection wg tagu. Skutki: §3.4 (obie
  formy, wcięcie, brak zamknięcia, tag), §19 (usunąć wykluczenie), `lexer.hhhop`
  (`scan` — krok „zbierz fence” przed `splitComment`; `classify`; przykłady),
  `ast.hhhop` (`Span` wieloliniowy?, `unterminatedFence`, `lang?`), `lexer.mts` +
  testy, tree-sitter (external scanner — i tak potrzebny do wcięć), fixtures.
- [ ] **Enumy numeryczne tracą `=`** (właściciel, 2026-08-15). **Część spec
  wykonana 2026-08-16**: §5.3 ujednolicone (`read 1`, jednoliniowo `allowed 1,
  denied 2`), notka B.1 usunięta z Appendix B; zostaje tooling (niżej). §5.3 każe pisać
  `read = 1` w enumach `integer`, ale parser (`parseEnumMemberLine`) po sparsowaniu
  zostawia tylko `{name, value}` — informacja, czy `=` było, ginie. Skutki do
  sprawdzenia: `read 1` (bez `=`) w enumie `integer` przechodzi bez diagnostyki,
  choć spec dopuszcza formę „słowa po nazwie” tylko dla `string`; `hhhop dump`
  i ewentualny formatter nie odtworzą oryginalnej formy. Do rozstrzygnięcia:
  `EnumMember` w `ast.hhhop` dostaje pole o formie (`explicit bool` / `form`),
  a linter/parser zgłasza brak `=` przy bazie `integer` (i może wartość
  nieliczbową).
- [ ] **Decyzja właściciela (2026-08-15): `param` może pojawić się wewnątrz
  komponentu** (klasy, interfejsu, api…) i wtedy jest lokalny dla niego —
  słownik parametrów ma zasięg: plikowy/globalny (§5.6, top-level) albo
  komponentowy (wpis pod nagłówkiem komponentu). Do zrobienia: §5.6 specu
  (zasięg, przesłanianie wpisu globalnego przez lokalny — błąd czy shadowing?),
  parser (`Parser.parseComponentBody` dziś zgłosi `unknownMember`), `ast.hhhop`
  (gdzie trzymać lokalny słownik — pole komponentu), rozwiązywanie nazwy
  parametru w `HeaderParser` (najpierw lokalny, potem globalny). Częściowo dotyka
  luki 11 (zasięg słownika między plikami).
- [ ] **Doprecyzowanie terminologii (właściciel, 2026-08-15): „komponent” = klasa
  lub interface lub api itd.** — każdy rodzaj z tabeli §8, nie tylko `class`.
  Do zrobienia: zdanie w §8 (i/lub w §1/§3), przejrzeć spec i `lab/hhhop/*.hhhop`,
  gdzie „class” użyto w znaczeniu ogólnym (np. §9.2, §10, §15) i tam, gdzie reguła
  dotyczy każdego rodzaju, pisać „component”.
- [ ] **Doprecyzowanie (właściciel, 2026-08-15): nazwy parametrów w różnych `op`/`fn`
  mogą się powtarzać** — ta sama nazwa parametru w dwóch operacjach jednego
  komponentu to normalne (słownik `param` wręcz do tego zachęca), nie kolizja.
  Reguła §9.2 „parametr nie może nazywać się jak członek” dotyczy tylko relacji
  parametr ↔ członek komponentu, nie parametr ↔ parametr innej operacji.
  Do zrobienia: zdanie w §11.3 lub §9.2; sprawdzić, że linter tego nie zgłasza.
- [ ] **Decyzja właściciela (2026-08-15): pod nagłówkiem komponentu można umieścić
  prozę** — opis komponentu; spec ma **zachęcać** do opisania w maksymalnie
  4 zdaniach zadania i celu komponentu. Do zrobienia: §8 specu (proza jako
  dozwolone dziecko nagłówka komponentu + zalecenie „≤ 4 zdania: zadanie i cel”);
  parser już przyjmuje prozę w ciele komponentu (`parseComponentBody`) — sprawdzić,
  że ląduje w polu opisu (`description`) w `ast.hhhop`, a nie w sekcjach; linter:
  ewentualna rada (info/strict) „komponent bez opisu” i „opis dłuższy niż 4 zdania”.
  Wiąże się z decyzją o komentarzach: opis idzie w prozę, nie w `// …` po nazwie
  (`class Lexer // physical lines -> …` do przepisania).
- [ ] **Decyzja właściciela (2026-08-15): wyjątki wymienione w `throws:`, ale nieobecne
  nigdzie indziej (żadnego `throw X` w `steps:`, żadnego `on X` u wołających), są
  podejrzane** — diagnostyka o poziomie co najmniej **notice**.
  **Uwaga (2026-08-16):** po rozłączeniu `throw`/`throws:` w spec regułę trzeba
  przeformułować — sam brak `throw X` w krokach nie jest już podejrzany
  (`throws:` bez `throw` = pełnoprawna forma „może rzucić, miejsce wybiera
  implementator"); podejrzane jest dopiero, gdy wyjątku nie dotyka nikt w całym
  korpusie (ani `throw`, ani `on X`). Do zrobienia: reguła
  w §18 (i przy §12.7), implementacja w linterze (`throws:` ⊄ zbiór rzucanych/
  obsługiwanych błędów w całym korpusie §2). Wiąże się z tym **wprowadzenie
  poziomów raportowania**: dziś jest tylko tryb `strict` (parser `strictMode`,
  linter — porady typu `proseWithoutTilde`, brak `uses:`); docelowo kilka poziomów
  (np. error / warning / notice / info + próg wyświetlania w CLI). `Severity` w
  `ast.hhhop` ma dziś `error|warning|info` — dodać `notice` albo ustalić mapowanie;
  powiązane z rozbieżnością 5 (severity per kod diagnostyki).
- [ ] **Decyzja właściciela (2026-08-15): `Result<T, E>` w typie zwracanym jest zbyt
  kłopotliwy w pisaniu** — potrzebny inny format, idealnie bez znaków specjalnych
  (`<`, `>`, `,`). Do zaprojektowania (§6.3, §11): kandydaci do porównania, np.
  `-> bool or WriteError | InnyError`, `-> bool fails WriteError`, `-> result bool
  WriteError`, osobna sekcja `fails:` / `errors:` pod operacją (analogia do
  `throws:` — wtedy `->` zostaje czysty, a lista błędów ma to samo miejsce co
  wyjątki). Uwaga na precedencję z `|` i `deferred` (luka 7; dziś `-> deferred
  Result<true, X>`). Do zmiany po decyzji: spec §6.3/§14, `TypeExpressionParser`
  (`lab/hhhop/parser.hhhop` + `typeExpr.mts`), fixtures w `spec/` Appendix A
  i `lab/*.hhhop`, tree-sitter.
- [ ] (Odłożone 2026-08-19 — czysta reguła lintera; realizacja przy
  elemencie zbiorczym synchronizacji narzędzi.)
  **Tooling (właściciel, 2026-08-15): alarmować, gdy `call` nie ma żadnego
  `on <Error>` / `on error`, a wołana `fn`/`op` może rzucić (`throws:`) lub zwrócić
  błąd (`Result<_, E>`)** — nieobsłużony błąd wywołania. Nowa reguła lintera
  (§6.4/§13, do §18; poziom do ustalenia — pewnie warning, w strict error?),
  wymaga rozwiązania celu `call` do deklaracji (self./super./zależność z `uses:`)
  i znajomości jej `throws:`/typu zwracanego; brak samego `on error` przy
  konkretnych `on X` — osobna sprawa (czy lista `on X` musi pokrywać wszystko?).
  **Do przemyślenia:** czy reguła ma brać pod uwagę „catch z wywołania” — tzn.
  gdy operacja wołająca sama deklaruje ten błąd w swoim `throws:` (przepuszcza
  wyjątek dalej) albo zwraca ten sam `E` w `Result`, to brak `on X` jest
  zamierzoną propagacją, nie przeoczeniem. Kandydat na regułę: brak `on X` jest
  OK, gdy X ∈ `throws:` wołającego (dla wyjątków) — dla `Result` propagacja
  wymaga jawnego kroku, więc tam alarm zawsze.
- [x] (2026-08-19) **Spec-część już wykonana (sesja 2026-08-16): §6.2
  „Inherited exceptions" — `fn`/`hlpr` dziedziczą tranzytywnie (cykle:
  punkt stały), `op` nie dziedziczy po cichu (§20), analogicznie `fail
  with` w §6.3; konsekwencja (c) pokryta przez §8.1 (api łapie wszystko).
  Zostaje tooling: `dump`/`context` pokazują efektywne listy jako
  odziedziczone → element zbiorczy.** Oryginalny punkt:
  **Decyzja właściciela (2026-08-15): `fn` automatycznie dziedziczy `throws:` z metod,
  które woła** — bez konieczności wypisywania ich explicite. Efektywne `throws:`
  operacji = zadeklarowane `throws:` ∪ (`throws:` każdego celu `call` w jej
  krokach minus błędy złapane przez `on X` / `on error` przy tym `call`),
  liczone tranzytywnie. Konsekwencje do przemyślenia: (a) czy dotyczy tylko `fn`
  (prywatnych), czy też `op` — publiczny kontrakt `op` chyba powinien być jawny,
  a niejawne wyciekanie wyjątków przez `op` to raczej diagnostyka; (b) reguła
  §12.7 „`throw X` bez `X` w `throws:`” zostaje dla jawnych `throw`, ale
  `call` nie wymaga dopisywania; (c) `api` nie może rzucać (§8.1) — dziedziczony
  wyjątek na `api` op to błąd; (d) cykle wywołań — punkt stały; (e) `hhhop dump`/
  `context` powinny pokazywać efektywne `throws:` (wyliczone), oznaczone jako
  odziedziczone. Ściśle wiąże się z poprzednim punktem (brak `on X` przy `call`
  = propagacja, gdy `fn` dziedziczy) — razem: brak `on X` w `fn` nie jest
  alarmem, tylko dziedziczy; w `op` — alarm albo jawne `throws:`.
  Potwierdzenie zapotrzebowania z praktyki: early-adopter (2026-08-17)
  zgłosił konieczność ręcznego przepisywania wszystkich `throws:` w górę
  łańcucha wywołań — dokładnie ten koszt eliminuje wyliczanie efektywnego
  `throws:` dla `fn`/`hlpr`; do zważenia przy (a), czy nie dotyka to też
  `op` (tam kontrakt jawny = przepisywanie zostaje świadomie).
- [x] (2026-08-16) **Sprawdzić, czy `via` i `over` w messagingu (§7) to dobre słowa i czy nie
  powinny mieć aliasów** (właściciel, 2026-08-15). **Rozstrzygnięte: zostają
  dwa różne słowa, bez aliasów** — rozróżnienie koduje poziom (`over` =
  warstwa nad infrastrukturą, `via` = trasa zdarzenia); pomyłka ma się źle
  czytać. Zdanie uzasadniające dopisane do §7. Dziś: `channel X Envelope over
  <bus>`, `event E Payload via <channel>` — dwa różne przyimki dla dwóch poziomów
  („kanał nad szyną”, „event przez kanał”), łatwo pomylić. Do rozważenia: jedno
  słowo dla obu (`on`? — koliduje z `on X ->` w krokach; `through`, `in`),
  aliasy (`via` = `over` = `through`), albo zostawić i uzasadnić w specu, czemu
  różne. Sprawdzić też czytelność dla piszącego (autouzupełnianie, gramatyka
  angielska) i konsekwencje w parserze/tree-sitter (słowa kluczowe kontekstowe).
- [ ] **Rozważyć dwie konwencje nazewnicze jako wymaganie w trybie strict**
  (właściciel, 2026-08-15): (1) nazwy typów wielką literą (`Item`, `ItemId`,
  a nie `item`); (2) pola/parametry tablicowe (`T[]`) w liczbie mnogiej
  (`items Item[]`, `lines LogicalLine[]`). Diagnostyki lintera na poziomie strict
  (notice/warning). Zaleta: heurystyka „typ czy nazwa” z luki 10 (`fn f(Item)` vs
  `fn f(item)`) staje się regułą, nie zgadywaniem. Haczyk: angielska liczba
  mnoga jest regularna tylko do czasu — `children`, `people`, `indices`/`indexes`,
  `data`; sprawdzanie „kończy się na `s`” zgłosi `children Block[]` (już jest
  w `ast.hhhop`). Więc albo mała lista nieregularnych wyjątków, albo tylko
  odwrotna reguła („nazwa nie-tablicowa nie kończy się na `s`”? też złe: `status`,
  `bus`), albo tylko notice z możliwością wyłączenia. Do decyzji, czy w ogóle
  warto (2) egzekwować mechanicznie, czy tylko zalecić w specu (§5, §11.3).
- [x] (2026-08-16) **Odrzucone** — deklaratory członków zostają obowiązkowe;
  wpis w §23 „What hhhop leaves out". Uzasadnienie: `op`/`fn` nie znaczą już
  public/private (intent + §21), doszedł `hlpr` (goły nagłówek nie wskazuje
  rodzaju), a gołe linie są już przeciążone (proza bez `~`, call bez `call`);
  zysk czysto pisarski. Oryginalny punkt:
  **Rozważyć jedną z par słów kluczowych `op`+`prop` (publiczne) / `fn`+`state`
  (prywatne) jako opcjonalną** (właściciel, 2026-08-15) — tzn. jedna widoczność
  jest domyślna i jej słowo można pominąć: `add(item Item) -> bool` bez `op`,
  `contents Item[]` bez `state` (albo odwrotnie). Do rozważenia: która para ma
  być domyślna (publiczna: spec opisuje przede wszystkim kontrakt zewnętrzny;
  prywatna: mniej ryzyka przypadkowego wystawienia — jak w TS domyślnie public);
  koszt dla parsera — nagłówek członka bez słowa kluczowego trzeba odróżnić od
  prozy bez `~`, od sekcji (`steps:`) i od nagłówków akcesorów (`get()`/`set(v)`)
  — reguła: `ident(` lub `ident Type` na poziomie ciała komponentu; §3.3
  „tylda opcjonalna, gdy linter nie ma wątpliwości” robi się trudniejsza.
  Do decyzji też, czy `readonly` (§9) zostaje osobno i jak z `static`/`when`.
  Wpisać do §9/§11 po decyzji; luka do listy w `parser.hhhop`.
- [x] (2026-08-16) **Odrzucone — `readonly` zostaje.** Uzasadnienie: sprzeczne
  z decyzją „każdy członek nazywa swój rodzaj wprost" (§23) — znaczenie
  kodowane w braku `set()` to najłatwiejsze do przeoczenia miejsce spec;
  polityka `additions:` (§20.1) rozróżnia po deklaratorach; `readonly` to
  notacja TS verbatim (§1); argument „mniej słów" padł razem z odrzuconą
  opcjonalną parą op/prop. Bez zmian w spec (status quo). Oryginalny punkt:
  **Rozważyć rezygnację z `readonly` na rzecz `prop` z `get()` i bez `set(value)`**
  (właściciel, 2026-08-15). Dziś (§9, §9.1): `readonly` = osobne słowo kluczowe,
  a `set` pod nim to błąd. Alternatywa: `prop version integer` + tylko sekcja
  `get()` = tylko do odczytu; brak akcesorów = domyślnie read-write. Zalety: jedno
  słowo mniej, widoczność/mutowalność wyrażona strukturą, mniej reguł (§9 znika
  „set pod readonly”). Wady: `readonly` bez treści jest krótsze i widać je na
  pierwszy rzut oka; `prop x` z pustym `get()` to „pusty członek” (patrz decyzja
  o pustym constructor/destructor — tu byłby jednak nośny, jak `init()`);
  z §15 dziedziczenie/nadpisanie akcesorów trzeba przemyśleć. Powiązane
  z punktem o opcjonalnej parze `op`/`prop` (jeśli `prop` znika jako słowo,
  read-only trzeba wyrazić inaczej). Po decyzji: §9/§9.1, `HeaderParser`
  (`MemberKind.readonly`), linter (reguła „set pod readonly”), fixtures.
- [x] (2026-08-16) **Rozstrzygnięte: `static` usunięty z języka** — podsekcja
  §11.2 skasowana, zakaz w §8.1 zdjęty, wpis w sekcji „What hhhop leaves out"
  (wymuszenie statyczności — tylko prozą). Tooling do synchronizacji.
  Oryginalny punkt: **Rozważyć, czy `static` (§11.2) jest rzeczywiście potrzebne — czy nie
  przenieść tego do prozy** (właściciel, 2026-08-15). Dziś: modyfikator przed
  `fn`/`op`, jedyna reguła formalna to zakaz na `api` (§8.1). Za usunięciem:
  hhhop opisuje kontrakt, nie mechanikę klasy w języku docelowym (patrz §1 —
  „reference language” to tylko notacja); „nie potrzebuje instancji” to
  własność, którą wystarczy powiedzieć prozą (`~ static, no instance state`)
  albo wynika z tego, że metoda nie dotyka `state`/`prop` (linter mógłby to
  wykryć sam). Za zostawieniem: implementor dostaje jednoznaczny sygnał; luka 5
  z `parser.hhhop` (brak wolnych funkcji) — `static fn` to jedyne miejsce na
  utility bez instancji; reguła §8.1 straci formalny haczyk. Po decyzji: §11.2,
  §8.1, §18, `HeaderParser` (`static` w `MemberHeader`), linter (`apiRestriction`),
  tree-sitter, fixtures.
- [x] (2026-08-16) **Wpisane do spec: sekcja `protocol:` (§12.10)** — wariant
  (d), wyrażenie sekwencji (`connect (query | execute)* close`; `*`/`+`/`?`,
  nawiasy, `|`), proza jako fallback; dla rozgałęzionych cykli — §16, bez
  dublowania. Tooling (parser sekcji, sprawdzanie wywołań) — później.
  Oryginalny punkt:
  **Potrzebny formalny sposób opisania zależności czasowych/protokołu między
  operacjami** (właściciel, 2026-08-15): `query()` po `connect()`, `close()` po
  `query()`, `close()` wymagane, jeżeli było `query()`, nie można `query()`, jeżeli
  nie było `connect()`. Dziś tylko proza w `requires:`/`guarantees:` albo pełna
  maszyna stanów (§16 `states:` + `transition to`), która jest ciężka do
  prostego protokołu wywołań. Kandydaci do porównania: (a) sekcja komponentu
  `protocol:` z regułami w słowniku typu `connect() before query()`,
  `close() after query()`, `close() required after query()`, `query() requires
  connect()`; (b) named guarantees / requires na członku: `requires called:
  connect()`, `guarantees followedBy: close()`; (c) wyrazić przez §16 —
  operacje jako przejścia (`connect(): idle -> connected`) i sprawdzać `call`-e
  w krokach klientów względem stanu; (d) wyrażenie regularne/sekwencja
  `connect (query)* close?`. Kryteria: czytelność dla autora, sprawdzalność
  linterem (klient w `steps:` woła `query()` bez wcześniejszego `connect()` w tej
  samej operacji — wykrywalne tylko lokalnie), zdolność `context`/dump do
  pokazania protokołu implementorowi. Kandydat na lukę 15 w `parser.hhhop`.
- [x] (2026-08-16) **Wpisane do spec: §12.4 „three binding strengths"** —
  `steps:` (MUST + kolejność + kompletność), `must:` (MUST bez kolejności,
  bez kompletności), `should:` (sugestia); wspólny słownik §13, frazy formalne
  wiążą we wszystkich trzech, sekcje mogą współistnieć; dopasowane §6.2, §13,
  §14, §12.7. Tooling (`SectionKind`, `StepParser`) — później. Oryginalny punkt:
  **Rozważyć sekcję `must:`** (właściciel, 2026-08-15) — trzeci stopień mocy
  wiążącej ciała operacji między `steps:` a `should:` (§12.4): `must:` opisuje
  twarde wymagania, których nie można pominąć, ale zostawia większą swobodę niż
  `steps:` (bez narzuconej kolejności / bez wymogu, że to wszystkie elementy
  implementacji); `should:` zmniejsza wtedy swoją wagę do **sugestii** (może być
  pominięte lub zrobione inaczej). Skala: `steps:` = MUST + kolejność + kompletność;
  `must:` = MUST bez kolejności; `should:` = SHOULD (RFC 2119). Do rozstrzygnięcia:
  słownik `must:` (ten sam co §13 czy proza?), czy `must:` i `steps:` mogą
  współistnieć pod jedną operacją (i co z `should:` obok — chyba tak, trzy sekcje
  o różnej wadze), jak linter traktuje `throw`/`emit`/`call` w `must:` (te same
  reguły §12.7/§8.2 co w `steps:`), inline `must: …` jak `should: …`. Po
  decyzji: §12.4, §13, `SectionKind` w `ast.hhhop`, `StepParser`, linter, fixtures.
- [x] (2026-08-16) **Wpisane do spec: reguła ogólna w §12** — każda sekcja ma
  formę blokową i jednolinijkową (z dwukropkiem; rozważono i odrzucono formę
  bez dwukropka — kolizja z prozą); oneliner = dokładnie jedna linia treści;
  inline + dzieci legalne (inline = pierwsza linia); dwukropek pomijalny tylko,
  gdy nic nie następuje (`guarantees purity`). Formatter/strict — później.
  Oryginalny punkt:
  **Dopuścić jednolinijkowe warianty sekcji** (właściciel, 2026-08-15): `must:
  …`, `should: …`, `steps: …`, `requires: …`, `guarantees: …`, `effects: …` itd. —
  tekst po dwukropku w tej samej linii zamiast pojedynczego dziecka. Spec dziś
  pokazuje to tylko mimochodem (`should: do fn stuff` w §11.4, `uses: none`,
  `throws: X`); parser (`parseSectionHeader` → `Section.inline`, „inline staje się
  pierwszym StepLine”) już to przyjmuje dla każdej sekcji — do usankcjonowania
  w §12 jako reguła ogólna: każda sekcja ma formę blokową i jednolinijkową,
  jednolinijkowa = dokładnie jedna linia treści (dla `steps:` — jeden krok
  z pełnym słownikiem §13, dla `guarantees purity: tekst` — named + opis).
  Do rozstrzygnięcia: czy inline + dzieci naraz jest legalne (dziś: inline jako
  pierwszy krok, dzieci dalej — czy raczej błąd/warning „wybierz jedną formę”),
  jak formatter/`dump` odtwarza formę, i czy tryb strict ma preferować którąś.
- [x] (2026-08-16) **Wpisane do spec: trzy wiersze w §13** — `return <value>`
  (literał/identyfikator/proza/fence), gołe `return` (wczesne wyjście, `-> void`),
  `return .method(args)` (reguły `call`); `return ok` pominięte (po `on fail`
  sukces = zwykłe `return <value>`); warunkowe działa przez istniejące
  `if <cond> -> <action>`. Reguły lintera — później. Oryginalny punkt:
  **Słownik `steps:` (§13): dodać różne warianty `return`** (właściciel,
  2026-08-15). Dziś formalny jest tylko `return err X`; zwykłe „return …” to proza
  (`~ return the items sorted by span` w `parser.hhhop`). Kandydaci: `return
  <value>` (wartość/wyrażenie lub proza — `return true`, `return ~ the sorted
  list`), `return` (bez wartości, dla `-> void`; wczesne wyjście), `return
  ok <value>` (symetria do `return err X` przy `Result`), `return <name>` (zmienna
  ze `steps:`/`state`/`prop` — capture identyfikatorów jak w §13 „Identifier
  capture in prose”), `return call .method(args)` / `return .method(args)`
  (zwróć wynik wywołania — częste; wtedy `call` w `return` też podlega §8.2 i
  regułom `on X`), warunkowe `if <cond> -> return <value>` (już działa przez
  „single-line conditional action”, jeśli `return` stanie się akcją). Reguły
  lintera do rozważenia: `return` z wartością w operacji `-> void`, brak żadnego
  `return` w `steps:` operacji z typem zwracanym innym niż `void` (notice),
  `return ok`/`return err` tylko przy `Result`. Po decyzji: §13, `StepKind` w
  `ast.hhhop`, `StepParser`, linter, fixtures. Zależne od formatu `Result`
  (punkt wyżej) — jeśli `Result` zniknie ze składni, `ok`/`err` mogą też.
- [ ] **Brak `return` przy typie zwracanym raportowany w trybie strict** (właściciel,
  2026-08-15): operacja z typem zwracanym innym niż `void`, której `steps:` (lub
  `must:`) nie zawiera żadnego formalnego kroku `return …` — w strict linter
  zgłasza notice/warning („kontrakt mówi, co wraca, ale kroki nie mówią, kiedy
  i co”). Zależy od dodania wariantów `return` do §13 (punkt wyżej) — bez nich
  „return” jest prozą i nie da się tego sprawdzić. Do ustalenia: czy proza
  zaczynająca się od „return” liczy się (raczej nie — to argument, by autor
  użył formy formalnej), czy sekcja `should:` też podlega (raczej nie — sugestia),
  co z operacją bez żadnego `steps:`/`must:` (wtedy nie zgłaszać — nie ma czego
  sprawdzać), akcesory `get()` (mają niejawny return). Wpisać do §18 (strict).
- [x] (2026-08-16) **Wpisane do spec: wiersz `use <component>` w §13** —
  krok nad `call`, opcjonalna proza kontekstu, bez `on X`, dziedziczenie
  wyjątków nie biegnie przez `use`; suma zależności w §8.2 obejmuje cele
  `use` (symetrycznie do rozłączonego `call`/`uses:`). Tooling — później.
  Oryginalny punkt:
  **Słownik §13: fraza `use <component>` w sekcjach opisujących** (właściciel,
  2026-08-15) — podobna do `call`, ale podaje tylko komponent, którego należy
  użyć, bez szczegółów (metody, argumentów): `use Logger`, `use CartRepository`.
  Semantyka: „w tym miejscu implementacja korzysta z tej zależności” — na
  wyższym poziomie abstrakcji niż `call dependency.method()`; naturalne w
  `should:`/`must:`, dopuszczalne w `steps:`. Reguły do ustalenia: komponent po
  `use` musi być w `uses:` (jak §8.2 dla `call`) — albo odwrotnie: `use X`
  w krokach mógłby **implikować** `uses:` (linter: „`use X` bez `uses:` — dodaj”
  lub automatyczne włączenie do grafu zależności §8.2 „tooling gets the graph
  from these sections”); czy dopuścić `use <component> ~ prose` (po co); relacja
  do `on X` (bez `call` nie ma czego łapać — `use` nie ma `on`; ale komponent
  używany może rzucać — czy dziedziczone `throws:` obejmuje `use`? raczej nie,
  bo nie wiadomo, która metoda). Po decyzji: §13, `StepKind` w `ast.hhhop`,
  `StepParser`, linter (`callWithoutUses` → także `use`), fixtures.
- [x] (2026-08-16) **Wpisane do spec: `service` w tabeli §8** — długo żyjąca
  instancja o jednej odpowiedzialności, in-process (DI); reguły jak `class`.
  Tooling — później. Oryginalny punkt:
  **Nowy rodzaj komponentu: `service`** (właściciel, 2026-08-15) — do tabeli §8
  obok `class` / `api` / `component` / `executable`. Do doprecyzowania: definicja
  wg kryterium §8 („model wywołania”) — np. długo żyjąca instancja o jednej
  odpowiedzialności, wołana przez inne komponenty (in-process, DI), w odróżnieniu
  od `api` (zdalne, granica środowisk) i `class` (dosłowny artefakt kodu);
  czy `service` ma własne restrykcje/zalecenia (bez `static`? bez publicznego
  `state`? `init` zamiast `constructor` — §10?), czy podlega tym samym regułom
  co `class` w §9–§15. Naturalny cel dla `use <service>` (punkt wyżej). Po
  decyzji: §8 tabela, `DeclarationKind`/`ComponentKind` w `ast.hhhop`, parser
  (lista słów kluczowych top-level), tree-sitter, terminologia „komponent”
  (punkt wyżej — `service` to też komponent).
- [x] (2026-08-16) **Wpisane do spec: tabela ograniczeń w §5.1** — stringi/liczby/
  `T[]` wg kuracji (bez `step`/`default`/`nullable`/`deprecated` — pokryte
  gdzie indziej); `format <name>` z dowolną nazwą; nieznane ograniczenie →
  proza `~` (implementator honoruje, tooling nie sprawdza). Zgodność z bazą
  typu (linter) — później. Oryginalny punkt:
  **Rozszerzyć katalog walidacji typów (§5.1)** (właściciel, 2026-08-15). Dziś:
  `minLen`, `maxLen`, `startsWith`, `regexp` dla stringów, `min`, `max` dla liczb
  („include” — katalog otwarty, ale nic więcej nie nazwane). Kandydaci do
  dopisania i uzgodnienia z parserem/linterem: stringi — `endsWith`, `contains`,
  `notEmpty`/`nonBlank`, `oneOf a, b, c` (mały zbiór wartości bez zakładania
  enuma), `format email|url|uuid|iso8601|…` (nazwane formaty zamiast regexpów),
  `trimmed`, `lowercase`/`uppercase`, `length N`; liczby — `integer` (dla `number`),
  `positive`/`nonNegative`, `multipleOf`, `exclusiveMin`/`exclusiveMax`, `step`,
  `precision`; tablice `T[]` — `minItems`, `maxItems`, `unique`, `nonEmpty`;
  ogólne — `default`? (raczej nie, to §11.3), `nullable`? (raczej `?`/union),
  `deprecated` (§12.8 na typie). Do decyzji: czy katalog zamknięty (nieznane
  ograniczenie = błąd) czy otwarty z listą znanych (nieznane = warning
  `unknownConstraint`), czy ograniczenia mogą mieć prozę (`~`) jako
  ograniczenie własne, składnia argumentów (lista po przecinku, regexp bez
  cudzysłowów jak dziś), oraz zgodność ograniczeń z bazą typu (linter: `minLen`
  na `integer` — błąd). Po decyzji: §5.1, `TypeConstraint`/katalog w
  `ast.hhhop`, parser `type`, linter, `convert x to Type` (§13 — implementor
  waliduje wg katalogu), fixtures.
- [ ] **Rozważyć wymóg `uses: none` tylko w trybie strict** (właściciel, 2026-08-15).
  Stan: spec §8.2 już mówi „missing `uses:` is a warning in the linter's strict
  mode”, a linter (`usesPresence`) faktycznie zgłasza `missingUses` tylko przy
  `strict` — więc formalnie tak już jest. Do sprawdzenia/doprecyzowania: czy chodzi
  o to samo (wtedy tylko upewnić się, że tekst §8.2 jest jednoznaczny — „strict:
  warning, poza strict: nic” — i że przykłady w specu bez `uses:` nie są
  „błędne”), czy o coś więcej: (a) poza strict brak `uses:` nie ma nawet
  poziomu info, (b) `uses: none` znika jako zalecana forma — brak sekcji =
  brak zależności, a `none` staje się opcjonalną deklaracją jawną, (c) reguła
  §8.2 „`call dependency.method()` bez wpisu w `uses:`” działa niezależnie od
  strict (błąd) — to zostaje. Ustalić przy okazji poziomów raportowania (punkt
  wyżej): `missingUses` = notice w strict, a nie warning?
- [x] (2026-08-16) **Rozstrzygnięte per para, wszystko w spec**: `throw`/`throws:`,
  `emit`/`emits:` — rozłączone (§6.2, §12.7); `call`+`use`/`uses:` — rozłączone
  (§8.2, §13); `listens:`/`when`, `states:`/`transition to` — rozłączone
  (§16, §17); `on fail`/`fail with` (dawne `return err`) — wariant per
  deklarator: `fn`/`hlpr` wyliczane, `op` z obowiązkowym nagłówkiem (§6.3,
  §20). Wspólny wzorzec: suma obu form, redundancja = warning; `op` = jawny
  kontrakt (wyjątki i błędy zwracane). Tooling — później. Oryginalny punkt:
  **DUŻE: rozważyć zasadność wymogów duplikacji** (właściciel, 2026-08-15) —
  spec każe dziś deklarować to samo w dwóch miejscach: `throws: X` w nagłówku
  sekcji **i** `throw X` w krokach (§12.7), `emits: E` **i** `emit E(...)` (§12.7),
  `uses: D` **i** `call D.method()` (§8.2), pewnie też `listens:` vs `when`
  (§17), `states:` vs `transition to` (§16), `Result<_, E>` vs `return err E`.
  Każda para to reguła lintera „X użyte bez deklaracji” — czyli autor pisze
  dwa razy, żeby narzędzie mogło sprawdzić spójność. Pytanie: czy deklaracja
  ma być **wyprowadzana** z użycia (tooling liczy efektywne `throws:`/`emits:`/
  `uses:` z kroków — patrz punkt o automatycznym `throws:` dla `fn`), czy
  **wymagana** jako jawny kontrakt (czytelnik widzi kontrakt w nagłówku bez
  czytania kroków — to argument za `op`; `dump`/`context` mogą i tak pokazać
  wyliczone), czy **opcjonalna** z regułą spójności tylko, gdy obecna („jeśli
  piszesz `throws:`, to musi zgadzać się z krokami; jeśli nie — wyliczymy”).
  Kryteria: koszt pisania (właściciel: za dużo), wartość dla czytelnika-AI
  (kontrakt na wierzchu), sprawdzalność (bez jawnej listy nie ma czego
  porównać — ale można porównać wołających: `on X` u klienta vs efektywne
  `throws:`), publiczne vs prywatne (`op` jawne, `fn` wyliczane?), `api`
  (§8.1 zakazy muszą działać na efektywnych). Rozstrzygnąć per para, nie
  hurtem; skutki w §8.2, §12.7, §16, §17, §18, linter (kilka reguł), `dump`/
  `context` (pokazywanie wyliczonych sekcji z oznaczeniem „derived”).
  Powiązane punkty: automatyczne `throws:` dla `fn`, `use <component>`
  implikujące `uses:`, `uses: none` tylko w strict, `call` bez `on`.
- [x] (2026-08-16) **Wpisane do spec: reguła scalania w §12** — bloki tej samej
  sekcji czytane jako jedna, w kolejności źródła; obejmuje sekcje komponentowe;
  `uses: none` + nazwy = sprzeczność; kolejność różnych sekcji bez znaczenia.
  Scalanie parser-vs-konsument i strict — tooling, później; lukę 13 w
  `parser.hhhop` uaktualnić przy przepisywaniu lab. Oryginalny punkt:
  **Decyzja właściciela (2026-08-15) do luki 13 z `parser.hhhop` (kolejność
  i krotność sekcji): zduplikowane sekcje są równoważne i legalne** — dwa lub
  więcej bloków `steps:` (i analogicznie innych sekcji tego samego rodzaju) pod
  jedną operacją należy **połączyć w kolejności wystąpienia** w jedną sekcję;
  nie jest to błąd ani ostrzeżenie. Do zrobienia: zapisać w §12 („a section may
  be split into several blocks; they are read as one, in source order”); parser
  dziś trzyma duplikaty jako osobne `Section` (`parseMemberBody` guarantees) —
  zdecydować, czy scalanie robi parser (AST ma jedną sekcję per rodzaj; formatter
  traci podział — chyba akceptowalne, `Document.lines` i tak bezstratne) czy
  linter/konsument (`sectionsOf(kind)` konkatenuje); to samo dla sekcji
  klasowych (`uses:` w dwóch miejscach = suma; `states:` = suma przejść) i dla
  `throws:`/`emits:` (suma nazw; `none` + nazwy = konflikt → diagnostyka).
  Wpisać też, czy kolejność **różnych** sekcji ma znaczenie (chyba nie — do
  potwierdzenia) i czy strict ma radzić „scal” (raczej nie, skoro legalne).
  Uaktualnić lukę 13 w `parser.hhhop` po wpisaniu do specu.
- [x] (2026-08-16) **Wpisane do spec: `iterate over <xs> as <x>` w §13** —
  `<xs>` identyfikator lub proza, `as <x>` opcjonalne, ciało wcięte jak pod
  `if`, `<x>` w capture zasięgu ciała; bez wariantów indeks/klucz, bez
  break/continue (proza). Tooling i przepisanie lab (`~ for each …`) — później.
  Oryginalny punkt:
  **Luka 3 z `parser.hhhop` (pętla w słowniku `steps:`) — właściciel skłania się
  ku konstrukcji `iterate over <xs> as <x>`** (2026-08-15), np. `iterate over
  lines as line`, z blokiem kroków wciętym pod spodem (ciało pętli — jak pod
  `if`). Zaleta wobec `for each x in xs`: `iterate` jest jednoznacznym słowem
  kluczowym na początku linii (nie koliduje z prozą zaczynającą się od „for”),
  `over` już jest w języku (§7 `channel … over <bus>` — patrz punkt o `via`/
  `over`; tu jednak w innej roli). Do ustalenia: `<xs>` — identyfikator (`state`/
  `prop`/`param`/wynik `call`) lub proza (`iterate over ~ every child block as
  child`); `as <x>` opcjonalne? (bez `as` — element bezimienny, w ciele proza);
  warianty `iterate over xs as x, i` (indeks) / `as key, value` (mapy) — raczej
  nie w v1; `break`/`continue` — nie, proza. Capture identyfikatora `x` w
  krokach ciała (§13 „Identifier capture in prose”: `x` staje się znanym
  identyfikatorem w zasięgu bloku). Powiązane z „nesting under prose”:
  dziś pętle piszemy jako `~ for each path:` z krokami pod spodem — po wprowadzeniu
  `iterate` strict może radzić użycie frazy formalnej. Po decyzji: §13 tabela,
  `StepKind.iterate` w `ast.hhhop` (pola: collection, itemName), `StepParser.
  matchPhrase`, tree-sitter, linter (identyfikatory), przepisanie `lab/hhhop/
  parser.hhhop` (`~ for each top-level block`, `~ for each path:`) i
  `lexer.hhhop` (`~ for each physical line:`) na `iterate over … as …`.
- [x] (2026-08-16) **Wpisane do spec: JSON w §5.5** — oneliner po `=` i forma
  wieloliniowa (dzieci bloku `const`); skalary bez zmian; YAML odrzucony
  (drugi parser, pułapki zgadywania). Tooling (`parseBinding`, `parsedValue`,
  `malformedConst`, walidacja typu, injection) — później. Oryginalny punkt:
  **Luka 4 z `parser.hhhop` (stałe złożone)** — problem: §5.5 pokazuje tylko
  `const MAX_AMOUNT integer = 100`; typ `string[]` jest legalny, ale prawa strona
  `= [...]` nie ma składni (parser bierze wartość verbatim); katalogi w
  `ast.hhhop` obeszły to enumami, ale enum to zbiór nazw, nie wartość (lista
  uporządkowana, mapa, lista elementów enuma — niewyrażalne). **Propozycja
  właściciela (2026-08-15): JSON dla onelinerów, JSON/YAML dla wieloliniowych**:
  `const SECTION_KEYWORDS string[] = ["requires", "guarantees", "steps"]`;
  wieloliniowo — dzieci bloku `const` jako treść JSON (albo YAML) sklejona
  z zachowaniem wcięć. Ocena: JSON — parser i walidacja względem typu za darmo
  (`string[]` ↔ tablica stringów, `struct` ↔ obiekt z polami, element enuma ↔
  string z nazwą członka), lexer już chroni `//` w cudzysłowach; odstępstwo od
  kierunku „bez znaków specjalnych”, ale `const` jest rzadki. YAML — wcięcia
  pasują do hhhop, ale drugi parser i pułapki (`no`/`on`/`1.0` zgadywane,
  cudzysłowy opcjonalne); jeśli YAML, to ograniczony podzbiór (`- x`, `k: v`,
  skalary) — albo po prostu wieloliniowy JSON. Do ustalenia: skalary jak dziś
  (`= 100`, `= 'abc'`) czy też JSON (`= "abc"`), reprezentacja w AST
  (`Declaration.value` verbatim + `parsedValue`?), diagnostyka `malformedConst`
  przy błędnym JSON, walidacja typu w linterze, tree-sitter (injection JSON).
  Po decyzji: §5.5, `parseBinding`, `ast.hhhop`, linter, fixtures.
- [x] (2026-08-16) **Wpisane do spec**: rodzaj `utility` (kontener czystych
  funkcji, bez `state`/`prop`/`init`/`deinit`) + `stdlib` bez deklaracji
  (`call stdlib.foo()` zawsze legalne, zawartość wg reference lang, wyjątki
  nieznane) — tabela §8 i akapity pod nią. Tooling i przepisanie lab — później.
  Oryginalny punkt:
  **Luka 5 z `parser.hhhop` (wolne funkcje)** — problem: `fn`/`op` istnieją
  tylko jako członkowie komponentu; utility bez stanu (`splitTopLevel` w
  `parser.hhhop`, `randomBetween` w take4) nie ma domu. Obejście `static fn` w
  klasie-gospodarzu daje fałszywą zależność w `uses:` (HeaderParser zależy od
  TypeExpressionParser tylko dla `splitTopLevel`) i łamie §11.1 (`fn` wołane
  spoza klasy). Top-level `fn` odrzucone jako ryzyko bajzlu (właściciel,
  2026-08-15). **Kierunek właściciela:** (a) **rodzaj komponentu na utility** —
  `runtime` lub podobne (moja sugestia: `module`/`utility`; `runtime` kojarzy się
  ze środowiskiem) — kontener na czyste funkcje bez instancji i `state`; klient
  ma go w `uses:` (uczciwy graf); z definicji zastępuje `static` (patrz punkt
  o `static`); (b) **specjalny komponent `stdlib` (lub `env`; `lang` koliduje
  z `reference lang`) na rzeczy biblioteczne dostarczane przez środowisko** —
  `call stdlib.foo()` **nie wymaga** deklaracji ani `stdlib`, ani `foo`; co
  w nim jest, definiuje `reference lang` (§4). Do ustalenia: nazwa zarezerwowana
  (słowo kluczowe) czy deklaracja `stdlib` bez członków (= „zewnętrzny,
  nieprzejrzysty”); czy `stdlib` musi być w `uses:` (strict: tak, żeby
  zależność była w grafie; poza strict — nie); furtka „wszystko nieznane =
  `stdlib.x()`” — linter zbiera listę takich wywołań, `hhhop context` pokazuje
  „założenia o środowisku”; czy `stdlib.foo()` może rzucać (brak `throws:` do
  odziedziczenia — `on error` dozwolony, ale nie wymagany); jak `TBD` w typach —
  analogiczny „jeszcze nie wiem, skąd”. Po decyzji: §8 tabela rodzajów, §8.2,
  §11.2, §13 (`call` do `stdlib`), linter (`callWithoutUses`, `unknownTarget`),
  `ast.hhhop`, przepisanie `splitTopLevel` do `module TypeText` (lub podobnie)
  w `parser.hhhop`, take4 (`randomBetween`), fixtures.
- [x] (2026-08-16) **Wpisane do spec: `external` w tabeli §8** — deklaracja
  wymagana (jawna lista zależności zewnętrznych), członkowie opcjonalni
  i częściowi, wyjątki nieznane (`on error` dozwolony, niewymagany); skala
  źródeł project → stdlib → external w §8; kryterium katalogu rozszerzone
  o „źródło" (konsumuje część B.3/B.2 z Appendix B). Składnia wersji pakietu —
  nierozstrzygnięta, w razie potrzeby proza/`NT`. Oryginalny punkt:
  **Jeszcze jeden rodzaj komponentu: `external` (external module) lub podobnie**
  (właściciel, 2026-08-15) — moduły spoza projektu i spoza języka, np. pakiety
  z npm. Różnica względem `stdlib`: dla modułów **języka/środowiska** (np. `crypto`
  z Node) kiedyś można pokusić się o gotowe specyfikacje biblioteczne w hhhop
  (katalog „stdlib specs” dostarczany z toolingiem, dołączany do korpusu §2 —
  wtedy `call stdlib.crypto.randomBytes()` staje się sprawdzalne); dla modułów
  **zewnętrznych** raczej nikt tego nie zrobi — pozostają na stałe nieprzejrzyste.
  Powstaje trójstopniowa skala źródeł: własny `module`/`utility` (pełny kontrakt,
  sprawdzany) → `stdlib` (środowisko; dziś nieprzejrzysty, docelowo może mieć
  spec) → `external` (npm itp.; nieprzejrzysty z założenia). Do ustalenia:
  składnia deklaracji (`external Lodash` / `external module lodash` — nazwa
  pakietu jako string? wersja?), czy `external` wymaga deklaracji (tak — w
  odróżnieniu od `stdlib`, żeby lista zależności zewnętrznych była jawna i
  `hhhop context`/`report` mogły ją pokazać jako „zależności do zainstalowania”),
  `uses: Lodash` u klienta, `call Lodash.chunk(xs, 2)` bez sprawdzania członka;
  czy `external` może mieć opcjonalne członki (częściowy kontrakt „to, czego
  używamy” — jak `component FileSystem` stub w `parser.hhhop`), `throws:`
  nieznane → `on error` dozwolony. Powiązane: rodzaje w §8 (`service`,
  utility, `stdlib`, `external` — tabela do przebudowy wg kryterium „model
  wywołania i źródło”), luka 5.
- [x] (2026-08-16) **Wpisane do spec: `T?` (§5.8)** — postfix na typie wszędzie
  (return, state/prop, param, pole struct — ujednolicone na `name T?`, generyki);
  semantyka „brak to nie błąd"; zakaz `| null`/`| undefined` w typach;
  mapowanie w §21.1. Diagnostyki i tooling (`parsePostfix`, przepisanie lab) —
  później. Oryginalny punkt:
  **Luka 6 z `parser.hhhop` (nullable returns)** — problem: „brak wartości” ma
  składnię tylko dla pola struktury (`wrapAsGift? bool`, §5.4); w typie
  zwracanym, `state`/`prop` i parametrze trzeba pisać unię z literałem języka
  referencyjnego (`-> MemberHeader | null`, `state phase BlinkPhase | null`,
  `-> StyleId | undefined`). Wady: (1) specyficzne dla ref-langu — take4 używa
  `null` i `undefined` z różnym znaczeniem prozą, PHP miałby tylko `null`, Rust
  `Option`; (2) niespójność z `?` (dwie pisownie tego samego konceptu zależnie od
  miejsca); (3) semantyka niesprecyzowana — `parseMember -> MemberHeader | null`
  to „nie jest nagłówkiem”, nie błąd (trzeci przypadek obok wartości i `Result`),
  wyrażony tylko prozą; (4) linter nic nie sprawdza — wołający nie dostaje
  podpowiedzi „obsłuż brak” (inaczej niż `on X` przy `throws:`/`Result`).
  Warianty: (1) **`?` po typie** wszędzie: `-> MemberHeader?`, `state phase
  BlinkPhase?`, `param x Char?`, `T?[]`, `Map<K, V?>`; w strukturze pytanie, czy
  rozróżniać `name? T` (pole może nie istnieć) od `name T?` (istnieje, może być
  puste — TS `?:` vs `| undefined`) czy jedno `?` wystarcza (w kontrakcie raczej
  tak); (2) słowo `optional T` / `T or nothing` — bez znaków specjalnych, dłużej;
  (3) zostawić unię, ale tylko `null` jako abstrakcyjne „nic” (zakaz
  `undefined`); (4) włączyć w nowy format wyniku (`-> T fails E`, `-> T or
  none`, patrz punkt o `Result`). **Rekomendacja:** wariant 1 z jednym `?`
  (postfix na typie, dozwolony na typie zwracanym, `state`/`prop`, parametrze,
  polu struktury i argumencie generyka), semantyka „może nie być wartości; nie
  jest to błąd”; `null`/`undefined` w typach = notice w strict („użyj `?`”);
  linter: `call` do `-> T?` bez obsługi braku co najwyżej info. Precedencja
  `?` do dopisania obok luki 7: `Item[]?` (tablica lub nic) vs `Item?[]`
  (tablica z dziurami) — `?` mocniej niż `|`, słabiej niż `[]`? Po decyzji:
  §5.4 → nowy §5.x „optional values”, `TypeExpressionParser.parsePostfix`
  (`?` obok `[]`), `TypeNodeKind.optional` w `ast.hhhop`, linter, tree-sitter,
  przepisanie `| null` w `lab/hhhop/parser.hhhop` i take4, fixtures.
- [ ] **(2026-08-16: w dużej mierze skonsumowana przez `on fail`** — `Result`
  zniknął z nagłówków, `|` po `on fail` jednoznaczne; zostaje przypadek typu
  funkcyjnego w polu/stanie, jak niżej — rozstrzygnąć przy toolingu.)
  **Luka 7 z `parser.hhhop` (precedencja `|` vs `->`)** — problem: §5.2 (unia
  „anywhere a type name may be used”) i §4 (`fn() -> T`) nie mówią, jak się
  składają; `state dismissHandler fn() -> void | undefined` (take4:344) czyta się
  jako A: `fn() -> (void | undefined)` albo B: `(fn() -> void) | undefined` — autor
  chciał B („unset until attachDismiss”), implementacja (`PrecedenceRule`,
  rozbieżność 4) daje A: `->` bierze wszystko do końca tekstu, B wymaga nawiasów.
  Oba czytania to poprawne typy, więc nikt nie zgłosi pomyłki. Trzecia rola `->`
  — nagłówek operacji (`op f(cb fn() -> void) -> bool | null`) — rozstrzygana
  składnią nagłówka (strzałka za nawiasem parametrów), ale pokazuje, że `->` ma
  dwie role. Argumenty: A jak TS/Rust (`->`/`=>` do końca; częste `fn() -> Item
  | null` działa, rzadsza unia funkcji wymaga nawiasów), koszt: „callback albo
  nic” — częste w kontraktach — wymaga nawiasów, których nikt nie postawi; B
  psuje `fn() -> Item | null`. Obserwacja: oba realne przypadki to „X albo brak”
  = luka 6; postfixowe `?` na typie funkcyjnym też wymagałoby nawiasów przy A,
  ale `?` przy **nazwie** (`state dismissHandler? fn() -> void`, jak §5.4) omija
  konflikt. **Rekomendacja:** ratyfikować A; (1) opcjonalność pola/parametru/
  state przez `?` przy nazwie, żeby najczęstszy przypadek nie potrzebował
  nawiasów; (2) linter strict: `null`/`undefined` wewnątrz typu zwracanego typu
  funkcyjnego bez nawiasów → notice „czy na pewno typ zwracany?” (łapie
  take4:344); (3) w specu parsera doprecyzować, że `parsePrimary` sprawdza `fn(`
  przed podziałem po `|` (rozbieżność 4); (4) do §5.2 jednozdaniowa reguła
  precedencji: postfiksy (`[]`, `?`) najmocniej, `|` grupuje typy, `->` w
  `fn(...) -> R` bierze `R` do końca lub do zamykającego nawiasu.
  **Decyzja właściciela (2026-08-15): przy wątpliwościach rozstrzyga TypeScript**
  — reguła A jest zgodna z TS (`() => void | undefined` = funkcja zwracająca
  `void | undefined`; unia wymaga nawiasów), więc obowiązuje; ta sama zasada
  („jak TS”) dla pozostałych wątpliwości precedencji (`?`, `[]`, generyki).
  Po decyzji: §5.2, `parser.hhhop` (`PrecedenceRule` → ratyfikowana), luka 7
  zamknięta, poprawić take4:344 na `(fn() -> void) | undefined` lub `?` przy
  nazwie, fixtures.
- [x] (2026-08-16) **Domknięta w §3.2**: w linii prozy `//` dosłowne, komentarz
  tylko poza prozą; fence chroni wszystko (reguły zawieszone). Tooling
  (`splitComment`) do wyrównania. Oryginalny punkt:
  **Luka 8 z `parser.hhhop` (`//` w prozie)** — problem: §3.2 „`//` starts a
  comment” bezwarunkowo, więc `~ see http://example.com` → `~ see http:`; to samo
  dla ścieżek `//server/share`, operatora `//` we fence, regexpa `/https?:\/\//`,
  `const BASE_URL string = 'http://…'`. Implementacja (`splitComment`) poszła
  dalej niż spec, ale nie do końca: chroni fence, cudzysłowy i regexp
  (heurystyka: `/` po białym znaku — krucha: `a / b // c`), a w prozie nadal
  tnie (`lexer.hhhop`: „known limitation”). Reguła jest już niejednorodna
  (trzy wyjątki nieopisane w specu), a najczęstszy przypadek — URL w prozie —
  nie działa. Kontekst: decyzja „`//` nie niesie treści specu” — komentarz
  w środku linii `~` jest konstrukcją o małej wartości (notatkę można dać w
  linii nad), a `//` jako **treść** prozy (URL) jest realne i częste.
  Warianty: (1) status quo specu, URL-e we fence/cudzysłowie — tanie, zaskakujące,
  niezgodne z implementacją; (2) w liniach `~` (i fence/cudzysłów/regexp) `//`
  nigdy nie jest komentarzem — komentarz tylko po kodzie; koszt: proza bez `~`
  (§3.3) jest dla lexera nieodróżnialna od kodu (`increase amount // TODO`) —
  cięcie poza `~`-liniami + rada strict `proseWithoutTilde` przy `//`;
  (3) **`//` jest komentarzem tylko na początku linii lub po białym znaku**
  (` //`) — jedna reguła dla całego pliku, `http://x` przeżywa wszędzie, ` // note`
  działa wszędzie (także w prozie), heurystyka regexpa staje się zbędna (fence
  i cudzysłów warto zostawić); koszt: `x//y` bez spacji nie jest komentarzem —
  akceptowalne; (4) jawny marker dla komentarzy w treści — nie.
  **Rekomendacja:** wariant 3 (+ ochrona fence/cudzysłowów, − heurystyka
  regexpa) — jednorodny, zgodny z „komentarz to dekoracja” (dekorację zawsze
  da się oddzielić spacją), naprawia URL-e we wszystkich rodzajach linii;
  opcjonalnie połączyć z 2 jako radą strict („komentarz w linii prozy — przenieś
  nad”). Po decyzji: §3.2 (zdanie o białym znaku i o fence/cudzysłowie),
  `lexer.hhhop` `#CommentIsDoubleSlash` do przepisania (przykład z `http:` z
  „known limitation” staje się testem pozytywnym), `lexer.mts` + testy,
  tree-sitter (regułka komentarza), luka 8 zamknięta.
- [x] (2026-08-16) **Wpisane do spec**: §11.2 — trzy formy, pojedyncze słowo w
  nawiasie = zawsze nazwa, „tylko typ” legalne tylko w typach funkcyjnych;
  uzasadnienie wielkiej litery w §5 skorygowane. Tooling (`HeaderParser`)
  do wyrównania. Oryginalny punkt:
  **Luka 10 z `parser.hhhop` (forma „tylko typ” parametru) — decyzja właściciela
  (2026-08-15): wariant 4 „zawsze słownik”** — w nagłówku `op`/`fn`/`when`/
  `constructor`/`init` **pojedyncze słowo w nawiasie to zawsze nazwa** (forma 2,
  typ ze słownika `param` §5.6); forma 3 „tylko typ” (`fn noop3(ItemAmount)`)
  znika z §11.3 — zostaje dopuszczalna tylko wewnątrz typów funkcyjnych
  (`handler fn(Item) -> void`, §4), gdzie nazwa jest opcjonalna i nie ma
  słownika. Problem, który to zamyka: formy 2 i 3 są składniowo nieodróżnialne
  (`fn f(item)` vs `fn f(Item)`), spec nie nadaje wielkości liter znaczenia,
  a implementacja (`HeaderParser.parseParameter`) używała heurystyki „wielka
  litera lub typ wbudowany = typ, mała = nazwa” + linter `undeclaredType` dla
  `nameOnly` bez `param` — czyli wymuszała konwencję nieopisaną w specu i pękała
  przy typach z małej (`type itemId string`), nazwach z wielkiej w słowniku,
  innych konwencjach języków referencyjnych. Odrzucone: (1) ratyfikacja
  heurystyki (uzależnia język od wielkości liter), (2) osobna pisownia `_ Item`
  (nowy znak), (3) = to samo co 4. Zysk: brak niejednoznaczności bez nowej
  składni, kontrakty z nazwanymi parametrami (czytelniejsze dla implementora
  i AI), prosta reguła lintera. Skutki: §11.3 (trzy formy: `name Type`, `name`,
  `name Type = default`; uwaga o typach funkcyjnych), `HeaderParser.parseParameter`
  (usunąć heurystykę: jedno słowo → `nameOnly` zawsze; `Item[]`/`Map<…>`/`fn(`
  jako jedno „słowo” bez nazwy → `malformedParameter` „parametr wymaga nazwy”),
  `ParamForm.typeOnly` w `ast.hhhop` (usunąć albo zostawić tylko dla
  `TypeNode` funkcyjnego), linter (`undeclaredType` bez wyjątku na wielką
  literę), spec Appendix A (`noop3` do usunięcia), fixtures, tree-sitter,
  luka 10 zamknięta. Powiązane: punkt o konwencji „typy z wielkiej” traci
  argument z luki 10 (zostaje czysto stylistyczny, strict).
- [x] (2026-08-16) **Wpisane do spec: wariant 3** — zasięgi komponent → plik →
  korpus (§5.6), własna przestrzeń nazw `param`, identyczne wpisy w wielu
  plikach = dozwolona redundancja, dwuznaczność = błąd na użyciu; §2 dostał
  zdanie „plik znaczący tylko dla słownika param". Tooling (resolver,
  `duplicateDeclaration`, fixtures) — później. Oryginalny punkt:
  **Luka 11 z `parser.hhhop` (zasięg słownika `param` między plikami)** —
  problem: §2 czyta cały katalog jako jedną specyfikację bez importów, §5.6 mówi
  „module-level dictionary”, ale *module* nie jest zdefiniowany (plik? katalog?
  korpus?). Nieokreślone: (1) czy słownik jest współdzielony — `lexer.hhhop`
  deklaruje `param file/text/lines`, `parser.hhhop` ich używa bez redeklaracji
  i działa tylko dlatego, że linter buduje jeden indeks nad korpusem;
  (2) redeklaracja w innym pliku — błąd / przesłanianie / scalanie; dziś linter
  daje `duplicateDeclaration` **nawet przy identycznym typie**, co przy braku
  importów nie skaluje się (dwa niezależne podprojekty w jednym drzewie: `param
  name string` vs `param name PersonName` → konflikt plików, które nic o sobie
  nie wiedzą; sprzeczne też z decyzją, że nazwy parametrów mogą się powtarzać);
  (3) `param` ma własną przestrzeń nazw (linter grupuje osobno) — sensowne,
  nieopisane. Kontekst: decyzja o `param` lokalnym w komponencie tworzy hierarchię
  komponent → ??? → korpus; środkowy szczebel (plik) to właśnie ta luka.
  Warianty: (1) jeden globalny słownik, redeklaracja = błąd (status quo) — nie
  skaluje się; (2) globalny ze scalaniem: ta sama nazwa + ten sam typ = jeden
  wpis, różny typ = błąd — łagodzi, ale nadal globalny konflikt; (3) **zasięg
  plikowy z globalnym fallbackiem**: wpis w pliku przesłania inne pliki; nazwa
  bez wpisu lokalnego szukana w korpusie — dokładnie jeden wpis → bierze,
  kilka różnych → error na **użyciu** „ambiguous param `name`; declare it in
  this file”; skala komponent → plik → korpus; (4) tylko plikowy — przewidywalny,
  ale sprzeczny z duchem §2 i wymusza powtarzanie. **Rekomendacja:** wariant 3
  + z wariantu 2: identyczne wpisy w kilku plikach (`param file FilePath`) to
  dozwolona redundancja (ani błąd, ani notice); `param` ma własną przestrzeń
  nazw (dopisać). Uwaga: to pierwsze miejsce, gdzie „plik” staje się jednostką
  znaczącą — §2 dotąd tego unikał; jeśli właściciel woli „plik bez znaczenia”,
  zostaje wariant 2. Skutki: §5.6 (zasięgi i rozwiązywanie), §2 (pierwszy konkret
  modelu katalogowego), linter (`duplicateDeclaration` dla `param` → konflikt
  typów w tym samym zasięgu = error, ten sam typ = OK, dwuznaczność między
  plikami = error na użyciu; `undeclaredType` przez resolver), `context.mts`
  (indeks `params` per plik + korpus), `ast.hhhop`/`parser.hhhop`
  (`Specification.resolveParam(name, file, component)`), `hhhop context <Klasa>`
  pokazuje używane wpisy słownika, fixtures (dwa pliki z tą samą nazwą: ten sam
  typ / różny typ / lokalne przesłonięcie), luka 11 zamknięta.
- [ ] **Luka 12 z `parser.hhhop` (diagnostyki z prywatnych helperów)** — problem:
  każda klasa parsera ma `uses: DiagnosticSink` i **19 razy** `effects: ~ may
  report …` pod helperami, bo §12.3 wymaga `effects:` albo `purity`, a append do
  sinka czysty nie jest. Szum: linia nie mówi nic ponad `uses:` + fakt, że helper
  parsuje. Głębsza przyczyna: `effects:` (§12.3 „impact on the environment” —
  obchodzi wołającego) zlepione z efektem innej klasy — wewnętrznym,
  kumulatywnym, jednorodnym, przewidzianym z definicji (sink diagnostyk, logger,
  metryki, tracer). `purity` jest binarna, nie ma „czysta poza X”; cenna
  informacja (które kody helper zgłasza) tkwi w prozie. Warianty: (1) named
  `reports` — domenowe, nie pomoże loggerowi; (2) `guarantees purity except
  DiagnosticSink` — ogólne, ale nowa składnia nagłówka sekcji; (3) **klasowe
  `effects:`** — domyślne efekty każdej operacji, dziedziczone; `purity` na
  operacji nadpisuje; (4) komponent-sink „przezroczysty dla czystości” (`sink
  DiagnosticSink` / etykieta) — elegancko, ale definicja czystości „z dziurą”
  w cudzym pliku, sprzeczne z „kontrakt na wierzchu”. **Decyzja właściciela
  (2026-08-15): `guarantees semi-purity`** (obok `purity`; ewentualnie
  `strict-purity` jako alias ścisłej) — nowy wpis w katalogu named guarantees,
  zero nowej składni (myślnik w nazwie do dopuszczenia w `parseSectionHeader`).
  Interpretacja jest jasna i **nie wymaga nazywania, czego dotyczy**: biznesowo
  operacja jest czysta (żadnego efektu, który obchodzi wołającego lub domenę),
  technicznie coś może się zdarzyć — zapis do loga, raport do sinka diagnostyk,
  metryka. Na tym poziomie abstrakcji „poza czym” nie jest istotne; jeśli autor
  chce, dopisze prozą (`guarantees semi-purity: ~ reports to DiagnosticSink`).
  Konsekwencje: `semi-purity` spełnia regułę §12.3 tak jak `purity` (operacja
  z `semi-purity` nie potrzebuje `effects:`); **`semi-purity` + `effects:` w jednej
  operacji jest legalne** (właściciel, 2026-08-15) — `effects:` opisuje wtedy
  te techniczne efekty (np. `~ writes to the audit log`), a `semi-purity` mówi,
  że biznesowo nic się nie zmienia; `purity` + `semi-purity` razem — error
  (sprzeczne); `purity` + `effects:` — error jak dotąd. Linter nie sprawdza, do czego helper pisze — to świadomie
  deklaracja intencji, nie mechanika. Odrzucone/odłożone: klasowe `effects:`
  (wariant 3) i `purity except X` (wariant 2) — niepotrzebne, skoro semi-purity
  wystarcza; lista kodów jako kontrakt (`reports:`) — nie deklarować, wyliczać
  w `dump`/`context` z kroków. Skutki: §12.2 (katalog: `purity`, `semi-purity`,
  `idempotency`; definicja „business-pure, technically may log/report”; myślnik
  w nazwie), §12.3 (semi-purity zwalnia z `effects:`), §18 (reguły kombinacji),
  `NamedGuarantee` w `ast.hhhop`, linter (`purityVsEffects` rozszerzone),
  przepisanie 19 linii `effects: ~ may report …` w `parser.hhhop` na
  `guarantees semi-purity` (część helperów jest już `purity` — sprawdzić, czy
  słusznie), take4 (operacje z logowaniem), fixtures, luka 12 zamknięta.
- [x] (2026-08-16) **Wpisane do spec: §12.11 `logs:`** — proza, poziom op
  i komponentowy, pusta sekcja = „musi być zalogowane"; `logs:`+`purity` =
  sprzeczność, naturalna para z `semi-purity` (też wpisana: §12.2/§12.3/§18).
  Obniżanie severity reguły §12.3 przy `logs:` — czeka na poziomy raportowania.
  Oryginalny punkt:
  **Nowy feature: sekcja `logs:`** (właściciel, 2026-08-15) — opisuje **biznesowe
  wymogi logowania** operacji: co ma zostać zalogowane, kiedy (sukces/porażka/
  próba), na jakim poziomie, jakie pola (np. `~ on success: info, userId and
  cartId`, `~ on TooMuch: warning with requested amount`); to kontrakt dla
  implementora i audytu, nie opis mechaniki loggera. **Brak `effects:` obniża
  o 1 poziom severity** — rozumiem: reguła §12.3 „operacja bez `effects:` i bez
  `purity`” zgłaszana jest o jeden poziom niżej (np. warning → notice), gdy
  operacja ma `logs:` — bo autor jawnie pomyślał o efektach ubocznych, tylko
  technicznych; jeśli chodziło o coś innego (np. `logs:` bez `effects:` = własna
  diagnostyka), poprawić. Do ustalenia: słownik `logs:` (proza? fraza formalna
  `log <level>: <text>` / `on <X> -> log <level> …` na wzór `on`?), relacja do
  `semi-purity` (`logs:` + `semi-purity` naturalne — logowanie jest efektem
  technicznym; `logs:` + `purity` → error), sekcja klasowa `logs:` („każda op
  loguje wejście”) — analogia do klasowych sekcji, `hhhop context` pokazuje
  wymogi logowania implementorowi, linter: `logs:` wspominające błąd spoza
  `throws:`/`Result` → notice. Skutki: §12 (nowa sekcja 12.x), `SectionKind.logs`
  w `ast.hhhop`, `parseSectionHeader`/`parseSectionBody`, §18 (obniżenie
  severity), linter, tree-sitter, fixtures. Zależne od punktu o poziomach
  raportowania (obniżenie „o 1” wymaga zdefiniowanej skali).
  **Pusta sekcja `logs:` jest dozwolona** (właściciel, 2026-08-15) i znaczy:
  „wykonanie tej operacji MUSI zostać zapisane w logu” — kształt i formę wpisu
  wybiera implementacja. To wyjątek od reguły „pusta sekcja to szum” (patrz
  `emptyLifecycleMember` — pusty `constructor`/`destructor` = warning): tu sama
  obecność jest nośna, jak `init()` bez treści (§10). Skutki: §12.x („`logs:`
  with no body: the execution must be logged; the implementation chooses what
  and how”), linter — `logs:` bez treści **nie** jest diagnostyką (dopisać do
  reguły o pustych sekcjach, jeśli powstanie ogólna), `hhhop context` pokazuje
  „must be logged” przy operacji, `dump` — sekcja z zerem linii, nie brak sekcji.
- [ ] Przejrzeć `ast.hhhop`/`parser.hhhop` pod kątem luki 14: które wyniki są kopią,
  a które żywym widokiem (`Document.lines`, `DiagnosticSink.drain()`) — po decyzji
  o `-> view T` (patrz niżej) oznaczyć składnią zamiast prozą.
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
- [ ] **(Odłożone na czas nieoznaczony — decyzja właściciela 2026-08-16.)**
  **Review markers (`>:` `>+` `>-` `>~` `>?` `>!`)** — tryb recenzji inline:
  recenzent duplikuje linię pod oryginałem z prefiksem i edytuje; tooling robi
  diff AST obu linii, stosuje mechaniczne (rename/retype/parametry z propagacją
  po całym katalogu), resztę oznacza `>!` dla AI/autora. Decyzje z sesji
  2026-08-15 spisane w `spec/hhhop-review.md` (Draft 0, do przeglądu; wszystkie
  pytania z rundy rozstrzygnięte, nowe z implementacji wracają tutaj). Po
  akceptacji: parser (nowy rodzaj linii), linter (dwa widoki), `hhhop apply` /
  `--dry-run` / `hhhop review`, ewentualnie odsyłacz w spec v1 §19.
- [x] (2026-08-16) **Zrealizowane szerzej niż planowano**: rodzina placeholderów
  w §3.6 — `TBD` / `IMPL` / `IDC` / `IDK` / `PICK` / `REF` / `NT`, wszystkie
  (poza `NT`) pozycyjne i mogące zastąpić dowolny element; project phase w §22.
  Oryginalny punkt: **Decyzja właściciela (2026-08-15): drugi marker obok `TBD` — decyzja należy
  do implementującego** (robocza nazwa `IMPL`). Potrzeba: autor nie chce
  rozstrzygać szczegółu, który nie ma znaczenia dla kontraktu (np. kształt
  struktury danych użytkownika), ale nie jest to „jeszcze nieustalone” jak przy
  `TBD` — spec jest w tym miejscu **kompletny**, decyzja jest świadomie
  delegowana. Trzy wymagania właściciela:
  (1) semantyka jak `TBD` pozycyjnie (typ zwracany, typ pola/parametru, typ
  bazowy `type X`, wartość domyślna po `=`, `on error -> …`, proza) i tak samo
  nigdy nie jest diagnostyką;
  (2) marker **może nieść tag**; każde wystąpienie z tym samym tagiem to **ta
  sama decyzja** (jeden wybór, wiele miejsc: `op load(id UserId) -> IMPL.UserData`
  i `op save(data IMPL.UserData) -> void` → jeden typ). Bez tagu — każde
  wystąpienie jest niezależną decyzją. Zasięg tagu = cała specyfikacja (katalog,
  §2), jak nazw typów;
  (3) **praca implementującego musi być kompletna** — marker deleguje wybór, nie
  pracę: jeśli implementujący wybierze typ, którego spec nie deklaruje, sam go w
  całości definiuje (pola, walidacja, konstrukcja); `on error -> IMPL` znaczy
  „obsłuż błąd po swojemu”, nie „możesz zostawić dziurę”; wybór musi spełniać
  wszystkie kontrakty wokół (`requires:`/`guarantees:`/proza odwołujące się do
  tego miejsca).
  Propozycja składni: słowo `IMPL` (nawiązanie do „implementation-defined” ze
  standardu C/C++: implementacja wybiera **i dokumentuje** wybór — dokładnie ta
  semantyka), tag po kropce: `IMPL.UserData` (`[A-Za-z_][A-Za-z0-9_]*`,
  konwencja PascalCase). Kropka czyta się jednakowo we wszystkich pozycjach
  (`-> IMPL.UserData`, `retries integer = IMPL.RetryCount`, `on error ->
  IMPL.ErrorPolicy`, `~ ordering of results is IMPL.Ordering`) i ma dobry model
  mentalny dla czytelnika TS: „element `UserData` z przestrzeni `IMPL`, czyli
  dostarczany przez implementację”. Odrzucone: `IMPL#UserData` — `#` to etykieta
  linii (§3.5), lexer zbiera `#Name` z całej linii, więc dwa markery w jednej
  linii tracą przypisanie, a tagi wchodzą w przestrzeń nazw etykiet;
  `IMPL<UserData>` — parsuje się bez zmian w `TypeExpressionParser`, ale
  w pozycji wartości (`= IMPL<RetryCount>`) czyta się jak generyk; `IMPL(Tag)` —
  czyta się jak wywołanie. Alternatywne słowa: `DEV`, `YOURS`, `OPEN` — słabsze
  (mniej oczywiste / `OPEN` sugeruje nierozstrzygnięte = `TBD`).
  Różnica `TBD` vs `IMPL` do zapisania w specu wprost: `TBD` = dług autora (spec
  niekompletny, autor coś jeszcze winien), `IMPL` = spec kompletny, decyzja
  przekazana; spec z samymi `IMPL` i zerem `TBD` jest gotowy do implementacji.
  Ograniczenia decyzji autor pisze prozą obok (istniejące `~`, `requires:`,
  `guarantees:`) — bez nowej konstrukcji na „opis tagu”; do rozważenia później,
  czy potrzebna deklaracja tagu (`impl UserData` + proza z wymaganiami) — dziś
  nie. Zapis decyzji implementującego **nie** wraca do specu (spec należy do
  autora; autor może później „awansować” decyzję, zastępując `IMPL` konkretem —
  to zwykła zmiana specu, ewentualnie przez review markers). Skutki:
  (a) spec §3.7 obok §3.6 (+ różnica względem `TBD`, zasada kompletności, tag),
  §18 „tooling metadata”: inwentarz `IMPL` **osobno** od inwentarza `TBD`,
  grupowany po tagu (nietagowane osobno, po jednym) — to gotowa checklista
  decyzji dla implementującego, którą powinien odhaczyć/udokumentować;
  (b) `tooling/hhhop-cli`: `TypeExpressionParser.parse` — kind `impl` z polem
  `tag?` (jak `tbd`), `HeaderParser` lista wbudowanych, `parseParameter`/pola
  (default `IMPL`/`IMPL.X` verbatim, klasyfikacja jak `TBD`), `steps` — akcja
  `on error -> IMPL[.X]`, `report`/`format` — sekcja „IMPL inventory (N tags,
  M untagged)”, komunikaty w rodzaju „use TBD if unknown” → „use TBD if unknown,
  IMPL if the implementer decides”; linter: nowa reguła (strict, notice) — jeden
  tag użyty w różnych rodzajach pozycji (typ vs wartość vs `on error`) to
  prawdopodobnie pomyłka (jedna decyzja nie może być naraz typem i polityką
  błędu); proza nie liczy się do sprawdzenia; tag użyty raz — bez diagnostyki
  (nazwa i tak przydaje się w inwentarzu i w notatce implementującego);
  (c) `tooling/tree-sitter-hhhop`: `builtin_constant` + `IMPL` z opcjonalnym
  `.Tag` (osobny token, żeby highlight tagu był możliwy); (d) `lab/`: `ast.hhhop`
  (kind `impl`, tag), `parser.hhhop` (obok linii o `TBD`), przejrzeć istniejące
  `TBD` — kandydat na `IMPL`: take4 `op writeText(text string, options TBD) ->
  TBD` (kształt opcji jest do decyzji implementującego, nie autora), pozostałe
  `TBD` w take4 to raczej luka języka (domyślne wartości-wyrażenia) niż
  delegacja; (e) `spec/hhhop-review.md` — bez zmian (recenzent może `>:` na
  linii z `IMPL` jak na każdej innej). Otwarte: ostateczna nazwa słowa
  (`IMPL`?), separator tagu (kropka?), czy `IMPL` na poziomie całej sekcji
  (`steps: IMPL`) ma sens — raczej nie, bo brak `steps:` już to znaczy.
- [x] (2026-08-16) **Wpisane do spec (§3.6)**: preferencja deklaracji nad
  inline (`type X IMPL`, `const R integer = IMPL`), nominalność
  i nieprzezroczystość, przeniesienie restrykcji §8.1 na decyzję, unie
  z placeholderem, otwarty `struct` (placeholder jako ostatnia linia pól).
  Zostaje obserwacja (a): „zdefiniowane gdzie indziej" — trzecie znaczenie
  (ani TBD, ani IMPL) — rozważyć przy `external`. Inwentarz/`report` —
  tooling, później. Oryginalny punkt:
  **Case study właściciela (2026-08-15) do `IMPL`: typ deklarowany jako `IMPL`** —
  `type UserData IMPL`: kształtu nie ma, ale nazwą można się już posługiwać
  wszędzie tam, gdzie wolno użyć typu (`op load(id UserId) -> UserData`,
  `op save(data UserData) -> void`, pole `user UserData` w `struct Session`).
  Uzupełnia punkt wyżej i **przesuwa akcent**: gdy delegowana decyzja jest
  typem, jej nazwą powinna być zwykła deklaracja `type X IMPL`, nie tag inline
  `IMPL.X` — deklaracja daje nazwę w przestrzeni typów specu (referencje
  przechodzą przez `referenced type not declared`, §5), jedno miejsce na
  wymagania wobec kształtu i naturalny punkt w inwentarzu. Analogicznie dla
  wartości: `const RETRIES integer = IMPL` (§5.5) zamiast `= IMPL.RetryCount`
  w kilku parametrach. Zasada do zapisania w §3.7: „jeśli język ma deklarację
  dla rodzaju decyzji (typ → `type`, wartość → `const`), nazwij decyzję
  deklaracją; tag inline zostaje dla pozycji bez deklaracji (`on error ->
  IMPL.Retry`, proza) i jednorazówek”. Wniosek uboczny: tag jest fallbackiem,
  nie głównym mechanizmem — zostawić (tani, potrzebny dla polityk błędów), ale
  spec ma pokazywać najpierw formę deklaracyjną. Doprecyzowania:
  (1) `type X IMPL` jest **nominalny i nieprzezroczysty**: spec nie zna
  składowych, więc nie może ich adresować formalnie (`data.id` w `steps:` to
  proza, jak dziś §13); dwa typy `type A IMPL` / `type B IMPL` to dwie osobne
  decyzje, nawet gdyby implementujący wybrał ten sam kształt;
  (2) wymagania wobec kształtu autor pisze **w liniach ograniczeń pod deklaracją**
  (§5.1 — dziś `minLen`/`max`; dla `IMPL` proza `~ carries a stable id usable
  as Map key`, `~ JSON-serializable`), plus zwykłe kontrakty operacji, które
  typ przyjmują/zwracają — implementujący musi je wszystkie spełnić (zasada
  kompletności z punktu wyżej);
  (3) `api` (§8.1, „proste typy”): parametr/wynik typu `type X IMPL` w `api op`
  nie jest błędem (jak `TBD` w `rulesContracts.isPrimitiveLike`), ale
  ograniczenie **przechodzi na decyzję** — wybrany kształt musi być
  serializowalny/prosty; inwentarz `IMPL` powinien to oznaczyć przy typie
  („used by api op X — §8.1 applies”);
  (4) inwentarz w `report`: dla `type X IMPL` jeden wpis z deklaracją + lista
  miejsc użycia (promień rażenia decyzji), dla tagów inline — grupowanie po tagu
  jak w punkcie wyżej;
  (5) `type X IMPL` w bazie typu parsuje się bez zmian (`type <Name> <base>`,
  `TypeExpressionParser` — kind `impl` obok `tbd`); `deferred`/unie z `IMPL`
  (`type R IMPL | null`) — dopuścić jak dla każdego typu, znaczenie: „część
  kształtu delegowana”.
  Obserwacje z tej okazji: (a) take4 `type WindowBorder TBD // defined by the
  Window spec, out of scope here` to **trzecie** znaczenie, nie `TBD` (autor
  nic nie jest winien) i nie `IMPL` (implementujący nie decyduje — decyduje inny
  spec): „zdefiniowane gdzie indziej / zewnętrznie” — łączy się z pomysłem
  komponentu `external` (punkt wyżej w Todo); rozważyć trzeci marker lub
  `external type WindowBorder`, żeby `TBD` przestało być workiem na wszystko;
  (b) następny naturalny case: **struktura częściowo znana** — autor wie, że
  `UserData` ma mieć `id UserId`, resztę deleguje: `struct UserData` z polami +
  linia `IMPL` na końcu („dalsze pola implementation-defined”, struct otwarty);
  dziś nie do wyrażenia; zapisać jako pomysł, decyzja po praktyce.
- [ ] **`hhhop compile` — kompilat specu produktu do jednego dokumentu-promptu**
  (właściciel, 2026-08-16). Docelowy workflow: autor pisze spec produktu w hhhop;
  przed przekazaniem AI-implementatorowi spec jest „kompilowana” do **jednego
  kompletnego dokumentu** (Markdown), w oparciu o spec języka — AI dostaje tylko
  kompilat, bez osobnej specyfikacji hhhop. Ustalenia z sesji: (1) **kompilacja
  w 100% deterministyczna (tooling, bez LLM)** — żadna treść normatywna nie
  przechodzi przez LLM w drodze do implementatora; ewentualna warstwa LLM
  (streszczenie, narracja) tylko nienormatywna, wyraźnie oznaczona — a pewnie
  zbędna, bo implementator sam jest LLM-em; (2) zawartość kompilatu:
  **preambuła on-demand** (objaśnienia tylko konstrukcji użytych w dokumencie,
  szablony z `spec/hhhop-spec-v1-ai.md`), słownik `param` rozwinięty w miejscu
  użycia, proza autora **verbatim** (bez parafrazy), moc wiążąca wprost
  (MUST/SHOULD zamiast nazw sekcji), sekcje **derived** oddzielone i oznaczone
  (graf `call`, efektywne `throws:`/`emits:`/`uses:`, inwentarz TBD/placeholderów,
  spójność deklaracji z krokami) — rozwiązuje konflikt z punktu „DUŻE: wymogi
  duplikacji” (autor pisze raz/DRY, implementator czyta redundantnie), załączniki
  źródłowe wklejone ze statusem (normatywny/przykład); (3) **bramka jakości**:
  kompilacja odmawia przy diagnostykach error, warningi/TBD wypisane w nagłówku
  kompilatu; (4) kompilat jest artefaktem pochodnym (źródłem prawdy plik .hhhop),
  powtarzalnym i diffowalnym — można wersjonować obok specu; (5) **zasada
  projektowa**: miejsce, którego nie da się skompilować mechanicznie, to sygnał
  luki w języku (kandydat na konstrukcję albo decyzja „zostaje prozą verbatim”) —
  warunki konieczne już zdecydowane: treść kontraktu w prozie, nie w `//`
  (decyzja o komentarzach); formalne frazy dla częstych wzorców (`iterate`,
  warianty `return`); (6) przećwiczone na `class Lexer` (`lexer.hhhop`) — jedyne
  miejsca osądu: treść w komentarzach (usuwalne po decyzji o `//`), pętla-jako-
  -proza (usuwalne po `iterate`), wiązanie `requires` z parametrem przez
  identifier capture (bezpieczniej nie scalać). Skutki: nowa komenda w
  `hhhop-cli` (`compile`, albo rozwinięcie `context`), relacja do
  `dump`/`report`/`context` do ustalenia, aktualizacja `spec/hhhop-spec-v1-ai.md`
  jako źródła szablonów preambuły, §22 (workflow) o krok kompilacji.
- [x] (2026-08-20) **Wpisane do spec: §12.12 `visibility:` (sekcja
  komponentowa)** — wartości `public`/`internal`, default internal
  (bezpieczny kierunek błędu); `api`/`app` publiczne z natury (`internal`
  na nich = błąd); powierzchnia domyka się tranzytywnie po
  typach/errorach/eventach; sekcja (nie słowo w nagłówku) dla
  rozszerzalności. Tooling — później. Oryginalny punkt:
  **Widoczność komponentu: private/internal vs public (feedback
  early-adoptera, 2026-08-18)** — nie da się oznaczyć komponentu jako
  „prywatnego"/internal; przy budowaniu publicznych nagłówków heurystyka
  „publiczny = każdy komponent z `op`" bywa fałszywa (komponent wewnętrzny
  produktu też ma `op`-y dla innych komponentów tego samego produktu).
  Do zaprojektowania: marker widoczności na poziomie komponentu (modyfikator
  w nagłówku? etykieta §3.5? sekcja?), relacja do intencji `op`/`fn` (§11.1 —
  tam widoczność członka, tu komponentu) i tabeli rodzajów §8 (B.3 — kryterium
  „model wywołania"). Konsument: kompilacja do publicznych nagłówków (punkt
  `hhhop compile` wyżej i punkt o selekcji nagłówków niżej), `report`/`context`.
- [ ] (Adnotacja 2026-08-20: kryterium selekcji rozstrzygnięte — §12.12
  `visibility: public` + `api`/`app` + domknięcie tranzytywne; zostaje
  czysty tooling.)
  **Kompilacja do publicznych nagłówków (feedback early-adoptera,
  2026-08-18)** — drugi wariant kompilatu obok `hhhop compile` (tamten: pełny
  dokument dla implementatora; ten: publiczna powierzchnia dla
  klienta/integratora): tylko `api` i komponenty publiczne — kryterium
  „publiczny" z punktu o widoczności wyżej (do tego czasu heurystyka „ma
  `op`", zgłoszona jako zawodna); selekcja informacji per członek — nagłówki
  plus wybrane sekcje (`requires:`, `guarantees:`, `throws:`, …; które
  dokładnie i czy konfigurowalne — do ustalenia). Skutki: nowa komenda albo
  flaga (`hhhop compile --public`? rozwinięcie `context`?), zależność od
  markera widoczności.
- [x] (2026-08-20) **Wpisane do spec: §12.14 `stage:` (`planned`) + krok
  akceptacji w §22** — element planned w pełni wyspecyfikowany, ale
  jeszcze nie wiąże (§20); akceptacja = usunięcie sekcji;
  planned+deprecated = contradiction; typy ciągnięte przez planowany
  członek objęte jego markerem. Tooling (inwentarz w report) — później.
  Oryginalny punkt:
  **Diff wbudowany w spec: markery „planowane / zaimplementowane"
  (feedback early-adoptera, 2026-08-18)** — workflow: autor planuje zmiany
  edytując spec, nowe fragmenty poprzedza markerami diffa, żeby było widać,
  co już opisane, a jeszcze niezaimplementowane; potem krok akceptacji /
  oznaczenia „zrobione" (marker znika albo zmienia stan). To oś „status
  implementacji", komplementarna do markerów dojrzałości
  `since`/`experimental`/`stable` (punkt wyżej w Todo) — rozważyć razem.
  Kandydaci na mechanizm: etykiety §3.5 (`#Planned`?), placeholder-rodzina
  §3.6, dedykowana składnia. Skutki: §22 (workflow — krok akceptacji),
  relacja do §20.1 (additions policy patrzy na rozjazd z drugiej strony),
  tooling (`report` — inwentarz fragmentów planowanych; wiąże się z punktem
  o matchingu spec↔kod niżej).
- [ ] (2026-08-20: spec-część rozstrzygnięta — `stage: planned` §12.14
  jako „expected to be missing", symetria z §20.1 opisana w §22; zostaje
  czysty tooling.)
  **Matching spec ↔ kod źródłowy (feedback early-adoptera, 2026-08-18)** —
  narzędzie porównujące spec z implementacją w obie strony: (a) czy kod ma
  coś, czego nie ma w spec (mechaniczna weryfikacja additions policy §20.1);
  (b) czy w kodzie brakuje czegoś, co spec deklaruje (niezaimplementowane —
  łączy się z markerami „planowane/zrobione" z punktu wyżej). Otwarte: zakres
  porównania (nagłówki komponentów/członków po nazwach? sygnatury? sekcje
  kontraktu niesprawdzalne mechanicznie), jak czytać kod docelowy (parser
  per język? `.d.ts`/refleksja? LLM poza rdzeniem — patrz zasada „kompilacja
  bez LLM" w punkcie `hhhop compile`), format raportu rozjazdu. Skutki:
  nowa komenda `hhhop-cli` (osobna od `report`?), §20.1/§22 ewentualnie
  wzmianka o narzędziu.
- [ ] **Zachęta do 1–2 zdań opisu dla `op`/`fn`/`hlpr` (feedback
  early-adoptera, 2026-08-18)** — analogia do opisu komponentu (§8 ma już
  „at most four sentences"; punkt o prozie komponentu wyżej): spec ma
  zachęcać, by operacja miała krótki opis prozą (1–2 zdania) pod nagłówkiem.
  Do zrobienia: zdanie zalecenia w §11.1 (albo przy §12 — przed sekcjami
  kontraktu); sprawdzić, jak parser/`ast.hhhop` klasyfikuje prozę pod
  nagłówkiem członka (pole opisu jak `description` komponentu vs zwykły
  element ciała); linter: rada info/strict „operacja bez opisu" — spójnie
  z „komponent bez opisu"; `dump`/`context`/kompilat pokazują opis przy
  nagłówku.
- [ ] **Zalecenie stylu: `throws:`/`emits:` (itp.) jako onelinery (feedback
  early-adoptera, 2026-08-18)** — forma jednolinijkowa sekcji jest już
  usankcjonowana jako reguła ogólna §12 (punkt w Zrobione, 2026-08-16);
  feedback dodaje zachętę stylistyczną: krótkie sekcje wyliczeniowe
  (`throws:`, `emits:`, `uses:`, …) pisać jako oneliner, choć multiline
  pozostaje formalnie poprawne. W notatce także „odpuszczenie: dla
  onelinerów" — sens do doprecyzowania z autorem (odpuszczenie dwukropka?
  jakiejś diagnostyki?). Do zrobienia: zdanie zalecenia w §12, rada
  lintera/formattera (strict/format: sekcja wyliczeniowa mieszcząca się
  w jednej linii → oneliner) — spina się z odroczonym „formatter/strict"
  z reguły ogólnej §12.
- [x] (2026-08-20) **Wpisane do spec: §12.13 `params:`** — sekcja pod
  operacją; wpisy adresują parametry po nazwie (nieznana nazwa = błąd),
  niosą prozę końcową i/lub wcięte constraint lines §5.1; typ zostaje
  w nagłówku/słowniku; działa dla wszystkich form, także inline.
  Tooling — później. Oryginalny punkt:
  **Formalny sposób na szczegóły parametru (feedback early-adoptera,
  2026-08-18)** — brakuje miejsca na doprecyzowanie parametru konkretnej
  operacji: słownik `param` (§5.6) działa per nazwa w zasięgu
  pliku/komponentu (nie per użycie), a w nagłówku (§11.2) nie ma gdzie
  zmieścić prozy/ograniczeń — pokrewny bug-cli „typ zjada linię, proza za
  typem niemożliwa" (punkt niżej). Kandydaci: sekcja pod operacją (wiersze
  `<name> ~ proza`), proza inline w nagłówku po parametrze (wymaga
  rozstrzygnięcia granicy typu), wpis `param` lokalny dla operacji
  (eskalacja decyzji o `param` w komponencie — punkt wyżej w Todo).
  Skutki po decyzji: §5.6/§11.2, `HeaderParser`, `ast.hhhop`, linter,
  fixtures.
- [x] (2026-08-20) **Wpisane do spec (§3.3): trailing `~ proza` tam, gdzie
  typ kończy linię** (pole struct, `state`/`prop`, wpis `param`, typ
  zwracany lub zamykający nawias); `~` kończy wyrażenie typu; w nawiasach
  nagłówka nadal nielegalna — szczegóły parametru w §12.13 `params:`.
  Tooling — później. Oryginalny punkt:
  **Proza końcowa za typem w nagłówkach i polach (feedback
  early-adoptera, 2026-08-17; zgłoszone jako bug-cli, reklasyfikowane)** —
  parser traktuje wszystko do końca linii jako typ, więc `~ proza` za typem
  (parametru, pola struct, typu zwracanego) jest niemożliwa. Zgodne ze spec:
  §3.3 dopuszcza prozę inline tylko w pozycji warunku (§13) i w default
  (`= ~ …`, §11.2) — czyli to luka języka, nie bug narzędzia. Do decyzji:
  dopuścić końcowe `~ proza` w liniach nagłówków/pól (`~` kończy wyrażenie
  typu — sprawdzić kolizje: proza zawierająca `~`? default z prozą + proza
  końcowa?) — najprostszy kandydat na „szczegóły parametru inline" (punkt
  wyżej, rozstrzygać razem); albo odrzucić i odesłać do sekcji/słownika
  `param`. Skutki po decyzji: §3.3/§5.4/§11.2, `TypeExpressionParser`/
  `HeaderParser`, `ast.hhhop` (pole na prozę), tree-sitter, fixtures.
- [ ] **`date` w typach wspólnych (feedback early-adoptera, 2026-08-17,
  pomysł)** — rozszerzyć listę „Common types" w §4 (`bool`, `integer`,
  `float`, `string`, …) o typ daty/czasu, dostępny niezależnie od
  `reference lang`. Do rozstrzygnięcia: nazwa i zakres (`date` — sama data?
  data+czas? osobne `datetime`/`timestamp`?), semantyka względem języka
  docelowego (TS ma `Date` — mapowanie w kompilacie?), relacja do
  `string format iso8601` z katalogu ograniczeń §5.1 (kiedy typ, kiedy
  ograniczenie). Skutki po decyzji: §4, linter (`undeclaredType` zna nowy
  typ wbudowany), tree-sitter, fixtures.
- [ ] **Konwencja plików `types`/`errors` + auto-move (feedback
  early-adoptera, 2026-08-17)** — zalecane domyślne nazwy plików na
  deklaracje `type`/`struct`/`enum` i na `error` (np. `types.hhhop`,
  `errors.hhhop`); semantycznie nic się nie zmienia (§2 — korpus czytany
  w całości), to konwencja ergonomiczna + komenda toolingu przenosząca
  deklaracje do plików konwencyjnych (auto-move). Uwagi: przenosiny muszą
  respektować trzy plikowe wyjątki §2 (`param` rozwiązywany per plik,
  `ref`, `additions:` per plik — zmiana pliku może zmienić zasięg) i być
  bezstratne (komentarze/proza/kolejność). Do rozstrzygnięcia: nazwy
  konwencyjne, czy spec je zaleca (§2? §22?) czy to tylko tooling,
  komenda (`hhhop fmt --organize`? osobna), zachowanie przy konflikcie
  nazw plików. 
  Potwierdzenie z praktyki: liber cz. 4 (2026-08-17) — spec silnika
  naturalnie dzieli się na typy/errory/messaging/api/core/storage/
  relacje/queries; jeden plik ~590 linii był na granicy czytelności,
  model whole-directory (§2) sprawdziłby się dobrze.
- [x] (2026-08-20) **Wpisane do spec (§2 „The main file" + zdanie w §4)** —
  wyznaczanie przez treść: plik z dyrektywami ogólnokorpusowymi; dwa
  takie pliki = błąd; duplikat identyczny = redundancja, różny =
  contradiction; korpus bez dyrektyw nie ma pliku głównego (defaulty);
  nazwa `main.hhhop` jako zalecenie, nie reguła; `additions:` jawnie
  nie-dyrektywa. Przyszli lokatorzy (dyrektywa nazw konwencyjnych,
  `profile:` gdy wróci) mają adres. Tooling — później. Oryginalny punkt:
  **Plik główny korpusu (właściciel, 2026-08-19)** — jeden plik korpusu
  jest z definicji plikiem głównym; w nim mieszkają dyrektywy
  ogólnokorpusowe: `reference lang` (§4 — spec dziś nie mówi, gdzie
  dyrektywa może stać ani co przy konflikcie między plikami), definicje
  nazw plików konwencyjnych na errory/typy (punkt wyżej), w przyszłości
  ewentualne kolejne dyrektywy (zarezerwowany `import`?). Do
  rozstrzygnięcia: jak plik główny jest wyznaczany (stała nazwa
  `main.hhhop`? obecność dyrektyw? plik z deklaracją `app` — §8 ma już
  precedens „at most one `app` per corpus"), czy dyrektywy poza plikiem
  głównym to błąd, relacja do §2 (model katalogowy „provisional").
  Skutki po decyzji: §2/§4, parser (miejsce dyrektyw), linter
  (dyrektywa poza plikiem głównym, konflikt), `report`/`context`.
- [ ] (Adnotacja 2026-08-20: definicja „nieużywany" = poza domknięciem
  powierzchni §12.12 i poza użyciami wewnętrznymi — fałszywe alarmy dla
  typów `api` rozwiązane; zostaje czysty linter.)
  **Raportowanie nieużywanych typów i errorów (feedback early-adoptera,
  2026-08-17)** — deklaracja `type`/`struct`/`enum`/`error`, do której nic
  w korpusie się nie odwołuje (pola, parametry, `throws:`/`on fail`,
  payloady eventów, …), powinna być raportowana. Rodzina „martwych
  deklaracji" — rozstrzygać razem z punktem o wyjątkach z `throws:`
  niedotykanych w całym korpusie (wyżej, poziom ≥ notice). Otwarte:
  linter (diagnostyka, poziom notice/info? strict?) czy `report`
  (inwentarz); fałszywe alarmy dla typów publicznej powierzchni `api`
  (istnieją dla klienta, w korpusie nieużywane — powiązane z markerem
  widoczności komponentu, punkt wyżej). Skutki: linter/`report`
  w `hhhop-cli`, §18.
- [x] (2026-08-20) **Wpisane do spec: `term` (§5.11); decyzja właściciela
  — teraz, mimo rekomendacji odłożenia** — formy wymienione w nagłówku po
  przecinkach, dopasowanie case-insensitive po dokładnym słowie; wiązanie
  dokumentacyjne (bez diagnostyk użycia); zasięg jak §5.6; kolizja słowa
  między termami = błąd. Tooling — później. Oryginalny punkt:
  **Dictionary: definicje słów używanych w prozie (feedback
  early-adoptera, 2026-08-17)** — glosariusz terminów domenowych: słowo
  („koszyk", „sesja", „span") zdefiniowane raz, a jego użycia w prozie
  w całym korpusie odsyłają do definicji. Różnica względem §5.7 `ref`:
  `ref` wymaga jawnego markera `REF.`/`NT.` w miejscu użycia — tu wiązanie
  po samym słowie (jak „identifier capture in prose" §13, tylko dla
  terminów zamiast identyfikatorów). Do rozstrzygnięcia: składnia
  (rozszerzenie `ref`? osobna deklaracja `term`/`dict`?), zasięg (jak
  §5.6: top-level = korpus, w komponencie = lokalny), dopasowanie
  (odmiana? wielkość liter? tylko exact match?), tooling (kompilat
  dołącza definicje użytych terminów, `context` je pokazuje, linter —
  term zdefiniowany i nieużyty → rodzina „martwych deklaracji" wyżej).
  Skutki po decyzji: nowa podsekcja §5.x, parser, `ast.hhhop`,
  tree-sitter, fixtures.
- [x] (2026-08-20) **Wpisane do spec (§9): deklarator `tool <name> <Type>`
  z modyfikatorem `managed`** — rola jawnie w linii składowej;
  kontrprzykład refaktorowy w treści („wydzielona klasa to nie tool —
  `part`/`state`"); cele w unii §8.2; tooling streszcza toole do
  nagłówków. Tooling — później. Oryginalny punkt:
  **`tool` — rola zależności: czarnoskrzynkowy wykonawca spoza dziedziny
  (feedback early-adoptera, 2026-08-17; interpretacja doprecyzowana przez
  właściciela 2026-08-19)** — składowa klasy, która realizuje zadania na
  zlecenie głównego obiektu całkowicie czarnoskrzynkowo, a zadania te nie
  leżą w dziedzinie głównej klasy; klasa używa jej instrumentalnie, bez
  rozumienia jej logiki (dobry przykład: store/baza danych).
  Przeciwieństwo: zależność realizująca operacje domenowe ściśle powiązane
  z działaniem klasy — kontrprzykład właściciela: klasa wydzielona przy
  refaktorze rozrośniętej klasy (część jej funkcji przeniesiona do nowej
  klasy i użyta przez kompozycję) to zdecydowanie NIE `tool`, choć
  technicznie wygląda identycznie. Dla składowych `tool` od razu zaznaczyć
  możliwość zarządzania ich lifecycle (główny obiekt tworzy/otwiera/
  zamyka — jak połączenie do bazy; powiązanie z §10 `init`/`deinit`
  i protokołem §12.10). Dziś `uses:`/`state` nie rozróżniają tych ról —
  a dla czytelnika-implementatora to różnica w tym, co musi zrozumieć,
  zanim tknie klasę. Do zaprojektowania: gdzie marker roli (adnotacja
  przy wpisie `uses:`? deklarator składowej `tool db MySqlStore`?),
  składnia deklaracji lifecycle, konsekwencje dla toolingu
  (`context`/kompilat: zależności `tool` streszczone do nagłówków,
  domenowe w całości; graf zależności §8.2 z wagami). Skutki po decyzji:
  §8.2/§9 lub §12.9, §10, parser, `ast.hhhop`, linter, tree-sitter,
  fixtures.
- [x] (2026-08-20) **Wpisane do spec (§9): deklarator `part <name>
  <Type>`** — domenowa część komponentu (typowo wydzielona refaktorem),
  bliźniak `tool` na osi charakteru; re-ekspozycja operacji przez
  delegaty §11.5; unia §8.2. Tooling — później. Oryginalny punkt:
  **Oznaczanie kompozycji (feedback early-adoptera, 2026-08-17)** —
  jak opisać relację „komponent A posiada / jest zbudowany z B" (has-a):
  dziś `uses:` wyraża zależność wywołań, `state b B` pole — bez semantyki
  kompozycji (własność cyklu życia, wyłączność) dla toolingu i czytelnika.
  Do rozważenia: sekcja (`composed of:`?), adnotacja przy `state`/`uses:`,
  albo decyzja „proza wystarczy". Osobno od roli `tool` (punkt wyżej —
  rozdzielone decyzją właściciela 2026-08-19); oba tematy dotykają grafu
  zależności §8.2. Skutki po decyzji: §8.2/§9, parser, `ast.hhhop`,
  linter, fixtures.
- [x] (2026-08-20) **Wpisane do spec: modyfikator `supplied` (§9)** —
  niezależny od mechanizmu wiringu (korekta właściciela: DI nie tylko
  przez konstruktor — setter/kontener też); `supplied`+`managed` = błąd;
  `init`-parametr ⇒ supplied implicite (§10); typy supplied w domknięciu
  powierzchni §12.12; mechanizm wiringu nigdy nie jest kontraktem (§21).
  Tooling — później. Oryginalny punkt:
  **Dependency injection — czy i jak wyrażać w spec (feedback
  early-adoptera, 2026-08-17)** — `uses:` (§8.2) mówi, że komponent
  zależy, ale nie skąd zależność przychodzi (parametr `init` §10?
  kontener? fabryka? współdzielony singleton); `service` w §8 wspomina
  DI tylko mimochodem („wired via DI"). Do rozstrzygnięcia pytanie
  zasadnicze: czy sposób dostarczenia zależności to treść kontraktu
  (składnia/konwencja w spec — np. zalecenie „zależności z `uses:`
  przychodzą przez `init`"), czy decyzja implementatora (§21, profil
  default) — a spec co najwyżej proza. Uwaga właściciela (2026-08-19):
  określenie, że coś pochodzi z DI, jest ważną informacją dla
  użytkownika komponentu — to argument za jawnym oznaczeniem w spec,
  nie tylko w §21. Rozważać razem z rolą `tool` i kompozycją (dwa punkty
  wyżej — wspólna oś: charakter i pochodzenie zależności). Skutki po
  decyzji: §8.2/§10/§21, ewentualnie linter (spójność `uses:` ↔
  parametry `init`).
- [ ] **Reguły kolizji nazw §9.2 vs wzorzec fluent accessors (feedback
  early-adoptera, 2026-08-16; zgłoszone jako bug-cli, reklasyfikowane —
  linter wiernie egzekwuje spec)** — fluent API w stylu commandera
  (`op name(name string) -> Self` obok stanu/prop `name`) masowo łamie
  twarde błędy §9.2 (`memberNamedLikeProperty`,
  `parameterNamedLikeMember`); przypadek: `lab/commander-hhhop/
  command.hhhop` (sekcja „configuration toggles (fluent)", ~linia 276).
  Do wzorca należy też druga częsta konwencja: przeciążenie akcesorowe —
  `op name()` zwraca wartość, a `name(5)` ją ustawia; jedno imię, dwie
  arności, czyli przeciążenie `op`, formalnie zakazane (§11.3). Do
  decyzji: (a) to treść lab — commander przepisać bez kolizji (akcesory
  `get()`/`set()`? inne nazwy stanu wewnętrznego); (b) reguły do
  złagodzenia — np. kolizja/przeciążenie legalne, gdy metoda zwraca
  `Self` lub realizuje parę getter/setter, albo obniżenie z error do
  warning; (c) sankcja przez `pattern` (§8) — wzorzec projektowy jawnie
  zawiesza reguły dla komponentów, które go `follows`. Skutki po
  decyzji: §9.2/§11.3, linter (obie reguły + zakaz przeciążeń),
  fixtures, ewentualnie przepisanie lab/commander-hhhop.
- [x] (2026-08-19) **Wpisane do spec: §11.5 „Delegation: `delegates`"** —
  delegat jako jawny członek z gołym nagłówkiem (`op search delegates
  SearchEngine.search`, jak override §15.2); sygnatura i kontrakt z celu,
  delta pod spodem tylko dodaje (`throws:`/`on fail`/proza); nazwa lokalna
  może się różnić; bez `via` — droga do celu to §21/proza; cele delegacji
  w sumie zależności §8.2; delegat na `api` musi sam spełniać §8.1.
  Potwierdzenie zapotrzebowania: drugi niezależny zgłaszający (prime,
  2026-08-19) — brak formalnej relacji `op` w api → metoda serwisu,
  mapowanie tylko prozą w run(); dokładnie ten przypadek pokrywa §11.5.
  Tooling (parser, linter, rozwijanie w `dump`/`context`) — później.
  Oryginalny punkt: **Delegacja operacji między komponentami + propagacja błędów bez
  formalnego `call` (feedback s2-serene §1+§2, 2026-08-17; waga wysoka —
  spowodowały realne błędy w spec)** — SearchManager ma ~10 opów będących
  delegacjami 1:1 do SearchEngine; hhhop każe przepisać każdy ręcznie
  z pełnym kontraktem (`throws:`, `on fail`, `effects:`), co w iteracjach
  spec dało dryf: zgubiona propagacja `MissingDocument`, brakujące
  `throws:` u managera, rozjazd typów zwrotnych (`bool` vs `void`).
  Składowa druga: §20 każe `op` deklarować wszystko, co przepuszcza, ale
  check działa tylko przy formalnym `call` — body czysto prozą („~ pass
  down to search engine") wyłącza tooling. Propozycja z sesji:
  `delegates SearchEngine.* via getEngine` (albo per-op `delegates
  SearchEngine.search`) z automatycznym dziedziczeniem
  `throws:`/`on fail`/`effects:` celu + możliwością dopisania własnych
  (np. `on fail NoIndexForDataset` z lookupu). Wiąże się z punktem
  o dziedziczeniu `throws:` (wyżej) i strict-notice „proza wyglądająca
  jak wywołanie" (punkt o `call`). Skutki po decyzji: nowa konstrukcja
  (§11? §15?), parser, `ast.hhhop`, linter, `dump`/`context`
  (rozwinięcie delegacji do efektywnego kontraktu), fixtures.
- [x] (2026-08-19) **Wpisane do spec: `on * -> fail with *` (§6.4, wzmianka
  w §8.1)** — tożsamościowa translacja niezłapanych wyjątków callee na
  błędy zwracane pod tą samą nazwą; jawne `on X` mają pierwszeństwo;
  różni się od `on error` (jedna wspólna obsługa); dla dziedziczenia §6.2
  liczy się jak złapanie; tylko w body — nagłówek `op` nadal jawny
  (§6.3/§20); legalne wszędzie, gdzie `on`. Tooling — później.
  Oryginalny punkt: **Skrót `on * -> fail with *` dla drabinek w `api` (feedback liber
  cz. 4, 2026-08-17)** — reguła §8.1 („api łapie wszystkie wyjątki
  z calli") wymusiła przy 15 operacjach api drabinki `on X -> fail with
  X` mapujące 1:1 wyjątki na błędy zwracane; poprawne, ale hałaśliwe.
  Kandydat: `on * -> fail with *` — „każdy zadeklarowany wyjątek callee
  staje się moim błędem zwracanym pod tą samą nazwą". Do rozważenia:
  pierwszeństwo jawnych `on X` obok `*`, czy `*` legalne poza `api`,
  interakcja z dziedziczeniem `throws:` (punkt wyżej). Skutki po
  decyzji: §6.4/§8.1, `StepParser`, linter, fixtures.
- [x] (2026-08-19) **Wpisane do spec (§10): `init` nosi sekcje kontraktu
  jak op, w tym `throws:`/`throw`; `on fail` jawnie niedostępne (brak
  typu zwracanego — nieudany init nie produkuje wartości; mapowanie na
  konstruktor rzucający / fabrykę z resultem to §21). Tooling — później.**
  Oryginalny punkt: **`init` a `throws:`/`on fail` (feedback s2-serene §9,
  2026-08-17)** — §10: `init` „described like an op, but defines no
  return type"; spec nie mówi, czy może mieć `throws:`/`on fail`,
  a konstrukcja bywa zawodna (Meilisearch.init: zły host, zła
  autoryzacja). `throws:` wydaje się naturalne; `on fail` wymaga
  decyzji, co znaczy „wynik" initu. Skutki po decyzji: §10 (zdanie
  rozstrzygające), parser/linter (sekcje dozwolone pod `init`),
  fixtures.
- [x] (2026-08-20) **Wpisane do spec: §5.10 „Type parameters"** — parametry
  typowe na `type`/`struct` i w nagłówkach `op`/`fn`/`hlpr` (`<T, U>` po
  nazwie); samo związanie nazwy w zakresie deklaracji — zero algebry
  i inferencji (instancjacja = reference language); przesłanianie typu
  korpusu = warning; `Self`/markery niewiązalne; `T extends` i `class
  Cache<T>` zarezerwowane (§19); zdanie w §11.1, wiersz w §18. Tooling
  (+ przepisanie l0-dart bez `ref generics` jako test) — później.
  Oryginalny punkt: **Generyki w deklaracjach hhhop (feedback l0-dart §2 + s2-serene §7,
  2026-08-17; w l0-dart „największy zgrzyt sesji")** — v1 pozwala *użyć*
  generycznej instancji reference language (§5.1), ale nie *zadeklarować*
  własnego typu/opa parametryzowanego: `Result<T>`, `op map(r, f fn(T) ->
  U) -> Result`, `class Cache<T>`. Obejścia bolały: `ref generics` +
  `NT.generics` (proza „T/U czytaj jako type parameters"), nagłówki
  z formalnie niezadeklarowanymi `T`/`U` (legalne tylko dzięki nocie),
  gwarancja „Result<never>" prozą. Do rozważenia dla v2 forma minimalna:
  parametry typowe w nagłówku deklaracji (`type Result<T>`, `op map<T,
  U>(...)`) — samo związanie nazwy `T` w zakresie deklaracji, bez pełnej
  algebry. Konsument naturalny: biblioteki (l0-dart, zod-hhhop,
  commander-hhhop). Skutki po decyzji: §5/§11, `TypeExpressionParser`/
  `HeaderParser`, `ast.hhhop`, linter (`undeclaredType` zna parametry
  typowe w zakresie), tree-sitter, fixtures.
- [x] (2026-08-20) **Wpisane do spec: `Dict<K, V>` jako common type
  (§4)** — równość strukturalna klucza; Map/Record zostają TS-verbatim;
  wiersz renderowania w §21.1; warning „klucz złożony w Map/Record →
  Dict" do zbiorczego. Oryginalny punkt:
  **Mapa po wartości klucza strukturalnego (feedback s2-serene §3,
  2026-08-17; waga wysoka)** — potrzebne „mapa po wartości klucza"
  (`Record<DatasetPointer, SearchResult>`), a dziedzicząc typy TS hhhop
  dziedziczy ich ograniczenie: klucz `Record` to `string|number|symbol`,
  `Map` porównuje referencyjnie. Propozycja: natywny spec-level typ mapy
  z równością strukturalną klucza; mapowanie na target language =
  decyzja implementatora (§21). Skutki po decyzji: §4/§5 (nowy typ
  wspólny), §21.1 (profil: jak renderować), parser/linter, fixtures.
- [x] (2026-08-20) **Wpisane do spec: wcięte constraint lines pod polem
  struct (§5.4), wpisem `param` (§5.6) i wpisem `params:` (§12.13)** —
  anonimowy constrained type, katalog i reguły §5.1 bez zmian; powtarzalny
  blok = sygnał nazwania typu. Tooling — później. Oryginalny punkt:
  **Constraint lines na polach `struct` i parametrach (feedback
  s2-serene §4, 2026-08-17)** — §5.1 definiuje ograniczenia tylko pod
  deklaracją `type`; naturalny odruch autora („`score integer` z `min 0`
  / `max 100` wprost na polu") formalnie nieokreślony, a obejście
  (nazwany `type Score integer`) mnoży jednorazowe typy. Propozycja:
  dopuścić linie ograniczeń pod polem struct i parametrem (te same
  tabele co §5.1). Skutki po decyzji: §5.1/§5.4/§11.2, parser,
  `ast.hhhop`, linter (zgodność z bazą), fixtures.
- [x] (2026-08-20) **Wpisane do spec (§11.2): default `= Enum.member`
  (forma kwalifikowana)** — walidacja jak `const` §5.5 (enum istnieje,
  członek istnieje, typ deklarowany się zgadza — błędy); przez §5.4
  działa też na polach struct; gołe `= asc` jawnie nie jest formą.
  Tooling — później. Oryginalny punkt:
  **Członek enuma jako wartość/default (feedback s2-serene §6,
  2026-08-17)** — brak formy `= SortDirection.asc` (ani `= asc`)
  w pozycji defaultu parametru czy pola; obejście fencem
  (`= ```'asc'```) działa, ale wartość jest w pełni znana i walidowalna
  (analogia do `const` §5.5). Do rozstrzygnięcia: forma kwalifikowana
  czy goła, walidacja lintera (członek istnieje w enumie), także
  w pozycji wartości (`const`? pola struct?). Skutki po decyzji:
  §11.2/§5.3, `HeaderParser` (klasyfikacja defaultu), linter, fixtures.
- [ ] **Deklaracja kontraktu cache'a (feedback liber §2.1, 2026-08-17;
  ranking sesji: najwyższa wartość)** — trzy cache Libera odpowiadają na
  ten sam schemat pytań: klucz, co wypełnia, co evictuje, granica
  staleness, TTL jako backstop czy jedyny mechanizm (ta różnica to istota
  kontraktu: manager bez własnych zapisów MUSI mieć TTL). Dziś: cztery
  labelowane invarianty prozy (`#RawCache`, `#EvictAfterCommit`,
  `#NoWriteBack`, `#EpochGuard`). Szkic: deklaracja `cache records keyed
  by DocumentPointer` z rubrykami `holds:`/`filled:`/`evicted:`/
  `staleness: ttl backstop|required`. Argument: cache to obok
  error-handlingu najczęstsze źródło bugów — zasługuje na
  pierwszorzędność jak `bus`/`channel`/`event` (§7); tooling: raport „co
  trzyma stan i jak stary może być". Pasuje do zasady formularza
  (Pomysły). Skutki po decyzji: nowa sekcja/deklaracja (§12.x? obok §7?),
  parser, `ast.hhhop`, linter, `report`, fixtures.
- [ ] **Sekcja `assumes:` — założenia o deploymencie (feedback liber
  §2.2, 2026-08-17)** — kontrakty łamiące się poza kodem, przy zmianie
  topologii („cache equals storage zakłada jedną instancję i brak innego
  writera"). hhhop zbiera założenia środowiskowe już dwiema drogami
  (calle `stdlib`, env-eventy w `app`) — `assumes:` byłaby trzecią nogą:
  kilka słów-kluczy (`single-instance`, `single-writer`) + proza.
  Tooling: suma założeń korpusu = checklista przed skalowaniem/
  deploymentem. Skutki po decyzji: §12.x, `SectionKind`, linter
  (katalog słów-kluczy otwarty/zamknięty — jak §5.1), `report`,
  fixtures.
- [ ] **Sekcja `degrades:` — częściowa dostępność (feedback liber §2.3,
  2026-08-17)** — hhhop zna dziś tylko „działa" albo „error"; brak „działa
  częściowo, per-zasób" (brakująca tabela wyłącza dataset, nie serwis;
  kontrast z fatalnym z wyboru ConfigurationError). Wzorzec każdego
  serwisu z wieloma niezależnymi zasobami; naturalna para z raportowaniem
  health. Skutki po decyzji: §12.x, `SectionKind`, linter, fixtures.
- [x] (2026-08-20) **Wpisane do spec: `emits one of:` (§12.7 — „at most
  one, never both"; grupa = jeden wpis listy efektywnej; ciało emitujące
  oba = błąd) + `delivery: best-effort` na `channel` (§7 — katalog
  otwarty, `guaranteed` zarezerwowane w §19) + zdanie w §17 (handler może
  nie odpalić — kontrakt kanału, nie bug) + „order lives in the body, not
  in emits:"** — sekwencja emisji bez nowej składni (steps: już wiąże
  kolejność, §12.4). Tooling — później. Oryginalny punkt:
  **`emit`: semantyka delivery, emisje warunkowe i sekwencyjne
  (feedback liber §1.3+§1.4+§2.4, 2026-08-17)** — trzy braki jednego
  mechanizmu: (a) „dokładnie jedno z" — `patchDocument` emituje
  `DocumentCreated` ALBO `DocumentPatched`, `emits:` wyraża tylko unię
  możliwości (szkic: `emits one of: A | B`); (b) sekwencja — `SetRelation`
  emituje parę `RelationDeleted` then `RelationCreated` w kolejności
  (szkic: `emit A(...) then B(...)`); (c) delivery — `emit` nie ma
  odpowiednika `on error`, jaki ma `call`: „publish failure jest logowany
  i nigdy nie fail'uje write'a" tylko prozą (szkic: `emit E(payload)
  best-effort`, w przyszłości `guaranteed`?). Dla subskrybentów kontrakt
  eventowy to najważniejsza część spec — dziś w całości proza. Skutki po
  decyzji: §12.7/§13/§17, `StepParser`/`SectionKind`, linter (spójność
  `one of` z krokami), fixtures.
- [ ] **Faza boot: `derived at init` + `error … collected` (feedback
  liber §2.5, 2026-08-17)** — dwa wyrazy dla wzorca „wszystko kompilowane
  na boot, fail-fast z zebranymi błędami": (a) `readonly x Map<...>
  derived at init` — policzone raz z konfiguracji, potem niemutowalne
  (dziś nieodróżnialne od zwykłego `readonly`); (b) atrybut `collected`
  na `error` — diagnostyka hurtowa, nie first-fail (message listuje
  wszystkie problemy). Skutki po decyzji: §9/§6.1, `HeaderParser`,
  `ast.hhhop`, linter, fixtures.
- [ ] (Odłożone 2026-08-20 — decyzja właściciela: do drugiego przypadku
  użycia; obejściem `ref`+`NT.`; gdy wróci — mieszka w pliku głównym §2,
  szkic §21.2 w referacie analityka z 2026-08-20.)
  **`profile:` + `realizes` — komponent realizuje konstrukt języka
  (feedback l0-dart §1+§5, 2026-08-17; „najciekawsze odkrycie sesji")** —
  l0-dart to dokładnie mapowanie `on fail` z §21.1 (discriminated pair),
  a hhhop nie ma jak tego zadeklarować: §21 jest nienormatywną prozą.
  Obejście: `ref onFailMapping` + `NT.` na komponencie — tooling nic
  z tym nie zrobi. Propozycja: sekcja `profile:` na poziomie korpusu,
  wiążąca konstrukty z komponentami (`on fail realizes L0Dart.Result`,
  `T? realizes ~ undefined`); słowo `realizes`, nie `implements` (oś
  odwrotna: konstrukt→komponent, analogia do `over`/`via` §7); stoi obok
  `reference lang` — obie mówią „jak czytać resztę korpusu" (naturalny
  kandydat do pliku głównego korpusu — punkt wyżej). Druga potrzeba
  z §5: profil przyjmuje świadome trade-offy (lock typu błędu na
  CannonError = rozróżnienie błędów w runtime, nie w typach — słabsze
  niż litera §6.3/§20, ale zamierzone; indented prose przy wpisie).
  Zysk toolingowy: linter raportuje docelowy typ przy `-> X on fail E`,
  implementator dostaje mapowanie normatywnie. Skutki po decyzji:
  nowa sekcja (§21/§4?), parser, `ast.hhhop`, linter, kompilat,
  fixtures.
- [ ] (Odłożone 2026-08-20 przy paczce workflow — bez decyzji, wraca
  później.)
  **Konfiguracja jako meta-poziom — nazwać granicę w §23 (feedback
  liber §1.1, 2026-08-17; „największa dziura")** — silnik konfigurowalny
  (datasety, views/patches/filters, queries jako DANE konfiguracji,
  nie deklaracje kodu) nie ma w hhhop konstruktu „ten komponent
  przyjmuje konfigurację o TAKIM schemacie, a jej zawartość definiuje
  runtime'owe zachowanie"; semantyka transformacji (`$each`, template
  `{{street}}`) to język-w-języku, formalnie nieopisywalny. Skutek:
  wszędzie `object` + proza. Prawdopodobnie świadoma granica („spec
  kontraktu kodu" vs „spec systemu sterowanego danymi") — ale trzeba ją
  NAZWAĆ w §23, żeby autor spec silnika konfigurowalnego wiedział
  z góry, że połowa systemu wyląduje w prozie. Minimum: wpis w §23;
  maksimum do dyskusji przy v2 (schemat konfiguracji structem +
  załączane pliki źródłowe — punkt wyżej — na semantykę).
- [ ] **Relacje runtime'owe między kolekcjami danych (feedback liber
  §1.2, 2026-08-17)** — kardynalność (`oneToOne`…), polityki `onDelete`
  (`restrict`/`cascade`/`detach`), „side capped at one",
  `requiredRelations` to właściwości instancji konfiguracji, nie typów;
  hhhop ma pierwszorzędne deklaracje dla infrastruktury komunikacyjnej
  (`bus`/`channel`/`event`, §7), ale nie dla „relacji między kolekcjami
  danych". Invariant `#CappedHops` (JOIN nie mnoży wierszy) jest
  mechanicznie sprawdzalny — a w spec jest czystą prozą. Do rozważenia
  przy v2: deklaracja relacji jako odpowiednik §7 dla danych; zależne od
  rozstrzygnięcia granicy konfiguracja-jako-dane (punkt wyżej).
- [x] (2026-08-20) **Rozstrzygnięte przez reuse: `pattern` + `follows`** —
  wykładnia w §8 (członek patternu z ciałem wiąże treścią, bez ciała =
  obowiązek followera; pattern jako abstract base) + wpis `abstract`
  w §23 (lustrzany do `static`; typ polimorficzny przez `interface`);
  bez nowego słowa kluczowego. Oryginalny punkt:
  **Klasa abstrakcyjna (feedback liber §1.5, 2026-08-17)** — baza
  niosąca implementację (cache: `buildCache`/`gather`), której subclassy
  MUSZĄ dostarczyć resztę: `interface` nie pasuje (baza ma
  implementację), `class` nie mówi „nie instancjonuj mnie, nadpisz
  gather". W spec wylądowała proteza `effects: ~ subclass-specific`.
  Do rozważenia: modyfikator (`abstract class`?) lub konwencja
  z `pattern`/§15; członek abstrakcyjny = nagłówek bez ciała? (dziś
  legalny — czym się różni od „ciało w prozie"?). Skutki po decyzji:
  §8/§15, parser, linter (instancjacja abstrakcyjnej w krokach?),
  fixtures.
- [ ] (Adnotacja 2026-08-20: częściowo pokryte przez §12.12 — publiczność
  komponentu wyrażalna; nierozstrzygnięte zostaje samo re-eksportowanie
  cudzego typu jako obietnica kontraktowa.)
  **Powierzchnia modułu / barrel re-export (feedback l0-dart §4.3,
  2026-08-17)** — `index.mts` re-eksportuje `CannonError`: kontraktowa
  obietnica („konsument nie musi zależeć od l0-cannon bezpośrednio"),
  której hhhop nie ma gdzie zapisać poza prozą. Pytanie pierwotne: czy
  „co moduł eksportuje" to materia kontraktu hhhop, czy detal targetu
  (§21/§23)? Wiąże się z markerem widoczności komponentu i kompilacją
  do publicznych nagłówków (punkty wyżej — powierzchnia publiczna to
  to samo pytanie z innej strony). Rozstrzygnąć i wpisać do §23 albo
  zaprojektować deklarację eksportu.
- [x] (2026-08-20) **Wpisane do spec (§22): akapit „Spec-after-the-fact"**
  — workflow działa też wstecz; obowiązki języka jako checklista audytowa;
  dryf znaleziony przy pisaniu = metoda działa. Oryginalny punkt:
  **Spec-po-fakcie jako audyt — dopisać do §22 (feedback l0-dart
  §4.5+§6, 2026-08-17)** — pisanie spec do istniejącego kodu zadziałało
  jak review: wymóg §6.1 „każdy wyjątek zadeklarowany" ujawnił, że
  implementacja rzuca gołe `new Error("...")` bez rozróżnialnego typu
  (spec-drift wykryty samym pisaniem). §22 opisuje tylko kierunek
  „spec-przed-kodem" — dopisać drugi workflow: spec-po-fakcie jako
  narzędzie audytu istniejącego kodu. Wiąże się z punktem o matchingu
  spec↔kod (wyżej — zmechanizowana wersja tego samego audytu).
  Skutki: §22 (akapit), bez zmian w toolingu.
- [ ] (Odłożone 2026-08-20 — decyzja właściciela.)
  **Kanał powrotny dla `IMPL` (feedback s2-serene §8, 2026-08-17)** —
  `IMPL` = „implementor decyduje i raportuje wybór" (§3.6, §22), ale
  język nie ma miejsca, gdzie decyzja wraca do spec; wybór ląduje
  w rozmowie/CHANGELOG, a spec zostaje z wiecznym `IMPL`. Propozycja:
  adnotacja rozstrzygnięcia przy placeholderze (`IMPL -> <co wybrano>`?
  `DECIDED`?) albo konwencja `ref`-note. Wiąże się z markerami
  „planowane/zaimplementowane" (punkt wyżej — ten sam cykl życia
  adnotacji w spec) i z inwentarzem TBD/IMPL w `report`. Skutki po
  decyzji: §3.6/§22, parser (klasyfikacja placeholderów), `report`,
  fixtures.
- [x] (2026-08-20) **Wpisane do spec: `example:` na poziomie komponentu =
  scenariusz (§12.5)** — kroki-wywołania §13 z ogonem `-> expected`;
  etykiety §3.5 nazywają/rozdzielają scenariusze; wołane nazwy muszą być
  op-ami; niezgodność z `protocol:` = błąd (zdanie w §12.10). Tooling —
  później. Oryginalny punkt:
  **Scenariusze międzyoperacyjne ponad poziomem opa (feedback
  s2-serene §11, 2026-08-17)** — `example:` jest per-op
  i jednolinijkowe; brak konstrukcji na scenariusz na poziomie
  komponentu: sekwencja `registerSearchEngine` → `registerDocument` →
  `search` → oczekiwany wynik. To naturalny generator testów
  integracyjnych i doprecyzowanie `protocol:` (§12.10) o konkretne dane.
  Do rozważenia: sekcja `scenario:`/`example:` na poziomie komponentu
  (kroki słownikiem §13 + oczekiwania), relacja do `protocol:`
  (scenariusz musi być zgodny z wyrażeniem protokołu — sprawdzalne).
  Skutki po decyzji: §12.5/§12.10, `SectionKind`, parser, linter,
  fixtures.
- [x] (2026-08-20) **Wpisane do spec (§11.2): `nazwa?` w formie 2** —
  desugaring do typu słownikowego z `?` (§5.8); nadmiarowy `?` przy
  opcjonalnym typie słownikowym redundant but legal (wzór §5.4).
  Tooling — później. Oryginalny punkt:
  **`nazwa?` w formie name-only ze słownika `param` (feedback liber
  §1.6, 2026-08-17)** — forma 2 (§11.2, name-only, typ ze słownika §5.6)
  nie niesie `?`: dla parametru opcjonalnego bez defaultu trzeba
  porzucić słownik i pisać pełny typ (`expectedVersion Version?`) —
  słownik traci wartość dokładnie tam, gdzie parametr jest opcjonalny.
  Propozycja minimalna: dopuścić `expectedVersion?` (typ ze słownika,
  opcjonalność z pozycji). Skutki po decyzji: §11.2/§5.6/§5.8,
  `HeaderParser.parseParameter`, linter, fixtures.
- [x] (2026-08-20) **Wpisane do spec (§8): rozbicie definicji komponentu
  na wiele plików — `continued`** (zgłoszenie właściciela z sesji) —
  głowa (zwykły nagłówek: opis, relacje, `visibility:`, `protocol:`,
  `stage:`) + kontynuacje `class X continued`; rodzaje muszą się
  zgadzać; członkowie sumują (kolizja = §9.2), sekcje listowe
  konkatenują (§12), zasięg komponentowy obejmuje fragmenty; duplikat
  bez markera = błąd; kontynuacja bez głowy = błąd. Tooling (parser,
  linter, tree-sitter) — do elementu zbiorczego.

## Pomysły

- **`pattern` — najbardziej niedoceniony konstrukt v1** (obserwacja liber
  cz. 3, 2026-08-17): trzy wzorce z realnego systemu (negocjacja wersji
  ETag-style, optimistic concurrency, katalog server-held names) to NIE
  luki języka — `pattern` (§8) pokrywa je wprost, a każdy wystąpiłby
  w spec po kilka razy. Wniosek metodyczny: lukę „wzorcową" najpierw
  próbować pokryć przez `pattern`, dopiero potem projektować feature.
- **Zasada projektowa (właściciel, 2026-08-15): hhhop jako checklista/formularz
  dla autora.** Sekcje (`requires:`, `guarantees:`, `effects:`, `throws:`, `logs:`,
  `example:`, …) i named guarantees (`purity`/`semi-purity`, `idempotency`)
  układają się w formularz kontraktu — autor przechodzi po rubrykach i o niczym
  nie zapomina; puste-a-nośne rubryki (`logs:` bez treści, `init()`, `uses: none`)
  to zaznaczone „dotyczy, szczegóły dowolne”. To się podoba i ma być świadomym
  kierunkiem: nowe konstrukcje oceniać też pod kątem „czy to nowa rubryka
  formularza, czy szum”; strict = „formularz wypełniony w całości” (brakujące
  rubryki jako notice), `hhhop context`/`report` mogą pokazywać stan wypełnienia
  per operacja. Warto kiedyś spisać kanoniczną kolejność rubryk (szablon
  operacji) do specu jako zalecenie i do edytora jako snippet.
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

## Luki zauważone przy spec commandera (lab/commander-hhhop, 2026-08-16)

- [x] (2026-08-16) **Wpisane do spec: `-> self` (§5.9 + §18 + §20)** — małe
  `self` jako cały typ zwrotu = zwraca odbiorcę (transliteracja TS `: this`);
  `view self` = sprzeczność, `deferred self` legalne, zakaz na `api`; twarde
  wymaganie w §20. Rozważone i odrzucone: `-> this` verbatim (drugie słowo
  obok `self`), konwencja przy `view Self`, guarantee `chaining`. Do zrobienia
  później: `lab/commander-hhhop` settery `view Self` → `self`; tooling.
  Oryginalny punkt:
  **Fluent API / „returns self for chaining"** — commander ma kilkanaście setterów
  `x(): this`. Zapisane jako `-> view Self` (żywa referencja, nie kopia — literalnie
  zgodne z §11.4), ale intencja „to jest ten sam obiekt, wołaj łańcuchowo" jest
  silniejsza niż „żywy widok". Kandydat: named guarantee `chaining` albo skrót
  w nagłówku (`-> Self` z domyślnym view?); na razie proza + `view Self` wystarcza.
- [x] (2026-08-16) **Wpisane do spec: akapit „Any base is legal" w §5.1** —
  baza `type` = dowolny typ języka referencyjnego (funkcyjny, unia, generyk);
  katalog ograniczeń tylko dla baz z tabeli, dla pozostałych wymogi prozą.
  Tooling — później. Oryginalny punkt:
  **Typ funkcyjny jako nazwany typ** — `type ParseArgFn fn(string, OptionValue) ->
  OptionValue`: §5.1 opisuje `type` jako „baza + ograniczenia", bazy funkcyjne
  nieopisane wprost (§4 dopuszcza `fn() -> void` jako typ). Przyjęte jako legalne;
  jedno zdanie w §5 by domknęło.
- [x] (2026-08-16) **Wpisane do spec: przeciążenia `op` (§11.3 + §15.2 + §18)**
  — zakaz zdjęty; `fn`/`hlpr`/`op` przeciążalne z nagłówkami zgrupowanymi,
  każde przeciążenie z własnymi sekcjami; przykład kanoniczny: getter/setter
  po arności (`op name() -> string` / `op name(str string) -> self`); override
  gołym nagłówkiem nadpisuje całą grupę. Rozważone i odrzucone: para jako
  `prop` (ginie fluent i metodowa powierzchnia), sankcja unii zwrotu.
  Do zrobienia później: `lab/commander-hhhop` gettery/settery na przeciążenia;
  tooling. Oryginalny punkt:
  **Getter/setter w jednej metodzie (przeciążenie po arności)** — commander ma
  kilkanaście `name(str?)`: bez argumentu zwraca wartość, z argumentem ustawia
  i zwraca `this`. `op` nie może być przeciążone (§11.3), więc zapisane jako
  jeden nagłówek z unią zwrotu (`-> view Self | string`) + proza — czytelne,
  ale typ „zależny od arności" jest niewyrażalny. Świadomie zostawione prozą;
  ewentualny kandydat v2: przeciążenia `op` z identycznym kontraktem.
- [x] (2026-08-16) **Odłożone do szarej strefy** — decyzja właściciela: §7
  bez zmian; powstał nienormatywny rejestr `spec/hhhop-gray-areas.md`
  (pierwszy wpis: bus per instancja + dynamiczne nazwy eventów, z obejściem
  z commander-hhhop i kandydatami na rozstrzygnięcie). Wraca przy drugim
  przypadku użycia. Oryginalny punkt:
  **Bus per instancja** — Command dziedziczy po EventEmitterze i emituje
  eventy kluczowane nazwą opcji (`option:pepper`) na własnej instancji. §7
  zakłada busy jako infrastrukturę na poziomie korpusu; zapisane jako
  `bus SelfEmitter` z prozą „strictly per-instance" i payload niosący
  tożsamość zamiast dynamicznej nazwy eventu. Działa, ale to naciąganie
  modelu — warte odnotowania jako ograniczenie messagingu.
- [x] (2026-08-16) **Wpisane do spec: `-> never` verbatim (§11.1 + §18)** —
  legalne tylko jako cały typ zwrotu (bez unii, bez `deferred`), formalny
  `return` w ciele = sprzeczność; koncept międzyjęzykowy (Rust `!`, Kotlin
  `Nothing`, PHP `never`). Api/never nieadresowane (minimalizm). Tooling —
  później. Oryginalny punkt:
  **Nigdy-nie-wraca (`never`)** — `Command.error()`/`help()`/`exit()` kończą
  proces albo rzucają przez exitOverride; hhhop nie ma odpowiednika `never`,
  zostaje proza „never returns". Drobne; TS ma słowo, więc może verbatim.

## Luki zauważone przy spec zod (lab/zod-hhhop, 2026-08-16, przyrost 1)

- [ ] (Odłożone 2026-08-16 — osobna sesja projektowa, decyzja właściciela)
  **Generyki / inferencja typów** — cały statyczny wymiar zod
  (`$ZodType<Output, Input>`, `core.output<T>`, inferencja) jest w hhhop
  niewyrażalny: brak deklaracji generycznych komponentów i typów zależnych
  od parametru. Obejście: `type ParsedValue IMPL` wszędzie, wymiar statyczny
  poza spec. Największa znana luka języka; kandydat do osobnej sesji
  projektowej (albo świadome „hhhop opisuje kontrakt runtime" w §23).
- [x] (2026-08-16) **Odłożone do szarej strefy** — wpis „MaybeAsync" w
  `spec/hhhop-gray-areas.md` z obejściem, analizą wzorców klienta
  (zawsze-await / sprawdź-i-rozgałęź / granica trybu) i kandydatem
  `deferred?`; wraca przy drugim przypadku użycia. Oryginalny punkt:
  **MaybeAsync (sync-albo-Promise)** — rdzeń zod jest sync-first i eskaluje
  do async dopiero, gdy schema/check faktycznie zwróci Promise; `deferred`
  jest statyczne (wszystko albo nic). Obejście: `type MaybeAsyncPayload IMPL`
  + proza o eskalacji. Kandydat do szarej strefy.
- [x] (2026-08-16) **Wpisane do spec: akapit „Function types are greedy" w §4**
  — po `->` wszystko do końca wyrażenia to typ zwrotu (`fn() -> A | B`,
  `fn() -> Item[]`); kolekcja funkcji = `Array<fn(...) -> T>`. Domyka też
  roboczą regułę luki 7 (precedencja `|` vs `->`). Tooling — później.
  Oryginalny punkt:
  **Tablica typów funkcyjnych** — `fn(ZodSchema) -> void[]` jest dwuznaczne
  (precedencja `[]` vs `->`); trzeba pisać `Array<fn(ZodSchema) -> void>`.
  Pokrewne luce 7 z parser.hhhop (precedencja `|` vs `->`). Drobne —
  jedno zdanie w §4/§5 by domknęło.
- [x] (2026-08-16) **Wpisane do spec: podpunkt w §2** — kolejność deklaracji
  bez znaczenia, odwołania wprzód legalne (w pliku i między plikami);
  rekurencja §5.4 wynika z tej samej reguły. `issues.hhhop` poprawione na
  `Issue[]`, obejściowa nota usunięta. Oryginalny punkt:
  **Unia struktur a odwołania wprzód** — zagnieżdżone listy issue w
  `IssueInvalidUnion` musiały być stypowane bazą (`IssueBase[]`) zamiast unią
  `Issue`, bo unia jest deklarowana po strukturach, które ją tworzą; spec §2
  mówi „cały katalog czytany razem", więc to chyba legalne — do potwierdzenia
  (czy kolejność deklaracji w pliku ma znaczenie?).

## Obserwacje po sesji zod (2026-08-16, refleksja końcowa)

- **Drugi motyw dla punktu o załącznikach** — `ref format-regexes` w
  `lab/zod-hhhop/schemas.hhhop`: spec wskazuje zewnętrzny artefakt
  (`regexes.ts`) jako normatywny („skopiuj verbatim, nie wymyślaj
  ekwiwalentu"). To dokładnie scenariusz (1) punktu „Załączanie plików
  źródłowych do spec" — punkt ma teraz dwa niezależne przypadki użycia
  (tamten pierwotny + ten).
- [ ] **Eksperyment: dual-trait przez `follows`** — zod ma obiekty będące
  naraz schematem i checkiem (`ZodStringFormat`, `ZodCustom`); zapisane
  `extends` + prozą. Hipoteza: `pattern` + `follows` (§8) już wyraża
  kompozycję kontraktów — `class ZodStringFormat extends ZodString follows
  CheckBehavior`. Do przetestowania przepisaniem tych dwóch klas; jeśli
  działa, to pierwszy poważny use-case `pattern` poza Singletonem.
- **Granica języka (obserwacja, bez akcji)** — behawioralna maszyneria zod
  (kierunki parse/encode, aborted/fallback, kolejność checks-vs-parse)
  wyraziła się istniejącymi środkami; największa luka to wymiar statyczny
  (generyki — punkt odłożony). Systematyczny dryf: im bardziej algorytmiczna
  biblioteka, tym więcej treści w prozie zamiast krokach — słownik §13 jest
  pod „wywołaj/rzuć/zwróć", nie pod „scal issues z prefiksem ścieżki".
  Świadomie NIE rozbudowywać słownika na zapas; traktować jako kryterium
  doboru projektów, w których hhhop błyszczy.
- **Etykiety jako kotwice międzyplikowe (potwierdzenie wzorca)** —
  `#FallbackOverride` (ZodOptional ← ZodCatch), `#UnrecognizedNeverAborts`
  (ZodObject ← ZodPipe): sprzężenia między odległymi komponentami mają w
  `#`/`SEE` naturalny nośnik; niewidoczne przy commanderze, kluczowe przy zod.
- **`IDC` jako regulator rozdzielczości (potwierdzenie)** — `api.hhhop`:
  ~1800 linii źródła → ~70 linii spec (wzorzec + katalog prozą + jawne IDC).
  Placeholdery §3.6 to narzędzie świadomego ustawiania rozdzielczości spec,
  nie znaczniki niedokończenia.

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

## Luki i obserwacje po sesji fastify (2026-08-16, `lab/fastify-hhhop/`)

- [ ] **`-> self` w `utility` z parametrem `&`** — fastify nie ma klas dla
  instancji/dekoratorów; w `plugins.hhhop` napisałem
  `op decorate(&instance ..., ...) -> self`, gdzie „sobą" jest argument `&`,
  a nie receiver — naciągnięcie §5.9 (spec definiuje `self` jako receiver).
  Do rozstrzygnięcia: doprecyzować §5.9 (np. „w utility `self` = pierwszy
  parametr `&`"), zakazać, albo wprowadzić `-> &param`.
- [ ] **Otwarte/rozszerzalne obiekty** — `FastifyInstance` to literał
  rozbudowywany w runtime (avvio dopina register/ready/close, dekoratory
  dowolne członki). Zapisane jako `app` + proza; język nie umie powiedzieć
  „ta powierzchnia jest jawnie rozszerzalna przez klientów", a to sedno
  kontraktu decorate/register. Trzeci podobny przypadek (EventEmitter
  commandera, trait-y zod) — możliwy wspólny mianownik: „powierzchnia
  dynamiczna".
- Obserwacja (bez akcji, minimalizm): `bodyPhase` i klasyfikacja payloadu
  w `Reply.send` to naturalne tabele decyzyjne (kind → zachowanie); w steps
  wychodzą jako drabinka if-ów z prozą — czytelne, lecz rozwlekłe.
- Obserwacja: wzorzec „zamrożenie w fazie boot" (`#FrozenAtPreReady` —
  konfiguracja zbierana do momentu T, potem niemutowalna) powtarza się
  w trzecim projekcie (fastify preReady, zod lazy metadata, commander
  parse). Etykieta + `invariants` wystarczają; kolejne potwierdzenie
  idiomu „etykiety jako kotwice".
- Do szarej strefy poszły (wpisy w `spec/hhhop-gray-areas.md`,
  2026-08-16): dualna konwencja callback/promise (arność jako
  dyskryminator) i thenable nie będący `deferred` (`#ReplyThenable`).

## Zrobione

- 2026-08-15 — `ast.hhhop`, `lexer.hhhop`, `parser.hhhop` (spec parsera w hhhop v1,
  14 luk języka na końcu `parser.hhhop`).
- 2026-08-15 — `tooling/hhhop-cli` 0.1.0: parser wg `lab/hhhop/`, linter (16 reguł
  §18 + pusty constructor/destructor), CLI `check|dump|report`, 45 testów. Cały
  `lab/` parsuje się bez błędów składniowych; linter na `first.hhhop` trafia dokładnie
  w celowo błędne przykłady (redeklaracja `build`, `init`+`constructor`,
  `super.remove()`, `bar`/`baz`, brak typu zwracanego).
