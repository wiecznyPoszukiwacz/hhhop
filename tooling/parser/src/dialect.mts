/**
 * Dialects: what the `reference lang` directive selects (language spec
 * §4) — the type vocabulary a corpus may borrow and the notation it is
 * written in.
 *
 * A dialect changes how a corpus is *written*, never what it *means*:
 * the file parser turns every spelling a dialect adds into the same
 * model the common notation produces, so nothing downstream of the
 * parser needs to know which dialect a corpus used.
 */

/** One reference language as the parser knows it. */
export interface Dialect {
	/** The name as written after `reference lang`. */
	name: string;
	/** Capitalized type names the language provides without a declaration. */
	builtinTypes: ReadonlySet<string>;
	/** Generics may be written with brackets: `list[Item]`, `Page[T]`. */
	bracketGenerics: boolean;
	/** The word that means "no value" as a type, if the language has one of its own. */
	noValue?: string;
	/** Scalar type names of the language, mapped to the common type each one is (§4). */
	scalars: ReadonlyMap<string, string>;
	/** Generic type names of the language, mapped to the common generic each one is. */
	generics: ReadonlyMap<string, string>;
	/** The generic that is the common array `T[]`, if the language spells it as one. */
	arrayGeneric?: string;
	/** The generic that is a function type `fn(A) -> R`, if the language spells it as one. */
	functionGeneric?: string;
	/** Words of the language that stand for a hhhop word, one for one (§4). */
	words: ReadonlyMap<string, string>;
	/** A loop may be written `for <x> in <xs>` in place of `iterate over <xs> as <x>` (§13). */
	forIn: boolean;
}

/** Type names every dialect provides: the common types of §4. */
const COMMON_TYPES = ['Array', 'Dict'];

/** The default dialect: TypeScript's vocabulary in the common notation. */
export const TYPESCRIPT: Dialect = {
	name: 'TypeScript',
	builtinTypes: new Set([
		...COMMON_TYPES,
		'Map', 'Record', 'Set', 'Promise', 'ReadonlyArray', 'Readonly',
		'Partial', 'Pick', 'Omit', 'Required', 'Date', 'RegExp', 'Error',
		'Function',
	]),
	bracketGenerics: false,
	scalars: new Map(),
	generics: new Map(),
	words: new Map(),
	forIn: false,
};

/** Python's vocabulary and notation. */
export const PYTHON: Dialect = {
	name: 'Python',
	builtinTypes: new Set([...COMMON_TYPES, 'Any', 'Never']),
	bracketGenerics: true,
	noValue: 'None',
	scalars: new Map([
		['int', 'integer'],
		['str', 'string'],
		['datetime', 'instant'],
		['timedelta', 'duration'],
	]),
	generics: new Map([['dict', 'Dict']]),
	arrayGeneric: 'list',
	functionGeneric: 'Callable',
	words: new Map([
		['raise', 'throw'],
		['raises', 'throws'],
		['async', 'deferred'],
		['True', 'true'],
		['False', 'false'],
	]),
	forIn: true,
};

/** Every dialect the parser knows, by the name written after `reference lang`. */
const DIALECTS: ReadonlyMap<string, Dialect> = new Map([
	[TYPESCRIPT.name, TYPESCRIPT],
	[PYTHON.name, PYTHON],
]);

/** Returns the dialect a `reference lang` value names, or undefined when the parser has none for it. */
export function dialectOf(name: string): Dialect | undefined {
	return DIALECTS.get(name);
}

/** A `reference lang` directive standing alone on an unindented line. */
const DIRECTIVE = /^reference\s+lang\s+(\S+)\s*$/m;

/**
 * Finds the dialect of a corpus before its files are parsed: the value
 * of the first `reference lang` directive, taking the files in the
 * order given. Without a directive, or with a value the parser has no
 * dialect for, the default applies — the resolver reports the latter.
 */
export function dialectOfCorpus(contents: readonly string[]): Dialect {
	for (const content of contents) {
		const found = DIRECTIVE.exec(content);
		if (found) return dialectOf(found[1] as string) ?? TYPESCRIPT;
	}
	return TYPESCRIPT;
}
