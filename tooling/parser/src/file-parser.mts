/**
 * File parser: builds one file's declarations from its logical lines.
 * Purely structural — no name resolution, no cross-file knowledge.
 * Language rules: spec/hhhop-spec-v1.1.md §5–§17.
 */

import type {
	Component, ComponentKind, ConstDecl, ConstraintLine, DefaultValue,
	Diagnostic, EnumDecl, ErrorDecl, FileParse, LexedFile, LogicalLine,
	Operation, OperationIntent, ParamDecl, Placeholder,
	PlaceholderLine, ProseLine, Property, PropertyKind, RefDecl,
	Section, SectionLine, Span, Step, StepLine, StructDecl, StructField,
	TermDecl, TypeAliasDecl, TypeExpr,
} from './types.mjs';
import { TYPESCRIPT } from './dialect.mjs';
import type { Dialect } from './dialect.mjs';

/**
 * The dialect of the file being parsed (§4). `parseFile` sets it for
 * the duration of one file; parsing is synchronous, so two files never
 * overlap.
 */
let active: Dialect = TYPESCRIPT;

/** A logical line with its more-indented children (§3.1). */
interface Node {
	line: LogicalLine;
	children: Node[];
}

const COMPONENT_KINDS: ReadonlySet<string> = new Set([
	'class', 'api', 'component', 'executable', 'service',
	'utility', 'external', 'pattern', 'app', 'interface',
]);

const OP_SECTION_KINDS: ReadonlySet<string> = new Set([
	'requires', 'guarantees', 'effects', 'steps', 'must', 'should',
	'example', 'deprecated', 'throws', 'emits', 'logs', 'params', 'stage',
	'additions',
]);

const COMPONENT_SECTION_KINDS: ReadonlySet<string> = new Set([
	'uses', 'listens', 'states', 'invariants', 'protocol', 'visibility',
	'example', 'logs', 'stage', 'emits', 'additions',
]);

const PLACEHOLDER_WORDS: ReadonlySet<string> = new Set([
	'TBD', 'IMPL', 'IDC', 'IDK', 'PICK',
]);

/** Parses a bare placeholder token, `REF.name`/`NT.name` included (§3.6). */
function parsePlaceholder(word: string): Placeholder | undefined {
	if (PLACEHOLDER_WORDS.has(word)) {
		return { placeholder: word as 'TBD' };
	}
	const m = /^(REF|NT)\.([A-Za-z][A-Za-z0-9_]*)$/.exec(word);
	if (m) return { placeholder: m[1] as 'REF', ref: m[2] as string };
	return undefined;
}

/** Splits text on a separator at bracket depth zero, outside backticks. */
function splitTop(text: string, sep: string): string[] {
	const out: string[] = [];
	let depth = 0;
	let inTicks = false;
	let start = 0;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (ch === '`') inTicks = !inTicks;
		if (inTicks) continue;
		// A closing bracket at depth 0 is not structure (e.g. a bare `>`
		// comparison in a condition) — the depth never goes negative.
		if (ch === '(' || ch === '<' || ch === '[' || ch === '{') depth++;
		else if ((ch === ')' || ch === '>' || ch === ']' || ch === '}') && depth > 0) depth--;
		else if (depth === 0 && text.startsWith(sep, i)) {
			out.push(text.slice(start, i));
			i += sep.length - 1;
			start = i + 1;
		}
	}
	out.push(text.slice(start));
	return out;
}

/** Finds the index of `needle` at bracket depth zero, or -1. */
function indexOfTop(text: string, needle: string, from = 0): number {
	let depth = 0;
	let inTicks = false;
	for (let i = from; i < text.length; i++) {
		const ch = text[i];
		if (ch === '`') inTicks = !inTicks;
		if (inTicks) continue;
		if (ch === '(' || ch === '<' || ch === '[' || ch === '{') depth++;
		else if ((ch === ')' || ch === '>' || ch === ']' || ch === '}') && depth > 0) depth--;
		else if (depth === 0 && text.startsWith(needle, i)) return i;
	}
	return -1;
}

/**
 * Splits trailing prose off a declaration line (§3.3): the first `~`
 * outside backticks opens prose running to the end of the line.
 */
function splitTrailingProse(text: string): { head: string; prose?: string } {
	let inTicks = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (ch === '`') inTicks = !inTicks;
		if (!inTicks && ch === '~') {
			return { head: text.slice(0, i).trimEnd(), prose: text.slice(i + 1).trim() };
		}
	}
	return { head: text };
}

/**
 * Parses a type expression (§4–§5) from raw text, written in the given
 * dialect — by default the dialect of the file being parsed. Never
 * throws; an unparseable expression falls back to a named node with
 * the raw text.
 */
export function parseTypeExpr(raw: string, dialect: Dialect = active): TypeExpr {
	const saved = active;
	active = dialect;
	try {
		return typeExpr(raw);
	} finally {
		active = saved;
	}
}

/** The common type "no value" (§4). */
const VOID: TypeExpr = { kind: 'named', name: 'void' };

/** Returns the hhhop word a word of the active dialect stands for, or the word itself. */
function commonWord(word: string): string {
	return active.words.get(word) ?? word;
}

/** Replaces the first word of a line by the hhhop word it stands for in the active dialect. */
function commonFirstWord(text: string): string {
	const first = /^[A-Za-z]+/.exec(text)?.[0];
	if (first === undefined) return text;
	const common = active.words.get(first);
	return common === undefined ? text : common + text.slice(first.length);
}

/**
 * Rewrites a step line written in the active dialect's words into the
 * §13 vocabulary: the first word (`raise X` is `throw X`) and the loop
 * `for <x> in <xs>`, which is `iterate over <xs> as <x>`.
 */
function commonStep(text: string): string {
	if (active.forIn) {
		const loop = /^for\s+([a-z][A-Za-z0-9_]*)\s+in\s+(.+)$/.exec(text);
		if (loop) {
			let subject = (loop[2] as string).trim();
			let parallel = '';
			if (subject.endsWith(' in parallel')) {
				parallel = ' in parallel';
				subject = subject.slice(0, -12).trim();
			}
			// Inline prose must be closed before `as` (§3.3).
			if (subject.startsWith('~') && !subject.endsWith(' ~')) subject += ' ~';
			return `iterate over ${subject} as ${loop[1] as string}${parallel}`;
		}
	}
	return commonFirstWord(text);
}

/**
 * Parses a generic written with brackets, `name[Args]`, in a dialect
 * that has them (§4). The dialect's own generics come out as the common
 * form they stand for: an array, a function type, `Dict`.
 */
function bracketGeneric(text: string): TypeExpr | undefined {
	if (!active.bracketGenerics) return undefined;
	const generic = /^([A-Za-z][A-Za-z0-9_]*)\[(.+)\]$/.exec(text);
	if (!generic) return undefined;
	const name = generic[1] as string;
	const args = splitTop(generic[2] as string, ',').map(a => a.trim());
	if (name === active.arrayGeneric && args.length === 1) {
		return { kind: 'array', element: typeExpr(args[0] as string) };
	}
	if (name === active.functionGeneric && args.length === 2) {
		const list = args[0] as string;
		const params = list.startsWith('[') && list.endsWith(']') && list.slice(1, -1).trim() !== ''
			? splitTop(list.slice(1, -1), ',').map(p => typeExpr(p))
			: [];
		return { kind: 'fn', params, returns: typeExpr(args[1] as string) };
	}
	return {
		kind: 'named',
		name: active.generics.get(name) ?? name,
		args: args.map(a => typeExpr(a)),
	};
}

/** Parses a type expression in the active dialect. */
function typeExpr(raw: string): TypeExpr {
	const text = raw.trim();
	const placeholder = parsePlaceholder(text);
	if (placeholder) return { kind: 'placeholder', value: placeholder };

	const unionParts = splitTop(text, '|').map(p => p.trim()).filter(p => p !== '');
	if (unionParts.length > 1) {
		// `T | None` is the dialect's spelling of the optional `T?` (§5.8).
		const present = unionParts.filter(p => p !== active.noValue);
		if (present.length < unionParts.length) {
			if (present.length === 0) return VOID;
			const inner: TypeExpr = present.length === 1
				? typeExpr(present[0] as string)
				: { kind: 'union', members: present.map(typeExpr) };
			return { kind: 'optional', inner };
		}
		return { kind: 'union', members: unionParts.map(typeExpr) };
	}
	if (text === active.noValue) return VOID;

	if (text.endsWith('?')) {
		return { kind: 'optional', inner: typeExpr(text.slice(0, -1)) };
	}
	if (text.endsWith('[]')) {
		return { kind: 'array', element: typeExpr(text.slice(0, -2)) };
	}

	// Function types are greedy: everything after `->` is the return type (§4).
	if (text.startsWith('fn(')) {
		const close = matchParen(text, 2);
		if (close > 0) {
			const paramsRaw = text.slice(3, close);
			const rest = text.slice(close + 1).trim();
			const params = paramsRaw.trim() === ''
				? []
				: splitTop(paramsRaw, ',').map(p => typeExpr(p));
			const returns = rest.startsWith('->')
				? typeExpr(rest.slice(2))
				: VOID;
			return { kind: 'fn', params, returns };
		}
	}

	if (text === 'self') return { kind: 'self' };
	if (text === 'Self') return { kind: 'Self' };

	const word = commonWord(text);
	if (/^(['"]).*\1$/.test(text) || /^-?\d+(\.\d+)?$/.test(text)
		|| word === 'true' || word === 'false') {
		return { kind: 'literal', value: word };
	}

	const generic = /^([A-Za-z][A-Za-z0-9_]*)<(.+)>$/.exec(text);
	if (generic) {
		return {
			kind: 'named',
			name: generic[1] as string,
			args: splitTop(generic[2] as string, ',').map(a => typeExpr(a)),
		};
	}
	const bracketed = bracketGeneric(text);
	if (bracketed) return bracketed;

	return { kind: 'named', name: active.scalars.get(text) ?? text };
}

/**
 * Splits a declared name from the type parameters bound after it
 * (§5.10): `<T, U>`, or `[T, U]` in a dialect with bracket generics.
 * Returns undefined when the text does not open with such a name.
 */
function splitTypeParams(text: string, namePattern: string): { name: string; typeParams: string[]; rest: string } | undefined {
	const brackets = active.bracketGenerics ? '|\\[([^\\]]*)\\]' : '';
	const m = new RegExp(`^(${namePattern})(?:\\s*(?:<([^>]*)>${brackets}))?`).exec(text);
	if (!m) return undefined;
	const list = m[2] ?? m[3];
	return {
		name: m[1] as string,
		typeParams: list === undefined ? [] : list.split(',').map(t => t.trim()).filter(t => t !== ''),
		rest: text.slice(m[0].length),
	};
}

/** Returns the index of the `)` matching the `(` at `open`, or -1. */
function matchParen(text: string, open: number): number {
	let depth = 0;
	let inTicks = false;
	for (let i = open; i < text.length; i++) {
		const ch = text[i];
		if (ch === '`') inTicks = !inTicks;
		if (inTicks) continue;
		if (ch === '(') depth++;
		else if (ch === ')') {
			depth--;
			if (depth === 0) return i;
		}
	}
	return -1;
}

/** Builds the indentation tree of a lexed file (§3.1). */
function buildTree(lines: LogicalLine[]): Node[] {
	const roots: Node[] = [];
	const stack: Node[] = [];
	for (const line of lines) {
		const node: Node = { line, children: [] };
		while (stack.length > 0 && (stack[stack.length - 1] as Node).line.indent >= line.indent) {
			stack.pop();
		}
		if (stack.length === 0) roots.push(node);
		else (stack[stack.length - 1] as Node).children.push(node);
		stack.push(node);
	}
	return roots;
}

/** Turns a prose logical line into a model ProseLine. */
function proseLine(line: LogicalLine): ProseLine {
	return { kind: 'prose', text: line.text, span: line.span, label: line.label };
}

/** Parses a default value after `=` (§11.2). */
function parseDefault(raw: string): DefaultValue {
	const text = raw.trim();
	const placeholder = parsePlaceholder(text);
	if (placeholder) return { kind: 'placeholder', value: placeholder };
	if (text.startsWith('~')) return { kind: 'prose', text: text.slice(1).trim() };
	if (text.startsWith('```') && text.endsWith('```')) {
		return { kind: 'fence', content: text.slice(3, -3) };
	}
	const qualified = /^([A-Z][A-Za-z0-9]*)\.([a-z][A-Za-z0-9_]*)$/.exec(text);
	if (qualified) {
		return { kind: 'enum-member', enum: qualified[1] as string, member: qualified[2] as string };
	}
	return { kind: 'literal', raw: commonWord(text) };
}

/** Parses constraint lines and prose under a typed declaration (§5.1). */
function parseConstraints(children: Node[], diagnostics: Diagnostic[]): ConstraintLine[] {
	const out: ConstraintLine[] = [];
	for (const child of children) {
		if (child.line.lineKind === 'prose') {
			out.push(proseLine(child.line));
			continue;
		}
		if (child.line.lineKind === 'fence') continue;
		const words = child.line.text.split(/\s+/);
		const name = words[0] as string;
		out.push({
			kind: 'constraint',
			name,
			args: words.slice(1).join(' ').split(',').map(a => a.trim()).filter(a => a !== ''),
			span: child.line.span,
		});
		if (child.children.length > 0) {
			diagnostics.push(err(child.line.span, 'unexpected-indent',
				`Constraint line '${name}' does not own indented content.`));
		}
	}
	return out;
}

/** Shorthand for an error diagnostic. */
function err(span: Span, code: string, message: string): Diagnostic {
	return { severity: 'error', code, message, span };
}

/**
 * Parses a step line of the §13 vocabulary; returns undefined when the
 * line is prose. `spanned` carries label and span through.
 */
function parseStep(written: string): Step | undefined {
	const text = commonStep(written);
	// `call X.y(args)` and the call-word-optional forms.
	const callText = text.startsWith('call ') ? text.slice(5).trim() : text;
	const call = /^((?:self|super|stdlib|[A-Z][A-Za-z0-9]*)?)\.([A-Za-z][A-Za-z0-9_]*)\s*\(/.exec(callText);
	if (call && (text.startsWith('call ') || callText === text)) {
		const open = callText.indexOf('(');
		const close = matchParen(callText, open);
		return {
			step: 'call',
			target: (call[1] as string) || 'self',
			method: call[2] as string,
			args: close > 0 ? callText.slice(open + 1, close) : callText.slice(open + 1),
		};
	}
	if (/^super\s*\(/.test(callText)) {
		const open = callText.indexOf('(');
		const close = matchParen(callText, open);
		return { step: 'super', args: close > 0 ? callText.slice(open + 1, close) : '' };
	}
	if (text.startsWith('use ')) {
		const { head, prose } = splitTrailingProse(text.slice(4).trim());
		return { step: 'use', component: head, prose };
	}
	const convert = /^convert\s+(\S+)\s+to\s+(.+)$/.exec(text);
	if (convert) {
		return {
			step: 'convert', value: convert[1] as string,
			type: parseTypeExpr(convert[2] as string), raw: text,
		};
	}
	if (text === 'in parallel') return { step: 'parallel' };
	if (text.startsWith('iterate over ')) return parseIterate(text.slice(13).trim());
	if (text === 'else') return { step: 'else' };
	if (text.startsWith('else ->') || text.startsWith('else->')) {
		return { step: 'else', action: rawAction(text.slice(text.indexOf('->') + 2).trim()) };
	}
	if (text.startsWith('if ')) {
		const arrow = indexOfTop(text, ' -> ');
		if (arrow >= 0) {
			return {
				step: 'if',
				condition: closeInlineProse(text.slice(3, arrow).trim()),
				action: rawAction(text.slice(arrow + 4).trim()),
			};
		}
		return { step: 'if', condition: closeInlineProse(text.slice(3).trim()) };
	}
	const throwM = /^throw\s+([A-Z][A-Za-z0-9]*)\s*(.*)$/.exec(text);
	if (throwM) {
		return { step: 'throw', error: throwM[1] as string, prose: (throwM[2] as string) || undefined };
	}
	const emitM = /^emit\s+([A-Z][A-Za-z0-9]*)\s*(\((.*)\))?\s*$/.exec(text);
	if (emitM) {
		return { step: 'emit', event: emitM[1] as string, payload: emitM[3] as string | undefined };
	}
	const failM = /^fail with\s+([A-Z][A-Za-z0-9]*)\s*$/.exec(text);
	if (failM) return { step: 'fail-with', error: failM[1] as string };
	if (text === 'return') return { step: 'return' };
	if (text.startsWith('return ')) return { step: 'return', value: text.slice(7).trim() };
	const onM = /^on\s+(\*|error|[A-Z][A-Za-z0-9]*)\s*->\s*(.*)$/.exec(text);
	if (onM) {
		const action = (onM[2] as string).trim();
		return { step: 'on', error: onM[1] as string, action: action === '' ? undefined : rawAction(action) };
	}
	if (text.startsWith('transition to ')) {
		return { step: 'transition', state: text.slice(14).trim() };
	}
	const superCall = /^super\.([A-Za-z][A-Za-z0-9_]*)\s*\((.*)\)\s*$/.exec(text);
	if (superCall) {
		return { step: 'super', method: superCall[1] as string, args: superCall[2] as string };
	}
	return undefined;
}

/**
 * Closes inline prose per §3.3: a leading `~` opens prose that a later
 * standalone ` ~ ` may close; only the prose part is returned here.
 */
function closeInlineProse(text: string): string {
	return text;
}

/** Wraps an inline action (the tail of `-> …`) as a StepLine. */
function rawAction(text: string): StepLine {
	const placeholder = parsePlaceholder(text);
	const step: Step = placeholder
		? { step: 'return', value: text }
		: parseStep(text) ?? { step: 'return', value: text };
	const span: Span = { file: '', startLine: 0, startCol: 0, endLine: 0, endCol: 0 };
	if (placeholder) {
		return {
			kind: 'step', text,
			step: { step: 'return', value: text },
			span, children: [],
		};
	}
	return { kind: 'step', step, text, span, children: [] };
}

/**
 * Parses the tail of `iterate over` (§13, §14.1), honoring the inline
 * prose terminator `~` of §3.3.
 */
function parseIterate(rest: string): Step {
	let subject: string;
	let tail: string;
	if (rest.startsWith('~')) {
		const close = rest.indexOf(' ~ ', 1);
		if (close >= 0) {
			subject = rest.slice(1, close).trim();
			tail = rest.slice(close + 3).trim();
		} else {
			subject = rest.slice(1).trim();
			tail = '';
		}
	} else {
		const asIdx = indexOfTop(rest, ' as ');
		if (asIdx >= 0) {
			subject = rest.slice(0, asIdx).trim();
			tail = 'as ' + rest.slice(asIdx + 4).trim();
		} else if (rest.endsWith(' in parallel')) {
			subject = rest.slice(0, -12).trim();
			tail = 'in parallel';
		} else {
			subject = rest.trim();
			tail = '';
		}
	}
	let parallel = false;
	if (tail.endsWith('in parallel')) {
		parallel = true;
		tail = tail.slice(0, -11).trim();
	}
	let element: string | undefined;
	const asM = /^as\s+([A-Za-z][A-Za-z0-9_]*)$/.exec(tail);
	if (asM) element = asM[1] as string;
	return { step: 'iterate', subject, element, parallel };
}

/** Parses the body lines of a section into SectionLines. */
function parseSectionLines(children: Node[], diagnostics: Diagnostic[]): SectionLine[] {
	const out: SectionLine[] = [];
	for (const child of children) {
		out.push(parseSectionLine(child, diagnostics));
	}
	return out;
}

/** Parses one section body line, with its indented children. */
function parseSectionLine(node: Node, diagnostics: Diagnostic[]): SectionLine {
	const line = node.line;
	if (line.lineKind === 'prose') {
		const p = proseLine(line);
		// Prose owns its indented continuation as further prose lines; a
		// formal child under prose is unusual but harmless — flattened.
		return p;
	}
	if (line.lineKind === 'fence') {
		return { kind: 'fence', language: line.fenceLanguage, content: line.text, span: line.span };
	}
	const placeholder = parsePlaceholder(line.text);
	if (placeholder) {
		const pl: PlaceholderLine = { kind: 'placeholder', value: placeholder, span: line.span };
		return pl;
	}
	const step = parseStep(line.text);
	if (step) {
		return {
			kind: 'step', step, text: line.text, label: line.label, span: line.span,
			children: parseSectionLines(node.children, diagnostics),
		};
	}
	// Anything else is prose without its optional `~` (§3.3).
	return { kind: 'prose', text: line.text, span: line.span, label: line.label };
}

/**
 * Recognizes a section header on a declaration line. Returns undefined
 * when the line is not a section of the given catalog.
 */
function matchSection(text: string, catalog: ReadonlySet<string>): { kind: string; modifier?: string; inline?: string } | undefined {
	const colon = text.indexOf(':');
	if (colon >= 0) {
		const head = text.slice(0, colon).trim();
		const words = head.split(/\s+/);
		const kind = commonWord(words[0] as string);
		if (!catalog.has(kind)) return undefined;
		const modifier = words.length > 1 ? words.slice(1).join(' ') : undefined;
		const inline = text.slice(colon + 1).trim();
		return { kind, modifier, inline: inline === '' ? undefined : inline };
	}
	// Colon-less form: `guarantees purity` (§12.2).
	const words = text.split(/\s+/);
	const kind = words[0] as string;
	if (kind === 'guarantees' && words.length === 2) {
		return { kind, modifier: words[1] as string };
	}
	return undefined;
}

/** Parses one section (header node) into the model Section. */
function parseSection(
	node: Node,
	header: { kind: string; modifier?: string; inline?: string },
	diagnostics: Diagnostic[],
): Section {
	const lines: SectionLine[] = [];
	if (header.inline !== undefined) {
		const pseudo: Node = {
			line: { ...node.line, text: header.inline, lineKind: 'declaration' },
			children: [],
		};
		lines.push(parseSectionLine(pseudo, diagnostics));
	}
	lines.push(...parseSectionLines(node.children, diagnostics));
	return { kind: header.kind, modifier: header.modifier, span: node.line.span, lines };
}

/** Parses an operation-shaped header (§11) and its sections. */
function parseOperation(node: Node, diagnostics: Diagnostic[]): Operation | undefined {
	const text = node.line.text;
	const intent = (/^[a-z]+/.exec(text)?.[0] ?? '') as OperationIntent;
	const rest = text.slice(intent.length).trim();

	const op: Operation = {
		intent, name: '', span: node.line.span, typeParams: [], parameters: [],
		deferred: false, view: false, returnsSelf: false, onFail: [],
		override: false, sections: [],
		effective: { throws: [], returnedErrors: [], emits: [] },
	};

	if (intent === 'init' || intent === 'deinit' || intent === 'get' || intent === 'set') {
		op.name = intent;
		const open = rest.indexOf('(');
		if (open >= 0) {
			const close = matchParen(rest, open);
			parseParameters(rest.slice(open + 1, close > 0 ? close : undefined), op, node.line.span);
		}
		parseOperationBody(node, op, diagnostics);
		return op;
	}

	if (intent === 'when') {
		return parseWhen(node, rest, op, diagnostics);
	}

	// `op name delegates Component.op` (§11.5).
	const delegate = /^([a-z][A-Za-z0-9_]*)\s+delegates\s+(\S+)$/.exec(rest);
	if (delegate) {
		op.name = delegate[1] as string;
		op.delegates = { target: delegate[2] as string };
		parseOperationBody(node, op, diagnostics);
		return op;
	}

	// Bare header — an override (§15.2).
	if (/^[a-z][A-Za-z0-9_]*$/.test(rest)) {
		op.name = rest;
		op.override = true;
		parseOperationBody(node, op, diagnostics);
		return op;
	}

	const header = splitTypeParams(rest, '[a-z][A-Za-z0-9_]*');
	if (!header || !header.rest.trimStart().startsWith('(')) {
		diagnostics.push(err(node.line.span, 'malformed-header',
			`Cannot parse ${intent} header: '${text}'.`));
		return undefined;
	}
	op.name = header.name;
	op.typeParams = header.typeParams;
	const open = rest.indexOf('(', rest.length - header.rest.length);
	const close = matchParen(rest, open);
	if (close < 0) {
		diagnostics.push(err(node.line.span, 'unbalanced-parens',
			`Unbalanced parentheses in ${intent} '${op.name}'.`));
		parseParameters(rest.slice(open + 1), op, node.line.span);
		parseOperationBody(node, op, diagnostics);
		return op;
	}
	parseParameters(rest.slice(open + 1, close), op, node.line.span);

	let tail = rest.slice(close + 1).trim();
	const arrow = indexOfTop(tail, '->');
	if (arrow >= 0) {
		let ret = tail.slice(arrow + 2).trim();
		const onFail = indexOfTop(ret, ' on fail ');
		if (onFail >= 0) {
			const list = ret.slice(onFail + 9).trim();
			op.onFail = splitTop(list, '|').map(e => parseTypeExpr(e));
			ret = ret.slice(0, onFail).trim();
		}
		const { head: retHead } = splitTrailingProse(ret);
		ret = commonFirstWord(retHead);
		if (ret.startsWith('deferred ') || ret === 'deferred') {
			op.deferred = true;
			ret = ret.slice(8).trim();
		}
		if (ret.startsWith('view ')) {
			op.view = true;
			ret = ret.slice(5).trim();
		}
		if (ret === 'self') op.returnsSelf = true;
		else if (ret !== '') op.returnType = parseTypeExpr(ret);
	}

	parseOperationBody(node, op, diagnostics);
	return op;
}

/** Parses a `when` handler header (§17). */
function parseWhen(node: Node, rest: string, op: Operation, diagnostics: Diagnostic[]): Operation {
	const m = /^([A-Z][A-Za-z0-9]*)\s*\(([^)]*)\)\s*(.*)$/.exec(rest);
	if (!m) {
		diagnostics.push(err(node.line.span, 'malformed-header', `Cannot parse when handler: '${rest}'.`));
		op.name = rest;
		return op;
	}
	op.name = m[1] as string;
	parseParameters(m[2] as string, op, node.line.span);
	const tail = (m[3] as string).trim();
	if (tail === 'otherwise') op.filter = { otherwise: true };
	else if (tail.startsWith('if ')) op.filter = { condition: tail.slice(3).trim() };
	parseOperationBody(node, op, diagnostics);
	return op;
}

/** Parses a header's parameter list into `op.parameters` (§11.2). */
function parseParameters(raw: string, op: Operation, span: Span): void {
	const trimmed = raw.trim();
	if (trimmed === '') return;
	for (const part of splitTop(trimmed, ',')) {
		const text = part.trim();
		if (text === '') continue;
		const placeholder = parsePlaceholder(text);
		if (placeholder) {
			op.parameters.push({
				name: '', span, optional: false, byRef: false,
				type: { kind: 'placeholder', value: placeholder },
			});
			continue;
		}
		let body = text;
		let byRef = false;
		if (body.startsWith('&')) { byRef = true; body = body.slice(1); }
		let def: DefaultValue | undefined;
		const eq = indexOfTop(body, '=');
		if (eq >= 0) {
			def = parseDefault(body.slice(eq + 1));
			body = body.slice(0, eq).trim();
		}
		const space = body.indexOf(' ');
		let name = space >= 0 ? body.slice(0, space) : body;
		const typeRaw = space >= 0 ? body.slice(space + 1).trim() : '';
		let optional = def !== undefined;
		if (name.endsWith('?')) { optional = true; name = name.slice(0, -1); }
		let type: TypeExpr | undefined;
		if (typeRaw !== '') {
			type = parseTypeExpr(typeRaw);
			if (type.kind === 'optional') optional = true;
		}
		op.parameters.push({ name, span, type, optional, byRef, default: def });
	}
}

/** Parses the sections under an operation header (§12). */
function parseOperationBody(node: Node, op: Operation, diagnostics: Diagnostic[]): void {
	for (const child of node.children) {
		if (child.line.lineKind === 'prose') {
			op.sections.push({
				kind: 'description', span: child.line.span,
				lines: [proseLine(child.line)],
			});
			continue;
		}
		if (child.line.lineKind === 'fence') continue;
		const placeholder = parsePlaceholder(child.line.text);
		if (placeholder) continue;
		const header = matchSection(child.line.text, OP_SECTION_KINDS);
		if (!header) {
			diagnostics.push(err(child.line.span, 'unexpected-line',
				`Expected a contract section under ${op.intent} '${op.name}', found: '${child.line.text}'.`));
			continue;
		}
		op.sections.push(parseSection(child, header, diagnostics));
	}
}

/** Parses a property declaration line (§9) with accessors (§9.1). */
function parseProperty(node: Node, diagnostics: Diagnostic[]): Property {
	const words = node.line.text.split(/\s+/);
	const declKind = words[0] as PropertyKind;
	const name = (words[1] ?? '') as string;
	const { head, prose } = splitTrailingProse(node.line.text.split(/\s+/).slice(2).join(' '));
	let typeRaw = head;
	let ownership: 'supplied' | 'managed' | undefined;
	if (typeRaw.endsWith(' supplied')) { ownership = 'supplied'; typeRaw = typeRaw.slice(0, -9).trim(); }
	else if (typeRaw.endsWith(' managed')) { ownership = 'managed'; typeRaw = typeRaw.slice(0, -8).trim(); }

	const accessors: Operation[] = [];
	const constraintNodes: Node[] = [];
	for (const child of node.children) {
		if (child.line.lineKind === 'declaration'
			&& (/^get\s*\(/.test(child.line.text) || /^set\s*\(/.test(child.line.text))) {
			const acc = parseOperation(child, diagnostics);
			if (acc) accessors.push(acc);
		} else {
			constraintNodes.push(child);
		}
	}
	return {
		declKind, name, span: node.line.span,
		type: typeRaw === '' ? undefined : parseTypeExpr(typeRaw),
		ownership, prose,
		constraints: parseConstraints(constraintNodes, diagnostics),
		accessors,
	};
}

/** Parses a component-level `example:` section into scenarios (§12.5). */
function parseScenarios(
	node: Node, component: Component, diagnostics: Diagnostic[],
): void {
	for (const child of node.children) {
		if (child.line.lineKind === 'prose') continue;
		const m = /^scenario(\s+([A-Za-z][A-Za-z0-9_]*))?\s*$/.exec(child.line.text);
		if (m) {
			const name = m[2] as string | undefined;
			if (!name) {
				diagnostics.push(err(child.line.span, 'scenario-without-name',
					'A scenario must be named (§12.5).'));
				continue;
			}
			if (component.scenarios.some(s => s.name === name)) {
				diagnostics.push(err(child.line.span, 'duplicate-scenario',
					`Scenario name '${name}' is repeated within the component (§12.5).`));
				continue;
			}
			component.scenarios.push({
				name, span: child.line.span,
				lines: parseSectionLines(child.children, diagnostics),
			});
			continue;
		}
		const line = parseSectionLine(child, diagnostics);
		if (line.kind === 'step' && line.step.step === 'call') {
			diagnostics.push(err(child.line.span, 'call-outside-scenario',
				'A call step in a component-level example: must stand inside a scenario block (§12.5).'));
		}
	}
}

/** Parses a component header's relation clauses (§15.1). */
function parseRelations(rest: string, component: Component): void {
	const tokens = rest.split(/\s+/).filter(t => t !== '');
	let i = 0;
	while (i < tokens.length) {
		const kw = tokens[i] as string;
		if (kw === 'continued') { component.continued = true; i++; continue; }
		if (kw === 'extends' || kw === 'implements' || kw === 'satisfies' || kw === 'follows') {
			i++;
			const names: string[] = [];
			while (i < tokens.length
				&& !['extends', 'implements', 'satisfies', 'follows', 'continued'].includes(tokens[i] as string)) {
				names.push((tokens[i] as string).replace(/,$/, ''));
				i++;
			}
			if (kw === 'extends') component.relations.extends = names[0];
			else component.relations[kw].push(...names);
			continue;
		}
		i++;
	}
}

/** Parses one component declaration and its whole body (§8–§17). */
function parseComponent(node: Node, out: FileParse): void {
	const words = node.line.text.split(/\s+/);
	const kind = words[0] as ComponentKind;
	const name = (words[1] ?? '') as string;
	const component: Component = {
		kind, name, span: node.line.span,
		description: [],
		relations: { implements: [], satisfies: [], follows: [] },
		continued: false,
		properties: [], lifecycle: {}, operations: [], listeners: [],
		sections: [], scenarios: [], params: [], refs: [], terms: [],
		effective: {
			dependencies: [], listensChannels: [],
			stateGraph: { states: [], edges: [] },
		},
	};
	parseRelations(words.slice(2).join(' '), component);

	for (const child of node.children) {
		const line = child.line;
		if (line.lineKind === 'prose') {
			component.description.push(proseLine(line));
			continue;
		}
		if (line.lineKind === 'fence') continue;
		if (parsePlaceholder(line.text)) continue;

		const first = line.text.split(/\s+/)[0] as string;

		if (first === 'param') { parseParam(child, component.params, out.diagnostics); continue; }
		if (first === 'ref') { parseRef(child, component.refs, out.diagnostics); continue; }
		if (first === 'term') { parseTerm(child, component.terms, out.diagnostics); continue; }

		if (['state', 'prop', 'readonly', 'tool', 'part'].includes(first)) {
			component.properties.push(parseProperty(child, out.diagnostics));
			continue;
		}
		if (first === 'init' || /^init\s*\(/.test(line.text)) {
			const op = parseOperation(child, out.diagnostics);
			if (op) component.lifecycle.init = op;
			continue;
		}
		if (first === 'deinit' || /^deinit\s*\(/.test(line.text)) {
			const op = parseOperation(child, out.diagnostics);
			if (op) component.lifecycle.deinit = op;
			continue;
		}
		if (['op', 'fn', 'hlpr'].includes(first)) {
			const op = parseOperation(child, out.diagnostics);
			if (op) component.operations.push(op);
			continue;
		}
		if (first === 'when') {
			const op = parseOperation(child, out.diagnostics);
			if (op) component.listeners.push(op);
			continue;
		}
		const header = matchSection(line.text, COMPONENT_SECTION_KINDS);
		if (header) {
			if (header.kind === 'example') {
				parseScenarios(child, component, out.diagnostics);
			} else {
				component.sections.push(parseSection(child, header, out.diagnostics));
			}
			continue;
		}
		out.diagnostics.push(err(line.span, 'unexpected-line',
			`Unrecognized line inside ${kind} '${name}': '${line.text}'.`));
	}
	out.components.push(component);
}

/** Parses a `param` declaration (§5.6). */
function parseParam(node: Node, into: ParamDecl[], diagnostics: Diagnostic[]): void {
	const m = /^param\s+([a-z][A-Za-z0-9_]*)\s+(.+)$/.exec(node.line.text);
	if (!m) {
		diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse param declaration: '${node.line.text}'.`));
		return;
	}
	into.push({
		name: m[1] as string, span: node.line.span,
		type: parseTypeExpr(m[2] as string),
		constraints: parseConstraints(node.children, diagnostics),
	});
}

/** Parses a `ref` note (§5.7). */
function parseRef(node: Node, into: RefDecl[], diagnostics: Diagnostic[]): void {
	const m = /^ref\s+([A-Za-z][A-Za-z0-9_]*)\s*$/.exec(node.line.text);
	if (!m) {
		diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse ref declaration: '${node.line.text}'.`));
		return;
	}
	into.push({
		name: m[1] as string, span: node.line.span,
		lines: parseSectionLines(node.children, diagnostics),
	});
}

/** Parses a `term` declaration (§5.11). */
function parseTerm(node: Node, into: TermDecl[], diagnostics: Diagnostic[]): void {
	const m = /^term\s+(.+)$/.exec(node.line.text);
	if (!m) {
		diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse term declaration: '${node.line.text}'.`));
		return;
	}
	const forms = (m[1] as string).split(',').map(f => f.trim()).filter(f => f !== '');
	into.push({
		name: forms[0] as string, forms: forms.slice(1), span: node.line.span,
		lines: parseSectionLines(node.children, diagnostics),
	});
}

/** Parses a top-level `type` declaration (§5.1). */
function parseTypeAlias(node: Node, out: FileParse): void {
	const m = splitTypeParams(node.line.text.replace(/^type\s+/, ''), '[A-Z][A-Za-z0-9]*');
	if (!m || !/^\s+\S/.test(m.rest)) {
		out.diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse type declaration: '${node.line.text}'.`));
		return;
	}
	const { head } = splitTrailingProse(m.rest.trim());
	const decl: TypeAliasDecl = {
		declKind: 'type', name: m.name, span: node.line.span,
		typeParams: m.typeParams,
		base: parseTypeExpr(head),
		constraints: parseConstraints(node.children, out.diagnostics),
	};
	out.types.push(decl);
}

/** Parses one struct field line with its constraint children (§5.4). */
function parseStructField(node: Node, diagnostics: Diagnostic[]): StructField {
	const { head, prose } = splitTrailingProse(node.line.text);
	let body = head;
	let def: DefaultValue | undefined;
	const eq = indexOfTop(body, '=');
	if (eq >= 0) {
		def = parseDefault(body.slice(eq + 1));
		body = body.slice(0, eq).trim();
	}
	const space = body.indexOf(' ');
	const name = space >= 0 ? body.slice(0, space) : body;
	const typeRaw = space >= 0 ? body.slice(space + 1).trim() : '';
	const type = typeRaw === '' ? undefined : parseTypeExpr(typeRaw);
	return {
		name, span: node.line.span, type,
		optional: def !== undefined || type?.kind === 'optional',
		default: def, prose,
		constraints: parseConstraints(node.children, diagnostics),
	};
}

/** Parses a `struct` declaration (§5.4). */
function parseStruct(node: Node, out: FileParse): void {
	const m = splitTypeParams(node.line.text.replace(/^struct\s+/, ''), '[A-Z][A-Za-z0-9]*');
	if (!m || m.rest.trim() !== '') {
		out.diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse struct declaration: '${node.line.text}'.`));
		return;
	}
	const decl: StructDecl = {
		declKind: 'struct', name: m.name, span: node.line.span,
		typeParams: m.typeParams,
		fields: [],
	};
	const seen = new Set<string>();
	for (const child of node.children) {
		if (child.line.lineKind === 'prose' || child.line.lineKind === 'fence') continue;
		const placeholder = parsePlaceholder(child.line.text.split(/\s+/)[0] as string);
		if (placeholder && child.line.text.split(/\s+/).length === 1) {
			decl.open = placeholder;
			continue;
		}
		const field = parseStructField(child, out.diagnostics);
		if (seen.has(field.name)) {
			out.diagnostics.push(err(child.line.span, 'duplicate-field',
				`Field '${field.name}' is repeated in struct ${decl.name} (§5.4).`));
			continue;
		}
		seen.add(field.name);
		decl.fields.push(field);
	}
	out.types.push(decl);
}

/** Parses an `enum` declaration, both forms (§5.3). */
function parseEnum(node: Node, out: FileParse): void {
	const m = /^enum\s+([A-Z][A-Za-z0-9]*)\s+(string|integer|\S+)\s*(.*)$/.exec(node.line.text);
	if (!m) {
		out.diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse enum declaration: '${node.line.text}'.`));
		return;
	}
	// The base may be written in the dialect's own word: `str`, `int` (§4).
	const base = active.scalars.get(m[2] as string) ?? (m[2] as string);
	if (base !== 'string' && base !== 'integer') {
		out.diagnostics.push(err(node.line.span, 'invalid-enum-base',
			`Enum base must be 'string' or 'integer', found '${base}' (§5.3).`));
	}
	const decl: EnumDecl = {
		declKind: 'enum', name: m[1] as string, span: node.line.span,
		base: base === 'integer' ? 'integer' : 'string',
		members: [],
	};
	const addMember = (name: string, value: string, span: Span): void => {
		if (decl.members.some(mm => mm.name === name)) {
			out.diagnostics.push(err(span, 'duplicate-enum-member',
				`Enum member '${name}' is repeated in ${decl.name} (§5.3).`));
			return;
		}
		decl.members.push({ name, value, span });
	};
	const inline = (m[3] as string).trim();
	if (inline !== '') {
		// Single-line form: `name = value` pairs, string values quoted.
		for (const part of splitTop(inline, ',')) {
			const pm = /^\s*([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.+?)\s*$/.exec(part);
			if (!pm) continue;
			addMember(pm[1] as string, (pm[2] as string).replace(/^['"]|['"]$/g, ''), node.line.span);
		}
	}
	for (const child of node.children) {
		if (child.line.lineKind !== 'declaration') continue;
		const text = child.line.text;
		const space = text.indexOf(' ');
		const name = space >= 0 ? text.slice(0, space) : text;
		const value = space >= 0 ? text.slice(space + 1).trim() : name;
		addMember(name, value, child.line.span);
	}
	out.types.push(decl);
}

/** Parses a `const` declaration (§5.5). */
function parseConst(node: Node, out: FileParse): void {
	const m = /^const\s+([A-Z][A-Z0-9_]*)\s+(.+?)(\s*=\s*(.+))?$/.exec(node.line.text);
	if (!m) {
		out.diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse const declaration: '${node.line.text}'.`));
		return;
	}
	const blockValue = node.children.map(c => c.line.text).join('\n');
	const decl: ConstDecl = {
		name: m[1] as string, span: node.line.span,
		type: parseTypeExpr(m[2] as string),
		rawValue: m[4] !== undefined ? (m[4] as string).trim() : blockValue,
	};
	out.constants.push(decl);
}

/** Parses an `error` declaration (§6.1). */
function parseError(node: Node, out: FileParse): void {
	const m = /^error\s+([A-Z][A-Za-z0-9]*)\s*$/.exec(node.line.text);
	if (!m) {
		out.diagnostics.push(err(node.line.span, 'malformed-declaration',
			`Cannot parse error declaration: '${node.line.text}'.`));
		return;
	}
	const decl: ErrorDecl = {
		name: m[1] as string, span: node.line.span, fields: [], description: [],
	};
	for (const child of node.children) {
		if (child.line.lineKind === 'prose') decl.description.push(proseLine(child.line));
		else if (child.line.lineKind === 'declaration') {
			decl.fields.push(parseStructField(child, out.diagnostics));
		}
	}
	out.errors.push(decl);
}

/** Parses `bus`, `channel`, and `event` declarations (§7). */
function parseMessaging(node: Node, out: FileParse): void {
	const text = node.line.text;
	const busM = /^bus\s+([A-Za-z][A-Za-z0-9_]*)\s*$/.exec(text);
	if (busM) {
		out.buses.push({ name: busM[1] as string, span: node.line.span });
		return;
	}
	const chM = /^channel\s+([A-Za-z][A-Za-z0-9_]*)\s+(\S+)\s+over\s+(\S+)\s*$/.exec(text);
	if (chM) {
		let delivery: string | undefined;
		for (const child of node.children) {
			const d = /^delivery:\s*(\S+)/.exec(child.line.text);
			if (d) delivery = d[1] as string;
		}
		out.channels.push({
			name: chM[1] as string, span: node.line.span,
			envelopeType: parseTypeExpr(chM[2] as string),
			bus: chM[3] as string, delivery,
		});
		return;
	}
	const evM = /^event\s+([A-Z][A-Za-z0-9]*)\s+(\S+)\s+via\s+(\S+)\s*$/.exec(text);
	if (evM) {
		out.events.push({
			name: evM[1] as string, span: node.line.span,
			payloadType: parseTypeExpr(evM[2] as string),
			channel: evM[3] as string,
		});
		return;
	}
	out.diagnostics.push(err(node.line.span, 'malformed-declaration',
		`Cannot parse messaging declaration: '${text}'.`));
}

/**
 * Structurally parses one lexed file into its declarations, written in
 * the given dialect (§4). Collects diagnostics and keeps going: a
 * broken declaration yields a partial node or is skipped, and the rest
 * of the file still parses.
 */
export function parseFile(lexed: LexedFile, dialect: Dialect = TYPESCRIPT): FileParse {
	const saved = active;
	active = dialect;
	try {
		return parseFileIn(lexed);
	} finally {
		active = saved;
	}
}

/** Parses one lexed file in the active dialect. */
function parseFileIn(lexed: LexedFile): FileParse {
	const out: FileParse = {
		path: lexed.path,
		components: [], types: [], constants: [], errors: [],
		params: [], refs: [], terms: [],
		buses: [], channels: [], events: [],
		diagnostics: [...lexed.diagnostics],
	};

	for (const node of buildTree(lexed.lines)) {
		const line = node.line;
		if (line.lineKind === 'prose' || line.lineKind === 'fence') continue;
		if (parsePlaceholder(line.text)) continue;

		const refLang = /^reference\s+lang\s+(\S+)\s*$/.exec(line.text);
		if (refLang) {
			out.referenceLang = { value: refLang[1] as string, span: line.span };
			continue;
		}

		const first = line.text.split(/\s+/)[0] as string;
		if (COMPONENT_KINDS.has(first)) { parseComponent(node, out); continue; }

		switch (first) {
			case 'type': parseTypeAlias(node, out); break;
			case 'struct': parseStruct(node, out); break;
			case 'enum': parseEnum(node, out); break;
			case 'const': parseConst(node, out); break;
			case 'param': parseParam(node, out.params, out.diagnostics); break;
			case 'ref': parseRef(node, out.refs, out.diagnostics); break;
			case 'term': parseTerm(node, out.terms, out.diagnostics); break;
			case 'error': parseError(node, out); break;
			case 'bus': case 'channel': case 'event': parseMessaging(node, out); break;
			case 'additions':
				// Top-level additions policy (§20.1) — recorded structurally
				// as nothing in v1; the linter layer owns its semantics.
				break;
			default:
				out.diagnostics.push(err(line.span, 'unknown-declaration',
					`Unrecognized top-level line: '${line.text}'.`));
		}
	}
	return out;
}
