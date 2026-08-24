/**
 * Corpus discovery and loading.
 *
 * The corpus of an edited file is found by walking parent directories
 * upward until one contains `main.hhhop`; that directory is the corpus
 * root and every `.hhhop` file below it (recursively) belongs to the
 * corpus (spec §2 whole-directory model). When no ancestor carries a
 * `main.hhhop`, the file's own directory is the root. Open editor
 * buffers overlay disk content.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';

import type { SourceCorpus } from '@hhhop/parser';
import type { CorpusIdentity } from './types.mjs';

/** Directory names never scanned for corpus membership. */
const SKIPPED_DIRS = new Set(['node_modules', 'dist', '.git']);

/**
 * Finds the corpus root for an absolute `.hhhop` file path: the nearest
 * ancestor directory containing `main.hhhop`, or the file's directory.
 */
export function findCorpusRoot(fileAbsPath: string): string {
	const startDir = path.dirname(fileAbsPath);
	let dir = startDir;
	for (;;) {
		if (existsSync(path.join(dir, 'main.hhhop'))) return dir;
		const parent = path.dirname(dir);
		if (parent === dir) return startDir;
		dir = parent;
	}
}

/**
 * Lists all `.hhhop` files under a root directory, as relative POSIX
 * paths sorted lexicographically. Hidden and build directories are
 * skipped.
 */
export function listCorpusFiles(rootDir: string): string[] {
	const found: string[] = [];
	const walk = (dir: string, rel: string): void => {
		let entries;
		try {
			entries = readdirSync(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const entry of entries) {
			if (entry.name.startsWith('.') || SKIPPED_DIRS.has(entry.name)) continue;
			const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
			if (entry.isDirectory()) walk(path.join(dir, entry.name), childRel);
			else if (entry.isFile() && entry.name.endsWith('.hhhop')) found.push(childRel);
		}
	};
	walk(rootDir, '');
	return found.sort();
}

/**
 * Resolves the corpus identity (root plus member files) of one file.
 */
export function identifyCorpus(fileAbsPath: string): CorpusIdentity {
	const rootDir = findCorpusRoot(fileAbsPath);
	return { rootDir, files: listCorpusFiles(rootDir) };
}

/**
 * Loads corpus content: disk files under the root, overlaid with open
 * buffer contents keyed by absolute path. Buffer entries for `.hhhop`
 * files under the root are included even when missing on disk.
 */
export function loadCorpus(
	identity: CorpusIdentity,
	overlays: ReadonlyMap<string, string>,
): SourceCorpus {
	const corpus = new Map<string, string>();
	for (const rel of identity.files) {
		try {
			corpus.set(rel, readFileSync(path.join(identity.rootDir, rel), 'utf8'));
		} catch {
			// A file vanished between listing and reading; skip it.
		}
	}
	for (const [absPath, content] of overlays) {
		const rel = relativeCorpusPath(identity.rootDir, absPath);
		if (rel !== undefined) corpus.set(rel, content);
	}
	return corpus;
}

/**
 * Maps an absolute `.hhhop` path to its corpus-relative POSIX path, or
 * `undefined` when the file lies outside the corpus root.
 */
export function relativeCorpusPath(rootDir: string, absPath: string): string | undefined {
	if (!absPath.endsWith('.hhhop')) return undefined;
	const rel = path.relative(rootDir, absPath);
	if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) return undefined;
	return rel.split(path.sep).join('/');
}
