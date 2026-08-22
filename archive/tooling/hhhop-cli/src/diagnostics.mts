/**
 * DiagnosticSink — the shared, append-only collector used by every parser class
 * and by the linter (`lab/hhhop/parser.hhhop`, class DiagnosticSink).
 */

import type { Diagnostic, DiagnosticCode, FilePath, LogicalLine, Severity, Span } from './types.mjs';

/**
 * Builds a span covering one whole logical line.
 * @param line The line to cover.
 * @returns A span from column 1 to the last character (at least column 1).
 */
export function spanOfLine(line: LogicalLine): Span {
	return {
		file: line.file,
		start: { line: line.number, column: 1 },
		end: { line: line.number, column: Math.max(1, line.raw.length) },
	};
}

/**
 * Builds a single-point span.
 * @param file File path.
 * @param line 1-based line.
 * @param column 1-based column.
 * @returns A span whose start equals its end.
 */
export function spanAt(file: FilePath, line: number, column: number = 1): Span {
	return { file, start: { line, column }, end: { line, column } };
}

/**
 * Compares two spans by file, start line and start column.
 * @param a First span.
 * @param b Second span.
 * @returns Negative, zero or positive as in `Array.prototype.sort`.
 */
export function compareSpans(a: Span, b: Span): number {
	if (a.file !== b.file) return a.file < b.file ? -1 : 1;
	if (a.start.line !== b.start.line) return a.start.line - b.start.line;
	return a.start.column - b.start.column;
}

/**
 * Collector of diagnostics for one parse (or lint) run.
 * Duplicates (same code, span and message) are stored once; `drain()` returns them sorted.
 */
export class DiagnosticSink {
	private items: Diagnostic[] = [];
	private readonly seen: Set<string> = new Set();

	/**
	 * Appends a diagnostic unless an identical (code, span, message) was already reported.
	 * @param diagnostic The diagnostic to store.
	 */
	public report(diagnostic: Diagnostic): void {
		const key = `${diagnostic.code}@${diagnostic.span.file}:${diagnostic.span.start.line}:${diagnostic.span.start.column}:${diagnostic.message}`;
		if (this.seen.has(key)) return;
		this.seen.add(key);
		this.items.push(diagnostic);
	}

	/**
	 * Convenience wrapper around `report`.
	 * @param severity Severity.
	 * @param code Diagnostic code.
	 * @param message Human-readable message.
	 * @param span Location.
	 * @param hint Optional fix hint.
	 */
	public add(severity: Severity, code: DiagnosticCode, message: string, span: Span, hint?: string): void {
		const diagnostic: Diagnostic = { severity, code, message, span };
		if (hint !== undefined) diagnostic.hint = hint;
		this.report(diagnostic);
	}

	/**
	 * Returns every stored diagnostic sorted by span (stable) and empties the sink.
	 * @returns The sorted diagnostics.
	 */
	public drain(): Diagnostic[] {
		const result = this.items
			.map((item, index) => ({ item, index }))
			.sort((a, b) => compareSpans(a.item.span, b.item.span) || a.index - b.index)
			.map(entry => entry.item);
		this.items = [];
		this.seen.clear();
		return result;
	}

	/**
	 * Counts stored diagnostics of a given severity.
	 * @param severity Severity to count.
	 * @returns Number of matching diagnostics.
	 */
	public count(severity: Severity): number {
		return this.items.filter(item => item.severity === severity).length;
	}
}
