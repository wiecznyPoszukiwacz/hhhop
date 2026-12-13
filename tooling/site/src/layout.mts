/**
 * Shared page layout: document head, header with navigation, closing
 * band and footer. All internal URLs are relative to the page, so the
 * site works from any base path and from `file://`.
 */

import { LINKS, SHARED } from './content.mjs';
import { DEMO_PATH } from './demo.mjs';
import { EXPLAIN_PATH } from './explain.mjs';
import { escapeAttr, escapeText } from './html.mjs';
import type { Feature, Hop, NavSection, PageOptions } from './types.mjs';

/** Output path of the landing page, relative to the site root. */
export const LANDING_PATH = 'index.html';
/** Output path of the features index, relative to the site root. */
export const FEATURES_INDEX_PATH = 'features/index.html';
/** Output path of the Hop by Hop contents, relative to the site root. */
export const HOPS_INDEX_PATH = 'hop-by-hop/index.html';
/** Output path of the page with every written hop, relative to the site root. */
export const HOPS_ALL_PATH = 'hop-by-hop/all/index.html';
/** Output name of the stylesheet. */
export const STYLESHEET_PATH = 'site.css';
/** Output name of the browser script. */
export const SCRIPT_PATH = 'site.js';

/**
 * Inline script of the pages with a language switch: marks the document
 * as script-enabled and applies a stored language before first paint.
 * The Content-Security-Policy in `nginx/default.conf` allows it by its
 * SHA-256 hash; a test keeps the two in step.
 */
export const LANGUAGE_BOOT = "(function(){var c=document.documentElement.classList;c.add('js');try{var l=localStorage.getItem('hhhop.lang');if(l==='go'||l==='py')c.add('lang-'+l)}catch(e){}})()";

/** Returns the output path of a feature page, relative to the site root. */
export function featurePath(feature: Feature): string {
	return `features/${feature.slug}/index.html`;
}

/** Returns the output path of a hop's page, relative to the site root. */
export function hopPath(hop: Hop): string {
	return `hop-by-hop/${hop.slug}/index.html`;
}

/** Renders one entry of the header navigation, marked when it names the current section. */
function navLink(href: string, label: string, current: '' | 'page' | 'true'): string {
	const mark = current ? ` aria-current="${current}"` : '';
	return `<a href="${escapeAttr(href)}"${mark}>${escapeText(label)}</a>`;
}

/** Renders the header: wordmark and main navigation. */
function renderHeader(root: string, section: NavSection): string {
	const features = section === 'features-index' ? 'page' : section === 'feature' ? 'true' : '';
	const hops = section === 'hop-by-hop' ? 'true' : '';
	return [
		'<header class="site-header container">',
		`<a class="wordmark" href="${root}${LANDING_PATH}" aria-label="${escapeAttr(SHARED.homeLabel)}">${SHARED.wordmarkStart}<span>${SHARED.wordmarkAccent}</span></a>`,
		`<nav class="site-nav" aria-label="${escapeAttr(SHARED.navLabel)}">`,
		navLink(LINKS.specification, SHARED.navSpecification, ''),
		navLink(`${root}${HOPS_INDEX_PATH}`, SHARED.navHopByHop, hops),
		navLink(`${root}${FEATURES_INDEX_PATH}`, SHARED.navFeatures, features),
		navLink(`${root}${DEMO_PATH}`, SHARED.navDemo, ''),
		navLink(`${root}${EXPLAIN_PATH}`, SHARED.navExplainer, ''),
		navLink(`${root}${LANDING_PATH}`, SHARED.navOverview, section === 'landing' ? 'page' : ''),
		navLink(LINKS.repository, SHARED.navGitHub, ''),
		'</nav>',
		'</header>',
	].join('\n');
}

/** Renders the closing band: a one-line heading and the primary button. */
function renderBand(heading: string, section: NavSection): string {
	const variant = section === 'landing' ? ' closing-landing' : '';
	return [
		`<section class="closing${variant}">`,
		'<div class="container">',
		`<h2>${escapeText(heading)}</h2>`,
		`<a class="button" href="${escapeAttr(LINKS.specification)}">${escapeText(SHARED.primaryButton)}</a>`,
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the footer: name on the left; spec version, license and repository on the right. */
function renderFooter(): string {
	const repository = `<a href="${escapeAttr(LINKS.repository)}">${escapeText(LINKS.repositoryLabel)}</a>`;
	const license = `<a href="${escapeAttr(LINKS.license)}">${escapeText(SHARED.footerLicense)}</a>`;
	const right = [escapeText(SHARED.footerSpecVersion), license, repository].join(escapeText(SHARED.separator));
	return [
		'<footer class="site-footer container">',
		`<span class="footer-name">${escapeText(SHARED.footerName)}</span>`,
		`<span>${right}</span>`,
		'</footer>',
	].join('\n');
}

/** Wraps a page's main content in the complete HTML document. */
export function renderPage(options: PageOptions): string {
	const head = [
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width, initial-scale=1">',
		`<title>${escapeText(options.title)}</title>`,
		`<meta name="description" content="${escapeAttr(options.description)}">`,
		`<link rel="stylesheet" href="${options.root}${STYLESHEET_PATH}">`,
	];
	if (options.languageSwitch) {
		head.push(`<script>${LANGUAGE_BOOT}</script>`, `<script defer src="${options.root}${SCRIPT_PATH}"></script>`);
	}
	return [
		'<!doctype html>',
		'<html lang="en">',
		'<head>',
		...head,
		'</head>',
		'<body>',
		'<div class="page">',
		renderHeader(options.root, options.section),
		'<main>',
		options.main,
		renderBand(options.bandHeading, options.section),
		'</main>',
		renderFooter(),
		'</div>',
		'</body>',
		'</html>',
		'',
	].join('\n');
}
