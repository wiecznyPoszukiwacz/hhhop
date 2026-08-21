# hhhop — feedback early adoptera

Notatnik zgrzytów z realnego użycia. Jedna linia = jeden wpis; po powrocie do
prac nad językiem wpisy przechodzą do `lab/hhhop/TODO.md` /
`spec/hhhop-gray-areas.md` i są stąd usuwane.

Format wpisu:

```
- [data] [typ] opis (plik/kontekst, jeśli jest)
```

Typy: `brak` — nie dało się czegoś zapisać · `zgrzyt` — dało się, ale bolało ·
`pomysł` — usprawnienie · `bug-cli` — parser/linter niezgodny ze spec ·
`szara-strefa` — spec milczy, trzeba było zgadywać.

## Wpisy

- [2026-08-21] [szara-strefa] `ref` wewnątrz `class` odrzucany przez CLI (`unknownMember`), choć spec daje ref scope „komponent → plik → korpus" — jeśli komponentowy `ref` ma być legalny tylko w `component`, spec powinien to powiedzieć; jeśli w każdym rodzaju komponentu, CLI się myli (liber spec/liber.hhhop, nota `#Precondition` — przeniesiona na top-level jako obejście)
- [2026-08-21] [brak] nie da się zapisać opcjonalnego parametru gołą nazwą ze słownika param: `document?` → `malformedParameter`; trzeba porzucić słownik i pisać `document string?` — brakuje formy „sama nazwa + ?" (liber spec/liber.hhhop, op GetOperations)
- [2026-08-21] [bug-cli] `?` psuje test prymitywności w restrykcjach api: `string?` / `bool?` flagowane jako „not primitive" (§8.1), choć bazą jest prymityw — opcjonalność nie powinna zmieniać klasyfikacji typu (liber spec/liber.hhhop, api LiberNuc: GetDictionary, InvokeOperation, GetOperations i in.)



- [2026-08-21] [bug-cli] linter żąda `uses:` mimo `call X.m()` w body (`callWithoutUses` jako error) i `throws:` mimo `throw X` w body (`throwNotDeclared` jako error) — spec §8.2/§6.2 mówi, że obie formy się sumują, a duplikat to warning; linter wymusza duplikaty (fernir spec/*.hhhop)
- [2026-08-21] [bug-cli] bare override (§15.2 zakazuje sygnatury) nie dziedziczy w linterze sygnatury z bazy → fałszywe `deferredNotPropagated` na override'ach wołających deferred; legalną składnią nie do naprawienia, obszedłem prozą zamiast `call` (fernir spec/services.hhhop, MariaBasedService i podklasy)
- [2026-08-21] [brak] `api` dopuszcza tylko prymitywy, więc JSON-owego API (NUC — cała powierzchnia Fernira) nie da się zadeklarować jako `api`; zdegradowane do `component` z notą prose — przydałby się typ `json`/`object` dozwolony na api z przymusem `convert` (fernir spec/app.hhhop, FernirNucApi)
- [2026-08-21] [bug-cli] tuple TS `[A, B][]` nieparsowalne (`malformedTypeExpression`) mimo zasady „notacja TS dosłownie" §4; obejście: dedykowane structy (fernir spec/services.hhhop mapRoles/mapUsers, lib.hhhop purgeTime)
- [2026-08-21] [zgrzyt] `else if` nie istnieje w słowniku steps (§13 ma tylko `if`/`else`), a to najczęstszy kształt dispatch-u po typie/wariancie; obejście: seria rozłącznych `if` + prose „first match wins" (fernir spec/domain.hhhop, Permission.evaluate, ExpressionEvaluator.getValue)
- [2026-08-21] [szara-strefa] default na `state` nie parsuje (`state learnMode bool = false` → `malformedTypeExpression`), choć na polach struct działa; spec §9 milczy, czy state może mieć default (fernir spec/app.hhhop, FernirApp.learnMode)
- [2026-08-21] [szara-strefa] kolizja lifecycle `init` z metodą frameworku o tej samej nazwie (L0Atme `init()`/`run()`): konstruktor + async `init()` musiały zostać scalone w jedno intencyjne `init`, bo dwie deklaracje `init` to redeklaracja membera (fernir spec/app.hhhop, FernirApp)
- [2026-08-21] [szara-strefa] zdalny serwis wołany przez klienta-pośrednika (`nucClient.call('notary', …)`) — zamodelowany jako `external Notary` z opami, ale zależność realnie idzie przez NucClient; spec nie ma wzorca na „serwis za brokerem/klientem" (fernir spec/external.hhhop, Notary/Taggernaut/Genie)
- [2026-08-21] [szara-strefa] `api` §8.1 „primitive types only" vs JSON-RPC niosący dowolny serializowalny payload; obejście: `type JsonValue unknown` z prose „JSON-serializable" — spec nie mówi, czy taki typ spełnia restrykcję (mentat spec/mentat.hhhop, api MentatRpc)
- [2026-08-21] [szara-strefa] `deferred` na handlerach `when` — spec milczy, a handlery robią pracę asynchroniczną (mediacja serwisów/DB nad IPC) (mentat spec/mentat.hhhop, Mentat when CallService/DbCall)
- [2026-08-21] [brak] nie da się zapisać property-obiektu grupującego operacje (`handler.db.retrieveRecord`); obejście: osobna klasa + `readonly db`, ale jej opy sięgają do `fn request` drugiego komponentu — cross-component call do `fn` łamie intencję, objechane przez `use` + prose (mentat spec/toolkit.hhhop, MediatedDatabase)
- [2026-08-21] [szara-strefa] state machine bytu bez artefaktu w kodzie (lifecycle dziecka żyje w mapach rodzica keyed by appId); obejście: wymyślony `component ManagedApplication` ze `states:` — spec nie mówi, czy to legalny wzorzec ani jak wyrazić N instancji maszyny zarządzanych przez inny komponent (mentat spec/mentat.hhhop, ManagedApplication)
- [2026-08-21] [zgrzyt] trzecie wystąpienie problemu `api`-primitives-only (§8.1): JSON-owe powierzchnie HTTP/RPC (OAuth endpoints, features przez nuc) znów zdegradowane do `service` z prose „przekracza granicę środowisk" — wzorzec powtarza się w każdym realnym projekcie, §8.1 wymaga rewizji (genie-2 spec/http.hhhop, PublicApi/GenieFlowRunner)
- [2026-08-21] [brak] nie ma markera klasy abstrakcyjnej: baza z częściową implementacją (konkretne opy + hlpry) i memberami dostarczanymi przez podklasy — `interface` nie pomieści stanu ani implementacji, obejście: `class` + prose „każda podklasa dostarcza" przy członkach abstrakcyjnych (genie-2 spec/challenges.hhhop, Challenge.getPrompt/onValidate)
- [2026-08-21] [szara-strefa] jednolinijkowy `const` nie ma miejsca na prose-opis — dzieci bloku `const` to wg §5.5 wartość JSON; `~` linia pod spodem użyta w ciemno, spec milczy, czy to legalne (genie-2 spec/challenges.hhhop, DEFAULT_TRUSTED_DEVICE_COOKIE_MAX_AGE)
- [2026-08-21] [brak] nie da się związać `event` z realnym topicem transportu (`sys.evnt.qsm.runtime.campaign.start`) — nazwa eventu to identyfikator hhhop, mapowanie wylądowało w prose pod każdym z 10 eventów i nic go nie waliduje; propozycja: `event X P via kanał as 'topic.string'` (mechadialer spec/mechadialer.hhhop, sekcja messaging)
- [2026-08-21] [brak] brak notacji na pracę okresową (setInterval / setTimeout planujący sam siebie) — cała pętla tickera i oba governory to zegary, opisane prozą w `effects:`; propozycja: sekcja `schedule:` albo krok `every <interval> -> akcja` (mechadialer spec/mechadialer.hhhop, SimpleTicker.tick, SimpleGovernor.init, Live3Governor.check)
- [2026-08-21] [zgrzyt] dostęp do bazy przez `external Sisql` z `query(sql string)` gubi cały schemat: nazwy tabel z sufiksem kampanii (`_qm_cmpgs_rundata_call_<id>`) i kształt wierszy nie mają gdzie zamieszkać, SQL siedzi jako proza w `steps:` (mechadialer spec/mechadialer.hhhop, BasicBucket.fillBuffer/setContactStatus, Mechadialer.runStartedCampaigns)
