/**
 * Server-side types of the hhhop language server: corpus identity,
 * symbol and occurrence indexes built on top of the parser's output.
 */

import type { Span } from '@hhhop/parser';

/** Kinds of named symbols the server indexes across a corpus. */
export type SymbolKind =
	| 'component' | 'interface' | 'type' | 'struct' | 'enum' | 'enum-member'
	| 'const' | 'error' | 'param' | 'ref' | 'term' | 'bus' | 'channel'
	| 'event' | 'label' | 'operation' | 'property';

/** One indexed declaration: a name with its defining span. */
export interface SymbolEntry {
	name: string;
	kind: SymbolKind;
	/** Span of the declaring line (parser span of the declaration node). */
	span: Span;
	/** Owning component name, for members; absent for top-level symbols. */
	container?: string;
	/** One-line detail shown in hovers and symbol lists. */
	detail: string;
	/** Prose attached to the declaration, if any (hover documentation). */
	documentation?: string;
}

/** One textual occurrence of an indexed name. */
export interface Occurrence {
	name: string;
	/** True on the declaring line itself. */
	isDefinition: boolean;
	span: Span;
}

/** A corpus rooted at a directory, with its member files. */
export interface CorpusIdentity {
	/** Absolute path of the corpus root directory. */
	rootDir: string;
	/** Relative POSIX paths of all `.hhhop` files under the root. */
	files: string[];
}
