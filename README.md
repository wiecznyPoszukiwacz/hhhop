# hhhop

Język specyfikacji kontraktów oprogramowania, projektowany wokół pary
**autor-człowiek / czytelnik-człowiek-lub-AI**: składnia ma być szybka
w pisaniu i wybaczająca, a tam gdzie to możliwe pokrywać się z konwencjami
masowo obecnymi w korpusach treningowych modeli (TypeScript, design-by-contract,
klasyka OOP), żeby czytelnik rozumiał ją „za darmo".

Specyfikacja opisuje kontrakty (typy, komponenty, operacje, błędy, eventy,
maszyny stanów, sekcje `requires`/`guarantees`/`steps`/`should`/`effects`),
a implementację w języku docelowym dostarcza człowiek lub AI na jej podstawie.
Autor zachowuje nad kodem tyle kontroli, ile chce: operację można rozpisać krok
po kroku, opisać luźno albo jednym słowem oddać decyzję implementującemu.

## Od czego zacząć

- [`ONBOARDING.md`](ONBOARDING.md) — wprowadzenie dla programisty (po
  angielsku): funkcje języka po kolei, każda z przykładem specyfikacji hhhop
  oraz implementacją w TypeScript, Go i Pythonie.
- [`spec/hhhop-spec-v1.2.md`](spec/hhhop-spec-v1.2.md) — specyfikacja języka.
  Dodatek A zawiera kompletny przykład.

## Źródło prawdy

`spec/hhhop-spec-v1.2.md` jest jedynym źródłem prawdy o języku. Wszystko inne
w repozytorium — wprowadzenie, gramatyka, parser, serwer językowy, przeglądarka
— jest materiałem pochodnym i może być w tyle za specyfikacją. Rozbieżność
między pochodną a specyfikacją jest zawsze błędem pochodnej.

## Struktura repozytorium

- `spec/` — specyfikacja języka: `hhhop-spec-v1.2.md` (bieżąca wersja)
  oraz `hhhop-spec-v1.1.md` i `hhhop-spec-v1.0.md` (zamrożone snapshoty
  poprzednich wersji).
- `ONBOARDING.md` — wprowadzenie dla programisty.
- `tooling/` — narzędzia, wszystkie w TypeScript poza gramatyką:
  - `parser/` — parser: korpus plików `.hhhop` na wejściu, obiekty komponentów
    i diagnostyki na wyjściu; własna specyfikacja parsera w hhhop leży
    w `parser/spec-hhhop/`.
  - `lsp/` — serwer językowy zbudowany na parserze: diagnostyki dla całego
    korpusu, podświetlanie, nawigacja, podpowiedzi i zmiana nazw; z integracją
    dla Neovim.
  - `viewer/` — przeglądarka korpusów w przeglądarce WWW: kolumny Millera, graf
    zależności i przepływ po szynach zdarzeń, z odświeżaniem po zmianie plików.
  - `site/` — generator statycznej strony WWW języka: z `ONBOARDING.md` buduje
    stronę główną, indeks cech i po jednej stronie na cechę
    (`npm run build`, wynik w `site/dist/site/`).
  - `tree-sitter-hhhop/` — gramatyka tree-sitter do kolorowania składni.
- `spec-todo.md`, `tooling-todo.md` — notatniki: kandydaci na zmiany
  w specyfikacji i w narzędziach. Nie są źródłem prawdy.
- `collect-specs.sh` — zbiera specyfikacje `.hhhop` z innych projektów do
  lokalnego katalogu `validate/`, który służy do sprawdzania języka na realnym
  kodzie i nie jest śledzony w repozytorium.
- `archive/` — materiał historyczny, poza obiegiem: robocza specyfikacja v0
  (`first.hhhop`), dawne `lab/`, `docs/`, `templates/`, wcześniejsze narzędzia
  i notatki recenzyjne. Nie jest utrzymywany i nie opisuje bieżącego języka.
