# hhhop

Język specyfikacji kontraktów oprogramowania, projektowany wokół pary
**autor-człowiek / czytelnik-człowiek-lub-AI**: składnia ma być szybka
w pisaniu i wybaczająca, a tam gdzie to możliwe pokrywać się z konwencjami
masowo obecnymi w korpusach treningowych modeli (TypeScript, design-by-contract,
klasyka OOP), żeby czytelnik rozumiał ją „za darmo".

Specyfikacja opisuje kontrakty (typy, klasy, operacje, eventy, maszyny stanów,
sekcje `requires`/`guarantees`/`steps`/`should`/`effects`), a implementację
w języku docelowym dostarcza człowiek lub AI na jej podstawie.

## Struktura repozytorium

- `first.hhhop` — robocza specyfikacja języka (v0, kamień węgielny): dokument
  pokazujący składnię i dostępne sekcje na przykładach. Plik `#HumanOnly` —
  edytowany wyłącznie przez właściciela projektu.
- `spec/` — zredagowana specyfikacja języka: `hhhop-spec-v1.md` (źródło)
  i `hhhop-spec-v1.html` (wersja do czytania w przeglądarce).
- `lab/` — specyfikacje innych projektów spisane w hhhop; służą do testowania
  kompletności języka na realnym kodzie (co się nie dało zapisać → kandydat
  na nową konstrukcję). `lab/hhhop/` to specyfikacja parsera hhhop w hhhop
  (dogfooding) wraz z listą luk języka i notatnikiem `TODO.md`.
- `docs/` — materiały dla użytkownika języka: `quickstart.md` (od klona do
  pierwszego `hhhop check`), `cheatsheet.md` (ściąga składni na jedną stronę),
  `ai-contract-prompt.md` (snippet do zlecania implementacji AI).
- `templates/` — szablony startowe `.hhhop` do kopiowania (komponent, typy,
  maszyna stanów); przechodzą `hhhop check` bez diagnostyk.
- `FEEDBACK.md` — notatnik early adoptera: zgrzyty i braki języka wychwycone
  podczas realnego użycia, do późniejszego wchłonięcia przez TODO/spec.
- `tooling/` — narzędzia: `hhhop-cli/` (parser + linter + CLI `hhhop check|dump|report`
  w TypeScript, implementacja `lab/hhhop/`) i `tree-sitter-hhhop/` (podświetlanie
  składni w edytorach).
- `archive/` — historyczne notatki recenzyjne z kolejnych iteracji języka
  (uwagi do słów kluczowych, listy braków i propozycji); ich treść została
  już wchłonięta do `first.hhhop`.
