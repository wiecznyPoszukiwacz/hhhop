/**
 * Landing page: hero, a specification next to its implementation, five
 * ideas, the placeholder table and the illustrative project tree.
 *
 * The code pair and the placeholder table are taken from the parsed
 * model at build time; the rest of the copy lives in `content.mts`.
 */

import { FILE_TREE, IDEAS, LANDING, LINKS, SHARED } from '../content.mjs';
import { highlight } from '../highlight.mjs';
import { escapeAttr, escapeText, renderPanel, renderSegs, renderTable } from '../html.mjs';
import { FEATURES_INDEX_PATH, featurePath, renderPage } from '../layout.mjs';
import { StructureError } from '../parse.mjs';
import type { CodeLine, Feature, SiteModel, TableBlock } from '../types.mjs';

/** Path from the landing page to the site root. */
const ROOT = './';
/** Spaces between a file name and its note in the project tree. */
const TREE_GAP = 3;

/** Returns the feature with the number `n`; the landing page cannot be built without it. */
function featureByNumber(model: SiteModel, n: number): Feature {
	const feature = model.features.find((candidate) => candidate.n === n);
	if (!feature) throw new StructureError(`landing page: feature ${n} is missing`);
	return feature;
}

/** Returns the first table of a feature's "offers" blocks. */
function firstTable(feature: Feature): TableBlock {
	const table = feature.offers.find((block) => block.kind === 'table');
	if (!table || table.kind !== 'table') {
		throw new StructureError(`landing page: feature ${feature.n} "${feature.title}" has no table in its "What hhhop offers" part`);
	}
	return table;
}

/** Renders the hero: eyebrow, heading with one accented word, lede and the two calls to action. */
function renderHero(): string {
	return [
		'<section class="container hero">',
		`<p class="eyebrow">${escapeText(LANDING.eyebrow)}</p>`,
		`<h1>${escapeText(LANDING.headingStart)}<span class="accent">${escapeText(LANDING.headingAccent)}</span>${escapeText(LANDING.headingEnd)}</h1>`,
		`<p class="lede">${escapeText(LANDING.lede)}</p>`,
		'<div class="actions">',
		`<a class="button" href="${escapeAttr(LINKS.specification)}">${escapeText(SHARED.primaryButton)}</a>`,
		`<a class="text-link" href="${ROOT}${FEATURES_INDEX_PATH}">${escapeText(LANDING.featuresLink)}</a>`,
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the sample feature's specification next to its TypeScript implementation. */
function renderSample(feature: Feature): string {
	const specification = renderPanel({
		variant: 'spec',
		caption: `<span class="cap-strong">${escapeText(LANDING.sampleSpecFile)}</span><span class="cap-muted">${escapeText(LANDING.sampleSpecNote)}</span>`,
		lines: highlight(feature.spec, 'hhhop'),
		landing: true,
	});
	const implementation = renderPanel({
		variant: 'impl',
		caption: `<span class="cap-strong">${escapeText(LANDING.sampleCodeFile)}</span><span class="cap-muted">${escapeText(LANDING.sampleCodeNote)}</span>`,
		lines: highlight(feature.ts, 'ts'),
		landing: true,
	});
	return [
		'<section class="band">',
		'<div class="container sample">',
		'<div class="section-head">',
		`<h2>${escapeText(LANDING.sampleHeading)}</h2>`,
		`<p>${escapeText(LANDING.sampleText)}</p>`,
		'</div>',
		`<div class="pair">\n${specification}\n${implementation}\n</div>`,
		'<div class="sample-foot">',
		`<p class="note">${escapeText(LANDING.sampleNote)}</p>`,
		`<a class="text-link" href="${ROOT}${featurePath(feature)}">${escapeText(LANDING.sampleLink)}</a>`,
		'</div>',
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the "Five ideas" tiles. */
function renderIdeas(): string {
	const tiles = IDEAS.map((idea) => [
		'<div class="tile">',
		`<p class="tile-number">${escapeText(idea.number)}</p>`,
		`<h3>${escapeText(idea.title)}</h3>`,
		`<p>${renderSegs(idea.text)}</p>`,
		'</div>',
	].join('\n'));
	return [
		'<section class="band">',
		'<div class="container ideas">',
		`<h2>${escapeText(LANDING.ideasHeading)}</h2>`,
		`<div class="tiles">\n${tiles.join('\n')}\n</div>`,
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the open-decisions section: text on the left, the feature's placeholder table on the right. */
function renderPlaceholders(feature: Feature): string {
	return [
		'<section class="band">',
		'<div class="container split">',
		'<div class="section-head">',
		`<h2>${escapeText(LANDING.placeholdersHeading)}</h2>`,
		`<p>${escapeText(LANDING.placeholdersText)}</p>`,
		'</div>',
		'<div class="split-side">',
		renderTable(firstTable(feature), { markerColumn: true }),
		`<a class="text-link" href="${ROOT}${featurePath(feature)}">${escapeText(LANDING.placeholdersLink)}</a>`,
		'</div>',
		'</div>',
		'</section>',
	].join('\n');
}

/** Builds the lines of the illustrative project tree: the root, then one aligned line per file. */
function treeLines(): CodeLine[] {
	const width = Math.max(...FILE_TREE.map((entry) => entry.name.length)) + TREE_GAP;
	return [
		{ tabs: 0, toks: [{ t: LANDING.filesRoot, c: '' }] },
		...FILE_TREE.map((entry): CodeLine => ({
			tabs: 1,
			toks: [{ t: entry.name.padEnd(width), c: '' }, { t: entry.note, c: 'p' }],
		})),
	];
}

/** Renders "Many files, one specification": text on the left, the project tree on the right. */
function renderFiles(): string {
	return [
		'<section class="band">',
		'<div class="container split">',
		'<div class="section-head">',
		`<h2>${escapeText(LANDING.filesHeading)}</h2>`,
		`<p>${escapeText(LANDING.filesText)}</p>`,
		'</div>',
		renderPanel({
			variant: 'spec',
			caption: `<span class="cap-muted">${escapeText(LANDING.filesCaption)}</span>`,
			lines: treeLines(),
			landing: true,
		}),
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the landing page. */
export function renderLanding(model: SiteModel): string {
	return renderPage({
		title: LANDING.title,
		description: LANDING.description,
		root: ROOT,
		section: 'landing',
		main: [
			renderHero(),
			renderSample(featureByNumber(model, LANDING.sampleFeature)),
			renderIdeas(),
			renderPlaceholders(featureByNumber(model, LANDING.placeholdersFeature)),
			renderFiles(),
		].join('\n'),
		bandHeading: LANDING.bandHeading,
		languageSwitch: false,
	});
}
