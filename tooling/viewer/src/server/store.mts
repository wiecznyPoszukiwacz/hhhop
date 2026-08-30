/**
 * Corpus store: owns the current parse result for a watched target and
 * notifies listeners after every (re)parse. File-system changes are
 * debounced so editor save bursts collapse into one reparse.
 */

import { watch, type FSWatcher } from 'node:fs';

import { parseCorpus } from '@hhhop/parser';

import type { SnapshotMessage } from '../shared/protocol.mjs';
import { scanCorpus } from './scan.mjs';

/** Milliseconds of quiet time before a change triggers a reparse. */
const DEBOUNCE_MS = 150;

/** Owns the parsed state of one corpus target and its file watcher. */
export class CorpusStore {
	private generation = 0;
	private snapshot: SnapshotMessage | undefined;
	private watcher: FSWatcher | undefined;
	private debounceTimer: NodeJS.Timeout | undefined;
	private readonly listeners = new Set<(snapshot: SnapshotMessage) => void>();

	public constructor(
		/** Directory path or glob pattern to load `.hhhop` files from. */
		private readonly target: string,
		/** Base directory relative targets and globs resolve against. */
		private readonly cwd: string = process.cwd(),
	) {}

	/** The most recent snapshot; `undefined` before the first `load()`. */
	public get current(): SnapshotMessage | undefined {
		return this.snapshot;
	}

	/** Registers a listener called after every (re)parse. */
	public onSnapshot(listener: (snapshot: SnapshotMessage) => void): void {
		this.listeners.add(listener);
	}

	/** Scans, parses, stores and broadcasts a fresh snapshot. */
	public load(): SnapshotMessage {
		const { baseDir, corpus } = scanCorpus(this.target, this.cwd);
		this.generation += 1;
		this.snapshot = {
			type: 'snapshot',
			root: baseDir,
			files: [...corpus.keys()],
			sources: Object.fromEntries(corpus),
			result: parseCorpus(corpus),
			generation: this.generation,
		};
		for (const listener of this.listeners) listener(this.snapshot);
		return this.snapshot;
	}

	/**
	 * Starts watching the corpus base directory recursively; any change
	 * to a `.hhhop` file schedules a debounced reparse. Requires a prior
	 * `load()` so the base directory is known.
	 */
	public startWatching(): void {
		if (this.watcher || !this.snapshot) return;
		this.watcher = watch(this.snapshot.root, { recursive: true }, (_event, filename) => {
			if (filename && !filename.endsWith('.hhhop')) return;
			clearTimeout(this.debounceTimer);
			this.debounceTimer = setTimeout(() => {
				try {
					this.load();
				} catch (error) {
					console.error('reparse failed:', error);
				}
			}, DEBOUNCE_MS);
		});
	}

	/** Stops the watcher and cancels any pending reparse. */
	public stop(): void {
		this.watcher?.close();
		this.watcher = undefined;
		clearTimeout(this.debounceTimer);
	}
}
