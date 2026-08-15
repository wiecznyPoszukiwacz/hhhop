/**
 * Lexer — physical lines -> LogicalLine[] (`lab/hhhop/lexer.hhhop`, class Lexer).
 * Knows no keyword; keywords are the parser's business.
 */

import type { FilePath, IndentUnit, LabelName, LineKind, LogicalLine, RawText, ScanResult } from './types.mjs';

/** Thrown by `Lexer.scan` when the file path is empty — the only refusal of the lexical layer. */
export class EmptyPathError extends Error {
	/**
	 * Creates the error.
	 */
	public constructor() {
		super('Lexer.scan: file path must not be empty');
		this.name = 'EmptyPathError';
	}
}

/** Result of splitting a line into content and comment. */
export interface CommentSplit {
	text: RawText;
	comment?: RawText;
}

/**
 * Returns true when the character may open a quoted string at this position:
 * the quote must not directly follow a word character (so `user's` is not a string).
 * @param text The line.
 * @param index Index of the quote character.
 * @returns Whether a string literal starts here.
 */
function isQuoteStart(text: string, index: number): boolean {
	if (index === 0) return true;
	const previous = text.charAt(index - 1);
	return !/[A-Za-z0-9_]/.test(previous);
}

/**
 * Replaces fenced fragments and quoted strings with spaces of equal length so that
 * regex-based scans (labels, keywords) do not look inside them.
 * @param text The line text.
 * @returns Masked text of identical length.
 */
export function maskProtected(text: string): string {
	const chars = text.split('');
	let index = 0;
	let quote: string | null = null;
	let inFence = false;
	while (index < chars.length) {
		const ch = chars[index] ?? '';
		if (inFence) {
			if (text.startsWith('```', index)) {
				chars[index] = chars[index + 1] = chars[index + 2] = ' ';
				index += 3;
				inFence = false;
				continue;
			}
			chars[index] = ' ';
			index += 1;
			continue;
		}
		if (quote !== null) {
			if (ch === quote) quote = null;
			chars[index] = ' ';
			index += 1;
			continue;
		}
		if (text.startsWith('```', index)) {
			chars[index] = chars[index + 1] = chars[index + 2] = ' ';
			index += 3;
			inFence = true;
			continue;
		}
		if ((ch === '\'' || ch === '"') && isQuoteStart(text, index)) {
			quote = ch;
			chars[index] = ' ';
			index += 1;
			continue;
		}
		index += 1;
	}
	return chars.join('');
}

/**
 * Turns the text of one .hhhop file into logical lines (spec §3).
 */
export class Lexer {
	/**
	 * Scans a whole file.
	 * @param source Decoded text of the file (a BOM, if present, is skipped).
	 * @param file Path used in spans; must not be empty.
	 * @returns Lines in source order plus the detected indentation unit.
	 * @throws {EmptyPathError} When `file` is empty.
	 */
	public scan(source: string, file: FilePath): ScanResult {
		if (file.length === 0) throw new EmptyPathError();
		const clean = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
		const physical = clean.split('\n').map(line => (line.endsWith('\r') ? line.slice(0, -1) : line));
		if (physical.length > 0 && physical[physical.length - 1] === '' && clean.endsWith('\n')) physical.pop();
		if (clean.length === 0) return { lines: [], indentUnit: 'unknown', indentWidth: 1 };

		const { unit, width } = this.detectIndentUnit(physical);
		const lines: LogicalLine[] = physical.map((raw, position) => {
			const leading = /^[ \t]*/.exec(raw)?.[0] ?? '';
			const rest = raw.slice(leading.length);
			const split = this.splitComment(rest);
			const text = split.text.trimEnd();
			const kind = this.classify(text, split.comment !== undefined);
			const indent = kind === 'blank' || kind === 'comment' ? 0 : this.measureIndent(leading, unit, width);
			const number = position + 1;
			const line: LogicalLine = {
				file,
				number,
				indent,
				kind,
				text,
				labels: this.extractLabels(text),
				raw,
				leading,
				span: {
					file,
					start: { line: number, column: 1 },
					end: { line: number, column: Math.max(1, raw.length) },
				},
			};
			if (split.comment !== undefined) line.comment = split.comment;
			return line;
		});
		return { lines, indentUnit: unit, indentWidth: width };
	}

	/**
	 * Measures the indentation depth of a line from its leading whitespace.
	 * Tabs count as one level each; spaces count `width` per level.
	 * @param leading Leading whitespace of the raw line.
	 * @param unit Detected unit of the file.
	 * @param width Width of one level in spaces (ignored for tabs).
	 * @returns Depth, 0 for no indentation.
	 */
	public measureIndent(leading: string, unit: IndentUnit, width: number): number {
		let tabs = 0;
		let spaces = 0;
		for (const ch of leading) {
			if (ch === '\t') tabs += 1;
			else spaces += 1;
		}
		// Under a tab unit stray spaces are a mixedIndentation diagnostic; four of them are
		// treated as one level so the block tree stays sensible while it is reported.
		const spaceWidth = unit === 'spaces' ? Math.max(1, width) : 4;
		return tabs + Math.floor(spaces / spaceWidth);
	}

	/**
	 * Detects the indentation unit from the first indented, non-blank, non-comment line.
	 * @param physical Raw physical lines.
	 * @returns The unit and its width (1 for tab, run length for spaces).
	 */
	public detectIndentUnit(physical: RawText[]): { unit: IndentUnit; width: number } {
		for (const raw of physical) {
			const leading = /^[ \t]*/.exec(raw)?.[0] ?? '';
			if (leading.length === 0) continue;
			const rest = raw.slice(leading.length).trim();
			if (rest.length === 0 || rest.startsWith('//')) continue;
			if (leading.startsWith('\t')) return { unit: 'tab', width: 1 };
			return { unit: 'spaces', width: leading.length };
		}
		return { unit: 'unknown', width: 1 };
	}

	/**
	 * Splits a line (without indentation) into content and trailing `//` comment.
	 * A `//` inside a fence, a quoted string or a regexp literal does not start a comment.
	 * @param text Line content after indentation.
	 * @returns Content before the comment (not trimmed) and the comment text, if any.
	 */
	public splitComment(text: string): CommentSplit {
		let index = 0;
		let quote: string | null = null;
		let inFence = false;
		let inRegexp = false;
		while (index < text.length) {
			const ch = text.charAt(index);
			const next = text.charAt(index + 1);
			if (inFence) {
				if (text.startsWith('```', index)) {
					inFence = false;
					index += 3;
					continue;
				}
				index += 1;
				continue;
			}
			if (quote !== null) {
				if (ch === quote) quote = null;
				index += 1;
				continue;
			}
			if (inRegexp) {
				if (ch === '\\') {
					index += 2;
					continue;
				}
				if (ch === '/') inRegexp = false;
				index += 1;
				continue;
			}
			if (text.startsWith('```', index)) {
				inFence = true;
				index += 3;
				continue;
			}
			if ((ch === '\'' || ch === '"') && isQuoteStart(text, index)) {
				quote = ch;
				index += 1;
				continue;
			}
			if (ch === '/') {
				if (next === '/') {
					return { text: text.slice(0, index), comment: text.slice(index + 2) };
				}
				const previous = index === 0 ? ' ' : text.charAt(index - 1);
				if (/\s/.test(previous) && next !== '' && !/\s/.test(next)) {
					inRegexp = true;
				}
			}
			index += 1;
		}
		return { text };
	}

	/**
	 * Extracts every `#Name` label from a line, outside fences and quoted strings.
	 * @param text Line content without comment.
	 * @returns Label names in order of appearance, without the hash.
	 */
	public extractLabels(text: string): LabelName[] {
		const masked = maskProtected(text);
		const labels: LabelName[] = [];
		for (const match of masked.matchAll(/#([A-Za-z_][A-Za-z0-9_]*)/g)) {
			labels.push(match[1] ?? '');
		}
		return labels;
	}

	/**
	 * Classifies a line by its first characters.
	 * @param text Content without indentation and comment, right-trimmed.
	 * @param hasComment Whether a comment was split off.
	 * @returns The line kind.
	 */
	public classify(text: string, hasComment: boolean): LineKind {
		if (text.length === 0) return hasComment ? 'comment' : 'blank';
		if (text.startsWith('~')) return 'prose';
		if (text.startsWith('```')) return 'fence';
		return 'code';
	}
}
