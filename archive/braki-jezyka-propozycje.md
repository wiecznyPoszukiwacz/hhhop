# Braki języka hhhop — propozycje

Notatka po napisaniu `take4-console.hhhop` (spec czterech klas realnego kodu TypeScript,
2026-08-14). Każdy punkt to konstrukcja, której zabrakło, wraz z propozycją składni.

## Zasady doboru propozycji

Dwa wymagania projektowe języka, które sterują wyborami poniżej:

1. **Autorem spec jest wyłącznie człowiek** — składnia musi być szybka w pisaniu
   i wybaczająca: mało ceremonii, krótkie słowa, opcjonalne ozdobniki (w duchu
   opcjonalnej tyldy przy prozie). Nic, co wymaga „pisania pod parser".
2. **Czytelnikiem jest człowiek lub AI** — konwencje powinny pokrywać się z już
   istniejącymi, masowo obecnymi w korpusach treningowych modeli (TypeScript,
   design-by-contract, klasyka OOP). Model, który zna TS, powinien czytać hhhop
   „za darmo", bez uczenia się wynalazków. To samo kryterium działa na ludzi:
   programista TS rozpozna `|`, `?`, `Map<K,V>`, `static` bez dokumentacji.

Wniosek ogólny: **tam, gdzie TypeScript ma utrwaloną notację, bierzemy ją wprost**;
własne wynalazki tylko tam, gdzie TS nie ma nic (proza `~`, `TBD`, etykiety `#`,
sekcje kontraktowe) — bo tam i tak nie ma korpusu do pokrycia.

## Braki i propozycje

### 1. Konstruktory

Brak: nie da się opisać logiki konstrukcyjnej (`Region(width, height)` alokuje bufor,
`Toast(text, options)` wylicza swój rozmiar zanim zawoła rodzica).

Propozycja: słowo `constructor` jako specjalny member — bez `op`, bez `->` i typu
zwracanego (konwencja JS/TS: konstruktor nic nie zwraca):

```
class Region
	constructor(width integer, height integer)
		do:
			~ allocate width*height cells, every cell = space with style id 0
```

`constructor` to dokładnie słowo z JS/TS — maksymalne pokrycie korpusem.
Wywołanie konstruktora rodzica: `parent(...)` (analogia do `super(...)`,
spójna z wcześniejszą propozycją zastąpienia `parent.op(...)`).

### 2. Metody statyczne

Brak: `Toast.resolveDefaultStyle()` jest statyczne — nie dało się tego zaznaczyć.

Propozycja: modyfikator przed `op`/`helper`, jak w TS:

```
	static op resolveDefaultStyle() -> StyleId
```

Kolejność `static op` (nie `op static`) — tak jak w TS `static` stoi przed resztą
deklaracji. Spójne z już przyjętym wzorcem modyfikatora `prop ro version`.

### 3. Typy unijne

Brak: `WindowBorder | boolean`, `StyleId | undefined`, warianty `CursorBlink`.

Propozycja: `|` w pozycji typu, wprost z TS:

```
type BorderOption WindowBorder | boolean

	op getNamed(name) -> StyleId | undefined
```

Dla unii dyskryminowanych (`CursorBlink` ma wariant `custom` z dodatkowymi polami)
na razie wystarczy unia structów:

```
struct CustomBlink
	mode CursorBlinkMode
	onMs Millis
	offMs Millis

type CursorBlink SimpleBlink | CustomBlink
```

### 4. Zbiory zamknięte (enum)

Brak: `CursorBlinkMode` i `ToastPosition` musiały być udawane regexpem
(`regexp /^(off|steady|...)$/`) — działa, ale nie mówi „to zbiór zamknięty".

Propozycja: `enum` z listą wartości:

```
enum CursorBlinkMode off steady slow fast irregular custom
```

Alternatywa bliższa TS (bez nowego słowa): unia literałów
`type CursorBlinkMode 'off' | 'steady' | 'slow' | ...` — też ogromne pokrycie
korpusem. Do decyzji; unia literałów ma tę zaletę, że punkt 3 daje ją za darmo.

### 5. Wartości opcjonalne / nullable

Brak: opcjonalne pola structów (wszystkie pola `CellAttributes`), opcjonalny
`options.width`, `dismissHandler` możliwy do nieustawienia.

Propozycja: `?` przy nazwie pola/parametru jako cukier na `| undefined` — wprost z TS:

```
struct CellAttributes
	foreground? Color
	background? Color
	bold? bool
```

Dla parametrów zostaje już przyjęta zasada „opcjonalność = wartość domyślna";
`?` uzupełnia ją tam, gdzie domyślnej wartości nie ma (pola, keep, zwracane wartości
przez unię z punktu 3).

### 6. Typy map / słowników

Brak: `StyleRegistry.index` i `.named` to mapy — musiały dostać TBD.

Propozycja: generyczna notacja TS:

```
	keep index Map<string, StyleId>
	keep named Map<string, StyleId>
```

Świadomie otwiera to furtkę do generyków, ale tylko dla wbudowanych kontenerów
(`Map`, `Set` — analogicznie do już istniejącego `T[]` dla tablic). Pełne generyki
użytkownika pozostają poza językiem, dopóki praktyka nie wymusi.

### 7. Typy funkcyjne

Brak: `attachDismiss(handler: () => void)` — callback jako parametr.

Propozycja: reużycie strzałki, którą hhhop już ma dla typów zwracanych:

```
	op attachDismiss(handler () -> void) -> void
```

`() -> void` czyta się identycznie jak TS-owe `() => void` (a `->` zamiast `=>`
zna każdy korpus przez Haskella, F#, Kotlina, Rusta). Zero nowych symboli.

### 8. Stałe i funkcje na poziomie modułu

Brak: `DEFAULT_CURSOR_SYMBOL` (eksportowana stała) i `randomBetween` (prywatna
funkcja modułu) nie miały gdzie mieszkać.

Propozycja:

```
const DEFAULT_CURSOR_SYMBOL Char = '▎'

fn randomBetween(min integer, max integer) -> integer
	guarantees:
		~ uniformly distributed integer in the closed range [min, max]
```

`const` — wprost z JS/TS. `fn` — krótkie, znane z Rusta; opisywane tak samo jak
`op`/`helper` (sekcje kontraktowe działają bez zmian). Alternatywa: w ogóle nie
wprowadzać funkcji wolnych i wymagać przypisania ich do jakiegoś komponentu —
ale to zmuszałoby autora spec do zniekształcania architektury kodu, który opisuje.

### 9. Domyślne wartości będące wyrażeniami

Brak: `isVisible(now = Date.now())` — domyślna wartość jest wyrażeniem, nie literałem.

Propozycja: nie wprowadzać składni wyrażeń (język celowo jej nie ma — proza i TS-fence
już pokrywają „treść"). Zamiast tego dopuścić po `=` te same dwa mechanizmy co w ciałach:

```
	op isVisible(now Millis = ```Date.now()```) -> bool     // fragment TS
	op resetPhase(now Millis = ~ current timestamp) -> void  // proza
```

Spójne z resztą języka: literał gdy się da, fence/proza gdy nie.

## Powiązanie z wcześniejszą notatką

Kryterium „pokrycie korpusem" wzmacnia część propozycji z `uwagi-slowa-kluczowe.md`:
`readonly` zamiast `ro`, `parent(...)` zamiast `parent.op(...)`, `state` lub
`private` zamiast `keep` — wszystkie idą w stronę słów, które modele i ludzie
znają z istniejących języków. Warto oba dokumenty czytać razem przy rewizji słów
kluczowych.
