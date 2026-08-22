/**
 * Native compiled form of a parsed spec: deterministic JSON with a
 * versioned envelope — the interchange format for editors, language
 * servers, and other tools.
 */

import type { ParseResult } from './types.mjs';

/** Envelope marker of the compiled form. */
export const COMPILED_FORMAT = 'hhhop-compiled';

/** Version of the compiled-form schema. */
export const COMPILED_FORMAT_VERSION = 1;

/** Options of {@link compileToJson}. */
export interface CompileOptions {
	/** Pretty-print with this indent string; compact when omitted. */
	indent?: string;
}

/**
 * Serializes a value to JSON with object keys sorted recursively, so
 * the output is deterministic: the same ParseResult always yields the
 * same byte sequence.
 */
function stableStringify(value: unknown, indent?: string): string {
	const sortKeys = (input: unknown): unknown => {
		if (Array.isArray(input)) return input.map(sortKeys);
		if (input !== null && typeof input === 'object') {
			const out: Record<string, unknown> = {};
			for (const key of Object.keys(input as Record<string, unknown>).sort()) {
				const v = (input as Record<string, unknown>)[key];
				if (v !== undefined) out[key] = sortKeys(v);
			}
			return out;
		}
		return input;
	};
	return JSON.stringify(sortKeys(value), null, indent);
}

/**
 * Compiles a parse result into its native JSON form: a deterministic
 * string carrying `{ format, formatVersion, corpus, diagnostics }`.
 */
export function compileToJson(result: ParseResult, options?: CompileOptions): string {
	return stableStringify({
		format: COMPILED_FORMAT,
		formatVersion: COMPILED_FORMAT_VERSION,
		corpus: result.corpus,
		diagnostics: result.diagnostics,
	}, options?.indent);
}

/** Error describing an invalid compiled document. */
export interface CompiledParseError {
	ok: false;
	message: string;
}

/** A successfully read compiled document. */
export interface CompiledParseOk {
	ok: true;
	result: ParseResult;
}

/**
 * Reads a compiled JSON document back into a ParseResult, validating
 * the envelope. Never throws: returns a discriminated result instead.
 */
export function parseCompiledJson(text: string): CompiledParseOk | CompiledParseError {
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch (e) {
		return { ok: false, message: `Not valid JSON: ${(e as Error).message}` };
	}
	if (value === null || typeof value !== 'object') {
		return { ok: false, message: 'Compiled document must be a JSON object.' };
	}
	const obj = value as Record<string, unknown>;
	if (obj['format'] !== COMPILED_FORMAT) {
		return { ok: false, message: `Unexpected format marker: ${String(obj['format'])}.` };
	}
	if (obj['formatVersion'] !== COMPILED_FORMAT_VERSION) {
		return { ok: false, message: `Unsupported formatVersion: ${String(obj['formatVersion'])}.` };
	}
	if (obj['corpus'] === undefined || obj['diagnostics'] === undefined) {
		return { ok: false, message: 'Compiled document is missing corpus or diagnostics.' };
	}
	return {
		ok: true,
		result: {
			corpus: obj['corpus'] as ParseResult['corpus'],
			diagnostics: obj['diagnostics'] as ParseResult['diagnostics'],
		},
	};
}
