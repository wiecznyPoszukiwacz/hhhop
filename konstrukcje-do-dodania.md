# Konstrukcje do dodania w hhhop

Trzecia notatka (2026-08-14), kontynuacja `braki-jezyka-propozycje.md`. Tamta lista
wynikała z braków ujawnionych przy spisywaniu realnego kodu; ta opisuje konstrukcje,
których w kodzie nie było, a które język powinien mieć. Obowiązują te same zasady
doboru: autor-człowiek (mało ceremonii), czytelnik człowiek/AI (pokrycie istniejącymi
konwencjami z korpusów treningowych).

## TS jako składnia, nie jako semantyka

Pożyczanie notacji TS (`|`, `?`, `Map<K,V>`, `static`) nie wiąże hhhop z JS, dopóki
znaczenie pozostaje abstrakcyjne. Miejsca do przypilnowania:

- **`undefined`** — czysty JS-izm. Opcjonalność istnieje w hhhop tylko jako `?`
  (wartość może nie istnieć); jak to odda implementacja — `undefined`, `null`,
  `Option`, `Maybe` — to sprawa języka docelowego.
- **Fence ` ``` `** — dziś oznacza „fragment TypeScript". Lepiej: fence z tagiem
  języka (` ```ts `, ` ```python `), a fragment ma status *przykładu odniesienia*,
  nie normy — norma jest w `impl:` / `guarantees:`.

### Obsługa błędów: wyjątki i Result jako mechanizmy pierwszej klasy

Decyzja projektowa (nadpisuje wcześniejszy pomysł „abstrakcyjnego niepowodzenia"):
**oba dominujące mechanizmy obsługi błędów są w hhhop jawne** — są na tyle
popularne, że szkoda modelować je czymś uniwersalnym, a każdy ma ogromny korpus.

- **Wyjątki** — istniejące `throws:` / `throw X` zostają z dosłowną semantyką
  wyjątków (korpus: Java, C++, TS, PHP, Python).
- **Result** — typ wbudowany w notacji generycznej, jak `Map`:

  ```
  op parse(raw string) -> Result<Config, ParseError>
  	impl:
  		~ on malformed input return err ParseError, never throw
  ```

  Proponowana kolejność parametrów: `Result<T, E>` — wartość przed błędem, jak
  w Ruście, skąd pochodzi największy korpus tej konwencji.

Autor spec wybiera mechanizm per operacja i to jest **część kontraktu**: `throws:`
zobowiązuje implementację do rzucania, `Result` do zwracania — czytelnik-AI nie
musi zgadywać. Oba mechanizmy odwołują się do błędów zadeklarowanych przez `error`
(punkt 2 poniżej).

## Kontrakty

### 1. `invariant:` na poziomie klasy

Trzeci filar design-by-contract, dziwnie nieobecny przy `requires`/`guarantees`.
Warunek prawdziwy pomiędzy każdymi dwoma publicznymi wywołaniami:

```
class ShoppingCart
	invariant:
		~ every item in contents has amount within ItemAmount bounds
		#NoDuplicates no two items in contents share an id
```

Korpus: Eiffel, JML, Dafny, asserty klasowe.

### 2. Deklaracja błędów: `error`

Dziś `throws: TooMuch` odwołuje się do bytu, którego nigdzie nie ma. Deklaracja
z opcjonalnym payloadem i opisem:

```
error TooMuch
	~ raised when a cart line would exceed the ItemAmount maximum

error ParseError
	line integer
	column integer
```

Jeden katalog błędów obsługuje oba mechanizmy — te same `error` wolno wymieniać
w `throws:` i podstawiać jako `E` w `Result<T, E>`.

### 3. Markery `pure` i `idempotent`

Tanie w zapisie, bezcenne dla czytelnika-AI — mówią wprost, co wolno cache'ować,
powtarzać i wywoływać w testach bez mocków:

```
	pure helper index(x, y) -> integer
	idempotent op dismiss() -> void
```

## Architektura

### 4. `interface`

`implements` i `satisfies` już istnieją, ale nie ma jak zadeklarować tego, co się
implementuje. Składniowo jak `class`: same nagłówki op + sekcje kontraktowe
(`requires`/`guarantees`/`throws`), bez `impl`.

### 5. Deklaracja zależności: `uses`

Odpowiednik `listens:` dla zwykłych wywołań. W `first.hhhop` już jest tego cień:
`#ItemExists item.id exists in catalog` odwołuje się do „catalog", który formalnie
nie istnieje:

```
class ShoppingCart
	uses: CatalogService
```

Tooling dostaje graf zależności za darmo, a `requires` może odwoływać się do
zadeklarowanych zależności zamiast do bytów-widm.

### 6. `import` / podział na pliki

Przy dwóch plikach spec już chce się współdzielić typy (`StyleId`, `Millis`).
Bez importów każdy plik musi być samowystarczalny, co się nie skaluje.

## Zachowanie w czasie

### 7. Stany i cykl życia: `states:`

Największa dziura ujawniona przy `Toast` — to maszyna stanów
(created → shown → dismissed, dismiss po dismissed = no-op), którą trzeba było
opisywać prozą w `guarantees`:

```
class Toast extends Window
	states: created -> shown -> dismissed
		~ dismiss() in state dismissed is a no-op
```

Notacja strzałkowa pokrywa się z konwencją diagramów przejść, dobrze znaną modelom.

### 8. Marker asynchroniczności: `deferred`

Agnostycznie: nie `async`/`Promise` (mechanizm), tylko oznaczenie „wynik dostępny
później":

```
	op fetch(itemId) -> deferred Item
```

Implementacja mapuje na Promise, Future, goroutine + channel. Komponuje się
z błędami: `-> deferred Result<Item, NotFound>`.

### 9. Emit z payloadem i filtry nasłuchu

Dziś `emit AddedToCart` nie mówi, skąd bierze się payload:

```
	emit AddedToCart(item)              // payload binding
	when AddedToCart if payload.amount > 10   // filtr po stronie odbiorcy
```

## Meta / tooling

### 10. `example:` przy op

Dane wejściowe → oczekiwany rezultat, prozą albo literałami:

```
	op add(item Item) -> bool
		example:
			~ add(ITM1a2b3, amount 3) twice -> contents has one line with amount 6
```

Dla autora-człowieka najtańszy sposób doprecyzowania kontraktu; dla czytelnika-AI
przykłady są lepszym materiałem niż niejedna formalna reguła; dla toolingu —
szkielety testów za darmo.

### 11. `since` / marker dojrzałości

`experimental` / `stable` + istniejące `deprecated` = pełny cykl życia elementu spec.

### 12. Sekcje pozafunkcjonalne

`perf:`, `security:` — prozą, jako checklisty dla implementatora. Nie rozbudowywać,
dopóki praktyka nie wymusi.

## Priorytety

Pierwsza trójka do wdrożenia: **`interface`**, **`error`**, **`invariant`** —
wszystkie łatają odwołania do bytów, które język już zakłada, a których nie da się
zadeklarować. Zaraz za nimi **`example:`**, bo najlepiej służy parze
autor-człowiek / czytelnik-AI, wokół której język jest projektowany.
