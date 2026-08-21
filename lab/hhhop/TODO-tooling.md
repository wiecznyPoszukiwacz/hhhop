# lab/hhhop — todo: narzędzia

Praca implementacyjna po stronie `tooling/hhhop-cli`,
`tooling/tree-sitter-hhhop` i plików `lab/*.hhhop`. Pozycje tutaj mają
spec-część już rozstrzygniętą — jeżeli wpis wymaga jeszcze decyzji o języku,
jego miejsce jest w `TODO-spec.md`.

Punkt domknięty przenosi się do `TODO-archiwum.md`.

## Element zbiorczy — synchronizacja po serii decyzji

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

## Otwarte

- [ ] `linter.hhhop` — spec lintera w hhhop (reguły §18), tak jak parser ma swój
  spec. Implementacja już istnieje (`tooling/hhhop-cli/src/linter/`), więc to
  odwrotny dogfooding: spisać w hhhop to, co kod już robi, i zobaczyć, czego język
  nie umie wyrazić (np. „reguła = funkcja nad całym AST”, katalog kodów diagnostyk).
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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
- [ ] Przejrzeć `ast.hhhop`/`parser.hhhop` pod kątem luki 14: które wyniki są kopią,
  a które żywym widokiem (`Document.lines`, `DiagnosticSink.drain()`) — po decyzji
  o `-> view T` (patrz niżej) oznaczyć składnią zamiast prozą.
- [ ] Uzgodnić `lab/hhhop/*.hhhop` ze specem po implementacji (patrz „Rozbieżności”):
  `Lexer.scan` powinien zwracać też jednostkę wcięcia, `LogicalLine` potrzebuje
  `leading`, `DiagnosticSink` dedupe po (code, span, message). Nie poprawione po cichu.
- [ ] `hhhop dump` pomija `Document.lines` (warstwa bezstratna), żeby JSON był
  strawny — dodać `--lines`, gdy będzie potrzebne narzędziom.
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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
  → decyzja o języku w tym punkcie: `TODO-spec.md`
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

## Rozbieżności spec ↔ implementacja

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
