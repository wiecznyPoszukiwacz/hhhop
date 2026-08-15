# tree-sitter-hhhop

Gramatyka tree-sitter dla języka hhhop (spec v1) — na potrzeby kolorowania
składni, przede wszystkim w Neovim.

## Charakter gramatyki

Celowo **płaska i tokenowa**: hhhop strukturyzuje się wcięciami, a ciała
operacji dopuszczają dowolną prozę, więc pełna gramatyka blokowa wymagałaby
zewnętrznego skanera w C i wciąż walczyłaby z tekstem swobodnym. Dla
podświetlania wystarcza rozpoznanie: słów kluczowych, deklaracji z nazwami
(`class X`, `op add`, `state contents`…), prozy `~`, fence'ów, etykiet
`#Label`, literałów, typów i operatorów. Dzięki temu parser **nigdy nie sypie
błędami** na nietypowych liniach (100% skuteczności na `first.hhhop`
i `lab/take4-console.hhhop`). Gramatyka strukturalna może zastąpić tę wersję,
gdy powstanie linter.

## Zawartość

- `grammar.js` — źródło gramatyki
- `src/parser.c` — wygenerowany parser (zacommitowany, żeby instalacja nie
  wymagała `tree-sitter generate`)
- `queries/highlights.scm` — mapowanie na standardowe grupy podświetlania
- `nvim/hhhop.lua` — gotowa integracja z Neovim (filetype + parser + queries)

## Instalacja w Neovim (nvim-treesitter, gałąź master)

1. W konfiguracji Neovim załaduj `nvim/hhhop.lua` (dostosuj ścieżkę
   `HHHOP_REPO` na górze pliku) — np. skopiuj jego treść do swojego configu
   albo `dofile("<repo>/tooling/tree-sitter-hhhop/nvim/hhhop.lua")` po
   załadowaniu nvim-treesitter.
2. Uruchom raz `:TSInstall hhhop` (kompiluje `src/parser.c`; wymaga `cc`).
3. Otwórz dowolny plik `*.hhhop`.

Snippet robi trzy rzeczy: rejestruje filetype `hhhop` dla rozszerzenia
`.hhhop`, wskazuje nvim-treesitter lokalny katalog gramatyki jako źródło
parsera i dokłada `nvim/` do `runtimepath`, żeby Neovim znalazł
`queries/hhhop/highlights.scm` (symlink do głównego pliku queries).

Użytkownicy gałęzi `main` nvim-treesitter: API rejestracji parserów jest tam
inne (`require("nvim-treesitter").install`); do czasu stabilizacji najprościej
zbudować parser ręcznie (`tree-sitter build`) i wrzucić `hhhop.so` do
`~/.local/share/nvim/site/parser/`, a queries jak wyżej.

## Praca nad gramatyką

```sh
npx tree-sitter-cli generate                 # po edycji grammar.js
npx tree-sitter-cli parse ../../first.hhhop ../../lab/take4-console.hhhop --quiet --stat
npx tree-sitter-cli highlight ../../lab/take4-console.hhhop   # podgląd w terminalu
```
