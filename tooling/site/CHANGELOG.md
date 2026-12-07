# Changelog — @hhhop/site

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
