/**
 * LSP feature implementations over an `Analysis`: diagnostics,
 * navigation (definition, references, hover), symbols, rename and
 * folding. Each function is pure over the analysis snapshot; the
 * server layer supplies positions and applies results.
 */

import type {
	Diagnostic as LspDiagnostic, DocumentSymbol, FoldingRange, Hover,
	Location, Position, SymbolInformation, TextEdit, WorkspaceEdit,
} from 'vscode-languageserver';
import { DiagnosticSeverity, SymbolKind as LspSymbolKind } from 'vscode-languageserver';

import type { Component } from '@hhhop/parser';

import type { Analysis } from './analysis.mjs';
import type { Occurrence, SymbolEntry, SymbolKind } from './types.mjs';
import { fileToUri, positionInSpan, spanToLocation, spanToRange } from './protocol.mjs';

/** Maps server symbol kinds onto the LSP symbol-kind enumeration. */
const LSP_KIND: Record<SymbolKind, LspSymbolKind> = {
	component: LspSymbolKind.Class,
	interface: LspSymbolKind.Interface,
	type: LspSymbolKind.TypeParameter,
	struct: LspSymbolKind.Struct,
	enum: LspSymbolKind.Enum,
	'enum-member': LspSymbolKind.EnumMember,
	const: LspSymbolKind.Constant,
	error: LspSymbolKind.Event,
	param: LspSymbolKind.Variable,
	ref: LspSymbolKind.String,
	term: LspSymbolKind.Key,
	bus: LspSymbolKind.Namespace,
	channel: LspSymbolKind.Namespace,
	event: LspSymbolKind.Event,
	label: LspSymbolKind.Key,
	operation: LspSymbolKind.Method,
	property: LspSymbolKind.Property,
};

/**
 * Groups the parse's diagnostics per corpus-relative file. Codes are
 * the parser's stable kebab-case codes, matching spec §18.
 */
export function diagnosticsByFile(analysis: Analysis): Map<string, LspDiagnostic[]> {
	const byFile = new Map<string, LspDiagnostic[]>();
	for (const d of analysis.result.diagnostics) {
		const list = byFile.get(d.span.file) ?? [];
		list.push({
			range: spanToRange(d.span),
			severity: d.severity === 'error'
				? DiagnosticSeverity.Error : DiagnosticSeverity.Warning,
			code: d.code,
			source: 'hhhop',
			message: d.message,
		});
		byFile.set(d.span.file, list);
	}
	return byFile;
}

/** Finds the occurrence under a cursor position, if any. */
export function occurrenceAt(
	analysis: Analysis, file: string, position: Position,
): Occurrence | undefined {
	return analysis.occurrences.get(file)
		?.find(o => positionInSpan(o.span, position));
}

/** Symbol entries declaring the given occurrence's name. */
export function declarationsOf(analysis: Analysis, name: string): SymbolEntry[] {
	return analysis.byName.get(name) ?? [];
}

/** textDocument/definition: declaring spans of the name at the cursor. */
export function definition(
	analysis: Analysis, rootDir: string, file: string, position: Position,
): Location[] {
	const occ = occurrenceAt(analysis, file, position);
	if (!occ) return [];
	return declarationsOf(analysis, occ.name)
		.map(s => spanToLocation(rootDir, s.span));
}

/** textDocument/references: all textual occurrences of the name. */
export function references(
	analysis: Analysis, rootDir: string, file: string, position: Position,
	includeDeclaration: boolean,
): Location[] {
	const occ = occurrenceAt(analysis, file, position);
	if (!occ) return [];
	const out: Location[] = [];
	for (const list of analysis.occurrences.values()) {
		for (const o of list) {
			if (o.name !== occ.name) continue;
			if (!includeDeclaration && o.isDefinition) continue;
			out.push(spanToLocation(rootDir, o.span));
		}
	}
	return out;
}

/** textDocument/hover: declaration signature plus attached prose. */
export function hover(
	analysis: Analysis, file: string, position: Position,
): Hover | undefined {
	const occ = occurrenceAt(analysis, file, position);
	if (!occ) return undefined;
	const decls = declarationsOf(analysis, occ.name);
	if (decls.length === 0) return undefined;
	const parts = decls.map(s => {
		const doc = s.documentation ? `\n\n${s.documentation}` : '';
		return `\`\`\`hhhop\n${s.detail}\n\`\`\`${doc}`;
	});
	return {
		contents: { kind: 'markdown', value: parts.join('\n\n---\n\n') },
		range: spanToRange(occ.span),
	};
}

/** Builds the member symbols of one component, nested. */
function componentChildren(analysis: Analysis, component: Component): DocumentSymbol[] {
	return analysis.symbols
		.filter(s => s.container === component.name
			&& s.span.file === component.span.file)
		.map(s => ({
			name: s.name,
			detail: s.detail,
			kind: LSP_KIND[s.kind],
			range: spanToRange(s.span),
			selectionRange: spanToRange(s.span),
		}));
}

/** textDocument/documentSymbol: outline of one file. */
export function documentSymbols(analysis: Analysis, file: string): DocumentSymbol[] {
	const out: DocumentSymbol[] = [];
	const components = new Map(
		analysis.result.corpus.components.map(c => [c.name, c]));
	for (const s of analysis.symbols) {
		if (s.span.file !== file || s.container !== undefined) continue;
		const component = s.kind === 'component' || s.kind === 'interface'
			? components.get(s.name) : undefined;
		out.push({
			name: s.name,
			detail: s.detail,
			kind: LSP_KIND[s.kind],
			range: spanToRange(s.span),
			selectionRange: spanToRange(s.span),
			children: component ? componentChildren(analysis, component) : undefined,
		});
	}
	return out;
}

/** workspace/symbol: fuzzy-free substring match over the whole corpus. */
export function workspaceSymbols(
	analysis: Analysis, rootDir: string, query: string,
): SymbolInformation[] {
	const q = query.toLowerCase();
	return analysis.symbols
		.filter(s => s.name.toLowerCase().includes(q))
		.map(s => ({
			name: s.name,
			kind: LSP_KIND[s.kind],
			location: spanToLocation(rootDir, s.span),
			containerName: s.container,
		}));
}

/**
 * textDocument/rename: edits every textual occurrence of the name.
 * Labels keep their `#` sigil — the new name replaces the bare part.
 */
export function rename(
	analysis: Analysis, rootDir: string, file: string, position: Position,
	newName: string,
): WorkspaceEdit | undefined {
	const occ = occurrenceAt(analysis, file, position);
	if (!occ) return undefined;
	const isLabel = occ.name.startsWith('#');
	const replacement = isLabel && !newName.startsWith('#') ? `#${newName}` : newName;
	const changes: Record<string, TextEdit[]> = {};
	for (const [path, list] of analysis.occurrences) {
		const edits = list
			.filter(o => o.name === occ.name)
			.map(o => ({ range: spanToRange(o.span), newText: replacement }));
		if (edits.length) changes[fileToUri(rootDir, path)] = edits;
	}
	return { changes };
}

/**
 * textDocument/foldingRange: indentation blocks — every line followed
 * by deeper-indented lines folds down to the last line of its block —
 * plus multi-line fences. Parser spans cover only declaring lines, so
 * folding is computed from the lexer's logical lines instead.
 */
export function foldingRanges(analysis: Analysis, file: string): FoldingRange[] {
	const out: FoldingRange[] = [];
	const lines = analysis.lexed.get(file)?.lines ?? [];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (!line) continue;
		if (line.lineKind === 'fence' && line.span.endLine > line.span.startLine) {
			out.push({ startLine: line.span.startLine - 1, endLine: line.span.endLine - 1 });
			continue;
		}
		let last = i;
		while (last + 1 < lines.length && (lines[last + 1]?.indent ?? 0) > line.indent) last++;
		const endLine = lines[last]?.span.endLine ?? line.span.endLine;
		if (last > i && endLine > line.span.startLine) {
			out.push({ startLine: line.span.startLine - 1, endLine: endLine - 1 });
		}
	}
	return out;
}
