/**
 * Linter rules about contract sections and step bodies: throws/emits bookkeeping (§12.7),
 * effects vs purity (§12.3), dependencies in calls (§8.2), super (§15.2), deferred
 * propagation (§14), api restrictions (§8.1), state machines (§16) and listeners (§17).
 */

import { COMPONENT_KINDS, type Declaration, type LintContext, type LintRule, type Member, type StepLine, type TypeNode } from '../types.mjs';
import {
	actionPhrase,
	allMembers,
	componentSectionsOf,
	findMethod,
	memberLabel,
	PRIMITIVE_TYPES,
	sectionsOf,
	walkSteps,
} from './context.mjs';

/**
 * Iterates over every component declaration.
 * @param context Lint context.
 * @returns Components in file order.
 */
function components(context: LintContext): Declaration[] {
	return context.index.all.filter(declaration => COMPONENT_KINDS.has(declaration.kind));
}

/**
 * Collects the names of a name-list section kind across all sections of a member.
 * @param member The member.
 * @param kind throws or emits.
 * @returns The set of names.
 */
function declaredNames(member: Member, kind: 'throws' | 'emits'): Set<string> {
	const names = new Set<string>();
	for (const section of sectionsOf(member, kind)) for (const name of section.names) names.add(name);
	return names;
}

/**
 * Walks every step line of every section of a member, including formal phrases hidden in
 * `-> action` texts, and calls `visit` with a normalised (kind, target, method).
 * @param member The member.
 * @param visit Callback.
 */
function eachPhrase(member: Member, visit: (phrase: { kind: string; target: string; method?: string; line: StepLine }) => void): void {
	for (const section of member.sections) {
		walkSteps(section.lines, line => {
			if (line.kind !== 'prose' && line.kind !== 'fence' && line.kind !== 'if' && line.kind !== 'else') {
				const phrase: { kind: string; target: string; method?: string; line: StepLine } = { kind: line.kind, target: line.target ?? '', line };
				if (line.method !== undefined) phrase.method = line.method;
				if (line.kind === 'transition') phrase.target = line.stateName ?? '';
				visit(phrase);
			}
			const action = actionPhrase(line.action);
			if (action !== null) {
				const phrase: { kind: string; target: string; method?: string; line: StepLine } = { kind: action.kind, target: action.target, line };
				if (action.method !== undefined) phrase.method = action.method;
				visit(phrase);
			}
		});
	}
}

/** Every `throw X` needs `X` in throws:, every `emit E` needs `E` in emits: (§12.7). */
export const throwsAndEmits: LintRule = {
	name: 'throwsAndEmits',
	section: '§12.7',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			for (const member of allMembers(declaration)) {
				const throws = declaredNames(member, 'throws');
				const emits = declaredNames(member, 'emits');
				eachPhrase(member, phrase => {
					if (phrase.kind === 'throw' && !throws.has(phrase.target)) {
						context.report({ severity: 'error', code: 'throwNotDeclared', message: `\`throw ${phrase.target}\` in ${memberLabel(member)} of ${declaration.name} is not listed in its throws: section (§12.7).`, span: phrase.line.span });
					}
					if (phrase.kind === 'emit' && !emits.has(phrase.target)) {
						context.report({ severity: 'error', code: 'emitNotDeclared', message: `\`emit ${phrase.target}\` in ${memberLabel(member)} of ${declaration.name} is not listed in its emits: section (§12.7).`, span: phrase.line.span });
					}
				});
			}
		}
	},
};

/** `effects:` and `guarantees purity` exclude each other; an operation should have one of them (§12.3). */
export const effectsAndPurity: LintRule = {
	name: 'effectsAndPurity',
	section: '§12.3',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			for (const member of allMembers(declaration)) {
				const kind = member.header.kind;
				if (kind !== 'op' && kind !== 'fn' && kind !== 'hlpr' && kind !== 'when' && kind !== 'get' && kind !== 'set') continue;
				const effects = sectionsOf(member, 'effects');
				const purity = sectionsOf(member, 'guarantees').filter(section => section.named === 'purity');
				if (effects.length > 0 && purity.length > 0) {
					context.report({ severity: 'error', code: 'effectsWithPurity', message: `${memberLabel(member)} of ${declaration.name} declares both effects: and guarantees purity (§12.3).`, span: (effects[0] as typeof effects[number]).span });
					continue;
				}
				if (member.header.isOverride || declaration.kind === 'interface') continue;
				if (effects.length === 0 && purity.length === 0) {
					context.report({ severity: 'warning', code: 'missingEffectsOrPurity', message: `${memberLabel(member)} of ${declaration.name} declares neither effects: nor guarantees purity (§12.3).`, span: member.header.span });
				}
			}
		}
	},
};

/** `call dependency.method()` requires `dependency` in uses:; super rules of §15.2. */
export const callsAndSuper: LintRule = {
	name: 'callsAndSuper',
	section: '§8.2, §15.2',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const uses = new Set<string>();
			for (const section of componentSectionsOf(declaration, 'uses')) for (const name of section.names) uses.add(name);
			const overridden = new Set(declaration.members.filter(member => member.header.isOverride).map(member => member.header.name ?? ''));
			for (const member of allMembers(declaration)) {
				eachPhrase(member, phrase => {
					if (phrase.kind === 'call') {
						const target = phrase.target;
						if (target === '' || target === 'self' || target === 'super') return;
						if (!uses.has(target)) {
							context.report({ severity: 'error', code: 'callWithoutUses', message: `\`call ${target}.${phrase.method ?? ''}()\` in ${memberLabel(member)} of ${declaration.name}: \`${target}\` is not listed in uses: (§8.2).`, span: phrase.line.span });
						}
						return;
					}
					if (phrase.kind === 'superMethod') {
						const method = phrase.method ?? '';
						if (!overridden.has(method)) {
							context.report({ severity: 'error', code: 'superMethodNotOverridden', message: `\`super.${method}()\` in ${memberLabel(member)} of ${declaration.name}: \`${method}\` is not overridden here — call self.${method}() instead (§15.2).`, span: phrase.line.span });
						}
						return;
					}
					if (phrase.kind === 'superCall' && !member.header.isOverride) {
						context.report({ severity: 'error', code: 'superMethodNotOverridden', message: `\`super(...)\` in ${memberLabel(member)} of ${declaration.name}: only an override may call the parent's version of itself (§15.2).`, span: phrase.line.span });
					}
				});
			}
		}
	},
};

/** A function that calls a deferred one must be deferred, except api ops (§14). */
export const deferredPropagation: LintRule = {
	name: 'deferredPropagation',
	section: '§14',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			if (declaration.kind === 'api') continue;
			for (const member of allMembers(declaration)) {
				const callerDeferred = member.header.returnType?.deferred === true;
				if (callerDeferred) continue;
				eachPhrase(member, phrase => {
					if (phrase.kind !== 'call' || phrase.method === undefined) return;
					let callee: { member: Member; owner: Declaration } | null = null;
					if (phrase.target === '' || phrase.target === 'self') {
						callee = findMethod(declaration, phrase.method, context.index);
					} else {
						const dependency = context.index.components.get(phrase.target);
						if (dependency !== undefined) callee = findMethod(dependency, phrase.method, context.index);
					}
					if (callee === null || callee.member.header.returnType?.deferred !== true) return;
					context.report({
						severity: 'error',
						code: 'deferredNotPropagated',
						message: `${memberLabel(member)} of ${declaration.name} calls deferred \`${callee.owner.name}.${phrase.method}\` but is not itself deferred (§14).`,
						span: phrase.line.span,
					});
				});
			}
		}
	},
};

/**
 * True when a type is primitive enough to cross an api boundary (§8.1).
 * @param node The type.
 * @returns Whether it is primitive (or an array/union of primitives, a literal, or TBD).
 */
function isPrimitive(node: TypeNode | undefined): boolean {
	if (node === undefined) return true;
	switch (node.kind) {
		case 'literal':
		case 'tbd':
			return true;
		case 'named':
			return node.args.length === 0 && PRIMITIVE_TYPES.has(node.name ?? '');
		case 'array':
			return isPrimitive(node.element);
		case 'union':
			return node.args.every(isPrimitive);
		default:
			return false;
	}
}

/** Restrictions on `api` operations (§8.1). */
export const apiRestrictions: LintRule = {
	name: 'apiRestrictions',
	section: '§8.1',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			if (declaration.kind !== 'api') continue;
			for (const member of allMembers(declaration)) {
				if (member.header.kind !== 'op') continue;
				const label = `${memberLabel(member)} of api ${declaration.name}`;
				const report = (what: string): void => {
					context.report({ severity: 'error', code: 'apiRestriction', message: `${label}: ${what} (§8.1).`, span: member.header.span });
				};
				if (member.header.isStatic) report('an api op may not be static');
				if (member.header.returnType?.deferred === true) report('an api op may not be deferred — transport asynchrony is not part of the contract');
				if (sectionsOf(member, 'throws').length > 0) report('an api op may not throw — exceptions do not cross the environment boundary');
				eachPhrase(member, phrase => {
					if (phrase.kind === 'throw') report('an api op may not throw — exceptions do not cross the environment boundary');
				});
				if (!isPrimitive(member.header.returnType)) report(`return type \`${member.header.returnType?.text ?? ''}\` is not primitive — values must be serialisable`);
				for (const parameter of member.header.params) {
					if (parameter.type !== undefined && !isPrimitive(parameter.type)) report(`parameter type \`${parameter.type.text}\` is not primitive — convert (and validate) on the receiving side`);
				}
			}
		}
	},
};

/** `state is X` and `transition to X` must refer to states of the `states:` section, and transitions must be permitted (§16). */
export const stateMachines: LintRule = {
	name: 'stateMachines',
	section: '§16',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const transitions = componentSectionsOf(declaration, 'states').flatMap(section => section.transitions);
			const states = new Set<string>();
			for (const transition of transitions) {
				states.add(transition.from);
				states.add(transition.to);
			}
			const hasMachine = componentSectionsOf(declaration, 'states').length > 0;
			for (const member of allMembers(declaration)) {
				const requiredStates: string[] = [];
				for (const section of sectionsOf(member, 'requires')) {
					walkSteps(section.lines, line => {
						if (line.stateIs !== undefined) requiredStates.push(line.stateIs);
					});
				}
				const check = (name: string, span: StepLine['span'], what: string): boolean => {
					if (!hasMachine) {
						context.report({ severity: 'error', code: 'unknownState', message: `${what} \`${name}\` in ${memberLabel(member)} of ${declaration.name}, but the component has no states: section (§16).`, span });
						return false;
					}
					if (!states.has(name)) {
						context.report({ severity: 'error', code: 'unknownState', message: `${what} \`${name}\` in ${memberLabel(member)} of ${declaration.name}: no such state in states: (${[...states].join(', ')}) (§16).`, span });
						return false;
					}
					return true;
				};
				for (const name of requiredStates) {
					const line = sectionsOf(member, 'requires').flatMap(section => section.lines).find(item => item.stateIs === name);
					if (line !== undefined) check(name, line.span, 'state is');
				}
				eachPhrase(member, phrase => {
					if (phrase.kind !== 'transition') return;
					if (!check(phrase.target, phrase.line.span, 'transition to')) return;
					const permitted = requiredStates.length === 0
						? transitions.some(transition => transition.to === phrase.target)
						: requiredStates.some(from => transitions.some(transition => transition.from === from && transition.to === phrase.target));
					if (!permitted) {
						const fromText = requiredStates.length === 0 ? 'any state' : requiredStates.join(' / ');
						context.report({ severity: 'error', code: 'transitionNotPermitted', message: `\`transition to ${phrase.target}\` from ${fromText} in ${memberLabel(member)} of ${declaration.name} is not permitted by states: (§16).`, span: phrase.line.span });
					}
				});
			}
		}
	},
};

/** A `when E(...)` handler needs `listens:` on the channel that carries E (§17). */
export const listeners: LintRule = {
	name: 'listeners',
	section: '§17',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const listens = new Set<string>();
			for (const section of componentSectionsOf(declaration, 'listens')) for (const name of section.names) listens.add(name);
			for (const member of declaration.members) {
				if (member.header.kind !== 'when' || member.header.name === undefined) continue;
				const event = context.index.events.get(member.header.name);
				if (event === undefined || event.via === undefined) continue;
				if (!listens.has(event.via)) {
					context.report({ severity: 'error', code: 'listenerWithoutListens', message: `when ${member.header.name} in ${declaration.name} handles an event carried by channel \`${event.via}\`, which is not in listens: (§17).`, span: member.header.span });
				}
			}
		}
	},
};
