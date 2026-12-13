/**
 * Feature page: navigation, head, "What hhhop offers", the specification
 * panel above the implementation panels, notes and previous / next.
 *
 * Every implementation is in the HTML. With scripting, the language
 * switch shows one of them; without it, all are visible one after the
 * other and each caption names its language. A feature without a Python
 * fragment has no Python panel and no Python button.
 */

import { FEATURE_PAGE, SHARED } from '../content.mjs';
import { highlight } from '../highlight.mjs';
import { escapeAttr, escapeText, pad2, renderBlocks, renderPanel, renderSegs } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import type { Feature, ImplementationLanguage, SiteModel } from '../types.mjs';

/** Path from a feature page to the site root. */
const ROOT = '../../';
/** Implementation languages in the order they are shown. */
const LANGUAGES: readonly ImplementationLanguage[] = ['ts', 'go', 'py'];

/** Returns the link from one feature page to another. */
function hrefTo(feature: Feature): string {
	return `../${feature.slug}/index.html`;
}

/** Renders the navigation above a feature: back link, group tabs and the tabs of the current group. */
function renderNavigation(model: SiteModel, feature: Feature): string {
	const back = `${FEATURE_PAGE.backStart}${model.features.length}${FEATURE_PAGE.backEnd}`;
	const groups = model.groups.map((group, index) => {
		const current = index === feature.group ? ' aria-current="true"' : '';
		return `<a class="tab" href="${hrefTo(model.features[group.first]!)}"${current}>${escapeText(group.name)}</a>`;
	});
	const siblings = model.features.filter((other) => other.group === feature.group).map((other) => {
		const current = other.n === feature.n ? ' aria-current="page"' : '';
		return `<a class="chip" href="${hrefTo(other)}"${current}>${pad2(other.n)} ${escapeText(other.title)}</a>`;
	});
	return [
		'<section class="container feature-nav">',
		`<a class="back-link" href="../index.html"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"></path></svg>${escapeText(back)}</a>`,
		`<nav class="group-tabs" aria-label="${escapeAttr(FEATURE_PAGE.groupsLabel)}">`,
		...groups,
		'</nav>',
		`<nav class="feature-tabs" aria-label="${escapeAttr(FEATURE_PAGE.featuresLabel)}">`,
		...siblings,
		'</nav>',
		'</section>',
	].join('\n');
}

/** Renders the caption of an implementation panel: the label, the language name and the language switch. */
function renderImplementationCaption(language: ImplementationLanguage, languages: readonly ImplementationLanguage[]): string {
	const buttons = languages.map((other) => (
		`<button type="button" class="lang" data-lang="${other}" aria-pressed="${other === language}">${escapeText(FEATURE_PAGE.languages[other])}</button>`
	));
	return [
		`<span class="cap-muted">${escapeText(FEATURE_PAGE.implementationCaption)}<span class="lang-name">${escapeText(SHARED.separator + FEATURE_PAGE.languages[language])}</span></span>`,
		`<div class="lang-switch" role="group" aria-label="${escapeAttr(FEATURE_PAGE.languageLabel)}">${buttons.join('')}</div>`,
	].join('\n');
}

/** Renders the specification panel and, under it, one implementation panel per language. */
function renderPanels(feature: Feature): string {
	const specification = renderPanel({
		variant: 'spec',
		caption: `<span class="cap-strong">${escapeText(FEATURE_PAGE.panelName)}</span><span class="cap-muted">${escapeText(FEATURE_PAGE.panelKind)}</span>`,
		lines: highlight(feature.spec, 'hhhop'),
	});
	const languages = LANGUAGES.filter((language) => feature[language] !== undefined);
	const implementations = languages.map((language) => renderPanel({
		variant: 'impl',
		caption: renderImplementationCaption(language, languages),
		lines: highlight(feature[language] ?? '', language),
		language,
	}));
	return ['<div class="panels">', specification, ...implementations, '</div>'].join('\n');
}

/** Renders the previous / next links; the first feature has no previous, the last no next. */
function renderSteps(model: SiteModel, index: number): string {
	const previous = model.features[index - 1];
	const next = model.features[index + 1];
	const links: string[] = [];
	if (previous) links.push(`<a class="step" href="${hrefTo(previous)}">${escapeText(FEATURE_PAGE.previous + previous.title)}</a>`);
	if (next) links.push(`<a class="step step-next" href="${hrefTo(next)}">${escapeText(FEATURE_PAGE.next + next.title)}</a>`);
	return [`<nav class="steps" aria-label="${escapeAttr(FEATURE_PAGE.stepsLabel)}">`, ...links, '</nav>'].join('\n');
}

/** Renders the page of the feature at `index` of the model. */
export function renderFeature(model: SiteModel, index: number): string {
	const feature = model.features[index]!;
	const group = model.groups[feature.group]!;
	const position = `${group.name}${SHARED.separator}${pad2(feature.n)}${FEATURE_PAGE.positionOf}${model.features.length}`;
	const body = [
		'<section class="container feature-body">',
		'<div class="feature-head">',
		`<p class="where">${escapeText(position)}</p>`,
		`<h1>${escapeText(feature.title)}</h1>`,
		`<p class="lede">${renderSegs(feature.lede)}</p>`,
		'</div>',
		'<div class="prose">',
		`<h2 class="label">${escapeText(FEATURE_PAGE.offersLabel)}</h2>`,
		renderBlocks(feature.offers),
		'</div>',
		renderPanels(feature),
	];
	if (feature.notes.length > 0) body.push('<div class="prose">', renderBlocks(feature.notes), '</div>');
	body.push(renderSteps(model, index), '</section>');

	return renderPage({
		title: `${feature.title}${FEATURE_PAGE.titleSuffix}`,
		description: feature.teaser,
		root: ROOT,
		section: 'feature',
		main: [renderNavigation(model, feature), ...body].join('\n'),
		bandHeading: FEATURE_PAGE.bandHeading,
		languageSwitch: true,
	});
}
