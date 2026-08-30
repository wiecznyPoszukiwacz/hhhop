/**
 * WebSocket protocol between the viewer server and the browser client.
 *
 * All messages are JSON texts. The server pushes a full `snapshot` after
 * every (re)parse; the client never needs to poll. Types here are shared
 * by both sides; only `import type` from the parser is used so the
 * emitted module stays free of runtime imports and is browser-safe.
 */

import type { Diagnostic, ParseResult } from '@hhhop/parser';

/** Full corpus state pushed by the server after each (re)parse. */
export interface SnapshotMessage {
	type: 'snapshot';
	/** Absolute root the corpus was loaded from (directory or glob). */
	root: string;
	/** Relative POSIX paths of the parsed `.hhhop` files, sorted. */
	files: string[];
	/** Raw file contents by relative path, for the source view. */
	sources: Record<string, string>;
	/** The parse product: resolved corpus plus diagnostics. */
	result: ParseResult;
	/** Monotonic generation counter; increases with every reparse. */
	generation: number;
}

/** Any message the server sends to the client. */
export type ServerMessage = SnapshotMessage;

/** Client request to re-scan and re-parse the corpus immediately. */
export interface RefreshMessage {
	type: 'refresh';
}

/** Any message the client sends to the server. */
export type ClientMessage = RefreshMessage;

/** Re-exported for client-side convenience. */
export type { Diagnostic, ParseResult };
