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
