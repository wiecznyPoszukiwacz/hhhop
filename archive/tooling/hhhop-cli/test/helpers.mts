/**
 * Shared helpers for tests: parse a snippet, lint a snippet, collect diagnostic codes.
 */

import { Linter } from '../src/linter/index.mjs';
import { Parser } from '../src/parser.mjs';
import type { Diagnostic, Document, Specification } from '../src/types.mjs';

/**
 * Removes the common leading indentation of a template literal so tests can be written
 * indented; tabs in the source are preserved as tabs.
 * @param text The snippet.
 * @returns Dedented text.
 */
export function dedent(text: string): string {
	const lines = text.replace(/^\n/, '').replace(/\n[ \t]*$/, '').split('\n');
	const indents = lines.filter(line => line.trim().length > 0).map(line => /^[\t ]*/.exec(line)?.[0].length ?? 0);
	const common = indents.length > 0 ? Math.min(...indents) : 0;
	return `${lines.map(line => line.slice(common)).join('\n')}\n`;
}

/**
 * Parses a snippet.
 * @param source The snippet (dedented).
 * @param strict Strict mode.
 * @returns The document.
 */
export function parse(source: string, strict: boolean = false): Document {
	return new Parser({ strict }).parseDocument(dedent(source), 'test.hhhop');
}

/**
 * Parses and lints a snippet.
 * @param source The snippet.
 * @param strict Strict mode.
 * @returns Parser + linter diagnostics.
 */
export function lint(source: string, strict: boolean = false): Diagnostic[] {
	const document = parse(source, strict);
	const spec: Specification = { root: 'test.hhhop', documents: [document], diagnostics: [...document.diagnostics] };
	return [...document.diagnostics, ...new Linter({ strict }).lint(spec)];
}

/**
 * Codes of diagnostics, in order.
 * @param diagnostics Diagnostics.
 * @returns Codes.
 */
export function codes(diagnostics: Diagnostic[]): string[] {
	return diagnostics.map(diagnostic => diagnostic.code);
}
