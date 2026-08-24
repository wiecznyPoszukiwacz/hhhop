/**
 * Corpus analysis: runs the parser and derives the server's indexes —
 * named symbols with their defining spans, and textual occurrences of
 * those names for navigation, references and rename.
 *
 * Occurrences are found by scanning raw line text under the lexer's
 * guidance: identifier words on declaration lines, `#Label` tokens on
 * declaration and prose lines, nothing inside fences. The parser's
 * `TypeExpr` carries no spans, so this textual index is what anchors
 * type references to positions.
 */

import {
	lexFile, parseCorpus,
	type Component, type Operation, type ParseResult, type Property,
	type SourceCorpus, type Span, type TypeExpr,
} from '@hhhop/parser';

import type { Occurrence, SymbolEntry } from './types.mjs';

/** Everything the server knows about one parsed corpus state. */
export interface Analysis {
	result: ParseResult;
	/** All indexed declarations, in corpus order. */
	symbols: SymbolEntry[];
	/** Symbol entries grouped by name (a name can have duplicates). */
	byName: Map<string, SymbolEntry[]>;
	/** Occurrences grouped by corpus-relative file path. */
	occurrences: Map<string, Occurrence[]>;
	/** Lexed logical lines per file, for token-level features. */
	lexed: Map<string, ReturnType<typeof lexFile>>;
}

/** Renders a type expression back to its surface syntax. */
export function formatType(t: TypeExpr): string {
	switch (t.kind) {
		case 'named': return t.args?.length
			? `${t.name}<${t.args.map(formatType).join(', ')}>` : t.name;
		case 'union': return t.members.map(formatType).join(' | ');
		case 'optional': return `${formatType(t.inner)}?`;
		case 'array': return `${formatType(t.element)}[]`;
		case 'fn': return `fn(${t.params.map(formatType).join(', ')}) -> ${formatType(t.returns)}`;
		case 'literal': return t.value;
		case 'self': return 'self';
		case 'Self': return 'Self';
		case 'placeholder': return 'placeholder' in t.value ? t.value.placeholder : 'TBD';
	}
}

/** Renders an operation's header for hovers and symbol details. */
export function formatOperation(op: Operation): string {
	const params = op.parameters
		.map(p => {
			const type = p.type ?? p.resolvedType;
			return `${p.byRef ? 'ref ' : ''}${p.name}${p.optional ? '?' : ''}${type ? `: ${formatType(type)}` : ''}`;
		})
		.join(', ');
	const ret = op.returnsSelf ? ' -> Self'
		: op.returnType ? ` -> ${formatType(op.returnType)}` : '';
	const generics = op.typeParams.length ? `<${op.typeParams.join(', ')}>` : '';
	return `${op.deferred ? 'deferred ' : ''}${op.intent} ${op.name}${generics}(${params})${ret}`;
}

/** Extracts leading prose as a documentation string, if any. */
function proseOf(lines: { kind: string; text?: string }[] | undefined): string | undefined {
	const prose = (lines ?? [])
		.filter((l): l is { kind: 'prose'; text: string } => l.kind === 'prose')
		.map(l => l.text);
	return prose.length ? prose.join('\n') : undefined;
}

/** Adds member symbols of one component to the index. */
function indexMembers(component: Component, out: SymbolEntry[]): void {
	const container = component.name;
	const ops: Operation[] = [
		...component.operations, ...component.listeners,
		...(component.lifecycle.init ? [component.lifecycle.init] : []),
		...(component.lifecycle.deinit ? [component.lifecycle.deinit] : []),
	];
	for (const op of ops) {
		out.push({
			name: op.name, kind: 'operation', span: op.span, container,
			detail: formatOperation(op),
		});
	}
	for (const prop of component.properties) indexProperty(prop, container, out);
}

/** Adds one property (and its accessors) to the index. */
function indexProperty(prop: Property, container: string, out: SymbolEntry[]): void {
	out.push({
		name: prop.name, kind: 'property', span: prop.span, container,
		detail: `${prop.declKind} ${prop.name}${prop.type ? `: ${formatType(prop.type)}` : ''}`,
		documentation: prop.prose,
	});
	for (const accessor of prop.accessors) {
		out.push({
			name: `${prop.name}.${accessor.intent}`, kind: 'operation',
			span: accessor.span, container, detail: formatOperation(accessor),
		});
	}
}

/** Builds the symbol index from a parse result. */
function indexSymbols(result: ParseResult): SymbolEntry[] {
	const out: SymbolEntry[] = [];
	const c = result.corpus;
	for (const comp of c.components) {
		out.push({
			name: comp.name,
			kind: comp.kind === 'interface' ? 'interface' : 'component',
			span: comp.span,
			detail: `${comp.kind} ${comp.name}`,
			documentation: proseOf(comp.description),
		});
		indexMembers(comp, out);
	}
	for (const t of c.types) {
		out.push({
			name: t.name, kind: t.declKind, span: t.span,
			detail: t.declKind === 'type'
				? `type ${t.name} = ${formatType(t.base)}`
				: `${t.declKind} ${t.name}`,
		});
		if (t.declKind === 'enum') {
			for (const m of t.members) {
				out.push({
					name: `${t.name}.${m.name}`, kind: 'enum-member', span: m.span,
					container: t.name, detail: `${t.name}.${m.name} = ${m.value}`,
				});
			}
		}
	}
	for (const d of c.constants) out.push({
		name: d.name, kind: 'const', span: d.span,
		detail: `const ${d.name}: ${formatType(d.type)} = ${d.rawValue}`,
	});
	for (const d of c.errors) out.push({
		name: d.name, kind: 'error', span: d.span,
		detail: `error ${d.name}`, documentation: proseOf(d.description),
	});
	for (const d of c.params) out.push({
		name: d.name, kind: 'param', span: d.span,
		detail: `param ${d.name}: ${formatType(d.type)}`,
	});
	for (const d of c.refs) out.push({
		name: d.name, kind: 'ref', span: d.span, detail: `ref ${d.name}`,
		documentation: proseOf(d.lines),
	});
	for (const d of c.terms) out.push({
		name: d.name, kind: 'term', span: d.span,
		detail: `term ${d.name}${d.forms.length ? ` (${d.forms.join(', ')})` : ''}`,
		documentation: proseOf(d.lines),
	});
	for (const d of c.buses) out.push({
		name: d.name, kind: 'bus', span: d.span, detail: `bus ${d.name}`,
	});
	for (const d of c.channels) out.push({
		name: d.name, kind: 'channel', span: d.span,
		detail: `channel ${d.name}: ${formatType(d.envelopeType)} on ${d.bus}`,
	});
	for (const d of c.events) out.push({
		name: d.name, kind: 'event', span: d.span,
		detail: `event ${d.name}: ${formatType(d.payloadType)} on ${d.channel}`,
	});
	for (const d of c.labels) out.push({
		name: `#${d.name}`, kind: 'label', span: d.span, detail: `#${d.name}`,
	});
	return out;
}

/** Identifier word pattern used for occurrence scanning. */
const WORD_RE = /[A-Za-z_][A-Za-z0-9_]*/g;
/** Label token pattern (§3.5). */
const LABEL_RE = /#[A-Za-z][A-Za-z0-9]*/g;

/**
 * Scans one raw line region for occurrences of indexed names. Only
 * whole identifier words count; labels match with their `#` sigil.
 */
function scanLine(
	file: string, lineNo: number, raw: string, kind: 'declaration' | 'prose',
	names: ReadonlySet<string>, defLines: ReadonlyMap<string, Set<number>>,
	out: Occurrence[],
): void {
	const push = (name: string, index: number, length: number): void => {
		if (!names.has(name)) return;
		const span: Span = {
			file, startLine: lineNo, startCol: index + 1,
			endLine: lineNo, endCol: index + length,
		};
		const isDefinition = defLines.get(name)?.has(lineNo) ?? false;
		out.push({ name, isDefinition, span });
	};
	for (const m of raw.matchAll(LABEL_RE)) push(m[0], m.index ?? 0, m[0].length);
	if (kind !== 'declaration') return;
	// Strip the comment tail the way the lexer does, coarsely: scan up
	// to `//` outside backticks and outside prose.
	for (const m of raw.matchAll(WORD_RE)) {
		const idx = m.index ?? 0;
		const before = raw.slice(0, idx);
		if (before.includes('//') || before.includes('~')) break;
		if (raw[idx - 1] === '#') continue;
		push(m[0], idx, m[0].length);
	}
}

/**
 * Analyzes a corpus: parses it and builds the symbol and occurrence
 * indexes the server's features consume.
 */
export function analyze(corpus: SourceCorpus): Analysis {
	const result = parseCorpus(corpus);
	const symbols = indexSymbols(result);
	const byName = new Map<string, SymbolEntry[]>();
	for (const s of symbols) {
		const list = byName.get(s.name);
		if (list) list.push(s); else byName.set(s.name, [s]);
	}
	// Only top-level names are textually indexed; member names would
	// produce false matches without scope analysis.
	const topLevel = new Set(
		symbols.filter(s => s.container === undefined).map(s => s.name));
	const defLines = new Map<string, Set<number>>();
	for (const s of symbols) {
		if (!topLevel.has(s.name)) continue;
		const key = `${s.span.file}`;
		let set = defLines.get(`${s.name} ${key}`);
		if (!set) defLines.set(`${s.name} ${key}`, set = new Set());
		set.add(s.span.startLine);
	}
	const occurrences = new Map<string, Occurrence[]>();
	const lexed = new Map<string, ReturnType<typeof lexFile>>();
	for (const [file, content] of corpus) {
		if (!file.endsWith('.hhhop')) continue;
		const lex = lexFile(file, content);
		lexed.set(file, lex);
		const rawLines = content.split(/\r\n|\n|\r/);
		const found: Occurrence[] = [];
		const perFileDefs = new Map<string, Set<number>>();
		for (const name of topLevel) {
			const set = defLines.get(`${name} ${file}`);
			if (set) perFileDefs.set(name, set);
		}
		for (const line of lex.lines) {
			if (line.lineKind === 'fence') continue;
			const raw = rawLines[line.span.startLine - 1] ?? '';
			scanLine(file, line.span.startLine, raw, line.lineKind,
				topLevel, perFileDefs, found);
		}
		occurrences.set(file, found);
	}
	return { result, symbols, byName, occurrences, lexed };
}
