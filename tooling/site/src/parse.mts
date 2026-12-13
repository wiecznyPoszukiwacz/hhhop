/**
 * Parser of ONBOARDING.md: turns the document into the site's content
 * model.
 *
 * ONBOARDING.md uses a small, fixed subset of markdown (headings,
 * paragraphs, bulleted lists, tables, code fences, inline code, bold,
 * italic, links). The parser reads exactly that subset and fails with a
 * `StructureError` naming the place when the document stops matching the
 * structure the site is generated from.
 */

import type { Block, Feature, FeatureDraft, Group, Heading, InlineRun, Seg, SiteModel } from './types.mjs';

/** Heading that closes the features region and opens its own section. */
const HEADING_ALSO = '# Also in the language';
/** Heading of the "one minute" introduction. */
const HEADING_ONE_MINUTE = '## Reading a spec in one minute';
/** Heading of the list of obligations. */
const HEADING_MUST = '# What the implementor must always honor';

/** Bold prefix that opens the "offers" part of every feature. */
const OFFERS_PREFIX = 'What hhhop offers';
/** Longest inline-code segment that still counts as a card keyword. */
const KEYWORD_MAX_LENGTH = 26;
/** Number of keywords shown on a feature card. */
const KEYWORD_COUNT = 4;

const LINK = /\[([^\]]+)\]\([^)]*\)/g;
/**
 * One inline run: bold, a code span or italic. A code span is a run of
 * backticks, the content, and a run of the same length (the CommonMark
 * rule), so the content may hold backtick runs of any other length.
 */
const INLINE_RUN = /\*\*.+?\*\*|(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)|\*[^*]+\*/g;
/** One inline code span; used to split the inside of a bold run. */
const INLINE_CODE = /(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g;
const FEATURE_HEADING = /^(\d+)\. (.*)$/;
const FIRST_SENTENCE = /^(.+?[.?!:])(\s|$)/;
/** Line prefixes that end a paragraph. */
const PARAGRAPH_STOPS = ['```', '- ', '|', '#', '>'];
/** Fence tags of a feature, mapped to the model field they fill. */
const FENCE_FIELDS: Readonly<Record<string, 'spec' | 'ts' | 'go' | 'py'>> = { hhhop: 'spec', ts: 'ts', go: 'go', py: 'py' };

/** Name of the document a `StructureError` is about unless it says otherwise. */
const ONBOARDING_NAME = 'ONBOARDING.md';

/** Raised when a source document does not have the structure the site is generated from. */
export class StructureError extends Error {
	/** The document, or directory of documents, the error is about. */
	public readonly document: string;

	/** Creates the error with a message that names the offending place. */
	public constructor(message: string, document: string = ONBOARDING_NAME) {
		super(message);
		this.name = 'StructureError';
		this.document = document;
	}
}

/** Splits a text into the matches of `pattern` and the stretches between them, in source order. */
function splitRuns(text: string, pattern: RegExp): InlineRun[] {
	const runs: InlineRun[] = [];
	let last = 0;
	for (const match of text.matchAll(pattern)) {
		if (match.index > last) runs.push({ text: text.slice(last, match.index), matched: false });
		runs.push({ text: match[0], matched: true });
		last = match.index + match[0].length;
	}
	if (last < text.length) runs.push({ text: text.slice(last), matched: false });
	return runs;
}

/**
 * Returns the content of a code span: its backtick runs removed, and one
 * space on each side when both sides have one and the content is more
 * than spaces.
 */
function codeSpanText(span: string): string {
	const ticks = /^`+/.exec(span)![0].length;
	const inner = span.slice(ticks, -ticks);
	const padded = inner.startsWith(' ') && inner.endsWith(' ') && inner.trim() !== '';
	return padded ? inner.slice(1, -1) : inner;
}

/**
 * Parses inline markdown into styled segments; links keep only their
 * text. Code inside a bold run becomes its own inline-code segment and
 * the text around it stays bold.
 */
export function parseInline(text: string): Seg[] {
	const source = text.replace(LINK, '$1').replaceAll('` ```fence``` `', '`fence block`');
	const out: Seg[] = [];
	for (const run of splitRuns(source, INLINE_RUN)) {
		if (!run.matched) {
			out.push({ t: run.text, c: '' });
		} else if (run.text.startsWith('**')) {
			for (const piece of splitRuns(run.text.slice(2, -2), INLINE_CODE)) {
				out.push(piece.matched ? { t: codeSpanText(piece.text), c: 'ic' } : { t: piece.text, c: 'b' });
			}
		} else if (run.text.startsWith('`')) {
			out.push({ t: codeSpanText(run.text), c: 'ic' });
		} else {
			out.push({ t: run.text.slice(1, -1), c: 'em' });
		}
	}
	return out;
}

/** Splits one table line into its trimmed cells. */
function tableCells(line: string): string[] {
	return line.trim().replace(/^\|+|\|+$/g, '').split('|').map((cell) => cell.trim());
}

/**
 * Parses the lines of one section into blocks: code fence, table, list
 * or paragraph. `where` names the section in error messages.
 */
export function parseBlocks(raw: readonly string[], where: string): Block[] {
	const blocks: Block[] = [];
	let i = 0;
	while (i < raw.length) {
		const line = raw[i]!;
		if (line.startsWith('```')) {
			const lang = line.slice(3).trim();
			const buffer: string[] = [];
			let j = i + 1;
			while (j < raw.length && !raw[j]!.startsWith('```')) buffer.push(raw[j++]!);
			if (j >= raw.length || raw[j]!.slice(3).trim() !== '') {
				throw new StructureError(`${where}: the \`${lang}\` code fence is not closed`);
			}
			blocks.push({ kind: 'code', lang, text: buffer.join('\n') });
			i = j + 1;
		} else if (line.trim() === '' || line.trim() === '---') {
			i++;
		} else if (line.startsWith('|')) {
			const rows: string[][] = [];
			while (i < raw.length && raw[i]!.startsWith('|')) rows.push(tableCells(raw[i++]!));
			blocks.push({
				kind: 'table',
				head: rows[0]!.map(parseInline),
				rows: rows.slice(2).map((row) => row.map(parseInline)),
			});
		} else if (line.startsWith('- ')) {
			const items: string[] = [];
			while (i < raw.length && (raw[i]!.startsWith('- ') || raw[i]!.startsWith('  '))) {
				const current = raw[i++]!;
				if (current.startsWith('- ')) items.push(current.slice(2));
				else items[items.length - 1] += ' ' + current.trim();
			}
			blocks.push({ kind: 'list', items: items.map(parseInline) });
		} else {
			const buffer: string[] = [];
			while (i < raw.length && raw[i]!.trim() !== '' && !PARAGRAPH_STOPS.some((stop) => raw[i]!.startsWith(stop))) {
				buffer.push(raw[i++]!.trim());
			}
			if (buffer.length === 0) i++;
			else blocks.push({ kind: 'p', segs: parseInline(buffer.join(' ')) });
		}
	}
	return blocks;
}

/** Joins the text of segments, dropping their styles. */
export function plainText(segs: readonly Seg[]): string {
	return segs.map((seg) => seg.t).join('');
}

/** Returns the first sentence of a text: up to the first `.`, `?`, `!` or `:` that ends a word. */
export function firstSentence(text: string): string {
	const match = FIRST_SENTENCE.exec(text);
	return match ? match[1]! : text;
}

/** Builds a feature's page slug: two-digit number, hyphen, title in kebab case. */
export function slugOf(n: number, title: string): string {
	const kebab = title.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replaceAll(' ', '-').replace(/-+/g, '-');
	return `${String(n).padStart(2, '0')}-${kebab}`;
}

/**
 * Finds the `# ` and `## ` headings that stand outside code fences and
 * checks on the way that every fence is closed.
 */
function scanHeadings(lines: readonly string[]): Heading[] {
	const headings: Heading[] = [];
	let fenceLine = -1;
	lines.forEach((line, index) => {
		if (line.startsWith('```')) {
			const opens = line.slice(3).trim() !== '';
			if (fenceLine >= 0 && opens) throw unclosedFence(lines, headings, fenceLine);
			fenceLine = fenceLine >= 0 ? -1 : index;
		} else if (fenceLine < 0) {
			if (line.startsWith('# ')) headings.push({ level: 1, text: line.slice(2), line: index });
			else if (line.startsWith('## ')) headings.push({ level: 2, text: line.slice(3), line: index });
		}
	});
	if (fenceLine >= 0) throw unclosedFence(lines, headings, fenceLine);
	return headings;
}

/** Builds the error for a fence that was opened at `fenceLine` and never closed. */
function unclosedFence(lines: readonly string[], headings: readonly Heading[], fenceLine: number): StructureError {
	const tag = lines[fenceLine]!.slice(3).trim();
	const under = headings.at(-1);
	const place = under ? `under "${under.text}"` : 'at the top of the document';
	return new StructureError(`the \`${tag}\` code fence opened on line ${fenceLine + 1} (${place}) is not closed`);
}

/** Collects the keywords of a feature card from the inline code of its "offers" blocks. */
function keywordsOf(offers: readonly Block[]): string[] {
	const found: string[] = [];
	for (const block of offers) {
		const segs = block.kind === 'p' ? block.segs : block.kind === 'list' ? block.items.flat() : [];
		for (const seg of segs) {
			if (seg.c === 'ic' && !found.includes(seg.t) && seg.t.length <= KEYWORD_MAX_LENGTH) found.push(seg.t);
		}
	}
	return found.slice(0, KEYWORD_COUNT);
}

/** Turns the collected lines of one feature into the feature of the model. */
function buildFeature(draft: FeatureDraft): Feature {
	const where = `feature ${draft.n} "${draft.title}"`;
	const blocks = parseBlocks(draft.raw, where);
	const kinds = blocks.map((block) => block.kind);
	const first = kinds.indexOf('code');
	const last = kinds.lastIndexOf('code');
	if (first < 0) throw new StructureError(`${where}: no code fences found; expected one each of hhhop, ts, go and optionally py`);

	const before = blocks.slice(0, first);
	const lede = before[0];
	if (!lede || lede.kind !== 'p') throw new StructureError(`${where}: the lede paragraph is missing`);
	const offersHead = before[1];
	if (!offersHead || offersHead.kind !== 'p' || !offersHead.segs[0]!.t.startsWith(OFFERS_PREFIX)) {
		throw new StructureError(`${where}: the paragraph opening with bold "${OFFERS_PREFIX}." is missing`);
	}
	const tail = offersHead.segs.slice(1);
	if (tail[0]) tail[0] = { ...tail[0], t: tail[0].t.trimStart() };
	const offers: Block[] = plainText(tail).trim() !== ''
		? [{ kind: 'p', segs: tail }, ...before.slice(2)]
		: before.slice(2);

	const fragments: Partial<Record<'spec' | 'ts' | 'go' | 'py', string>> = {};
	for (const block of blocks.slice(first, last + 1)) {
		if (block.kind !== 'code') {
			throw new StructureError(`${where}: text between the code fences would be dropped; move it before or after them`);
		}
		const field = FENCE_FIELDS[block.lang];
		if (!field) throw new StructureError(`${where}: unexpected \`${block.lang}\` code fence; expected hhhop, ts, go, py`);
		if (fragments[field] !== undefined) throw new StructureError(`${where}: more than one \`${block.lang}\` code fence`);
		fragments[field] = block.text;
	}
	const { spec, ts, go, py } = fragments;
	if (spec === undefined) throw new StructureError(`${where}: the \`hhhop\` code fence is missing`);
	if (ts === undefined) throw new StructureError(`${where}: the \`ts\` code fence is missing`);
	if (go === undefined) throw new StructureError(`${where}: the \`go\` code fence is missing`);

	return {
		n: draft.n,
		title: draft.title,
		group: draft.group,
		lede: lede.segs,
		offers,
		notes: blocks.slice(last + 1),
		spec,
		ts,
		go,
		...(py === undefined ? {} : { py }),
		keywords: keywordsOf(offers),
		slug: slugOf(draft.n, draft.title),
		teaser: firstSentence(plainText(lede.segs)),
	};
}

/** Returns the blocks under the heading line `heading`, up to the next heading of the same or a higher level. */
function sectionBlocks(lines: readonly string[], headings: readonly Heading[], heading: string): Block[] {
	const at = headings.findIndex((candidate) => `${'#'.repeat(candidate.level)} ${candidate.text}` === heading);
	const found = headings[at];
	if (!found) throw new StructureError(`the section "${heading}" is missing`);
	const next = headings.slice(at + 1).find((candidate) => candidate.level <= found.level);
	return parseBlocks(lines.slice(found.line + 1, next ? next.line : lines.length), `section "${heading}"`);
}

/**
 * Parses ONBOARDING.md into the site model.
 *
 * Features live between the first `# ` heading that is directly followed
 * by a numbered `## N. Title` heading and the heading `# Also in the
 * language`. Throws `StructureError` when a structural check fails.
 */
export function parseOnboarding(markdown: string): SiteModel {
	const lines = markdown.split('\n');
	const headings = scanHeadings(lines);

	const endAt = headings.findIndex((heading) => heading.level === 1 && `# ${heading.text}` === HEADING_ALSO);
	if (endAt < 0) throw new StructureError(`the section "${HEADING_ALSO}" is missing`);
	const startAt = headings.findIndex((heading, index) => {
		const next = headings[index + 1];
		return index < endAt && heading.level === 1 && next !== undefined && next.level === 2 && FEATURE_HEADING.test(next.text);
	});
	if (startAt < 0) {
		throw new StructureError(`no feature found: expected a "# Group" heading followed by "## 1. Title" before "${HEADING_ALSO}"`);
	}

	const headingAt = new Map(headings.map((heading) => [heading.line, heading]));
	const groups: Group[] = [];
	const intros: string[][] = [];
	const drafts: FeatureDraft[] = [];
	let current: FeatureDraft | undefined;
	for (let index = headings[startAt]!.line; index < headings[endAt]!.line; index++) {
		const heading = headingAt.get(index);
		if (heading?.level === 1) {
			groups.push({ name: heading.text, first: drafts.length, intro: [], count: 0 });
			intros.push([]);
			current = undefined;
		} else if (heading) {
			const match = FEATURE_HEADING.exec(heading.text);
			if (!match) {
				throw new StructureError(`heading "## ${heading.text}" on line ${index + 1}: expected the form "## N. Title" inside the features region`);
			}
			current = { n: Number(match[1]), title: match[2]!, group: groups.length - 1, raw: [] };
			drafts.push(current);
		} else if (current) {
			current.raw.push(lines[index]!);
		} else {
			intros.at(-1)!.push(lines[index]!);
		}
	}

	drafts.forEach((draft, index) => {
		if (draft.n !== index + 1) {
			throw new StructureError(`feature ${draft.n} "${draft.title}": feature numbers must run from 1 without gaps, in document order; expected ${index + 1} here`);
		}
	});
	groups.forEach((group, index) => {
		group.intro = parseBlocks(intros[index]!, `group "${group.name}"`);
		group.count = drafts.filter((draft) => draft.group === index).length;
		if (group.count === 0) throw new StructureError(`group "${group.name}": the group has no features`);
	});

	return {
		groups,
		features: drafts.map(buildFeature),
		oneMinute: sectionBlocks(lines, headings, HEADING_ONE_MINUTE),
		alsoInTheLanguage: sectionBlocks(lines, headings, HEADING_ALSO),
		mustAlwaysHonor: sectionBlocks(lines, headings, HEADING_MUST),
	};
}
