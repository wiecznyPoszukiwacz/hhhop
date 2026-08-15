/**
 * StepParser — body lines of steps:/should:/requires:/guarantees:/effects:/example:/
 * deprecated:/invariants: (`lab/hhhop/parser.hhhop`, class StepParser; spec §13).
 * A line that matches no formal phrase is prose, whatever it contains.
 */

import { spanOfLine, type DiagnosticSink } from './diagnostics.mjs';
import { maskProtected } from './lexer.mjs';
import { findClosing, type TypeExpressionParser } from './typeExpr.mjs';
import type { Block, LogicalLine, SectionKind, Span, StepLine } from './types.mjs';

const IDENT = '[A-Za-z_][A-Za-z0-9_]*';

/**
 * Finds the first `->` outside quotes, parentheses and fences.
 * @param text Text to search.
 * @returns Index of the arrow, or -1.
 */
function findArrow(text: string): number {
	const masked = maskProtected(text);
	let depth = 0;
	for (let index = 0; index < masked.length - 1; index += 1) {
		const ch = masked.charAt(index);
		if (ch === '(') depth += 1;
		else if (ch === ')') depth = Math.max(0, depth - 1);
		else if (ch === '-' && masked.charAt(index + 1) === '>' && depth === 0) return index;
	}
	return -1;
}

/**
 * Extracts `(arguments)` starting at `open`, if the text has a parenthesis there.
 * @param text Text.
 * @param from Index from which to look for `(` (leading whitespace is skipped).
 * @returns The inner text and the index after the closing paren, or null.
 */
function readArguments(text: string, from: number): { inner: string; after: number } | null {
	let open = from;
	while (open < text.length && /\s/.test(text.charAt(open))) open += 1;
	if (text.charAt(open) !== '(') return null;
	const close = findClosing(text, open);
	if (close < 0) return null;
	return { inner: text.slice(open + 1, close), after: close + 1 };
}

/**
 * Parses body lines of contract sections into `StepLine`s.
 */
export class StepParser {
	private readonly sink: DiagnosticSink;
	private readonly types: TypeExpressionParser;
	private readonly strict: boolean;

	/**
	 * Creates the parser.
	 * @param sink Diagnostic collector.
	 * @param types Type parser used for `convert x to Type`.
	 * @param strict Strict mode: report proseWithoutTilde in steps:.
	 */
	public constructor(sink: DiagnosticSink, types: TypeExpressionParser, strict: boolean = false) {
		this.sink = sink;
		this.types = types;
		this.strict = strict;
	}

	/**
	 * Parses one block (line + nested lines) of a section body.
	 * @param block The block.
	 * @param section The section kind the line belongs to.
	 * @returns The parsed line with children.
	 */
	public parseLine(block: Block, section: SectionKind): StepLine {
		const line = block.line;
		const span = this.spanOf(block);
		let step: StepLine;
		if (line.kind === 'fence') {
			const closed = line.text.length >= 6 && line.text.endsWith('```');
			if (!closed) {
				this.sink.add('error', 'unterminatedFence', 'Fence opened with ``` is not closed on the same line.', span);
			}
			const inner = closed ? line.text.slice(3, -3) : line.text.slice(3);
			step = this.blank('fence', inner.trim(), line, span);
		} else if (line.kind === 'prose') {
			step = this.blank('prose', line.text.slice(1).trim(), line, span);
		} else {
			step = this.matchPhrase(line.text, section, line, span);
		}
		step.children = block.children.map(child => this.parseLine(child, section));
		return step;
	}

	/**
	 * Recognises the formal phrases of spec §13 by their leading word(s).
	 * @param text Line text without indentation and comment.
	 * @param section Section kind, for strict-mode advice.
	 * @param line The source line (labels, span).
	 * @param span Location.
	 * @returns The step line; prose when nothing matches.
	 */
	public matchPhrase(text: string, section: SectionKind, line: LogicalLine, span: Span): StepLine {
		const body = text.trim();
		const first = /^[A-Za-z_]+/.exec(body)?.[0] ?? '';
		let match: RegExpExecArray | null;

		if (first === 'call') {
			const rest = body.slice(4).trim();
			match = new RegExp(`^(?:(${IDENT})?\\.)?(${IDENT})`).exec(rest);
			if (match !== null && (rest.startsWith('.') || match[1] !== undefined)) {
				const receiver = match[1] ?? '';
				const method = match[2] ?? '';
				const step = this.blank(receiver === 'super' ? 'superMethod' : 'call', body, line, span);
				if (receiver !== 'super') step.target = receiver;
				step.method = method;
				const args = readArguments(rest, match[0].length);
				if (args !== null) step.arguments = args.inner.trim();
				return step;
			}
			return this.malformed(body, 'call needs `self.method(...)`, `.method(...)` or `dependency.method(...)`', line, span);
		}

		if (first === 'convert') {
			match = /^convert\s+(\S+)\s+to\s+(.+)$/.exec(body);
			if (match !== null) {
				const step = this.blank('convert', body, line, span);
				step.target = match[1] ?? '';
				step.typeName = this.types.parse(match[2] ?? '', span);
				return step;
			}
			return this.malformed(body, 'convert needs `convert <value> to <Type>`', line, span);
		}

		if (first === 'if') {
			const rest = body.slice(2).trim();
			if (rest.length === 0) return this.malformed(body, 'if needs a condition', line, span);
			const arrow = findArrow(rest);
			if (arrow >= 0) {
				const step = this.blank('ifAction', body, line, span);
				step.condition = rest.slice(0, arrow).trim();
				step.action = rest.slice(arrow + 2).trim();
				return step;
			}
			const step = this.blank('if', body, line, span);
			step.condition = rest;
			return step;
		}

		if (first === 'else' && /^else\b/.test(body)) {
			const rest = body.slice(4).trim();
			if (rest.length === 0) return this.blank('else', body, line, span);
			if (rest.startsWith('->')) {
				const step = this.blank('ifAction', body, line, span);
				step.condition = '';
				step.action = rest.slice(2).trim();
				return step;
			}
			return this.malformed(body, 'else takes no condition; write `else` or `else -> <action>`', line, span);
		}

		if (first === 'throw') {
			match = new RegExp(`^throw\\s+(${IDENT})(\\s|$)`).exec(body);
			if (match !== null) {
				const step = this.blank('throw', body, line, span);
				step.target = match[1] ?? '';
				return step;
			}
			return this.malformed(body, 'throw needs an error name', line, span);
		}

		if (first === 'emit') {
			match = new RegExp(`^emit\\s+(${IDENT})`).exec(body);
			if (match !== null) {
				const step = this.blank('emit', body, line, span);
				step.target = match[1] ?? '';
				const args = readArguments(body, match[0].length);
				if (args !== null) step.arguments = args.inner.trim();
				return step;
			}
			return this.malformed(body, 'emit needs an event name', line, span);
		}

		if (first === 'return' && /^return\s+err\b/.test(body)) {
			match = new RegExp(`^return\\s+err\\s+(${IDENT})`).exec(body);
			if (match !== null) {
				const step = this.blank('returnErr', body, line, span);
				step.target = match[1] ?? '';
				return step;
			}
			return this.malformed(body, 'return err needs an error name', line, span);
		}

		if (first === 'on') {
			match = new RegExp(`^on\\s+(${IDENT})\\s*->\\s*([\\s\\S]*)$`).exec(body);
			if (match !== null) {
				const step = this.blank('on', body, line, span);
				step.target = match[1] ?? '';
				step.action = (match[2] ?? '').trim();
				return step;
			}
			return this.malformed(body, 'on needs `on <Error> -> <action>` (or `on error -> …`)', line, span);
		}

		if (first === 'transition') {
			match = /^transition\s+to\s+(.+)$/.exec(body);
			if (match !== null) {
				const step = this.blank('transition', body, line, span);
				step.stateName = (match[1] ?? '').trim();
				return step;
			}
			return this.malformed(body, 'transition needs `transition to <state>`', line, span);
		}

		if (first === 'super') {
			if (/^super\s*\(\s*\.\.\.\s*\)\s*$/.test(body)) return this.blank('superCall', body, line, span);
			match = new RegExp(`^super\\.(${IDENT})`).exec(body);
			if (match !== null) {
				const step = this.blank('superMethod', body, line, span);
				step.method = match[1] ?? '';
				const args = readArguments(body, match[0].length);
				if (args !== null) step.arguments = args.inner.trim();
				return step;
			}
			return this.malformed(body, 'super needs `super(...)` or `super.method(...)`', line, span);
		}

		if (first === 'state') {
			match = /^state\s+is\s+(.+)$/.exec(body);
			if (match !== null) {
				const step = this.blank('prose', body, line, span);
				step.stateIs = (match[1] ?? '').trim();
				return step;
			}
		}

		if (this.strict && section === 'steps') {
			this.sink.add('info', 'proseWithoutTilde', 'Line treated as prose; prefix it with `~` to make that explicit.', span);
		}
		return this.blank('prose', body, line, span);
	}

	/**
	 * Reports malformedStep and returns the line as prose.
	 * @param body Line text.
	 * @param reason Explanation for the diagnostic.
	 * @param line Source line.
	 * @param span Location.
	 * @returns A prose step.
	 */
	private malformed(body: string, reason: string, line: LogicalLine, span: Span): StepLine {
		this.sink.add('warning', 'malformedStep', `Looks like a formal phrase but does not parse (${reason}); treated as prose.`, span, 'Prefix the line with `~` if it is meant as prose.');
		return this.blank('prose', body, line, span);
	}

	/**
	 * Creates a step with the fields every kind shares.
	 * @param kind Step kind.
	 * @param text Line text.
	 * @param line Source line.
	 * @param span Location.
	 * @returns The step.
	 */
	private blank(kind: StepLine['kind'], text: string, line: LogicalLine, span: Span): StepLine {
		return { kind, text, labels: [...line.labels], children: [], span };
	}

	/**
	 * Span of a block's header line including glued continuation lines.
	 * @param block The block.
	 * @returns The span.
	 */
	private spanOf(block: Block): Span {
		const own = spanOfLine(block.line);
		const last = block.continuation[block.continuation.length - 1];
		if (last === undefined) return own;
		return { ...own, end: spanOfLine(last).end };
	}
}
