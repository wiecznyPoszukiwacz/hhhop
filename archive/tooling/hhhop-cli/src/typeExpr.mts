/**
 * TypeExpressionParser — text of a type -> TypeNode
 * (`lab/hhhop/parser.hhhop`, class TypeExpressionParser; spec §4, §5.2, §6.3, §14).
 */

import type { DiagnosticSink } from './diagnostics.mjs';
import type { RawText, Span, TypeNode } from './types.mjs';

/** Internal failure used to unwind to `parse`, where it becomes a diagnostic. */
class MalformedType extends Error {}

/**
 * Splits text on a one-character separator, ignoring separators nested inside
 * `<…>`, `(…)`, `[…]` or quoted strings. Parts are trimmed; empty input yields `[]`.
 * @param text Text to split.
 * @param separator Single character, e.g. `,` or `|`.
 * @returns The trimmed parts.
 */
export function splitTopLevel(text: string, separator: string): RawText[] {
	const trimmed = text.trim();
	if (trimmed.length === 0) return [];
	const parts: string[] = [];
	let depth = 0;
	let quote: string | null = null;
	let start = 0;
	for (let index = 0; index < trimmed.length; index += 1) {
		const ch = trimmed.charAt(index);
		if (quote !== null) {
			if (ch === quote) quote = null;
			continue;
		}
		if (ch === '\'' || ch === '"') {
			quote = ch;
			continue;
		}
		if (ch === '-' && trimmed.charAt(index + 1) === '>') {
			index += 1;
			continue;
		}
		if (ch === '<' || ch === '(' || ch === '[') depth += 1;
		else if (ch === '>' || ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
		else if (ch === separator && depth === 0) {
			parts.push(trimmed.slice(start, index).trim());
			start = index + 1;
		}
	}
	parts.push(trimmed.slice(start).trim());
	return parts;
}

/**
 * Finds the index of the bracket closing the one at `open`.
 * @param text Text to scan.
 * @param open Index of an opening `(`, `<` or `[`.
 * @returns Index of the matching closer, or -1.
 */
export function findClosing(text: string, open: number): number {
	const opener = text.charAt(open);
	const closer = opener === '(' ? ')' : opener === '<' ? '>' : ']';
	let depth = 0;
	let quote: string | null = null;
	for (let index = open; index < text.length; index += 1) {
		const ch = text.charAt(index);
		if (quote !== null) {
			if (ch === quote) quote = null;
			continue;
		}
		if (ch === '\'' || ch === '"') {
			quote = ch;
			continue;
		}
		if (ch === '-' && text.charAt(index + 1) === '>') {
			index += 1;
			continue;
		}
		if (ch === opener) depth += 1;
		else if (ch === closer) {
			depth -= 1;
			if (depth === 0) return index;
		}
	}
	return -1;
}

/**
 * Parses TypeScript-flavoured type text into `TypeNode`s. Never throws.
 */
export class TypeExpressionParser {
	private readonly sink: DiagnosticSink;

	/**
	 * Creates the parser.
	 * @param sink Where malformedTypeExpression diagnostics go.
	 */
	public constructor(sink: DiagnosticSink) {
		this.sink = sink;
	}

	/**
	 * Parses a type expression. On failure reports `malformedTypeExpression` and returns a
	 * `named` node carrying the whole text.
	 * @param text Type text (may start with `deferred `).
	 * @param span Location for diagnostics.
	 * @returns The parsed node; `text` always equals the trimmed input (without `deferred`).
	 */
	public parse(text: string, span: Span): TypeNode {
		let body = text.trim();
		let deferred = false;
		if (/^deferred(\s|$)/.test(body)) {
			deferred = true;
			body = body.slice('deferred'.length).trim();
		}
		if (body === 'TBD') return { kind: 'tbd', text: body, args: [], deferred };
		if (body === 'object') return { kind: 'object', text: body, args: [], deferred };
		try {
			if (body.length === 0) throw new MalformedType('empty type');
			const node = this.parseUnion(body);
			node.deferred = deferred;
			return node;
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			this.sink.add('error', 'malformedTypeExpression', `Cannot parse type expression \`${body}\` (${reason}).`, span);
			return { kind: 'named', text: body, name: body, args: [], deferred };
		}
	}

	/**
	 * Parses `A | B | C`; `|` binds loosest.
	 * @param text Type text.
	 * @returns A union node, or the single alternative.
	 */
	public parseUnion(text: string): TypeNode {
		// PrecedenceRule: a function type swallows everything after `->`, so `fn() -> A | B`
		// is a function returning `A | B`; wrap it in parentheses to union the function itself.
		if (/^fn\s*\(/.test(text.trim())) return this.parseFunction(text.trim());
		const parts = splitTopLevel(text, '|');
		if (parts.length === 0) throw new MalformedType('empty type');
		if (parts.length === 1) return this.parsePostfix(parts[0] ?? '');
		return {
			kind: 'union',
			text: text.trim(),
			args: parts.map(part => this.parsePostfix(part)),
			deferred: false,
		};
	}

	/**
	 * Parses trailing `[]` array and `?` optional suffixes, interleaved (spec §5.8:
	 * `Item?[]` is an array of optional items, `Item[]?` an optional array).
	 * @param text Type text.
	 * @returns The wrapped primary, or the primary itself.
	 */
	public parsePostfix(text: string): TypeNode {
		let inner = text.trim();
		const wraps: ('array' | 'optional')[] = [];
		for (;;) {
			if (inner.endsWith('[]')) {
				inner = inner.slice(0, -2).trimEnd();
				wraps.push('array');
			} else if (inner.endsWith('?')) {
				inner = inner.slice(0, -1).trimEnd();
				wraps.push('optional');
			} else {
				break;
			}
		}
		let node = this.parsePrimary(inner);
		for (const wrap of wraps.reverse()) {
			node = wrap === 'array'
				? { kind: 'array', text: `${node.text}[]`, args: [], element: node, deferred: false }
				: { kind: 'optional', text: `${node.text}?`, args: [], element: node, deferred: false };
		}
		return node;
	}

	/**
	 * Parses a function type, a parenthesised type, a literal or a (generic) named type.
	 * @param text Type text.
	 * @returns The parsed node.
	 */
	public parsePrimary(text: string): TypeNode {
		const body = text.trim();
		if (body.length === 0) throw new MalformedType('empty type');
		if (/^fn\s*\(/.test(body)) return this.parseFunction(body);
		if (body.startsWith('(') && findClosing(body, 0) === body.length - 1) {
			return this.parseUnion(body.slice(1, -1));
		}
		if (/^('[^']*'|"[^"]*"|-?\d+(\.\d+)?|true|false)$/.test(body)) {
			return { kind: 'literal', text: body, args: [], deferred: false };
		}
		if (body === 'TBD') return { kind: 'tbd', text: body, args: [], deferred: false };
		if (body === 'object') return { kind: 'object', text: body, args: [], deferred: false };
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*(<[\s\S]*>)?$/.exec(body);
		if (match === null) throw new MalformedType(`unexpected token in \`${body}\``);
		const name = match[1] ?? '';
		const generic = match[2];
		const args: TypeNode[] = [];
		if (generic !== undefined) {
			if (findClosing(generic, 0) !== generic.length - 1) throw new MalformedType('unbalanced generic arguments');
			const inner = generic.slice(1, -1);
			const parts = splitTopLevel(inner, ',');
			if (parts.length === 0) throw new MalformedType('empty generic arguments');
			for (const part of parts) args.push(this.parseUnion(part));
		}
		return { kind: 'named', text: body, name, args, deferred: false };
	}

	/**
	 * Parses `fn(params) -> T`. The return type extends to the end of the input
	 * (PrecedenceRule: `fn() -> void | undefined` returns `void | undefined`).
	 * @param text Type text starting with `fn(`.
	 * @returns A function node.
	 */
	public parseFunction(text: string): TypeNode {
		const open = text.indexOf('(');
		const close = findClosing(text, open);
		if (close < 0) throw new MalformedType('unbalanced function parameters');
		const paramsText = text.slice(open + 1, close);
		const args = splitTopLevel(paramsText, ',').map(rawPart => {
			const part = rawPart.startsWith('&') ? rawPart.slice(1).trim() : rawPart;
			const tokens = part.split(/\s+/);
			const first = tokens[0] ?? '';
			const isBareName = tokens.length > 1 && /^[A-Za-z_][A-Za-z0-9_]*$/.test(first);
			return this.parseUnion(isBareName ? part.slice(first.length).trim() : part);
		});
		const rest = text.slice(close + 1).trim();
		const node: TypeNode = { kind: 'function', text: text.trim(), args, deferred: false };
		if (rest.length > 0) {
			if (!rest.startsWith('->')) throw new MalformedType('expected `->` after function parameters');
			let returnText = rest.slice(2).trim();
			let returnDeferred = false;
			if (/^deferred(\s|$)/.test(returnText)) {
				returnDeferred = true;
				returnText = returnText.slice('deferred'.length).trim();
			}
			node.returns = this.parseUnion(returnText);
			node.returns.deferred = returnDeferred;
		}
		return node;
	}
}
