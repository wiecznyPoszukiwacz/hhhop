# spec TODO

Kandydaci na punkty do sesji nad `spec/hhhop-spec-v1.1.md`. To notatnik, nie
źródło prawdy: nic tutaj nie jest decyzją językową.

## Otwarte

Miejsca, w których spec milczy — znalezione 2026-11-29 testem skilla `hhhop`:
agent znający wyłącznie skill pisał specyfikację małego backendu notatek i w
tych punktach musiał zgadywać.

- **Wiązanie wyniku `call`** (§13). Jest `call x.m()` i `return .m()`, ale nie
  ma formy „wywołaj, a wynik nazwij i użyj w kolejnych krokach". Obejście dziś:
  linia prozy po wywołaniu.
- **Cel wywołania: nazwa membera czy komponentu** (§9, §13). Przy
  `tool storage NoteStorage` nie wiadomo, czy pisać `call storage.save()`, czy
  `call NoteStorage.save()`. Przykłady używają nazwy komponentu, która nie
  rozróżnia dwóch narzędzi tego samego typu. Przechwytywanie identyfikatorów
  (§13) nie wymienia `tool` ani `part`.
- **Błąd z `convert`** (§13, §20). Krok wymaga walidacji, ale spec nie mówi, co
  powstaje przy jej niepowodzeniu, czy wymaga to zadeklarowanego `error` i czy
  `op` musi to ująć w `throws:`. `add` w Appendix A konwertuje i nic nie
  deklaruje.
- **Definicja `purity`** (§12.2). Zdefiniowane jest tylko `semi-purity`. Nie
  wiadomo, czy czysta jest operacja, która tylko czyta z zewnętrznego magazynu,
  ani operacja zwracająca `view` na stan wewnętrzny.
- **Stan początkowy maszyny stanów** (§16). Brak sposobu na jego oznaczenie;
  nie jest też powiedziane, czy w `states:` może stać proza.
- **Koperta kanału bez treści** (§7). Payload eventu może być `void`; czy typ
  koperty kanału może być `void` albo pominięty — nie jest powiedziane.
- **Kolizja nazwy stanu z nazwą membera** (§9.2, §16). Stan `open` obok
  `op open`: spec nie mówi, czy stany dzielą przestrzeń nazw z memberami.
- **Warunek „formalny"** (§13). `if` przyjmuje warunek formalny, prozę albo
  fence, ale pojęcie warunku formalnego nie jest zdefiniowane; przykład z
  Appendix A (`if contents contains item with id === item.id`) wygląda jak
  proza bez tyldy.

Z sesji nad `pattern` / `follows` (2026-11-30):

- **Sekcje poziomu komponentu w patternie** (§8, §12.8–§12.10). Po zmianie
  `pattern` na role §8 mówi tylko o memberach i prozie; nie wiadomo, czy
  pattern może nieść `invariants:`, `protocol:`, `states:` albo `uses:`, ani
  co by one znaczyły dla followera.
- **Przejęcie roli po nazwie przy dwóch patternach** (§15.4). Niejednoznaczność
  jest rozstrzygnięta tylko dla jawnego `follows <role>` (wymagane
  `Pattern.role`). Nie wiadomo, co się dzieje, gdy member przejmuje rolę po
  nazwie, a rolę o tej nazwie mają dwa followowane patterny: przejmuje obie
  czy to błąd.

Pozostałe po weryfikacji spójności (agent bez prawa edycji, 2026-11-30); przy
pierwszych czterech jest gotowa rekomendacja:

- **Proza `~` po `follows <role>`** (§3.3, §15.4). §3.3 pozwala prozie kończyć
  linię deklaracji, „whose last element is a type expression"; po §15.4
  ostatnim elementem bywa `follows <role>`. Rekomendacja: `follows` należy do
  deklaracji, proza staje za nim
  (`op lookup(id ItemId) -> Item? follows find ~ exact match only`); jedno
  zdanie i przykład w §3.3.
- **Kto jest winien membera roli** (§8, §20.1). §8 mówi „the follower must
  declare a member", a brak przejęcia to tylko ostrzeżenie strict; nie jest
  powiedziane, czy membera jest winien autor spec followera, czy implementor.
  Rekomendacja: autor; nieprzejęta rola to luka w specyfikacji, implementor
  jej nie uzupełnia, §20.1 działa bez wyjątków; „must declare" złagodzić do
  „is expected to declare".
- **Sekcje dozwolone pod rolą** (§8, §12). §8 zakazuje tylko `steps:` i
  `must:`, a intencją było „tylko proza i `should:`". Nierozstrzygnięte:
  `requires:`, `guarantees`, `effects:`, `throws:`, `emits:`, `example:`,
  `logs:`, `params:`, `deprecated:`, `stage:` oraz `get()`/`set()`. Skutek
  uboczny: ostrzeżenie §12.3 (operacja bez `effects:` ani purity) odpala na
  każdej roli `op`, a ostrzeżenie strict §8.2 (pusta lista zależności) na
  każdym patternie — potrzebny wyjątek dla `pattern`. Rekomendacja: lista
  pozytywna (proza i `should:`) plus zwolnienie patternów z obu ostrzeżeń.
- **Brakujące diagnostyki `follows`** (§15.1, §15.4, §18). Bez statusu błędu i
  bez wiersza w §18 są: `follows` niestojące na końcu klauzul relacji
  (`class A follows P extends B`); `follows` na `init`/`deinit`; `follows` w
  gołym nagłówku override; `follows` wskazujące zadeklarowany komponent, który
  nie jest patternem (`class A follows ShoppingCart`). Rekomendacja: wszystkie
  cztery jako błędy.
- **Formalne frazy w `should:` roli** (§12.4, §8). §12.4 mówi, że frazy
  formalne wiążą w każdej sekcji i liczą się do list efektywnych; `call`,
  `emit` albo `throw` w `should:` roli wciągałyby pattern do grafu zależności,
  wbrew „absent from the dependency graph". Nieokreślone jest też
  rozwiązywanie nazw (`call .find()` wskazuje rolę, którą follower mógł nazwać
  inaczej) i propagacja `deferred` (§14) na nagłówki ról.
- **Pattern followujący pattern; które rodzaje mogą followować** (§8, §15.1).
  „`follows` is the only relation a pattern enters" nie mówi, czy pattern może
  sam followować inny pattern; jeśli nie, część `follows` reguły acykliczności
  nigdy nie zadziała. Brak też stwierdzenia, które rodzaje komponentów mogą
  followować: `utility` (rola `state` kłóci się z zakazem stanu), `interface`
  (tylko `op`/`readonly`/`prop`), `external`, `app`, `api`.
- **Dziecko followera** (§15.2, §15.4). „the override keeps it" zakłada, że
  `extends` przenosi przejęcia ról, ale nie jest powiedziane, czy dziecko
  followera samo followuje patterny rodzica — od tego zależy, czy dotyczą go
  ostrzeżenia o nieprzejętych rolach i czy może pisać `follows` na własnych
  memberach.
- **Jeden member, kilka ról** (§15.4). Nie wiadomo, czy wolno
  `follows add, remove`.
- **Placeholdery a role** (§3.6, §15.4). `follows TBD` albo placeholder stojący
  w miejscu całej roli nie ma nazwy, którą dałoby się przejąć.
- **Pattern w powierzchni publicznej** (§12.12, §8). Pattern jest dokumentacją
  także dla użytkownika komponentu, ale domknięcie powierzchni publicznej
  obejmuje tylko typy, błędy i eventy — widok publiczny pokaże
  `follows Collection` bez patternu. Nie wiadomo też, czy `visibility:` i
  `stage:` dotyczą patternu.
- **`stage: planned` a przejęcie roli** (§12.14, §8). Czy member oznaczony
  `stage: planned` liczy się jako przejmujący rolę.
- **Przykład `Collection` w §8** (§5.10). Cztery role wiążą `<T>` niezależnie,
  więc kod nie wyraża „elements of one kind" — niesie to tylko proza. Do
  rozważenia inny przykład albo zdanie wyjaśnienia.
- **Drobne redakcyjne** (§5.9, §15.4, §18). „`Self` denotes the type of the
  component it appears in" — dopisać „except in a pattern";
  `class Config follows Singleton` jest zadeklarowane dosłownie dwa razy (§8 i
  §15.4); nowe wiersze §15.4 w tabeli błędów stoją przed wierszem §14.1, a
  ostrzeżenie §8 po §8.2 — poza kolejnością sekcji.

Drobniejsze, z tego samego testu:

- **Placeholder a reguły sekcji** (§3.6, §12.3, §20). Czy `effects: IMPL`
  liczy się jako obecność `effects:`, a `throws: TBD` jako spełnienie
  obowiązku deklaracji wyjątków przez `op`.
- **`supplied` a parametr `init`** (§9, §9.2, §10). Zależność wśród
  parametrów `init` jest dostarczana niejawnie, ale `init(storage X)` obok
  `tool storage X` wygląda na zakazaną kolizję parametr ↔ member.
- **Kanał jako zależność** (§8.2). Komponent, który tylko nasłuchuje, ma pustą
  listę zależności; nie wiadomo, czy `uses: none` jest wtedy właściwe.
- **`op` czy `fn` w `utility`** (§8, §11.1). Funkcja wołana przez inne
  komponenty jest z intencji `op`, choć opis `utility` mówi o „funkcjach".
- **`requires: state is X` złamane przez wywołującego** (§16). Skutek nie jest
  określony.
- **`idempotency` razem z `throw`** (§12.2). Czy operacja rzucająca ten sam
  wyjątek przy każdym wywołaniu pozostaje idempotentna.
- **Zakres `view`** (§11.4). Czy zakaz mutacji obejmuje także elementy
  zwróconej kolekcji.
