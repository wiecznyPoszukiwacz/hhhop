# Changelog — @hhhop/lsp

## 0.1.0 — 2026-08-22

Initial release.

- Corpus model: from the edited file upward to the nearest directory
  containing `main.hhhop` (fallback: the file's own directory), then all
  `.hhhop` files below it recursively; open editor buffers overlay disk
  content.
- Diagnostics published corpus-wide, with codes matching spec §18.
- Semantic tokens (full + range) as the sole highlighting source.
- Go to definition, find references, hover, document/workspace symbols.
- Completion (section keywords, types, errors, events), rename, folding.
- Neovim integration: `nvim/hhhop.lua` (filetype, `vim.lsp.config`,
  semantic-token-only highlighting).
