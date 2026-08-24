/**
 * Conversions between the parser's coordinate model (1-based lines and
 * columns, end-inclusive) and LSP's (0-based, end-exclusive), plus
 * path/URI mapping helpers.
 */

import * as path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import type { Range, Location, Position } from 'vscode-languageserver';

import type { Span } from '@hhhop/parser';

/** Converts a parser span to an LSP range. */
export function spanToRange(span: Span): Range {
	return {
		start: { line: span.startLine - 1, character: span.startCol - 1 },
		end: { line: span.endLine - 1, character: span.endCol },
	};
}

/** Converts a parser span to an LSP location within a corpus root. */
export function spanToLocation(rootDir: string, span: Span): Location {
	return { uri: fileToUri(rootDir, span.file), range: spanToRange(span) };
}

/** Builds a file URI from a corpus root and relative POSIX path. */
export function fileToUri(rootDir: string, relPath: string): string {
	return pathToFileURL(path.join(rootDir, ...relPath.split('/'))).toString();
}

/** Converts a document URI to an absolute filesystem path. */
export function uriToPath(uri: string): string {
	return fileURLToPath(uri);
}

/**
 * Tests whether an LSP position falls inside a parser span (used to
 * hit-test occurrences on the cursor).
 */
export function positionInSpan(span: Span, pos: Position): boolean {
	const line = pos.line + 1;
	const col = pos.character + 1;
	if (line < span.startLine || line > span.endLine) return false;
	if (line === span.startLine && col < span.startCol) return false;
	if (line === span.endLine && col > span.endCol + 1) return false;
	return true;
}
