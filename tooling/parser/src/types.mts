/**
 * Public output model of the hhhop parser.
 *
 * Everything here is plain serializable data: no methods, no class
 * instances, no cycles — parent→child references only; cross-links (a
 * resolved type, a call target) are by name, never by object reference.
 * `JSON.stringify(result)` must always work.
 *
 * Positions are 1-based (lines and columns). A language-server adapter
 * converts to LSP's 0-based positions on its side.
 */

/** A corpus: relative POSIX paths (`a/b.hhhop`) mapped to file content. */
export type SourceCorpus = ReadonlyMap<string, string>;

/** Source range of a node; 1-based, end-inclusive columns. */
export interface Span {
	file: string;
	startLine: number;
	startCol: number;
	endLine: number;
	endCol: number;
}

/** Diagnostic severity — the two levels of the language spec §18. */
export type Severity = 'error' | 'warning';

/** Additional location attached to a diagnostic (e.g. the other duplicate). */
export interface RelatedInfo {
	span: Span;
	message: string;
}

/** One collected problem; the parser never throws on bad input. */
export interface Diagnostic {
	severity: Severity;
	/** Stable kebab-case code, e.g. `duplicate-label`; tooling keys on it. */
	code: string;
	message: string;
	span: Span;
	related?: RelatedInfo[];
}

/** Positional placeholder markers of the language spec §3.6. */
export type PlaceholderWord = 'TBD' | 'IMPL' | 'IDC' | 'IDK' | 'PICK';

/** A placeholder value: either positional, or a REF/NT pointer to a note. */
export type Placeholder =
	| { placeholder: PlaceholderWord }
	| { placeholder: 'REF' | 'NT'; ref: string };

/** A type expression — small AST mirroring language spec §4–§5. */
export type TypeExpr =
	| { kind: 'named'; name: string; args?: TypeExpr[] }
	| { kind: 'union'; members: TypeExpr[] }
	| { kind: 'optional'; inner: TypeExpr }
	| { kind: 'array'; element: TypeExpr }
	| { kind: 'fn'; params: TypeExpr[]; returns: TypeExpr }
	| { kind: 'literal'; value: string }
	| { kind: 'self' }
	| { kind: 'Self' }
	| { kind: 'placeholder'; value: Placeholder };

/** A line of free prose (language spec §3.3), kept verbatim. */
export interface ProseLine {
	kind: 'prose';
	text: string;
	span: Span;
	label?: string;
}

/** A reference-language fragment (language spec §3.4). */
export interface FenceLine {
	kind: 'fence';
	language?: string;
	content: string;
	span: Span;
}

/** A constraint line under a `type`, struct field, or `param` (§5.1). */
export type ConstraintLine =
	| { kind: 'constraint'; name: string; args: string[]; span: Span }
	| ProseLine;

/** One step of the §13 vocabulary, discriminated by `step`. */
export type Step =
	| { step: 'call'; target: string; method: string; args: string }
	| { step: 'use'; component: string; prose?: string }
	| { step: 'convert'; value: string; type: TypeExpr; raw: string }
	| { step: 'if'; condition: string; action?: StepLine }
	| { step: 'else'; action?: StepLine }
	| { step: 'iterate'; subject: string; element?: string; parallel: boolean }
	| { step: 'parallel' }
	| { step: 'throw'; error: string; prose?: string }
	| { step: 'emit'; event: string; payload?: string }
	| { step: 'fail-with'; error: string }
	| { step: 'return'; value?: string }
	| { step: 'on'; error: string; action?: StepLine }
	| { step: 'transition'; state: string }
	| { step: 'super'; method?: string; args: string };

/** A formal step line, with its label and indented body. */
export interface StepLine {
	kind: 'step';
	step: Step;
	/** The full original text of the line, for tooling and hovers. */
	text: string;
	label?: string;
	span: Span;
	children: SectionLine[];
}

/** A placeholder standing where a member or a line would go (§3.6). */
export interface PlaceholderLine {
	kind: 'placeholder';
	value: Placeholder;
	span: Span;
}

/** Any line of a contract section's content. */
export type SectionLine = ProseLine | FenceLine | StepLine | PlaceholderLine;

/** One contract section (§12); repeated blocks are concatenated. */
export interface Section {
	kind: string;
	/** Named guarantee (`guarantees purity`) or `one of` marker, when present. */
	modifier?: string;
	span: Span;
	lines: SectionLine[];
}

/** A worked scenario in a component-level `example:` section (§12.5). */
export interface Scenario {
	name: string;
	span: Span;
	lines: SectionLine[];
}

/** Default value of a parameter or struct field (§11.2). */
export type DefaultValue =
	| { kind: 'literal'; raw: string }
	| { kind: 'enum-member'; enum: string; member: string }
	| { kind: 'fence'; content: string }
	| { kind: 'prose'; text: string }
	| { kind: 'placeholder'; value: Placeholder };

/** One parameter of an operation header (§11.2). */
export interface Parameter {
	name: string;
	span: Span;
	/** Declared inline; absent in form 2 before resolution. */
	type?: TypeExpr;
	/** Filled by the resolver from the `param` dictionary for form 2. */
	resolvedType?: TypeExpr;
	optional: boolean;
	byRef: boolean;
	default?: DefaultValue;
}

/** Member kinds an operation-shaped declaration can have. */
export type OperationIntent =
	| 'op' | 'fn' | 'hlpr' | 'init' | 'deinit' | 'get' | 'set' | 'when';

/** An operation, function, helper, lifecycle member, accessor, or handler. */
export interface Operation {
	intent: OperationIntent;
	name: string;
	span: Span;
	typeParams: string[];
	parameters: Parameter[];
	/** Absent means `-> void` (§11.1); `init`/`deinit` declare none at all. */
	returnType?: TypeExpr;
	deferred: boolean;
	view: boolean;
	returnsSelf: boolean;
	/** `on fail` list of the header (§6.3). */
	onFail: TypeExpr[];
	/** `op x delegates Component.op` (§11.5). */
	delegates?: { target: string };
	/** Bare header under `extends` — an override (§15.2). */
	override: boolean;
	/** `when` filter condition, or `otherwise` (§17). */
	filter?: { condition: string } | { otherwise: true };
	sections: Section[];
	effective: {
		/** §6.2 union of the declared forms (no transitive inheritance). */
		throws: string[];
		/** §6.3 union of `on fail` and body `fail with`. */
		returnedErrors: string[];
		/** §12.7 union of `emits:` and body `emit`. */
		emits: string[];
	};
}

/** Property declarators of §9. */
export type PropertyKind = 'state' | 'prop' | 'readonly' | 'tool' | 'part';

/** A component property (§9), with optional accessors (§9.1). */
export interface Property {
	declKind: PropertyKind;
	name: string;
	span: Span;
	type?: TypeExpr;
	/** `supplied` | `managed` ownership modifier (§9). */
	ownership?: 'supplied' | 'managed';
	constraints: ConstraintLine[];
	prose?: string;
	accessors: Operation[];
}

/** Component kinds of §8, plus `interface` (§15.3). */
export type ComponentKind =
	| 'class' | 'api' | 'component' | 'executable' | 'service'
	| 'utility' | 'external' | 'pattern' | 'app' | 'interface';

/** One component of the corpus, fragments merged (§8 `continued`). */
export interface Component {
	kind: ComponentKind;
	name: string;
	span: Span;
	description: ProseLine[];
	relations: {
		extends?: string;
		implements: string[];
		satisfies: string[];
		follows: string[];
	};
	/** True when this declaration was assembled from `continued` fragments. */
	continued: boolean;
	properties: Property[];
	lifecycle: { init?: Operation; deinit?: Operation };
	operations: Operation[];
	listeners: Operation[];
	sections: Section[];
	scenarios: Scenario[];
	params: ParamDecl[];
	refs: RefDecl[];
	terms: TermDecl[];
	effective: {
		dependencies: string[];
		listensChannels: string[];
		stateGraph: { states: string[]; edges: [string, string][] };
	};
}

/** A `type` declaration: base plus constraint lines (§5.1). */
export interface TypeAliasDecl {
	declKind: 'type';
	name: string;
	span: Span;
	typeParams: string[];
	base: TypeExpr;
	constraints: ConstraintLine[];
}

/** One field of a `struct` (§5.4). */
export interface StructField {
	name: string;
	span: Span;
	type?: TypeExpr;
	optional: boolean;
	default?: DefaultValue;
	prose?: string;
	constraints: ConstraintLine[];
}

/** A `struct` declaration (§5.4). */
export interface StructDecl {
	declKind: 'struct';
	name: string;
	span: Span;
	typeParams: string[];
	fields: StructField[];
	/** A trailing placeholder line — an open struct (§3.6). */
	open?: Placeholder;
}

/** An `enum` declaration (§5.3). */
export interface EnumDecl {
	declKind: 'enum';
	name: string;
	span: Span;
	base: 'string' | 'integer';
	members: { name: string; value: string; span: Span }[];
}

/** Any named type declaration. */
export type TypeDecl = TypeAliasDecl | StructDecl | EnumDecl;

/** A `const` declaration (§5.5); the value is kept raw. */
export interface ConstDecl {
	name: string;
	span: Span;
	type: TypeExpr;
	rawValue: string;
}

/** An `error` declaration (§6.1). */
export interface ErrorDecl {
	name: string;
	span: Span;
	fields: StructField[];
	description: ProseLine[];
}

/** A `param` dictionary entry (§5.6). */
export interface ParamDecl {
	name: string;
	span: Span;
	type: TypeExpr;
	constraints: ConstraintLine[];
}

/** A `ref` note (§5.7). */
export interface RefDecl {
	name: string;
	span: Span;
	lines: SectionLine[];
}

/** A `term` declaration (§5.11). */
export interface TermDecl {
	name: string;
	forms: string[];
	span: Span;
	lines: SectionLine[];
}

/** A `bus` declaration (§7). */
export interface BusDecl {
	name: string;
	span: Span;
}

/** A `channel` declaration (§7). */
export interface ChannelDecl {
	name: string;
	span: Span;
	envelopeType: TypeExpr;
	bus: string;
	/** `delivery:` value, when the section is present (§7). */
	delivery?: string;
}

/** An `event` declaration (§7). */
export interface EventDecl {
	name: string;
	span: Span;
	payloadType: TypeExpr;
	channel: string;
}

/** A `#Name` label definition (§3.5). */
export interface LabelDecl {
	name: string;
	span: Span;
}

/** The resolved corpus — the parse's principal product. */
export interface Corpus {
	/** Value of `reference lang`; defaults to `TypeScript` (§4). */
	referenceLang: string;
	/** The main file (§2); absent when no file carries a directive. */
	mainFile?: string;
	components: Component[];
	types: TypeDecl[];
	constants: ConstDecl[];
	errors: ErrorDecl[];
	params: ParamDecl[];
	refs: RefDecl[];
	terms: TermDecl[];
	buses: BusDecl[];
	channels: ChannelDecl[];
	events: EventDecl[];
	labels: LabelDecl[];
}

/** What `parseCorpus` returns. */
export interface ParseResult {
	corpus: Corpus;
	diagnostics: Diagnostic[];
}

/** Kinds a logical line can have after lexing. */
export type LineKind = 'declaration' | 'prose' | 'fence';

/** One logical line of a lexed file. */
export interface LogicalLine {
	indent: number;
	/** Comment-stripped text; for fences, the dedented content. */
	text: string;
	span: Span;
	lineKind: LineKind;
	label?: string;
	/** Fence language tag, multi-line form only (§3.4). */
	fenceLanguage?: string;
}

/** Result of lexing one file. */
export interface LexedFile {
	path: string;
	lines: LogicalLine[];
	diagnostics: Diagnostic[];
}

/** Result of structurally parsing one file — unresolved. */
export interface FileParse {
	path: string;
	referenceLang?: { value: string; span: Span };
	components: Component[];
	types: TypeDecl[];
	constants: ConstDecl[];
	errors: ErrorDecl[];
	params: ParamDecl[];
	refs: RefDecl[];
	terms: TermDecl[];
	buses: BusDecl[];
	channels: ChannelDecl[];
	events: EventDecl[];
	diagnostics: Diagnostic[];
}
