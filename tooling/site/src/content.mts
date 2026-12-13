/**
 * Copy that is not in ONBOARDING.md or in Hop by Hop: landing page
 * text, labels and links. Everything else on the site comes from the
 * parsed documents.
 *
 * The name is always lowercase: `hhhop`.
 */

import type { IdeaTile, TreeEntry } from './types.mjs';

/** External link targets. */
export const LINKS = {
	specification: 'https://github.com/wiecznyPoszukiwacz/hhhop/blob/develop/spec/hhhop-spec-v1.2.md',
	repository: 'https://github.com/wiecznyPoszukiwacz/hhhop',
	license: 'https://github.com/wiecznyPoszukiwacz/hhhop/blob/develop/LICENSE',
	repositoryLabel: 'github.com/wiecznyPoszukiwacz/hhhop',
} as const;

/** Strings shared by every page. */
export const SHARED = {
	wordmarkStart: 'hhh',
	wordmarkAccent: 'op',
	homeLabel: 'hhhop home',
	navLabel: 'Main',
	navSpecification: 'Specification',
	navHopByHop: 'Hop by Hop',
	navFeatures: 'Features',
	navDemo: 'Demo',
	navExplainer: 'Explainer',
	navOverview: 'Overview',
	navGitHub: 'GitHub',
	footerName: 'hhhop',
	footerSpecVersion: 'spec v1.1',
	/** Name of the repository's license; the footer links it to the LICENSE file. */
	footerLicense: 'MIT License',
	primaryButton: 'Read the specification',
	separator: ' · ',
} as const;

/** Landing page copy. */
export const LANDING = {
	title: 'hhhop · a contract specification language',
	description: 'hhhop is a small language for writing down what a piece of software promises, before anyone, a person or an AI, writes the code.',
	eyebrow: 'contract specification language',
	headingStart: 'Write down what the software ',
	headingAccent: 'promises.',
	headingEnd: ' Before anyone writes the code.',
	lede: 'hhhop is a small language for describing the parts of a system and the promises between them: what each operation needs, what it guarantees, what it changes and how it can fail. How the code gets written is left to the implementor, a developer or an AI coding assistant.',
	featuresLink: 'See the features',

	/** Number of the feature shown as the specification and code pair. */
	sampleFeature: 23,
	sampleHeading: 'The spec on one side. The code built from it on the other.',
	sampleText: 'The author decides how much to pin down. Steps are binding and ordered, must lines are binding in any order, should lines are suggestions the implementor may decline.',
	sampleSpecFile: 'checkout.hhhop',
	sampleSpecNote: 'written by the author',
	sampleCodeFile: 'checkout.ts',
	sampleCodeNote: 'one possible implementation',
	sampleNote: 'The specification says nothing about how the code is written. The same file can be implemented in TypeScript, Go, Python or any other language.',
	sampleLink: 'See this example implemented in Go and Python',

	ideasHeading: 'Five ideas',

	/** Number of the feature whose placeholder table is shown. */
	placeholdersFeature: 33,
	placeholdersHeading: 'An AI guesses when the instructions are vague. So say where they are.',
	placeholdersText: 'A placeholder marks a detail that is open on purpose and says who owns the decision. Nobody has to tell a deliberate gap from a forgotten one.',
	placeholdersLink: 'More about open decisions',

	filesHeading: 'Many files, one specification.',
	filesText: 'A component names a type or an event declared in another file without importing it. All the files of a project are read as one specification.',
	filesCaption: 'a project (illustrative)',
	filesRoot: 'shop/',

	bandHeading: 'Stay in charge of the decisions. Leave the typing to the implementor.',
} as const;

/** The five tiles of the landing page. */
export const IDEAS: readonly IdeaTile[] = [
	{
		number: '01',
		title: 'The human decides, the implementor builds',
		text: [{ t: 'The author owns every decision. Nothing is guessed silently.', c: '' }],
	},
	{
		number: '02',
		title: 'Open questions are marked, not hidden',
		text: [
			{ t: 'Small markers such as ', c: '' },
			{ t: 'TBD', c: 'm' },
			{ t: ' show who owns each unresolved decision.', c: '' },
		],
	},
	{
		number: '03',
		title: 'Three strengths of instruction',
		text: [
			{ t: 'steps:', c: 'ic' },
			{ t: ' lines are mandatory and ordered. ', c: '' },
			{ t: 'must:', c: 'ic' },
			{ t: ' lines are mandatory in any order. ', c: '' },
			{ t: 'should:', c: 'ic' },
			{ t: ' lines are only suggestions.', c: '' },
		],
	},
	{
		number: '04',
		title: 'Plain text, light structure',
		text: [
			{ t: 'A specification reads like an indented outline. Short formal lines sit next to ordinary prose, marked with ', c: '' },
			{ t: '~', c: 'ic' },
			{ t: '.', c: '' },
		],
	},
	{
		number: '05',
		title: 'One shared picture',
		text: [
			{ t: 'All the ', c: '' },
			{ t: '.hhhop', c: 'ic' },
			{ t: ' files in a directory tree form a single specification. There are no imports, and declaration order does not matter.', c: '' },
		],
	},
];

/**
 * Files of the illustrative project tree. The tree is assembled from
 * names used in ONBOARDING.md; it is not a real project.
 */
export const FILE_TREE: readonly TreeEntry[] = [
	{ name: 'cart.hhhop', note: '~ class ShoppingCart, struct Item' },
	{ name: 'errors.hhhop', note: '~ error TooMuch, error DuplicateItem' },
	{ name: 'events.hhhop', note: '~ bus, channel and event declarations' },
	{ name: 'checkout.hhhop', note: '~ class Checkout, api CartApi' },
];

/** Features index copy. */
export const FEATURES_INDEX = {
	title: 'Features · hhhop',
	eyebrow: 'hhhop for programmers',
	/** The heading reads `<N> features, one spec at a time`. */
	headingAfterCount: ' features, ',
	headingAccent: 'one spec',
	headingEnd: ' at a time',
	lede: 'A feature-by-feature tour of hhhop for someone who writes code for a living and has never seen the language. Each feature shows a specification fragment next to one possible implementation in TypeScript, Go and Python.',
	noteStart: 'This is an introduction, not the definition. The single source of truth is the ',
	noteLink: 'language specification v1.1',
	noteEnd: '; section numbers such as §6.3 point into it.',
	oneMinuteHeading: 'Reading a spec in one minute',
	alsoHeading: 'Also in the language',
	mustHeading: 'What the implementor must always honor',
	panelName: 'specification',
	panelKind: '.hhhop',
	bandHeading: 'The full rules are in the specification.',
} as const;

/** Feature page copy. */
export const FEATURE_PAGE = {
	titleSuffix: ' · hhhop',
	/** The back link reads `All <N> features`. */
	backStart: 'All ',
	backEnd: ' features',
	/** The head line reads `<Group> · <NN> of <N>`. */
	positionOf: ' of ',
	groupsLabel: 'Feature groups',
	featuresLabel: 'Features in this group',
	offersLabel: 'What hhhop offers',
	panelName: 'specification',
	panelKind: '.hhhop',
	implementationCaption: 'one possible implementation',
	languageLabel: 'Language',
	languages: { ts: 'TypeScript', go: 'Go', py: 'Python' },
	stepsLabel: 'Previous and next feature',
	previous: 'Previous: ',
	next: 'Next: ',
	bandHeading: 'The full rules are in the specification.',
} as const;

/** Copy of the Hop by Hop pages: the contents, the hop page and the one-page view. */
export const HOP_BY_HOP = {
	contentsTitle: 'Hop by Hop · hhhop',
	eyebrow: 'the specification, in reading order',
	/** Part of the form's title shown in the accent colour. */
	headingAccent: 'Hop by Hop',
	/** The progress note reads `<W> of <N> hops are written.` */
	progressOf: ' of ',
	progressEnd: ' hops are written. ',
	allLink: 'Everything written so far, on one page',
	stageLabel: 'Stage ',
	hopLabel: 'Hop ',
	/** A stage's range reads `Stage II · hops 4–10`. */
	hopsRange: 'hops ',
	pending: 'not written yet',
	referenceHeading: 'Reference',

	titleSuffix: ' · Hop by Hop · hhhop',
	/** The back link reads `All <N> hops`. */
	backStart: 'All ',
	backEnd: ' hops',
	/** The head line reads `Stage I · A first contract · hop 2 of 27`. */
	positionHop: 'hop ',
	positionOf: ' of ',
	menuLabel: 'Stages and hops',
	/** Opens the line that names the specification sections a section comes from. */
	sourcePrefix: 'spec v1.2 ',
	stepsLabel: 'Previous and next hop',
	previous: 'Previous: ',
	next: 'Next: ',

	allTitle: 'Hop by Hop on one page · hhhop',
	allHeading: 'Hop by Hop on one page',
	allLede: 'Every hop written so far, one after another, for searching and for print.',
	allHopsLabel: 'Hops on this page',

	bandHeading: 'Hop by Hop follows the specification. The specification decides.',
} as const;
