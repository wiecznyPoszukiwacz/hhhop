/**
 * Linter support: the declaration index and AST walking helpers shared by all rules.
 */

import type {
	Declaration,
	DeclarationIndex,
	Identifier,
	Member,
	Section,
	Specification,
	StepLine,
	TypeNode,
} from '../types.mjs';
import { COMPONENT_KINDS } from '../types.mjs';

/** Type names that need no declaration under the TypeScript reference language (spec §4). */
export const BUILTIN_TYPES: ReadonlySet<string> = new Set([
	// hhhop common types
	'integer', 'float', 'string', 'bool', 'void', 'object', 'Array', 'Result', 'Self', 'self',
	// TypeScript
	'number', 'boolean', 'bigint', 'symbol', 'undefined', 'null', 'never', 'unknown', 'any',
	'Map', 'Set', 'WeakMap', 'WeakSet', 'Record', 'Promise', 'Date', 'RegExp', 'Error', 'Function',
	'Partial', 'Required', 'Readonly', 'Pick', 'Omit', 'Exclude', 'Extract', 'NonNullable',
	'ReturnType', 'Parameters', 'Awaited', 'Iterable', 'Iterator', 'AsyncIterable', 'AsyncIterator',
	'Generator', 'ArrayBuffer', 'Uint8Array', 'Buffer', 'Uint8ClampedArray', 'Int32Array', 'Float64Array',
	'ReadonlyArray', 'ReadonlyMap', 'ReadonlySet', 'Infinity', 'NaN',
]);

/** Primitive type names allowed on an `api` surface (spec §8.1). */
export const PRIMITIVE_TYPES: ReadonlySet<string> = new Set([
	'integer', 'float', 'string', 'bool', 'boolean', 'number', 'void', 'null', 'undefined',
]);

/**
 * Builds the lookup index over every declaration of a specification.
 * @param spec The specification.
 * @returns The index.
 */
export function buildIndex(spec: Specification): DeclarationIndex {
	const index: DeclarationIndex = {
		all: [],
		byName: new Map(),
		components: new Map(),
		types: new Map(),
		errors: new Map(),
		events: new Map(),
		channels: new Map(),
		buses: new Map(),
		params: new Map(),
	};
	for (const document of spec.documents) {
		for (const declaration of document.declarations) {
			index.all.push(declaration);
			const name = declaration.name;
			if (name === undefined) continue;
			const list = index.byName.get(name) ?? [];
			list.push(declaration);
			index.byName.set(name, list);
			const put = (map: Map<Identifier, Declaration>): void => {
				if (!map.has(name)) map.set(name, declaration);
			};
			switch (declaration.kind) {
				case 'type':
				case 'enum':
				case 'struct':
				case 'const':
					put(index.types);
					break;
				case 'error':
					put(index.errors);
					put(index.types);
					break;
				case 'event':
					put(index.events);
					break;
				case 'channel':
					put(index.channels);
					break;
				case 'bus':
					put(index.buses);
					break;
				case 'param':
					put(index.params);
					break;
				default:
					if (COMPONENT_KINDS.has(declaration.kind)) {
						put(index.components);
						put(index.types);
					}
			}
		}
	}
	return index;
}

/**
 * Collects the names of every named type node inside a type expression, depth first.
 * `Result<T, E>` contributes its own name plus T; E-position names are returned separately.
 * @param node The type node.
 * @returns Type names and error-position names.
 */
export function collectTypeNames(node: TypeNode | undefined): { types: string[]; errors: string[] } {
	const types: string[] = [];
	const errors: string[] = [];
	const visit = (current: TypeNode | undefined, errorPosition: boolean): void => {
		if (current === undefined) return;
		switch (current.kind) {
			case 'named': {
				const name = current.name ?? current.text;
				if (errorPosition) errors.push(name);
				else types.push(name);
				if (name === 'Result' && current.args.length === 2) {
					visit(current.args[0], false);
					visit(current.args[1], true);
				} else {
					for (const arg of current.args) visit(arg, false);
				}
				return;
			}
			case 'union':
				for (const arg of current.args) visit(arg, errorPosition);
				return;
			case 'array':
				visit(current.element, false);
				return;
			case 'optional':
				visit(current.element, errorPosition);
				return;
			case 'function':
				for (const arg of current.args) visit(arg, false);
				visit(current.returns, false);
				return;
			default:
				return;
		}
	};
	visit(node, false);
	return { types, errors };
}

/**
 * Walks step lines depth first.
 * @param lines Root lines.
 * @param visit Callback for every line (including nested).
 */
export function walkSteps(lines: StepLine[], visit: (line: StepLine, depth: number) => void): void {
	const recurse = (items: StepLine[], depth: number): void => {
		for (const item of items) {
			visit(item, depth);
			recurse(item.children, depth + 1);
		}
	};
	recurse(lines, 0);
}

/** A formal phrase recognised inside an action text (`-> throw X`, `-> return err X`, …). */
export interface ActionPhrase {
	kind: 'throw' | 'emit' | 'returnErr' | 'transition' | 'call';
	target: string;
	method?: string;
}

/**
 * Recognises the formal phrase at the start of an action text.
 * @param action Text after `->` in `if … ->` or `on … ->`.
 * @returns The phrase, or null for prose actions.
 */
export function actionPhrase(action: string | undefined): ActionPhrase | null {
	if (action === undefined) return null;
	const body = action.trim();
	let match = /^throw\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(body);
	if (match !== null) return { kind: 'throw', target: match[1] ?? '' };
	match = /^emit\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(body);
	if (match !== null) return { kind: 'emit', target: match[1] ?? '' };
	match = /^return\s+err\s+([A-Za-z_][A-Za-z0-9_]*)/.exec(body);
	if (match !== null) return { kind: 'returnErr', target: match[1] ?? '' };
	match = /^transition\s+to\s+(.+)$/.exec(body);
	if (match !== null) return { kind: 'transition', target: (match[1] ?? '').trim() };
	match = /^call\s+(?:([A-Za-z_][A-Za-z0-9_]*)?\.)([A-Za-z_][A-Za-z0-9_]*)/.exec(body);
	if (match !== null) return { kind: 'call', target: match[1] ?? '', method: match[2] ?? '' };
	return null;
}

/**
 * Returns every member of a component including nested accessors, depth first.
 * @param declaration The component.
 * @returns Members and accessors.
 */
export function allMembers(declaration: Declaration): Member[] {
	const result: Member[] = [];
	const visit = (member: Member): void => {
		result.push(member);
		for (const accessor of member.accessors) visit(accessor);
	};
	for (const member of declaration.members) visit(member);
	return result;
}

/**
 * Finds sections of a kind on a member.
 * @param member The member.
 * @param kind Section kind.
 * @returns Matching sections in order.
 */
export function sectionsOf(member: Member, kind: Section['kind']): Section[] {
	return member.sections.filter(section => section.kind === kind);
}

/**
 * Finds sections of a kind at component level.
 * @param declaration The component.
 * @param kind Section kind.
 * @returns Matching sections in order.
 */
export function componentSectionsOf(declaration: Declaration, kind: Section['kind']): Section[] {
	return declaration.sections.filter(section => section.kind === kind);
}

/**
 * Follows `extends` relations to list ancestors nearest first; cycles are cut.
 * @param declaration The component.
 * @param index Declaration index.
 * @returns Ancestor declarations that could be resolved.
 */
export function ancestorsOf(declaration: Declaration, index: DeclarationIndex): Declaration[] {
	const result: Declaration[] = [];
	const seen = new Set<string>([declaration.name ?? '']);
	let current: Declaration | undefined = declaration;
	while (current !== undefined) {
		const parentName = current.relations.find(relation => relation.relation === 'extends')?.target;
		if (parentName === undefined || seen.has(parentName)) break;
		seen.add(parentName);
		current = index.components.get(parentName);
		if (current !== undefined) result.push(current);
	}
	return result;
}

/**
 * Finds a method (op/fn/when) by name on a component or its ancestors.
 * @param declaration The component.
 * @param name Method name.
 * @param index Declaration index.
 * @returns The member and the component that owns it, or null.
 */
export function findMethod(declaration: Declaration, name: string, index: DeclarationIndex): { member: Member; owner: Declaration } | null {
	for (const owner of [declaration, ...ancestorsOf(declaration, index)]) {
		const member = owner.members.find(item => (item.header.kind === 'op' || item.header.kind === 'fn' || item.header.kind === 'hlpr' || item.header.kind === 'when') && item.header.name === name);
		if (member !== undefined) return { member, owner };
	}
	return null;
}

/**
 * Human-readable label of a member for messages.
 * @param member The member.
 * @returns e.g. `op add`, `constructor`.
 */
export function memberLabel(member: Member): string {
	const kind = member.header.kind;
	return member.header.name === undefined ? kind : `${kind} ${member.header.name}`;
}
