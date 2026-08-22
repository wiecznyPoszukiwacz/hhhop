# Recenzja `spec/hhhop-spec-v1.md` — 2026-08-16

Recenzja stanu dokumentu po sesji decyzyjnej 2026-08-16. Numery linii odnoszą się
do stanu z commita `064605d`.

> **Status (koniec sesji 2026-08-16): rozstrzygnięte.** Niespójności 1–8
> i niedopowiedzenia 9–15 naniesione do specu (decyzje odmienne od
> rekomendacji: 7 — regexp dopasowuje w dowolnym miejscu, `^`/`$` jawne;
> 9 — referencja etykiety markerem `SEE.<name>`; 12 — brak `-> Typ` czyta
> się jako `-> void`; 15 — top-level `additions:` obejmuje tylko własny
> plik). Luki w §18 częściowo domknięte przy okazji serii wzmocnień zakazów;
> reszta diagnostyki dalej odłożona. Odłożone rozluźnienia — patrz
> `lab/hhhop/TODO.md`. Dokument zostaje jako zapis stanu sprzed poprawek.

## Ocena ogólna

Dokument jest w bardzo dobrym stanie: spójny głos projektowy, konsekwentnie
stosowana zasada „TypeScript verbatim tam, gdzie ma notację", a mechanizmy dodane
w tej sesji (REF/NT + `ref`, `pattern`/`follows`, `hlpr`, `logs:`, `protocol:`,
`use`, polityka additions) są dobrze wplecione w istniejące rozdziały — wraz
z aktualizacją §18 i reguł przekrojowych. Szczególnie mocne miejsca:

- rozróżnienie `on fail` od unii typów z jawnym mapowaniem na `Result<T, E>`
  (§6.3 / §21.1),
- dziedziczenie wyjątków liczone jako punkt stały dla cykli wywołań (§6.2),
- reguła sklejania sekcji tego samego rodzaju (§12),
- rozdział §23 o świadomych pominięciach języka.

## Niespójności (do poprawienia)

1. **„The three relations" — a w tabeli są cztery** (`hhhop-spec-v1.md:1117`).
   Po dodaniu `follows` nagłówek §15.1 przestał być prawdziwy.

2. **Jednoliniowy enum integer łamie własną regułę jednoliniową**
   (`hhhop-spec-v1.md:304` vs `hhhop-spec-v1.md:318`). §5.3 mówi: „Single-line
   form. Members are comma-separated `name = value` pairs", a przykład
   `enum SecondaryFlag integer allowed 1, denied 2, unknown 4` nie używa `=`.
   Do rozstrzygnięcia: albo `=` obowiązuje w formie jednoliniowej dla wszystkich
   baz, albo reguła ma powiedzieć, że dotyczy tylko stringów.

3. **`bool` nie istnieje** — ani w common types (§4, `hhhop-spec-v1.md:225`:
   `integer`, `float`, `string`, tablice, typy funkcyjne), ani w TypeScript
   (tam jest `boolean`). Tymczasem `bool` występuje w przykładach wielokrotnie,
   łącznie z normatywnym Appendixem A (`hhhop-spec-v1.md:331`,
   `hhhop-spec-v1.md:1443`). Najprościej dopisać `bool` do common types.

4. **§1 ma nieaktualną listę placeholderów** (`hhhop-spec-v1.md:54`): wymienia
   `TBD, IMPL, IDC, IDK, PICK`, bez dodanych `REF` i `NT` z §3.6.

5. **§2 vs §5.7 — czy plik ma znaczenie w jednym miejscu, czy w dwóch?**
   §2 (`hhhop-spec-v1.md:70`) deklaruje: „The file is a meaningful unit in
   exactly one place: the `param` dictionary". Ale §5.7
   (`hhhop-spec-v1.md:410`) mówi, że zasięg notatek `ref` „follows the
   parameter dictionary (§5.6)" — a §5.6 zawiera poziom plikowy
   z przesłanianiem. Albo `ref` ma tylko dwa poziomy (komponent/korpus)
   i odesłanie do §5.6 jest za szerokie, albo §2 kłamie.

6. **§12 wymienia `throws:`/`emits:` wśród sekcji component-level**
   (`hhhop-spec-v1.md:872`): „The rule covers component-level sections too:
   `uses:` …, `states:` …, `throws:`/`emits:` the sum of the names". §12.7
   definiuje je wyłącznie na poziomie operacji (w odróżnieniu od `logs:`,
   które jawnie dostało oba poziomy). Albo to przeoczenie w wyliczance, albo
   `throws:`/`emits:` na poziomie komponentu są zamierzone — wtedy §12.7 musi
   to opisać.

7. **Przykład `ItemId` jest wewnętrznie sprzeczny** (`hhhop-spec-v1.md:243`).
   Skoro `regexp` „applies to the **whole** value" (`hhhop-spec-v1.md:262`),
   to `/[a-f0-9]+$/` nie da się pogodzić ze `startsWith ITM` — I, T, M nie są
   znakami hex. Tekst przyznaje, że przykład jest „purely for illustration",
   ale ilustracja demonstrująca kolizję reguł w rozdziale o łączeniu ograniczeń
   myli. Przy okazji: wzorzec ma `$` bez `^` — warto doprecyzować, czy „whole
   value" oznacza niejawne zakotwiczenie obu końców.

8. **Polskie pozostałości z v0**: `InnyError` (`hhhop-spec-v1.md:502`)
   i `DodatkowyBlad` (`hhhop-spec-v1.md:537`) w angielskim dokumencie.
   (Polskie wartości enuma `Status` w §5.3 wyglądają na celowe — demonstrują
   wielowyrazowe wartości — więc nie są tu liczone.)

## Niedopowiedzenia (do decyzji autora)

9. **Etykiety `#Name` nie mają mechanizmu referencji** (§3.5,
   `hhhop-spec-v1.md:147`). Sekcja mówi „so it can be referenced elsewhere",
   ale nigdzie nie jest powiedziane, jak wygląda odwołanie — czy `#ItemExists`
   w innej linii to referencja, czy nowa definicja? Duplikaty etykiet też są
   nierozstrzygnięte.

10. **Interface a `must:`** (§15.3, `hhhop-spec-v1.md:1155`). Zakaz obejmuje
    `steps:`, dozwolone jest `should:` — `must:` (nieuporządkowane twarde
    wymagania, więc nadal „what", nie „how") wisi pomiędzy. Podobnie: czy
    interface może mieć `invariants:`? To by do niego pasowało.

11. **Identifier capture pomija `readonly` i `const`** (§13,
    `hhhop-spec-v1.md:1088`): przechwytywane są słowa pasujące do
    `state`/`prop`/`param`. Tymczasem Appendix A używa w kroku
    `if increased amount > MAX_AMOUNT` (`hhhop-spec-v1.md:1473`) —
    `MAX_AMOUNT` to `const`, formalnie nieprzechwytywany.

12. **Czy typ zwracany jest zawsze obowiązkowy?** Tabela błędów w §18 ma
    wiersz „optional parameter (with default) but missing return type"
    (`hhhop-spec-v1.md:1265`), co sugeruje, że błąd dotyczy tylko przypadku
    z parametrem opcjonalnym. Jeśli `-> Typ` jest obowiązkowy zawsze (poza
    `init`/`deinit`/akcesorami/`when`), wiersz powinien to mówić wprost.

13. **Wzorzec `Singleton` vs brak `static`** (`hhhop-spec-v1.md:630` vs
    `hhhop-spec-v1.md:1404`). Przykład `op getInstance() -> Self` to dokładnie
    ten przypadek, w którym §23 każe dopowiedzieć statyczność prozą —
    a przykład tego nie robi. Warto dodać jedną linię `~` do przykładu, żeby
    flagowy pattern nie zostawiał dziury.

14. **`utility` zakazuje `state`, `prop`, `init`, `deinit`**
    (`hhhop-spec-v1.md:590`) — a `readonly`? Konsekwentnie powinno być na
    liście.

15. **Konflikty `additions:` między plikami** (§20.1 + reguła sklejania
    z §12): dwa top-level `additions:` w różnych plikach się sklejają; co
    z `op ask` w jednym i `op no` w drugim? Analogiczna kontradykcja jak
    `uses: none` obok wpisów — ale niewypowiedziana.

## Luki w §18 (diagnostyka odłożona decyzją z sesji — tylko odnotowane)

W tabelach §18 brakuje diagnostyk zdefiniowanych w tekście:

- kontradykcja `uses: none` obok wpisów (§12),
- `logs:` + `guarantees purity` (§12.11),
- niejednoznaczny `param` w korpusie (§5.6),
- drugi `otherwise` dla tego samego zdarzenia (§17),
- złamanie zakazów `utility` (§8),
- `follows` do niezadeklarowanego patternu (§8 — wiersz „referenced type,
  error, or event" nie obejmuje patternów, kanałów ani busów),
- użycie `protocol:` i `states:` dla tych samych operacji (§12.10).

## Drobiazgi

- Normatywne zdanie „a bare word's case immediately tells type from name" (§5)
  osłabiają małoliterowe typy wbudowane (`object`, `string`, `bool`) — może
  warto dopisać zastrzeżenie o typach języka referencyjnego.
- W Appendixie A opis `TooMuch` mówi o przekroczeniu maksimum `ItemAmount`
  (999), a kod rzuca przy `> MAX_AMOUNT` (100) — semantyka przykładu lekko
  zgrzyta (`hhhop-spec-v1.md:1447` vs `hhhop-spec-v1.md:1473`).
- Asymetria opcjonalności: w strukturze default jest dodatkiem do `?` (§5.4),
  w parametrze sam default czyni parametr opcjonalnym bez `?` (§11.2). Jeśli
  celowa — jedno zdanie o tym by pomogło.
