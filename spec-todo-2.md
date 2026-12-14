# spec TODO 2

Kandydaci na punkty do sesji nad `spec/hhhop-spec-v1.2.md`, ciąg dalszy
`spec-todo.md`. To notatnik, nie źródło prawdy: nic tutaj nie jest decyzją
językową, a propozycje są tylko punktem wyjścia do rozmowy.

## Otwarte

Luki wykryte 2026-12-07 w scenariuszu: jedna specyfikacja implementowana
równoprawnie w TypeScripcie, Pythonie, Go i Ruście (przykładowy projekt:
harness agenta AI). Kryterium: koncept zmienia sygnatury albo strukturę w co
najmniej jednym języku docelowym, a w v1.1 da się go zapisać tylko prozą.

Sygnatury i przepływ:

- [x] (2026-12-13) **Wprowadzone: modyfikator `stream` przed typem zwrotnym
  (nowy §11.6), krok `yield`, wywołanie jako podmiot `iterate over` (§13),
  sekcja `pace:` z wartościami `on-demand` / `backpressure` / `unbounded` /
  `lossy` (nowy §12.15); `stream` dozwolony na `api`, `deferred stream` nie.
  Na koniec serii zostają wiersze §18: `yield` poza operacją `stream`;
  `return <value>` w operacji `stream`; `self` albo `never` jako typ elementu;
  `pace:` pod operacją bez `stream`; puste `pace:`; wartość `pace:` spoza
  listy.** Oryginalny punkt:
  **Ciąg wartości: generator, iterator, strumień** (§11, §13, §14). Operacja
  zwraca jedną wartość (`-> T`), jedną później (`-> deferred T`) albo całą
  kolekcję (`-> T[]`); nie może zwrócić wartości produkowanych leniwie ani
  napływających w czasie. §13 ma `iterate over` (konsumpcję), ale nie ma
  kroku oddającego kolejną wartość. Obejścia: typ języka referencyjnego
  (`AsyncIterable<T>`) wiąże spec z TypeScriptem; eventy na kanale (§7) nie
  są związane z wywołaniem. Propozycja: modyfikator typu zwrotnego
  analogiczny do `deferred` plus krok oddający wartość.
- [x] (2026-12-13) **Punkt podzielony na trzy. 2a wykonane: nazwana gwarancja
  `guarantees cancellation` (§12.2, §20, §21.1) — anulowanie nie jest błędem
  z katalogu, propaguje się w dół, bez reguły statycznej w górę i bez kroku
  `cancel`. 2b wykonane: w `in parallel` pierwszy błąd kończy blok, trwające
  wywołania rodzeństwa z gwarancją anulowania są anulowane, późniejsze błędy
  giną (§14.1, §20). 2c (limit czasu) przeniesione do punktu „Czas", bo
  formalny limit potrzebuje typu odcinka czasu.** Oryginalny punkt:
  **Anulowanie i limit czasu operacji** (§14, §14.1). Brak obu pojęć. §14.1
  zostawia implementorowi, czy po błędzie jednej gałęzi `in parallel`
  pozostałe są porzucane i który błąd opuszcza blok. To pojęcie najmocniej
  zmienia sygnatury (`context.Context`, `AbortSignal`, token). Propozycja:
  oznaczenie operacji jako anulowalnej, bez wskazania mechanizmu, z regułą
  propagacji jak dla `deferred`.
- [x] (2026-12-13) **Wprowadzone: deklaracja `variant` (nowy §5.12; jeden typ
  ładunku na przypadek, parametry typu dozwolone), krok `match` z liniami
  `case … as …` i `else` (§13), działający też na `enum`; niepełne pokrycie
  jest błędem. Zostaje: przykład `type Result<T>` w §5.10 nadal z
  dyskryminatorem z TypeScriptu (do przepisania osobno). Na koniec serii
  wiersze §18: powtórzona nazwa przypadku; `match` bez pełnego pokrycia i bez
  `else`; `case` z nazwą spoza wariantu; `as` przy przypadku bez ładunku.**
  Oryginalny punkt:
  **Wariant „jedno z" bez dyskryminatora** (§5.2, §5.3, §13). Unia `|`
  pozwala zapisać unię structów, ale rozróżnialność w runtime nie jest
  pojęciem języka (ma ją tylko wynik `on fail`, §6.3). `enum` ma bazę
  wyłącznie `string` / `integer`, bez payloadu; §13 nie ma rozgałęzienia po
  wariancie. Dyskryminator trzeba pożyczać z TypeScriptu jako typ literałowy
  w polu (tak robi `Result<T>` w §5.10). Propozycja: zamknięty wariant z
  nazwanymi przypadkami i payloadem plus krok rozgałęziający po przypadku.
- [x] (2026-12-13) **Wprowadzone: akapit „What "thrown" means" w §6.2 —
  `throw` to kontrakt (błąd poza wartością zwracaną, propagowany domyślnie),
  mechanizm wybiera implementor, `panic` nie jest realizacją `throw`; akapit
  w §21.1 dla języków bez wyjątków. Bez wpisu w §20 i bez zmiany słów.**
  Oryginalny punkt:
  **`throws:` nie jest neutralne wobec mechanizmu** (§6.2, §21.1). §6.2 mówi
  „raise", „thrown" i nie ma zdania o swobodzie implementora, jakie mają
  `deferred` (§14) i `T?` (§5.8); §21.1 mapuje `on fail`, a o `throws:`
  milczy. Czytane ściśle daje w Go i Ruście `panic`. Propozycja: zdanie w
  §6.2 („błąd poza wartością zwracaną, propagowany domyślnie; mechanizm
  wybiera implementor") i wiersz w §21.1 dla języków bez wyjątków.
- [x] (2026-12-13) **Wprowadzone: akapit „In a language with one error
  channel" w §6.3 — rozróżnienie trzyma spec, nie runtime; implementacja
  jest winna tożsamość każdego błędu i zachowanie (rzucony przechodzi w górę,
  zwrócony wychodzi tylko przez `fail with`); postać w typach wybiera
  implementor. Wpis w §20 (zakaz hurtowej propagacji) i podpowiedź w §21.1.**
  Oryginalny punkt:
  **Para `throws:` + `on fail` w językach z jednym kanałem błędu** (§6.3).
  §6.3 podaje łączenie obu mechanizmów jako wzorzec; spec nie mówi, czy
  rozróżnienie ma przetrwać w implementacji i w jakiej postaci (zagnieżdżony
  `Result`, jeden enum z dwiema klasami, rozróżnienie po typie błędu).

Własność, stan i współbieżność:

- [x] (2026-12-13) **Punkt podzielony. 6a wykonane: reguła domyślna w §11.2
  (bez `kept` późniejsza zmiana po stronie wywołującego nie dociera do
  komponentu) i słowo `kept` przed parametrem (§8.1, §11.2, §20, §21.1);
  `taken` (przekazanie własności) odrzucone jako specyficzne dla Rusta. Na
  koniec serii wiersze §18: `kept` jako nazwa parametru; `kept` na `api`.
  6b (member współdzielony między kilku posiadaczy) przeniesione do punktu
  „Bezpieczeństwo współbieżne komponentu": poza współbieżnością to tylko
  `Rc`/`Arc` z Rusta. 6c (wskazanie przez identyfikator) odrzucone: da się
  zapisać już dziś memberem o typie identyfikatora i prozą, a formalne
  powiązanie nie zmienia zachowania w żadnym języku. 6d wykonane: zdanie w
  §21.1, że w Ruście zwykła pożyczka spełnia `view`. Zasada przyjęta przy tym
  punkcie dla reszty serii: pojęcie wchodzi do języka tylko wtedy, gdy
  zmienia obserwowalne zachowanie w każdym języku docelowym; rzeczy jednego
  języka idą do §21.1.** Oryginalny punkt:
  **Własność powiązań** (§9, §11.2, §11.4). Jest: kto tworzy i zamyka
  zależność (`managed` / `supplied`), mutacja parametru (`&`), kopia albo
  żywy widok (`view`). Nie ma: zatrzymania referencji po wywołaniu (§11.2
  odsyła do prozy), przekazania własności, współdzielenia między kilku
  posiadaczy, wskazania przez identyfikator zamiast przez obiekt. `view`
  jako twardy wymóg §20 oznacza w Ruście aliasowanie przy mutacji
  (`Rc<RefCell>` albo uchwyt). Propozycja: rodzaj relacji przy memberze i
  parametrze.
- [x] (2026-12-13) **Wprowadzone razem z „Definicja `purity`" z
  `spec-todo.md`: drabina trzech szczebli w §12.2 — `purity` (nic nie
  zmienia i nie czyta niczego zmiennego), nowe `read-only` (nic nie zmienia,
  może czytać stan, zależność, magazyn), `semi-purity` bez zmian; operacja
  stoi najwyżej na jednym. Zmiany w §12.3, §12.11, §21.1 i Appendix A
  (`validateItemId` jest `read-only`). Na koniec serii: dopisać `read-only`
  w trzech istniejących wierszach §18 (efekty + gwarancja, dwie gwarancje
  naraz, `logs:` obok gwarancji) i w wierszu ostrzeżenia o braku
  deklaracji.** Oryginalny punkt:
  **Operacja tylko czytająca stan własny** (§12.2, §12.3). Mutacja parametru
  jest formalna (`&`), mutacja odbiorcy nie; między `guarantees purity` a
  `effects:` brakuje poziomu „czyta stan komponentu, ale go nie zmienia"
  (`&self` / `&mut self`, odbiorca przez wartość albo wskaźnik). Propozycja:
  kolejna nazwana gwarancja. Powiązane z „Definicja `purity`" w
  `spec-todo.md`.
- [x] (2026-12-13) **Wprowadzone: sekcja `concurrency:` na poziomie
  komponentu (nowy §12.16) z wartościami `serial` / `concurrent` /
  `unguarded`; bez sekcji sprawa nieokreślona, z ostrzeżeniem strict dla
  komponentu ze stanem i operacją `deferred` albo handlerem `when`. Zmiany w
  §14.1, §17, §20, §21.1. Member współdzielony (przeniesiony z punktu
  „Własność powiązań") zamknięty zdaniem w §9: `supplied` nie obiecuje
  wyłączności, o równoczesnym użyciu mówi `concurrency:` instancji; bez
  modyfikatora `shared`. Na koniec serii wiersze §18: puste `concurrency:`;
  wartość spoza listy; ostrzeżenie strict o brakującej sekcji.** Oryginalny
  punkt:
  **Bezpieczeństwo współbieżne komponentu** (§14.1, §17). `in parallel`
  opisuje kroki; nic nie mówi, czy operacje komponentu wolno wołać
  równocześnie ani czy handler `when` może wejść w trakcie trwającej
  operacji. Współdzielony stan §14.1 odsyła do prozy. Propozycja: deklaracja
  na poziomie komponentu (bezpieczny przy równoczesnych wywołaniach;
  operacje i handlery wykluczają się wzajemnie). Wymaga decyzji projektowej.
- [x] (2026-12-13) **Wprowadzone: nazwana gwarancja `guarantees atomicity`
  (§12.2, §20, §21.1) — po niepowodzeniu stan komponentu i zadeklarowane
  efekty są jak przed wywołaniem; z `cancellation` anulowanie nie zostawia
  śladu. Blok `atomically` dla grupy kroków odrzucony: grupę wydziela się do
  `fn` z gwarancją.** Oryginalny punkt:
  **Atomowość przy błędzie** (§12.2). Obok `idempotency` nie ma gwarancji
  „po niepowodzeniu stan bez zmian" ani „wszystko albo nic" dla grupy
  kroków. Propozycja: nazwana gwarancja.
- [ ] (Odłożone 2026-12-13) **Bez zmiany w spec. Podział na pakiety nie
  zmienia zachowania w żadnym języku docelowym, a reguła acykliczności jest
  potrzebna dopiero wtedy, gdy grupy istnieją i są mapowane na pakiety.
  Wartość niezależna od języka: granica widoczności wewnątrz produktu,
  sprawdzalna na samym korpusie. Projektować razem z punktem „`import` obcej
  specyfikacji" (wspólne pytania: przestrzeń nazw, poziomy `visibility:`,
  prowizoryczny model katalogu z §2), gdy pojawi się korpus, w którym brak
  granicy realnie przeszkadza.** Oryginalny punkt:
  **Grupowanie komponentów i kierunek zależności** (§2, §12.12, §15.1).
  Korpus jest płaski, `visibility:` ma tylko poziom produktu (§12.12
  zapowiada „per-package"), a acykliczne muszą być tylko grafy relacji, nie
  zależności. Podział na pakiety wymyśla dziś implementor; Go zabrania
  cyklicznych importów między pakietami. Propozycja: nazwana grupa
  komponentów z własnym poziomem widoczności i regułą acykliczności między
  grupami. Wymaga decyzji projektowej.

Typy wspólne (§4), najtańsze do dopisania:

- [ ] (2026-12-13; reszta odłożona) **Wprowadzone tylko: zapis szerokości
  jako argument `min` / `max` na bazie `integer` (`i64`, `u32`, `u64`; §5.1);
  znak wyraża `min 0`, bez słów `signed` / `unsigned`. Odłożone: jak czytać
  `integer` bez zakresu (propozycja z sesji: zakres przenośny ±(2^53 − 1);
  szerszy wymaga deklaracji i zobowiązuje każdą implementację), wymóg
  dokładnego przenoszenia zadeklarowanego zakresu (§20) z podpowiedzią
  mapowania (§21.1), `float` jako 64-bitowa liczba IEEE 754, zachowanie przy
  przepełnieniu.** Oryginalny punkt:
  **Reprezentacja liczb** (§4, §5.1). Są `integer` i `float` z ograniczeniami
  zakresu; brak szerokości, znaku i zachowania przy przepełnieniu.
  Identyfikator 64-bitowy mieści się w Go i Ruście, w TS traci precyzję
  powyżej 2^53. Propozycja: reguła czytania `integer` bez ograniczeń albo
  ograniczenie wyrażone szerokością.
- [x] (2026-12-13) **Wprowadzone: typ wspólny `bytes` (§4, §5), uznany za
  serializowalny na granicy `api` (§8.1); kodowanie w formacie tekstowym to
  decyzja implementora z podpowiedzią base64 w §21.1. Bez ograniczeń długości
  w katalogu §5.1.** Oryginalny punkt:
  **Dane binarne** (§4). Brak typu bajtów wśród typów wspólnych. Propozycja:
  `bytes`.
- [x] (2026-12-13) **Wprowadzone: typy wspólne `instant` i `duration` (§4,
  §5, §8.1, §21.1), abstrakcyjne, z literałem odcinka czasu (`ms`, `s`,
  `min`, `h`); `instant` bez literału. Limit czasu operacji (przeniesiony z
  punktu o anulowaniu) zamknięty jedną regułą w §12.2 i §20: kto przestaje
  czekać na operację z `guarantees cancellation`, ten ją anuluje; sam limit
  zostaje prozą wskazującą stałą typu `duration`. Odłożona alternatywa:
  formalny krok `call … within <duration>` z handlerem `on timeout`, gdyby
  limity zapisane prozą okazały się niewystarczające. Przykłady z `Millis` w
  §11.2 zostają bez zmian.** Oryginalny punkt:
  **Czas** (§4). Brak typu chwili i typu odcinka czasu; przykłady używają
  własnego `Millis` i `Date.now()` w fence (§3.4, §11.2). Potrzebne też do
  limitu czasu operacji. Propozycja: dwa typy wspólne.

Oznaczenia i styk ze środowiskiem:

- [x] (2026-12-13) **Wprowadzone: ograniczenie `secret` w katalogu §5.1 (każda
  baza) — wartość nie może wypłynąć przypadkiem (log, komunikat błędu, ślad,
  zrzut diagnostyczny), ale podróżuje tam, gdzie kontrakt ją wprost wysyła.
  Zmiany w §12.11, §20, §21.1. Typ `Secret<T>` odrzucony przez użytkownika:
  tajność to sposób postępowania, nie typ.** Oryginalny punkt:
  **Dane wrażliwe** (§12.11). Jest `logs:`, nie ma oznaczenia typu lub pola
  „nigdy nie logować ani nie serializować" (np. klucze API). Propozycja:
  znacznik na typie lub polu, respektowany przez `logs:`.
- [x] (2026-12-13) **Pominięte decyzją użytkownika, bez zmiany w spec.
  Propozycja z sesji, niewprowadzona: start programu jako parametry `init`
  ze źródłem opisanym prozą w `params:` oraz sekcja `exit:` z kodami
  wyjścia.** Oryginalny punkt:
  **Interfejs programu wykonywalnego** (§8). `executable` to tylko „a binary
  to run", `app` obsługuje sygnały; argumenty wywołania, kody wyjścia,
  zmienne środowiskowe i konfiguracja dostarczana przy starcie nie mają
  zapisu. Propozycja: sekcje `executable` / `app` opisujące wejście i
  wyjście procesu.

Profil wielojęzyczny:

- [x] (2026-12-13) **Pominięte decyzją użytkownika, bez zmiany w spec.
  Ocena z sesji: przykładu rozjazdu w TS nie da się zbudować, więc to nie
  jest zmiana języka; profil byłby zestawem reguł lintera (narzędzia).
  Propozycja niewprowadzona: akapit w §21.1 z przekładem `extends`/`super`,
  przeciążeń i typów TS na języki, które ich nie mają.** Oryginalny punkt:
  **Konstrukcje bez idiomatycznego odpowiednika we wszystkich czterech
  językach** (§4, §11.3, §15.2). `extends` z `super` (Go i Rust nie mają
  dziedziczenia implementacji), przeciążanie operacji (nie mają go Go, Rust
  ani Python), słownik typów brany dosłownie z TypeScriptu (`Map`, `Record`,
  typy literałowe). Do rozważenia: profil hhhop, czyli podzbiór bez tych
  konstrukcji.
- [ ] (Odłożone 2026-12-13) **Bez zmiany w spec; luka pozostaje zapisana w
  §19. Różnica między komponentem parametrycznym a obejściem z §5.10
  (parametry typu na operacjach) jest widoczna tylko w czasie kompilacji,
  nie w zachowaniu. Wrócić, gdy realny korpus pokaże komponent, którego
  obejście nie wyraża.** Oryginalny punkt:
  **Generyki bez ograniczeń i bez komponentów parametrycznych** (§5.10, §19).
  Luka znana i świadomie odłożona w §19; odnotowana, bo generyczny komponent
  jest naturalny we wszystkich czterech językach.

Z rozmowy o zgodności API między usługami (2026-12-09):

- [ ] (Odłożone 2026-12-13 decyzją użytkownika) **Bez zmiany w spec.
  Propozycja z sesji, niewprowadzona: pola spoza deklaracji nie są błędem i
  nie przechodzą przez konwersję (wynik ma dokładnie pola zadeklarowane) —
  akapit w §5.4, dopisek w wierszu `convert` w §13, wpis w §20; tryb ścisły
  prozą. To domyślne zachowanie zod, pydantic, `encoding/json` i serde.**
  Oryginalny punkt:
  **`convert` a pola spoza deklaracji** (§5.4, §8.1, §13). Spec nie
  rozstrzyga, czy walidacja struktury odrzuca pola, których deklaracja nie
  wymienia. Od tego zależy, czy klient deklarujący tylko używane pola
  odpowiedzi jest poprawny, czy implementor zrobi walidator ścisły. Obok
  „Błąd z `convert`" w `spec-todo.md`.
- [ ] (Odłożone 2026-12-13) **Bez zmiany w spec. Rozstrzygać łącznie z
  punktem „`convert` a pola spoza deklaracji": jeśli pola spoza deklaracji
  są pomijane, każda struktura jest poprawnym widokiem częściowym, a
  znacznik tylko odróżnia świadome pominięcie od przeoczenia (wystarczy
  proza); jeśli konwersja jest ścisła, znacznik staje się konieczny.**
  Oryginalny punkt:
  **Częściowy widok cudzego typu** (§3.6, §5.4). Brak oznaczenia „ta
  struktura świadomie pomija resztę pól". Końcowy placeholder w `struct`
  znaczy co innego („further fields, the decision's owner decides"), a
  `external` jest częściowy tylko co do memberów. Oznaczenie odróżniałoby
  świadome pominięcie od przeoczenia.

Z lektury spec (2026-12-09):

- [x] (2026-12-13) **Wprowadzone: `interface` jest rodzajem komponentu
  (wiersz w tabeli §8). `visibility:` i `stage:` dozwolone, polityka
  `additions:` go obejmuje, własnej sekcji `uses:` nie ma i jest zwolniony z
  ostrzeżenia o pustej liście zależności. Decyzja użytkownika: interfejs
  może być celem zależności (`uses:`, `call`, typ `tool`/`part`) — znaczy
  „jakiś komponent implementujący lub spełniający interfejs, spec nie mówi
  który"; komponent polega tylko na tym, co interfejs deklaruje (§8.2).
  Wiersz §18 dla `steps:` w interfejsie istnieje; pozostałe ograniczenia
  §15.3 (inne membery, inne sekcje) nie są w tekście nazwane błędem i
  wiersza nie mają — do oceny przez weryfikatora.**
  Oryginalny punkt:
  **Status `interface` względem „component"** (§8, §15.3). §15.3 opisuje
  interfejs „like a class", ale tabela rodzajów w §8 go nie zawiera, a
  „component" jest zdefiniowany jako deklaracja z tej tabeli. Nie wiadomo,
  czy reguły dla komponentów (`visibility:`, `uses:`, ostrzeżenie o pustej
  liście zależności, polityka `additions:`) go obejmują.

Propozycja funkcji z rozmowy o łączeniu specyfikacji usług (2026-12-09):

- [ ] (Odłożone 2026-12-13) **Bez zmiany w spec; `import` zostaje
  zarezerwowany (§2, §19). Ocena z sesji: zysk to sprawdzanie zgodności
  dwóch specyfikacji, nie zachowanie implementacji, więc najpierw tańsza
  droga — narzędzie zestawiające `external` jednej usługi z `api` drugiej.
  Przy powrocie zacząć od najwęższej postaci (jedna linia w pliku głównym,
  tylko powierzchnia publiczna, przestrzeń nazw) i projektować razem z
  odłożonym punktem 10; przypinanie wersji wymaga wersjonowania korpusu,
  którego §19 jeszcze nie ma.** Oryginalny punkt:
  **`import` obcej specyfikacji** (§2, §12.12, §19). Mając spec jednej
  usługi, przy projektowaniu drugiej nie da się go dołączyć: `import` jest
  tylko zarezerwowane, a dwa korpusy zlane w jeden katalog dają dwa `app` i
  kolizje nazw. Propozycja: import, nie include — tylko powierzchnia
  publiczna (§12.12: `api`, komponenty `visibility: public` i ich
  domknięcie), z przestrzenią nazw, jedną linią w pliku głównym
  (`import Orders from ../orders`, potem `Orders.Item`,
  `call Orders.OrdersApi.create()`). Zysk: sprawdzanie kontraktu między
  usługami (obsługa błędów z `on fail` importowanej usługi, zgodność `when`
  z typem jej zdarzenia) i zwarty kontekst dla implementora. Do
  rozstrzygnięcia: import z katalogu widzi zawsze najnowszy stan, więc
  potrzebny też import z przypiętego artefaktu; kto deklaruje `bus` i
  `channel` wspólne dla obu usług (trzeci korpus; ten sam import dochodzący
  dwiema drogami liczy się jako jeden); rozróżnienie importu usługi zdalnej
  (`api` i zdarzenia) od importu biblioteki (publiczne klasy). Tańsza droga
  bez zmiany języka, do zrobienia wcześniej: narzędzie zestawiające
  `external` jednej usługi z `api` drugiej.

Redakcyjne, z lektury spec (2026-12-09):

- [x] (2026-12-13) **Decyzja użytkownika: zmiany z tej sesji tworzą wersję
  1.2. Nowy plik `spec/hhhop-spec-v1.2.md` z nagłówkiem „Version 1.2" jest
  źródłem prawdy; `spec/hhhop-spec-v1.1.md` wrócił do stanu zatwierdzonego i
  jest zamrożonym snapshotem (jego nagłówek „Version 1" zostaje, jak w
  v1.0). Wskazania poprawione w `CLAUDE.md`, `README.md` i notatnikach;
  odwołania w `ONBOARDING.md`, `tooling/` i `webpage/` zapisane w
  `tooling-todo.md`.** Oryginalny punkt:
  **Numer wersji w nagłówku** (nagłówek dokumentu). Plik to v1.1, a nagłówek
  mówi „Version 1".
- [x] (2026-12-13) **Wprowadzone: Appendix B pkt 2 odsyła do §8 zamiast
  wyliczać rodzaje; to samo zestarzałe wyliczenie usunięte ze zdania
  definiującego „component" w §8 („every kind alike"). Tabela ma dziś
  dziesięć rodzajów (doszedł `interface`).** Oryginalny punkt:
  **Katalog rodzajów w Appendix B** (Appendix B pkt 2, §8). Punkt wymienia
  `class`/`api`/`component`/`executable`, a tabela w §8 ma dziewięć rodzajów.

Odkryte w sesji 2026-12-13:

- [x] (2026-12-13) **Wprowadzone: akapit w §6.4 — `call` bez handlera na
  błąd zwracany przez wywoływanego zostawia przypadek otwarty i czyta się
  jak `on X -> IMPL` (implementor decyduje i zgłasza wybór), w granicach
  reguł już obowiązujących (bez przekazania wyżej, `op` bez niezadeklarowanego
  wyjątku). Zignorowanie błędu autor zapisuje wprost. Na koniec serii:
  wiersz §18 — ostrzeżenie trybu ścisłego.** Oryginalny punkt:
  **Zwrócony błąd, którego wywołujący nie obsłużył** (§6.3, §6.4). §6.2 mówi,
  że zwrócony błąd nie propaguje się sam, a §6.4, że wywołujący „may (or
  must, where the contract demands it)" opisać obsługę przez `on X`. Nie jest
  powiedziane, co się dzieje, gdy `call` stoi bez `on X` dla błędu z listy
  `on fail` wywoływanego: czy to luka w specyfikacji, czy błąd jest
  połykany, czy decyduje implementor. W językach z jednym kanałem błędu
  (Go, Rust) implementor musi coś z tym błędem zrobić.

Z weryfikacji 2026-12-13 (osobny agent bez prawa edycji, po serii zmian
tworzącej v1.2; numery linii według stanu `spec/hhhop-spec-v1.2.md` z tego
dnia):

Grupa A — sprzeczności wprowadzone przez serię:

- [x] (2026-12-13) **Wprowadzone: `on *` obejmuje każdy błąd wywoływanego,
  rzucony i zwrócony; zwrócony błąd objęty przez `on *` jest obsłużony, nie
  otwarty.** Oryginalny punkt:
  **W1. `on *` a błędy zwrócone** (§6.4). Akapit o nieobsłużonym błędzie
  zwróconym kontra `on *`, które według tekstu obejmowało tylko wyjątki; w
  przykładzie pod spodem `on *` nie obejmowało wtedy niczego.
- [x] (2026-12-13) **Wprowadzone: zdanie w §6.2 rozróżnia `fn` / `hlpr`
  (bez pisania czegokolwiek) i `op` (przez deklarację). §6.3 mówi o
  zachowaniu w czasie wykonania i zostaje; §6.4 ma już zastrzeżenie.
  Użytkownik zapytał o ciężar reguły „`op` deklaruje każdy wyjątek" —
  reguła jest sprzed serii i zostaje; ewentualne grupy błędów to osobna
  decyzja, niezapisana jako punkt.** Oryginalny punkt:
  **W2. „Wyjątek nieobsłużony leci wyżej" bez zastrzeżenia** (§6.2, §6.3,
  §6.4 kontra §20). Napisane trzy razy bezwarunkowo, choć `op` musi wyjątek
  zadeklarować.
- [x] (2026-12-13) **Wprowadzone: wpis §20 dostał wyjątek z §12.16 —
  operacje niczego niezmieniające mogą się nakładać między sobą, nigdy z
  taką, która zmienia. §12.16 bez zmian.** Oryginalny punkt:
  **W3. `serial` w §20 kontra §12.16.** §20: jedno wywołanie naraz; §12.16:
  operacje `purity` / `read-only` mogą się nakładać.
- [x] (2026-12-13) **Wprowadzone: `secret` wyjęte z tabeli ograniczeń
  (stoi ponad nią, dla każdej bazy); oba zdania o prozie pod bazą spoza
  tabeli dostały wyjątek dla `secret` (§5.1, §5.4).** Oryginalny punkt:
  **W4. `secret` „dla każdej bazy"** (§5.1, §5.4). Kontra zdania, że pod bazą
  spoza tabeli linia ograniczenia jest prozą.
- [x] (2026-12-13) **Wprowadzone w §15.3: interfejs może mieć `example:`,
  `protocol:`, `concurrency:` i `additions:` (obok `invariants:`,
  `visibility:`, `stage:`) oraz lokalne `param`, `ref`, `term`; `protocol:`
  i `concurrency:` wiążą każdy komponent implementujący, a scenariusze
  `example:` zachodzą dla każdego z nich. Usunięte twierdzenie „nie ma
  listy zależności"; zostaje zakaz sekcji `uses:`. `protocol:` i `example:`
  dodane decyzją użytkownika. Poza listą: `logs:`, `states:`, `listens:`.**
  Oryginalny punkt:
  **W5. `interface` jako rodzaj komponentu** (§15.3 kontra §12.16, §9, §14.1,
  §5.6, §20.1, §12.4). Nie może mieć `concurrency:`, a ostrzeżenie trybu
  ścisłego go obejmuje i inne sekcje odsyłają do „`concurrency:` zależności";
  zamknięta lista zawartości wyklucza `param`, `ref`, `term`, `additions:`,
  `example:`, `protocol:`, `logs:`; „nie ma listy zależności", choć `call` w
  jego `must:` ją tworzy.
- [x] (2026-12-13) **Wprowadzone (wariant 1, słowa ortogonalne): `&` mówi
  o modyfikacji, `kept` o zatrzymaniu. Zatrzymany obiekt komponent tylko
  czyta; zmieniać go może wyłącznie przy `kept &`, teraz lub później.
  Zmiany w §11.2 i dwóch wpisach §20; pierwszy wpis §20 obowiązuje bez
  wyjątków.** Oryginalny punkt:
  **W6. §20 „parametr bez `&` nie może być modyfikowany" kontra `kept`**
  (§20, §11.2). Przy `kept` bez `&` zmiana jednej strony jest widoczna dla
  drugiej.

Grupa B — luki i zestarzałe wyliczenia po serii:

- **`interface` jako typ membera `managed`** (§8.2 kontra §9). Komponent ma
  utworzyć instancję, a spec nie mówi czego.
- [x] (2026-12-13) **Wprowadzone: z ostrzeżenia o pustej liście zależności
  zwolnione `interface`, `external` i `pattern` (§8.2); ostrzeżenie o braku
  `concurrency:` pomija `pattern` i `external` (§12.16). Sama sekcja
  `concurrency:` na `external` pozostaje legalna.** Oryginalny punkt:
  **„Every kind alike" a `external` i `pattern`** (§8, §8.2, §12.16). Oba
  ostrzeżenia trybu ścisłego (pusta lista zależności, brak `concurrency:`)
  obejmują teraz także te rodzaje; `external CartDb` w Appendix A dostałby
  pierwsze.
- [x] (2026-12-13) **Wprowadzone: tekst §11.6 i §11.2 nazywa trzy zakazy
  błędem; wiersze §18 bez zmian.** Oryginalny punkt:
  **Wiersze §18 z dotkliwością, której tekst nie nazywa** (§11.6, §11.2).
  `yield` poza `stream`, `self` / `never` jako typ elementu, `kept` jako
  nazwa parametru: tekst mówi „legal only" / „cannot", bez słowa „error".
- **Wiersz `match` tylko dla wariantów** (§5.12, §13). Bez rozstrzygnięcia:
  nieznany member wyliczenia, `as <x>` przy wyliczeniu, podmiot niebędący
  wariantem ani wyliczeniem, podmiot prozą (wyczerpania nie da się
  sprawdzić).
- [x] (2026-12-13) **Wprowadzone: wpis §20 obejmuje też stan po odwołaniu
  operacji, gdy ma ona obie gwarancje.** Oryginalny punkt:
  **Wpis §20 o `atomicity` pomija odwołanie operacji** (§20 kontra §12.2).
- [ ] (2026-12-13; reszta odłożona) **Wprowadzone: `concurrency:` na
  liście sekcji deklarowanych raz w głowie `continued` (§8). Odłożone: co
  znaczą dwie sekcje jednowartościowe (`pace:`, `concurrency:`, także
  `stage:`, `visibility:`) powtórzone w jednym miejscu, skoro §12 każe
  powtórzone sekcje sklejać.** Oryginalny punkt:
  **`continued` a `concurrency:`** (§8, §12). Sekcja jednowartościowa, a nie
  ma jej na liście „deklarowane raz w głowie"; nie jest też powiedziane, co
  znaczą dwie wartości `pace:` lub `concurrency:`.
- [x] (2026-12-13) **Wprowadzone: `concurrency:` i parametr `kept` dopisane
  do listy sprzeczności w `utility` (§8) i do wiersza §18; §12.16 mówi
  „takes no section".** Oryginalny punkt:
  **`utility` a `concurrency:` i `kept`** (§8, §18). Oba zakładają instancję
  lub stan, a nie ma ich na liście sprzeczności.
- **Drabina czystości a `emits:` / `emit`, `transition to`, `&`, `kept`**
  (§8, §12.3). §8 odsyła do §12.3, które wymienia tylko `effects:`; nie
  wiadomo, czy te konstrukcje godzą się z `purity` / `read-only`.
- [x] (2026-12-13) **Wprowadzone: obie listy w §14.1 uzupełnione o `match`
  i `case … as`.** Oryginalny punkt:
  **Listy przy `in parallel` nie znają `match`** (§14.1). Gałąź z własnym
  ciałem („an `if`, an `iterate over`") i wiązanie nazw („by `convert` or by
  `iterate over … as`"); `case … as <x>` też wiąże.
- **`iterate over <strumień> … in parallel`** (§13, §14.1 kontra §11.6).
  „Przebiegi nieuporządkowane" kontra „w kolejności wytworzenia elementów".
- **Mniejsze listy** (§11.5 dziedziczony kontrakt delegata bez `pace:`; §3.3
  proza końcowa bez linii przypadku wariantu; §11.4 pozycja `view` bez
  `stream`; §5.5 forma JSON dla `duration` i wartości `variant`).
- **Placeholder jako wartość sekcji** (§12.15, §12.16 kontra §3.6).
  `pace: TBD` jest zarazem „wartością spoza listy" i placeholderem, którego
  narzędzie nie zgłasza; to samo sformułowanie ma już `stage:`.
- **Terminologia.** „variant" w zwykłym sensie (`:1536`, `:2893`) obok słowa
  kluczowego; `read-only` / `readonly`; „thrown error" obok „exception";
  „mechanism" w dwóch znaczeniach; „the linter's strict mode" nigdzie
  niezdefiniowane; „The other three languages" bez listy.
- **„Named guarantees in v1"** (§12.2). Trzy z nich doszły w 1.2.

Grupa C — sprzed serii:

- **`idempotency` bez definicji** (§12.2). Jedyna nazwana gwarancja bez
  akapitu.
- **§14.1 kontra §14 w sprawie `api`.** §14.1 wyprowadza ograniczenie
  `in parallel` w `api` z reguły propagacji, z której §14 `api` zwalnia.
- **Wiersz ostrzeżenia bez tekstu normatywnego** (§18, §14.1). „`in
  parallel` block with a single branch".
- **Przykład `op login(login string, password string)`** (§17, `:2471`).
  Parametr koliduje z nazwą metody (błąd według §9.2).
- **Reguła wielkich liter kontra `term basket, baskets`** (§5, §5.11).
- **Odwołania.** „a header's return type (§11.2)" — to §11.1; metadane §18
  o grafie zależności węższe niż unia z §8.2; §20 wymienia `on X` /
  `on error` bez `on *`.
- **Reguły nazwane błędem bez wiersza §18.** `op` z wyjątkiem ani złapanym,
  ani zadeklarowanym, lub `fail with X` spoza `on fail`; powtórzony nagłówek
  bez `continued`; scenariusz wołający nazwę, która nie jest `op`.
- **Zakazy bez nazwanej dotkliwości i bez wiersza.** Po serii: zawartość
  `interface` poza listą, kolejność `deferred` / `stream` / `view`,
  `guarantees purity` z `-> view`, kolejność efektów przy `atomicity`,
  słowa szerokości poza bazą `integer` i ich zamknięty zbiór, jednostki
  `duration`. Sprzed serii: `~` w nawiasach nagłówka, domyślna proza z prozą
  końcową, „kinds must match" przy `continued`, `on fail` na `init`, goła
  nazwa membera jako wartość domyślna, `protocol:` razem ze `states:`,
  więcej niż jedno `otherwise`.

Grupa D — przykłady, niższy priorytet:

- **Przykłady z nowym ostrzeżeniem trybu ścisłego** (§6.4). `:2475`
  `call self.validateCredentials(...)` bez handlera na
  `InvalidCredentialsError`; linie scenariuszy (§12.5) — nie wiadomo, czy
  ostrzeżenie ich dotyczy.
- **Styl przykładów.** `type Result<T>` z ręcznym dyskryminatorem (§5.10)
  wbrew §5.12; `Millis` tam, gdzie §4 ma dziś `duration`; `fn tokens`
  („internal use") wołane z zewnątrz; `case toolUse as use` wiąże słowo
  kroku `use`.

Luki wykryte 2026-12-13 przy pisaniu Hop by Hop (`spec/hop-by-hop/`):

- [ ] **`idempotency` bez definicji** (§12.2). Lista nazwanych gwarancji
  wymienia sześć słów; pięć z nich (`purity`, `read-only`, `semi-purity`,
  `cancellation`, `atomicity`) ma akapit „`X` means …", a `idempotency`
  występuje tylko w przykładzie składni (`guarantees idempotency:` z prozą
  „no-op if item is not in cart"). Czytelnik nie dowie się ze spec, co
  implementacja obiecuje: ten sam stan po powtórzonym wywołaniu, ten sam
  wynik, czy jedno i drugie; ani względem czego liczy się „to samo
  wywołanie" (argumenty, klucz idempotencji). Do rozstrzygnięcia: akapit
  definicji w §12.2 i ewentualny stosunek do `effects:` (§12.3).
- [ ] **Adres §11.2 przy typie zwrotnym nagłówka** (§3.3). Akapit o prozie
  kończącej linię wymienia „a header's return type (§11.2)", a kształt
  nagłówka z typem zwrotnym opisuje §11.1; §11.2 to formy parametrów
  i o typie zwrotnym mówi tylko końcowa uwaga o `-> void`. Do
  rozstrzygnięcia: poprawić adres na §11.1 albo zostawić, jeśli chodziło
  właśnie o tę uwagę.
- [ ] **Przykład `type R IMPL | null`** (§3.6). Zdanie „Placeholders compose
  with unions" pokazuje typ z `| null`, a §5.8 każe nie pisać `| null` ani
  `| undefined` w typach — nieobecność zapisuje się przez `?`. Do
  rozstrzygnięcia: inny przykład unii (np. `type R IMPL | string`) albo
  `type R IMPL?`, jeśli intencją była opcjonalność.

Luki wykryte 2026-12-14 przy pisaniu hopa 9 (`spec/hop-by-hop/`):

- [ ] **Proza po `throw X`** (§6.3, §13, Appendix A). Przykład `fn tryToStore`
  ma w `should:` linię `throw ConnectionError when can't connect to cart db`,
  a Appendix A linię `throw ConnectionError when storage is unreachable`.
  Tabela §13 zna tylko `throw X`; prozę kończącą krok dopuszcza wprost
  jedynie wiersz `use <component>` (`use Logger ~ for the audit trail`),
  i to z tyldą. Nie wiadomo, czy taka linia to formalny `throw X` z dopisaną
  prozą (wtedy `ConnectionError` wchodzi do efektywnej listy wyjątków, §6.2),
  czy cała jest prozą (wtedy nie wchodzi). Do rozstrzygnięcia: reguła prozy
  po frazie kroku dla wszystkich fraz albo przepisanie obu przykładów na
  `if ~ can't connect to cart db -> throw ConnectionError`. Stan wiedzy:
  spec przeszukana po słowie „trailing", nie przeczytana w całości pod tym
  kątem.
- [ ] **Adres §6.2 przy katalogu błędów** (§12.7). Zdanie „Declared-effect
  lists tying an operation to the error catalog (§6.2) and the event catalog
  (§7)" odsyła do sekcji o rzucaniu, a katalog błędów wprowadza §6.1
  („There is a single catalog of errors"). Do rozstrzygnięcia: poprawić adres
  na §6.1 albo zostawić, jeśli chodziło o znaczenie `throws:`.
- [ ] **Do rozważenia: znieść opcjonalność tyldy** (§3.3, §13). Pomysł
  użytkownika z 2026-12-14, bez podanego uzasadnienia. Dziś tylda jest
  opcjonalna, „when the linter has no doubt the line is prose" (§3.3), a §13
  mówi, że w ciele wszystko poza frazami formalnymi jest prozą „with optional
  `~`". Pytanie: czy każda linia prozy ma się zaczynać od `~`. Poniższe
  punkty to ocena asystenta, nie stanowisko użytkownika. Za: znika zależność
  od tego, w co linter „nie wątpi", czyli kryterium, którego spec nie
  definiuje; granica między frazą formalną a prozą staje się widoczna
  w tekście, co rozstrzyga przypadki takie jak proza po `throw X` powyżej
  i „warunek formalny" z `spec-todo.md`; literówka we frazie formalnej
  przestaje po cichu zamieniać się w prozę. Przeciw: więcej znaków w każdym
  ciele (Appendix A pisze kroki prozą bez tyldy, np. `increase amount in
  cart`), a argument użytkownika z rozmowy o markdownie brzmiał, że każdy
  znak bez treści kontraktu obniża czytelność. Do ustalenia przy okazji:
  zakres (tylko linie prozy czy także proza w miejscu warunku i argumentu,
  §3.3 „Inline prose and its end") oraz los prozy kończącej linię
  deklaracji, która już dziś wymaga tyldy.

Luki wykryte 2026-12-14 przy pisaniu hopów 11–27 (`spec/hop-by-hop/`):

- [ ] **`emits:` jako sekcja poziomu komponentu** (§8, §12.7). Akapit
  o `continued` wymienia `emits:` wśród „component-level list sections
  (`uses:`, `emits:`, `listens:`, `invariants:`)", a §12.7 opisuje `emits:`
  wyłącznie pod operacją i żadna sekcja nie mówi, co znaczyłoby `emits:`
  pod nagłówkiem komponentu. Do rozstrzygnięcia: usunąć `emits:` z tej
  listy albo dopisać w §12.7 znaczenie formy komponentowej.
- [ ] **Ostrzeżenie o jednej gałęzi `in parallel`** (§14.1, §18). Tabela
  ostrzeżeń ma wiersz „`in parallel` block with a single branch" z adresem
  §14.1, ale §14.1 tej reguły nie zawiera — istnieje tylko w lustrze.
  Do rozstrzygnięcia: dopisać zdanie w §14.1 albo usunąć wiersz.
- [ ] **Miejsce uwagi o błędnym przykładzie** (§11.3). Cytat „Invalid
  example — the snippet above is otherwise erroneous: the types `bar` and
  `baz` are not declared" stoi na końcu sekcji, pod przykładem
  `op name() -> string` / `op name(str string) -> self`, a dotyczy
  pierwszego przykładu (`fn foo() -> bar`). Hop 17.1 stawia uwagę pod
  właściwym przykładem; w źródle warto zrobić to samo.

Z rozmowy o zasadności hhhop (2026-12-14):

- [x] (2026-12-14) **Odrzucone przez użytkownika: połączenie hhhop
  z markdownem.** Pomysł wyszedł od użytkownika: pozwolić, żeby dokumenty
  hhhop i markdown mogły się przenikać. Rozważone trzy kształty:
  (a) *hhhop w markdownie*: plik `.md` jako gospodarz, kontrakt w blokach
  kodu z tagiem `hhhop`, wokół zwykły tekst; korpus (§2) czytałby takie
  bloki obok plików `.hhhop`;
  (b) *markdown w hhhop*: formatowanie markdown wewnątrz linii `~` (§3.3)
  i notatek `ref` (§5.7), czyli sprawa wyświetlania, nie języka;
  (c) *jeden zlany format*: nagłówki markdown i wiersze kontraktu na tym
  samym poziomie.
  Asystent rekomendował (a) i odradzał (c). Użytkownik odrzucił pomysł
  w całości i powodu nie podał; poniższe argumenty pochodzą z rozmowy i są
  oceną asystenta, nie uzasadnieniem decyzji.
  Za (a): granica między tym, co wiąże (blok), a narracją (tekst wokół)
  zostaje ostra; uzasadnienia biznesowe i kontekst dostają miejsce poza
  liniami `~`; język się nie zmienia, zmienia się tylko definicja korpusu
  w §2; układ pasuje do roli hhhop jako formatu warstwy kontraktu wewnątrz
  `design.md` z narzędzi typu Spec Kit i Kiro; plik wyświetla się wszędzie.
  Koszty (a): status tekstu poza blokami wymagałby reguły (propozycja: jak
  komentarz z §3.2, bez treści kontraktu), a autorzy i tak mogliby pisać tam
  wymagania niewidoczne dla narzędzi; hhhop sam używa potrójnych grawisów
  (§3.4), więc blok z fragmentem języka referencyjnego trzeba by otaczać
  czterema; słownik `param`, notatki `ref` i `additions:` rozstrzygają się
  po plikach (§2), więc trzeba by ustalić, że bloki jednego `.md` tworzą
  jeden plik; narracja rozrzedza dokument i utrudnia skanowanie wzrokiem,
  co stoi w sprzeczności z argumentem użytkownika z tej samej rozmowy, że
  każdy znak bez treści kontraktu obniża czytelność.
  Przeciw (c): kolizje składni (`#` to etykieta w hhhop i nagłówek
  w markdownie, `-` zaczyna listę, a `->` należy do kroków); opcjonalna
  tylda (§3.3) przestaje wystarczać do odróżnienia prozy kontraktu od
  akapitu; znika odpowiedź na pytanie, co w dokumencie wiąże.
  Stan po decyzji: korpus to nadal wyłącznie pliki `.hhhop` (§2). Proza
  kontraktu stoi w liniach `~`, dłuższe objaśnienia w notatkach `ref`,
  uwagi autora w komentarzach `//`. Nie proponować ponownie, chyba że
  użytkownik sam wróci do tematu.
