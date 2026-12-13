/**
 * Tests of the build: the written files, their links, the HTML quality
 * bar, and the rule that nothing on the site hard-codes counts or names.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';

import { buildSite, renderSite, toClassicScript } from '../src/build.mjs';
import { LANDING } from '../src/content.mjs';
import { HOP_BY_HOP_NAME, parseHopByHop, readHopByHopSources } from '../src/hop-by-hop.mjs';
import { LANGUAGE_BOOT, STYLESHEET_PATH } from '../src/layout.mjs';
import { renderFeature } from '../src/pages/feature.mjs';
import { renderFeaturesIndex } from '../src/pages/features-index.mjs';
import { renderLanding } from '../src/pages/landing.mjs';
import { parseOnboarding, StructureError } from '../src/parse.mjs';
import type { BuildOptions, BuildResult, HopByHopModel } from '../src/types.mjs';
import { DEMO_MODULES_DIR, EXPLAIN_MODULES_DIR, LIVE_DEMO, LIVE_EXPLAIN, LIVE_HOP_BY_HOP, LIVE_ONBOARDING, PACKAGE_ROOT, documentWith, featureLines, liveOnboarding } from './helpers.mjs';

/** Strings of the design tool's template syntax; none may reach the output. */
const FORBIDDEN = ['{{', '<sc-', 'x-dc', 'support.js'];
/** Elements that have no closing tag. */
const VOID_ELEMENTS = new Set(['meta', 'link', 'br', 'hr', 'img', 'input']);

/** Temporary directories created by the tests, removed at the end. */
const temporary: string[] = [];
after(() => {
	for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

/** Creates a fresh temporary directory. */
function temporaryDirectory(): string {
	const directory = mkdtempSync(join(tmpdir(), 'hhhop-site-'));
	temporary.push(directory);
	return directory;
}

/** Returns build options that read `onboardingPath` and `hopByHopDir` and write to `outDir`. */
function optionsFor(onboardingPath: string, outDir: string, hopByHopDir: string = LIVE_HOP_BY_HOP): BuildOptions {
	return {
		onboardingPath,
		hopByHopDir,
		outDir,
		assetsDir: join(PACKAGE_ROOT, 'assets'),
		clientScriptPath: join(PACKAGE_ROOT, 'dist', 'src', 'client', 'site.mjs'),
		demoDir: LIVE_DEMO,
		demoModulesDir: DEMO_MODULES_DIR,
		explainDir: LIVE_EXPLAIN,
		explainModulesDir: EXPLAIN_MODULES_DIR,
	};
}

/** Builds the live ONBOARDING.md once and shares the result between tests. */
const liveBuild: { outDir: string; result: BuildResult } = (() => {
	const outDir = join(temporaryDirectory(), 'site');
	return { outDir, result: buildSite(optionsFor(LIVE_ONBOARDING, outDir)) };
})();

/** Parses the repository's current Hop by Hop directory. */
function liveHopByHop(): HopByHopModel {
	return parseHopByHop(readHopByHopSources(LIVE_HOP_BY_HOP));
}

/** Reads a file of the shared live build. */
function readBuilt(path: string): string {
	return readFileSync(join(liveBuild.outDir, path), 'utf8');
}

/** Returns the text files of the shared live build: pages, stylesheet and script. */
function textFiles(): string[] {
	return liveBuild.result.files.filter((file) => /\.(html|css|js)$/.test(file));
}

/** A small document with two groups and three features. */
const SMALL = documentWith([
	'# Group A',
	'',
	...featureLines(1, 'First thing'),
	...featureLines(2, 'Second <thing> & "more"'),
	'# Group B',
	'',
	...featureLines(3, 'Third thing'),
]);

test('the build writes the landing page, the index, one page per feature and the Hop by Hop pages', () => {
	const model = parseOnboarding(liveOnboarding());
	const written = liveHopByHop().hops.flatMap((entry) => (entry.written ? [entry.written] : []));
	const { pages, files } = liveBuild.result;
	assert.equal(pages.length, model.features.length + 2 + written.length + 2);
	assert.ok(pages.includes('index.html'));
	assert.ok(pages.includes('features/index.html'));
	for (const feature of model.features) assert.ok(pages.includes(`features/${feature.slug}/index.html`));
	assert.ok(pages.includes('hop-by-hop/index.html'));
	assert.ok(pages.includes('hop-by-hop/all/index.html'));
	assert.ok(written.length > 0);
	for (const hop of written) assert.ok(pages.includes(`hop-by-hop/${hop.slug}/index.html`));
	for (const page of pages) assert.ok(statSync(join(liveBuild.outDir, page)).isFile(), page);
	assert.ok(files.includes('site.css'));
	assert.ok(files.includes('site.js'));
	assert.ok(files.some((file) => file.endsWith('.woff2')));
});

test('every internal href and src resolves to a file of the output', () => {
	let checked = 0;
	for (const page of liveBuild.result.pages) {
		for (const match of readBuilt(page).matchAll(/\s(?:href|src)="([^"]*)"/g)) {
			const url = match[1]!;
			if (/^https:\/\//.test(url)) continue;
			assert.ok(!/^[a-z]+:|^\/|^#|^$/.test(url), `${page}: "${url}" is not a relative URL`);
			const target = resolve(dirname(join(liveBuild.outDir, page)), url.split('#')[0]!);
			assert.ok(target.startsWith(liveBuild.outDir), `${page}: "${url}" leaves the site`);
			assert.ok(existsSync(target) && statSync(target).isFile(), `${page}: "${url}" does not resolve to a file`);
			checked++;
		}
	}
	assert.ok(checked > liveBuild.result.pages.length * 5);
	for (const match of readBuilt('site.css').matchAll(/url\(([^)]+)\)/g)) {
		assert.ok(existsSync(join(liveBuild.outDir, match[1]!)), `site.css: ${match[1]} does not resolve`);
	}
});

test('no output file carries template syntax of the design tool or inline styles', () => {
	for (const file of textFiles()) {
		const text = readBuilt(file);
		for (const forbidden of FORBIDDEN) assert.ok(!text.includes(forbidden), `${file} contains ${forbidden}`);
		if (file.endsWith('.html')) assert.ok(!/\sstyle=/.test(text), `${file} has an inline style attribute`);
	}
});

test('pages load nothing from a third party', () => {
	for (const page of liveBuild.result.pages) {
		const html = readBuilt(page);
		for (const match of html.matchAll(/<(?:link|script|img|iframe|source)\b[^>]*>/g)) {
			assert.ok(!/https?:|\/\//.test(match[0].replace(/^<script>.*$/s, '')), `${page}: ${match[0]}`);
		}
	}
	assert.ok(!/https?:|@import/.test(readBuilt('site.css')));
	assert.ok(!/https?:/.test(readBuilt('site.js')));
});

test('every page meets the HTML quality bar', () => {
	for (const page of liveBuild.result.pages) {
		const html = readBuilt(page);
		assert.match(html, /^<!doctype html>\n<html lang="en">/, page);
		assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${page}: exactly one h1`);
		for (const landmark of ['<header', '<main>', '<footer', '<nav ']) assert.ok(html.includes(landmark), `${page}: ${landmark}`);
		for (const nav of html.matchAll(/<nav\b[^>]*>/g)) assert.match(nav[0], /aria-label="[^"]+"/, `${page}: unlabelled nav`);
		assert.match(html, /<title>[^<]+<\/title>/, page);
		assert.match(html, /<meta name="description" content="[^"]+">/, page);

		const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));
		levels.forEach((level, index) => {
			assert.ok(index === 0 ? level === 1 : level <= levels[index - 1]! + 1, `${page}: heading level skipped at heading ${index + 1}`);
		});

		const ids = [...html.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]);
		assert.equal(new Set(ids).size, ids.length, `${page}: duplicate id`);

		const open: string[] = [];
		for (const match of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g)) {
			const name = match[2]!.toLowerCase();
			if (VOID_ELEMENTS.has(name)) continue;
			if (match[1] === '') open.push(name);
			else assert.equal(open.pop(), name, `${page}: unbalanced </${name}>`);
		}
		assert.deepStrictEqual(open, [], `${page}: unclosed elements`);
	}
});

test('a feature page carries every implementation and a switch that is off without scripting', () => {
	const model = parseOnboarding(liveOnboarding());
	const html = readBuilt(`features/${model.features[0]!.slug}/index.html`);
	assert.equal(html.match(/<figure class="panel panel-spec"/g)?.length, 1);
	assert.match(html, /<figure class="panel panel-impl impl" data-lang="ts">/);
	assert.match(html, /<figure class="panel panel-impl impl" data-lang="go">/);
	assert.match(html, /<figure class="panel panel-impl impl" data-lang="py">/);
	assert.match(html, /one possible implementation<span class="lang-name"> · TypeScript<\/span>/);
	assert.match(html, /one possible implementation<span class="lang-name"> · Go<\/span>/);
	assert.match(html, /one possible implementation<span class="lang-name"> · Python<\/span>/);
	assert.equal(html.match(/role="group" aria-label="Language"/g)?.length, 3);
	assert.match(html, /data-lang="ts" aria-pressed="true">TypeScript<\/button><button type="button" class="lang" data-lang="go" aria-pressed="false">Go<\/button><button type="button" class="lang" data-lang="py" aria-pressed="false">Python</);
	assert.match(html, /hhhop\.lang/);
	assert.match(html, /<script defer src="\.\.\/\.\.\/site\.js"><\/script>/);

	const css = readBuilt('site.css');
	assert.match(css, /\.lang-switch \{\s*display: none;/);
	assert.match(css, /\.js \.lang-switch \{\s*display: flex;/);
});

test('header navigation marks the current section', () => {
	const model = parseOnboarding(liveOnboarding());
	assert.match(readBuilt('index.html'), /<a href="\.\/index\.html" aria-current="page">Overview<\/a>/);
	assert.match(readBuilt('features/index.html'), /<a href="\.\.\/features\/index\.html" aria-current="page">Features<\/a>/);
	assert.match(readBuilt(`features/${model.features[0]!.slug}/index.html`), /<a href="\.\.\/\.\.\/features\/index\.html" aria-current="true">Features<\/a>/);
	assert.match(readBuilt('index.html'), /<a href="\.\/hop-by-hop\/index\.html">Hop by Hop<\/a>/);
	assert.match(readBuilt('hop-by-hop/index.html'), /<a href="\.\.\/hop-by-hop\/index\.html" aria-current="true">Hop by Hop<\/a>/);
	assert.match(readBuilt('index.html'), /<a href="\.\/explain\/index\.html">Explainer<\/a>/);
});

test('the footer names the spec version, links the license and the repository', () => {
	for (const page of liveBuild.result.pages) {
		const footer = /<footer[\s\S]*<\/footer>/.exec(readBuilt(page))?.[0] ?? '';
		assert.ok(
			footer.includes('<span>spec v1.1 · <a href="https://github.com/wiecznyPoszukiwacz/hhhop/blob/develop/LICENSE">MIT License</a> · <a href="https://github.com/wiecznyPoszukiwacz/hhhop">github.com/wiecznyPoszukiwacz/hhhop</a></span>'),
			`${page}: unexpected footer`,
		);
		assert.ok(!readBuilt(page).includes('[LICENSE]'), `${page}: license placeholder left`);
	}
});

test('counts, group names and titles come from the document', () => {
	const model = parseOnboarding(SMALL);
	const index = renderFeaturesIndex(model);
	assert.match(index, /<h1>3 features, /);
	assert.match(index, /<p class="range">01–02<\/p>\n<h2>Group A<\/h2>/);
	assert.match(index, /<p class="range">03<\/p>\n<h2>Group B<\/h2>/);
	assert.equal(index.match(/<a class="card"/g)?.length, 3);
	assert.match(index, /<a class="card" href="02-second-thing-more\/index\.html">/);

	const second = renderFeature(model, 1);
	assert.match(second, /All 3 features<\/a>/);
	assert.match(second, /<p class="where">Group A · 02 of 3<\/p>/);
	assert.match(second, /<a class="tab" href="\.\.\/01-first-thing\/index\.html" aria-current="true">Group A<\/a>/);
	assert.match(second, /<a class="tab" href="\.\.\/03-third-thing\/index\.html">Group B<\/a>/);
	assert.match(second, /<a class="chip" href="\.\.\/02-second-thing-more\/index\.html" aria-current="page">02 /);
	assert.match(second, /<a class="step" href="\.\.\/01-first-thing\/index\.html">Previous: First thing<\/a>/);
	assert.match(second, /<a class="step step-next" href="\.\.\/03-third-thing\/index\.html">Next: Third thing<\/a>/);
	for (const html of [index, second]) assert.ok(!/\b33\b/.test(html) && !html.includes('Types and data'));

	assert.ok(!renderFeature(model, 0).includes('Previous: '));
	assert.ok(!renderFeature(model, 2).includes('Next: '));
});

test('text from the document is escaped', () => {
	const second = renderFeature(parseOnboarding(SMALL), 1);
	assert.match(second, /<title>Second &lt;thing&gt; &amp; "more" · hhhop<\/title>/);
	assert.match(second, /<h1>Second &lt;thing&gt; &amp; "more"<\/h1>/);
	assert.match(second, /<meta name="description" content="Lede of Second &lt;thing&gt; &amp; &quot;more&quot;\.">/);
	assert.ok(!second.includes('<thing>'));
});

test('the landing page takes its code pair and its table from the model', () => {
	const model = parseOnboarding(liveOnboarding());
	const sample = model.features.find((feature) => feature.n === LANDING.sampleFeature)!;
	const placeholders = model.features.find((feature) => feature.n === LANDING.placeholdersFeature)!;
	const table = placeholders.offers.find((block) => block.kind === 'table');
	assert.ok(table && table.kind === 'table');
	const html = renderLanding(model);
	assert.equal(html.match(/<th scope="row" class="marker">/g)?.length, table.rows.length);
	assert.equal(html.match(/<th scope="col">/g)?.length, table.head.length);
	assert.equal(html.match(/<figure class="panel /g)?.length, 3);
	assert.ok(html.includes(`href="./features/${sample.slug}/index.html"`));
	assert.ok(html.includes(`href="./features/${placeholders.slug}/index.html"`));
	assert.ok(html.includes('a project (illustrative)'));
	assert.ok(!html.includes('lang-switch'));
});

test('the landing page fails loudly when its sample feature is missing', () => {
	const model = parseOnboarding(SMALL);
	assert.throws(() => renderLanding(model), (error: unknown) => (
		error instanceof StructureError && /landing page: feature \d+ is missing/.test(error.message)
	));
	assert.throws(() => renderSite(model, liveHopByHop()), StructureError);
});

test('a rebuild removes stale files', () => {
	const outDir = join(temporaryDirectory(), 'site');
	buildSite(optionsFor(LIVE_ONBOARDING, outDir));
	mkdirSync(join(outDir, 'features', '99-gone'), { recursive: true });
	writeFileSync(join(outDir, 'features', '99-gone', 'index.html'), 'stale');
	const result = buildSite(optionsFor(LIVE_ONBOARDING, outDir));
	assert.ok(!existsSync(join(outDir, 'features', '99-gone')));
	assert.deepStrictEqual(result.files, liveBuild.result.files);
});

test('a failed build leaves the previous output untouched', () => {
	const directory = temporaryDirectory();
	const outDir = join(directory, 'site');
	buildSite(optionsFor(LIVE_ONBOARDING, outDir));
	const broken = join(directory, 'BROKEN.md');
	writeFileSync(broken, liveOnboarding().replace('```go', '```php'));
	assert.throws(() => buildSite(optionsFor(broken, outDir)), (error: unknown) => (
		error instanceof StructureError && /^feature 1 "/.test(error.message)
	));
	assert.equal(readFileSync(join(outDir, 'index.html'), 'utf8'), readBuilt('index.html'));
});

test('a hop with an address the plan does not know fails the build and leaves the previous output untouched', () => {
	const directory = temporaryDirectory();
	const outDir = join(directory, 'site');
	buildSite(optionsFor(LIVE_ONBOARDING, outDir));
	const broken = join(directory, 'hop-by-hop');
	cpSync(LIVE_HOP_BY_HOP, broken, { recursive: true });
	const first = readHopByHopSources(broken).files[0]!;
	writeFileSync(join(broken, first.name), `${first.text}\nSee §99.9.\n`);
	assert.throws(() => buildSite(optionsFor(LIVE_ONBOARDING, outDir, broken)), (error: unknown) => (
		error instanceof StructureError && error.document === HOP_BY_HOP_NAME && error.message === `${first.name}: the address §99.9 names no section of the plan`
	));
	assert.equal(readFileSync(join(outDir, 'hop-by-hop', 'index.html'), 'utf8'), readBuilt('hop-by-hop/index.html'));
});

test('the image is built with the Hop by Hop directory in its context', () => {
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'Dockerfile'), 'utf8').includes('COPY spec/hop-by-hop /repo/spec/hop-by-hop\n'),
		'Dockerfile must copy spec/hop-by-hop next to ONBOARDING.md',
	);
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'Dockerfile.dockerignore'), 'utf8').includes('!spec/hop-by-hop\n'),
		'Dockerfile.dockerignore must let spec/hop-by-hop into the build context',
	);
});

test('the build refuses to replace a directory that is not a previous build', () => {
	const outDir = temporaryDirectory();
	writeFileSync(join(outDir, 'notes.txt'), 'keep me');
	assert.throws(() => buildSite(optionsFor(LIVE_ONBOARDING, outDir)), /refusing to replace/);
	assert.equal(readFileSync(join(outDir, 'notes.txt'), 'utf8'), 'keep me');
});

test('the Content-Security-Policy of the deployment allows the one inline script by its hash', () => {
	const hash = createHash('sha256').update(LANGUAGE_BOOT).digest('base64');
	const configuration = readFileSync(join(PACKAGE_ROOT, 'nginx', 'default.conf'), 'utf8');
	assert.ok(
		configuration.includes(`script-src 'self' 'sha256-${hash}';`),
		`nginx/default.conf must allow the inline script: expected 'sha256-${hash}' in script-src`,
	);
	let inline = 0;
	for (const page of liveBuild.result.pages) {
		for (const match of readBuilt(page).matchAll(/<script>([\s\S]*?)<\/script>/g)) {
			assert.equal(match[1], LANGUAGE_BOOT, `${page}: an inline script the policy does not allow`);
			inline++;
		}
		assert.ok(!/\son[a-z]+="/.test(readBuilt(page)), `${page}: inline event handler`);
	}
	assert.equal(inline, parseOnboarding(liveOnboarding()).features.length);
});

test('the access log directory is the same in the server configuration, the image and the volume', () => {
	const directory = '/var/log/nginx/site';
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'nginx', 'default.conf'), 'utf8').includes(`access_log ${directory}/access-$log_month.log combined;`),
		`nginx/default.conf must write the access log to ${directory}`,
	);
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'Dockerfile'), 'utf8').includes(`install -d -o nginx -g nginx ${directory}\n`),
		`Dockerfile must create ${directory} for the nginx user`,
	);
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'compose.yaml'), 'utf8').includes(`- logs:${directory}\n`),
		`compose.yaml must mount the logs volume at ${directory}`,
	);
});

test('the statistics script reads the volume the deployment creates', () => {
	const compose = readFileSync(join(PACKAGE_ROOT, 'compose.yaml'), 'utf8');
	const project = /^name: (\S+)$/m.exec(compose)?.[1];
	const volume = /^volumes:\n  (\S+):$/m.exec(compose)?.[1];
	assert.ok(project && volume, 'compose.yaml must name the project and declare one volume');
	assert.ok(
		readFileSync(join(PACKAGE_ROOT, 'stats.sh'), 'utf8').includes(`\nVOLUME=${project}_${volume}\n`),
		`stats.sh must read the volume ${project}_${volume}`,
	);
});

test('the statistics filter keeps the visitors that fetched the stylesheet, and nobody else', () => {
	const firefox = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';
	const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
	const lines = [
		// A browser: a page, the stylesheet, another page.
		`203.0.113.7 - - [06/Dec/2026:10:00:00 +0000] "GET / HTTP/1.1" 200 100 "-" "${firefox}"`,
		`203.0.113.7 - - [06/Dec/2026:10:00:01 +0000] "GET /${STYLESHEET_PATH} HTTP/1.1" 200 100 "https://hhhop.dev/" "${firefox}"`,
		`203.0.113.7 - - [06/Dec/2026:10:00:05 +0000] "GET /features/index.html HTTP/1.1" 200 100 "https://hhhop.dev/" "${firefox}"`,
		// A scanner posing as a browser: no stylesheet, and a look-alike path does not count.
		`198.51.100.9 - - [06/Dec/2026:11:00:00 +0000] "GET / HTTP/1.1" 200 100 "www.google.com" "${chrome}"`,
		`198.51.100.9 - - [06/Dec/2026:11:00:01 +0000] "GET /.env HTTP/1.1" 404 100 "-" "${chrome}"`,
		`198.51.100.9 - - [06/Dec/2026:11:00:02 +0000] "GET /wp-admin/${STYLESHEET_PATH} HTTP/1.1" 404 100 "-" "${chrome}"`,
		// The browser's address with another user agent is another visitor.
		`203.0.113.7 - - [07/Dec/2026:09:00:01 +0000] "GET /wp-login.php HTTP/1.1" 404 100 "-" "${chrome}"`,
		// A browser that only revalidated the stylesheet, asked for with a query string.
		`198.51.100.30 - - [07/Dec/2026:09:30:00 +0000] "GET /index.html HTTP/1.1" 200 100 "-" "${firefox}"`,
		`198.51.100.30 - - [07/Dec/2026:09:30:01 +0000] "GET /${STYLESHEET_PATH}?v=2 HTTP/1.1" 304 0 "-" "${firefox}"`,
	];
	const log = join(temporaryDirectory(), 'access.log');
	writeFileSync(log, `${lines.join('\n')}\n`);
	const filter = spawnSync('awk', ['-f', join(PACKAGE_ROOT, 'stats-filter.awk'), 'pass=1', log, 'pass=2', log], { encoding: 'utf8' });
	assert.equal(filter.status, 0, filter.stderr);
	assert.deepEqual(
		filter.stdout.trimEnd().split('\n'),
		lines.filter((_, index) => [0, 1, 2, 7, 8].includes(index)),
	);
});

test('the browser script is a classic script', () => {
	const script = readBuilt('site.js');
	assert.ok(!/^\s*(?:import|export)\b/m.test(script));
	assert.match(script, /^\(function \(\) \{\n'use strict';/);
	assert.equal(toClassicScript('const a = 1;\nexport {};\n'), "(function () {\n'use strict';\nconst a = 1;\n})();\n");
	assert.throws(() => toClassicScript("import { a } from './a.mjs';\n"), /must not import or export/);
});
