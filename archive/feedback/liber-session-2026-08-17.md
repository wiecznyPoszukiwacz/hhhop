# Feedback z sesji: spec Libera w hhhop v1

> Striage'owane do `lab/hhhop/TODO-spec.md` / `lab/hhhop/TODO-tooling.md` /
> `spec/hhhop-gray-areas.md`
> 2026-08-19; plik pozostaje jako notatka źródłowa sesji.

**Data**: 2026-08-17
**Źródło**: napisanie pełnej specyfikacji Libera (`liber/spec/liber.hhhop`, ~590 linii)
na podstawie `hhhop-spec-v1.md`. Liber — silnik dokumentów/relacji VCC Studio:
CRUD na JSON po NUC, konfigurowalne storage engines, relacje, per-dataset data
shaping (views/patches/filters), słowniki, cross-dataset queries, eventy
lifecycle na Valkey PUB/SUB. Kod na wersji 7.27.0.

Notatka ma dwie części: co okazało się **nieopisywalne** (granice języka) i
jakie **nowe features** te granice motywują, ze szkicami składni.

---

## Część 1: czego nie dało się opisać

### 1.1 Konfiguracja jako meta-poziom (fundamentalne)

Największa dziura. Liber jest silnikiem *konfigurowalnym*: datasety,
views/patches/filters, queries, dictionaries to **dane konfiguracji**, nie
deklaracje kodu. hhhop opisuje komponenty i ich operacje, ale nie ma konstruktu
„ten komponent przyjmuje konfigurację o TAKIM schemacie, a jej zawartość
definiuje runtime'owe zachowanie".

Skutek w spec Libera: wszędzie `object` + proza —
`resolveView(pointer, view string?) -> object?`,
`compile(queries object) -> object`, `apply(&document, patch object, data object)`.
Typ „View" czy „PatchDefinition" dałoby się zeschematyzować structem, ale ich
semantyka (transformation map z `$each`, template `{{street}} {{city}}`) to
**język-w-języku** — formalnie nieopisywalny w hhhop.

To prawdopodobnie świadoma granica („spec kontraktu kodu" vs „spec systemu
sterowanego danymi") — ale warto ją nazwać w §23, żeby autor spec silnika
konfigurowalnego wiedział z góry, że połowa jego systemu wyląduje w prozie.

### 1.2 Relacje runtime'owe między datasetami

Kardynalność (`oneToOne`…), polityki `onDelete` (`restrict`/`cascade`/`detach`),
„side capped at one", `requiredRelations` — to właściwości *instancji
konfiguracji*, nie typów. hhhop ma `bus`/`channel`/`event` jako pierwszorzędne
deklaracje infrastruktury komunikacyjnej, ale nie ma odpowiednika dla „relacja
między kolekcjami danych". Invariant `#CappedHops` w QueryPlannerze („każdy hop
wchodzi w relację od strony capped at one, więc JOIN nie mnoży wierszy") jest
mechanicznie sprawdzalny — a w spec jest czystą prozą.

### 1.3 Warunkowe emisje

`patchDocument` emituje `DocumentCreated` **albo** `DocumentPatched` — dokładnie
jedno, zależnie od trybu (create przy pustym uid, update inaczej). `emits:`
wyraża tylko unię możliwości; „exactly one of" nie istnieje. Analogicznie
`SetRelation` emituje **parę** `RelationDeleted` + `RelationCreated` w tej
kolejności — sekwencja emisji też jest tylko prozą.

### 1.4 Semantyka błędów efektu ubocznego

Kluczowy kontrakt Libera: „publish failure jest logowany i **nigdy nie fail'uje
write'a**; brak outboxa i redelivery; subskrybent, który nie może zgubić eventu,
rekoncyliuje z operation-logiem". `emit` w steps nie ma odpowiednika `on error`,
jaki ma `call` — nie da się formalnie powiedzieć, co się dzieje, gdy emisja
zawiedzie.

### 1.5 Klasa abstrakcyjna

`RelationManager` to baza niosąca implementację (cache: `buildCache`/`gather`/
`buildRelations`), której subclassy *muszą* dostarczyć resztę. `interface` nie
pasuje (baza ma implementację), `class` nie mówi „nie instancjonuj mnie,
nadpisz gather". W spec wylądowało `effects: ~ subclass-specific` — proteza.

### 1.6 Drobiazg: opcjonalny parametr ze słownika `param`

Forma name-only (`op update(pointer, expectedVersion)`) nie niesie `?` — dla
parametru opcjonalnego bez defaultu trzeba porzucić słownik i pisać pełny typ
`expectedVersion Version?`. Słownik `param` traci wartość dokładnie tam, gdzie
parametr jest opcjonalny. Propozycja minimalna: dopuścić `nazwa?` w formie 2
(`expectedVersion?`), z typem ze słownika i opcjonalnością z pozycji.

---

## Część 2: propozycje features (v2), z rankingiem

Kolejność wg wartości: **2.1 > 2.2 > 2.3 > 2.4 > 2.5**.

### 2.1 Deklaracja kontraktu cache'a

Liber ma trzy cache (RecordCache, cache BasicRelationManagera, cache
QSMasterRelationManagera) i każdy odpowiada na ten sam schemat pytań: co jest
**kluczem**, co **wypełnia**, co **evictuje**, jaka granica **staleness**, czy
TTL to backstop czy jedyny mechanizm odświeżenia. Ta ostatnia różnica to
*istota* kontraktu QSMasterRelationManagera (Liber nie pisze do tej bazy, więc
żadna własna eviction nie zadziała — TTL wymagany) vs BasicRelationManagera
(każdy wiersz pisany przez niego — eviction obu końców, TTL opcjonalny backstop).

Dziś to cztery labelowane invarianty prozy (`#RawCache`, `#EvictAfterCommit`,
`#NoWriteBack`, `#EpochGuard`). Szkic:

```
	cache records keyed by DocumentPointer
		holds: ~ raw stored JSON, never a parsed object
		filled: ~ by reads; list fills under an epoch guard
		evicted: ~ by writes, after the statement commits
		staleness: ttl backstop
			~ assumes single instance; with more, ttl becomes the only refresh

	cache routes keyed by DocumentPointer
		staleness: ttl required
			~ no own writes ever fire an eviction
```

Cache to obok error-handlingu najczęstsze źródło bugów w praktyce — zasługuje
na pierwszorzędność jak `bus`/`channel`/`event`. Tooling: raport „co trzyma
stan i jak stary może być".

### 2.2 Sekcja `assumes:` — założenia o deploymencie

„Cache equals storage zakłada **jedną instancję** Libera i **brak innego
writera**" — kontrakt, który łamie się *poza kodem*, przy zmianie topologii.
hhhop już zbiera założenia środowiskowe dwiema drogami: calle do `stdlib` i
env-eventy w `app`. Sekcja `assumes:` byłaby trzecią nogą tego samego mechanizmu:

```
	assumes:
		single-instance
		single-writer
		~ clock skew below the dictionary version negotiation window
```

Kilka słów-kluczy (`single-instance`, `single-writer`) + proza. Tooling zbiera
sumę założeń całego korpusu — gotowa checklista przed skalowaniem/deploymentem.

### 2.3 Sekcja `degrades:` — częściowa dostępność

Brakująca tabela nie zabija Libera — wyłącza dotknięty dataset
(`verifyTables` na boot → `assertDatasetTablesAvailable` per request →
`GetHealth` raportuje). Kontrast z `ConfigurationError`, który jest fatalny
z wyboru. hhhop zna dziś tylko „działa" albo „error"; nie ma jak powiedzieć
„komponent działa częściowo, per-zasób":

```
	degrades:
		~ a missing table disables its dataset, never the service;
		~ requests to a disabled dataset are refused, health reports the list
```

Wzorzec każdego serwisu z wieloma niezależnymi zasobami. Naturalna para z
`GetHealth`-owym raportowaniem.

### 2.4 `emit` z semantyką delivery + emisje warunkowe/sekwencyjne

Domyka §1.3 i §1.4:

```
	emits one of: DocumentCreated | DocumentPatched   // dokładnie jedno
	emit RelationDeleted(...) then RelationCreated(...)  // para, w kolejności
	emit DocumentCreated(payload) best-effort
		~ a publish failure is logged and never fails the write
```

Modyfikator delivery (`best-effort` / w przyszłości `guaranteed`?) na
`emit`/`emits:`; `one of` jako forma sekcji `emits:`. Bez tego kontrakt
eventowy Libera — dla subskrybentów najważniejsza część spec — jest w całości
prozą.

### 2.5 Faza boot: `derived at init` + błędy kolekcjonowane

Liber wszystko kompiluje na boot: schematy dokumentów, plany query,
`viewResultShapes`, hash wersji słowników — i fail-fast z **zebranymi**
błędami (ConfigurationError listuje wszystkie problemy naraz, nie pierwszy).
Dwa brakujące wyrazy:

```
	readonly viewResultShapes Map<string, object> derived at init
		~ computed once at boot from configuration; immutable thereafter

	error ConfigurationError collected
		~ every problem found is gathered before the raise; the message lists all
```

`derived at init` na property = „policzone raz, potem niemutowalne" (dziś
nieodróżnialne od zwykłego `readonly`). Atrybut `collected` na `error` =
kontrakt „diagnostyka hurtowa, nie first-fail".

---

## Część 3: co NIE zasługuje na feature (wystarczy `pattern`)

Wzorce projektowe, nie luki języka — dokładnie po to istnieje `pattern` (§8):

- **Negocjacja wersji ETag-style**: `GetDictionary(name, knownVersion?)` →
  `{unchanged: true}` przy zgodności. `pattern VersionNegotiated` z `op` o tym
  kontrakcie.
- **Optimistic concurrency**: `expectedVersion` + `StaleWriteError`, nigdy przy
  pominiętym parametrze (last-write-wins). `pattern OptimisticallyLocked`.
- **Katalog server-held names**: caller podaje wartości, nigdy
  ścieżki/kolumny/joiny — ten sam układ w views/patches/filters/queries.
  `pattern ServerHeldCatalog`.

Wniosek uboczny: pisząc spec realnego systemu, `pattern` okazał się
najbardziej niedoceniony konstrukt v1 — te trzy wzorce wystąpiłyby w spec
Libera po kilka razy każdy.

---

## Część 4: drobne obserwacje redakcyjne przy pisaniu

- Reguła §8.1 („api łapie wszystkie wyjątki z calli") wymusiła na każdym api
  op drabinkę `on X -> fail with X` mapującą 1:1 wyjątki Libera na `on fail`.
  Poprawne, ale hałaśliwe przy 15 operacjach. Może skrót: `on * -> fail with *`
  („każdy zadeklarowany wyjątek callee staje się moim błędem zwracanym pod tą
  samą nazwą")?
- Konwencja plikowa: spec silnika naturalnie dzieli się na typy / errory /
  messaging / api / core / storage / relacje / queries — model whole-directory
  (§2) sprawdziłby się tu dobrze; jeden plik ~590 linii jest na granicy
  czytelności.
