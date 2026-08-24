/**
 * Semantic tokens — the sole source of hhhop highlighting: keywords,
 * declared names by kind, labels, placeholders, prose, fences and
 * comments. Tokens are computed per raw line under the lexer's line
 * classification, plus a raw scan for `//` comments (which the lexer
 * strips before parsing).
 */

import type { Analysis } from './analysis.mjs';
import type { SymbolKind } from './types.mjs';

/** Token types of the server's legend, in index order. */
export const TOKEN_TYPES = [
	'keyword', 'class', 'interface', 'type', 'enum', 'enumMember',
	'variable', 'function', 'property', 'event', 'string', 'comment',
	'macro', 'decorator', 'number',
] as const;

/** Token modifiers of the server's legend (none used yet). */
export const TOKEN_MODIFIERS = [] as const;

/** One computed token, absolute coordinates (0-based, like LSP). */
export interface RawToken {
	line: number;
	startChar: number;
	length: number;
	/** Index into TOKEN_TYPES. */
	tokenType: number;
}

const T = Object.fromEntries(TOKEN_TYPES.map((t, i) => [t, i])) as
	Record<(typeof TOKEN_TYPES)[number], number>;

/** Structural keywords of the language (declarators, sections, steps). */
const KEYWORDS = new Set([
	// components and relations (§8, §15)
	'class', 'api', 'component', 'executable', 'service', 'utility',
	'external', 'pattern', 'app', 'interface', 'extends', 'implements',
	'satisfies', 'follows', 'continued',
	// declarations (§5–§7)
	'type', 'enum', 'struct', 'const', 'param', 'ref', 'term', 'error',
	'bus', 'channel', 'event', 'on', 'delivery',
	// properties and lifecycle (§9, §10)
	'state', 'prop', 'readonly', 'tool', 'part', 'supplied', 'managed',
	'init', 'deinit', 'get', 'set',
	// operations (§11, §14, §17)
	'op', 'fn', 'hlpr', 'when', 'otherwise', 'deferred', 'view',
	'delegates', 'fail', 'throws',
	// contract sections (§12)
	'requires', 'guarantees', 'effects', 'steps', 'must', 'should',
	'example', 'deprecated', 'emits', 'invariants', 'uses', 'listens',
	'states', 'protocol', 'logs', 'visibility', 'params', 'stage',
	'additions', 'one', 'of',
	// steps vocabulary (§13)
	'call', 'use', 'convert', 'to', 'if', 'else', 'iterate', 'over',
	'in', 'parallel', 'throw', 'emit', 'with', 'return', 'transition',
	'super', 'self',
	// directives (§2, §4)
	'reference', 'lang', 'import',
]);

/** Placeholder words (§3.6) rendered as macros. */
const PLACEHOLDERS = new Set(['TBD', 'IMPL', 'IDC', 'IDK', 'PICK', 'REF', 'NT']);

/** Maps a declared symbol kind to its token-type index. */
const KIND_TOKEN: Record<SymbolKind, number> = {
	component: T.class, interface: T.interface,
	type: T.type, struct: T.type, enum: T.enum, 'enum-member': T.enumMember,
	const: T.variable, error: T.type, param: T.variable, ref: T.string,
	term: T.string, bus: T.event, channel: T.event, event: T.event,
	label: T.decorator, operation: T.function, property: T.property,
};

const WORD_RE = /[A-Za-z_][A-Za-z0-9_]*/g;
const LABEL_RE = /#[A-Za-z][A-Za-z0-9]*/g;
const NUMBER_RE = /\b\d[\d_]*(?:\.\d+)?\b/g;

/** Finds the start of a `//` comment outside backticks, or -1. */
function commentStart(raw: string): number {
	let inBackticks = false;
	for (let i = 0; i < raw.length; i++) {
		const ch = raw[i];
		if (ch === '`') inBackticks = !inBackticks;
		if (!inBackticks && ch === '~') return -1;
		if (!inBackticks && ch === '/' && raw[i + 1] === '/') return i;
	}
	return -1;
}

/**
 * Computes semantic tokens for one file of an analyzed corpus. The
 * result is sorted by position, ready for delta encoding.
 */
export function semanticTokens(analysis: Analysis, file: string, content: string): RawToken[] {
	const out: RawToken[] = [];
	const rawLines = content.split(/\r\n|\n|\r/);
	const lex = analysis.lexed.get(file);
	if (!lex) return out;

	const kindOf = (name: string): number | undefined => {
		const decls = analysis.byName.get(name);
		const top = decls?.find(d => d.container === undefined);
		return top ? KIND_TOKEN[top.kind] : undefined;
	};

	const covered = new Set<number>();
	for (const line of lex.lines) {
		for (let l = line.span.startLine; l <= line.span.endLine; l++) covered.add(l);
		const lineIdx = line.span.startLine - 1;
		const raw = rawLines[lineIdx] ?? '';

		if (line.lineKind === 'fence') {
			// The whole fence region, opening and closing markers included.
			for (let l = line.span.startLine; l <= line.span.endLine; l++) {
				const text = rawLines[l - 1] ?? '';
				if (text.trim() !== '') {
					out.push({ line: l - 1, startChar: 0, length: text.length, tokenType: T.string });
				}
			}
			continue;
		}

		const comment = commentStart(raw);
		if (comment >= 0) {
			out.push({ line: lineIdx, startChar: comment, length: raw.length - comment, tokenType: T.comment });
		}
		const scanEnd = comment >= 0 ? comment : raw.length;

		if (line.lineKind === 'prose') {
			const tilde = raw.indexOf('~');
			if (tilde >= 0) {
				out.push({ line: lineIdx, startChar: tilde, length: scanEnd - tilde, tokenType: T.comment });
			}
			// Labels inside prose still highlight.
			for (const m of raw.slice(0, scanEnd).matchAll(LABEL_RE)) {
				const idx = m.index ?? 0;
				if (tilde >= 0 && idx > tilde) {
					out.push({ line: lineIdx, startChar: idx, length: m[0].length, tokenType: T.decorator });
				}
			}
			continue;
		}

		const scannable = raw.slice(0, scanEnd);
		const tilde = scannable.indexOf('~');
		const codeEnd = tilde >= 0 ? tilde : scanEnd;
		if (tilde >= 0) {
			out.push({ line: lineIdx, startChar: tilde, length: scanEnd - tilde, tokenType: T.comment });
		}
		const code = raw.slice(0, codeEnd);
		for (const m of code.matchAll(LABEL_RE)) {
			out.push({ line: lineIdx, startChar: m.index ?? 0, length: m[0].length, tokenType: T.decorator });
		}
		for (const m of code.matchAll(WORD_RE)) {
			const idx = m.index ?? 0;
			if (code[idx - 1] === '#') continue;
			const word = m[0];
			const type = PLACEHOLDERS.has(word) ? T.macro
				: KEYWORDS.has(word) ? T.keyword
				: kindOf(word) ?? kindOf(`#${word}`);
			if (type !== undefined) {
				out.push({ line: lineIdx, startChar: idx, length: word.length, tokenType: type });
			}
		}
		for (const m of code.matchAll(NUMBER_RE)) {
			out.push({ line: lineIdx, startChar: m.index ?? 0, length: m[0].length, tokenType: T.number });
		}
	}

	// Comment-only lines are dropped by the lexer; scan the leftovers.
	for (let l = 1; l <= rawLines.length; l++) {
		if (covered.has(l)) continue;
		const raw = rawLines[l - 1] ?? '';
		const comment = commentStart(raw);
		if (comment >= 0) {
			out.push({ line: l - 1, startChar: comment, length: raw.length - comment, tokenType: T.comment });
		}
	}

	out.sort((a, b) => a.line - b.line || a.startChar - b.startChar);
	// Drop overlaps (a word inside a comment tail scanned twice, etc.).
	const deduped: RawToken[] = [];
	for (const t of out) {
		const last = deduped[deduped.length - 1];
		if (last && last.line === t.line && t.startChar < last.startChar + last.length) continue;
		deduped.push(t);
	}
	return deduped;
}
