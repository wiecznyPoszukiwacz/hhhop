# Uwagi do słów kluczowych `first.hhhop`

Notatka z przeglądu szkicu specyfikacji (2026-08-14). Propozycje zmian słów kluczowych,
od najbardziej do najmniej istotnych.

## Warte zmiany

### `keep`
Najbardziej niestandardowe słowo w języku — znaczy „prywatne property", ale bez
komentarza nikt tego nie zgadnie. Propozycje:

- `state contents Item[]` — oddaje intencję (wewnętrzny stan komponentu),
- albo ujednolicenie z `prop`: skoro `prop` przyjmuje modyfikator (`prop ro version`),
  prywatność też mogłaby być modyfikatorem — `prop private contents`.

### `helper`
Nazwa sugeruje „drobną funkcję pomocniczą", a semantyka to „prywatna metoda".
Prywatna metoda z ciężką logiką domenową (np. `validateItemId` z gwarancjami
kontraktowymi) nie jest „helperem". Opcje:

- symetria z propami: `op` / `op private` — ale wtedy reguła „helpery można
  przeciążać, op nie" wymaga innego zapisu,
- jeśli osobne słowo ma zostać: coś neutralnego, np. `fn` albo `priv`.

### `parent.op(...)`
`op` pełni tu drugą rolę: raz deklaruje metodę, raz jest zaimkiem „ta sama metoda
co nadpisywana" — ten sam token, dwa znaczenia zależne od pozycji. Czytelniej:

- `parent(...)` (samo, jak `super(...)` w wielu językach),
- albo `parent.same(...)` — cokolwiek, co nie reużywa `op`.

### `impl:` vs `do:`
Kluczowa różnica semantyczna (elementy obowiązkowe w zadanej kolejności vs luźny
opis celu) nie wynika z nazw — „impl" i „do" brzmią niemal wymiennie i będą stałym
źródłem pomyłek. Propozycje:

- `steps:` vs `do:` — kolejność jest istotą sekcji ścisłej,
- albo w duchu RFC 2119: `must:` vs `should:`.

### `ro`
Jedyny skrót w języku, w którym wszystko inne jest pełnym słowem (`deprecated`,
`guarantees`, `extends`…). `readonly` usuwa potrzebę komentarza.

## Do rozważenia

- **Wielkość liter w ograniczeniach typów** — `maxlen`, `minlen` (lowercase) obok
  `startsWith` (camelCase). Jedna konwencja: `maxLen`/`minLen`/`startsWith` albo
  `maxlen`/`minlen`/`startswith`.
- **`call`** — w `ShoppingCart.add` wywołania mają prefiks `call`, w `LimitedCart.add`
  linia `self.validateLimitedAmount(item.amount)` już nie. Ustalić: opcjonalne (jak
  tylda przy prozie, gdy linia jednoznacznie wygląda na wywołanie) czy obowiązkowe.
- **Nazwa przykładowego kanału `rabbitmq`** — nie słowo kluczowe, ale w przykładach
  myli: `via rabbitmq` czyta się jako „przez technologię RabbitMQ", a nie „przez kanał
  o tej nazwie", zwłaszcza że busem jest `RabbitInstance1`. Nazwa typu `cartEvents`
  pokazałaby, że kanał jest pojęciem logicznym, a technologia siedzi w `bus`.

## Co zostawić bez zmian

- `throws:`/`throw` i `emits:`/`emit` — konsekwentna para deklaracja vs akcja.
- `requires`/`guarantees` — klasyka design-by-contract.
- `via`/`over` — różne przyimki dla różnych relacji (event→channel, channel→bus) pomagają.
- `when`, `listens`, `TBD`, `bus`, `param`, `struct`, `extends`/`implements`/`satisfies` — trafione.

## Kosmetyka (poza słowami kluczowymi)

- Literówki w komentarzach: „jeggo", „serwerr", „przypaadku", „dowollny", „even"
  (zamiast „event" przy `when`) itd.
- Komentarz gramatyki przy `class` (`(class|component|api)`) nie wymienia `executable`,
  które pojawia się w katalogu słów na dole pliku.
