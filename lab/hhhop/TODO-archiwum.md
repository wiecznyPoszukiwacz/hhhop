# lab/hhhop — archiwum punktów domkniętych

Punkty przeniesione z `TODO.md` po domknięciu: wpisane do spec, jawnie
odrzucone albo przekazane do `spec/hhhop-gray-areas.md`. Treść przeniesiona
bez zmian — każdy wpis zachowuje datę, formułę rozstrzygnięcia i cytat
oryginalnego punktu. To log decyzji, nie lista pracy: nic się tu nie odhacza.

Praca otwarta: `TODO-spec.md` (język) i `TODO-tooling.md` (narzędzia).

## Domknięte — Todo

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

## Domknięte — luki przy spec commandera (lab/commander-hhhop, 2026-08-16)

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

## Domknięte — luki przy spec zod (lab/zod-hhhop, 2026-08-16)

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

## Martwe pomysły

- Named guarantee `reports:` (luka 12) — skrót dla „ta fn dopisuje do sinka
  diagnostyk”, zamiast `effects:` w każdym helperze.
- Konstrukcja `variant` / tagged union (luka 2) — AST jest jej naturalnym
  testem: gdyby istniała, `TypeNode`, `StepLine`, `Declaration` byłyby
  samo-sprawdzalne.
- Fraza `for each <x> in <collection>` w słowniku `steps:` (luka 3).

## Zrobione — artefakty

- 2026-08-15 — `ast.hhhop`, `lexer.hhhop`, `parser.hhhop` (spec parsera w hhhop v1,
  14 luk języka na końcu `parser.hhhop`).
- 2026-08-15 — `tooling/hhhop-cli` 0.1.0: parser wg `lab/hhhop/`, linter (16 reguł
  §18 + pusty constructor/destructor), CLI `check|dump|report`, 45 testów. Cały
  `lab/` parsuje się bez błędów składniowych; linter na `first.hhhop` trafia dokładnie
  w celowo błędne przykłady (redeklaracja `build`, `init`+`constructor`,
  `super.remove()`, `bar`/`baz`, brak typu zwracanego).
