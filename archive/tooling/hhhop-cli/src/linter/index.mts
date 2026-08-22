/**
 * Linter — semantic rules of spec §18 (plus ideas from lab/hhhop/TODO.md) run over a
 * parsed `Specification`. Every rule is an object in `RULES`; add a rule = add an entry.
 */

import { DiagnosticSink } from '../diagnostics.mjs';
import type { Diagnostic, LintContext, LintOptions, LintRule, Specification } from '../types.mjs';
import { buildIndex } from './context.mjs';
import { throwsAndEmits, effectsAndPurity, callsAndSuper, deferredPropagation, apiRestrictions, stateMachines, listeners } from './rulesContracts.mjs';
import { duplicateDeclarations, undeclaredReferences } from './rulesDeclarations.mjs';
import { accessorsAndLifecycle, deprecatedReplacement, emptyLifecycleMembers, interfaceShape, nameCollisions, overrideHeaders, usesPresence } from './rulesMembers.mjs';

/** All rules, in the order they run. */
export const RULES: readonly LintRule[] = [
	duplicateDeclarations,
	undeclaredReferences,
	nameCollisions,
	accessorsAndLifecycle,
	emptyLifecycleMembers,
	overrideHeaders,
	interfaceShape,
	deprecatedReplacement,
	usesPresence,
	throwsAndEmits,
	effectsAndPurity,
	callsAndSuper,
	deferredPropagation,
	apiRestrictions,
	stateMachines,
	listeners,
];

/**
 * Runs the semantic rules over a specification.
 */
export class Linter {
	private readonly options: LintOptions;
	private readonly rules: readonly LintRule[];

	/**
	 * Creates a linter.
	 * @param options Lint options.
	 * @param rules Rules to run (defaults to all).
	 */
	public constructor(options: Partial<LintOptions> = {}, rules: readonly LintRule[] = RULES) {
		this.options = { strict: options.strict ?? false };
		this.rules = rules;
	}

	/**
	 * Lints a specification. Parser diagnostics are not repeated; only rule findings are returned.
	 * @param spec The parsed specification.
	 * @returns Sorted linter diagnostics.
	 */
	public lint(spec: Specification): Diagnostic[] {
		const sink = new DiagnosticSink();
		const context: LintContext = {
			spec,
			index: buildIndex(spec),
			options: this.options,
			report: diagnostic => sink.report(diagnostic),
		};
		for (const rule of this.rules) rule.run(context);
		return sink.drain();
	}
}
