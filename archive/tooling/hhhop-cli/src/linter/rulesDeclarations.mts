/**
 * Linter rules about declarations and cross-references: everything referenced must be
 * declared (spec §5–§7, §18), and nothing may be declared twice.
 */

import { COMPONENT_KINDS, type Declaration, type LintContext, type LintRule, type Span, type TypeNode } from '../types.mjs';
import { allMembers, BUILTIN_TYPES, collectTypeNames, componentSectionsOf, sectionsOf, walkSteps } from './context.mjs';

/**
 * Reports every type name in a node that is neither builtin nor declared, plus every
 * error-position name (`Result<T, E>`) that is not a declared error.
 * @param context Lint context.
 * @param node The type node.
 * @param span Where to report.
 * @param where Description used in the message.
 */
function checkTypeNode(context: LintContext, node: TypeNode | undefined, span: Span, where: string): void {
	if (node === undefined) return;
	const { types, errors } = collectTypeNames(node);
	for (const name of types) {
		if (BUILTIN_TYPES.has(name) || context.index.types.has(name)) continue;
		context.report({
			severity: 'error',
			code: 'undeclaredType',
			message: `Type \`${name}\` used in ${where} is not declared.`,
			span,
			hint: `Declare it with type/enum/struct/error/class, or check the spelling.`,
		});
	}
	for (const name of errors) {
		if (context.index.errors.has(name)) continue;
		context.report({
			severity: 'error',
			code: 'undeclaredError',
			message: `\`${name}\` in the error position of Result (${where}) is not a declared error.`,
			span,
		});
	}
}

/** Referenced types, errors, events, channels, buses and dependencies must be declared. */
export const undeclaredReferences: LintRule = {
	name: 'undeclaredReferences',
	section: '§5, §6, §7, §8.2, §18',
	run(context: LintContext): void {
		const { index } = context;
		const requireError = (name: string, span: Span, where: string): void => {
			if (name === 'error' || index.errors.has(name)) return;
			context.report({ severity: 'error', code: 'undeclaredError', message: `Error \`${name}\` (${where}) is not declared with \`error\`.`, span });
		};
		const requireEvent = (name: string, span: Span, where: string): void => {
			if (index.events.has(name)) return;
			context.report({ severity: 'error', code: 'undeclaredEvent', message: `Event \`${name}\` (${where}) is not declared with \`event\`.`, span });
		};
		for (const declaration of index.all) {
			const label = `${declaration.kind} ${declaration.name ?? ''}`.trim();
			switch (declaration.kind) {
				case 'type':
				case 'const':
				case 'param':
					checkTypeNode(context, declaration.baseType, declaration.span, label);
					break;
				case 'channel':
					checkTypeNode(context, declaration.baseType, declaration.span, `the envelope of ${label}`);
					if (declaration.over !== undefined && !index.buses.has(declaration.over)) {
						context.report({ severity: 'error', code: 'undeclaredBus', message: `Bus \`${declaration.over}\` of ${label} is not declared with \`bus\`.`, span: declaration.span });
					}
					break;
				case 'event':
					checkTypeNode(context, declaration.baseType, declaration.span, `the payload of ${label}`);
					if (declaration.via !== undefined && !index.channels.has(declaration.via)) {
						context.report({ severity: 'error', code: 'undeclaredChannel', message: `Channel \`${declaration.via}\` of ${label} is not declared with \`channel\`.`, span: declaration.span });
					}
					break;
				case 'struct':
				case 'error':
					for (const field of declaration.fields) checkTypeNode(context, field.type, field.span, `field ${declaration.name}.${field.name}`);
					break;
				default:
					if (COMPONENT_KINDS.has(declaration.kind)) checkComponentReferences(context, declaration, requireError, requireEvent);
			}
		}
	},
};

/**
 * Checks references inside a component: relations, uses/listens, member types, and
 * error/event names in sections and steps.
 * @param context Lint context.
 * @param declaration The component.
 * @param requireError Reporter for error names.
 * @param requireEvent Reporter for event names.
 */
function checkComponentReferences(
	context: LintContext,
	declaration: Declaration,
	requireError: (name: string, span: Span, where: string) => void,
	requireEvent: (name: string, span: Span, where: string) => void,
): void {
	const { index } = context;
	const label = `${declaration.kind} ${declaration.name ?? ''}`;
	for (const relation of declaration.relations) {
		if (!index.components.has(relation.target)) {
			context.report({ severity: 'error', code: 'undeclaredType', message: `\`${relation.relation} ${relation.target}\` on ${label}: \`${relation.target}\` is not a declared component.`, span: relation.span });
		}
	}
	for (const section of componentSectionsOf(declaration, 'uses')) {
		for (const name of section.names) {
			if (!index.components.has(name)) {
				context.report({ severity: 'error', code: 'undeclaredDependency', message: `\`uses: ${name}\` on ${label}: \`${name}\` is not a declared class/api/component/executable/interface.`, span: section.span });
			}
		}
	}
	for (const section of componentSectionsOf(declaration, 'listens')) {
		for (const name of section.names) {
			if (!index.channels.has(name)) {
				context.report({ severity: 'error', code: 'undeclaredChannel', message: `\`listens: ${name}\` on ${label}: \`${name}\` is not a declared channel.`, span: section.span });
			}
		}
	}
	for (const member of allMembers(declaration)) {
		const memberLabel = `${member.header.kind} ${member.header.name ?? ''}`.trim();
		const where = `${label}.${memberLabel}`;
		checkTypeNode(context, member.header.propertyType, member.header.span, where);
		checkTypeNode(context, member.header.returnType, member.header.span, `the return type of ${where}`);
		if (member.header.onFail !== undefined) {
			for (const name of collectTypeNames(member.header.onFail).types) {
				if (index.errors.has(name)) continue;
				context.report({ severity: 'error', code: 'undeclaredError', message: `\`${name}\` in \`on fail\` of ${where} is not a declared error.`, span: member.header.span });
			}
		}
		for (const parameter of member.header.params) {
			if (parameter.type !== undefined) checkTypeNode(context, parameter.type, parameter.span, `parameter ${parameter.name ?? parameter.type.text} of ${where}`);
			else if (parameter.name !== undefined && parameter.form === 'nameOnly' && member.header.kind !== 'when' && member.header.kind !== 'set' && !index.params.has(parameter.name)) {
				context.report({ severity: 'error', code: 'undeclaredType', message: `Parameter \`${parameter.name}\` of ${where} has no type and no \`param ${parameter.name}\` entry in the dictionary (§5.6).`, span: parameter.span });
			}
		}
		if (member.header.kind === 'when' && member.header.name !== undefined) {
			requireEvent(member.header.name, member.header.span, `handler ${where}`);
		}
		for (const section of sectionsOf(member, 'throws')) for (const name of section.names) requireError(name, section.span, `throws: of ${where}`);
		for (const section of sectionsOf(member, 'emits')) for (const name of section.names) requireEvent(name, section.span, `emits: of ${where}`);
		for (const section of member.sections) {
			walkSteps(section.lines, line => {
				switch (line.kind) {
					case 'throw':
					case 'returnErr':
					case 'on':
						if (line.target !== undefined) requireError(line.target, line.span, `${line.kind} in ${where}`);
						break;
					case 'emit':
						if (line.target !== undefined) requireEvent(line.target, line.span, `emit in ${where}`);
						break;
					case 'convert':
						checkTypeNode(context, line.typeName, line.span, `convert in ${where}`);
						break;
					default:
						break;
				}
			});
		}
	}
}

/** The same name may not be declared twice (params live in their own dictionary). */
export const duplicateDeclarations: LintRule = {
	name: 'duplicateDeclarations',
	section: '§2, §5.6',
	run(context: LintContext): void {
		for (const [name, declarations] of context.index.byName) {
			const groups = new Map<'param' | 'ref' | 'other', Declaration[]>();
			for (const declaration of declarations) {
				const key = declaration.kind === 'param' ? 'param' : declaration.kind === 'ref' ? 'ref' : 'other';
				const list = groups.get(key) ?? [];
				list.push(declaration);
				groups.set(key, list);
			}
			for (const list of groups.values()) {
				if (list.length < 2) continue;
				const first = list[0] as Declaration;
				for (const duplicate of list.slice(1)) {
					context.report({
						severity: 'error',
						code: 'duplicateDeclaration',
						message: `\`${name}\` is declared again as ${duplicate.kind}; first declared as ${first.kind} at ${first.span.file}:${first.span.start.line}.`,
						span: duplicate.span,
					});
				}
			}
		}
	},
};
