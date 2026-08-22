/**
 * HeaderParser — header lines of members: state/prop/readonly, op/fn/when,
 * constructor/init/destructor, get()/set(value)
 * (`lab/hhhop/parser.hhhop`, class HeaderParser; spec §9–§11, §15.2, §17).
 */

import type { DiagnosticSink } from './diagnostics.mjs';
import { findClosing, splitTopLevel, type TypeExpressionParser } from './typeExpr.mjs';
import type { MemberHeader, MemberKind, Parameter, Span } from './types.mjs';

/** Builtin type words that make a single-token parameter "type only" (spec §11.3 form 3). */
export const BUILTIN_TYPE_WORDS: ReadonlySet<string> = new Set([
	'integer', 'float', 'string', 'bool', 'boolean', 'void', 'object', 'number', 'null', 'undefined', 'TBD',
]);

const MEMBER_KEYWORDS: ReadonlySet<string> = new Set<MemberKind>([
	'state', 'prop', 'readonly', 'constructor', 'init', 'destructor', 'op', 'fn', 'hlpr', 'when', 'get', 'set',
]);

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Parses member header lines. Malformed headers are still returned (best effort) with a diagnostic;
 * `null` means "this line is not a member header at all".
 */
export class HeaderParser {
	private readonly sink: DiagnosticSink;
	private readonly types: TypeExpressionParser;

	/**
	 * Creates the parser.
	 * @param sink Diagnostic collector.
	 * @param types Type expression parser used for property, parameter and return types.
	 */
	public constructor(sink: DiagnosticSink, types: TypeExpressionParser) {
		this.sink = sink;
		this.types = types;
	}

	/**
	 * Parses a member header line.
	 * @param text Line text without indentation and comment.
	 * @param span Location of the line.
	 * @returns The header, or null when the line is not shaped like a member.
	 */
	public parseMember(text: string, span: Span): MemberHeader | null {
		const match = /^(static\s+)?([A-Za-z_][A-Za-z0-9_]*)\b([\s\S]*)$/.exec(text.trim());
		if (match === null) return null;
		const keyword = match[2] ?? '';
		if (!MEMBER_KEYWORDS.has(keyword)) return null;
		const kind = keyword as MemberKind;
		const isStatic = match[1] !== undefined;
		const rest = (match[3] ?? '').trim();
		let header: MemberHeader;
		switch (kind) {
			case 'state':
			case 'prop':
			case 'readonly':
				header = this.parseProperty(kind, rest, span);
				break;
			case 'constructor':
			case 'init':
			case 'destructor':
				header = this.parseLifecycle(kind, rest, span);
				break;
			case 'get':
			case 'set':
				header = this.parseAccessor(kind, rest, span);
				break;
			default:
				header = this.parseOperation(kind, rest, span);
		}
		header.isStatic = isStatic;
		if (isStatic && kind !== 'op' && kind !== 'fn') {
			this.sink.add('error', 'malformedHeader', `\`static\` is allowed before op and fn only, not before ${kind}.`, span);
		}
		return header;
	}

	/**
	 * Parses `state|prop|readonly <name> <type>`.
	 * @param kind The property kind.
	 * @param rest Text after the keyword.
	 * @param span Location.
	 * @returns The header.
	 */
	public parseProperty(kind: MemberKind, rest: string, span: Span): MemberHeader {
		const header = this.blank(kind, span);
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(rest);
		if (match === null) {
			this.sink.add('error', 'malformedHeader', `Property header needs a name: \`${kind} <name> <type>\`.`, span);
			return header;
		}
		header.name = match[1] ?? '';
		const typeText = (match[2] ?? '').trim();
		if (typeText.length === 0) {
			this.sink.add('error', 'malformedHeader', `Property \`${header.name}\` has no type.`, span);
			return header;
		}
		header.propertyType = this.types.parse(typeText, span);
		return header;
	}

	/**
	 * Parses `[static] op|fn|when <name>[(params)][ -> type]`.
	 * @param kind op, fn or when.
	 * @param rest Text after the keyword.
	 * @param span Location.
	 * @returns The header.
	 */
	public parseOperation(kind: MemberKind, rest: string, span: Span): MemberHeader {
		const header = this.blank(kind, span);
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(rest);
		if (match === null) {
			this.sink.add('error', 'malformedHeader', `Operation header needs a name after \`${kind}\`.`, span);
			return header;
		}
		header.name = match[1] ?? '';
		const tail = (match[2] ?? '').trim();
		if (tail.length === 0) {
			if (kind !== 'when') header.isOverride = true;
			return header;
		}
		let after = tail;
		if (tail.startsWith('(')) {
			const close = findClosing(tail, 0);
			if (close < 0) {
				this.sink.add('error', 'malformedHeader', `Unbalanced parentheses in the header of \`${header.name}\`.`, span);
				return header;
			}
			header.params = this.parseParams(tail.slice(1, close), span);
			after = tail.slice(close + 1).trim();
		} else {
			this.sink.add('error', 'malformedHeader', `Expected \`(\` after \`${header.name}\`; an override header must omit both parameters and return type (§15.2).`, span);
		}
		if (after.startsWith('->')) {
			if (kind === 'when') {
				this.sink.add('error', 'malformedHeader', `Event handler \`${header.name}\` must not declare a return type (§17).`, span);
			}
			let returnText = after.slice(2).trim();
			const onFail = /^([\s\S]*?)\s+on\s+fail\s+([\s\S]+)$/.exec(returnText);
			if (onFail !== null) {
				returnText = (onFail[1] ?? '').trim();
				header.onFail = this.types.parse((onFail[2] ?? '').trim(), span);
			}
			const view = /^(deferred\s+)?view\s+([\s\S]+)$/.exec(returnText);
			if (view !== null) {
				header.view = true;
				returnText = `${view[1] ?? ''}${view[2] ?? ''}`;
			}
			header.returnType = this.types.parse(returnText, span);
		} else if (after.length > 0) {
			this.sink.add('error', 'malformedHeader', `Unexpected \`${after}\` after the parameter list of \`${header.name}\`.`, span);
		}
		// A header without `->` reads as `-> void` (§11.1) — not a diagnostic.
		return header;
	}

	/**
	 * Parses `constructor(params)`, `init(params)`, `destructor()`.
	 * @param kind The lifecycle kind.
	 * @param rest Text after the keyword.
	 * @param span Location.
	 * @returns The header.
	 */
	public parseLifecycle(kind: MemberKind, rest: string, span: Span): MemberHeader {
		const header = this.blank(kind, span);
		if (!rest.startsWith('(')) {
			this.sink.add('error', 'malformedHeader', `\`${kind}\` must be written with parentheses: \`${kind}(...)\`.`, span);
			return header;
		}
		const close = findClosing(rest, 0);
		if (close < 0) {
			this.sink.add('error', 'malformedHeader', `Unbalanced parentheses in \`${kind}\`.`, span);
			return header;
		}
		header.params = this.parseParams(rest.slice(1, close), span);
		const after = rest.slice(close + 1).trim();
		if (kind === 'destructor' && header.params.length > 0) {
			this.sink.add('error', 'malformedHeader', 'A destructor defines no parameters (§10).', span);
		}
		if (after.startsWith('->')) {
			this.sink.add('error', 'malformedHeader', `\`${kind}\` defines no return type (§10).`, span);
		} else if (after.length > 0) {
			this.sink.add('error', 'malformedHeader', `Unexpected \`${after}\` after \`${kind}(...)\`.`, span);
		}
		return header;
	}

	/**
	 * Parses `get()` and `set(value)` (spec §9.1).
	 * @param kind get or set.
	 * @param rest Text after the keyword.
	 * @param span Location.
	 * @returns The header.
	 */
	public parseAccessor(kind: MemberKind, rest: string, span: Span): MemberHeader {
		const header = this.blank(kind, span);
		const expected = kind === 'get' ? '()' : '(value)';
		if (rest.replace(/\s+/g, '') !== expected) {
			this.sink.add('error', 'malformedHeader', `Accessor must be written exactly \`${kind}${expected}\` (§9.1).`, span);
		}
		if (kind === 'set') {
			header.params = [{ form: 'nameOnly', name: 'value', span }];
		}
		return header;
	}

	/**
	 * Parses a comma-separated parameter list.
	 * @param text Text between the parentheses.
	 * @param span Location.
	 * @returns The parameters (empty for empty text).
	 */
	public parseParams(text: string, span: Span): Parameter[] {
		return splitTopLevel(text, ',').map(part => this.parseParameter(part, span));
	}

	/**
	 * Parses one parameter in any of the four forms of spec §11.3.
	 * @param text The parameter text.
	 * @param span Location.
	 * @returns The parameter.
	 */
	public parseParameter(text: string, span: Span): Parameter {
		const [headRaw, ...defaultParts] = splitTopLevel(text, '=');
		let head = (headRaw ?? '').trim();
		const byRef = head.startsWith('&');
		if (byRef) head = head.slice(1).trim();
		const hasDefault = defaultParts.length > 0;
		const defaultText = defaultParts.join('=').trim();
		const tokens = head.split(/\s+/).filter(token => token.length > 0);
		const first = tokens[0] ?? '';
		const parameter: Parameter = { form: hasDefault ? 'withDefault' : 'nameAndType', span };
		if (byRef) parameter.byRef = true;
		if (hasDefault) parameter.default = defaultText;
		if (tokens.length === 0) {
			this.sink.add('error', 'malformedParameter', `Empty parameter in \`${text}\`.`, span);
			return parameter;
		}
		const firstIsName = IDENTIFIER.test(first) && !BUILTIN_TYPE_WORDS.has(first) && /^[a-z_]/.test(first);
		if (tokens.length === 1) {
			if (BUILTIN_TYPE_WORDS.has(first) || /^[A-Z]/.test(first) || !IDENTIFIER.test(first)) {
				parameter.form = hasDefault ? 'withDefault' : 'typeOnly';
				parameter.type = this.types.parse(first, span);
				if (!IDENTIFIER.test(first) && !/^[A-Za-z_][A-Za-z0-9_]*(<|\[|$)/.test(first) && !first.startsWith('fn')) {
					this.sink.add('error', 'malformedParameter', `\`${first}\` is neither a name nor a type.`, span);
				}
			} else {
				parameter.form = hasDefault ? 'withDefault' : 'nameOnly';
				parameter.name = first;
			}
			return parameter;
		}
		if (firstIsName) {
			parameter.name = first;
			parameter.type = this.types.parse(head.slice(first.length).trim(), span);
		} else {
			parameter.form = hasDefault ? 'withDefault' : 'typeOnly';
			parameter.type = this.types.parse(head, span);
		}
		return parameter;
	}

	/**
	 * Creates an empty header of a kind.
	 * @param kind Member kind.
	 * @param span Location.
	 * @returns A header with defaults.
	 */
	private blank(kind: MemberKind, span: Span): MemberHeader {
		return { kind, isStatic: false, isOverride: false, params: [], span };
	}
}
