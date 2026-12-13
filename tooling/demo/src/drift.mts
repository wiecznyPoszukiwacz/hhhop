/**
 * The drift of lines that nothing settles: which content a line with
 * variants shows, and which group of them turns next. Nothing here
 * touches the DOM.
 */

import type { DriftTurn, Line, PaneState } from './types.mjs';

/** Shortest time between two turns, in milliseconds, at the usual pace. */
export const MIN_DRIFT_PAUSE = 2500;
/** Longest time between two turns, in milliseconds, at the usual pace. */
export const MAX_DRIFT_PAUSE = 6000;

/**
 * Returns the content `line` shows at `position` of its group: its own
 * at 0, its variant of that number, counted from 1, anywhere else. A
 * line without variants, and a position the line has no variant for,
 * give the line's own content.
 */
export function driftedText(line: Line, position: number): string {
	return line.variants?.texts[position - 1] ?? line.text;
}

/** Returns, for every group of variants the lines of `panes` name, how many variants its lines have. */
export function driftGroups(panes: readonly PaneState[]): Map<string, number> {
	const groups = new Map<string, number>();
	for (const pane of panes) {
		for (const line of pane.lines) {
			if (line.variants) groups.set(line.variants.group, line.variants.texts.length);
		}
	}
	return groups;
}

/**
 * Picks the next turn: one of `groups` (see `driftGroups`) and a
 * position for it other than the one `positions` has for the group,
 * where a group without an entry is at 0. `random` gives numbers from
 * 0 up to 1. Without a group there is no turn.
 */
export function nextTurn(groups: ReadonlyMap<string, number>, positions: ReadonlyMap<string, number>, random: () => number): DriftTurn | undefined {
	const names = [...groups.keys()];
	const group = names[Math.min(Math.floor(random() * names.length), names.length - 1)];
	if (group === undefined) return undefined;
	const size = groups.get(group) ?? 0;
	const current = Math.min(positions.get(group) ?? 0, size);
	// One of the `size` positions other than the current one.
	const step = 1 + Math.min(Math.floor(random() * size), size - 1);
	return { group, position: (current + step) % (size + 1) };
}

/** Returns how long to wait for the next turn, in milliseconds at the usual pace. */
export function driftPause(random: () => number): number {
	return MIN_DRIFT_PAUSE + random() * (MAX_DRIFT_PAUSE - MIN_DRIFT_PAUSE);
}
