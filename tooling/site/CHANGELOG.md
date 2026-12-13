# Changelog — @hhhop/site

## 0.8.0 — 2026-12-13

A third implementation language: Python.

- A feature of `ONBOARDING.md` may carry one `py` code fence next to
  its `hhhop`, `ts` and `go` fences. The feature page shows it as a
  third implementation panel and the language switch gets a Python
  button. A feature without a `py` fence builds as before, with two
  panels; a test requires the fence in every feature of the
  repository's own `ONBOARDING.md`.
- The highlighter knows Python: `#` comments, strings, a keyword list
  and docstrings, which count as comments also when they span several
  lines. A `#` comment that opens with a placeholder word is marked
  like its `//` counterpart.
- The stored language choice may be `py`. The inline script that
  applies it before first paint changed, and with it the hash in the
  Content-Security-Policy of `nginx/default.conf`.
- The copy of the landing page and the features index names Python
  next to TypeScript and Go.

## 0.7.1 — 2026-12-13

- The link `Specification`, in the header and in the closing band,
  leads to version 1.2 of the specification.

## 0.7.0 — 2026-12-13

The demo and the explainer: the stage of the `@hhhop/demo` engine and
the `<hhhop-explain>` element of `@hhhop/explain` are parts of the
site, and the header leads to them and to Hop by Hop.

- New page `/demo/`: nothing but the stage, which fills the window. The
  address names the scenario to show, as in `/demo/?scenario=files`;
  the visitor can choose another from the menu of the stage and set
  the pace, the text size and the animations.
- New page `/explain/`: a short introduction and the explainer with a
  sample of hhhop to start from. A link may carry other source in its
  address, as in `/explain/?code=…`. The build writes the stylesheet
  of the package and its modules beside the page; the typefaces come
  from `demo/fonts.css`.
- The header of every page gains `Hop by Hop`, `Demo` and `Explainer`;
  `Hop by Hop` is marked on the pages of Hop by Hop.
- Beside the page the build writes what the stage loads, taken from
  `tooling/demo/` as it is: the stylesheet of the engine, its modules
  and the scenarios with their catalogue. `assets/demo/fonts.css`
  gives the page the typefaces of the site.
- The site compiles both packages itself, from `tooling/demo/src/`
  (`tsconfig.demo.json`, into `dist/demo/`) and `tooling/explain/src/`
  (`tsconfig.explain.json`, into `dist/explain/`), so the build needs
  neither their own builds nor their dependencies. The modules are served
  as `.js` with their imports rewritten: nginx sends `.mjs` as a
  download, and a browser refuses such a module.
- The Content-Security-Policy gains `connect-src 'self'`: the stage
  fetches its scenarios, which are files of the site.
- `BuildOptions` gains the required `demoDir`, `demoModulesDir`,
  `explainDir` and `explainModulesDir`.
- The image's build context now includes the sources, the stylesheet
  and the scenarios of the engine, and the sources and the stylesheet
  of the explainer.

## 0.6.1 — 2026-12-13

- Inline code follows the CommonMark rule: a span opens with a run of
  backticks and closes with a run of the same length, so text can show
  a triple backtick (`` ``` ``) and a code span can hold one.

## 0.6.0 — 2026-12-13

A menu beside the hop, and wider indentation in code.

- A hop page has a menu of stages and hops on its left; the current hop
  lists its sections there. The menu replaces the stage tabs, the row
  of hops and the section list that stood beside the text. On a narrow
  window it sits above the text and only the current stage lists its
  hops.
- One level of indentation in a code panel is four characters wide
  instead of two, on every page of the site.

## 0.5.0 — 2026-12-13

Hop by Hop: the site renders the form of the specification kept in
`spec/hop-by-hop/`.

- New pages under `/hop-by-hop/`: the contents with every stage, hop
  and section; one page per written hop; and one page with every
  written hop, for searching and for print. No page of the site links
  to them yet.
- An address such as `§14.3` in a hop becomes a link: to the section
  when its hop is written, otherwise to the hop's entry in the
  contents, marked as pending. An address the plan does not list ends
  the build.
- The hop files are read as a strict subset of markdown: `# Hop N —
  Title`, `## N.M Title`, paragraphs, flat lists, tables, code fences
  tagged `hhhop`, `ts` or `go`, and block quotes that open with
  **Ahead:** or **Invalid example**. Anything else ends the build with
  the file and the place named.
- `README.md`, `PLAN.md` and the hop files are checked against each
  other: hop titles, section numbers and section titles must agree.
- `BuildOptions` gains the required `hopByHopDir`, and `renderSite`
  takes the Hop by Hop model as its second argument.
- `StructureError` carries the `document` it is about; the build's
  message names it instead of always naming ONBOARDING.md.
- `renderSegs`, `renderList`, `renderTable`, `renderBlock` and
  `renderBlocks` accept a text renderer, which the hop pages use to
  turn addresses into links.
- The image's build context now includes `spec/hop-by-hop/`.

## 0.4.0 — 2026-12-07

The statistics count visits from browsers, not every request.

- `stats.sh` reports only the visitors that also fetched the
  stylesheet, an address together with a user agent being one visitor.
  Most requests to the public site came from scanners that pose as
  browsers and ask for pages and for files that do not exist; GoAccess
  cannot tell those from people. The selection is `stats-filter.awk`,
  run in the report's container and covered by a test.
- `./stats.sh --all` reports every request as before, now with the
  crawlers GoAccess knows included, under its own report title.
- A volume without access logs ends the script with a message instead
  of an empty report.

## 0.3.0 — 2026-12-07

Visit statistics: access logs that outlast a deploy and a script that
turns them into a report.

- `nginx/default.conf` writes an access log in the combined format to
  `/var/log/nginx/site/access-YYYY-MM.log`, one file per month, next to
  the copy on the container's standard output.
- `compose.yaml` mounts the named volume `logs` there and the
  `Dockerfile` creates the directory for the nginx user. Until now the
  only access log was the container's own, which every deploy discarded
  together with the container.
- `stats.sh` prints the statistics as one self-contained HTML page:
  `./stats.sh > report.html`. It runs GoAccess 1.9.4 in a throwaway
  container without network access, over a read-only mount of the
  volume; known crawlers are left out and visitor addresses are
  anonymized in the report.
- The pages are unchanged: no script, no cookie and no third-party
  request is added.

## 0.2.1 — 2026-12-02

The license is decided: MIT.

- The footer shows `MIT License`, linked to the repository's `LICENSE`
  file, in place of the `[LICENSE]` placeholder.
- `package.json` declares `MIT` instead of `UNLICENSED`.

## 0.2.0 — 2026-12-02

Deployment files and a parser correction.

- Deployment as a Docker container, in the way of `jm.iidy.app`:
  `Dockerfile` (a Node stage that runs the tests and the build, then
  unprivileged nginx on port 8080 holding only the built site),
  `compose.yaml` (service `hhhop-site` on the external `edge` network,
  read-only, without capabilities) and `deploy.sh` (pull, rebuild,
  replace, prune this site's old images). The build context is the
  repository root, because the generator reads `ONBOARDING.md` from
  there; `Dockerfile.dockerignore` keeps it down to that file and this
  package.
- `nginx/default.conf`: revalidated responses, gzip and a strict
  Content-Security-Policy. The one inline script of the feature pages
  is allowed by its SHA-256 hash; a test fails when the script changes
  and the hash does not.
- Parser: code inside a bold run becomes its own inline-code segment and
  the text around it stays bold. The reference parser rendered six such
  segments with literal backticks (three in "Reading a spec in one
  minute", three in feature 16); `test/fixtures/features.json` now
  carries the corrected segments and differs from the handoff's file in
  exactly those six places.

## 0.1.0 — 2026-12-02

First version: the hhhop website as a static site generated from the
repository's `ONBOARDING.md`.

- `npm run build` reads `ONBOARDING.md` and writes the site to
  `dist/site/`: the landing page, the features index and one page per
  feature, one stylesheet, one small script and the fonts. The output is
  plain files with relative URLs only, so it works from any base path
  and from `file://`.
- Parser for the markdown subset of `ONBOARDING.md` (a port of the
  handoff's reference parser). It reads headings outside code fences
  only and finds the features region by its structure, not by the name
  of the first group. A document with a broken structure fails the build
  with a message naming the feature; the previous output is left as it
  was.
- Build-time syntax highlighting for hhhop, TypeScript and Go (a port of
  the handoff's reference lexer). Indentation is rendered as padding, so
  long lines wrap and keep their indentation; no code panel scrolls
  horizontally.
- Feature pages carry both implementations. The language switch shows
  one of them and stores the choice under `hhhop.lang`; without
  JavaScript both are visible and each caption names its language.
- Counts, group names, feature titles and slugs all come from the
  document. The landing page takes its code pair from feature 23 and its
  placeholder table from feature 33, by number; the copy that is not in
  `ONBOARDING.md` lives in `src/content.mts`.
- Fonts are self-hosted as `woff2` (latin subset) with their licence
  texts: Ubuntu Sans (Ubuntu Font Licence 1.0) and JetBrains Mono (SIL
  Open Font License 1.1). The site makes no third-party request.
- Tests: the parser and the highlighter against the handoff fixtures on
  a copy of `ONBOARDING.md` frozen at commit `9197b64`; every structural
  check failing; and, on the live document, the round-trip invariant,
  the page count, link resolution, forbidden strings and an HTML quality
  bar.
