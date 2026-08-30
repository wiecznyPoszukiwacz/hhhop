# Changelog — @hhhop/viewer

## 0.18.0 — 2026-08-30

Bus-flow: per-handler arrows, keyboard navigation, event highlighting.

- One arrow per `when` handler: a component handling several events
  shows several arrows (labelled `when Event`); a `listens:` entry
  without a matching handler stays one channel-level arrow.
- Labels use the whole flow gap: the gap grows with the arrow count
  and labels ride staggered layers along their arrow, so parallel
  labels stop piling onto one line.
- `n`/`N` walks the arrows, `e`/`E` walks the declared event types;
  the selection is highlighted in the drawing and a bottom strip shows
  its details — for arrows: event, payload, the emitting operations or
  the `when` handler signature; for events: payload, channel, bus,
  plus all sources and listeners, which also light up graphically
  (boxes glow, channel outlined, event bracketed in the `⚡` list).
- `Enter` jumps to the selection's declaration: the emitting
  operation / handler member for arrows, the `event` declaration for
  events. Scroll position survives selection changes.

## 0.17.0 — 2026-08-30

Bus-flow view.

- Key `b` opens a graphical pane (in place of the ribbon): buses drawn
  as horizontal pipes across the screen with their channels nested
  inside as inner pipes (name, envelope type, delivery, declared
  events); channels over an undeclared bus still get a pipe.
- Components that emit events sit above the buses, with curved arrows
  down into the exact channel, labelled `event · payload`; parallel
  arrows into one channel spread out and labels stagger. Listening
  components (via `listens:` or `when` handlers) sit below with arrows
  from the channel.
- Clicking a bus, channel, publisher or listener jumps to its
  declaration in the ribbon (with `u`-return history). Keys:
  `j`/`k`/`h`/`l` scroll, `g`/`G` top/bottom, `b`/`Esc`/`q` close.
- New module `src/client/buses.mts` (pure model extraction + SVG
  rendering) with tests.

## 0.16.0 — 2026-08-30

priv/pub view modes.

- Key `P` toggles between `priv` (everything, the default) and `pub`:
  the consumer's view, which hides private members (`hlpr`, `fn`,
  `state`) from every list and exposes each operation's `effects`
  inline on its row (`⚡ …`) in the component view.
- The active mode is visually distinct: `pub` draws a green stripe
  over the ribbon and tints the status bar; the filter segment shows
  `P:pub`/`P:priv`.
- Jumps (links, search, diagnostics, graph) into a pub-hidden member
  fall back to `priv` automatically instead of getting stuck.

## 0.15.1 — 2026-08-30

- Fix: the `→` link rows generated from a component's relations and
  `uses` dependencies no longer linger in the expanded body — they are
  marked `absorbed` and hidden with the header sections, while still
  feeding the used-by index and the symbol graph. Type links on
  operations, properties and fields stay visible.

## 0.15.0 — 2026-08-30

Type-details overlay.

- Key `t` opens a floating overlay above the ribbon (columns stay
  visible behind it) showing the type declarations reachable from the
  selection: the selected declaration itself, the target of a link
  row, or every type the selection's signature references.
- Each declaration renders as a block — header, fields/constraints/
  members — and any struct/enum/type a member references is inlined
  recursively under that member, indented behind a left rule; cycles
  stop at the first repeat on the inlining path.
- Keys inside the overlay: `j`/`k`/`g`/`G` scroll, `t`/`Esc`/`q`
  close.

## 0.14.0 — 2026-08-30

Header-absorbed sections.

- `uses` joins `guarantees` and `visibility` in the expanded column's
  header info line; sections shown there are dropped from the row list
  below (`HEADER_SECTIONS` filter in `visibleChildren`).
- The header info line is subtler: smaller face, slightly translucent.
- Dependency navigation is unaffected: the component's own `→` link
  rows to its dependencies remain in the list.

## 0.13.0 — 2026-08-30

Collapsed subclasses in the root column.

- Subclass rows (components indented under the corpus component they
  extend) are hidden in the root column by default; the parent row
  gets a `▾n` marker counting its whole collapsed subtree. Only rows
  whose parent is actually in the list collapse — a class extending
  something outside the corpus stays visible.
- Key `s` toggles the collapse; the status bar shows `s:subs▾`/`s:·`.
  A jump (link, search, graph) into a hidden subclass reveals the
  subclasses automatically.

## 0.12.1 — 2026-08-30

- The active (rightmost) column is no longer capped at 64ch: it grows
  into all width left over after the other columns and the preview
  card.

## 0.12.0 — 2026-08-30

Operation summary on the preview card.

- The preview card of an operation (op, accessor, listener) now shows
  its description prose and the `steps` / `must` / `should` / `effects`
  sections as styled blocks — nested lines indented, link and group
  children skipped — so the contract summary is visible before
  descending. The hover tooltip covers the same section set.

## 0.11.0 — 2026-08-30

Operation hover tooltip (supplementary).

- Operation rows (ops, accessors, listeners) get a native `title`
  tooltip: the operation's description prose followed by its `steps`,
  `must` and `should` sections, nested lines indented; link and group
  children are skipped.

## 0.10.0 — 2026-08-30

Column headers and tighter inactive columns.

- Expanded columns get a sticky header: the parent's kind and name,
  plus an info line with its binary flags, relations/detail, and
  one-line `guarantees` / `visibility` section summaries.
- Operation nodes now collect all binary flags into `extra`
  (`deferred`, `view`, `override`, `returns self`), not just
  `deferred` — visible in the header, `m` extras and preview card.
- Inactive columns shrink further (10px face, 9px kind tags, 14–38ch
  widths); operation rows with two-level signatures get a fixed 27px
  height so rows no longer shift vertically when a column changes
  between active and shrunken.

## 0.9.0 — 2026-08-29

Increment 3: fullscreen symbol graph.

- `w` opens a canvas symbol graph in place of the ribbon: nodes are all
  top-level declarations (components plus grouped types, errors,
  consts, params, refs, terms, buses, channels, events), edges
  aggregate the `→` links from each place of use up to its owning
  declaration, weighted by count.
- Hand-rolled force-directed layout (repulsion, springs, centering)
  animated until it cools; no dependencies.
- Node color by kind (components accent, types teal, errors red,
  bus/channel/event yellow, rest dim), radius by degree. Component
  labels always visible, others on hover/highlight or high zoom.
- Interaction: drag pans, wheel zooms around the cursor, hover
  highlights a node with its neighborhood, click jumps to the
  declaration in the ribbon (with `u`-return history). Keys: `+`/`-`
  zoom, `0` resets the view, `w`/`Esc`/`q` close. The declaration
  owning the current ribbon selection starts highlighted.

## 0.8.0 — 2026-08-29

Increment 2: search and the usage index.

- `/` opens fuzzy symbol search over all declarations and qualified
  component members (`Genie.login`): subsequence scorer with word-start
  and consecutive-run bonuses, top-20 live results, `↓`/`↑` (or
  `Ctrl+j`/`k`) to move, `Enter` jumps (with `u`-return history),
  `Esc` closes.
- `?` opens full-text search over the raw sources (case-insensitive
  substring, capped at 200 hits); `Enter` jumps to the nearest node of
  the matched line.
- Used declarations grow a trailing `used by (n)` group with `← name`
  links back to each place of use — the reverse of the existing `→`
  links.

## 0.7.0 — 2026-08-29

Raw source view.

- `v` on a selected element opens a read-only source pane in place of
  the ribbon: the whole file with line numbers, the element's block
  highlighted (header line through the last line of its subtree) and
  scrolled into view. `j`/`k`/`g`/`G` scroll, `v`/`Esc`/`q` close.
- Snapshots now carry raw file contents (`sources`), refreshed by the
  same live-reload push as the parse result.

## 0.6.0 — 2026-08-29

- Operation rows drop signature punctuation: the return type renders in
  a mini font above the operation name, parameters stay type-over-name
  blocks separated by gaps — no parens, commas or `->`. Only `view` and
  `when …` remain as text. The classic string signature stays in the
  preview card.
- Lists sort by kind rank: components order `app → api → service →
  class → utility → rest` (also inside the externals group and under a
  common superclass), operations order `init → deinit → op → fn → get →
  set → when → hlpr`; source order breaks ties.

## 0.5.0 — 2026-08-29

- `external` components moved out of the entry list into their own
  `externals (n)` group, placed before the declaration groups.
- Section rows read inline: the section kind is the row's kind tag
  (accent-colored) and the label is the content joined into one line
  (`uses  Db · Logger`), instead of `section  uses:` with children only.
- Component lists (roots and the externals group) order subclasses
  directly under the class they extend, indented 1.5ch per inheritance
  level — still a flat list for navigation.
- Operation signatures render two-level: each parameter's type in a
  mini font above its name; the rest of the signature tail shrinks to
  0.85em, so long parameter lists no longer crowd out the name.

## 0.4.0 — 2026-08-29

Row readability pass.

- Row labels no longer repeat the declaration keyword — the green kind
  tag is the only kind marker; the label is the bare name.
- Header split into colored parts: the name keeps its category color,
  the signature/type tail (`(a: T) -> R`, `: int = 5`) renders in its
  own color (`.sig`).
- Secondary info — `deferred` on operations, `extends`/`implements`/
  `satisfies`/`follows` on components — moved to a `.extra` field,
  hidden in rows by default and toggled with `m` (`m:extras` in the
  status bar); the preview card always shows it.
- Inactive (left) columns shrink automatically: smaller font with a
  fixed 20px row height, narrower min/max widths.
- Prose rows and card prose are now full-color italic instead of
  comment-gray.

## 0.3.0 — 2026-08-29

Flow-oriented browsing UX.

- Entry ribbon shows components only; other top-level declarations
  (types, errors, constants, params, refs, terms, buses, channels,
  events) live under collapsed per-kind group nodes appended after the
  components, each with a count.
- Declaration links at the place of use: nodes referencing declared
  names (parameter/return/field types, throws/emits, uses/extends/
  implements, `call`/`throw`/`emit`/`use` steps, channel/event wiring)
  get `→ Name` link children; `l`/`Enter` on a link jumps to the
  declaration, `Backspace`/`u` returns to where you jumped from.
- The preview column is now a summary card — object header, its main
  prose and a one-line contents/diagnostics tally — instead of a full
  child listing; details only after descending. Component and error
  descriptions moved into the card and are no longer duplicated as
  child rows.

## 0.2.0 — 2026-08-29

- The entry ribbon now lists all top-level corpus objects directly
  (file then source-line order); the file level is gone from the view.
  Files are still shown per node in the status bar (`file:line`).

## 0.1.0 — 2026-08-29

Initial release (increment 1).

- Node server: scans a directory or glob for `.hhhop` files, parses the
  corpus with `@hhhop/parser`, serves the frontend over HTTP and pushes
  full parse snapshots over WebSocket (`/ws`).
- Live reload: a recursive, debounced file watcher reparses on change
  and broadcasts the new snapshot to all connected clients.
- Zero runtime dependencies: hand-rolled minimal RFC 6455 WebSocket
  endpoint (text frames, masking, ping/pong, close) and static serving
  on Node built-ins.
- Frontend (vanilla TypeScript + Web Components, native ES modules, no
  bundler): Miller-columns ribbon in the ranger/yazi style — unlimited
  columns, each descent adds one to the right.
- Vim-style keys: `h`/`l` shallower/deeper, `j`/`k` list movement,
  `g`/`G` first/last, `Enter` descends, mouse click jumps.
- Live content-category filters: `p` prose, `c` contracts, `e` examples,
  `o` placeholders, `f` fences.
- Integrated parser diagnostics: per-node `✘`/`▲` markers aggregated up
  the tree, a `d`-toggled diagnostics panel with jump-to-node on Enter,
  and counts in the status bar.
- Dark terminal-style theme, monospace/NerdFonts stack.
- CLI: `hhhop-viewer <dir|glob> [--port N] [--host H]`, default port
  4270 on 127.0.0.1.
