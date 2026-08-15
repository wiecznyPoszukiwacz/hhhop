/**
 * SpecLoader — all .hhhop files in a directory and its subdirectories, read together
 * (`lab/hhhop/parser.hhhop`, class SpecLoader; spec §2).
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { spanAt } from './diagnostics.mjs';
import { Parser, type ParserOptions } from './parser.mjs';
import type { Document, FilePath, Specification } from './types.mjs';

/** Thrown when the root path does not exist or cannot be listed. */
export class UnreadableRootError extends Error {
	/**
	 * Creates the error.
	 * @param root The offending path.
	 * @param cause The underlying error.
	 */
	public constructor(root: string, cause: unknown) {
		super(`Cannot read specification root \`${root}\`: ${cause instanceof Error ? cause.message : String(cause)}`);
		this.name = 'UnreadableRootError';
	}
}

/**
 * Loads a whole specification from the file system.
 */
export class SpecLoader {
	private readonly parser: Parser;

	/**
	 * Creates the loader.
	 * @param options Parser options forwarded to every file.
	 */
	public constructor(options: ParserOptions = {}) {
		this.parser = new Parser(options);
	}

	/**
	 * Loads every `.hhhop` file under `root` (a directory) — or the single file when `root`
	 * points at a file — in deterministic (lexicographic relative path) order.
	 * @param root Directory or file path.
	 * @returns The specification with per-file documents and merged diagnostics.
	 * @throws {UnreadableRootError} When `root` cannot be read.
	 */
	public async load(root: FilePath): Promise<Specification> {
		const absoluteRoot = resolve(root);
		let paths: string[];
		try {
			const info = await stat(absoluteRoot);
			paths = info.isDirectory() ? await this.listFiles(absoluteRoot) : [absoluteRoot];
		} catch (error) {
			throw new UnreadableRootError(root, error);
		}
		paths.sort((a, b) => {
			const left = relative(absoluteRoot, a);
			const right = relative(absoluteRoot, b);
			return left < right ? -1 : left > right ? 1 : 0;
		});
		const documents: Document[] = [];
		for (const path of paths) {
			documents.push(await this.loadOne(path));
		}
		return {
			root: absoluteRoot,
			documents,
			diagnostics: documents.flatMap(document => document.diagnostics),
		};
	}

	/**
	 * Parses source text that is already in memory (used by tests and by `hhhop check -`).
	 * @param source The text.
	 * @param file Path used in spans.
	 * @returns A single-document specification.
	 */
	public loadSource(source: string, file: FilePath): Specification {
		const document = this.parser.parseDocument(source, file);
		return { root: file, documents: [document], diagnostics: [...document.diagnostics] };
	}

	/**
	 * Reads and parses one file; an unreadable file yields an empty document with one diagnostic.
	 * @param path Absolute path.
	 * @returns The document.
	 */
	private async loadOne(path: string): Promise<Document> {
		let source: string;
		try {
			source = await readFile(path, 'utf8');
		} catch (error) {
			return {
				file: path,
				referenceLang: 'TypeScript',
				declarations: [],
				lines: [],
				diagnostics: [{
					severity: 'error',
					code: 'unreadableFile',
					message: `Cannot read file: ${error instanceof Error ? error.message : String(error)}`,
					span: spanAt(path, 1, 1),
				}],
			};
		}
		return this.parser.parseDocument(source, path);
	}

	/**
	 * Lists `.hhhop` files recursively; symbolic links are not followed.
	 * @param directory Absolute directory path.
	 * @returns Absolute file paths in listing order.
	 */
	private async listFiles(directory: string): Promise<string[]> {
		const entries = await readdir(directory, { withFileTypes: true });
		const files: string[] = [];
		for (const entry of entries) {
			const full = join(directory, entry.name);
			if (entry.isDirectory()) {
				if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
				files.push(...(await this.listFiles(full)));
			} else if (entry.isFile() && entry.name.endsWith('.hhhop')) {
				files.push(full);
			}
		}
		return files;
	}
}
