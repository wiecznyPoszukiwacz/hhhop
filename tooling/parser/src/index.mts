/**
 * hhhop parser — public entry point.
 *
 * The core is browser-safe: no filesystem, no Node APIs, zero runtime
 * dependencies. The caller supplies the corpus content as a map of
 * paths to file text; see `parser-spec.md` for the contract.
 */

import { lexFile } from './lexer.mjs';
import { parseFile } from './file-parser.mjs';
import { resolve } from './resolver.mjs';
import type { ParseResult, SourceCorpus } from './types.mjs';

export * from './types.mjs';
export { lexFile } from './lexer.mjs';
export { parseFile, parseTypeExpr } from './file-parser.mjs';
export { resolve } from './resolver.mjs';
export {
	COMPILED_FORMAT, COMPILED_FORMAT_VERSION,
	compileToJson, parseCompiledJson,
} from './compile.mjs';
export type {
	CompileOptions, CompiledParseError, CompiledParseOk,
} from './compile.mjs';

/**
 * Parses a whole corpus of `.hhhop` files into plain component objects
 * plus a flat list of diagnostics. Never throws on malformed input:
 * problems become diagnostics and the result stays best-effort partial.
 * Entries whose path does not end in `.hhhop` are ignored.
 */
export function parseCorpus(corpus: SourceCorpus): ParseResult {
	const files = [...corpus.entries()]
		.filter(([path]) => path.endsWith('.hhhop'))
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([path, content]) => parseFile(lexFile(path, String(content ?? ''))));
	// Strip `undefined`-valued keys so the result is exactly what its
	// JSON form carries — the compiled round-trip is then lossless.
	return JSON.parse(JSON.stringify(resolve(files))) as ParseResult;
}
