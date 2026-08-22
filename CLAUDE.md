# hophophop

## Source of truth

`spec/hhhop-spec-v1.1.md` jest **jedynym i głównym** źródłem prawdy dla języka hhhop.
`spec/hhhop-spec-v1.0.md` to zamrożony snapshot poprzedniej wersji — nie edytować.

Wszystkie pliki wygenerowane z niego lub na jego podstawie są **niemiarodajnymi artefaktami**.

Zasady:
- Odpowiedzi o treść specyfikacji formułuj wyłącznie na podstawie `spec/hhhop-spec-v1.1.md`.
- Nie cytuj artefaktów pochodnych i nie traktuj ich jako dowodu na cokolwiek.
- Rozbieżność między artefaktem a źródłem to zawsze błąd artefaktu, nigdy źródła —
  nie „poprawiaj" specyfikacji, żeby zgadzała się z pochodną.
- Zmiany wprowadzaj w źródle; pochodne regeneruje się osobno.

## Struktura repo

- `spec/` — specyfikacja języka (jedyne miejsce bieżącej pracy nad spec)
- `tooling/tree-sitter-hhhop/` — gramatyka tree-sitter
- `validate/` — materiały walidacyjne
- `archive/` — **materiał historyczny, poza obiegiem**: nie czytać jako źródła wiedzy,
  nie edytować, nie zgłaszać rozjazdów między archiwum a spec. Stare lab/, docs/,
  templates/, feedback/, tooling/hhhop-cli i dawne wersje spec żyją tylko tam.
