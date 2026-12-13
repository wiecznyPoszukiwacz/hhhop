# Changelog — @hhhop/demo

## 0.9.0 — 2026-12-13

- A line may carry variants: the other contents it may come out with
  while nothing in the source settles it, such as another name of a
  method. A line of an `insert` and a `set` take the field `variants`,
  a group and a list of texts. The lines of one group change together,
  each to its text of the same position, so all of them carry the same
  number of texts; validation reports a group that does not
  (`uneven-variants`). A `set` that gives a line a new content takes
  its variants away unless it gives new ones, and `"variants": null`
  takes them away from a line that keeps its content. The state of a
  presentation carries the variants and does not choose among them.

- The view lets the lines with variants drift. Every few seconds, at
  a random moment, one group turns: its lines settle, all at once,
  into another of their contents, the way derived lines settle after
  a move. A line keeps the content it has turned to until the next
  turn, and a step that takes its variants away brings it back to its
  own content in sight. Nothing turns while a move is shown or the
  page is hidden, and without motion every line shows its own
  content. `driftedText`, `driftGroups`, `nextTurn` and `driftPause`
  hold the part of this that needs no page.

- A new scenario, `catalogue` ("A product catalogue with a database"),
  with six panes: three files of the specification (`catalogue.hhhop`,
  `types.hhhop`, `patterns.hhhop`) and `catalogue.ts`, `price-format.ts`
  and `schema.sql`. It opens as a prompt: a component described in a few
  sentences, the way one would ask an AI to build it, and the second
  step only adds sentences; seven lines of what follows are marked as
  guesses, and the lines nothing pins down drift: the name of a method,
  the name of the table in the schema and in every statement, the size
  of a column, the path of the database. The following steps bring
  structure in and settle the guesses: headers of the operations,
  constrained types that feed both the checks and the columns of the
  table, a `managed` tool, which brings in the release of a connection
  that the prose never asked for, `init` and `deinit`, a pattern written
  in its own file and adopted with `follows`, and a delegate. On the way
  the types move to a file of their own, and a small library arrives
  that writes a price for the UI and reads one back. Then a price turns
  from a float into a whole number of cents: a change of one type that
  reaches the check, the column and both functions of the library. The
  last step adds a field: four lines of the specification, eleven lines
  in two files.

## 0.8.0 — 2026-12-13

- A stage that shows the scenario its address asks for: the new
  element `<hhhop-stage catalogue="…">` loads a catalogue, the list of
  the scenarios it offers, and shows one of them as a `<hhhop-demo>`
  in the stage layout. The address of the page names the scenario by
  its id in the parameter `scenario`, as in
  `stage.html?scenario=files`; without one the stage shows the first
  scenario of the catalogue, and an id the catalogue does not have is
  reported with the ids there are. The attributes `steps`, `speed` and
  `tutor` of the stage are handed on to the presentation.
- A catalogue is a JSON document of the format
  `hhhop-demo-catalogue/1`: for every scenario its `id`, its `title`
  and `src`, the address of its document relative to the catalogue.
  `scenarios/index.json` is the catalogue of the scenarios of this
  package; a test keeps it in step with them. `loadCatalogue`,
  `parseCatalogue`, `entryOf` and `requestedScenario` read one and
  find a scenario in it; `CatalogueError` reports what is wrong.
- The stage has a menu of its scenarios above the presentation: the
  title of the scenario shown, which opens a list of links, one per
  scenario of the catalogue. A link followed in place changes the
  address and the presentation without loading the page anew, and the
  Back button of the browser returns to the scenario before; a link
  can also be copied or opened in another tab. The menu closes on
  Escape and when the focus or a click goes elsewhere. A presentation
  on a stage does not show its own title: the menu says it, and the
  title of the page names the scenario in front of its own.
  `addressOf` gives the address that asks for a scenario.
- The stage has settings, behind a button beside the menu: the pace
  of what a move shows (0.5×, 1×, 1.5× or 2×), the size of the text
  of the presentation (85%, 100%, 120% or 140%), and whether moves
  are shown in motion, which follows the visitor's system until it is
  set. A setting takes effect at once and the browser keeps it for
  the next visit, under `hhhop.demo.settings`; `Reset` forgets them
  all. The attribute `speed` of the stage is the pace until the
  visitor sets another. `parseSettings` and `formatSettings` read
  and write what the browser keeps.
- `<hhhop-demo>` takes `motion="on"` or `motion="off"`, and `mount`
  the option `motion`: with it a presentation moves or stays still
  whatever the visitor's system asks for. A change of the attribute,
  and one of `speed`, reaches the presentation shown: `setMotion` and
  `setSpeed` of the view do that. The view marks the presentation
  `data-motion`, and the stylesheet keys its animations on that mark
  in place of the media query.
- The text of a presentation is as large as the stylesheet says times
  the custom property `--demo-text`, 1 unless a page sets it.
- The stage page is such a stage. The package exports the element as
  `@hhhop/demo/stage`, and `page.mjs` registers it beside
  `<hhhop-demo>`.
- A new scenario, `order`: an order as a state machine that announces
  its changes. Its five steps go from two sentences of prose to a
  `states:` section, transitions, a returned error and three events
  on a channel, in two files of specification and two of code. The
  count of guessed lines falls from six to none, and the last step
  brings one back, in plain sight: the bus the specification names
  and does not describe.

## 0.7.0 — 2026-12-13

- The steps can be offered as a list to tick off: with the attribute
  `steps="list"` of `<hhhop-demo>`, or the option `steps` of `mount`,
  the presentation has a list of all steps in place of the buttons of
  the next steps and of the trail. A step on the path is ticked off
  and the current one stands out; a step behind it is a button that
  returns to it, a step that can come next is a button that takes it,
  and a step that can no longer be reached is struck through. `Back`,
  `Start over` and the arrow keys work as before. In a window wider
  than 1100 px the list stands to the left of the step and the panes,
  and the two sides stay beside each other down to 360 px each; in a
  narrower one it stands above them, its tasks side by side as far as
  they fit, each at least 240 px wide. Without the attribute the
  presentation looks as before. The test page shows the sample
  scenario with such a list, and the scenario of several files with
  one as a tutorial; the stage page has the list too.

## 0.6.0 — 2026-12-13

- A scenario can have several panes on either side: a pane names its
  side as `side`, `source` for what the author writes and `derived`
  for what follows from it. Without the field the first pane is the
  source and every other one derived, as before, so the scenarios
  written so far mean what they meant. The `source` panes come first
  in the list; a document that puts one behind a `derived` pane is
  rejected as `misplaced-pane`. `sideOf` and `panesOn` tell the side
  of a pane and the panes of a side.
- The counter sets all `source` panes against all `derived` ones.
  With several `source` panes it counts their files instead of naming
  one, e.g. `5 lines in 2 files → 5 lines in 2 files`. `countLines`
  takes the scenario as its first argument, and a `LineCount` says
  how many panes were touched on either side: `sourcePanes`, and
  `derivedPanes` in place of `panes`.
- A second sample scenario, `scenarios/files.json`, spreads the cart
  over files: two of specification and, over its four steps, four of
  code. Its second step moves a type and an error to a file of their
  own and changes no line of the code, since all `.hhhop` files of a
  directory are one specification. Its third step turns a thrown
  error into a returned one, so the file with the exception class
  goes and one with a result type comes; the last step changes two
  files of the specification at once. A file is there while it holds
  a line.
- The panes stand on two sides, and a side shows one of its files at
  a time, under the tabs of the files it has: a file has its tab
  while it holds a line, so it comes with its first line and goes
  with its last. A tab is a button that shows its file; on a side of
  one file it is plain text, and the presentation looks as before. A
  step forward lets a side show the first of its files that changed.
  The tab of a file the last step touched carries a dot, and the tab
  of a file out of sight that holds a line linked to the traced one
  lights up; a pin or the keyboard brings such a file up. In a
  tutorial the side shows the file of the note, and a file that has
  just gone keeps its tab while its note stands in it. A side is as
  tall as its tallest file, so it does not move when another file is
  shown. The side, not the pane, is marked `is-working` now; the
  title of a pane is a `demo-tab` in `demo-tabs`, and the label of
  the work is `demo-side-status`. The test page plays the scenario
  of several files, also as a tutorial.
- After a move forward the files that change take their turns, in
  the order of their tabs: the side shows the file, its change is
  typed in or, in a file the AI writes, settles out of random
  characters, and after a pause of half a second at the usual pace
  the next file of the side follows. The moment of work comes once,
  before the first file the AI writes. A file that loses its last
  line is shown going and keeps its tab for the pause. In a tutorial
  the side returns to the file of the note when the turns are over.
  A click on a tab while the turns are still on ends them at once:
  every file shows what it holds. A scenario with one file on either
  side plays as before.

## 0.5.0 — 2026-12-13

- The pace of what a move shows can be set: the attribute `speed` of
  `<hhhop-demo>`, or the option `speed` of `mount`, is a share of the
  usual pace, so `speed="0.5"` makes the typing, the moment of work,
  the scramble and the slides take twice as long. A number from 0.1
  to 10 counts; anything that is not a number above zero means the
  usual pace. The test page plays the sample scenario at half the
  pace as well.
- A line that settles in a pane the AI writes catches the eye: every
  character of its new stretch, the random ones and the ones that
  have settled already, takes a colour drawn at random that changes
  with every random character, and so do the characters of a line
  that dissolves. Once the line has settled it is plain text again,
  so nothing coloured stays. A segment carries the colour as `tone`,
  the new kind `fresh` is a settled character still in colour, and
  the stylesheet gives the six colours their look by `data-tone`.

## 0.4.0 — 2026-12-13

- The sample scenario has a fourth step, `Name the limit`: the
  specification gets the constant `MAX_ITEMS` and a `must:` line that
  says when `add` fails, and the line of the code that held the
  number 50 is no longer a guess. The legend drops from two guessed
  lines to one there, on either path.
- The name and the description of a step keep the room the tallest
  of all steps needs, so the panes no longer jump when a step with a
  longer description gives way to one with a shorter one. The texts
  of all steps lie under the current one, invisible and hidden from
  assistive technology.
- The arrow keys move through a presentation that has the focus: the
  right one leads on, to the next part of a tutorial or else to the
  first of the next steps, and the left one leaves the current step.
  A click anywhere in a presentation gives it the focus, and one in
  the stage layout takes it when shown, unless something on the page
  already has it. `Player.forward` makes the move forward, the option
  `focus` of `mount` asks for the focus, and the buttons name their
  keys in `aria-keyshortcuts`.

## 0.3.0 — 2026-12-13

- A trail next to the buttons shows every step of the scenario as a
  dot, the start step first: the steps taken, the current one, the
  ones still ahead and, dimmed, the ones that can no longer be
  reached. A dot of a step taken is a button that returns to that
  step. `trailOf` computes the trail, a state carries it as `trail`,
  and `Player.backTo` returns to a step of the path.
- A scenario may carry a legend: `marks`, which gives every mark of a
  line its meaning in a few words. The view shows the legend under the
  counter, each mark in the colour of its lines and with how many
  lines carry it at the moment, e.g. `Guessed by the AI: 2 lines`, and
  a marked line has the meaning as its hint. `countMarks` counts the
  lines, and a state carries the result as `marks`. Both scenarios
  explain their mark `guess`.
- A line marked `guess` wavers: a blurred double of its text comes
  and goes behind it, so the line seems to drift out of focus and
  back while it stays readable. `prefers-reduced-motion` switches
  that off, and the line is amber as before.

## 0.2.0 — 2026-12-13

The view shows more of what a step did.

- Links between lines: pointing at a line, or moving the focus to it,
  lights up the lines it was made from and the lines made from it, and
  dims the rest. A click or a tap pins the line, so the links stay
  shown. On a pin, and when the keyboard moves the focus, the other
  panes of the stage layout scroll to the first linked line. `linkMap`
  computes the links of a state.
- A counter under the description of the step: how many lines the step
  touched in the first pane and how many in the others, and the same
  for all steps so far, e.g. `3 lines in cart.hhhop → 4 lines in
  1 file`. A touched line is one inserted, changed in place or
  removed; blank lines are not counted, and the start step is where
  counting begins. `countLines` computes it, and a state carries it as
  `stepCount` and `totalCount`.
- Motion after a move, switched off by `prefers-reduced-motion`. A
  line that stays slides from its old place to the new one. After a
  move forward the changes come in two acts: what changed in the first
  pane is typed in behind a blinking caret, and when that is over the
  other panes change and their new text settles out of random
  characters. A move made in the middle of that cuts it short. The
  view gives the stylesheet the distance of a slide as the custom
  property `--demo-shift`, the only inline style it sets; a
  `style-src 'self'` policy allows it.
- What a step removes goes in sight, after a move forward. In the
  first pane it is selected, the way a pointer drags over it, and then
  deleted at one moment: a stretch of a line before the new text is
  typed in its place, whole lines together. In the other panes a
  removed line, marked `is-removed`, dissolves into random characters.
  Then the lines below slide up into the room.
  `scenarios/removal.json` is a small scenario that removes lines,
  and the test page shows it.
- A presentation can be played as a tutorial: `<hhhop-demo tutor>`,
  or `tutor: true` in the options of `mount`, `PresentationView` and
  `Player`. A diff operation may carry a `note`, a sentence about the
  change. In a tutorial a step comes part by part: a part ends in
  front of the next operation with a note, and its note stands in the
  pane under the line it is about, with a button that shows the next
  part or, after the last part, with the buttons of the next steps.
  `Player.proceed` shows the next part, `applyParts` applies a step up
  to a part, and a state carries the part as `part`. Going back leaves
  a whole step. Without `tutor` the notes change nothing. Both
  scenarios have notes, and the test page shows them as tutorials.
- Between the two acts of a move forward the panes that are about to
  change show for a moment that they are being worked on: marked
  `is-working`, they carry the label "AI at work" in their title, a
  light runs under it and their lines step back. A tutorial shows
  that once in a step, in front of the first part that changes those
  panes.

## 0.1.0 — 2026-12-13

First increment: the scenario format, the core that plays it and a DOM
view.

- `src/types.mts` describes a scenario document: the panes, the graph
  of steps, and per step a diff for each pane. A diff is a list of
  `insert`, `remove` and `set` operations that address lines by id, so
  it applies whichever optional steps were taken before it.
- `scenarios/sample.json` is a small scenario with one optional step.
- `parseScenario` and `validateScenario` check a document: its shape,
  its step graph (no unknown step, no cycle, no unreachable step) and
  every path from the start step, so a diff that fails only after some
  optional step is reported together with that path.
- `applyStep` and `replay` compute the content of the panes, and record
  per pane what the last step inserted, changed and removed. A line
  inserted without an id gets a generated one that is the same on
  every path.
- `Player` holds the path taken: forward along the transitions of the
  current step, back by one step, and back to the start.
- `loadScenario` fetches a scenario document and returns it checked.
  `LoadError` means the document could not be fetched or is not JSON;
  a document that is JSON but not a valid scenario gives
  `ScenarioError`.
- `src/view.mts` (exported as `@hhhop/demo/view`) shows a scenario in
  the page: the panes, the name and description of the current step,
  one button per reachable step, `Back` and `Start over`. Lines the
  last step inserted or changed carry `is-inserted` / `is-changed`;
  marks and origins are written to `data-marks` and `data-from`. A
  scenario that fails to load shows the reason in its place.
- `src/element.mts` (exported as `@hhhop/demo/element`) defines the
  `<hhhop-demo src="…">` custom element: it loads the scenario when it
  enters the page and shows it in place of its own content, in the
  light DOM. Any number of them play independently, and changing
  `src` loads the new scenario.
- `<hhhop-demo layout="stage">` is the large layout: larger type, and
  in a window of at least 901 by 561 pixels the presentation fills the
  window and each pane scrolls on its own, so the buttons and the step
  stay in sight. After a move a pane scrolls to the first line the
  step touched. `--demo-stage-offset` subtracts the height of whatever
  the page shows above the presentation.
- `public/index.html` is a test page and `public/demo.css` the
  stylesheet; `public/stage.html` shows the stage layout. `npm start`
  serves them at `http://127.0.0.1:8377/public/index.html`.
