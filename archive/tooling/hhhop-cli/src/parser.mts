/**
 * Parser — one file -> Document; the public entry point of the syntactic layer
 * (`lab/hhhop/parser.hhhop`, class Parser).
 */

import { BlockBuilder } from './blocks.mjs';
import { DiagnosticSink, spanOfLine } from './diagnostics.mjs';
import { HeaderParser } from './headers.mjs';
import { Lexer } from './lexer.mjs';
import { StepParser } from './steps.mjs';
import { splitTopLevel, TypeExpressionParser } from './typeExpr.mjs';
import {
	COMPONENT_KINDS,
	DEFAULT_REFERENCE_LANG,
	type Block,
	type ComponentRelation,
	type Constraint,
	type Declaration,
	type DeclarationKind,
	type Document,
	type EnumMember,
	type FilePath,
	type LogicalLine,
	type Member,
	type MemberHeader,
	type NamedGuarantee,
	type ScanResult,
	type Section,
	type SectionKind,
	type Span,
	type StructField,
	type Transition,
} from './types.mjs';

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

const SECTION_KINDS: ReadonlySet<string> = new Set<SectionKind>([
	'requires', 'guarantees', 'effects', 'steps', 'must', 'should', 'example', 'deprecated',
	'throws', 'emits', 'uses', 'listens', 'states', 'invariants',
]);
const COMPONENT_SECTIONS: ReadonlySet<SectionKind> = new Set<SectionKind>(['uses', 'listens', 'states', 'invariants']);
const NAME_LIST_SECTIONS: ReadonlySet<SectionKind> = new Set<SectionKind>(['throws', 'emits', 'uses', 'listens']);
const NAMED_GUARANTEES: ReadonlySet<string> = new Set<NamedGuarantee>(['purity', 'semi-purity', 'idempotency']);
const DECLARATION_KEYWORDS: ReadonlySet<string> = new Set<DeclarationKind>([
	'bus', 'channel', 'event', 'type', 'enum', 'struct', 'const', 'param', 'error', 'ref',
	'class', 'api', 'component', 'executable', 'service', 'utility', 'external', 'pattern', 'app', 'interface',
]);
const RELATIONS: ReadonlySet<string> = new Set<ComponentRelation>(['extends', 'implements', 'satisfies', 'follows']);

/** Options of the parser. */
export interface ParserOptions {
	/** Strict mode: also report advisory diagnostics (proseWithoutTilde). */
	strict?: boolean;
}

/**
 * Parses hhhop source text into a `Document`. Never throws for any file content.
 */
export class Parser {
	private readonly strictMode: boolean;
	private sink: DiagnosticSink = new DiagnosticSink();
	private types: TypeExpressionParser = new TypeExpressionParser(this.sink);
	private headers: HeaderParser = new HeaderParser(this.sink, this.types);
	private steps: StepParser = new StepParser(this.sink, this.types, false);
	private readonly lexer: Lexer = new Lexer();
	private readonly blocks: BlockBuilder = new BlockBuilder();

	/**
	 * Creates a parser.
	 * @param options Parser options.
	 */
	public constructor(options: ParserOptions = {}) {
		this.strictMode = options.strict ?? false;
		this.reset();
	}

	/**
	 * Parses one file.
	 * @param source File text.
	 * @param file File path used in spans (must not be empty).
	 * @returns The document with declarations, diagnostics and the lossless line list.
	 * @throws {EmptyPathError} When `file` is empty — a caller bug, not a spec problem.
	 */
	public parseDocument(source: string, file: FilePath): Document {
		this.reset();
		const scan = this.lexer.scan(source, file);
		const roots = this.blocks.build(scan.lines);
		this.checkIndent(scan, roots);
		const document: Document = {
			file,
			referenceLang: DEFAULT_REFERENCE_LANG,
			declarations: [],
			diagnostics: [],
			lines: scan.lines,
		};
		let sawReferenceLang = false;
		for (const block of roots) {
			const declaration = this.parseTopLevel(block);
			if (declaration === null) continue;
			if (declaration.kind === 'referenceLang') {
				if (sawReferenceLang) {
					this.sink.add('error', 'duplicateReferenceLang', 'Only one `reference lang` directive is allowed per file; this one is ignored.', declaration.span);
					continue;
				}
				sawReferenceLang = true;
				if (declaration.lang !== undefined) document.referenceLang = declaration.lang;
			}
			document.declarations.push(declaration);
		}
		document.diagnostics = this.sink.drain();
		return document;
	}

	/**
	 * Reports indentation problems: mixed units, depths that are not multiples of the unit,
	 * and blocks nested more than one level deeper than their parent.
	 * @param scan Lexer output.
	 * @param roots Block tree.
	 */
	public checkIndent(scan: ScanResult, roots: Block[]): void {
		let mixedReported = false;
		for (const line of scan.lines) {
			if (line.kind === 'blank' || line.kind === 'comment' || line.leading.length === 0) continue;
			const hasTab = line.leading.includes('\t');
			const hasSpace = line.leading.includes(' ');
			const mixed = (scan.indentUnit === 'tab' && hasSpace) || (scan.indentUnit === 'spaces' && hasTab) || (hasTab && hasSpace);
			if (mixed && !mixedReported) {
				mixedReported = true;
				this.sink.add('error', 'mixedIndentation', `File mixes tabs and spaces for indentation (detected unit: ${scan.indentUnit}).`, spanOfLine(line));
			}
			if (scan.indentUnit === 'spaces' && !hasTab && line.leading.length % scan.indentWidth !== 0) {
				this.sink.add('error', 'inconsistentIndent', `Indentation of ${line.leading.length} spaces is not a multiple of the detected unit (${scan.indentWidth}).`, spanOfLine(line));
			}
		}
		const walk = (block: Block, parentDepth: number): void => {
			if (block.line.indent > parentDepth + 1) {
				this.sink.add('warning', 'unexpectedIndent', `Line is indented ${block.line.indent - parentDepth} levels deeper than its parent; treated as directly nested.`, spanOfLine(block.line));
			}
			for (const child of block.children) walk(child, block.line.indent);
		};
		for (const root of roots) {
			if (root.line.indent > 0) {
				this.sink.add('warning', 'unexpectedIndent', 'Top-level line is indented; treated as top level.', spanOfLine(root.line));
			}
			for (const child of root.children) walk(child, root.line.indent);
		}
	}

	/**
	 * Parses one top-level block by its first word.
	 * @param block The block.
	 * @returns A declaration, or null when the block yields none.
	 */
	public parseTopLevel(block: Block): Declaration | null {
		const line = block.line;
		if (line.kind === 'prose' || line.kind === 'fence' || line.text.startsWith('#')) return null;
		const text = line.text;
		if (text.startsWith('->')) {
			this.sink.add('error', 'danglingContinuation', 'A `->` continuation line has no header to continue.', spanOfLine(line));
			return null;
		}
		const first = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text)?.[0] ?? '';
		if (first === 'reference') return this.parseReferenceLang(block);
		if (!DECLARATION_KEYWORDS.has(first)) {
			this.sink.add('error', 'unknownTopLevel', `Unknown top-level line \`${text}\`; expected a declaration keyword (${[...DECLARATION_KEYWORDS].join(', ')}) or prose with \`~\`.`, spanOfLine(line));
			return null;
		}
		const kind = first as DeclarationKind;
		switch (kind) {
			case 'bus':
			case 'channel':
			case 'event':
				return this.parseMessaging(block, kind);
			case 'type':
				return this.parseType(block);
			case 'enum':
				return this.parseEnum(block);
			case 'struct':
			case 'error':
				return this.parseFields(block, kind);
			case 'const':
			case 'param':
				return this.parseBinding(block, kind);
			case 'ref':
				return this.parseRef(block);
			default:
				return this.parseComponent(block, kind);
		}
	}

	/**
	 * Parses `reference lang <Name>`.
	 * @param block The block.
	 * @returns The declaration.
	 */
	public parseReferenceLang(block: Block): Declaration {
		const declaration = this.blankDeclaration('referenceLang', block);
		const match = /^reference\s+lang\s+(\S+)\s*$/.exec(block.line.text);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', 'Expected `reference lang <Name>`.', declaration.span);
		} else {
			declaration.lang = match[1] ?? '';
		}
		return declaration;
	}

	/**
	 * Parses `bus <Name>`, `channel <name> <Envelope> over <bus>`, `event <Name> <Payload> via <channel>`.
	 * @param block The block.
	 * @param kind bus, channel or event.
	 * @returns The declaration.
	 */
	public parseMessaging(block: Block, kind: DeclarationKind): Declaration {
		const declaration = this.blankDeclaration(kind, block);
		const rest = block.line.text.slice(kind.length).trim();
		const nameMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(rest);
		if (nameMatch === null) {
			this.sink.add('error', 'malformedDeclaration', `\`${kind}\` needs a name.`, declaration.span);
			return declaration;
		}
		declaration.name = nameMatch[1] ?? '';
		const tail = (nameMatch[2] ?? '').trim();
		if (kind === 'bus') {
			if (tail.length > 0) this.sink.add('error', 'malformedDeclaration', `Unexpected \`${tail}\` after the bus name.`, declaration.span);
		} else {
			const linkWord = kind === 'channel' ? 'over' : 'via';
			const linkMatch = new RegExp(`^([\\s\\S]*?)\\s+${linkWord}\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*$`).exec(tail);
			if (linkMatch === null) {
				this.sink.add('error', 'malformedDeclaration', `Expected \`${kind} <name> <Type> ${linkWord} <target>\`.`, declaration.span);
				if (tail.length > 0) declaration.baseType = this.types.parse(tail, declaration.span);
			} else {
				declaration.baseType = this.types.parse(linkMatch[1] ?? '', declaration.span);
				if (kind === 'channel') declaration.over = linkMatch[2] ?? '';
				else declaration.via = linkMatch[2] ?? '';
			}
		}
		this.collectDescription(block, declaration);
		return declaration;
	}

	/**
	 * Parses `type <Name> <base>` with constraint children.
	 * @param block The block.
	 * @returns The declaration.
	 */
	public parseType(block: Block): Declaration {
		const declaration = this.blankDeclaration('type', block);
		const match = /^type\s+([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(block.line.text);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', 'Expected `type <Name> <base type>`.', declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		let base = (match[2] ?? '').trim();
		for (const child of block.children) {
			if (child.line.kind !== 'code') {
				declaration.description.push(this.steps.parseLine(child, 'example'));
				continue;
			}
			// A child line starting with `|` continues a multi-line union base type (gray area; lab convention).
			if (child.line.text.startsWith('|')) {
				base = `${base} ${child.line.text}`.trim();
				continue;
			}
			const constraintMatch = /^([A-Za-z_][A-Za-z0-9_]*)(?:\s+([\s\S]+))?$/.exec(child.line.text);
			if (constraintMatch === null) {
				this.sink.add('error', 'malformedConstraint', `Constraint line \`${child.line.text}\` must be \`<name> [<argument>]\`.`, spanOfLine(child.line));
				continue;
			}
			const constraint: Constraint = {
				name: constraintMatch[1] ?? '',
				argument: (constraintMatch[2] ?? '').trim(),
				span: spanOfLine(child.line),
			};
			declaration.constraints.push(constraint);
		}
		if (base.length === 0) {
			this.sink.add('error', 'malformedDeclaration', `Type \`${declaration.name}\` has no base type (use TBD if unknown).`, declaration.span);
		} else {
			declaration.baseType = this.types.parse(base, declaration.span);
		}
		return declaration;
	}

	/**
	 * Parses `enum <Name> <base> [inline members]` with member children (spec §5.3).
	 * @param block The block.
	 * @returns The declaration.
	 */
	public parseEnum(block: Block): Declaration {
		const declaration = this.blankDeclaration('enum', block);
		const match = /^enum\s+([A-Za-z_][A-Za-z0-9_]*)\s*([A-Za-z_][A-Za-z0-9_]*)?\s*([\s\S]*)$/.exec(block.line.text);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', 'Expected `enum <Name> <base type>`.', declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		const base = match[2];
		if (base === undefined) {
			this.sink.add('error', 'malformedDeclaration', `Enum \`${declaration.name}\` has no base type.`, declaration.span);
		} else {
			declaration.baseType = this.types.parse(base, declaration.span);
		}
		const inline = (match[3] ?? '').trim();
		if (inline.length > 0) {
			for (const part of splitTopLevel(inline, ',')) {
				const memberMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/.exec(part);
				if (memberMatch === null) {
					this.sink.add('error', 'malformedEnumMember', `Single-line enum member \`${part}\` must be \`name = value\`.`, declaration.span);
					continue;
				}
				declaration.enumMembers.push({
					name: memberMatch[1] ?? '',
					value: this.stripQuotes((memberMatch[2] ?? '').trim()),
					span: declaration.span,
				});
			}
		}
		for (const child of block.children) {
			if (child.line.kind !== 'code') {
				declaration.description.push(this.steps.parseLine(child, 'example'));
				continue;
			}
			const member = this.parseEnumMemberLine(child.line);
			if (member !== null) declaration.enumMembers.push(member);
		}
		return declaration;
	}

	/**
	 * Parses one multi-line enum member: `name = value`, `name value words…` or `name`.
	 * @param line The line.
	 * @returns The member, or null after a diagnostic.
	 */
	private parseEnumMemberLine(line: LogicalLine): EnumMember | null {
		const span = spanOfLine(line);
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*(=\s*)?([\s\S]*)$/.exec(line.text);
		if (match === null) {
			this.sink.add('error', 'malformedEnumMember', `Enum member \`${line.text}\` must start with an identifier.`, span);
			return null;
		}
		const name = match[1] ?? '';
		const hasEquals = match[2] !== undefined;
		let value = (match[3] ?? '').trim();
		if (value.length === 0) {
			if (hasEquals) {
				this.sink.add('error', 'malformedEnumMember', `Enum member \`${name}\` has \`=\` but no value.`, span);
				return null;
			}
			value = name;
		} else if (hasEquals) {
			value = this.stripQuotes(value);
		}
		return { name, value, span };
	}

	/**
	 * Parses `struct <Name>` / `error <Name>` with field or prose children.
	 * @param block The block.
	 * @param kind struct or error.
	 * @returns The declaration.
	 */
	public parseFields(block: Block, kind: DeclarationKind): Declaration {
		const declaration = this.blankDeclaration(kind, block);
		const match = new RegExp(`^${kind}\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*([\\s\\S]*)$`).exec(block.line.text);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', `Expected \`${kind} <Name>\`.`, declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		const tail = (match[2] ?? '').trim();
		if (tail.length > 0) {
			this.sink.add('error', 'malformedDeclaration', `Unexpected \`${tail}\` after the ${kind} name.`, declaration.span);
		}
		for (const child of block.children) {
			if (child.line.kind !== 'code') {
				declaration.description.push(this.steps.parseLine(child, 'example'));
				continue;
			}
			const field = this.parseStructField(child.line);
			if (field !== null) declaration.fields.push(field);
		}
		return declaration;
	}

	/**
	 * Parses `<name>[?] <type> [= <default>]`.
	 * @param line The line.
	 * @returns The field, or null after a diagnostic.
	 */
	private parseStructField(line: LogicalLine): StructField | null {
		const span = spanOfLine(line);
		const [headRaw, ...defaultParts] = splitTopLevel(line.text, '=');
		const head = (headRaw ?? '').trim();
		// Open struct (§3.6): a trailing placeholder line means "further fields, the owner decides".
		if (/^(TBD|IMPL|IDC|IDK|PICK)$/.test(head) && defaultParts.length === 0) return null;
		const match = /^([A-Za-z_][A-Za-z0-9_]*)(\?)?\s+([\s\S]+)$/.exec(head);
		if (match === null) {
			this.sink.add('error', 'malformedStructField', `Field \`${line.text}\` must be \`<name>[?] <Type> [= <default>]\`.`, span);
			return null;
		}
		const type = this.types.parse((match[3] ?? '').trim(), span);
		const field: StructField = {
			name: match[1] ?? '',
			optional: match[2] !== undefined || type.kind === 'optional',
			type,
			span,
		};
		if (defaultParts.length > 0) field.default = defaultParts.join('=').trim();
		return field;
	}

	/**
	 * Parses `const <NAME> <type> = <value>` and `param <name> <type>`.
	 * @param block The block.
	 * @param kind const or param.
	 * @returns The declaration.
	 */
	public parseBinding(block: Block, kind: DeclarationKind): Declaration {
		const declaration = this.blankDeclaration(kind, block);
		const rest = block.line.text.slice(kind.length).trim();
		const [headRaw, ...valueParts] = splitTopLevel(rest, '=');
		const head = (headRaw ?? '').trim();
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(head);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', `Expected \`${kind} <name> <type>\`.`, declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		const typeText = (match[2] ?? '').trim();
		if (typeText.length === 0) {
			this.sink.add('error', 'malformedDeclaration', `\`${kind} ${declaration.name}\` has no type.`, declaration.span);
		} else {
			declaration.baseType = this.types.parse(typeText, declaration.span);
		}
		if (kind === 'const') {
			if (valueParts.length === 0) {
				this.sink.add('error', 'malformedDeclaration', `\`const ${declaration.name}\` needs \`= <value>\`.`, declaration.span);
			} else {
				declaration.value = valueParts.join('=').trim();
			}
		} else if (valueParts.length > 0) {
			this.sink.add('error', 'malformedDeclaration', `\`param ${declaration.name}\` takes no value.`, declaration.span);
		}
		this.collectDescription(block, declaration);
		return declaration;
	}

	/**
	 * Parses `ref <name>` — a named note of prose and fences (spec §5.7).
	 * @param block The block.
	 * @returns The declaration.
	 */
	public parseRef(block: Block): Declaration {
		const declaration = this.blankDeclaration('ref', block);
		const match = /^ref\s+([A-Za-z_][A-Za-z0-9_-]*)\s*(?:#\S+\s*)*$/.exec(block.line.text);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', 'Expected `ref <name>` with no trailing text.', declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		for (const child of block.children) {
			declaration.description.push(this.steps.parseLine(child, 'example'));
		}
		return declaration;
	}

	/**
	 * Parses a component header (`class X extends Y implements A, B`) and its body.
	 * @param block The block.
	 * @param kind class/api/component/executable/interface.
	 * @returns The declaration.
	 */
	public parseComponent(block: Block, kind: DeclarationKind): Declaration {
		const declaration = this.blankDeclaration(kind, block);
		const rest = block.line.text.slice(kind.length).trim();
		const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*([\s\S]*)$/.exec(rest);
		if (match === null) {
			this.sink.add('error', 'malformedDeclaration', `\`${kind}\` needs a name.`, declaration.span);
			return declaration;
		}
		declaration.name = match[1] ?? '';
		const tail = (match[2] ?? '').trim();
		if (tail.length > 0) {
			const words = tail.split(/\s+/);
			let current: ComponentRelation | null = null;
			const seen = new Set<string>();
			for (const rawWord of words) {
				const word = rawWord.replace(/,$/, '');
				if (RELATIONS.has(word)) {
					current = word as ComponentRelation;
					if (seen.has(word)) {
						this.sink.add('error', 'malformedDeclaration', `\`${word}\` appears twice in the header of ${declaration.name}.`, declaration.span);
					}
					seen.add(word);
					continue;
				}
				if (current === null) {
					this.sink.add('error', 'malformedDeclaration', `Unexpected \`${word}\` in the header of ${declaration.name}; expected extends/implements/satisfies.`, declaration.span);
					continue;
				}
				for (const target of word.split(',').map(part => part.trim()).filter(part => part.length > 0)) {
					if (!IDENTIFIER.test(target)) {
						this.sink.add('error', 'malformedDeclaration', `\`${target}\` is not a valid ${current} target.`, declaration.span);
						continue;
					}
					declaration.relations.push({ relation: current, target, span: declaration.span });
				}
			}
			for (const relation of seen) {
				if (!declaration.relations.some(item => item.relation === relation)) {
					this.sink.add('error', 'malformedDeclaration', `\`${relation}\` without a target in the header of ${declaration.name}.`, declaration.span);
				}
			}
		}
		this.parseComponentBody(block, declaration);
		return declaration;
	}

	/**
	 * Parses the body of a component: class-level sections, members, description prose.
	 * @param block The component block.
	 * @param declaration The declaration being built.
	 */
	public parseComponentBody(block: Block, declaration: Declaration): void {
		let lastProperty: Member | null = null;
		for (const child of block.children) {
			const line = child.line;
			if (line.kind === 'prose' || line.kind === 'fence' || line.text.startsWith('#')) {
				declaration.description.push(this.steps.parseLine(child, 'example'));
				continue;
			}
			const section = this.parseSectionHeader(line);
			if (section !== null) {
				if (COMPONENT_SECTIONS.has(section.kind)) {
					declaration.sections.push(this.parseSectionBody(child, section));
				} else {
					this.sink.add('error', 'sectionOutsideMember', `Section \`${section.kind}:\` belongs under an operation, not directly under ${declaration.kind} ${declaration.name}.`, spanOfLine(line));
				}
				continue;
			}
			const header = this.headers.parseMember(line.text, this.spanOf(child));
			if (header === null) {
				this.sink.add('error', 'unknownMember', `Unknown line \`${line.text}\` in ${declaration.kind} ${declaration.name}; expected a member, a section or prose with \`~\`.`, spanOfLine(line));
				continue;
			}
			const member = this.parseMemberBody(child, header);
			if (header.kind === 'get' || header.kind === 'set') {
				if (lastProperty === null) {
					this.sink.add('error', 'unknownMember', `Accessor \`${header.kind}\` must be nested under a prop/readonly (§9.1).`, spanOfLine(line));
				} else {
					lastProperty.accessors.push(member);
				}
				continue;
			}
			if (line.comment !== undefined) member.comment = line.comment.trim();
			declaration.members.push(member);
			lastProperty = header.kind === 'prop' || header.kind === 'readonly' ? member : null;
		}
	}

	/**
	 * Parses the sections (and accessors) nested under a member header.
	 * @param block The member block.
	 * @param header The parsed header.
	 * @returns The member.
	 */
	public parseMemberBody(block: Block, header: MemberHeader): Member {
		const member: Member = { header, sections: [], accessors: [], span: this.spanOf(block) };
		let implicitShould: Section | null = null;
		for (const child of block.children) {
			const line = child.line;
			const section = line.kind === 'code' ? this.parseSectionHeader(line) : null;
			if (section !== null) {
				if (COMPONENT_SECTIONS.has(section.kind)) {
					this.sink.add('error', 'sectionOutsideMember', `Section \`${section.kind}:\` belongs at component level, not under a member.`, spanOfLine(line));
					continue;
				}
				member.sections.push(this.parseSectionBody(child, section));
				continue;
			}
			if ((header.kind === 'prop' || header.kind === 'readonly') && line.kind === 'code' && /^(get|set)\s*\(/.test(line.text)) {
				const accessorHeader = this.headers.parseMember(line.text, this.spanOf(child));
				if (accessorHeader !== null) {
					member.accessors.push(this.parseMemberBody(child, accessorHeader));
					continue;
				}
			}
			if (line.kind === 'prose' || line.kind === 'fence' || line.text.startsWith('#')) {
				// Prose directly under a member header is accepted as an implicit `should:` (forgiving).
				if (implicitShould === null) {
					implicitShould = { kind: 'should', lines: [], names: [], noneDeclared: false, transitions: [], span: spanOfLine(line) };
					member.sections.push(implicitShould);
				}
				implicitShould.lines.push(this.steps.parseLine(child, 'should'));
				continue;
			}
			this.sink.add('error', 'unknownMember', `Unknown line \`${line.text}\` under \`${header.name ?? header.kind}\`; expected a section header or prose with \`~\`.`, spanOfLine(line));
		}
		return member;
	}

	/**
	 * Recognises a section header line: `<word>[ <named guarantee>][:[ inline]]`.
	 * @param line The line.
	 * @returns The section (without body), or null.
	 */
	public parseSectionHeader(line: LogicalLine): Section | null {
		const match = /^([A-Za-z]+)(?:\s+([A-Za-z-]+))?\s*(:)?\s*([\s\S]*)$/.exec(line.text);
		if (match === null) return null;
		const word = match[1] ?? '';
		const second = match[2];
		const hasColon = match[3] !== undefined;
		const inline = (match[4] ?? '').trim();
		if (!SECTION_KINDS.has(word)) {
			if (hasColon && second === undefined && inline.length === 0 && /^[a-z]+$/.test(word)) {
				this.sink.add('warning', 'unknownSection', `\`${word}:\` is not a section name (${[...SECTION_KINDS].join(', ')}).`, spanOfLine(line));
			}
			return null;
		}
		const kind = word as SectionKind;
		const span = spanOfLine(line);
		const section: Section = { kind, lines: [], names: [], noneDeclared: false, transitions: [], span };
		if (second !== undefined) {
			if (kind !== 'guarantees') return null;
			if (!NAMED_GUARANTEES.has(second)) {
				this.sink.add('error', 'malformedNamedGuarantee', `\`guarantees ${second}\` — unknown named guarantee; known: purity, semi-purity, idempotency.`, span);
			} else {
				section.named = second as NamedGuarantee;
			}
		} else if (!hasColon) {
			return null;
		}
		if (!hasColon && inline.length > 0) return null;
		if (inline.length > 0) {
			section.inline = inline;
			if (NAME_LIST_SECTIONS.has(kind)) this.addNames(section, inline, span);
		}
		return section;
	}

	/**
	 * Parses the body of a section according to its kind.
	 * @param block The section block.
	 * @param section The section from `parseSectionHeader`.
	 * @returns The same section, filled.
	 */
	public parseSectionBody(block: Block, section: Section): Section {
		if (section.kind === 'states') {
			for (const child of block.children) {
				if (child.line.kind !== 'code') continue;
				section.transitions.push(...this.parseTransitions(child.line.text, spanOfLine(child.line)));
			}
			return section;
		}
		if (NAME_LIST_SECTIONS.has(section.kind)) {
			for (const child of block.children) {
				if (child.line.kind !== 'code') {
					section.lines.push(this.steps.parseLine(child, section.kind));
					continue;
				}
				this.addNames(section, child.line.text, spanOfLine(child.line));
			}
			return section;
		}
		if (section.inline !== undefined) {
			section.lines.push(this.steps.matchPhrase(section.inline, section.kind, block.line, section.span));
		}
		for (const child of block.children) {
			section.lines.push(this.steps.parseLine(child, section.kind));
		}
		return section;
	}

	/**
	 * Splits a `states:` line on `->` into transitions.
	 * @param text The line text.
	 * @param span Location.
	 * @returns The transitions; empty after a diagnostic.
	 */
	public parseTransitions(text: string, span: Span): Transition[] {
		const parts = text.split('->').map(part => part.trim());
		if (parts.length < 2 || parts.some(part => part.length === 0)) {
			this.sink.add('error', 'malformedTransition', `States line \`${text}\` must be \`<state> -> <state>[ -> …]\`.`, span);
			return [];
		}
		const transitions: Transition[] = [];
		for (let index = 0; index + 1 < parts.length; index += 1) {
			transitions.push({ from: parts[index] ?? '', to: parts[index + 1] ?? '', span });
		}
		return transitions;
	}

	/**
	 * Adds comma-separated identifiers of a name-list section (throws/emits/uses/listens).
	 * @param section The section.
	 * @param text Text holding the names.
	 * @param span Location for diagnostics.
	 */
	private addNames(section: Section, text: string, span: Span): void {
		for (const part of text.split(',').map(item => item.trim()).filter(item => item.length > 0)) {
			if (part === 'none') {
				section.noneDeclared = true;
				continue;
			}
			if (!IDENTIFIER.test(part)) {
				this.sink.add('warning', 'malformedStep', `\`${part}\` in \`${section.kind}:\` is not an identifier.`, span);
				continue;
			}
			section.names.push(part);
		}
	}

	/**
	 * Moves prose/fence children of a non-component declaration into its description.
	 * @param block The block.
	 * @param declaration The declaration.
	 */
	private collectDescription(block: Block, declaration: Declaration): void {
		for (const child of block.children) {
			if (child.line.kind === 'code') {
				this.sink.add('warning', 'unknownMember', `Unexpected line \`${child.line.text}\` under ${declaration.kind} ${declaration.name}; only prose is allowed here.`, spanOfLine(child.line));
				continue;
			}
			declaration.description.push(this.steps.parseLine(child, 'example'));
		}
	}

	/**
	 * Strips one pair of matching quotes.
	 * @param value Text.
	 * @returns The text without surrounding quotes.
	 */
	private stripQuotes(value: string): string {
		if (value.length >= 2 && ((value.startsWith('\'') && value.endsWith('\'')) || (value.startsWith('"') && value.endsWith('"')))) {
			return value.slice(1, -1);
		}
		return value;
	}

	/**
	 * Creates a declaration with defaults.
	 * @param kind Declaration kind.
	 * @param block Header block.
	 * @returns The declaration.
	 */
	private blankDeclaration(kind: DeclarationKind, block: Block): Declaration {
		const declaration: Declaration = {
			kind,
			span: this.spanOf(block),
			constraints: [],
			enumMembers: [],
			fields: [],
			description: [],
			relations: [],
			sections: [],
			members: [],
		};
		if (block.line.comment !== undefined) declaration.comment = block.line.comment.trim();
		return declaration;
	}

	/**
	 * Span of a block's header line including glued continuation lines.
	 * @param block The block.
	 * @returns The span.
	 */
	private spanOf(block: Block): Span {
		const own = spanOfLine(block.line);
		const last = block.continuation[block.continuation.length - 1];
		if (last === undefined) return own;
		return { ...own, end: spanOfLine(last).end };
	}

	/**
	 * Recreates the sink and the sub-parsers so that one Parser instance can be reused.
	 */
	private reset(): void {
		this.sink = new DiagnosticSink();
		this.types = new TypeExpressionParser(this.sink);
		this.headers = new HeaderParser(this.sink, this.types);
		this.steps = new StepParser(this.sink, this.types, this.strictMode);
	}
}

/**
 * True when a declaration is a component (owns members).
 * @param declaration The declaration.
 * @returns Whether it is a class/api/component/executable/interface.
 */
export function isComponent(declaration: Declaration): boolean {
	return COMPONENT_KINDS.has(declaration.kind);
}
