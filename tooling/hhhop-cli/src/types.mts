/**
 * Type declarations for the hhhop parser, linter and CLI.
 *
 * Mirrors `lab/hhhop/ast.hhhop` — the hhhop specification of this very parser.
 * Names are kept identical to the spec so the two can be read side by side.
 */

// ------------------------------------------------------------- scalar types

/** Path of a source file as given to the loader. */
export type FilePath = string;
/** 1-based line number. */
export type LineNumber = number;
/** 1-based column number, counted in characters. */
export type ColumnNumber = number;
/** Nesting level, 0 = top level. */
export type IndentDepth = number;
/** Name of a declaration, member or parameter. */
export type Identifier = string;
/** The Name in `#Name`, stored without the hash. */
export type LabelName = string;
/** State-machine state name; may contain spaces. */
export type StateName = string;
/** Verbatim source fragment. */
export type RawText = string;
/** Value of `reference lang`. */
export type LangName = string;

/** Reference language assumed when the directive is absent (spec §4). */
export const DEFAULT_REFERENCE_LANG: LangName = 'TypeScript';

// -------------------------------------------------------- positions and spans

/** A point in a source file. */
export interface Position {
	line: LineNumber;
	column: ColumnNumber;
}

/** An inclusive range in one source file. */
export interface Span {
	file: FilePath;
	start: Position;
	end: Position;
}

// ---------------------------------------------------------------- diagnostics

/** Diagnostic severity. */
export type Severity = 'error' | 'warning' | 'info';

/** Syntactic diagnostic codes — the parser's whole vocabulary (ast.hhhop). */
export type ParserDiagnosticCode =
	| 'mixedIndentation'
	| 'inconsistentIndent'
	| 'unexpectedIndent'
	| 'danglingContinuation'
	| 'unterminatedFence'
	| 'unknownTopLevel'
	| 'malformedDeclaration'
	| 'duplicateReferenceLang'
	| 'unknownMember'
	| 'malformedHeader'
	| 'malformedParameter'
	| 'malformedTypeExpression'
	| 'unknownSection'
	| 'sectionOutsideMember'
	| 'malformedNamedGuarantee'
	| 'malformedConstraint'
	| 'malformedEnumMember'
	| 'malformedStructField'
	| 'malformedTransition'
	| 'malformedStep'
	| 'proseWithoutTilde'
	| 'unreadableFile';

/** Semantic diagnostic codes produced by the linter (spec §18 + TODO ideas). */
export type LinterDiagnosticCode =
	| 'undeclaredType'
	| 'undeclaredError'
	| 'undeclaredEvent'
	| 'undeclaredChannel'
	| 'undeclaredBus'
	| 'undeclaredDependency'
	| 'duplicateDeclaration'
	| 'duplicateMember'
	| 'memberNamedLikeProperty'
	| 'parameterNamedLikeMember'
	| 'setOnReadonly'
	| 'initAndConstructor'
	| 'throwNotDeclared'
	| 'emitNotDeclared'
	| 'effectsWithPurity'
	| 'missingEffectsOrPurity'
	| 'overloadsNotGrouped'
	| 'callWithoutUses'
	| 'superMethodNotOverridden'
	| 'deferredNotPropagated'
	| 'apiRestriction'
	| 'overrideRepeatsHeader'
	| 'stepsInInterface'
	| 'interfaceMemberKind'
	| 'missingUses'
	| 'unknownState'
	| 'transitionNotPermitted'
	| 'deprecatedWithoutReplacement'
	| 'emptyLifecycleMember'
	| 'listenerWithoutListens';

/** Any diagnostic code. */
export type DiagnosticCode = ParserDiagnosticCode | LinterDiagnosticCode;

/** A problem found in a specification. */
export interface Diagnostic {
	severity: Severity;
	code: DiagnosticCode;
	message: string;
	span: Span;
	hint?: string;
}

// -------------------------------------------------------- lexical layer output

/** Classification of a logical line after comment removal. */
export type LineKind = 'blank' | 'comment' | 'prose' | 'fence' | 'code';

/** Detected indentation unit of a file. */
export type IndentUnit = 'unknown' | 'tab' | 'spaces';

/** One physical line of a source file, after lexical analysis. */
export interface LogicalLine {
	file: FilePath;
	number: LineNumber;
	indent: IndentDepth;
	kind: LineKind;
	/** Content after indentation, before the trailing comment, right-trimmed. */
	text: RawText;
	/** Text after `//` (without the slashes), when present. */
	comment?: RawText;
	/** Every `#Name` found in text, in order. */
	labels: LabelName[];
	/** The whole line exactly as read, without the terminator. */
	raw: RawText;
	span: Span;
	/** Leading whitespace of the raw line — used by indentation checks. */
	leading: RawText;
}

/** Result of `Lexer.scan`: the lines plus the indentation unit detected for the file. */
export interface ScanResult {
	lines: LogicalLine[];
	indentUnit: IndentUnit;
	/** Width of one level in characters (1 for tab). */
	indentWidth: number;
}

/** Indentation tree node: a line and the more-indented lines it owns. */
export interface Block {
	line: LogicalLine;
	children: Block[];
	/** `->` continuation lines already glued to `line.text`; kept for spans. */
	continuation: LogicalLine[];
}

// ------------------------------------------------------------ type expressions

/** Shape of a parsed type expression node. */
export type TypeNodeKind = 'named' | 'union' | 'array' | 'function' | 'literal' | 'tbd' | 'object' | 'optional';

/** A parsed type expression; fields beyond kind/text are meaningful per kind. */
export interface TypeNode {
	kind: TypeNodeKind;
	/** The exact source slice, always present. */
	text: RawText;
	/** kind named: the head identifier. */
	name?: Identifier;
	/** named: generic arguments; union: alternatives; function: parameter types. */
	args: TypeNode[];
	/** kind array / optional: the element type. */
	element?: TypeNode;
	/** kind function: the return type. */
	returns?: TypeNode;
	/** True only at return-type position when prefixed with `deferred`. */
	deferred: boolean;
}

// ------------------------------------------------------------------- headers

/** The four parameter forms of spec §11.3. */
export type ParamForm = 'nameAndType' | 'nameOnly' | 'typeOnly' | 'withDefault';

/** One parameter of a member header. */
export interface Parameter {
	form: ParamForm;
	/** True when the parameter carries a leading `&` — the operation mutates it (§11.2). */
	byRef?: boolean;
	name?: Identifier;
	type?: TypeNode;
	/** Literal after `=`, verbatim (may be TBD). */
	default?: RawText;
	span: Span;
}

/** Kind of a component member. */
export type MemberKind =
	| 'state'
	| 'prop'
	| 'readonly'
	| 'constructor'
	| 'init'
	| 'destructor'
	| 'op'
	| 'fn'
	| 'hlpr'
	| 'when'
	| 'get'
	| 'set';

/** Parsed header line of a member. */
export interface MemberHeader {
	kind: MemberKind;
	name?: Identifier;
	isStatic: boolean;
	/** op/fn header with neither parameter list nor return type (spec §15.2). */
	isOverride: boolean;
	params: Parameter[];
	returnType?: TypeNode;
	/** True when the return type is prefixed with `view` — a live view, not a copy (§11.4). */
	view?: boolean;
	/** Errors after `on fail` in the return position (spec §6.3); a union for several. */
	onFail?: TypeNode;
	propertyType?: TypeNode;
	span: Span;
}

// ------------------------------------------------------------------ sections

/** Kind of a contract section. */
export type SectionKind =
	| 'requires'
	| 'guarantees'
	| 'effects'
	| 'steps'
	| 'must'
	| 'should'
	| 'example'
	| 'deprecated'
	| 'throws'
	| 'emits'
	| 'uses'
	| 'listens'
	| 'states'
	| 'invariants';

/** Named guarantees of spec §12.2. */
export type NamedGuarantee = 'purity' | 'semi-purity' | 'idempotency';

/** Kind of a body line inside a section — the spec §13 vocabulary plus prose/fence. */
export type StepKind =
	| 'call'
	| 'convert'
	| 'if'
	| 'ifAction'
	| 'else'
	| 'throw'
	| 'emit'
	| 'returnErr'
	| 'on'
	| 'transition'
	| 'superCall'
	| 'superMethod'
	| 'prose'
	| 'fence';

/** One line of a section body; recursive through children. */
export interface StepLine {
	kind: StepKind;
	text: RawText;
	labels: LabelName[];
	/** call: receiver (`self`, '' for leading dot, or a dependency name); on/throw/returnErr: error name; emit: event name; convert: value name. */
	target?: Identifier;
	/** call / superMethod: the method name. */
	method?: Identifier;
	/** call / emit / superMethod: text between the parentheses. */
	arguments?: RawText;
	/** if / ifAction: text after `if`. */
	condition?: RawText;
	/** ifAction / on: text after `->`. */
	action?: RawText;
	/** transition: the target state. */
	stateName?: StateName;
	/** convert: the target type. */
	typeName?: TypeNode;
	/** requires-only formal phrase `state is <name>`. */
	stateIs?: StateName;
	children: StepLine[];
	span: Span;
}

/** A contract section with its parsed body. */
export interface Section {
	kind: SectionKind;
	named?: NamedGuarantee;
	/** Text after the colon on the header line. */
	inline?: RawText;
	lines: StepLine[];
	/** throws/emits/uses/listens: comma-separated identifiers. */
	names: Identifier[];
	/** `uses: none`. */
	noneDeclared: boolean;
	/** states: only. */
	transitions: Transition[];
	span: Span;
}

/** One arrow of a `states:` chain. */
export interface Transition {
	from: StateName;
	to: StateName;
	span: Span;
}

// ---------------------------------------------------------------- declarations

/** Kind of a top-level declaration. */
export type DeclarationKind =
	| 'referenceLang'
	| 'bus'
	| 'channel'
	| 'event'
	| 'type'
	| 'enum'
	| 'struct'
	| 'const'
	| 'param'
	| 'error'
	| 'ref'
	| 'class'
	| 'api'
	| 'component'
	| 'executable'
	| 'service'
	| 'utility'
	| 'external'
	| 'pattern'
	| 'app'
	| 'interface';

/** Component kinds — the subset of declarations that own members. */
export const COMPONENT_KINDS: ReadonlySet<DeclarationKind> = new Set<DeclarationKind>([
	'class', 'api', 'component', 'executable', 'service', 'utility', 'external', 'pattern', 'app', 'interface',
]);

/** The three inheritance relations of spec §15.1. */
export type ComponentRelation = 'extends' | 'implements' | 'satisfies' | 'follows';

/** One relation clause of a component header. */
export interface Relation {
	relation: ComponentRelation;
	target: Identifier;
	span: Span;
}

/** A body line of a `type` declaration. */
export interface Constraint {
	name: Identifier;
	argument: RawText;
	span: Span;
}

/** One enum member. */
export interface EnumMember {
	name: Identifier;
	value: RawText;
	span: Span;
}

/** One struct (or error payload) field. */
export interface StructField {
	name: Identifier;
	optional: boolean;
	type: TypeNode;
	default?: RawText;
	span: Span;
}

/** A component-body member with its contract sections. */
export interface Member {
	header: MemberHeader;
	sections: Section[];
	/** get()/set(value) under a prop/readonly. */
	accessors: Member[];
	comment?: RawText;
	span: Span;
}

/** One top-level declaration; fields beyond kind/name/span are meaningful per kind. */
export interface Declaration {
	kind: DeclarationKind;
	name?: Identifier;
	span: Span;
	comment?: RawText;
	/** referenceLang. */
	lang?: LangName;
	/** type: base; enum: string|integer; const/param: the type; channel: envelope; event: payload. */
	baseType?: TypeNode;
	/** const: literal after `=`, verbatim. */
	value?: RawText;
	/** channel: bus name. */
	over?: Identifier;
	/** event: channel name. */
	via?: Identifier;
	constraints: Constraint[];
	enumMembers: EnumMember[];
	fields: StructField[];
	/** Prose lines directly under the header. */
	description: StepLine[];
	relations: Relation[];
	/** uses/listens/states/invariants. */
	sections: Section[];
	members: Member[];
}

/** One parsed .hhhop file. */
export interface Document {
	file: FilePath;
	referenceLang: LangName;
	declarations: Declaration[];
	diagnostics: Diagnostic[];
	/** The lossless layer. */
	lines: LogicalLine[];
}

/** All documents of a directory tree, read together (spec §2). */
export interface Specification {
	root: FilePath;
	documents: Document[];
	diagnostics: Diagnostic[];
}

// -------------------------------------------------------------------- linter

/** Options accepted by the linter. */
export interface LintOptions {
	/** Strict mode: also report advisory diagnostics such as a missing `uses:` section. */
	strict: boolean;
}

/** A linter rule: inspects a whole specification and reports diagnostics through the sink. */
export interface LintRule {
	/** Rule identifier, equal to the diagnostic code(s) it produces where possible. */
	name: string;
	/** Spec section the rule implements, for messages and docs. */
	section: string;
	/** Runs the rule. */
	run(context: LintContext): void;
}

/** Everything a rule may need: the spec, an index of declarations, options and a reporter. */
export interface LintContext {
	spec: Specification;
	index: DeclarationIndex;
	options: LintOptions;
	report(diagnostic: Diagnostic): void;
}

/** Fast lookup of declarations by kind and name across all documents. */
export interface DeclarationIndex {
	/** Every declaration, in file order. */
	all: Declaration[];
	/** name -> declarations sharing it (duplicates possible). */
	byName: Map<Identifier, Declaration[]>;
	/** Component declarations (class/api/component/executable/interface) by name. */
	components: Map<Identifier, Declaration>;
	/** Type-like declarations (type/enum/struct/error/components) by name. */
	types: Map<Identifier, Declaration>;
	errors: Map<Identifier, Declaration>;
	events: Map<Identifier, Declaration>;
	channels: Map<Identifier, Declaration>;
	buses: Map<Identifier, Declaration>;
	params: Map<Identifier, Declaration>;
}

// -------------------------------------------------------------------- report

/** One entry of the TBD inventory. */
export interface TbdEntry {
	span: Span;
	where: string;
}

/** Metadata report of spec §18 "tooling metadata" plus a TBD inventory. */
export interface SpecReport {
	tbd: TbdEntry[];
	/** component name -> dependency names from uses:. */
	uses: Record<string, string[]>;
	/** component name -> channel names it needs (listens: + channels of emitted events). */
	channels: Record<string, string[]>;
	initClasses: string[];
	destructorClasses: string[];
	deprecated: DeprecatedEntry[];
}

/** A deprecated member and the members that still call it. */
export interface DeprecatedEntry {
	component: string;
	member: string;
	span: Span;
	replacement: string;
	usedBy: string[];
}
