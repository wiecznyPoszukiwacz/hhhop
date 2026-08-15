#!/usr/bin/env node
/**
 * hhhop CLI — `hhhop check|dump|report <path> [--strict] [--json]`.
 * Thin layer over SpecLoader, Linter and buildReport.
 */

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatDiagnostics, formatReport, formatSummary, sortDiagnostics } from './format.mjs';
import { Linter } from './linter/index.mjs';
import { SpecLoader, UnreadableRootError } from './loader.mjs';
import { buildReport } from './report.mjs';
import type { Diagnostic, Specification } from './types.mjs';

const USAGE = `Usage: hhhop <command> <path> [options]

Commands:
  check <path>    parse + lint every .hhhop under <path> (a directory or one file)
  dump <path>     print the AST as JSON
  report <path>   TBD inventory, dependency graph, channels, lifecycle metadata, deprecated

Options:
  --strict        also report advisory diagnostics (missing uses:, prose without ~)
  --json          machine-readable output
  --no-color      disable colours
  -h, --help      show this help

Exit code: 1 when any error-severity diagnostic was found (check), 2 on usage/IO errors.`;

/** Parsed command line. */
interface CommandLine {
	command: string;
	path: string;
	strict: boolean;
	json: boolean;
	color: boolean;
}

/**
 * Parses argv.
 * @param argv Arguments without node and script.
 * @returns The command line, or null when help was requested / arguments are invalid.
 */
export function parseCommandLine(argv: string[]): CommandLine | null {
	const parsed = parseArgs({
		args: argv,
		allowPositionals: true,
		allowNegative: true,
		options: {
			strict: { type: 'boolean', default: false },
			json: { type: 'boolean', default: false },
			color: { type: 'boolean', default: process.stdout.isTTY === true },
			help: { type: 'boolean', short: 'h', default: false },
		},
	});
	const [command, path] = parsed.positionals;
	if (parsed.values.help === true || command === undefined || path === undefined) return null;
	return {
		command,
		path,
		strict: parsed.values.strict === true,
		json: parsed.values.json === true,
		color: parsed.values.color === true,
	};
}

/**
 * Loads a specification and runs the linter.
 * @param line Command line.
 * @returns The specification and all diagnostics (parser + linter).
 */
async function loadAndLint(line: CommandLine): Promise<{ spec: Specification; diagnostics: Diagnostic[] }> {
	const loader = new SpecLoader({ strict: line.strict });
	const spec = await loader.load(line.path);
	const linter = new Linter({ strict: line.strict });
	const diagnostics = sortDiagnostics([...spec.diagnostics, ...linter.lint(spec)]);
	return { spec, diagnostics };
}

/**
 * Runs the CLI.
 * @param argv Arguments without node and script.
 * @returns Process exit code.
 */
export async function main(argv: string[]): Promise<number> {
	let line: CommandLine | null;
	try {
		line = parseCommandLine(argv);
	} catch (error) {
		process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n${USAGE}\n`);
		return 2;
	}
	if (line === null) {
		process.stdout.write(`${USAGE}\n`);
		return argv.includes('-h') || argv.includes('--help') ? 0 : 2;
	}
	try {
		switch (line.command) {
			case 'check': {
				const { spec, diagnostics } = await loadAndLint(line);
				if (line.json) {
					process.stdout.write(`${JSON.stringify({ root: spec.root, files: spec.documents.map(document => document.file), diagnostics }, null, 2)}\n`);
				} else {
					const text = formatDiagnostics(diagnostics, line.color);
					if (text.length > 0) process.stdout.write(`${text}\n`);
					process.stdout.write(`${spec.documents.length} file${spec.documents.length === 1 ? '' : 's'}, ${formatSummary(diagnostics)}\n`);
				}
				return diagnostics.some(diagnostic => diagnostic.severity === 'error') ? 1 : 0;
			}
			case 'dump': {
				const { spec, diagnostics } = await loadAndLint(line);
				const documents = spec.documents.map(document => ({ ...document, lines: undefined }));
				process.stdout.write(`${JSON.stringify({ root: spec.root, documents, diagnostics }, null, line.json ? 0 : 2)}\n`);
				return 0;
			}
			case 'report': {
				const { spec } = await loadAndLint(line);
				const report = buildReport(spec);
				process.stdout.write(line.json ? `${JSON.stringify(report, null, 2)}\n` : `${formatReport(report)}\n`);
				return 0;
			}
			default:
				process.stderr.write(`Unknown command \`${line.command}\`.\n${USAGE}\n`);
				return 2;
		}
	} catch (error) {
		if (error instanceof UnreadableRootError) {
			process.stderr.write(`${error.message}\n`);
			return 2;
		}
		throw error;
	}
}

/**
 * True when this module is the process entry point (also through an npm bin symlink).
 * @returns Whether to run `main`.
 */
function invokedDirectly(): boolean {
	const script = process.argv[1];
	if (script === undefined) return false;
	try {
		return realpathSync(script) === fileURLToPath(import.meta.url);
	} catch {
		return false;
	}
}

if (invokedDirectly()) {
	main(process.argv.slice(2)).then(code => {
		process.exitCode = code;
	});
}
