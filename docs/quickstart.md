# hhhop — quickstart (early adopter)

Środowisko: Node ≥ 20, git. Przetestowane na świeżym klonie.

## Instalacja (raz)

```sh
git clone <repo-url> hophophop
cd hophophop/tooling/hhhop-cli
npm ci
npm run build
npm link          # daje globalne polecenie `hhhop`
```

Jeśli `npm link` nie wchodzi (uprawnienia), zamiast tego alias:

```sh
alias hhhop='node /ścieżka/do/hophophop/tooling/hhhop-cli/dist/src/cli.mjs'
```

Weryfikacja:

```sh
hhhop check lab/hhhop     # z katalogu głównego repo — powinno wypisać diagnostyki i podsumowanie
```

## Codzienne użycie

```sh
hhhop check <plik-lub-katalog>    # parse + lint; exit 0 = czysto (warningi dopuszczalne)
hhhop check --strict <ścieżka>    # + diagnostyki doradcze (brak uses:, proza bez ~)
hhhop report <ścieżka>            # inwentarz TBD, graf zależności, deprecated
hhhop dump <plik> --json          # AST jako JSON (dla narzędzi / AI)
```

Diagnostyki: `plik:linia:kolumna: severity[kod]: komunikat`. Kody objaśnione
w `tooling/hhhop-cli/src/types.mts`.

## Gdzie co jest

- `spec/hhhop-spec-v1.md` — jedyne źródło prawdy o języku
- `docs/cheatsheet.md` — ściąga składni na jedną stronę
- `templates/` — szablony startowe `.hhhop` (kopiuj i wypełniaj)
- `docs/ai-contract-prompt.md` — snippet do zlecania implementacji AI na podstawie spec
- `FEEDBACK.md` — tu dopisuj zgrzyty i braki języka (format w pliku)

## Neovim (podświetlanie składni)

Pełna instrukcja: `tooling/tree-sitter-hhhop/README.md`. Skrót
(nvim-treesitter, gałąź master):

1. W configu Neovim: `dofile("<repo>/tooling/tree-sitter-hhhop/nvim/hhhop.lua")`
   (wcześniej dostosuj `HHHOP_REPO` na górze tego pliku do ścieżki klona).
2. Raz: `:TSInstall hhhop` (kompiluje parser; wymaga `cc`).
3. Otwórz dowolny `*.hhhop`.
