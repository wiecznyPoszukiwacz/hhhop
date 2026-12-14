/**
 * Lexer: splits one file's text into logical lines — indentation,
 * comments, prose, fences, labels. Knows nothing about declarations or
 * the corpus. Language rules: spec/hhhop-spec-v1.1.md §3.
 */

import type { Diagnostic, LexedFile, LogicalLine, Span } from './types.mjs';

/** Regular expression matching a label token `#Name` (§3.5). */
const LABEL_RE = /#([A-Za-z][A-Za-z0-9_]*)/;

/**
 * Computes the indentation depth of a raw line: the number of leading
 * whitespace characters (tab or space each counting one unit).
 */
function indentOf(raw: string): number {
	let i = 0;
	while (i < raw.length && (raw[i] === '\t' || raw[i] === ' ')) i++;
	return i;
}

/**
 * Strips a `//` comment from a line. A comment can start only outside
 * prose and outside inline backtick fences (§3.2): once a `~` opens
 * prose, everything after it is literal.
 */
function stripComment(text: string): string {
	let inBackticks = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (ch === '`') inBackticks = !inBackticks;
		if (!inBackticks && ch === '~') return text;
		if (!inBackticks && ch === '/' && text[i + 1] === '/') {
			return text.slice(0, i).trimEnd();
		}
	}
	return text;
}

/**
 * Builds the span of one physical line region.
 */
function lineSpan(file: string, line: number, startCol: number, endCol: number): Span {
	return { file, startLine: line, startCol, endLine: line, endCol };
}

/**
 * Lexes one file into logical lines: blank lines are dropped, comments
 * stripped, prose and multi-line fences recognized, labels extracted.
 * Never throws; problems become diagnostics.
 */
export function lexFile(path: string, content: string): LexedFile {
	const lines: LogicalLine[] = [];
	const diagnostics: Diagnostic[] = [];
	const raw = content.split(/\r\n|\n|\r/);

	let i = 0;
	while (i < raw.length) {
		const rawLine = raw[i] ?? '';
		const indent = indentOf(rawLine);
		const body = rawLine.slice(indent);
		const lineNo = i + 1;

		if (body.trim() === '') { i++; continue; }

		// Multi-line fence: opens with ``` and has no closing ``` on the
		// same line; runs until a line whose trimmed content is ``` alone.
		// Inside, all lexical rules are suspended (§3.4).
		if (body.startsWith('```') && !body.slice(3).includes('```')) {
			const language = body.slice(3).trim() || undefined;
			const contentLines: string[] = [];
			let j = i + 1;
			let closed = false;
			for (; j < raw.length; j++) {
				const inner = raw[j] ?? '';
				if (inner.trim() === '```') { closed = true; break; }
				// Dedent by the opening line's indentation; shallower lines
				// still belong to the fence (§3.4).
				contentLines.push(inner.slice(Math.min(indent, indentOf(inner))));
			}
			const endLine = closed ? j + 1 : raw.length;
			if (!closed) {
				diagnostics.push({
					severity: 'warning',
					code: 'unclosed-fence',
					message: 'Multi-line fence is not closed; it runs to the end of the file.',
					span: lineSpan(path, lineNo, indent + 1, indent + body.length),
				});
			}
			lines.push({
				indent,
				text: contentLines.join('\n'),
				span: {
					file: path, startLine: lineNo, startCol: indent + 1,
					endLine, endCol: closed ? (raw[j] ?? '').length : (raw[raw.length - 1] ?? '').length,
				},
				lineKind: 'fence',
				fenceLanguage: language,
			});
			i = closed ? j + 1 : raw.length;
			continue;
		}

		const stripped = stripComment(body);
		if (stripped.trim() === '') { i++; continue; }

		const isProse = stripped.startsWith('~');
		const label = LABEL_RE.exec(stripped)?.[1];
		lines.push({
			indent,
			text: isProse ? stripped.slice(1).trim() : stripped.trimEnd(),
			span: lineSpan(path, lineNo, indent + 1, indent + stripped.length),
			lineKind: isProse ? 'prose' : 'declaration',
			label,
		});
		i++;
	}

	return { path, lines, diagnostics };
}
