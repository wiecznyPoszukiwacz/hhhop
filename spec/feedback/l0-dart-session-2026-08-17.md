# Notatka z sesji: spec.hhhop dla biblioteki l0-dart (2026-08-17)

> Striage'owane do `lab/hhhop/TODO-spec.md` / `lab/hhhop/TODO-tooling.md` /
> `spec/hhhop-gray-areas.md`
> 2026-08-19; plik pozostaje jako notatka źródłowa sesji.

Kontekst: próba opisania w hhhop realnej, istniejącej biblioteki
`@mastertelecom/l0-dart` — TypeScript, Result type pattern (`Result<T>`, `Ok`,
`Err`, guards, unwrap, `map`/`andThen`, `match`, `fromThrowable`, `combine`),
z typem błędu zablokowanym na `CannonError` z `@mastertelecom/l0-cannon`.
Ćwiczenie w dwie strony: (a) czy hhhop uniesie spec biblioteki utility-owej,
(b) czy potrafi powiedzieć, że biblioteka **realizuje konstrukt języka**
(`on fail`). Wynik: spec powstał (`l0-dart/spec.hhhop`), ale sesja odsłoniła
kilka braków wartych rozwoju języka.

---

## 1. Brak sposobu na "ten komponent realizuje konstrukt języka"

Najciekawsze odkrycie sesji. l0-dart to dokładnie mapowanie `on fail` z §21.1
(discriminated pair, nie union) — a hhhop nie ma jak tego zadeklarować.
§21 jest nienormatywną prozą; komponent nie może powiedzieć "ja **jestem**
tym mapowaniem".

Obejście użyte w sesji: `ref onFailMapping` + `NT.onFailMapping` na
komponencie — działa, ale to tylko proza, tooling nic z tym nie zrobi.

**Propozycja: sekcja `profile:` na poziomie korpusu**, wiążąca konstrukty
języka z komponentami projektu:

```
profile:
	on fail realizes L0Dart.Result
		~ error side is always CannonError; declared `on fail` names map to
		~ CannonError codes, not distinct types
	T? realizes ~ undefined
```

- lewa strona: konstrukt hhhop (`on fail`, `T?`, `view`, `deferred`),
  prawa: komponent/typ albo proza; wpis przyjmuje indented prose jak każda
  deklaracja — tam ląduje opis trade-offów zawężenia;
- słowo **`realizes`**, nie `implements` — `implements` to już relacja
  komponent→interface (§15.1), tu oś jest odwrotna: konstrukt→komponent
  (analogia do rozróżnienia `over` vs `via` w §7);
- `profile:` naturalnie stoi obok `reference lang` — obie mówią "jak czytać
  resztę korpusu"; opcjonalna, bez niej obowiązują defaulty §21.1 (tak jak
  `reference lang` defaultuje do TypeScript);
- zysk toolingowy: przy każdym `-> X on fail E` linter może raportować
  docelowy typ; implementor dostaje mapowanie normatywnie, nie z sugestii.

## 2. Brak generyków deklarowanych w hhhop — największy zgrzyt sesji

Biblioteka jest z natury generyczna: `Result<T>`, `map(r, f: (T) -> U)`,
`flatten(Result<Result<T>>)`, `TMatchHandlers<T, U>`. hhhop v1 pozwala
*użyć* generycznej instancji reference language (§5.1 "any base is legal"),
ale nie pozwala *zadeklarować* własnego typu parametryzowanego.

Obejścia użyte w sesji (wszystkie bolały):

- `ref generics` + `NT.generics` przy `Result`, `TMatchHandlers`, `flatten` —
  proza "T/U czytaj jako type parameters reference language, inferowane na
  call site";
- nagłówki typu `op map(r, f fn(T) -> U) -> Result` — `T`/`U` formalnie
  nieza­deklarowane, więc wg reguły "referenced type must be declared" to
  błędy; spec jest legalny tylko dzięki nocie;
- `Err(...) -> Result` z gwarancją "result type is Result<never>" — dało się
  wyrazić wyłącznie prozą.

**Do rozważenia dla v2**: choćby minimalna forma — parametry typowe w
nagłówku deklaracji (`type Result<T> ...`, `op map<T, U>(...)`), bez pełnej
algebry; sama możliwość związania nazwy `T` w zakresie deklaracji usunęłaby
większość prozy-protezy. Biblioteki (lab/zod-hhhop, lab/commander-hhhop też
pewnie to czują) to naturalny konsument.

## 3. Co zadziałało dobrze

- **`type` z bazą TS verbatim**:
  `type Result { ok: true; value: T } | { ok: false; error: CannonError }` —
  discriminated union stoi w spec dosłownie, §5.1 to dopuszcza. Zasada
  "TypeScript verbatim gdzie się da" spłaca się dokładnie tu.
- **`utility`** — idealne dopasowanie do modułu czystych free functions:
  brak instancji, brak `state`/`init`, implicit `guarantees purity`
  (diagnostyka "missing effects/purity" nie strzela dla żadnego z 16 opów).
- **`external` + `uses:`** — `external L0Cannon` z prozą "provides class
  CannonError" wystarczyło; jawna lista zależności zewnętrznych działa.
- **Labels + `SEE`** — `#MapErrPassthrough` zdefiniowany raz w `map`,
  referowany z `andThen`; dokładnie po to są.
- **`throws:` + `throw` w `steps:`** — podział "deklaracja w headerze,
  punkt w body" czytelny; reguła redundancji (§6.2 warning) wymusiła
  świadomy wybór jednej formy.

## 4. Szare strefy i zgrzyty punktowe

1. **Label a wielolinijkowa proza.** Gwarancja z labelem nie mieści się w
   jednej linii → naturalny odruch: powtórzyć label w drugiej linii. To błąd
   (duplicate label, §3.5). Brak składni kontynuacji linii z labelem;
   jedyne wyjście to jedna długa linia. Do rozstrzygnięcia: czy `->`
   (kontynuacja?) lub wcięta proza pod linią z labelem "należy" do labela.
   (Wpadka zaliczona w tej sesji na `#FirstErrWins`.)
2. **Czy `throw` łamie `guarantees purity`?** `utility` wymusza implicit
   purity na wszystkich członkach, a `unwrap`/`unwrapErr` rzucają wyjątki.
   Spec milczy, czy rzucenie wyjątku jest efektem. Intuicja: nie łamie
   (wyjątek to wynik, nie efekt uboczny) — ale to powinno być powiedziane
   wprost przy definicji `purity` (§12.2). Kandydat do
   `hhhop-gray-areas.md`.
3. **Powierzchnia modułu / barrel.** `index.mts` re-eksportuje `CannonError`
   — kontraktowa obietnica ("konsument nie musi zależeć od l0-cannon
   bezpośrednio"), której hhhop nie ma gdzie zapisać poza prozą przy
   komponencie. Pytanie, czy "co moduł eksportuje" to w ogóle materia
   kontraktu hhhop, czy detal targetu.
4. **`readonly` na polach `struct`.** Implementacja ma
   `readonly ok: (value: T) => U` w handlerach; struct hhhop nie zna
   readonly pól. §11.4 dopuszcza TS `readonly` verbatim w typach — pewnie
   wystarczy, ale spec mówi o tym tylko przy typach zwrotnych.
5. **Spec-drift wykryty przez samo pisanie spec.** Deklaracja
   `error UnwrapOnErr`/`UnwrapErrOnOk` ujawniła, że implementacja rzuca gołe
   `new Error("...")` — bez rozróżnialnego typu. Pisanie spec do istniejącego
   kodu działa jak review: wymóg §6.1 "każdy wyjątek zadeklarowany" zmusił do
   nazwania czegoś, co w kodzie jest anonimowe. To argument za workflow
   "spec-po-fakcie" jako narzędziem audytu, nie tylko "spec-przed-kodem"
   (§22 opisuje tylko ten drugi kierunek).

## 5. Obserwacja o locku typu błędu

l0-dart zawęża `E` do jednego wspólnego `CannonError`. Konsekwencja dla
hhhop: deklaracje `-> bool on fail WriteError | OtherError` mapują się na
`Result<bool>`, gdzie rozróżnienie WriteError/OtherError idzie przez
mechanizmy runtime CannonError (kod/klasa), nie przez type system —
statycznie nie da się wymusić, że op zwraca tylko zadeklarowane błędy.
To słabsze niż litera §6.3/§20. Język powinien umieć taki świadomy
trade-off projektu przyjąć do wiadomości — sekcja `profile:` z pkt 1 (wraz
z indented prose przy wpisie) wydaje się właściwym miejscem.

## 6. Podsumowanie — kandydaci do TODO

| # | Temat | Waga | Sugerowany kierunek |
|---|---|---|---|
| 1 | `profile:` + `realizes` | pomysł, nowy konstrukt | v2; normatywne mapowanie konstrukt→komponent |
| 2 | generyki w deklaracjach | brak, bolało najmocniej | v2; minimalna forma `type X<T>` |
| 3 | label + wielolinijkowa proza | szara-strefa | doprecyzować §3.5 |
| 4 | `throw` vs `purity` | szara-strefa | doprecyzować §12.2 |
| 5 | powierzchnia modułu (barrel, re-export) | pytanie o zakres języka | rozstrzygnąć: kontrakt czy detal targetu |
| 6 | spec-po-fakcie jako audyt | obserwacja workflow | dopisać do §22 |
