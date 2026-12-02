/**
 * Shared type declarations of the hhhop site generator: the content
 * model parsed from ONBOARDING.md, the syntax-highlighting tokens, the
 * hand-written copy and the options of the renderer and the build.
 */

/** Inline style of a prose segment: plain, inline code, bold or italic. */
export type SegClass = '' | 'ic' | 'b' | 'em';

/** One run of prose text with a single inline style. */
export interface Seg {
	t: string;
	c: SegClass;
}

/** A paragraph of prose. */
export interface ParagraphBlock {
	kind: 'p';
	segs: Seg[];
}

/** A bulleted list; every item is one run of segments. */
export interface ListBlock {
	kind: 'list';
	items: Seg[][];
}

/** A table: one header row and any number of body rows. */
export interface TableBlock {
	kind: 'table';
	head: Seg[][];
	rows: Seg[][][];
}

/** A fenced code block with its language tag and raw text. */
export interface CodeBlock {
	kind: 'code';
	lang: string;
	text: string;
}

/** Any block-level element of the ONBOARDING.md subset. */
export type Block = ParagraphBlock | ListBlock | TableBlock | CodeBlock;

/** A group of features: one `# ` heading of the features region. */
export interface Group {
	name: string;
	/** Zero-based index of the group's first feature. */
	first: number;
	intro: Block[];
	count: number;
}

/** One feature: a `## N. Title` section with its three code fragments. */
export interface Feature {
	n: number;
	title: string;
	/** Zero-based index of the feature's group. */
	group: number;
	lede: Seg[];
	offers: Block[];
	notes: Block[];
	spec: string;
	ts: string;
	go: string;
	keywords: string[];
	slug: string;
	teaser: string;
}

/** Everything the site shows that comes from ONBOARDING.md. */
export interface SiteModel {
	groups: Group[];
	features: Feature[];
	oneMinute: Block[];
	alsoInTheLanguage: Block[];
	mustAlwaysHonor: Block[];
}

/** A heading line found outside code fences. */
export interface Heading {
	level: 1 | 2;
	text: string;
	/** Zero-based line index in the document. */
	line: number;
}

/** A feature while it is being collected: heading data and raw lines. */
export interface FeatureDraft {
	n: number;
	title: string;
	group: number;
	raw: string[];
}

/** Languages the highlighter knows. */
export type CodeLanguage = 'hhhop' | 'ts' | 'go';

/** Implementation languages a feature is shown in. */
export type ImplementationLanguage = 'ts' | 'go';

/**
 * Class of a highlighted token. hhhop side: `k` declaration keyword,
 * `k2` section, `k3` formal phrase, `p` prose, `cm` comment, `m`
 * placeholder, `s` string or label. Code side: `dk` keyword, `dc`
 * comment, `ds` string, `dm` placeholder word opening a comment.
 */
export type TokenClass = '' | 'k' | 'k2' | 'k3' | 'p' | 'cm' | 'm' | 's' | 'dk' | 'dc' | 'ds' | 'dm';

/** One highlighted run of a code line. */
export interface Token {
	t: string;
	c: TokenClass;
}

/** One source line: its indentation depth and its tokens. */
export interface CodeLine {
	tabs: number;
	toks: Token[];
}

/** Inline style of hand-written copy: a prose style or a placeholder marker. */
export type CopySegClass = SegClass | 'm';

/** One run of hand-written copy. */
export interface CopySeg {
	t: string;
	c: CopySegClass;
}

/** One tile of the landing page's "Five ideas" section. */
export interface IdeaTile {
	number: string;
	title: string;
	text: CopySeg[];
}

/** One file of the landing page's illustrative project tree. */
export interface TreeEntry {
	name: string;
	note: string;
}

/** Which part of the site a page belongs to, for the header navigation. */
export type NavSection = 'landing' | 'features-index' | 'feature';

/** Everything the shared layout needs to wrap a page's content. */
export interface PageOptions {
	title: string;
	description: string;
	/** Relative path from the page to the site root, ending with a slash. */
	root: string;
	section: NavSection;
	/** Rendered content of `<main>`, without the closing band. */
	main: string;
	bandHeading: string;
	/** Whether the page carries the language switch and so needs the script. */
	languageSwitch: boolean;
}

/** Look of a code panel. */
export type PanelVariant = 'spec' | 'impl';

/** One code panel: a figure with a caption row and code lines. */
export interface PanelOptions {
	variant: PanelVariant;
	/** Rendered content of the `<figcaption>`. */
	caption: string;
	lines: CodeLine[];
	/** Uses the larger code size of the landing page pair. */
	landing?: boolean;
	/** Marks an implementation panel driven by the language switch. */
	language?: ImplementationLanguage;
}

/** How a table is rendered. */
export interface TableOptions {
	/** Keeps a minimum width and scrolls inside its own wrapper. */
	wide?: boolean;
	/** Accessible name of the scrolling wrapper of a wide table. */
	label?: string;
	/** Renders the first column as placeholder markers. */
	markerColumn?: boolean;
}

/** Input and output locations of one build. */
export interface BuildOptions {
	/** Path of the ONBOARDING.md to generate from. */
	onboardingPath: string;
	/** Directory the site is written to; replaced on every build. */
	outDir: string;
	/** Directory with the stylesheet and the fonts, copied as is. */
	assetsDir: string;
	/** Path of the compiled browser script. */
	clientScriptPath: string;
}

/** What a build wrote, as paths relative to the output directory. */
export interface BuildResult {
	pages: string[];
	files: string[];
}
