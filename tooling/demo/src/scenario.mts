/**
 * Reading a scenario document: its shape, its step graph, and a replay
 * of every path through the graph. A document that passes plays without
 * an error whichever buttons are pressed.
 */

import { applyStep, DiffError, emptyPanes, GENERATED_ID_PREFIX } from './apply.mjs';
import { sideOf } from './sides.mjs';
import type { PaneState, Scenario, ScenarioFormat, ScenarioIssue } from './types.mjs';

/** Format tag this version of the engine reads. */
export const SCENARIO_FORMAT: ScenarioFormat = 'hhhop-demo/1';
/** Most states a scenario may have; a state is one path from the start step. */
export const MAX_STATES = 10000;

/** Thrown for a document that is not a valid scenario; carries every problem found. */
export class ScenarioError extends Error {
	/** The problems, in the order they were found. */
	public readonly issues: ScenarioIssue[];

	/** Builds the error from the list of problems; the message names the first one. */
	public constructor(issues: ScenarioIssue[]) {
		const first = issues[0];
		const more = issues.length > 1 ? ` (and ${issues.length - 1} more)` : '';
		super(first ? `invalid scenario: ${first.where || 'document'}: ${first.message}${more}` : 'invalid scenario');
		this.name = 'ScenarioError';
		this.issues = issues;
	}
}

/** Appends a problem to `issues`. */
function report(issues: ScenarioIssue[], code: string, where: string, message: string): void {
	issues.push({ code, message, where });
}

/** Tells whether `value` is a plain object. */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Tells whether `value` is a list of strings. */
function isStringList(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/** Reports `value` unless it is a non-empty string. */
function checkText(issues: ScenarioIssue[], value: unknown, where: string): void {
	if (typeof value !== 'string' || value === '') report(issues, 'invalid-field', where, 'must be a non-empty string');
}

/** Reports `value` unless it is absent or a list of strings. */
function checkOptionalList(issues: ScenarioIssue[], value: unknown, where: string): void {
	if (value !== undefined && !isStringList(value)) report(issues, 'invalid-field', where, 'must be a list of strings');
}

/** Reports `value` unless it is absent or the variants of a line: a group and at least one text. */
function checkVariants(issues: ScenarioIssue[], value: unknown, where: string): void {
	if (value === undefined) return;
	if (!isRecord(value) || typeof value['group'] !== 'string' || value['group'] === '' || !isStringList(value['texts']) || value['texts'].length === 0) {
		report(issues, 'invalid-field', where, 'must be an object with a non-empty "group" and a non-empty list "texts"');
	}
}

/** Checks one line of an `insert` operation. */
function checkNewLine(issues: ScenarioIssue[], line: unknown, where: string): void {
	if (typeof line === 'string') return;
	if (!isRecord(line)) {
		report(issues, 'invalid-field', where, 'must be a string or an object with "text"');
		return;
	}
	if (typeof line['text'] !== 'string') report(issues, 'invalid-field', `${where}.text`, 'must be a string');
	const id = line['id'];
	if (id !== undefined) {
		checkText(issues, id, `${where}.id`);
		if (typeof id === 'string' && id.startsWith(GENERATED_ID_PREFIX)) {
			report(issues, 'invalid-field', `${where}.id`, `must not start with "${GENERATED_ID_PREFIX}": such ids are generated for lines without one`);
		}
	}
	checkOptionalList(issues, line['marks'], `${where}.marks`);
	checkOptionalList(issues, line['from'], `${where}.from`);
	checkVariants(issues, line['variants'], `${where}.variants`);
}

/** Checks an `insert` operation. */
function checkInsert(issues: ScenarioIssue[], op: Record<string, unknown>, where: string): void {
	const anchors = ['after', 'before'].filter((key) => op[key] !== undefined);
	if (anchors.length !== 1) report(issues, 'invalid-field', where, 'an insert needs exactly one of "after" and "before"');
	for (const key of anchors) {
		if (op[key] !== null) checkText(issues, op[key], `${where}.${key}`);
	}
	const lines = op['lines'];
	if (!Array.isArray(lines) || lines.length === 0) report(issues, 'invalid-field', `${where}.lines`, 'must be a non-empty list');
	else lines.forEach((line, index) => checkNewLine(issues, line, `${where}.lines[${index}]`));
}

/** Checks a `set` operation. */
function checkSet(issues: ScenarioIssue[], op: Record<string, unknown>, where: string): void {
	checkText(issues, op['line'], `${where}.line`);
	if (op['text'] !== undefined && typeof op['text'] !== 'string') report(issues, 'invalid-field', `${where}.text`, 'must be a string');
	const replace = op['replace'];
	if (replace !== undefined) {
		if (!isRecord(replace) || typeof replace['find'] !== 'string' || replace['find'] === '' || typeof replace['with'] !== 'string') {
			report(issues, 'invalid-field', `${where}.replace`, 'must be an object with a non-empty "find" and a "with"');
		}
		if (op['text'] !== undefined) report(issues, 'invalid-field', where, '"text" and "replace" exclude each other');
	}
	checkOptionalList(issues, op['marks'], `${where}.marks`);
	checkOptionalList(issues, op['from'], `${where}.from`);
	if (op['variants'] !== null) checkVariants(issues, op['variants'], `${where}.variants`);
	if (['text', 'replace', 'marks', 'from', 'variants'].every((key) => op[key] === undefined)) {
		report(issues, 'invalid-field', where, 'a set must give "text", "replace", "marks", "from" or "variants"');
	}
}

/** Checks one operation of a diff. */
function checkOp(issues: ScenarioIssue[], op: unknown, where: string): void {
	if (!isRecord(op)) {
		report(issues, 'invalid-field', where, 'must be an object');
		return;
	}
	if (op['note'] !== undefined) checkText(issues, op['note'], `${where}.note`);
	if (op['op'] === 'insert') checkInsert(issues, op, where);
	else if (op['op'] === 'set') checkSet(issues, op, where);
	else if (op['op'] === 'remove') {
		const lines = op['lines'];
		if (!isStringList(lines) || lines.length === 0) report(issues, 'invalid-field', `${where}.lines`, 'must be a non-empty list of line ids');
	} else report(issues, 'invalid-field', `${where}.op`, 'must be "insert", "remove" or "set"');
}

/** Checks one step; `paneIds` are the panes the scenario declares. */
function checkStep(issues: ScenarioIssue[], step: unknown, where: string, paneIds: ReadonlySet<string>): void {
	if (!isRecord(step)) {
		report(issues, 'invalid-field', where, 'must be an object');
		return;
	}
	checkText(issues, step['name'], `${where}.name`);
	if (typeof step['description'] !== 'string') report(issues, 'invalid-field', `${where}.description`, 'must be a string');
	if (step['presentation'] !== undefined && !isRecord(step['presentation'])) report(issues, 'invalid-field', `${where}.presentation`, 'must be an object');
	const diffs = step['diffs'];
	if (!isRecord(diffs)) report(issues, 'invalid-field', `${where}.diffs`, 'must be an object keyed by pane id');
	else {
		for (const [paneId, ops] of Object.entries(diffs)) {
			if (!paneIds.has(paneId)) report(issues, 'unknown-pane', `${where}.diffs.${paneId}`, `there is no pane "${paneId}"`);
			if (!Array.isArray(ops)) report(issues, 'invalid-field', `${where}.diffs.${paneId}`, 'must be a list of operations');
			else ops.forEach((op, index) => checkOp(issues, op, `${where}.diffs.${paneId}[${index}]`));
		}
	}
	if (!isStringList(step['next'])) report(issues, 'invalid-field', `${where}.next`, 'must be a list of step ids');
}

/** Checks the shape of the whole document: every field present and of the right kind. */
function checkShape(issues: ScenarioIssue[], value: unknown): void {
	if (!isRecord(value)) {
		report(issues, 'invalid-field', '', 'a scenario must be an object');
		return;
	}
	if (value['format'] !== SCENARIO_FORMAT) report(issues, 'unsupported-format', 'format', `must be "${SCENARIO_FORMAT}"`);
	for (const key of ['id', 'title', 'start']) checkText(issues, value[key], key);
	const paneIds = new Set<string>();
	const panes = value['panes'];
	if (!Array.isArray(panes) || panes.length === 0) report(issues, 'invalid-field', 'panes', 'must be a non-empty list');
	else {
		let derivedSeen = false;
		panes.forEach((pane: unknown, index) => {
			const where = `panes[${index}]`;
			if (!isRecord(pane)) {
				report(issues, 'invalid-field', where, 'must be an object');
				return;
			}
			for (const key of ['id', 'title', 'language']) checkText(issues, pane[key], `${where}.${key}`);
			const side = pane['side'];
			if (side !== undefined && side !== 'source' && side !== 'derived') report(issues, 'invalid-field', `${where}.side`, 'must be "source" or "derived"');
			else if (sideOf({ side }, index) === 'derived') derivedSeen = true;
			else if (derivedSeen) report(issues, 'misplaced-pane', `${where}.side`, 'a source pane must not stand behind a derived one');
			const id = pane['id'];
			if (typeof id !== 'string') return;
			if (paneIds.has(id)) report(issues, 'duplicate-pane', `${where}.id`, `the pane "${id}" is declared twice`);
			paneIds.add(id);
		});
	}
	const marks = value['marks'];
	if (marks !== undefined) {
		if (!isRecord(marks)) report(issues, 'invalid-field', 'marks', 'must be an object keyed by mark');
		else {
			for (const [mark, spec] of Object.entries(marks)) {
				if (!isRecord(spec)) report(issues, 'invalid-field', `marks.${mark}`, 'must be an object with "label"');
				else checkText(issues, spec['label'], `marks.${mark}.label`);
			}
		}
	}
	const steps = value['steps'];
	if (!isRecord(steps) || Object.keys(steps).length === 0) report(issues, 'invalid-field', 'steps', 'must be a non-empty object keyed by step id');
	else {
		for (const [stepId, step] of Object.entries(steps)) checkStep(issues, step, `steps.${stepId}`, paneIds);
	}
}

/** Checks the step graph: every reference names a step, there is no cycle, every step can be reached. */
function checkGraph(issues: ScenarioIssue[], scenario: Scenario): void {
	const { steps } = scenario;
	if (!Object.hasOwn(steps, scenario.start)) report(issues, 'unknown-step', 'start', `there is no step "${scenario.start}"`);
	for (const [stepId, step] of Object.entries(steps)) {
		step.next.forEach((target, index) => {
			if (!Object.hasOwn(steps, target)) report(issues, 'unknown-step', `steps.${stepId}.next[${index}]`, `there is no step "${target}"`);
		});
	}
	if (issues.length > 0) return;

	const finished = new Set<string>();
	const open: string[] = [];
	/** Walks the steps below `stepId`; reports the first cycle and returns true when there is one. */
	const findCycle = (stepId: string): boolean => {
		if (finished.has(stepId)) return false;
		const at = open.indexOf(stepId);
		if (at !== -1) {
			report(issues, 'cycle', `steps.${stepId}`, `the steps form a cycle: ${[...open.slice(at), stepId].join(' -> ')}`);
			return true;
		}
		open.push(stepId);
		const found = (steps[stepId]?.next ?? []).some((target) => findCycle(target));
		open.pop();
		finished.add(stepId);
		return found;
	};
	if (Object.keys(steps).some((stepId) => findCycle(stepId))) return;

	const reached = new Set<string>();
	/** Marks `stepId` and every step below it as reachable. */
	const reach = (stepId: string): void => {
		if (reached.has(stepId)) return;
		reached.add(stepId);
		(steps[stepId]?.next ?? []).forEach((target) => reach(target));
	};
	reach(scenario.start);
	for (const stepId of Object.keys(steps)) {
		if (!reached.has(stepId)) report(issues, 'unreachable-step', `steps.${stepId}`, 'no path from the start step leads to this step');
	}
}

/**
 * Replays every path from the start step and reports each diff that
 * does not apply, with the path it fails on. The same problem on
 * several paths is reported once.
 */
function checkPaths(issues: ScenarioIssue[], scenario: Scenario): void {
	const reported = new Set<string>();
	let states = 0;
	/** Applies `stepId` on top of `panes` and goes on to the steps after it; returns false once the state limit is hit. */
	const visit = (stepId: string, panes: PaneState[], path: string[]): boolean => {
		states += 1;
		if (states > MAX_STATES) {
			report(issues, 'too-many-states', 'steps', `the scenario has more than ${MAX_STATES} paths; it was not checked completely`);
			return false;
		}
		let after: PaneState[];
		try {
			after = applyStep(scenario, panes, stepId);
		} catch (error) {
			if (!(error instanceof DiffError)) throw error;
			const key = `${error.issue.code}\n${error.issue.where}\n${error.issue.message}`;
			if (!reported.has(key)) issues.push({ ...error.issue, path });
			reported.add(key);
			return true;
		}
		return (scenario.steps[stepId]?.next ?? []).every((target) => visit(target, after, [...path, target]));
	};
	visit(scenario.start, emptyPanes(scenario), [scenario.start]);
}

/** Returns every problem of `value` as a scenario document; an empty list means it is valid. */
export function validateScenario(value: unknown): ScenarioIssue[] {
	const issues: ScenarioIssue[] = [];
	checkShape(issues, value);
	if (issues.length > 0) return issues;
	const scenario = value as Scenario;
	checkGraph(issues, scenario);
	if (issues.length > 0) return issues;
	checkPaths(issues, scenario);
	return issues;
}

/** Returns `value` as a scenario. Throws `ScenarioError` with every problem found when it is not a valid one. */
export function parseScenario(value: unknown): Scenario {
	const issues = validateScenario(value);
	if (issues.length > 0) throw new ScenarioError(issues);
	return value as Scenario;
}
