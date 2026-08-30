/**
 * Search primitives of the viewer: fuzzy symbol scoring and full-text
 * lookup over raw sources. Pure functions, browser-safe.
 */

import type { SymbolEntry } from './types.mjs';

/** One full-text search hit. */
export interface TextHit {
	file: string;
	/** 1-based line number. */
	line: number;
	/** The matching line, trimmed. */
	text: string;
}

/**
 * Scores a case-insensitive subsequence match of `query` in
 * `candidate`; higher is better, `undefined` means no match. Bonuses
 * reward consecutive characters, word starts (after `.`/`_`/`-` or a
 * camelCase hump) and early, tight matches — the fzf style.
 */
export function fuzzyScore(query: string, candidate: string): number | undefined {
	if (!query) return 0;
	const q = query.toLowerCase();
	const c = candidate.toLowerCase();
	let score = 0;
	let from = 0;
	let prev = -2;
	for (const char of q) {
		const idx = c.indexOf(char, from);
		if (idx < 0) return undefined;
		score += 1;
		if (idx === prev + 1) score += 3;
		const before = candidate[idx - 1];
		const isHump = before !== undefined
			&& before === before.toLowerCase()
			&& candidate[idx] !== c[idx];
		if (idx === 0 || before === '.' || before === '_' || before === '-' || isHump) score += 2;
		prev = idx;
		from = idx + 1;
	}
	// Prefer matches that end earlier in the candidate.
	return score - prev * 0.01;
}

/** Top fuzzy matches of `query` over the symbol list. */
export function searchSymbols(
	query: string,
	symbols: readonly SymbolEntry[],
	limit = 20,
): SymbolEntry[] {
	const scored: { entry: SymbolEntry; score: number }[] = [];
	for (const entry of symbols) {
		const score = fuzzyScore(query, entry.name);
		if (score !== undefined) scored.push({ entry, score });
	}
	scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
	return scored.slice(0, limit).map((s) => s.entry);
}

/** Case-insensitive substring search over all source lines. */
export function searchText(
	query: string,
	sources: Record<string, string>,
	limit = 200,
): TextHit[] {
	const hits: TextHit[] = [];
	if (!query) return hits;
	const q = query.toLowerCase();
	for (const file of Object.keys(sources).sort()) {
		const lines = sources[file]!.split('\n');
		for (let index = 0; index < lines.length; index++) {
			if (!lines[index]!.toLowerCase().includes(q)) continue;
			hits.push({ file, line: index + 1, text: lines[index]!.trim() });
			if (hits.length >= limit) return hits;
		}
	}
	return hits;
}
