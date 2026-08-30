/**
 * Corpus scanning: turns a directory path or glob pattern into a
 * `SourceCorpus` map of relative POSIX paths to file content.
 */

import { globSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { SourceCorpus } from '@hhhop/parser';

/** Result of one corpus scan. */
export interface ScanResult {
	/** Absolute base directory all relative paths are anchored to. */
	baseDir: string;
	/** Relative POSIX paths mapped to file content, `.hhhop` only. */
	corpus: SourceCorpus;
}

/** True when the argument contains glob metacharacters. */
export function isGlobPattern(arg: string): boolean {
	return /[*?[\]{}]/.test(arg);
}

/** Recursively collects absolute paths of `.hhhop` files under a directory. */
function walkDir(dir: string, out: string[]): void {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
		const full = join(dir, entry.name);
		if (entry.isDirectory()) walkDir(full, out);
		else if (entry.isFile() && entry.name.endsWith('.hhhop')) out.push(full);
	}
}

/** Converts a platform path to POSIX separators. */
function toPosix(path: string): string {
	return sep === '/' ? path : path.split(sep).join('/');
}

/**
 * Scans the target — a directory (recursive) or a glob pattern — and
 * reads every `.hhhop` file found. Relative keys are anchored at the
 * directory itself, or at the current working directory for globs.
 */
export function scanCorpus(target: string, cwd: string = process.cwd()): ScanResult {
	const absoluteTarget = isAbsolute(target) ? target : resolve(cwd, target);
	let baseDir: string;
	let files: string[];
	if (isGlobPattern(target)) {
		baseDir = cwd;
		files = globSync(target, { cwd })
			.map((p) => (isAbsolute(p) ? p : resolve(cwd, p)))
			.filter((p) => p.endsWith('.hhhop') && statSync(p).isFile());
	} else if (statSync(absoluteTarget).isDirectory()) {
		baseDir = absoluteTarget;
		files = [];
		walkDir(absoluteTarget, files);
	} else {
		baseDir = resolve(absoluteTarget, '..');
		files = [absoluteTarget];
	}
	const corpus = new Map<string, string>();
	for (const file of files.sort()) {
		corpus.set(toPosix(relative(baseDir, file)), readFileSync(file, 'utf8'));
	}
	return { baseDir, corpus };
}
