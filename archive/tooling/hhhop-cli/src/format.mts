/**
 * Human-readable rendering of diagnostics and reports for the terminal.
 */

import { relative } from 'node:path';
import { compareSpans } from './diagnostics.mjs';
import type { Diagnostic, SpecReport } from './types.mjs';

/** ANSI colours, disabled when `useColor` is false. */
const COLORS = {
	error: '[31m',
	warning: '[33m',
	info: '[36m',
	dim: '[2m',
	bold: '[1m',
	reset: '[0m',
};

/**
 * Formats a path relative to the current directory when that is shorter.
 * @param file Absolute or relative path.
 * @returns Display path.
 */
export function displayPath(file: string): string {
	const rel = relative(process.cwd(), file);
	return rel.length > 0 && !rel.startsWith('..') ? rel : file;
}

/**
 * Sorts diagnostics by span, then by severity (errors first).
 * @param diagnostics Diagnostics.
 * @returns A new sorted array.
 */
export function sortDiagnostics(diagnostics: Diagnostic[]): Diagnostic[] {
	const rank = { error: 0, warning: 1, info: 2 };
	return [...diagnostics].sort((a, b) => compareSpans(a.span, b.span) || rank[a.severity] - rank[b.severity]);
}

/**
 * Renders diagnostics one per line: `file:line:col: severity[code]: message`.
 * @param diagnostics Diagnostics.
 * @param useColor Whether to emit ANSI colours.
 * @returns The text (without trailing newline), empty when there is nothing to show.
 */
export function formatDiagnostics(diagnostics: Diagnostic[], useColor: boolean): string {
	const paint = (color: keyof typeof COLORS, text: string): string => (useColor ? `${COLORS[color]}${text}${COLORS.reset}` : text);
	const lines: string[] = [];
	for (const diagnostic of sortDiagnostics(diagnostics)) {
		const where = `${displayPath(diagnostic.span.file)}:${diagnostic.span.start.line}:${diagnostic.span.start.column}`;
		lines.push(`${paint('bold', where)}: ${paint(diagnostic.severity, `${diagnostic.severity}[${diagnostic.code}]`)}: ${diagnostic.message}`);
		if (diagnostic.hint !== undefined) lines.push(`    ${paint('dim', `hint: ${diagnostic.hint}`)}`);
	}
	return lines.join('\n');
}

/**
 * Renders the summary line: `N errors, M warnings, K infos`.
 * @param diagnostics Diagnostics.
 * @returns The summary.
 */
export function formatSummary(diagnostics: Diagnostic[]): string {
	const count = (severity: Diagnostic['severity']): number => diagnostics.filter(item => item.severity === severity).length;
	const errors = count('error');
	const warnings = count('warning');
	const infos = count('info');
	const parts = [`${errors} error${errors === 1 ? '' : 's'}`, `${warnings} warning${warnings === 1 ? '' : 's'}`];
	if (infos > 0) parts.push(`${infos} info${infos === 1 ? '' : 's'}`);
	return parts.join(', ');
}

/**
 * Renders the metadata report as Markdown-ish terminal text.
 * @param report The report.
 * @returns The text.
 */
export function formatReport(report: SpecReport): string {
	const lines: string[] = [];
	const where = (span: SpecReport['tbd'][number]['span']): string => `${displayPath(span.file)}:${span.start.line}`;

	lines.push(`# TBD inventory (${report.tbd.length})`);
	for (const entry of report.tbd) lines.push(`- ${where(entry.span)}  ${entry.where}`);
	if (report.tbd.length === 0) lines.push('- (none)');

	lines.push('', '# Dependency graph (uses:)');
	const usesNames = Object.keys(report.uses);
	for (const name of usesNames) {
		const deps = report.uses[name] ?? [];
		lines.push(`- ${name} -> ${deps.length > 0 ? deps.join(', ') : '(none)'}`);
	}
	if (usesNames.length === 0) lines.push('- (no components)');

	lines.push('', '# Channels per component (listens: + emitted events)');
	let anyChannel = false;
	for (const [name, channels] of Object.entries(report.channels)) {
		if (channels.length === 0) continue;
		anyChannel = true;
		lines.push(`- ${name}: ${channels.join(', ')}`);
	}
	if (!anyChannel) lines.push('- (none)');

	lines.push('', '# Lifecycle metadata');
	lines.push(`- init instead of constructor (no \`new\`): ${report.initClasses.length > 0 ? report.initClasses.join(', ') : '(none)'}`);
	lines.push(`- destructor (JS: declare with \`using\`): ${report.destructorClasses.length > 0 ? report.destructorClasses.join(', ') : '(none)'}`);

	lines.push('', `# Deprecated (${report.deprecated.length})`);
	for (const entry of report.deprecated) {
		lines.push(`- ${entry.component}.${entry.member} (${where(entry.span)}) — ${entry.replacement || 'no replacement described'}`);
		if (entry.usedBy.length > 0) lines.push(`    still used by: ${entry.usedBy.join(', ')}`);
	}
	if (report.deprecated.length === 0) lines.push('- (none)');
	return lines.join('\n');
}
