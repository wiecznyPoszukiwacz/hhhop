/**
 * Shared type declarations of the hhhop site generator: the content
 * model parsed from ONBOARDING.md, the model of Hop by Hop, the
 * syntax-highlighting tokens, the hand-written copy and the options of
 * the renderer and the build.
 */

/** Inline style of a prose segment: plain, inline code, bold or italic. */
export type SegClass = '' | 'ic' | 'b' | 'em';

/** A stretch of inline markdown: one bold, code or italic run, or the plain text between two of them. */
export interface InlineRun {
	/** The stretch as written, markers included. */
	text: string;
	/** True for a bold, code or italic run; false for the text between runs. */
	matched: boolean;
}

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

/**
 * One feature: a `## N. Title` section with its code fragments. The
 * specification, TypeScript and Go fragments are required; the Python
 * fragment is optional, and the key is absent when a feature has none.
 */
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
	py?: string;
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

/** What a block quote of a hop is: a pointer to a later section or an invalid example. */
export type CalloutVariant = 'ahead' | 'invalid';

/** A block quote of a hop, holding blocks of its own. */
export interface CalloutBlock {
	kind: 'callout';
	variant: CalloutVariant;
	blocks: Block[];
}

/** Any block-level element of a hop. */
export type HopBlock = Block | CalloutBlock;

/** One section of Hop by Hop as the plan lists it: `N.M Title`. */
export interface SectionEntry {
	/** Address without the section sign, e.g. `14.3`. */
	id: string;
	/** Title as written, inline markdown included. */
	title: string;
	/** Sections of the specification the text comes from, e.g. `§3.1, §3.2`; empty when the plan names none. */
	source: string;
}

/** One section of a written hop. */
export interface HopSection extends SectionEntry {
	blocks: HopBlock[];
}

/** A written hop: one file of the Hop by Hop directory. */
export interface Hop {
	n: number;
	/** Title as written, inline markdown included. */
	title: string;
	/** File name without its extension; also the name of the hop's page directory. */
	slug: string;
	/** Blocks between the title and the first section. */
	intro: HopBlock[];
	sections: HopSection[];
}

/** One hop of the contents: written, or only planned. */
export interface HopEntry {
	n: number;
	/** Title as written, inline markdown included. */
	title: string;
	/** Zero-based index of the hop's stage. */
	stage: number;
	sections: SectionEntry[];
	/** The hop's text; absent while the hop is not written. */
	written?: Hop;
}

/** A stage: a run of hops with a promise of what the reader can do after it. */
export interface Stage {
	/** Roman numeral of the stage, e.g. `II`. */
	numeral: string;
	title: string;
	promise: Seg[];
	/** Numbers of the stage's hops, in order. */
	hops: number[];
}

/** One part of the reference that follows the hops, e.g. `R3`. */
export interface ReferenceEntry {
	id: string;
	/** Title as written, inline markdown included. */
	title: string;
}

/** Everything the site shows of Hop by Hop. */
export interface HopByHopModel {
	title: string;
	/** Blocks of the README between its title and the first stage. */
	intro: Block[];
	stages: Stage[];
	/** Every hop of the contents, in order; `hops[n - 1]` is hop `n`. */
	hops: HopEntry[];
	reference: ReferenceEntry[];
}

/** One hop file as text. */
export interface HopFile {
	name: string;
	text: string;
}

/** The documents Hop by Hop is generated from, as text. */
export interface HopByHopSources {
	/** `README.md`: the form's title, its introduction, the stages and their hops. */
	readme: string;
	/** `PLAN.md`: the sections of every hop, written or not. */
	plan: string;
	/** The hop files, `NN-title.md`. */
	files: HopFile[];
}

/** What the plan says about one hop. */
export interface PlanHop {
	title: string;
	sections: SectionEntry[];
}

/** The hops and reference parts listed in the plan. */
export interface Plan {
	hops: Map<number, PlanHop>;
	reference: ReferenceEntry[];
}

/** One hop line of a stage in the README. */
export interface ReadmeHop {
	n: number;
	title: string;
	/** File the line links to; empty when the hop is not written. */
	file: string;
}

/** The README of Hop by Hop, parsed. */
export interface Readme {
	title: string;
	intro: Block[];
	stages: Stage[];
	hops: ReadmeHop[];
	reference: ReferenceEntry[];
}

/** Where an address such as `§14.3` leads from the page being rendered. */
export interface AddressTarget {
	href: string;
	/** True while the section is not written; the link then leads to the contents. */
	pending: boolean;
	/** What the address names, for the link's tooltip. */
	label: string;
}

/** Resolves an address, given without the section sign, from the page being rendered. */
export type AddressResolver = (id: string) => AddressTarget;

/** Turns the text of a prose segment into HTML. */
export type TextRenderer = (text: string) => string;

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
export type CodeLanguage = 'hhhop' | 'ts' | 'go' | 'py';

/** Implementation languages a feature is shown in. */
export type ImplementationLanguage = 'ts' | 'go' | 'py';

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
export type NavSection = 'landing' | 'features-index' | 'feature' | 'hop-by-hop';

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
	/** Renders the text of prose segments; plain escaping when absent. */
	renderText?: TextRenderer;
}

/** Input and output locations of one build. */
export interface BuildOptions {
	/** Path of the ONBOARDING.md to generate from. */
	onboardingPath: string;
	/** Directory of Hop by Hop: its README.md, PLAN.md and hop files. */
	hopByHopDir: string;
	/** Directory the site is written to; replaced on every build. */
	outDir: string;
	/** Directory with the stylesheet and the fonts, copied as is. */
	assetsDir: string;
	/** Path of the compiled browser script. */
	clientScriptPath: string;
	/** Root of the `@hhhop/demo` package: the stylesheet and the scenarios of the demo are taken from it. */
	demoDir: string;
	/** Directory of the compiled modules of the demo engine. */
	demoModulesDir: string;
	/** Root of the `@hhhop/explain` package: the stylesheet of the explainer is taken from it. */
	explainDir: string;
	/** Directory of the compiled modules of the explainer. */
	explainModulesDir: string;
}

/** What a build wrote, as paths relative to the output directory. */
export interface BuildResult {
	pages: string[];
	files: string[];
}
