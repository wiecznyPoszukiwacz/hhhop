/**
 * Metadata report over a specification: the "tooling metadata" of spec §18 (dependency graph,
 * channels per component, init/destructor classes, deprecated chains) plus a TBD inventory.
 */

import { buildIndex, allMembers, componentSectionsOf, memberLabel, sectionsOf, walkSteps } from './linter/context.mjs';
import { COMPONENT_KINDS, type Declaration, type DeprecatedEntry, type Member, type Specification, type SpecReport, type TbdEntry, type TypeNode } from './types.mjs';

/**
 * True when a type expression contains TBD anywhere.
 * @param node The type.
 * @returns Whether TBD occurs.
 */
function typeHasTbd(node: TypeNode | undefined): boolean {
	if (node === undefined) return false;
	if (node.kind === 'tbd') return true;
	return node.args.some(typeHasTbd) || typeHasTbd(node.element) || typeHasTbd(node.returns);
}

/**
 * Builds the report.
 * @param spec The parsed specification.
 * @returns The report.
 */
export function buildReport(spec: Specification): SpecReport {
	const index = buildIndex(spec);
	const report: SpecReport = { tbd: [], uses: {}, channels: {}, initClasses: [], destructorClasses: [], deprecated: [] };

	const tbd = (span: TbdEntry['span'], where: string): void => {
		report.tbd.push({ span, where });
	};

	for (const declaration of index.all) {
		const label = `${declaration.kind} ${declaration.name ?? ''}`.trim();
		if (typeHasTbd(declaration.baseType)) tbd(declaration.span, label);
		if (declaration.value === 'TBD') tbd(declaration.span, `${label} value`);
		for (const field of declaration.fields) {
			if (typeHasTbd(field.type) || field.default === 'TBD') tbd(field.span, `${label}.${field.name}`);
		}
		walkSteps(declaration.description, line => {
			if (/\bTBD\b/.test(line.text)) tbd(line.span, `${label} description`);
		});
		if (!COMPONENT_KINDS.has(declaration.kind)) continue;

		const name = declaration.name ?? '';
		report.uses[name] = componentSectionsOf(declaration, 'uses').flatMap(section => section.names);
		const channels = new Set<string>(componentSectionsOf(declaration, 'listens').flatMap(section => section.names));
		for (const member of allMembers(declaration)) {
			const where = `${label}.${memberLabel(member)}`;
			if (typeHasTbd(member.header.returnType) || typeHasTbd(member.header.propertyType)) tbd(member.header.span, where);
			for (const parameter of member.header.params) {
				if (typeHasTbd(parameter.type) || parameter.default === 'TBD') tbd(parameter.span, `${where}(${parameter.name ?? parameter.type?.text ?? ''})`);
			}
			for (const section of member.sections) {
				if (section.kind === 'emits') {
					for (const eventName of section.names) {
						const event = index.events.get(eventName);
						if (event?.via !== undefined) channels.add(event.via);
					}
				}
				walkSteps(section.lines, line => {
					if (/\bTBD\b/.test(line.text) || line.action === 'TBD') tbd(line.span, `${where} ${section.kind}:`);
				});
			}
			if (member.header.kind === 'init') report.initClasses.push(name);
			if (member.header.kind === 'destructor') report.destructorClasses.push(name);
			const deprecated = sectionsOf(member, 'deprecated');
			if (deprecated.length > 0) {
				report.deprecated.push({
					component: name,
					member: memberLabel(member),
					span: member.header.span,
					replacement: deprecated.flatMap(section => [section.inline ?? '', ...section.lines.map(line => line.text)]).filter(text => text.length > 0).join(' '),
					usedBy: [],
				});
			}
		}
		for (const section of declaration.sections) {
			walkSteps(section.lines, line => {
				if (/\bTBD\b/.test(line.text)) tbd(line.span, `${label} ${section.kind}:`);
			});
		}
		report.channels[name] = [...channels];
	}

	fillDeprecatedUsage(index.all, report.deprecated);
	return report;
}

/**
 * Finds callers of deprecated members: `call X.m()` where X is the component (or self within it).
 * @param declarations All declarations.
 * @param entries Deprecated entries to fill.
 */
function fillDeprecatedUsage(declarations: Declaration[], entries: DeprecatedEntry[]): void {
	if (entries.length === 0) return;
	const visitMember = (component: Declaration, member: Member): void => {
		for (const section of member.sections) {
			walkSteps(section.lines, line => {
				if (line.kind !== 'call' || line.method === undefined) return;
				const targetComponent = line.target === '' || line.target === 'self' ? component.name : line.target;
				for (const entry of entries) {
					const [, memberName] = entry.member.split(' ');
					if (entry.component === targetComponent && memberName === line.method) {
						entry.usedBy.push(`${component.name}.${memberLabel(member)}`);
					}
				}
			});
		}
	};
	for (const declaration of declarations) {
		if (!COMPONENT_KINDS.has(declaration.kind)) continue;
		for (const member of allMembers(declaration)) visitMember(declaration, member);
	}
}
