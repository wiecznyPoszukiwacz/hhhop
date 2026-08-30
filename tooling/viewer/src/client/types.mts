/**
 * View-model types of the viewer client: the generic ribbon tree the
 * corpus is adapted into, and the content-category filter vocabulary.
 */

import type { Diagnostic, Span } from '@hhhop/parser';

/**
 * Content category of a node, the unit of the live display filters.
 * `structure` nodes (declarations, sections' skeleton) are never
 * filtered out; the other categories can be toggled off.
 */
export type ContentCategory =
	| 'structure' | 'prose' | 'contract' | 'example' | 'placeholder' | 'fence';

/** Categories the user can toggle, with their hotkeys and labels. */
export const TOGGLEABLE_CATEGORIES: readonly {
	category: Exclude<ContentCategory, 'structure'>;
	key: string;
	label: string;
}[] = [
	{ category: 'prose', key: 'p', label: 'prose' },
	{ category: 'contract', key: 'c', label: 'contracts' },
	{ category: 'example', key: 'e', label: 'examples' },
	{ category: 'placeholder', key: 'o', label: 'placeholders' },
	{ category: 'fence', key: 'f', label: 'fences' },
];

/** Structured operation signature for two-level (type-over-name) rendering. */
export interface OpSigParts {
	/** Rendered type-parameter list (`<T, U>`) or empty string. */
	typeParams: string;
	/** Parameters; `type` is empty when the parameter has none. */
	params: { name: string; type: string }[];
	/** Bare return type shown above the operation name; empty for void. */
	returns: string;
	/** View/filter tail (` view when …`). */
	tail: string;
}

/** One node of the ribbon tree. */
export interface ViewNode {
	/** Unique id, hierarchical (`r0`, `r0.2`, …); parent lookup key. */
	id: string;
	/** Short kind tag (`file`, `component`, `op`, `section`, …). */
	kind: string;
	/** Main row text — the bare name; the kind tag carries the keyword. */
	label: string;
	/** Signature/type tail rendered in its own color (`(a: T) -> R`, `: int`). */
	sig?: string;
	/** Structured signature for operation rows (type above parameter name). */
	opSig?: OpSigParts;
	/** Inheritance depth for indented subclass rows in component lists. */
	treeDepth?: number;
	/** Secondary info (`deferred`, relations) hidden in rows unless toggled. */
	extra?: string;
	/** Dimmed suffix text (delegates info, fence language, enum base). */
	detail?: string;
	/** Filter category of this node. */
	category: ContentCategory;
	/** Source range, when the node maps to one. */
	span?: Span;
	/** File the node belongs to (also set on file roots without span). */
	file?: string;
	/**
	 * The object's own descriptive prose (component/error description),
	 * shown in the preview card and not duplicated among children.
	 */
	summaryProse: string[];
	/** Id of the declaration this link node points to (`kind: 'link'`). */
	linkTo?: string;
	/**
	 * True on link rows whose information the expanded column's header
	 * already shows (component relations and `uses` dependencies); such
	 * rows are kept for the used-by index and the graph but hidden from
	 * the visible child list.
	 */
	absorbed?: boolean;
	/** Diagnostics attached directly to this node. */
	ownDiagnostics: Diagnostic[];
	/** Aggregated error count, this node and all descendants. */
	diagErrors: number;
	/** Aggregated warning count, this node and all descendants. */
	diagWarnings: number;
	children: ViewNode[];
}

/** One searchable symbol of the corpus. */
export interface SymbolEntry {
	/** Display name, qualified for component members (`Genie.login`). */
	name: string;
	/** Id of the node to jump to. */
	id: string;
	kind: string;
	file?: string;
	line?: number;
}

/** Product of adapting one snapshot into the ribbon tree. */
export interface ViewTree {
	roots: ViewNode[];
	/** Every node by id. */
	byId: Map<string, ViewNode>;
	/** Parent id of every non-root node. */
	parentOf: Map<string, string>;
	/** Searchable symbols: declarations plus component members, sorted. */
	symbols: SymbolEntry[];
}
