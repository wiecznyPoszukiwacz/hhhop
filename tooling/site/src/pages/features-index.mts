/**
 * Features index: intro, "Reading a spec in one minute", one section of
 * feature cards per group, "Also in the language" and "What the
 * implementor must always honor". Counts, group names and titles all
 * come from the model.
 */

import { FEATURES_INDEX, LINKS, SHARED } from '../content.mjs';
import { highlight } from '../highlight.mjs';
import { escapeAttr, escapeText, pad2, renderBlock, renderBlocks, renderPanel, renderTable } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import type { Block, Feature, Group, SiteModel } from '../types.mjs';

/** Path from the features index to the site root. */
const ROOT = '../';

/** Renders the intro: eyebrow, heading with the feature count, lede and the source-of-truth note. */
function renderIntro(model: SiteModel): string {
	return [
		'<section class="container intro">',
		`<p class="eyebrow">${escapeText(FEATURES_INDEX.eyebrow)}</p>`,
		`<h1>${model.features.length}${escapeText(FEATURES_INDEX.headingAfterCount)}<span class="accent">${escapeText(FEATURES_INDEX.headingAccent)}</span>${escapeText(FEATURES_INDEX.headingEnd)}</h1>`,
		`<p class="lede">${escapeText(FEATURES_INDEX.lede)}</p>`,
		`<p class="note">${escapeText(FEATURES_INDEX.noteStart)}<a href="${escapeAttr(LINKS.specification)}">${escapeText(FEATURES_INDEX.noteLink)}</a>${escapeText(FEATURES_INDEX.noteEnd)}</p>`,
		'</section>',
	].join('\n');
}

/**
 * Renders "Reading a spec in one minute": the section's code block in a
 * specification panel next to its lists, the remaining prose below.
 */
function renderOneMinute(blocks: readonly Block[]): string {
	const code = blocks.find((block) => block.kind === 'code');
	const lists = blocks.filter((block) => block.kind === 'list');
	const rest = blocks.filter((block) => block !== code && block.kind !== 'list');
	const pair: string[] = [];
	if (code && code.kind === 'code') {
		pair.push(renderPanel({
			variant: 'spec',
			caption: `<span class="cap-strong">${escapeText(FEATURES_INDEX.panelName)}</span><span class="cap-muted">${escapeText(FEATURES_INDEX.panelKind)}</span>`,
			lines: highlight(code.text, 'hhhop'),
		}));
	}
	if (lists.length > 0) pair.push(`<div class="prose">\n${renderBlocks(lists)}\n</div>`);
	return [
		'<section class="band">',
		'<div class="container one-minute">',
		`<h2>${escapeText(FEATURES_INDEX.oneMinuteHeading)}</h2>`,
		`<div class="pair">\n${pair.join('\n')}\n</div>`,
		`<div class="prose small">\n${renderBlocks(rest)}\n</div>`,
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders one feature card: number, title, teaser and keywords in a single link. */
function renderCard(feature: Feature): string {
	const keywords = feature.keywords.length > 0
		? `<span class="card-keywords">${escapeText(feature.keywords.join(SHARED.separator))}</span>`
		: '';
	return [
		`<a class="card" href="${feature.slug}/index.html">`,
		`<span class="card-number">${pad2(feature.n)}</span>`,
		`<h3>${escapeText(feature.title)}</h3>`,
		`<span class="card-teaser">${escapeText(feature.teaser)}</span>`,
		keywords,
		'</a>',
	].filter((line) => line !== '').join('\n');
}

/** Renders one group: its number range and name on the left, its intro and cards on the right. */
function renderGroup(model: SiteModel, group: Group): string {
	const features = model.features.slice(group.first, group.first + group.count);
	const from = pad2(features[0]!.n);
	const to = pad2(features.at(-1)!.n);
	const range = from === to ? from : `${from}–${to}`;
	const intro = group.intro.length > 0 ? `<div class="prose">\n${renderBlocks(group.intro)}\n</div>` : '';
	return [
		'<section class="band">',
		'<div class="container group">',
		'<div class="group-head">',
		`<p class="range">${range}</p>`,
		`<h2>${escapeText(group.name)}</h2>`,
		'</div>',
		'<div class="group-main">',
		intro,
		`<div class="cards">\n${features.map(renderCard).join('\n')}\n</div>`,
		'</div>',
		'</div>',
		'</section>',
	].filter((line) => line !== '').join('\n');
}

/** Renders "Also in the language": lead paragraph, the wide table, closing prose. */
function renderAlso(blocks: readonly Block[]): string {
	const first = blocks[0];
	const lead = first && first.kind === 'p' ? first : undefined;
	const body = blocks.slice(lead ? 1 : 0).map((block) => {
		if (block.kind === 'table') return renderTable(block, { wide: true, label: FEATURES_INDEX.alsoHeading });
		return `<div class="prose small">\n${renderBlock(block)}\n</div>`;
	});
	return [
		'<section class="band">',
		'<div class="container also">',
		'<div class="section-head">',
		`<h2>${escapeText(FEATURES_INDEX.alsoHeading)}</h2>`,
		lead ? `<div class="prose">\n${renderBlock(lead)}\n</div>` : '',
		'</div>',
		...body,
		'</div>',
		'</section>',
	].filter((line) => line !== '').join('\n');
}

/** Renders "What the implementor must always honor": heading and lead paragraph left, the rest right. */
function renderMust(blocks: readonly Block[]): string {
	const first = blocks[0];
	const lead = first && first.kind === 'p' ? first : undefined;
	return [
		'<section class="band">',
		'<div class="container split must">',
		'<div class="section-head">',
		`<h2>${escapeText(FEATURES_INDEX.mustHeading)}</h2>`,
		lead ? `<div class="prose">\n${renderBlock(lead)}\n</div>` : '',
		'</div>',
		`<div class="prose">\n${renderBlocks(blocks.slice(lead ? 1 : 0))}\n</div>`,
		'</div>',
		'</section>',
	].filter((line) => line !== '').join('\n');
}

/** Renders the features index page. */
export function renderFeaturesIndex(model: SiteModel): string {
	return renderPage({
		title: FEATURES_INDEX.title,
		description: FEATURES_INDEX.lede,
		root: ROOT,
		section: 'features-index',
		main: [
			renderIntro(model),
			renderOneMinute(model.oneMinute),
			...model.groups.map((group) => renderGroup(model, group)),
			renderAlso(model.alsoInTheLanguage),
			renderMust(model.mustAlwaysHonor),
		].join('\n'),
		bandHeading: FEATURES_INDEX.bandHeading,
		languageSwitch: false,
	});
}
