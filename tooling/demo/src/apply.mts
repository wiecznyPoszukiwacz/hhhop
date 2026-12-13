/**
 * Applying diffs: the content of the panes after a step, computed from
 * the content before it. Nothing here touches the DOM.
 *
 * Lines are never modified in place: a changed line is a new object, so
 * states can share the lines they have in common.
 */

import type { InsertOp, Line, LineVariants, NewLine, PaneState, PartialStep, PartRef, RemoveOp, Scenario, ScenarioIssue, SetOp } from './types.mjs';

/** Prefix of the ids generated for lines inserted without one; an id written in a scenario must not start with it. */
export const GENERATED_ID_PREFIX = '~';

/** Thrown when a step does not fit the content it is applied to. */
export class DiffError extends Error {
	/** The problem, in the form the scenario validation reports. */
	public readonly issue: ScenarioIssue;

	/** Builds the error for a problem with code `code` at the place `where` of the document. */
	public constructor(code: string, where: string, message: string) {
		super(`${where}: ${message}`);
		this.name = 'DiffError';
		this.issue = { code, message, where };
	}
}

/** Returns the field `variants` of a line that has `variants`, as a copy, and nothing for a line that has none. */
function variantsField(variants: LineVariants | null | undefined): { variants?: LineVariants } {
	return variants ? { variants: { group: variants.group, texts: [...variants.texts] } } : {};
}

/** What one application of a step works on: the step, the panes being built and the ids they hold. */
class Application {
	/** Id of the step being applied. */
	private readonly stepId: string;
	/** The panes being built. */
	private readonly panes: PaneState[];
	/** Ids of all lines the panes hold at the moment. */
	private readonly ids: Set<string>;
	/** The pane the current operation belongs to. */
	private pane: PaneState;
	/** Place of the current operation in the document. */
	private where = '';
	/** Number of ids generated so far for the current pane. */
	private generated = 0;
	/** How many operations with a note the step has, among those met so far. */
	private notes = 0;
	/** The note of the last part applied, and where it stands. */
	private noted: Pick<PartRef, 'note' | 'pane' | 'after'> | undefined;

	/** Starts from copies of `panes`, with the records of the previous step cleared. */
	public constructor(stepId: string, panes: readonly PaneState[]) {
		this.stepId = stepId;
		this.panes = panes.map((pane) => ({ id: pane.id, lines: [...pane.lines], inserted: [], changed: [], removed: [] }));
		this.ids = new Set(this.panes.flatMap((pane) => pane.lines.map((line) => line.id)));
		this.pane = this.panes[0] ?? { id: '', lines: [], inserted: [], changed: [], removed: [] };
	}

	/**
	 * Applies the step's diffs pane by pane, up to the part `parts`,
	 * and returns the new panes with the last part applied. The origins
	 * are checked once the step is applied whole.
	 */
	public run(scenario: Scenario, parts: number): PartialStep {
		const step = scenario.steps[this.stepId];
		if (!step || !Object.hasOwn(scenario.steps, this.stepId)) {
			throw new DiffError('unknown-step', `steps.${this.stepId}`, `there is no step "${this.stepId}"`);
		}
		for (const pane of this.panes) {
			this.pane = pane;
			this.generated = 0;
			const ops = Object.hasOwn(step.diffs, pane.id) ? step.diffs[pane.id] ?? [] : [];
			ops.forEach((op, index) => {
				if (op.note !== undefined) this.notes += 1;
				// An operation of a later part is only counted.
				if (Math.max(this.notes, 1) > parts) return;
				this.where = `steps.${this.stepId}.diffs.${pane.id}[${index}]`;
				const after = op.op === 'insert' ? this.insert(op) : op.op === 'remove' ? this.remove(op) : this.set(op);
				if (op.note !== undefined) this.noted = { note: op.note, pane: pane.id, after };
			});
		}
		if (Math.max(this.notes, 1) <= parts) {
			this.checkOrigins();
			this.checkVariants();
		}
		return { panes: this.panes, part: this.noted ? { number: Math.min(parts, this.notes), count: this.notes, ...this.noted } : undefined };
	}

	/** Returns the position of the line `id` in the current pane. */
	private indexOf(id: string): number {
		const index = this.pane.lines.findIndex((line) => line.id === id);
		if (index === -1) throw new DiffError('unknown-line', this.where, `the pane "${this.pane.id}" has no line "${id}"`);
		return index;
	}

	/** Turns a line of an `insert` into a line of the pane, generating an id when it has none. */
	private toLine(line: NewLine): Line {
		const spec = typeof line === 'string' ? { text: line } : line;
		const id = spec.id ?? `${GENERATED_ID_PREFIX}${this.stepId}/${this.pane.id}/${this.generated++}`;
		if (this.ids.has(id)) throw new DiffError('duplicate-line', this.where, `a line "${id}" already exists`);
		this.ids.add(id);
		return { id, text: spec.text, marks: [...(spec.marks ?? [])], from: [...(spec.from ?? [])], ...variantsField(spec.variants) };
	}

	/** Applies an `insert` and returns the id of the line a note about it stands under: the last line inserted. */
	private insert(op: InsertOp): string | null {
		let index: number;
		if (op.before !== undefined) index = op.before === null ? this.pane.lines.length : this.indexOf(op.before);
		else index = op.after === null || op.after === undefined ? 0 : this.indexOf(op.after) + 1;
		const lines = op.lines.map((line) => this.toLine(line));
		this.pane.lines.splice(index, 0, ...lines);
		this.pane.inserted.push(...lines.map((line) => line.id));
		return lines[lines.length - 1]?.id ?? null;
	}

	/**
	 * Applies a `remove` and returns the id of the line a note about it
	 * stands under: the nearest line above the first one listed that
	 * stays, or `null` when there is none. A line this step inserted
	 * itself leaves no record.
	 */
	private remove(op: RemoveOp): string | null {
		const [first] = op.lines;
		let above = first === undefined ? -1 : this.indexOf(first) - 1;
		while (above >= 0 && op.lines.includes(this.pane.lines[above]?.id ?? '')) above--;
		const after = this.pane.lines[above]?.id ?? null;
		for (const id of op.lines) {
			const index = this.indexOf(id);
			// A note that stood under the line moves up to the line above it.
			if (this.noted?.pane === this.pane.id && this.noted.after === id) this.noted.after = this.pane.lines[index - 1]?.id ?? null;
			const [line] = this.pane.lines.splice(index, 1);
			this.ids.delete(id);
			this.pane.changed = this.pane.changed.filter((changed) => changed !== id);
			if (this.pane.inserted.includes(id)) this.pane.inserted = this.pane.inserted.filter((inserted) => inserted !== id);
			else if (line) this.pane.removed.push(line);
		}
		return after;
	}

	/** Applies a `set` and returns the id of the line a note about it stands under: the line itself. A line this step inserted itself stays recorded as inserted only. */
	private set(op: SetOp): string | null {
		const index = this.indexOf(op.line);
		const line = this.pane.lines[index];
		if (!line) return op.line;
		let text = op.text ?? line.text;
		if (op.replace) {
			const { find } = op.replace;
			const at = line.text.indexOf(find);
			if (at === -1) throw new DiffError('fragment-missing', this.where, `the line "${op.line}" does not contain "${find}"`);
			if (line.text.indexOf(find, at + 1) !== -1) throw new DiffError('fragment-ambiguous', this.where, `the line "${op.line}" contains "${find}" more than once`);
			text = line.text.slice(0, at) + op.replace.with + line.text.slice(at + find.length);
		}
		// A new content leaves the old variants without a meaning, so they go unless the set gives new ones.
		const retexted = op.text !== undefined || op.replace !== undefined;
		const variants = op.variants !== undefined ? op.variants : retexted ? null : line.variants;
		this.pane.lines[index] = { id: line.id, text, marks: op.marks ? [...op.marks] : line.marks, from: op.from ? [...op.from] : line.from, ...variantsField(variants) };
		if (!this.pane.inserted.includes(line.id) && !this.pane.changed.includes(line.id)) this.pane.changed.push(line.id);
		return op.line;
	}

	/** Checks that every origin named by a line is a line some pane holds after the step. */
	private checkOrigins(): void {
		for (const pane of this.panes) {
			for (const line of pane.lines) {
				const missing = line.from.find((id) => !this.ids.has(id));
				if (missing !== undefined) {
					throw new DiffError('dangling-origin', `steps.${this.stepId}`, `after this step the line "${line.text.trim()}" of the pane "${pane.id}" names the origin "${missing}", which no pane holds`);
				}
			}
		}
	}

	/** Checks that the lines of every group of variants have the same number of texts after the step. */
	private checkVariants(): void {
		const sizes = new Map<string, number>();
		for (const pane of this.panes) {
			for (const line of pane.lines) {
				if (!line.variants) continue;
				const { group, texts } = line.variants;
				const size = sizes.get(group) ?? texts.length;
				if (size !== texts.length) {
					throw new DiffError('uneven-variants', `steps.${this.stepId}`, `after this step the line "${line.text.trim()}" of the pane "${pane.id}" has ${texts.length} variants in the group "${group}", where another line has ${size}`);
				}
				sizes.set(group, size);
			}
		}
	}
}

/** Returns the panes of a scenario before any step: all empty. */
export function emptyPanes(scenario: Scenario): PaneState[] {
	return scenario.panes.map((pane) => ({ id: pane.id, lines: [], inserted: [], changed: [], removed: [] }));
}

/**
 * Applies the diffs of the step `stepId` to `panes` and returns the new
 * panes; the given ones are left as they were. The scenario must be
 * well-formed (`validateScenario` checks that). Throws `DiffError` when
 * an operation does not fit the content.
 */
export function applyStep(scenario: Scenario, panes: readonly PaneState[], stepId: string): PaneState[] {
	return new Application(stepId, panes).run(scenario, Infinity).panes;
}

/**
 * Applies the first `parts` parts of the step `stepId` to `panes`, as a
 * tutorial takes it (see `DiffOp`), and returns the new panes with the
 * last part applied. The panes record what all the parts applied did.
 * With `parts` at or over the number of parts the step has, the step
 * is applied whole. Until then a line may name an origin that is
 * already gone or still to come.
 */
export function applyParts(scenario: Scenario, panes: readonly PaneState[], stepId: string, parts: number): PartialStep {
	return new Application(stepId, panes).run(scenario, Math.max(parts, 1));
}

/** Returns the panes after the steps of `path` are applied in order to empty panes. */
export function replay(scenario: Scenario, path: readonly string[]): PaneState[] {
	return path.reduce((panes, stepId) => applyStep(scenario, panes, stepId), emptyPanes(scenario));
}
