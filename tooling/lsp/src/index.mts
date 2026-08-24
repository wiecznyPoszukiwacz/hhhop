/**
 * hhhop language server — public entry point for library use. The
 * executable server lives in `server.mts` (bin `hhhop-lsp`).
 */

export { analyze, formatOperation, formatType, type Analysis } from './analysis.mjs';
export {
	findCorpusRoot, identifyCorpus, listCorpusFiles, loadCorpus,
	relativeCorpusPath,
} from './corpus.mjs';
export {
	definition, diagnosticsByFile, documentSymbols, foldingRanges, hover,
	occurrenceAt, references, rename, workspaceSymbols,
} from './features.mjs';
export { completions } from './completion.mjs';
export {
	semanticTokens, TOKEN_MODIFIERS, TOKEN_TYPES, type RawToken,
} from './semantic-tokens.mjs';
export {
	fileToUri, positionInSpan, spanToLocation, spanToRange, uriToPath,
} from './protocol.mjs';
export type * from './types.mjs';
