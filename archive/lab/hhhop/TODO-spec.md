# lab/hhhop — todo: język i specyfikacja

Otwarte decyzje o samym języku: nowe konstrukcje, semantyka, składnia,
niedopowiedzenia w `spec/hhhop-spec-v1.md`. Wpisy zachowują ogony
`Skutki po decyzji:` — konsekwencje narzędziowe są częścią decyzji, a ich
wykonanie spina element zbiorczy w `TODO-tooling.md`.

Punkt domknięty przenosi się do `TODO-archiwum.md`.

## Zasady oceny nowych propozycji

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

## Otwarte decyzje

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
  pokazać i policzyć).
- [ ] **Wartości domyślne niebędące literałami** (luka z take4; archiwum
  `braki-jezyka-propozycje.md` §9) — `now Millis = Date.now()`, `options = {}`
  nie mają składni v1; take4 pisze `= TBD` z komentarzem. Propozycja z archiwum:
  po `=` dopuścić te same mechanizmy co w ciałach — fence (`= ```Date.now()```)
  lub prozę (`= ~ current timestamp`); nowe opcje z tej sesji: `= stdlib.Date.
  now()` (punkt o `stdlib` — wywołanie bez deklaracji) i JSON dla `= {}` (punkt
  o stałych złożonych). Do rozstrzygnięcia: która forma; `HeaderParser.
  parseParameter` (default verbatim — już bezstratne, tylko klasyfikacja:
  literał / JSON / fence / proza / wywołanie), linter (`TBD` w default =
  inwentarz TBD w `report`), §11.3, fixtures, poprawka take4 (3 miejsca).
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
- [ ] **Appendix B specu do domknięcia**: B.1 (asymetria separatora enumów) —
  rozstrzygnąć razem z punktem „enumy numeryczne tracą `=`”; B.2 (severity
  „bez `effects:` i bez `purity`”) — razem z punktem o poziomach raportowania
  i `semi-purity`/`logs:` (obniżenie o 1); B.3 (katalog rodzajów otwarty) —
  po dodaniu `service`/utility/`stdlib`/`external` tabela §8 do przebudowy wg
  kryterium „model wywołania i źródło”; B.4/B.5 — bez zmian.
- [ ] Decyzje właściciela do luk 7–10 z `parser.hhhop` (precedencja `|` vs `->`,
  `//` w prozie, fence wieloliniowy, forma „tylko typ” parametru) — parser
  przyjął robocze reguły, **implementacja je zaszyła** (patrz niżej „Rozbieżności”),
  spec powinien je zatwierdzić lub odrzucić. → Luka 9 rozstrzygnięta (poniżej);
  luka 8 częściowo — patrz decyzja o komentarzach.
- [ ] **Doprecyzowanie terminologii (właściciel, 2026-08-15): „komponent” = klasa
  lub interface lub api itd.** — każdy rodzaj z tabeli §8, nie tylko `class`.
  Do zrobienia: zdanie w §8 (i/lub w §1/§3), przejrzeć spec i `lab/hhhop/*.hhhop`,
  gdzie „class” użyto w znaczeniu ogólnym (np. §9.2, §10, §15) i tam, gdzie reguła
  dotyczy każdego rodzaju, pisać „component”.
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
- [ ] Decyzja właściciela: reguła §9.2 „parametr nie może nazywać się jak członek”
  łapie idiomatyczne settery — `take4-console.hhhop:276` `op setSymbol(symbol …)`
  przy `state symbol`, `first.hhhop:291` `op login(login …)`. Czy §9.2 ma wyłączyć
  `state` (prywatne pola), czy autorzy mają pisać `setSymbol(newSymbol …)`? Linter
  na razie zgłasza błąd literalnie wg specu.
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
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
  → część narzędziowa tego punktu: `TODO-tooling.md`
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
- Linia zaczynająca się od `#Label` bez tekstu (`#HumanOnly` w `first.hhhop`) —
  parser traktuje ją jako prozę na każdym poziomie; spec §3.5 mówi tylko o etykiecie
  „w linii”. Warto doprecyzować: etykieta pliku / komponentu jako marker.
- [ ] (Odłożone 2026-08-16 — osobna sesja projektowa, decyzja właściciela)
  **Generyki / inferencja typów** — cały statyczny wymiar zod
  (`$ZodType<Output, Input>`, `core.output<T>`, inferencja) jest w hhhop
  niewyrażalny: brak deklaracji generycznych komponentów i typów zależnych
  od parametru. Obejście: `type ParsedValue IMPL` wszędzie, wymiar statyczny
  poza spec. Największa znana luka języka; kandydat do osobnej sesji
  projektowej (albo świadome „hhhop opisuje kontrakt runtime" w §23).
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
- [ ] **`readonly` na polach `struct`** (feedback l0-dart §4.4, 2026-08-17) —
  implementacja ma `readonly ok: (value: T) => U` w handlerach; struct hhhop
  nie zna readonly pól. §11.4 dopuszcza TS `readonly` verbatim w typach —
  pewnie wystarczy, ale spec mówi o tym tylko przy typach zwrotnych.
  Do rozstrzygnięcia: czy §5.4 dostaje `readonly` jako modyfikator pola, czy
  §11.4 rozszerza zdanie o pola struct, czy zostaje jak jest. Skutki po
  decyzji: §5.4 albo §11.4, §18, parser (pole `readonly` w polu struct),
  fixtures.
- [ ] **Niedokończone naprawy po sesji review 2026-08-21** — sesja wprowadziła
  21 zmian w spec (m.in. §18 z 25 na 42 wiersze błędów, słowo kluczowe
  `scenario` w §12.5, symetria `uses:` z `throws:`/`emits:` w §8.2). Weryfikacja
  końcowa wykazała **cztery rozjazdy wprowadzone przez te właśnie zmiany** plus
  trzy luki pokrewne. Wszystkie do naprawy w spec, żadna nie wymaga decyzji
  projektowej poza (d):
  **(a)** §5, nowy akapit o zakresie reguły wielkości liter wymienia `term`
  wśród nazw deklarowanych przez korpus — sprzeczne z §5.11, gdzie termin to
  „a word of the project's language", a przykład brzmi `term basket, baskets`
  (małą literą). Usunąć `term` z listy.
  **(b)** §11.5, przykład `class SearchManager` ma `uses: SearchEngine` i
  jednocześnie `op search delegates SearchEngine.search` — po rozszerzeniu
  reguły redundancji (§8.2) na delegaty przykład łamie własną regułę. Usunąć
  `uses:` z przykładu, tak jak zrobiono w Appendix A dla pary `uses:`/`tool`.
  **(c)** §18 ma wiersz „repeated `scenario` name within one component" jako
  **błąd**, a §12.5 mówi tylko „unique among the component's scenarios", bez
  słowa *error* (§5.3 i §5.4 przy analogicznych regułach mówią wprost). Dopisać
  „is an **error**" w §12.5 albo usunąć wiersz.
  **(d)** §18, wiersz o niezadeklarowanych nazwach dostał „`param` entry" i
  „component", ale §5.6 opisuje wyłącznie **niejednoznaczność** wpisu (kilka
  wpisów o różnych typach), nie jego brak, a §8.2 nigdzie nie nazywa
  nierozwiązanej zależności błędem. Do rozstrzygnięcia: dopisać obie reguły do
  tekstu normatywnego czy zawęzić wiersz. Dla `pattern` pokrycie istnieje (§8).
  **(e)** §8, akapit o wykluczeniach dla `utility` (i wiersz §18) wylicza
  dziewięć konstrukcji, pomijając `logs:` — a `logs:` obok `guarantees purity`
  jest sprzecznością (§12.11), którą `utility` nadaje niejawnie każdemu członowi.
  **(f)** `scenario` (§12.5) to nowe słowo kluczowe, nigdzie nie zastrzeżone —
  jedyne listy zastrzeżeń to `import` (§2) i markery `TBD`…`SEE` (§3.6). Nic nie
  zabrania nazwać tak typu, członu ani parametru.
  **(g)** §5, lista nazw deklarowanych przez korpus pomija `bus`, `channel` i
  `event` (§7). Praktyka dokumentu jest niejednolita: `bus MainBroker` i
  `event AddedToCart` wielką literą, `channel orderEvents` małą — reguła milczy,
  więc formalnie sprzeczności nie ma, ale luka jest widoczna.
  **(h)** Formatowanie: pięć linii o rażąco nierównym zawijaniu (~20–59 znaków
  przy ~75 w otoczeniu), wszystkie powstałe w tej sesji — §5 (akapit
  „A recommendation, not a rule"), §8.2 (koniec zdania w środku akapitu), §10
  (akapit o `init`), §12.12, §17. Przelanie akapitów nie zmienia ani słowa.
  Skutki po decyzji: §5, §5.11, §11.5, §12.5, §8, §18; parser (słowo kluczowe
  `scenario`, blok scenariusza), linter (wiersze §18), fixtures.
- [ ] **Sześć pytań otwartych z review 2026-08-21** — nie rozstrzygnięte w
  sesji, bo dokument nie daje podstaw, a każde wymaga decyzji autora:
  **(B1)** Asymetria `throw`/`fail with` dla `op`: ciało `throw X` **spełnia**
  §20 („appears in the `op`'s own `throws:`/`throw`"), ale ciało `fail with X`
  **nie wystarcza** — §6.3 wymaga `X` w nagłówku `on fail`. Dwie równoległe
  konstrukcje, dwie różne reguły. Celowe (błąd zwracany jest częścią sygnatury,
  wyjątek nie) czy artefakt?
  **(B2)** `delivery:` — §7 mówi „the value catalog is open the way §5.1
  constraint names are", a §19 rezerwuje `guaranteed` na później. W otwartym
  katalogu rezerwacja nic nie znaczy: `delivery: guaranteed` już dziś przechodzi
  jako wartość nieznana katalogowi.
  **(B3)** Czy `-> void on fail X` jest legalne dla zwykłej operacji? Zwrot
  `void on fail` nie pada w dokumencie ani razu; §6.3 mówi tylko „after the
  return type", nie wyliczając dopuszczalnych typów. Punkt 6 sesji celowo tego
  nie przesądził — naprawiono jedynie fałszywe uzasadnienie w §10.
  **(B4)** `delegates` a `extends`: §11.5 i §15.2 dają identycznie „gołe"
  nagłówki. Co znaczy nadpisanie operacji rodzica delegatem? Dokument milczy.
  **(B5)** Propagacja `deferred` (§14) mówi wyłącznie o `call`. A `return
  .method(args)` (§13 — „call rules apply") i `use <component>` (§13 — jawnie
  bez propagacji wyjątków, o `deferred` cisza)?
  **(B6)** `tool` vs `part` (§9) — rozróżnienie starannie uzasadnione, ale
  jedyna konsekwencja to „Tooling **may** summarize a `tool` dependency to its
  headers". Czy ma z niego kiedyś wyniknąć reguła diagnostyczna (np. `part`
  obowiązkowo w grafie zależności, `tool` opcjonalnie), czy zostaje czystą
  dokumentacją?
  Skutki po decyzji: B1 → §6.2/§6.3/§20/§18; B2 → §7/§19; B3 → §6.3/§11.1;
  B4 → §11.5/§15.2/§18; B5 → §14/§13; B6 → §9/§8.2/§18.

## Zawieszone

- [ ] **(Odłożone na czas nieoznaczony — decyzja właściciela 2026-08-16.)**
  **Review markers (`>:` `>+` `>-` `>~` `>?` `>!`)** — tryb recenzji inline:
  recenzent duplikuje linię pod oryginałem z prefiksem i edytuje; tooling robi
  diff AST obu linii, stosuje mechaniczne (rename/retype/parametry z propagacją
  po całym katalogu), resztę oznacza `>!` dla AI/autora. Decyzje z sesji
  2026-08-15 spisane w `spec/hhhop-review.md` (Draft 0, do przeglądu; wszystkie
  pytania z rundy rozstrzygnięte, nowe z implementacji wracają tutaj). Po
  akceptacji: parser (nowy rodzaj linii), linter (dwa widoki), `hhhop apply` /
  `--dry-run` / `hhhop review`, ewentualnie odsyłacz w spec v1 §19.

## Obserwacje bez akcji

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
- **Zarzuty sprawdzone i odrzucone w review 2026-08-21** — spisane, żeby nie
  wracały w kolejnych przeglądach:
  **§12.9** („sekcja złożona z jednego odesłania") — **nie usuwać**. Spis treści
  dokumentu sięga tylko poziomu `##`, więc §12.9 jest jedynym miejscem, gdzie
  czytelnik przeglądający §12 dowiaduje się, że `uses:`/`listens:`/`states:` też
  są sekcjami kontraktowymi. Do tego usunięcie przenumerowałoby §12.10–§12.14,
  na które odsyła kilkanaście miejsc, w tym sześć wierszy §18.
  **Uzasadnienia decyzji w tekście normatywnym** — z czterech kandydatów trzy
  realnie pracują i zostają: §2 „whole-directory model is provisional"
  (ostrzeżenie o statusie), §8 „catalog of kinds is not yet closed" (niesie
  kryterium rozszerzania, którego Appendix B nie podaje), §5.1 „purely for
  illustration" (tłumaczy sztuczny wygląd przykładu). Usunięto tylko historię
  odrzucenia YAML-a z §5.5.
  **`struct Item` w dwóch kształtach** (§5.4 `wrapAsGift bool?` vs Appendix A
  `wrapAsGift bool = false`) — **zostawić**. To osobne ilustracje w osobnych
  sekcjach, nie jeden korpus; §2 do bloków przykładowych w dokumencie o hhhop
  się nie stosuje. Ujednolicenie odebrałoby Appendixowi jedyny przykład
  wartości domyślnej w polu struktury.
  **Sprawdzone, nie są usterkami:** `Self` vs `self` (konsekwentne z regułą
  wielkości liter); dopuszczenie TS-owego `readonly` przy zakazie `| null`
  (inne osie — mutowalność vs nieobecność, §11.4 mówi to wprost); wiersz §18
  o `throws:` niezawężony do `fn`/`hlpr`, w odróżnieniu od wiersza o `on fail`
  (odesłania są spójne z §6.2/§6.3 — pozostaje pytanie B1, nie usterka).

