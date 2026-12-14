/**
 * Resolver: merges per-file parses into one corpus and resolves names.
 * Deeper semantic checks (the language spec's §18 catalog) belong to a
 * linter built on the result, not here.
 */

import type {
	Component, Corpus, Diagnostic, FileParse, Operation, ParamDecl,
	ParseResult, Section, SectionLine, Span, TypeExpr,
} from './types.mjs';
import { TYPESCRIPT, dialectOf } from './dialect.mjs';
import type { Dialect } from './dialect.mjs';

/** Shorthand for an error diagnostic. */
function err(span: Span, code: string, message: string): Diagnostic {
	return { severity: 'error', code, message, span };
}

/** Mutable resolution context shared by the walk. */
interface Ctx {
	corpus: Corpus;
	/** The corpus's reference language (§4): the source of its built-in type names. */
	dialect: Dialect;
	diagnostics: Diagnostic[];
	componentNames: Set<string>;
	typeNames: Set<string>;
	errorNames: Set<string>;
	eventChannels: Map<string, string>;
	channelNames: Set<string>;
	refNames: Set<string>;
	labelSpans: Map<string, Span>;
}

/** Collects every section of an operation matching a kind. */
function sectionsOf(op: Operation, kind: string): Section[] {
	return op.sections.filter(s => s.kind === kind);
}

/** Extracts the comma/pipe-separated names a list section carries. */
function listEntries(section: Section): string[] {
	const out: string[] = [];
	for (const line of section.lines) {
		if (line.kind !== 'prose') continue;
		for (const part of line.text.split(/[|,]/)) {
			const name = part.trim();
			if (name !== '') out.push(name);
		}
	}
	return out;
}

/** Walks every SectionLine of a section tree, depth-first. */
function walkLines(lines: SectionLine[], visit: (line: SectionLine) => void): void {
	for (const line of lines) {
		visit(line);
		if (line.kind === 'step') {
			walkLines(line.children, visit);
			const action = 'action' in line.step ? line.step.action : undefined;
			if (action) visit(action);
		}
	}
}

/** All operation-shaped members of a component, accessors included. */
function allOperations(component: Component): Operation[] {
	const ops: Operation[] = [...component.operations, ...component.listeners];
	if (component.lifecycle.init) ops.push(component.lifecycle.init);
	if (component.lifecycle.deinit) ops.push(component.lifecycle.deinit);
	for (const prop of component.properties) ops.push(...prop.accessors);
	return ops;
}

/** Records a label definition, reporting duplicates (§3.5). */
function defineLabel(ctx: Ctx, name: string, span: Span): void {
	const existing = ctx.labelSpans.get(name);
	if (existing) {
		ctx.diagnostics.push({
			severity: 'error', code: 'duplicate-label',
			message: `Label #${name} is defined more than once in the corpus (§3.5).`,
			span, related: [{ span: existing, message: 'first definition' }],
		});
		return;
	}
	ctx.labelSpans.set(name, span);
	ctx.corpus.labels.push({ name, span });
}

/** Checks one type expression against the declared catalogs (§18). */
function checkType(ctx: Ctx, type: TypeExpr, span: Span, scope: ReadonlySet<string>): void {
	switch (type.kind) {
		case 'named': {
			const name = type.name;
			if (/^[A-Z]/.test(name)
				&& !ctx.typeNames.has(name)
				&& !ctx.componentNames.has(name)
				&& !ctx.dialect.builtinTypes.has(name)
				&& !scope.has(name)) {
				ctx.diagnostics.push(err(span, 'undeclared-type',
					`Type '${name}' is not declared anywhere in the corpus (§18).`));
			}
			for (const arg of type.args ?? []) checkType(ctx, arg, span, scope);
			break;
		}
		case 'union': for (const m of type.members) checkType(ctx, m, span, scope); break;
		case 'optional': checkType(ctx, type.inner, span, scope); break;
		case 'array': checkType(ctx, type.element, span, scope); break;
		case 'fn':
			for (const p of type.params) checkType(ctx, p, span, scope);
			checkType(ctx, type.returns, span, scope);
			break;
		default: break;
	}
}

/** Checks that a referenced error name is declared (§6.1). */
function checkError(ctx: Ctx, name: string, span: Span): void {
	if (name === 'error' || name === '*') return;
	if (!ctx.errorNames.has(name)) {
		ctx.diagnostics.push(err(span, 'undeclared-error',
			`Error '${name}' is not declared with 'error' (§6.1).`));
	}
}

/**
 * Resolves a form-2 parameter through the §5.6 scope chain:
 * component dictionary, this file's entries, then the whole corpus.
 */
function resolveParamType(
	ctx: Ctx, name: string, component: Component,
	fileParams: ParamDecl[], span: Span,
): TypeExpr | undefined {
	const local = component.params.find(p => p.name === name);
	if (local) return local.type;
	const inFile = fileParams.find(p => p.name === name);
	if (inFile) return inFile.type;
	const corpusWide = ctx.corpus.params.filter(p => p.name === name);
	if (corpusWide.length === 0) {
		ctx.diagnostics.push(err(span, 'undeclared-param',
			`Parameter '${name}' has no type and no 'param ${name}' dictionary entry (§5.6).`));
		return undefined;
	}
	const distinct = new Set(corpusWide.map(p => JSON.stringify(p.type)));
	if (distinct.size > 1) {
		ctx.diagnostics.push(err(span, 'ambiguous-param',
			`Parameter '${name}' resolves to entries of different types in several files (§5.6).`));
		return undefined;
	}
	return (corpusWide[0] as ParamDecl).type;
}

/** Adds a name to a string list once, preserving insertion order. */
function addOnce(list: string[], name: string): void {
	if (!list.includes(name)) list.push(name);
}

/** Resolves one operation: effective lists, errors, types (§6, §12). */
function resolveOperation(
	ctx: Ctx, component: Component, op: Operation,
	fileParams: ParamDecl[], scope: ReadonlySet<string>,
): void {
	const opScope = new Set([...scope, ...op.typeParams]);

	for (const param of op.parameters) {
		if (op.intent === 'when' || op.intent === 'set') continue;
		if (param.type) checkType(ctx, param.type, param.span, opScope);
		else if (param.name !== '') {
			param.resolvedType = resolveParamType(ctx, param.name, component, fileParams, param.span);
		}
	}
	if (op.returnType) checkType(ctx, op.returnType, op.span, opScope);
	for (const fail of op.onFail) {
		if (fail.kind === 'named') checkError(ctx, fail.name, op.span);
	}

	for (const fail of op.onFail) {
		if (fail.kind === 'named') addOnce(op.effective.returnedErrors, fail.name);
	}
	for (const section of sectionsOf(op, 'throws')) {
		for (const name of listEntries(section)) {
			checkError(ctx, name, section.span);
			addOnce(op.effective.throws, name);
		}
	}
	for (const section of sectionsOf(op, 'emits')) {
		for (const name of listEntries(section)) {
			if (!ctx.eventChannels.has(name)) {
				ctx.diagnostics.push(err(section.span, 'undeclared-event',
					`Event '${name}' is not declared with 'event' (§7).`));
			}
			addOnce(op.effective.emits, name);
		}
	}

	for (const section of op.sections) {
		walkLines(section.lines, line => {
			if (line.kind === 'prose') {
				if (line.label) defineLabel(ctx, line.label, line.span);
				const stateIs = /^state is\s+(.+)$/.exec(line.text);
				if (stateIs && section.kind === 'requires') {
					addOnce(component.effective.stateGraph.states, (stateIs[1] as string).trim());
				}
				return;
			}
			if (line.kind !== 'step') return;
			if (line.label) defineLabel(ctx, line.label, line.span);
			const step = line.step;
			switch (step.step) {
				case 'throw':
					checkError(ctx, step.error, line.span);
					addOnce(op.effective.throws, step.error);
					break;
				case 'fail-with':
					checkError(ctx, step.error, line.span);
					addOnce(op.effective.returnedErrors, step.error);
					break;
				case 'on':
					checkError(ctx, step.error, line.span);
					break;
				case 'emit':
					if (!ctx.eventChannels.has(step.event)) {
						ctx.diagnostics.push(err(line.span, 'undeclared-event',
							`Event '${step.event}' is not declared with 'event' (§7).`));
					}
					addOnce(op.effective.emits, step.event);
					break;
				case 'call':
					if (!['self', 'super', 'stdlib', ''].includes(step.target)) {
						if (!ctx.componentNames.has(step.target)) {
							ctx.diagnostics.push(err(line.span, 'undeclared-component',
								`Call target '${step.target}' is not a declared component (§8.2).`));
						} else {
							addOnce(component.effective.dependencies, step.target);
						}
					}
					break;
				case 'use':
					if (!ctx.componentNames.has(step.component)) {
						ctx.diagnostics.push(err(line.span, 'undeclared-component',
							`'use' target '${step.component}' is not a declared component (§13).`));
					} else {
						addOnce(component.effective.dependencies, step.component);
					}
					break;
				case 'convert':
					checkType(ctx, step.type, line.span, opScope);
					break;
				case 'transition': {
					const graph = component.effective.stateGraph;
					addOnce(graph.states, step.state);
					break;
				}
				default: break;
			}
		});
	}

	if (op.delegates) {
		const target = op.delegates.target.split('.')[0] as string;
		if (!ctx.componentNames.has(target)) {
			ctx.diagnostics.push(err(op.span, 'undeclared-component',
				`Delegation target '${op.delegates.target}' names no declared component (§11.5).`));
		} else {
			addOnce(component.effective.dependencies, target);
		}
	}
}

/** Resolves one merged component (§8–§17). */
function resolveComponent(ctx: Ctx, component: Component, fileParams: ParamDecl[]): void {
	const scope = new Set<string>();

	for (const rel of [
		component.relations.extends,
		...component.relations.implements,
		...component.relations.satisfies,
		...component.relations.follows,
	]) {
		if (rel && !ctx.componentNames.has(rel)) {
			ctx.diagnostics.push(err(component.span, 'undeclared-component',
				`'${component.name}' relates to undeclared component '${rel}' (§15.1).`));
		}
	}

	for (const prop of component.properties) {
		if (prop.type) {
			checkType(ctx, prop.type, prop.span, scope);
			if ((prop.declKind === 'tool' || prop.declKind === 'part') && prop.type.kind === 'named') {
				if (ctx.componentNames.has(prop.type.name)) {
					addOnce(component.effective.dependencies, prop.type.name);
				}
			}
		}
	}

	for (const section of component.sections) {
		if (section.kind === 'uses') {
			for (const name of listEntries(section)) {
				if (name === 'none') continue;
				if (!ctx.componentNames.has(name)) {
					ctx.diagnostics.push(err(section.span, 'undeclared-component',
						`'uses:' entry '${name}' is not a declared component (§8.2).`));
				} else {
					addOnce(component.effective.dependencies, name);
				}
			}
		}
		if (section.kind === 'listens') {
			for (const name of listEntries(section)) {
				if (!ctx.channelNames.has(name)) {
					ctx.diagnostics.push(err(section.span, 'undeclared-channel',
						`'listens:' entry '${name}' is not a declared channel (§7, §17).`));
				} else {
					addOnce(component.effective.listensChannels, name);
				}
			}
		}
		if (section.kind === 'states') {
			for (const line of section.lines) {
				if (line.kind !== 'prose' && line.kind !== 'step') continue;
				const text = line.kind === 'prose' ? line.text : line.text;
				const chain = text.split('->').map(s => s.trim()).filter(s => s !== '');
				if (chain.length < 2) continue;
				const graph = component.effective.stateGraph;
				for (let i = 0; i < chain.length; i++) {
					addOnce(graph.states, chain[i] as string);
					if (i > 0) graph.edges.push([chain[i - 1] as string, chain[i] as string]);
				}
			}
		}
		walkLines(section.lines, line => {
			if ((line.kind === 'prose' || line.kind === 'step') && line.label) {
				defineLabel(ctx, line.label, line.span);
			}
		});
	}

	for (const listener of component.listeners) {
		const channel = ctx.eventChannels.get(listener.name);
		if (channel === undefined) {
			ctx.diagnostics.push(err(listener.span, 'undeclared-event',
				`'when ${listener.name}' handles an event that is not declared (§7, §17).`));
		} else {
			addOnce(component.effective.listensChannels, channel);
		}
	}

	for (const scenario of component.scenarios) {
		const opNames = new Set(component.operations.filter(o => o.intent === 'op').map(o => o.name));
		walkLines(scenario.lines, line => {
			if (line.kind === 'step' && line.step.step === 'call'
				&& (line.step.target === 'self' || line.step.target === '')
				&& !opNames.has(line.step.method)) {
				ctx.diagnostics.push(err(line.span, 'undeclared-op',
					`Scenario '${scenario.name}' calls '.${line.step.method}', which is not an op of ${component.name} (§12.5).`));
			}
		});
	}

	for (const desc of component.description) {
		if (desc.label) defineLabel(ctx, desc.label, desc.span);
	}

	for (const op of allOperations(component)) {
		resolveOperation(ctx, component, op, fileParams, scope);
	}

	const graph = component.effective.stateGraph;
	for (const [from, to] of graph.edges) {
		addOnce(graph.states, from);
		addOnce(graph.states, to);
	}
}

/**
 * Merges `continued` fragments into their head component (§8).
 * Returns the merged list; fragments without a head produce an error.
 */
function mergeContinued(files: FileParse[], diagnostics: Diagnostic[]): Component[] {
	const heads = new Map<string, Component>();
	const fragments: Component[] = [];
	const order: Component[] = [];

	for (const file of files) {
		for (const component of file.components) {
			if (component.continued) {
				fragments.push(component);
				continue;
			}
			const existing = heads.get(component.name);
			if (existing) {
				diagnostics.push({
					severity: 'error', code: 'duplicate-component',
					message: `Component '${component.name}' is declared twice without 'continued' (§8).`,
					span: component.span,
					related: [{ span: existing.span, message: 'first declaration' }],
				});
				continue;
			}
			heads.set(component.name, component);
			order.push(component);
		}
	}

	for (const fragment of fragments) {
		const head = heads.get(fragment.name);
		if (!head) {
			diagnostics.push(err(fragment.span, 'continued-without-head',
				`'${fragment.name} continued' has no head declaration (§8).`));
			continue;
		}
		if (head.kind !== fragment.kind) {
			diagnostics.push(err(fragment.span, 'continued-kind-mismatch',
				`Fragment of '${fragment.name}' declares kind '${fragment.kind}', the head is '${head.kind}' (§8).`));
		}
		head.continued = true;
		head.properties.push(...fragment.properties);
		head.operations.push(...fragment.operations);
		head.listeners.push(...fragment.listeners);
		head.sections.push(...fragment.sections);
		head.scenarios.push(...fragment.scenarios);
		head.params.push(...fragment.params);
		head.refs.push(...fragment.refs);
		head.terms.push(...fragment.terms);
	}
	return order;
}

/**
 * Resolves the whole corpus from per-file parses: merge, catalogs,
 * name resolution, effective-list unions. Never throws.
 */
export function resolve(files: FileParse[]): ParseResult {
	const diagnostics: Diagnostic[] = files.flatMap(f => f.diagnostics);
	const corpus: Corpus = {
		referenceLang: 'TypeScript',
		components: [],
		types: files.flatMap(f => f.types),
		constants: files.flatMap(f => f.constants),
		errors: files.flatMap(f => f.errors),
		params: files.flatMap(f => f.params),
		refs: files.flatMap(f => f.refs),
		terms: files.flatMap(f => f.terms),
		buses: files.flatMap(f => f.buses),
		channels: files.flatMap(f => f.channels),
		events: files.flatMap(f => f.events),
		labels: [],
	};

	// The main-file rule (§2): one file may carry corpus-wide directives.
	const directiveFiles = files.filter(f => f.referenceLang !== undefined);
	if (directiveFiles.length > 1) {
		for (const extra of directiveFiles.slice(1)) {
			diagnostics.push(err((extra.referenceLang as { span: Span }).span, 'two-main-files',
				'Two files carry a corpus-wide directive; only one main file is allowed (§2).'));
		}
	}
	if (directiveFiles.length > 0) {
		const main = directiveFiles[0] as FileParse;
		corpus.mainFile = main.path;
		corpus.referenceLang = (main.referenceLang as { value: string }).value;
		if (dialectOf(corpus.referenceLang) === undefined) {
			diagnostics.push({
				severity: 'warning',
				code: 'unknown-reference-lang',
				message: `No type vocabulary is known for reference lang '${corpus.referenceLang}'; TypeScript's is used (§4).`,
				span: (main.referenceLang as { span: Span }).span,
			});
		}
	}

	corpus.components = mergeContinued(files, diagnostics);

	const ctx: Ctx = {
		corpus, diagnostics,
		dialect: dialectOf(corpus.referenceLang) ?? TYPESCRIPT,
		componentNames: new Set(corpus.components.map(c => c.name)),
		typeNames: new Set(corpus.types.map(t => t.name)),
		errorNames: new Set(corpus.errors.map(e => e.name)),
		eventChannels: new Map(corpus.events.map(e => [e.name, e.channel])),
		channelNames: new Set(corpus.channels.map(c => c.name)),
		refNames: new Set(corpus.refs.map(r => r.name)),
		labelSpans: new Map(),
	};

	// Declared-catalog checks for messaging (§7).
	const busNames = new Set(corpus.buses.map(b => b.name));
	for (const channel of corpus.channels) {
		if (!busNames.has(channel.bus)) {
			diagnostics.push(err(channel.span, 'undeclared-bus',
				`Channel '${channel.name}' runs over undeclared bus '${channel.bus}' (§7).`));
		}
		checkType(ctx, channel.envelopeType, channel.span, new Set());
	}
	for (const event of corpus.events) {
		if (!ctx.channelNames.has(event.channel)) {
			diagnostics.push(err(event.span, 'undeclared-channel',
				`Event '${event.name}' travels via undeclared channel '${event.channel}' (§7).`));
		}
		checkType(ctx, event.payloadType, event.span, new Set());
	}

	// Type declarations: field types and REF pointers.
	for (const type of corpus.types) {
		const scope = new Set('typeParams' in type ? type.typeParams : []);
		if (type.declKind === 'type') checkType(ctx, type.base, type.span, scope);
		if (type.declKind === 'struct') {
			for (const field of type.fields) {
				if (field.type) checkType(ctx, field.type, field.span, scope);
			}
			if (type.open && (type.open.placeholder === 'REF' || type.open.placeholder === 'NT')) {
				checkRef(ctx, type.open.ref, type.span);
			}
		}
	}
	for (const constant of corpus.constants) checkType(ctx, constant.type, constant.span, new Set());
	for (const param of corpus.params) checkType(ctx, param.type, param.span, new Set());
	for (const error of corpus.errors) {
		for (const field of error.fields) {
			if (field.type) checkType(ctx, field.type, field.span, new Set());
		}
	}

	for (const file of files) {
		for (const component of corpus.components) {
			// Resolve each component once, in the context of the file that
			// declared its head — that file's params are its middle scope.
			if (component.span.file !== file.path) continue;
			for (const param of component.params) {
				checkType(ctx, param.type, param.span, new Set());
			}
			resolveComponent(ctx, component, file.params);
		}
	}

	// SEE references (§3.5) and REF/NT pointers (§3.6) across all text.
	for (const file of files) {
		scanTextReferences(ctx, file);
	}

	return { corpus, diagnostics };
}

/** Reports a REF/NT pointer whose note does not exist (§5.7). */
function checkRef(ctx: Ctx, name: string, span: Span): void {
	if (!ctx.refNames.has(name)) {
		ctx.diagnostics.push(err(span, 'undeclared-ref',
			`REF/NT points to note '${name}', which is not declared with 'ref' (§5.7).`));
	}
}

/** Scans a file's model text for SEE.<label> and REF./NT. markers. */
function scanTextReferences(ctx: Ctx, file: FileParse): void {
	const visitText = (text: string, span: Span): void => {
		for (const m of text.matchAll(/\bSEE\.([A-Za-z][A-Za-z0-9_]*)/g)) {
			const name = m[1] as string;
			if (!ctx.labelSpans.has(name)) {
				ctx.diagnostics.push(err(span, 'undefined-see-target',
					`SEE.${name} references a label that is never defined (§3.5).`));
			}
		}
		for (const m of text.matchAll(/\b(?:REF|NT)\.([A-Za-z][A-Za-z0-9_]*)/g)) {
			checkRef(ctx, m[1] as string, span);
		}
	};
	for (const component of file.components) {
		for (const section of component.sections) {
			walkLines(section.lines, line => {
				if (line.kind === 'prose' || line.kind === 'step') visitText(line.text, line.span);
			});
		}
		for (const op of allOperations(component)) {
			for (const section of op.sections) {
				walkLines(section.lines, line => {
					if (line.kind === 'prose' || line.kind === 'step') visitText(line.text, line.span);
				});
			}
		}
	}
}
