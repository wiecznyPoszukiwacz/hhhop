/**
 * Linter rules about the shape of components and their members: name collisions (§9.2),
 * accessors (§9), lifecycle members (§10), overloading (§11.4), overrides (§15.2),
 * interfaces (§15.3), deprecated (§12.6), `uses:` presence (§8.2) and empty lifecycle
 * members (lab/hhhop/TODO.md idea).
 */

import { COMPONENT_KINDS, type Declaration, type LintContext, type LintRule, type Member } from '../types.mjs';
import { ancestorsOf, componentSectionsOf, memberLabel, sectionsOf } from './context.mjs';

/**
 * Iterates over every component declaration.
 * @param context Lint context.
 * @returns Components in file order.
 */
function components(context: LintContext): Declaration[] {
	return context.index.all.filter(declaration => COMPONENT_KINDS.has(declaration.kind));
}

/** Member names share one namespace; parameters may not shadow members (§9.2). */
export const nameCollisions: LintRule = {
	name: 'nameCollisions',
	section: '§9.2, §11.4',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const properties = new Map<string, Member>();
			const methods = new Map<string, Member[]>();
			const label = `${declaration.kind} ${declaration.name ?? ''}`;
			for (const member of declaration.members) {
				const { kind, name } = member.header;
				if (name === undefined) continue;
				if (kind === 'state' || kind === 'prop' || kind === 'readonly') {
					if (properties.has(name)) {
						context.report({ severity: 'error', code: 'duplicateMember', message: `Property \`${name}\` is declared twice in ${label}.`, span: member.header.span });
					} else if (methods.has(name)) {
						context.report({ severity: 'error', code: 'memberNamedLikeProperty', message: `Property \`${name}\` shares its name with a method in ${label}.`, span: member.header.span });
					}
					properties.set(name, member);
					continue;
				}
				if (kind === 'op' || kind === 'fn' || kind === 'when') {
					if (properties.has(name)) {
						context.report({ severity: 'error', code: 'memberNamedLikeProperty', message: `\`${kind} ${name}\` shares its name with a property in ${label}.`, span: member.header.span });
					}
					const list = methods.get(name) ?? [];
					list.push(member);
					methods.set(name, list);
				}
			}
			for (const [name, list] of methods) {
				if (list.length < 2) continue;
				const kinds = new Set(list.map(member => member.header.kind));
				if (kinds.size > 1 || kinds.has('when')) {
					for (const member of list.slice(1)) {
						context.report({ severity: 'error', code: 'duplicateMember', message: `\`${name}\` is declared more than once with different member kinds in ${label}.`, span: member.header.span });
					}
					continue;
				}
				if (kinds.has('op')) {
					for (const member of list.slice(1)) {
						context.report({ severity: 'error', code: 'opOverloaded', message: `\`op ${name}\` is overloaded in ${label}; only fn may be overloaded (§11.4).`, span: member.header.span });
					}
					continue;
				}
				const positions = list.map(member => declaration.members.indexOf(member));
				const contiguous = positions.every((position, offset) => offset === 0 || position === (positions[offset - 1] as number) + 1);
				if (!contiguous) {
					context.report({ severity: 'error', code: 'overloadsNotGrouped', message: `Overloads of \`fn ${name}\` in ${label} must be grouped one directly after another (§11.4).`, span: (list[1] as Member).header.span });
				}
			}
			const memberNames = new Set([...properties.keys(), ...methods.keys()]);
			for (const member of declaration.members) {
				for (const parameter of member.header.params) {
					if (parameter.name !== undefined && memberNames.has(parameter.name)) {
						context.report({ severity: 'error', code: 'parameterNamedLikeMember', message: `Parameter \`${parameter.name}\` of ${memberLabel(member)} collides with a member of ${label} (§9.2).`, span: parameter.span });
					}
				}
			}
		}
	},
};

/** `set` under `readonly` is an error (§9); `init` and `constructor` exclude each other (§10). */
export const accessorsAndLifecycle: LintRule = {
	name: 'accessorsAndLifecycle',
	section: '§9, §10',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const label = `${declaration.kind} ${declaration.name ?? ''}`;
			let sawInit: Member | null = null;
			let sawConstructor: Member | null = null;
			for (const member of declaration.members) {
				if (member.header.kind === 'readonly') {
					for (const accessor of member.accessors) {
						if (accessor.header.kind === 'set') {
							context.report({ severity: 'error', code: 'setOnReadonly', message: `\`readonly ${member.header.name}\` in ${label} may not have a set accessor (§9).`, span: accessor.header.span });
						}
					}
				}
				if (member.header.kind === 'init') sawInit = member;
				if (member.header.kind === 'constructor') sawConstructor = member;
			}
			if (sawInit !== null && sawConstructor !== null) {
				context.report({ severity: 'error', code: 'initAndConstructor', message: `${label} declares both init and constructor; choose one (§10).`, span: sawInit.header.span });
			}
		}
	},
};

/** A constructor or destructor with no contract sections says nothing — warn (TODO.md idea); an empty init is fine. */
export const emptyLifecycleMembers: LintRule = {
	name: 'emptyLifecycleMembers',
	section: 'lab/hhhop/TODO.md',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			for (const member of declaration.members) {
				if (member.header.kind !== 'constructor' && member.header.kind !== 'destructor') continue;
				if (member.sections.length > 0) continue;
				context.report({
					severity: 'warning',
					code: 'emptyLifecycleMember',
					message: `\`${member.header.kind}\` of ${declaration.kind} ${declaration.name} has no contract; either describe it (should:/steps:/effects:) or drop it — an empty ${member.header.kind} carries no information.`,
					span: member.header.span,
				});
			}
		}
	},
};

/** Overrides omit parameters and return type (§15.2). */
export const overrideHeaders: LintRule = {
	name: 'overrideHeaders',
	section: '§15.2',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			const ancestors = ancestorsOf(declaration, context.index);
			if (ancestors.length === 0) continue;
			for (const member of declaration.members) {
				const { kind, name, params, returnType, isOverride } = member.header;
				if ((kind !== 'op' && kind !== 'fn') || name === undefined || isOverride) continue;
				const parentHas = ancestors.some(ancestor => ancestor.members.some(item => (item.header.kind === 'op' || item.header.kind === 'fn') && item.header.name === name));
				if (parentHas && (params.length > 0 || returnType !== undefined)) {
					context.report({ severity: 'error', code: 'overrideRepeatsHeader', message: `\`${kind} ${name}\` overrides a parent method; the override header must omit parameters and return type: write \`${kind} ${name}\` (§15.2).`, span: member.header.span });
				}
			}
		}
	},
};

/** Interfaces hold only op/readonly/prop and never `steps:` (§15.3). */
export const interfaceShape: LintRule = {
	name: 'interfaceShape',
	section: '§15.3',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			if (declaration.kind !== 'interface') continue;
			for (const member of declaration.members) {
				const kind = member.header.kind;
				if (kind !== 'op' && kind !== 'readonly' && kind !== 'prop') {
					context.report({ severity: 'error', code: 'interfaceMemberKind', message: `interface ${declaration.name} may contain only op, readonly and prop members — found ${memberLabel(member)} (§15.3).`, span: member.header.span });
				}
				for (const section of sectionsOf(member, 'steps')) {
					context.report({ severity: 'error', code: 'stepsInInterface', message: `\`steps:\` is not allowed in interface ${declaration.name} (${memberLabel(member)}); use should: — an interface constrains what, not how (§15.3).`, span: section.span });
				}
			}
		}
	},
};

/** `deprecated:` must describe the replacement (§12.6). */
export const deprecatedReplacement: LintRule = {
	name: 'deprecatedReplacement',
	section: '§12.6',
	run(context: LintContext): void {
		for (const declaration of components(context)) {
			for (const member of declaration.members) {
				for (const section of sectionsOf(member, 'deprecated')) {
					if (section.lines.length === 0 && section.inline === undefined) {
						context.report({ severity: 'error', code: 'deprecatedWithoutReplacement', message: `\`deprecated:\` on ${memberLabel(member)} of ${declaration.name} must describe the replacement (§12.6).`, span: section.span });
					}
				}
			}
		}
	},
};

/** A component without `uses:` is a warning in strict mode (§8.2). */
export const usesPresence: LintRule = {
	name: 'usesPresence',
	section: '§8.2',
	run(context: LintContext): void {
		if (!context.options.strict) return;
		for (const declaration of components(context)) {
			if (declaration.kind === 'interface') continue;
			if (componentSectionsOf(declaration, 'uses').length > 0) continue;
			context.report({ severity: 'warning', code: 'missingUses', message: `${declaration.kind} ${declaration.name} has no \`uses:\` section; write \`uses: none\` when it has no dependencies (§8.2).`, span: declaration.span });
		}
	},
};
