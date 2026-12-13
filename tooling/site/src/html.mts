/**
 * HTML building blocks shared by the page templates: escaping, prose
 * blocks, tables and code panels. HTML is written as strings; every
 * piece of text that comes from a source document goes through
 * `escapeText` or `escapeAttr`, or through a text renderer that escapes
 * it while adding links.
 */

import { highlight } from './highlight.mjs';
import { plainText } from './parse.mjs';
import type { Block, CodeLine, CopySeg, PanelOptions, Seg, TableBlock, TableOptions, TextRenderer } from './types.mjs';

/** Deepest indentation rendered; deeper lines share this depth. */
const MAX_INDENT = 6;

/** Escapes text for use as element content. */
export function escapeText(text: string): string {
	return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

/** Escapes text for use inside a double-quoted attribute. */
export function escapeAttr(text: string): string {
	return escapeText(text).replaceAll('"', '&quot;');
}

/** Formats a feature number with two digits. */
export function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

/**
 * Renders styled segments as inline HTML. Code is always escaped as it
 * stands; the text of the other segments goes through `renderText`.
 */
export function renderSegs(segs: readonly CopySeg[], renderText: TextRenderer = escapeText): string {
	return segs.map((seg) => {
		if (seg.c === 'ic') return `<code>${escapeText(seg.t)}</code>`;
		if (seg.c === 'm') return `<code class="marker">${escapeText(seg.t)}</code>`;
		const text = renderText(seg.t);
		if (seg.c === 'b') return `<strong>${text}</strong>`;
		if (seg.c === 'em') return `<em>${text}</em>`;
		return text;
	}).join('');
}

/** Renders a bulleted list. */
export function renderList(items: readonly (readonly Seg[])[], renderText: TextRenderer = escapeText): string {
	return `<ul>\n${items.map((item) => `<li>${renderSegs(item, renderText)}</li>`).join('\n')}\n</ul>`;
}

/** Renders a table with a header row inside its own scrolling wrapper. */
export function renderTable(table: TableBlock, options: TableOptions = {}): string {
	const renderText = options.renderText ?? escapeText;
	const head = table.head.map((cell) => `<th scope="col">${renderSegs(cell, renderText)}</th>`).join('');
	const rows = table.rows.map((row) => {
		const cells = row.map((cell, index) => (
			index === 0 && options.markerColumn
				? `<th scope="row" class="marker">${escapeText(plainText(cell))}</th>`
				: `<td>${renderSegs(cell, renderText)}</td>`
		));
		return `<tr>${cells.join('')}</tr>`;
	});
	const wrapper = options.wide
		? `<div class="table-wrap table-wide" tabindex="0" role="region" aria-label="${escapeAttr(options.label ?? 'Table')}">`
		: '<div class="table-wrap">';
	return `${wrapper}\n<table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows.join('\n')}\n</tbody>\n</table>\n</div>`;
}

/** Renders one block of prose; a code block becomes a captionless specification panel. */
export function renderBlock(block: Block, renderText: TextRenderer = escapeText): string {
	if (block.kind === 'p') return `<p>${renderSegs(block.segs, renderText)}</p>`;
	if (block.kind === 'list') return renderList(block.items, renderText);
	if (block.kind === 'table') return renderTable(block, { renderText });
	const language = block.lang === 'ts' || block.lang === 'go' || block.lang === 'py' ? block.lang : 'hhhop';
	return renderPanel({
		variant: language === 'hhhop' ? 'spec' : 'impl',
		caption: `<span class="cap-muted">${escapeText(block.lang)}</span>`,
		lines: highlight(block.text, language),
	});
}

/** Renders prose blocks one after another. */
export function renderBlocks(blocks: readonly Block[], renderText: TextRenderer = escapeText): string {
	return blocks.map((block) => renderBlock(block, renderText)).join('\n');
}

/** Renders highlighted code lines: one block element per source line, indentation as a class. */
export function renderCodeLines(lines: readonly CodeLine[]): string {
	return lines.map((line) => {
		const indent = line.tabs > 0 ? ` t${Math.min(line.tabs, MAX_INDENT)}` : '';
		const tokens = line.toks.map((token) => {
			if (token.t === '') return '';
			return token.c === '' ? escapeText(token.t) : `<span class="${token.c}">${escapeText(token.t)}</span>`;
		});
		return `<div class="ln${indent}">${tokens.join('')}</div>`;
	}).join('\n');
}

/** Renders a code panel: a figure with a caption row and code lines. */
export function renderPanel(options: PanelOptions): string {
	const classes = ['panel', `panel-${options.variant}`];
	if (options.language) classes.push('impl');
	const language = options.language ? ` data-lang="${options.language}"` : '';
	const code = options.landing ? 'code code-landing' : 'code';
	return [
		`<figure class="${classes.join(' ')}"${language}>`,
		`<figcaption>${options.caption}</figcaption>`,
		`<div class="${code}">`,
		renderCodeLines(options.lines),
		'</div>',
		'</figure>',
	].join('\n');
}
