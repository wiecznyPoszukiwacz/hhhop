# tooling TODO

Praca narzędziowa wynikająca z decyzji w `spec/hhhop-spec-v1.1.md`.

## Otwarte

- **Linter: stan bez krawędzi wejściowej** (2026-08-22, konsekwencja zniesienia
  zakazu „`state is` nie wprowadza stanu", §16). Po zmianie `state is` po cichu
  tworzy nowy stan, więc literówka w `requires:` nie jest już błędem. Kontrola:
  **warning** dla stanu obecnego w grafie wyłącznie przez `state is` — bez
  żadnej krawędzi wejściowej ani wystąpienia w łańcuchach `states:`.
