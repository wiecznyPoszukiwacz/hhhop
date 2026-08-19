# hhhop — rejestr szarej strefy

Rzeczy **legalne-bo-niezakazane**: konstrukcje, których `hhhop-spec-v1.md`
nie opisuje ani nie zabrania, a praktyka już ich użyła. Ten dokument jest
**nienormatywny** — nie zmienia języka, tylko rejestruje świadome
niedopowiedzenia, żeby następny autor nie odkrywał ich od zera, a przyszła
rewizja spec miała gotową listę kandydatów.

Wpis przenosi się do spec (i znika stąd), gdy pojawi się drugi–trzeci
przypadek użycia pokazujący, czego naprawdę trzeba — do tego czasu
obowiązuje zasada: rób jak w przykładzie z wpisu, resztę dopowiadaj prozą.

## Szablon wpisu

```
## <tytuł>
- Status: szara strefa od <data>; decyzja właściciela: odłożone
- Spec: <sekcje, których dotyka>
- Przypadek: <gdzie w praktyce to wystąpiło>
- Obejście: <jak to dziś zapisywać>
- Kandydaci na rozstrzygnięcie: <opcje, gdy wróci temat>
```

---

## MaybeAsync: wynik sync-albo-Promise (eskalacja do async w runtime)

- **Status:** szara strefa od 2026-08-16; decyzja właściciela: odłożone do
  drugiego przypadku użycia.
- **Spec:** §14 (`deferred`), §6.2 (ZodAsyncError-podobne błędy trybu).
- **Przypadek:** `lab/zod-hhhop/base.hhhop` / `parse.hhhop` — rdzeń zod jest
  sync-first: `run()`/`check()` zwracają wynik synchronicznie, Promise
  pojawia się dopiero, gdy schemat/check faktycznie jest asynchroniczny,
  a reszta pipeline'u doczepia się wtedy łańcuchem. Statyczne `deferred`
  (wszystko albo nic + propagacja §14) tego nie wyraża.
- **Obejście** (przyjęte w zod-hhhop): `type MaybeAsyncPayload IMPL` + proza
  o eskalacji przy operacjach, które ją robią; publiczne punkty wejścia
  rozcięte na pary sync/async (`parse` rzuca `ZodAsyncError`, gdy spod spodu
  wyjdzie Promise; `parseAsync` jako zwykłe `deferred`).
- **Analiza wzorców klienta** (do wykorzystania przy projektowaniu):
  - **A. Zawsze await** (klient async): poprawne i najprostsze — `await` na
    wartości sync jest przezroczysty; koszt: mikrotask na gorącej ścieżce,
    dlatego zod tak nie robi.
  - **B. Sprawdź i rozgałęź** (klient sync-first): `instanceof Promise`,
    fast path sync / doczepienie `.then(...)`; wydajne, ale zaraźliwe —
    wynik wołającego sam staje się „może-odroczony" (propagacja jak §14).
  - **C. Granica trybu** (klient ściśle sync): gałąź async jest odrzucana
    z błędem użycia (`ZodAsyncError`, „użyj parseAsync") — tak duality
    kończy się na publicznym brzegu API.
- **Kandydaci na rozstrzygnięcie:** (wiodący) `-> deferred? T` — trzeci tryb
  wołania z regułami: wołający deferred może zawsze await albo rozgałęzić;
  wołający sync MUSI zadeklarować obsługę gałęzi odroczonej (błąd albo sam
  staje się `deferred?`); „odkażenie" tylko przez await lub granicę trybu.
  Alternatywa: unia `T | deferred T` (cięższa algebra typów). Wymaga:
  propagacja §14, kompozycje z `on fail`/`view`, zakazy na `api`, diagnostyki.

## Bus per instancja i dynamiczne nazwy eventów

- **Status:** szara strefa od 2026-08-16; decyzja właściciela: odłożone do
  drugiego przypadku użycia.
- **Spec:** §7 (bus/channel/event), §17 (`listens:`/`when`).
- **Przypadek:** `lab/commander-hhhop/command.hhhop` — `Command` dziedziczy
  po Node'owym `EventEmitter`: każda instancja ma własny emiter i słucha
  samej siebie (`addOption` subskrybuje na `this`, `parseOptions` emituje),
  a nazwy zdarzeń są sklejane z danych runtime (`'option:' + name`), więc
  rodziny eventów nie da się wyliczyć deklaratywnie.
- **Obejście** (przyjęte w commander-hhhop):
  - `bus SelfEmitter` z prozą „strictly per-instance" — granularność busa
    (singleton procesu vs per instancja) opisuje proza przy deklaracji;
  - samosłuchanie: komponent normalnie deklaruje `listens:` + `when` na
    kanale nad takim busem;
  - rodzina zdarzeń kluczowanych runtime = **jedna** deklaracja `event`
    (`event OptionSeen string? via commandEvents`), tożsamość (która opcja)
    jedzie w payloadzie lub obok, kluczowanie opisuje proza.
- **Kandydaci na rozstrzygnięcie:** (a) akapit „granularity and identity"
  w §7 sankcjonujący powyższe; (b) mechanizm formalny — modyfikator
  granularności busa (`per instance`?) i/lub szablony nazw eventów;
  (c) uznanie, że emiter wewnętrzny to nie messaging §7, tylko szczegół
  implementacji, i zapis krokami zamiast eventami.

## Dualna konwencja callback/promise (arność jako dyskryminator)

- **Status:** szara strefa od 2026-08-16; decyzja właściciela: odłożone.
- **Spec:** §4 (typy funkcyjne), §14 (`deferred`); pokrewny wpis: MaybeAsync
  (tam dualność dotyczy wartości ZWRACANYCH, tu funkcji PRZYJMOWANYCH).
- **Przypadek:** `lab/fastify-hhhop/hooks.hhhop` i `plugins.hhhop` — każdy
  hook i plugin fastify działa w jednym z dwóch stylów: callbackowym
  (dodatkowy parametr `done`, kontynuacja przez wywołanie) albo
  promise'owym (zwrócony thenable jest awaitowany). Rozróżnia je ARNOŚĆ
  zadeklarowanej funkcji — i jest ona częścią kontraktu: fastify wręcz
  odrzuca przy rejestracji async fn deklarującą także `done`
  (`FST_ERR_HOOK_INVALID_ASYNC_HANDLER`). hhhop nie ma pojęcia
  arności-jako-dyskryminatora ani unii typów funkcyjnych po arności.
- **Obejście** (przyjęte w fastify-hhhop): typ hooka zapisany w jednym
  wariancie (`fn(...) -> void` / `-> deferred void`), dualna konwencja
  i reguła arności opisane raz prozą w nagłówku pliku, egzekwowanie
  w `throws`/`must` przy rejestracji.
- **Kandydaci na rozstrzygnięcie:** (a) uznać prozę za docelową (konwencja
  wywołań to sprawa reference lang, nie kontraktu); (b) unia typów
  funkcyjnych `fn(A) -> R | fn(A, Done) -> void` z regułą, że implementacja
  wybiera wariant; (c) modyfikator w rodzaju `continuable fn(...)`.
  Rozstrzygać razem z MaybeAsync — to dwie strony tej samej granicy
  sync/async.

## Thenable nie będący `deferred` (obiekt awaitowalny)

- **Status:** szara strefa od 2026-08-16; decyzja właściciela: odłożone.
- **Spec:** §14 (`deferred`), §5 (typy).
- **Przypadek:** `lab/fastify-hhhop/request-reply.hhhop` (`#ReplyThenable`)
  — `Reply` jest obiektem, na którym można `await`: rozwiązuje się, gdy
  strumień odpowiedzi się zakończy (przedwczesne zerwanie przez klienta
  liczy się jako sukces). To umożliwia idiom `return reply` w async
  handlerze. `Reply` nie jest `deferred T` — to zwykły obiekt z dodatkową
  zdolnością bycia awaitowanym, o własnej semantyce rozwiązania.
- **Obejście** (przyjęte w fastify-hhhop): klasa zapisana normalnie,
  awaitowalność i jej semantyka opisane prozą przy etykiecie
  `#ReplyThenable`.
- **Kandydaci na rozstrzygnięcie:** (a) proza wystarcza (awaitowalność to
  cecha kontraktu opisywalna słowami, nie typem); (b) marker na klasie
  w rodzaju `awaitable ~ <co znaczy rozwiązanie>`; (c) zakaz — uznać takie
  API za wymagające rozcięcia na obiekt + jawną operację `-> deferred void`.

## Wielolinijkowa unia pod `type` (linie kontynuacji od `|`)

- **Status:** szara strefa od 2026-08-16; zarejestrowana przy triage'u
  feedbacku 2026-08-19, bez decyzji właściciela.
- **Spec:** §5.2 (unie — przykłady wyłącznie jednoliniowe), §3.1/§3 (linie
  logiczne; sklejanie kontynuacji zdefiniowane tylko dla `->`).
- **Przypadek:** `lab/zod-hhhop/issues.hhhop:143` — `type Issue` z 11
  wariantami; kontynuacje wcięte, każda zaczyna się od `|`.
- **Obejście:** parser hhhop-cli (od 0.2.0) skleja takie linie i korpus
  zod-hhhop na tym polega — pisać jak w przykładzie: kontynuacja wcięta,
  `|` na początku linii; spec tego nie sankcjonuje.
- **Kandydaci na rozstrzygnięcie:** (a) usankcjonować w §3 regułę
  kontynuacji „wcięta linia zaczynająca się od `|` dokleja się do
  poprzedniej" (analogia do `->`; domknąć precedencję z luką 7);
  (b) blokowa forma unii (warianty jako wcięte linie pod nagłówkiem
  `type`, bez `|`); (c) cofnąć zachowanie parsera i wymusić jedną linię
  (bolesne przy uniach struktur — kierunek „unia struktur zamiast
  variantów" wręcz je mnoży).

## Label a wielolinijkowa proza

- **Status:** szara strefa od 2026-08-17 (sesja l0-dart §4.1);
  zarejestrowana przy triage'u 2026-08-19, bez decyzji właściciela.
- **Spec:** §3.5 (etykiety — duplikat labela to błąd), §3.3 (proza).
- **Przypadek:** `l0-dart/spec.hhhop` — gwarancja z labelem
  `#FirstErrWins` nie mieściła się w jednej linii; naturalny odruch
  (powtórzyć label w drugiej linii) to błąd duplicate label.
- **Obejście:** jedna długa linia — brak składni kontynuacji dla linii
  z labelem.
- **Kandydaci na rozstrzygnięcie:** (a) kontynuacja `->` obejmuje linię
  z labelem; (b) wcięta proza pod linią z labelem „należy" do labela;
  (c) status quo + zdanie w §3.5, że label wymaga jednej linii.

## Czy `throw` łamie `guarantees purity`

- **Status:** szara strefa od 2026-08-17 (sesja l0-dart §4.2, jawny
  kandydat do tego rejestru); zarejestrowana przy triage'u 2026-08-19.
- **Spec:** §12.2 (`purity`), §8 (`utility` — implicit purity wszystkich
  członków), §6.2 (`throw`).
- **Przypadek:** `l0-dart/spec.hhhop` — `utility` wymusza implicit
  purity, a `unwrap`/`unwrapErr` rzucają wyjątki; spec milczy, czy
  rzucenie wyjątku jest efektem.
- **Obejście:** przyjęta intuicja „nie łamie" (wyjątek to wynik, nie
  efekt uboczny) — bez sankcji spec.
- **Kandydaci na rozstrzygnięcie:** (a) zdanie przy definicji `purity`
  w §12.2: „throw nie jest efektem" (zgodne z intuicją sesji);
  (b) przeciwnie — wymagać `semi-purity` przy `throw`; (c) rozróżnić
  wyjątki kontraktowe (`throws:`) od awarii środowiska.

## Anonimowe structy w typach parametrów

- **Status:** szara strefa od 2026-08-17 (sesja s2-serene §5);
  zarejestrowana przy triage'u 2026-08-19, bez decyzji właściciela.
- **Spec:** §5.4 (zna wyłącznie nazwane `struct`), §5.1/§4 (baza TS
  verbatim „przemyca" składnię literału).
- **Przypadek:** `s2-serene/doc/architecture.hhhop` — parametr
  `documents {uid DocumentPointer, document Document}[]`.
- **Obejście:** pisać jak w przykładzie (TS verbatim) i liczyć się
  z tym, że optionalność pól, słownik `param` i diagnostyki nie są
  zdefiniowane dla literału.
- **Kandydaci na rozstrzygnięcie:** (a) zalegalizować z definicją
  (składnia pól jak w `struct`, bez zagnieżdżania sekcji);
  (b) jawnie zakazać — wymóg nazwanego `struct` (koszt: jednorazowe
  typy, ten sam problem co constrainty na polach — punkt w TODO);
  (c) dopuścić tylko w `api`/serializacji.
