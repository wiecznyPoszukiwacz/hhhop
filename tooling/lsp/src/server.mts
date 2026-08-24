/**
 * The hhhop language server: stdio wiring of the corpus model and the
 * feature implementations. One corpus per root directory (found by the
 * upward `main.hhhop` walk); reparses are debounced per corpus and
 * diagnostics are published corpus-wide.
 */

import {
	createConnection, ProposedFeatures, TextDocuments,
	TextDocumentSyncKind, SemanticTokensBuilder,
	DidChangeWatchedFilesNotification,
} from 'vscode-languageserver/node.js';
import { TextDocument } from 'vscode-languageserver-textdocument';

import { analyze, type Analysis } from './analysis.mjs';
import { identifyCorpus, loadCorpus, relativeCorpusPath } from './corpus.mjs';
import {
	definition, diagnosticsByFile, documentSymbols, foldingRanges, hover,
	references, rename, workspaceSymbols,
} from './features.mjs';
import { completions } from './completion.mjs';
import { semanticTokens, TOKEN_MODIFIERS, TOKEN_TYPES } from './semantic-tokens.mjs';
import { fileToUri, uriToPath } from './protocol.mjs';

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

/** One tracked corpus: its analysis and the files last diagnosed. */
interface CorpusState {
	rootDir: string;
	analysis: Analysis;
	diagnosedUris: Set<string>;
}

/** Corpus states keyed by root directory. */
const corpora = new Map<string, CorpusState>();
/** Pending reparse timers per corpus root. */
const timers = new Map<string, NodeJS.Timeout>();
/** Reparse debounce, milliseconds. */
const DEBOUNCE_MS = 150;

/** Current open-buffer overlays keyed by absolute path. */
function overlays(): Map<string, string> {
	const map = new Map<string, string>();
	for (const doc of documents.all()) {
		try {
			map.set(uriToPath(doc.uri), doc.getText());
		} catch {
			// Non-file URIs are not part of any corpus.
		}
	}
	return map;
}

/** Rebuilds one corpus and publishes its diagnostics. */
function refreshCorpus(rootDir: string): CorpusState {
	const identity = identifyCorpus(`${rootDir}/main.hhhop`);
	const corpus = loadCorpus({ ...identity, rootDir }, overlays());
	const analysis = analyze(corpus);
	const previous = corpora.get(rootDir);
	const state: CorpusState = { rootDir, analysis, diagnosedUris: new Set() };

	const byFile = diagnosticsByFile(analysis);
	for (const file of corpus.keys()) {
		const uri = fileToUri(rootDir, file);
		connection.sendDiagnostics({ uri, diagnostics: byFile.get(file) ?? [] });
		state.diagnosedUris.add(uri);
	}
	// Clear diagnostics of files that left the corpus.
	for (const uri of previous?.diagnosedUris ?? []) {
		if (!state.diagnosedUris.has(uri)) {
			connection.sendDiagnostics({ uri, diagnostics: [] });
		}
	}
	corpora.set(rootDir, state);
	return state;
}

/** Schedules a debounced refresh of one corpus. */
function scheduleRefresh(rootDir: string): void {
	const pending = timers.get(rootDir);
	if (pending) clearTimeout(pending);
	timers.set(rootDir, setTimeout(() => {
		timers.delete(rootDir);
		refreshCorpus(rootDir);
	}, DEBOUNCE_MS));
}

/**
 * Resolves the corpus state and corpus-relative path of a document,
 * building the corpus on first sight.
 */
function corpusFor(uri: string): { state: CorpusState; file: string } | undefined {
	let absPath: string;
	try {
		absPath = uriToPath(uri);
	} catch {
		return undefined;
	}
	const identity = identifyCorpus(absPath);
	const file = relativeCorpusPath(identity.rootDir, absPath);
	if (file === undefined) return undefined;
	const state = corpora.get(identity.rootDir) ?? refreshCorpus(identity.rootDir);
	return { state, file };
}

connection.onInitialize(() => ({
	capabilities: {
		textDocumentSync: TextDocumentSyncKind.Incremental,
		diagnosticProvider: undefined,
		semanticTokensProvider: {
			legend: { tokenTypes: [...TOKEN_TYPES], tokenModifiers: [...TOKEN_MODIFIERS] },
			full: true,
			range: true,
		},
		definitionProvider: true,
		referencesProvider: true,
		hoverProvider: true,
		documentSymbolProvider: true,
		workspaceSymbolProvider: true,
		completionProvider: { triggerCharacters: [':', ' ', '>'] },
		renameProvider: true,
		foldingRangeProvider: true,
	},
}));

connection.onInitialized(() => {
	void connection.client.register(DidChangeWatchedFilesNotification.type, {
		watchers: [{ globPattern: '**/*.hhhop' }],
	}).catch(() => {
		// Client without file-watch support: buffer events still refresh.
	});
});

documents.onDidChangeContent(event => {
	const found = corpusFor(event.document.uri);
	if (found) scheduleRefresh(found.state.rootDir);
});

documents.onDidClose(event => {
	const found = corpusFor(event.document.uri);
	if (found) scheduleRefresh(found.state.rootDir);
});

connection.onDidChangeWatchedFiles(() => {
	for (const rootDir of corpora.keys()) scheduleRefresh(rootDir);
});

connection.onDefinition(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return definition(found.state.analysis, found.state.rootDir, found.file, params.position);
});

connection.onReferences(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return references(found.state.analysis, found.state.rootDir, found.file,
		params.position, params.context.includeDeclaration);
});

connection.onHover(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return hover(found.state.analysis, found.file, params.position) ?? null;
});

connection.onDocumentSymbol(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return documentSymbols(found.state.analysis, found.file);
});

connection.onWorkspaceSymbol(params => {
	const out: ReturnType<typeof workspaceSymbols> = [];
	for (const state of corpora.values()) {
		out.push(...workspaceSymbols(state.analysis, state.rootDir, params.query));
	}
	return out;
});

connection.onCompletion(params => {
	const found = corpusFor(params.textDocument.uri);
	const doc = documents.get(params.textDocument.uri);
	if (!found || !doc) return null;
	const prefix = doc.getText({
		start: { line: params.position.line, character: 0 },
		end: params.position,
	});
	return completions(found.state.analysis, prefix);
});

connection.onRenameRequest(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return rename(found.state.analysis, found.state.rootDir, found.file,
		params.position, params.newName) ?? null;
});

connection.onFoldingRanges(params => {
	const found = corpusFor(params.textDocument.uri);
	if (!found) return null;
	return foldingRanges(found.state.analysis, found.file);
});

/** Builds the delta-encoded token payload for one document. */
function tokensFor(uri: string, startLine?: number, endLine?: number) {
	const found = corpusFor(uri);
	const doc = documents.get(uri);
	const builder = new SemanticTokensBuilder();
	if (!found || !doc) return builder.build();
	const tokens = semanticTokens(found.state.analysis, found.file, doc.getText());
	for (const t of tokens) {
		if (startLine !== undefined && (t.line < startLine || t.line > (endLine ?? Infinity))) continue;
		builder.push(t.line, t.startChar, t.length, t.tokenType, 0);
	}
	return builder.build();
}

connection.languages.semanticTokens.on(params => tokensFor(params.textDocument.uri));

connection.languages.semanticTokens.onRange(params =>
	tokensFor(params.textDocument.uri, params.range.start.line, params.range.end.line));

documents.listen(connection);
connection.listen();
