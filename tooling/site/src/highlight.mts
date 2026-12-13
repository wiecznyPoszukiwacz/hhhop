/**
 * Build-time syntax highlighting for hhhop, TypeScript, Go and Python.
 *
 * A source line is first stripped of its leading tabs (indentation is
 * rendered as padding). The rest becomes tokens `{ t, c }`; joining the
 * `t` of a line gives back the line without its leading tabs. An empty
 * line is the single token `{ t: ' ', c: '' }`.
 *
 * hhhop: a line may open with a declaration keyword or a section
 * keyword; the rest is scanned for comments, prose, strings, labels,
 * placeholders and formal phrases. Prose starts at `~` and runs to the
 * end of the line, but stops before ` -> `. TypeScript and Go share one
 * lexer: comments, strings and a fixed keyword list. Python has its own
 * of the same kind; a docstring counts as a comment, and one that spans
 * several lines is followed from line to line by `highlight`.
 */

import type { CodeLanguage, CodeLine, Token, TokenClass } from './types.mjs';

/** Declaration keyword at the start of an hhhop line. */
const HHHOP_DECLARATION = /^(type|enum|struct|const|error|class|service|utility|api|external|executable|component|app|pattern|interface|bus|channel|event|param|ref|term|op|fn|hlpr|init|deinit|state|prop|readonly|tool|part|when)\b/;
/** Section keyword at the start of an hhhop line. */
const HHHOP_SECTION = /^(?:(?:requires|guarantees|invariants|steps|must|should|effects|throws|uses|states|protocol|listens|params|additions|emits|example|logs|visibility|stage|deprecated)(?: (?:purity|semi-purity|idempotency))?:|guarantees (?:purity|semi-purity|idempotency)\b)/;
/** Everything recognised after the opening keyword of an hhhop line. */
const HHHOP_REST = /(\/\/.*$)|(~(?:(?! -> ).)*)|("[^"]*")|(#[A-Z]\w*|\bSEE\.\w+)|\b(TBD|IMPL|IDC|IDK|PICK|REF\.\w+|NT\.\w+)\b|\b(iterate over|in parallel|fail with|on fail|transition to|call|convert|throw|emit|return|super|if|else|otherwise|delegates|extends|implements|satisfies|follows|via|over|deferred|view|supplied|managed)\b|^(on)\b/g;
/** Token class of each capture group of `HHHOP_REST`. */
const HHHOP_REST_CLASSES: readonly TokenClass[] = ['cm', 'p', 's', 's', 'm', 'k3', 'k3'];
/** Comments, strings and keywords of TypeScript and Go. */
const CODE = /(\/\/.*$|^\/\*\*.*$|^ \*(?: .*|\/)?$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)|\b(class|interface|type|const|let|var|function|func|return|if|else|for|of|new|throw|try|catch|finally|public|private|readonly|static|async|await|extends|implements|import|from|export|as|override|using|switch|case|default|struct|range|defer|nil|continue|undefined|true|false|this)\b/g;
/** Token class of each capture group of `CODE`. */
const CODE_CLASSES: readonly TokenClass[] = ['dc', 'ds', 'dk'];
/**
 * Comments and docstrings, strings and keywords of Python. The soft
 * keyword `type` counts only where it opens a type alias statement.
 */
const PYTHON = /(#.*$|"""(?:[^"\\]|\\.|"(?!""))*""")|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|\b(and|as|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield|None|True|False|self)\b|^(type)(?= \w)/g;
/** Token class of each capture group of `PYTHON`. */
const PYTHON_CLASSES: readonly TokenClass[] = ['dc', 'ds', 'dk', 'dk'];
/** Delimiter of a Python docstring. */
const DOCSTRING_QUOTES = '"""';
/** A line comment that opens with a placeholder word. */
const MARKED_COMMENT = /^(\/\/ |# )(IMPL|IDC|TBD|IDK|PICK)\b(.*)$/;

/**
 * Appends the tokens of `text` to `out`: every match of `pattern` gets
 * the class of its capture group, the text between matches stays plain.
 * With `markComments`, a comment opening with a placeholder word is
 * split so the word gets the class `dm`.
 */
function scan(text: string, pattern: RegExp, classes: readonly TokenClass[], markComments: boolean, out: Token[]): void {
	let last = 0;
	pattern.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(text)) !== null) {
		if (match[0].length === 0) {
			pattern.lastIndex++;
			continue;
		}
		if (match.index > last) out.push({ t: text.slice(last, match.index), c: '' });
		const group = match.findIndex((value, index) => index > 0 && value !== undefined);
		const tokenClass: TokenClass = group > 0 ? classes[group - 1]! : '';
		const marked = markComments && tokenClass === 'dc' ? MARKED_COMMENT.exec(match[0]) : null;
		if (marked) {
			out.push({ t: marked[1]!, c: 'dc' }, { t: marked[2]!, c: 'dm' }, { t: marked[3]!, c: 'dc' });
		} else {
			out.push({ t: match[0], c: tokenClass });
		}
		last = match.index + match[0].length;
	}
	if (last < text.length) out.push({ t: text.slice(last), c: '' });
}

/** Tokenises one source line that has its leading tabs removed. */
export function lexLine(line: string, language: CodeLanguage): Token[] {
	if (line === '') return [{ t: ' ', c: '' }];
	const out: Token[] = [];
	if (language === 'py') {
		scan(line, PYTHON, PYTHON_CLASSES, true, out);
		return out;
	}
	if (language !== 'hhhop') {
		scan(line, CODE, CODE_CLASSES, true, out);
		return out;
	}
	let rest = line;
	const declaration = HHHOP_DECLARATION.exec(line);
	const section = declaration ? null : HHHOP_SECTION.exec(line);
	if (declaration) {
		out.push({ t: declaration[0], c: 'k' });
		rest = line.slice(declaration[0].length);
	} else if (section) {
		out.push({ t: section[0], c: 'k2' });
		rest = line.slice(section[0].length);
	}
	scan(rest, HHHOP_REST, HHHOP_REST_CLASSES, false, out);
	return out;
}

/**
 * Highlights a code fragment: one entry per source line, with its tab
 * depth and tokens. In Python a docstring that is still open at the end
 * of a line makes the following lines comments, up to and including the
 * line that closes it.
 */
export function highlight(text: string, language: CodeLanguage): CodeLine[] {
	let inDocstring = false;
	return text.split('\n').map((line) => {
		const tabs = line.length - line.replace(/^\t+/, '').length;
		const rest = line.slice(tabs);
		if (language !== 'py') return { tabs, toks: lexLine(rest, language) };
		const opens = !inDocstring && rest.startsWith(DOCSTRING_QUOTES) && !rest.includes(DOCSTRING_QUOTES, DOCSTRING_QUOTES.length);
		if (!inDocstring && !opens) return { tabs, toks: lexLine(rest, language) };
		if (inDocstring && rest.includes(DOCSTRING_QUOTES)) inDocstring = false;
		else inDocstring = true;
		const toks: Token[] = rest === '' ? [{ t: ' ', c: '' }] : [{ t: rest, c: 'dc' }];
		return { tabs, toks };
	});
}
