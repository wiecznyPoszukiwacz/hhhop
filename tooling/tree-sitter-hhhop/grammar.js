/**
 * Tree-sitter grammar for hhhop (spec v1).
 *
 * Deliberately flat and token-oriented: hhhop is an indentation-structured
 * language whose bodies admit free prose, so a full block grammar would need
 * an external scanner and would still fight the prose. For highlighting, a
 * robust token soup with a few composite rules (declaration names) gives the
 * value without ERROR-node noise. A structural grammar can replace this one
 * when a linter appears.
 */

const DECL_KEYWORDS = [
	'bus', 'channel', 'event', 'type', 'enum', 'struct', 'param', 'error',
	'const', 'class', 'api', 'component', 'executable', 'interface',
];

const PROPERTY_KEYWORDS = ['state', 'prop', 'readonly'];
const METHOD_KEYWORDS = ['fn', 'op', 'when'];

const SECTION_KEYWORDS = [
	'uses', 'listens', 'states', 'requires', 'guarantees', 'effects',
	'steps', 'should', 'example', 'deprecated', 'invariants',
	'throws', 'emits',
];

const ACTION_KEYWORDS = [
	'call', 'convert', 'to', 'throw', 'emit', 'transition', 'on',
	'return', 'err', 'if', 'else', 'is',
];

const MISC_KEYWORDS = [
	'reference', 'lang', 'over', 'via', 'extends', 'implements', 'satisfies',
	'static', 'deferred', 'constructor', 'init', 'destructor', 'get', 'set',
	'purity', 'idempotency', 'import',
];

module.exports = grammar({
	name: 'hhhop',

	extras: $ => [/[ \t\r\n]/, $.comment],

	word: $ => $.identifier,

	conflicts: $ => [
		[$._item, $.declaration],
		[$._item, $.property_declaration],
		[$._item, $.method_declaration],
	],

	rules: {
		source_file: $ => repeat($._item),

		_item: $ => choice(
			$.declaration,
			$.property_declaration,
			$.method_declaration,
			$.prose,
			$.fence,
			$.label,
			$.string,
			$.regexp,
			$.number,
			...DECL_KEYWORDS.map(k => alias(k, $.keyword)),
			...SECTION_KEYWORDS.map(k => alias(k, $.keyword)),
			...ACTION_KEYWORDS.map(k => alias(k, $.keyword)),
			...MISC_KEYWORDS.map(k => alias(k, $.keyword)),
			...PROPERTY_KEYWORDS.map(k => alias(k, $.keyword)),
			...METHOD_KEYWORDS.map(k => alias(k, $.keyword)),
			$.builtin_type,
			$.builtin_constant,
			$.self,
			$.type_identifier,
			$.identifier,
			$.operator,
			$.punctuation,
			$.misc,
		),

		// class ShoppingCart / struct Item / error TooMuch / channel orderEvents …
		declaration: $ => prec.dynamic(2, seq(
			field('keyword', choice(...DECL_KEYWORDS)),
			field('name', $._name),
		)),

		// state contents / prop build / readonly version
		property_declaration: $ => prec.dynamic(2, seq(
			field('keyword', choice(...PROPERTY_KEYWORDS)),
			field('name', $._name),
		)),

		// op add / fn validateItemId / when AddedToCart
		method_declaration: $ => prec.dynamic(2, seq(
			field('keyword', choice(...METHOD_KEYWORDS)),
			field('name', $._name),
		)),

		_name: $ => choice($.identifier, $.type_identifier),

		comment: _ => token(seq('//', /[^\n]*/)),

		// `~ free prose to end of line`, stopping before a trailing // comment
		prose: _ => token(seq(
			'~',
			repeat(choice(/[^/\n]/, seq('/', /[^/\n]/))),
		)),

		// ```reference-language fragment```
		fence: _ => token(seq('```', repeat(/[^`\n]/), '```')),

		// #RequirementLabel — may appear anywhere in a line
		label: _ => /#[A-Za-z_][A-Za-z0-9_]*/,

		string: _ => choice(/'[^'\n]*'/, /"[^"\n]*"/),

		// /pattern/ — first char must not be / so `//` stays a comment
		regexp: _ => token(seq('/', /[^/\n \t]/, /[^/\n]*/, '/')),

		number: _ => /\d+(\.\d+)?/,

		builtin_type: _ => token(choice(
			'integer', 'float', 'string', 'bool', 'void',
			prec(1, 'Result'),
		)),

		builtin_constant: _ => token(choice(prec(1, 'TBD'), 'none')),

		self: _ => choice('self', 'super'),

		type_identifier: _ => /[A-Z][A-Za-z0-9_]*/,

		identifier: _ => /[a-z_][A-Za-z0-9_]*/,

		operator: _ => choice('->', '|', '?', '=', '...', '*', '+'),

		punctuation: _ => choice(
			'(', ')', '[', ']', '<', '>', ',', '.', ':', ';',
		),

		// last-resort single character so stray input never derails the parse
		misc: _ => token(prec(-10, /[^\sA-Za-z0-9_]/)),
	},
});
