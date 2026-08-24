/**
 * Context-aware completion: section keywords by block position, type
 * names in type positions, error names after `throw`/`on`/`fail with`,
 * event names after `emit`/`emits:`, component names after `use`/
 * `uses:`/relation keywords. The context is read from the text of the
 * current line before the cursor — cheap and robust for an
 * indentation-based grammar.
 */

import type { CompletionItem } from 'vscode-languageserver';
import { CompletionItemKind } from 'vscode-languageserver';

import type { Analysis } from './analysis.mjs';
import type { SymbolKind } from './types.mjs';

/** Built-in scalar types of the reference language surface (§4–§5). */
const BUILTIN_TYPES = ['string', 'integer', 'float', 'boolean', 'bytes', 'Self'];

/** Keywords offered at the start of a top-level line. */
const TOP_LEVEL = [
	'class', 'api', 'component', 'executable', 'service', 'utility',
	'external', 'pattern', 'app', 'interface',
	'type', 'enum', 'struct', 'const', 'param', 'ref', 'term', 'error',
	'bus', 'channel', 'event', 'reference lang', 'additions:',
];

/** Keywords offered at the start of an indented (member) line. */
const MEMBER_LEVEL = [
	'op', 'fn', 'hlpr', 'init', 'deinit', 'when', 'deferred',
	'state', 'prop', 'readonly', 'tool', 'part',
	'requires:', 'guarantees', 'effects:', 'steps:', 'must:', 'should:',
	'example:', 'deprecated:', 'throws:', 'emits:', 'invariants:',
	'uses:', 'listens:', 'states:', 'protocol:', 'logs:', 'visibility:',
	'params:', 'stage:', 'extends', 'implements', 'satisfies', 'follows',
	'get()', 'set(value)', 'on fail',
];

/** Step keywords offered inside `steps:`/`must:`/`should:` bodies. */
const STEP_LEVEL = [
	'call', 'use', 'convert', 'if', 'else', 'iterate over', 'in parallel',
	'throw', 'emit', 'fail with', 'return', 'on', 'transition to', 'super',
];

/** Maps symbol kinds to completion-item kinds. */
const ITEM_KIND: Partial<Record<SymbolKind, CompletionItemKind>> = {
	component: CompletionItemKind.Class,
	interface: CompletionItemKind.Interface,
	type: CompletionItemKind.TypeParameter,
	struct: CompletionItemKind.Struct,
	enum: CompletionItemKind.Enum,
	const: CompletionItemKind.Constant,
	error: CompletionItemKind.Event,
	event: CompletionItemKind.Event,
	channel: CompletionItemKind.Module,
	bus: CompletionItemKind.Module,
	term: CompletionItemKind.Keyword,
};

/** Builds completion items for declared symbols of the given kinds. */
function symbolItems(analysis: Analysis, kinds: SymbolKind[]): CompletionItem[] {
	const wanted = new Set<SymbolKind>(kinds);
	return analysis.symbols
		.filter(s => s.container === undefined && wanted.has(s.kind))
		.map(s => ({
			label: s.name,
			kind: ITEM_KIND[s.kind] ?? CompletionItemKind.Text,
			detail: s.detail,
			documentation: s.documentation,
		}));
}

/** Keyword list to completion items. */
function keywordItems(words: string[]): CompletionItem[] {
	return words.map(w => ({ label: w, kind: CompletionItemKind.Keyword }));
}

/**
 * Computes completion items for a cursor position, given the raw text
 * of the current line up to the cursor.
 */
export function completions(analysis: Analysis, linePrefix: string): CompletionItem[] {
	const trimmed = linePrefix.trimStart();
	const indented = trimmed.length < linePrefix.length;

	// Error positions: `throw X`, `fail with X`, `on X`, `throws: X`.
	if (/(?:^|\s)(?:throw|on)\s+\w*$/.test(trimmed)
		|| /fail\s+with\s+\w*$/.test(trimmed)
		|| /throws:\s*[\w, ]*$/.test(trimmed)) {
		return symbolItems(analysis, ['error']);
	}
	// Event positions: `emit X`, `emits: X`, `listens: X`.
	if (/(?:^|\s)emit\s+\w*$/.test(trimmed) || /emits:\s*[\w, ]*$/.test(trimmed)) {
		return symbolItems(analysis, ['event']);
	}
	if (/listens:\s*[\w, ]*$/.test(trimmed)) {
		return symbolItems(analysis, ['channel', 'event']);
	}
	// Component positions: `use X`, `uses: X`, relations.
	if (/(?:^|\s)use\s+\w*$/.test(trimmed) || /uses:\s*[\w, ]*$/.test(trimmed)
		|| /(?:extends|implements|satisfies|follows)\s+[\w, ]*$/.test(trimmed)) {
		return symbolItems(analysis, ['component', 'interface']);
	}
	// Type positions: after `:` in a header, after `->`, after `convert … to`.
	if (/(?::|->|\bto)\s*\w*$/.test(trimmed)) {
		return [
			...BUILTIN_TYPES.map(t => ({ label: t, kind: CompletionItemKind.Keyword })),
			...symbolItems(analysis, ['type', 'struct', 'enum', 'component', 'interface']),
		];
	}
	// Line starts: keywords by depth, steps vocabulary when indented deep.
	if (/^\w*$/.test(trimmed)) {
		if (!indented) return keywordItems(TOP_LEVEL);
		return [...keywordItems(MEMBER_LEVEL), ...keywordItems(STEP_LEVEL)];
	}
	return [];
}
