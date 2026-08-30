/**
 * Snapshot → ribbon-tree adapter. Pure, browser-safe logic: takes the
 * parser's corpus and diagnostics and produces the generic `ViewNode`
 * tree the ribbon renders.
 *
 * The entry ribbon is flow-oriented: components are the roots, in file
 * then source-line order; passive declarations (types, errors, consts,
 * events…) are tucked into collapsed group nodes at the end. Wherever
 * a node's content references a declared name (a parameter type, a
 * thrown error, a `call` target…) a `link` child is added pointing to
 * the declaration, so details surface at the place of use.
 */

import type {
	Component, ConstDecl, ConstraintLine, Diagnostic, EnumDecl, ErrorDecl,
	Operation, ParamDecl, Property, RefDecl, Scenario, Section, SectionLine,
	Span, Step, StructDecl, StructField, TermDecl, TypeAliasDecl, TypeDecl,
	TypeExpr,
} from '@hhhop/parser';

import type { SnapshotMessage } from '../shared/protocol.mjs';
import {
	printOperationParts, printOperationSignature, printPlaceholder, printType,
} from './print.mjs';
import type {
	ContentCategory, OpSigParts, SymbolEntry, ViewNode, ViewTree,
} from './types.mjs';

/** Section kinds shown as examples rather than plain contract text. */
const EXAMPLE_SECTIONS = new Set(['example']);

/** Display rank of component kinds; unknown kinds sort last. */
const COMPONENT_KIND_RANK = new Map<string, number>([
	['app', 0], ['api', 1], ['service', 2], ['class', 3], ['utility', 4],
]);

/** Display rank of operation intents; unknown intents sort last. */
const INTENT_RANK = new Map<string, number>([
	['init', 0], ['deinit', 1], ['op', 2], ['fn', 3],
	['get', 4], ['set', 5], ['when', 6], ['hlpr', 7],
]);

/** Rank lookup with a large fallback for kinds outside the map. */
function rankOf(map: ReadonlyMap<string, number>, key: string): number {
	return map.get(key) ?? map.size + 1;
}

/** Mutable build state threaded through the adapters. */
interface BuildContext {
	byId: Map<string, ViewNode>;
	parentOf: Map<string, string>;
	/** Top-level declarations by name, the link-resolution targets. */
	declByName: Map<string, ViewNode>;
	/** Requested links, resolved once every declaration is registered. */
	pendingLinks: { node: ViewNode; names: string[]; absorbed?: boolean }[];
	/** Searchable symbols collected during the build. */
	symbols: SymbolEntry[];
}

/** Creates a node, registers it, and returns it. */
function makeNode(
	ctx: BuildContext,
	parent: ViewNode | undefined,
	partial: {
		kind: string;
		label: string;
		sig?: string;
		opSig?: OpSigParts;
		extra?: string;
		detail?: string;
		category?: ContentCategory;
		span?: Span;
		file?: string;
		treeDepth?: number;
	},
): ViewNode {
	const id = parent ? `${parent.id}.${parent.children.length}` : `r${ctx.byId.size}`;
	const node: ViewNode = {
		id,
		kind: partial.kind,
		label: partial.label,
		sig: partial.sig,
		opSig: partial.opSig,
		extra: partial.extra,
		treeDepth: partial.treeDepth,
		detail: partial.detail,
		category: partial.category ?? 'structure',
		span: partial.span,
		file: partial.file ?? partial.span?.file ?? parent?.file,
		summaryProse: [],
		ownDiagnostics: [],
		diagErrors: 0,
		diagWarnings: 0,
		children: [],
	};
	ctx.byId.set(id, node);
	if (parent) {
		parent.children.push(node);
		ctx.parentOf.set(id, parent.id);
	}
	return node;
}

/** Collects declared-name references from a type expression. */
function typeNames(expr: TypeExpr, out: string[]): void {
	switch (expr.kind) {
		case 'named':
			out.push(expr.name);
			expr.args?.forEach((arg) => typeNames(arg, out));
			break;
		case 'union':
			expr.members.forEach((member) => typeNames(member, out));
			break;
		case 'optional':
			typeNames(expr.inner, out);
			break;
		case 'array':
			typeNames(expr.element, out);
			break;
		case 'fn':
			expr.params.forEach((param) => typeNames(param, out));
			typeNames(expr.returns, out);
			break;
		default:
			break;
	}
}

/**
 * Queues link children for the names a node references. `absorbed`
 * marks links whose information the column header already presents;
 * they stay in the tree but are hidden from visible children.
 */
function requestLinks(
	ctx: BuildContext, node: ViewNode, names: string[], absorbed = false,
): void {
	const cleaned = [...new Set(names)].filter((name) => name && name !== '.');
	if (cleaned.length) ctx.pendingLinks.push({ node, names: cleaned, absorbed });
}

/** Declared-name references of one §13 step. */
function stepNames(step: Step): string[] {
	switch (step.step) {
		case 'call':
			return [step.target];
		case 'use':
			return [step.component];
		case 'convert':
			{ const out: string[] = []; typeNames(step.type, out); return out; }
		case 'throw':
		case 'fail-with':
		case 'on':
			return [step.error];
		case 'emit':
			return [step.event];
		default:
			return [];
	}
}

/** Adds nodes for a run of section lines (prose, fences, steps…). */
function addSectionLines(ctx: BuildContext, parent: ViewNode, lines: SectionLine[]): void {
	for (const line of lines) {
		switch (line.kind) {
			case 'prose':
				makeNode(ctx, parent, {
					kind: 'prose', label: `~ ${line.text}`, category: 'prose', span: line.span,
				});
				break;
			case 'fence': {
				const first = line.content.split('\n', 1)[0] ?? '';
				const more = line.content.includes('\n') ? ' …' : '';
				makeNode(ctx, parent, {
					kind: 'fence',
					label: `\`${first}${more}\``,
					detail: line.language,
					category: 'fence',
					span: line.span,
				});
				break;
			}
			case 'step': {
				const node = makeNode(ctx, parent, {
					kind: 'step', label: line.text, span: line.span,
				});
				requestLinks(ctx, node, stepNames(line.step));
				addSectionLines(ctx, node, line.children);
				break;
			}
			case 'placeholder':
				makeNode(ctx, parent, {
					kind: 'placeholder',
					label: printPlaceholder(line.value),
					category: 'placeholder',
					span: line.span,
				});
				break;
		}
	}
}

/** Renders section lines as a one-line inline listing for the header row. */
function inlineSectionText(lines: SectionLine[]): string {
	const parts: string[] = [];
	for (const line of lines) {
		switch (line.kind) {
			case 'prose': parts.push(line.text); break;
			case 'step': parts.push(line.text); break;
			case 'fence': parts.push('```'); break;
			case 'placeholder': parts.push(printPlaceholder(line.value)); break;
		}
	}
	return parts.join(' · ');
}

/**
 * Adds one contract section (or example section) node. The section kind
 * becomes the row's kind tag and the label inlines the content, so the
 * header reads `uses  Db · Logger` instead of `section  uses:`.
 */
function addSection(ctx: BuildContext, parent: ViewNode, section: Section): void {
	const category = EXAMPLE_SECTIONS.has(section.kind) ? 'example' : 'contract';
	const node = makeNode(ctx, parent, {
		kind: section.kind,
		label: `${section.modifier ? `[${section.modifier}] ` : ''}${inlineSectionText(section.lines)}`,
		category,
		span: section.span,
	});
	addSectionLines(ctx, node, section.lines);
}

/** Adds constraint lines of a `type`, field or `param`. */
function addConstraints(ctx: BuildContext, parent: ViewNode, constraints: ConstraintLine[]): void {
	for (const line of constraints) {
		if (line.kind === 'prose') {
			makeNode(ctx, parent, {
				kind: 'prose', label: `~ ${line.text}`, category: 'prose', span: line.span,
			});
		} else {
			makeNode(ctx, parent, {
				kind: 'constraint',
				label: [line.name, ...line.args].join(' '),
				span: line.span,
			});
		}
	}
}

/** Adds an operation (op/fn/hlpr/init/deinit/get/set/when) node. */
function addOperation(ctx: BuildContext, parent: ViewNode, operation: Operation): ViewNode {
	const filter = operation.filter
		? 'otherwise' in operation.filter ? ' otherwise' : ` when ${operation.filter.condition}`
		: '';
	const parts = printOperationParts(operation);
	const node = makeNode(ctx, parent, {
		kind: operation.intent,
		label: operation.name,
		sig: printOperationSignature(operation) + filter,
		opSig: { ...parts, tail: parts.tail + filter },
		extra: [
			operation.deferred ? 'deferred' : '',
			operation.view ? 'view' : '',
			operation.override ? 'override' : '',
			operation.returnsSelf ? 'returns self' : '',
		].filter(Boolean).join(' · ') || undefined,
		detail: operation.delegates ? `delegates ${operation.delegates.target}` : undefined,
		span: operation.span,
	});
	const names: string[] = [];
	for (const parameter of operation.parameters) {
		const type = parameter.type ?? parameter.resolvedType;
		if (type) typeNames(type, names);
	}
	if (operation.returnType) typeNames(operation.returnType, names);
	for (const expr of operation.onFail) typeNames(expr, names);
	names.push(...operation.effective.throws, ...operation.effective.emits);
	if (operation.delegates) names.push(operation.delegates.target.split('.')[0] ?? '');
	requestLinks(ctx, node, names);
	for (const section of operation.sections) addSection(ctx, node, section);
	return node;
}

/** Adds a property node with its constraints and accessors. */
function addProperty(ctx: BuildContext, parent: ViewNode, property: Property): ViewNode {
	const type = property.type ? `: ${printType(property.type)}` : '';
	const ownership = property.ownership ? ` ${property.ownership}` : '';
	const node = makeNode(ctx, parent, {
		kind: property.declKind,
		label: property.name,
		sig: type + ownership || undefined,
		detail: property.prose,
		span: property.span,
	});
	if (property.type) {
		const names: string[] = [];
		typeNames(property.type, names);
		requestLinks(ctx, node, names);
	}
	addConstraints(ctx, node, property.constraints);
	for (const accessor of property.accessors) addOperation(ctx, node, accessor);
	return node;
}

/** Adds one struct field node. */
function addField(ctx: BuildContext, parent: ViewNode, field: StructField): void {
	const type = field.type ? `: ${printType(field.type)}` : '';
	const node = makeNode(ctx, parent, {
		kind: 'field',
		label: `${field.name}${field.optional ? '?' : ''}`,
		sig: type || undefined,
		detail: field.prose,
		span: field.span,
	});
	if (field.type) {
		const names: string[] = [];
		typeNames(field.type, names);
		requestLinks(ctx, node, names);
	}
	addConstraints(ctx, node, field.constraints);
}

/** Adds a component node with all its members. */
function addComponent(
	ctx: BuildContext, parent: ViewNode, component: Component, depth = 0,
): void {
	const relations: string[] = [];
	if (component.relations.extends) relations.push(`extends ${component.relations.extends}`);
	if (component.relations.implements.length) {
		relations.push(`implements ${component.relations.implements.join(', ')}`);
	}
	if (component.relations.satisfies.length) {
		relations.push(`satisfies ${component.relations.satisfies.join(', ')}`);
	}
	if (component.relations.follows.length) {
		relations.push(`follows ${component.relations.follows.join(', ')}`);
	}
	const node = makeNode(ctx, parent, {
		kind: component.kind,
		label: component.name,
		extra: relations.join('; ') || undefined,
		span: component.span,
		treeDepth: depth || undefined,
	});
	ctx.declByName.set(component.name, node);
	node.summaryProse = component.description.map((line) => line.text);
	requestLinks(ctx, node, [
		...(component.relations.extends ? [component.relations.extends] : []),
		...component.relations.implements,
		...component.relations.satisfies,
		...component.relations.follows,
		...component.effective.dependencies,
	], true);
	const addMemberSymbol = (member: ViewNode): void => {
		ctx.symbols.push({
			name: `${component.name}.${member.label}`,
			id: member.id,
			kind: member.kind,
			file: member.file,
			line: member.span?.startLine,
		});
	};
	for (const property of component.properties) {
		addMemberSymbol(addProperty(ctx, node, property));
	}
	if (component.lifecycle.init) addOperation(ctx, node, component.lifecycle.init);
	if (component.lifecycle.deinit) addOperation(ctx, node, component.lifecycle.deinit);
	const operations = [...component.operations].sort((a, b) =>
		rankOf(INTENT_RANK, a.intent) - rankOf(INTENT_RANK, b.intent));
	for (const operation of operations) addMemberSymbol(addOperation(ctx, node, operation));
	for (const listener of component.listeners) addMemberSymbol(addOperation(ctx, node, listener));
	for (const section of component.sections) addSection(ctx, node, section);
	for (const scenario of component.scenarios) addScenario(ctx, node, scenario);
	for (const param of component.params) addParam(ctx, node, param);
	for (const ref of component.refs) addRef(ctx, node, ref);
	for (const term of component.terms) addTerm(ctx, node, term);
}

/** Adds a worked-example scenario node. */
function addScenario(ctx: BuildContext, parent: ViewNode, scenario: Scenario): void {
	const node = makeNode(ctx, parent, {
		kind: 'scenario',
		label: scenario.name,
		category: 'example',
		span: scenario.span,
	});
	addSectionLines(ctx, node, scenario.lines);
}

/** Adds a `param` dictionary entry node. */
function addParam(ctx: BuildContext, parent: ViewNode, param: ParamDecl): void {
	const node = makeNode(ctx, parent, {
		kind: 'param',
		label: param.name,
		sig: `: ${printType(param.type)}`,
		span: param.span,
	});
	ctx.declByName.set(param.name, node);
	const names: string[] = [];
	typeNames(param.type, names);
	requestLinks(ctx, node, names);
	addConstraints(ctx, node, param.constraints);
}

/** Adds a `ref` note node. */
function addRef(ctx: BuildContext, parent: ViewNode, ref: RefDecl): void {
	const node = makeNode(ctx, parent, { kind: 'ref', label: ref.name, span: ref.span });
	ctx.declByName.set(ref.name, node);
	addSectionLines(ctx, node, ref.lines);
}

/** Adds a `term` declaration node. */
function addTerm(ctx: BuildContext, parent: ViewNode, term: TermDecl): void {
	const forms = term.forms.length ? ` (${term.forms.join(', ')})` : '';
	const node = makeNode(ctx, parent, {
		kind: 'term', label: `${term.name}${forms}`, span: term.span,
	});
	ctx.declByName.set(term.name, node);
	addSectionLines(ctx, node, term.lines);
}

/** Adds a type declaration node (`type` | `struct` | `enum`). */
function addTypeDecl(ctx: BuildContext, parent: ViewNode, decl: TypeDecl): void {
	if (decl.declKind === 'type') {
		const alias = decl as TypeAliasDecl;
		const typeParams = alias.typeParams.length ? `<${alias.typeParams.join(', ')}>` : '';
		const node = makeNode(ctx, parent, {
			kind: 'type',
			label: `${alias.name}${typeParams}`,
			sig: `: ${printType(alias.base)}`,
			span: alias.span,
		});
		ctx.declByName.set(alias.name, node);
		const names: string[] = [];
		typeNames(alias.base, names);
		requestLinks(ctx, node, names.filter((n) => !alias.typeParams.includes(n)));
		addConstraints(ctx, node, alias.constraints);
	} else if (decl.declKind === 'struct') {
		const struct = decl as StructDecl;
		const typeParams = struct.typeParams.length ? `<${struct.typeParams.join(', ')}>` : '';
		const node = makeNode(ctx, parent, {
			kind: 'struct', label: `${struct.name}${typeParams}`, span: struct.span,
		});
		ctx.declByName.set(struct.name, node);
		for (const field of struct.fields) addField(ctx, node, field);
		if (struct.open) {
			makeNode(ctx, node, {
				kind: 'placeholder',
				label: printPlaceholder(struct.open),
				category: 'placeholder',
				span: struct.span,
			});
		}
	} else {
		const enumDecl = decl as EnumDecl;
		const node = makeNode(ctx, parent, {
			kind: 'enum', label: enumDecl.name, detail: enumDecl.base, span: enumDecl.span,
		});
		ctx.declByName.set(enumDecl.name, node);
		for (const member of enumDecl.members) {
			makeNode(ctx, node, {
				kind: 'enum-member', label: `${member.name} = ${member.value}`, span: member.span,
			});
		}
	}
}

/** Adds an `error` declaration node. */
function addError(ctx: BuildContext, parent: ViewNode, error: ErrorDecl): void {
	const node = makeNode(ctx, parent, {
		kind: 'error', label: error.name, span: error.span,
	});
	ctx.declByName.set(error.name, node);
	node.summaryProse = error.description.map((line) => line.text);
	for (const field of error.fields) addField(ctx, node, field);
}

/** Adds a `const` declaration node. */
function addConst(ctx: BuildContext, parent: ViewNode, constant: ConstDecl): void {
	const node = makeNode(ctx, parent, {
		kind: 'const',
		label: constant.name,
		sig: `: ${printType(constant.type)} = ${constant.rawValue}`,
		span: constant.span,
	});
	ctx.declByName.set(constant.name, node);
	const names: string[] = [];
	typeNames(constant.type, names);
	requestLinks(ctx, node, names);
}

/**
 * Orders components so that a class extending another corpus component
 * follows its parent, with the inheritance depth attached — the ribbon
 * stays a flat list, but subclasses read as an indented tree. Cycle
 * leftovers (mutually extending components) are appended at the end.
 */
function componentHierarchy(
	components: readonly Component[],
): { component: Component; depth: number }[] {
	const byName = new Map(components.map((c) => [c.name, c]));
	const kids = new Map<string, Component[]>();
	const tops: Component[] = [];
	for (const component of byFileOrder(components)) {
		const parent = component.relations.extends;
		if (parent && parent !== component.name && byName.has(parent)) {
			const list = kids.get(parent) ?? [];
			list.push(component);
			kids.set(parent, list);
		} else {
			tops.push(component);
		}
	}
	const byRank = (a: Component, b: Component): number =>
		rankOf(COMPONENT_KIND_RANK, a.kind) - rankOf(COMPONENT_KIND_RANK, b.kind);
	tops.sort(byRank);
	for (const list of kids.values()) list.sort(byRank);
	const out: { component: Component; depth: number }[] = [];
	const seen = new Set<string>();
	const visit = (component: Component, depth: number): void => {
		if (seen.has(component.name)) return;
		seen.add(component.name);
		out.push({ component, depth });
		for (const child of kids.get(component.name) ?? []) visit(child, depth + 1);
	};
	for (const top of tops) visit(top, 0);
	for (const component of byFileOrder(components)) visit(component, 0);
	return out;
}

/** Sorts declarations by file, then source line. */
function byFileOrder<T extends { span: Span }>(items: readonly T[]): T[] {
	return [...items].sort((a, b) =>
		a.span.file < b.span.file ? -1 : a.span.file > b.span.file ? 1
			: a.span.startLine - b.span.startLine);
}

/** True when the span contains the given position. */
function spanContains(span: Span, line: number, col: number): boolean {
	if (line < span.startLine || line > span.endLine) return false;
	if (line === span.startLine && col < span.startCol) return false;
	if (line === span.endLine && col > span.endCol) return false;
	return true;
}

/**
 * Attaches each diagnostic to the best node of its file. Parser spans
 * cover header lines only, not whole blocks, so an exact containing
 * span wins; otherwise the diagnostic goes to the nearest preceding
 * node in document order — the closest enclosing or sibling header.
 * A diagnostic in a file with no nodes at all lands on the first root
 * so it stays visible in the diagnostics panel.
 */
function attachDiagnostics(roots: ViewNode[], diagnostics: Diagnostic[]): void {
	for (const diagnostic of diagnostics) {
		const { file, startLine, startCol } = diagnostic.span;
		let containing: ViewNode | undefined;
		let preceding: ViewNode | undefined;
		const walk = (node: ViewNode): void => {
			if (node.span && node.span.file === file) {
				if (spanContains(node.span, startLine, startCol)) containing = node;
				if (node.span.startLine <= startLine) preceding = node;
			}
			for (const child of node.children) walk(child);
		};
		for (const root of roots) walk(root);
		const target = containing ?? preceding ?? roots[0];
		target?.ownDiagnostics.push(diagnostic);
	}
}

/** Sums own + descendant diagnostic counts into every node. */
function aggregateCounts(node: ViewNode): void {
	node.diagErrors = node.ownDiagnostics.filter((d) => d.severity === 'error').length;
	node.diagWarnings = node.ownDiagnostics.filter((d) => d.severity === 'warning').length;
	for (const child of node.children) {
		aggregateCounts(child);
		node.diagErrors += child.diagErrors;
		node.diagWarnings += child.diagWarnings;
	}
}

/**
 * Turns the queued link requests into `link` children and builds the
 * reverse usage index: every used declaration gets a trailing
 * `used by (n)` group with `←` links back to the places of use.
 */
function resolveLinks(ctx: BuildContext): void {
	const usedBy = new Map<string, ViewNode[]>();
	for (const { node, names, absorbed } of ctx.pendingLinks) {
		for (const name of names) {
			const target = ctx.declByName.get(name);
			if (!target || target === node) continue;
			const link = makeNode(ctx, node, {
				kind: 'link', label: `→ ${name}`, detail: target.kind,
			});
			link.linkTo = target.id;
			if (absorbed) link.absorbed = true;
			const users = usedBy.get(target.id) ?? [];
			users.push(node);
			usedBy.set(target.id, users);
		}
	}
	for (const [targetId, users] of usedBy) {
		const target = ctx.byId.get(targetId);
		if (!target) continue;
		const group = makeNode(ctx, target, {
			kind: 'group', label: `used by (${users.length})`,
		});
		for (const user of users) {
			const back = makeNode(ctx, group, {
				kind: 'link',
				label: `← ${user.label}`,
				detail: user.span ? `${user.span.file}:${user.span.startLine}` : user.kind,
			});
			back.linkTo = user.id;
		}
	}
}

/**
 * Adapts one server snapshot into the ribbon tree. Components are the
 * roots (file then source-line order); other top-level declarations
 * live under collapsed per-kind group nodes appended after them.
 */
export function buildTree(snapshot: SnapshotMessage): ViewTree {
	const ctx: BuildContext = {
		byId: new Map(), parentOf: new Map(),
		declByName: new Map(), pendingLinks: [], symbols: [],
	};
	const holder: ViewNode = {
		id: 'root', kind: 'root', label: '', category: 'structure',
		summaryProse: [], ownDiagnostics: [], diagErrors: 0, diagWarnings: 0, children: [],
	};
	const corpus = snapshot.result.corpus;
	const externals = corpus.components.filter((c) => c.kind === 'external');
	const internals = corpus.components.filter((c) => c.kind !== 'external');
	for (const { component, depth } of componentHierarchy(internals)) {
		addComponent(ctx, holder, component, depth);
	}
	const addGroup = <T extends { span: Span }>(
		label: string,
		items: readonly T[],
		add: (ctx: BuildContext, parent: ViewNode, item: T) => void,
	): void => {
		if (!items.length) return;
		const group = makeNode(ctx, holder, {
			kind: 'group', label: `${label} (${items.length})`,
		});
		for (const item of byFileOrder(items)) add(ctx, group, item);
	};
	if (externals.length) {
		const group = makeNode(ctx, holder, {
			kind: 'group', label: `externals (${externals.length})`,
		});
		for (const { component, depth } of componentHierarchy(externals)) {
			addComponent(ctx, group, component, depth);
		}
	}
	addGroup('types', corpus.types, addTypeDecl);
	addGroup('errors', corpus.errors, addError);
	addGroup('constants', corpus.constants, addConst);
	addGroup('params', corpus.params, addParam);
	addGroup('refs', corpus.refs, addRef);
	addGroup('terms', corpus.terms, addTerm);
	addGroup('buses', corpus.buses, (c, p, bus) => {
		const node = makeNode(c, p, { kind: 'bus', label: bus.name, span: bus.span });
		c.declByName.set(bus.name, node);
	});
	addGroup('channels', corpus.channels, (c, p, channel) => {
		const node = makeNode(c, p, {
			kind: 'channel',
			label: channel.name,
			sig: `: ${printType(channel.envelopeType)} on ${channel.bus}`,
			detail: channel.delivery ? `delivery: ${channel.delivery}` : undefined,
			span: channel.span,
		});
		c.declByName.set(channel.name, node);
		const names: string[] = [channel.bus];
		typeNames(channel.envelopeType, names);
		requestLinks(c, node, names);
	});
	addGroup('events', corpus.events, (c, p, event) => {
		const node = makeNode(c, p, {
			kind: 'event',
			label: event.name,
			sig: `: ${printType(event.payloadType)} on ${event.channel}`,
			span: event.span,
		});
		c.declByName.set(event.name, node);
		const names: string[] = [event.channel];
		typeNames(event.payloadType, names);
		requestLinks(c, node, names);
	});
	resolveLinks(ctx);
	for (const [name, node] of ctx.declByName) {
		ctx.symbols.push({
			name, id: node.id, kind: node.kind, file: node.file, line: node.span?.startLine,
		});
	}
	ctx.symbols.sort((a, b) => a.name.localeCompare(b.name));
	// Detach the synthetic holder: its children are the ribbon roots.
	const roots = holder.children;
	for (const root of roots) ctx.parentOf.delete(root.id);
	attachDiagnostics(roots, snapshot.result.diagnostics);
	for (const root of roots) aggregateCounts(root);
	return { roots, byId: ctx.byId, parentOf: ctx.parentOf, symbols: ctx.symbols };
}

/**
 * Source-line range of a node's whole block. Parser spans cover header
 * lines only, so the end is the maximum end line over the node and all
 * its same-file descendants. Undefined for nodes without a span (links,
 * groups).
 */
export function nodeSourceRange(
	node: ViewNode,
): { file: string; startLine: number; endLine: number } | undefined {
	if (!node.span) return undefined;
	const file = node.span.file;
	let endLine = node.span.endLine;
	const walk = (current: ViewNode): void => {
		if (current.span && current.span.file === file) {
			endLine = Math.max(endLine, current.span.endLine);
		}
		for (const child of current.children) walk(child);
	};
	walk(node);
	return { file, startLine: node.span.startLine, endLine };
}

/**
 * Best node for a source position: the deepest node whose span contains
 * the line, else the nearest preceding node in document order — the
 * same heuristic diagnostics attachment uses.
 */
export function nodeAtLine(tree: ViewTree, file: string, line: number): ViewNode | undefined {
	let containing: ViewNode | undefined;
	let preceding: ViewNode | undefined;
	const walk = (node: ViewNode): void => {
		if (node.span && node.span.file === file) {
			if (node.span.startLine <= line && line <= node.span.endLine) containing = node;
			if (node.span.startLine <= line) preceding = node;
		}
		for (const child of node.children) walk(child);
	};
	for (const root of tree.roots) walk(root);
	return containing ?? preceding;
}

/**
 * Section kinds absorbed into the expanded column's header: shown there
 * next to the parent's name, and dropped from the child row list.
 */
export const HEADER_SECTIONS: ReadonlySet<string> = new Set(['uses', 'guarantees', 'visibility']);

/**
 * Children of a node with hidden categories filtered out, along with
 * everything the column header absorbs: the header sections themselves
 * and the link rows generated from relations and `uses` dependencies.
 */
export function visibleChildren(node: ViewNode, hidden: ReadonlySet<ContentCategory>): ViewNode[] {
	return node.children.filter(
		(child) => !hidden.has(child.category)
			&& !HEADER_SECTIONS.has(child.kind)
			&& !child.absorbed);
}
