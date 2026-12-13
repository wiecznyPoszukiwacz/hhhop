/**
 * Scenario format of the hhhop presentation engine.
 *
 * A scenario is a JSON document: a list of panes and a graph of steps.
 * Every pane starts empty; entering a step applies its diffs, so the
 * content of a pane is the result of the diffs of all steps on the path
 * taken so far. Everything here is plain serializable data.
 */

/** Format tag of this version of the scenario document. */
export type ScenarioFormat = 'hhhop-demo/1';

/** A scenario document, as loaded from JSON. */
export interface Scenario {
	/** Format tag; a document carrying any other value is rejected. */
	format: ScenarioFormat;
	/** Identifier of the scenario. */
	id: string;
	/** Title shown above the panes. */
	title: string;
	/**
	 * The panes, in display order, the `source` ones first. Every pane
	 * starts empty. The counter sets the `source` panes against the
	 * `derived` ones.
	 */
	panes: PaneSpec[];
	/**
	 * The legend: what the marks of lines mean, keyed by mark, in
	 * display order. A mark that is not listed is neither explained
	 * nor counted. Without the field there is no legend.
	 */
	marks?: Record<string, MarkSpec>;
	/** Id of the step the presentation opens with; its diffs build the initial content. */
	start: string;
	/** The steps, keyed by step id. The graph formed by their `next` lists has no cycle. */
	steps: Record<string, Step>;
}

/** A side of a presentation: `source` holds what the author writes, `derived` what follows from it. */
export type PaneSide = 'source' | 'derived';

/** Declaration of one pane. */
export interface PaneSpec {
	/** Identifier of the pane: the key of its diff in every step. */
	id: string;
	/** Caption of the pane, e.g. a file name. */
	title: string;
	/** Language of the content, e.g. `hhhop` or `ts`. The engine hands it to the view and does not interpret it. */
	language: string;
	/**
	 * The side the pane stands on. Without the field the first pane of
	 * the scenario is `source` and every other one `derived`. A
	 * `source` pane never stands behind a `derived` one.
	 */
	side?: PaneSide;
}

/** What one mark of a line means. */
export interface MarkSpec {
	/** The meaning in a few words, e.g. `Guessed by the AI`: the text of the legend and the hint of every line that carries the mark. */
	label: string;
}

/** One step of a scenario. */
export interface Step {
	/** Name of the step; also the label of the button that leads to it. */
	name: string;
	/** Text shown once the step is entered. */
	description: string;
	/** Data about the step itself, for the view. The engine carries it and does not interpret it. */
	presentation?: Record<string, unknown>;
	/** Changes applied on entering the step, keyed by pane id. A pane without an entry stays as it is. */
	diffs: Record<string, DiffOp[]>;
	/** Ids of the steps reachable from this one, in button order. An empty list ends the scenario. */
	next: string[];
}

/**
 * One operation of a diff. The operations of one pane apply in order.
 *
 * An operation may carry a `note`: a sentence about the change, for a
 * presentation played as a tutorial. There a step is taken part by
 * part. The operations of a step, pane after pane, are cut into parts
 * in front of every operation with a note but the first such, so every
 * part has one note. A step without notes is one part. The start step
 * is always shown whole.
 */
export type DiffOp = InsertOp | RemoveOp | SetOp;

/**
 * Inserts lines next to an existing line or at an end of the pane.
 * Exactly one of `after` and `before` is present.
 */
export interface InsertOp {
	op: 'insert';
	/** Id of the line the new lines follow; `null` puts them at the top of the pane. */
	after?: string | null;
	/** Id of the line the new lines precede; `null` puts them at the bottom of the pane. */
	before?: string | null;
	/** The lines to insert, in order. */
	lines: NewLine[];
	/** What a tutorial says about the change; it stands under the last line inserted. */
	note?: string;
}

/** Removes lines. */
export interface RemoveOp {
	op: 'remove';
	/** Ids of the lines to remove. */
	lines: string[];
	/** What a tutorial says about the change; it stands where the first line listed was. */
	note?: string;
}

/**
 * Changes an existing line in place; the line keeps its id and position.
 * A field that is present replaces the line's value, an absent one
 * leaves it. `text` and `replace` exclude each other.
 */
export interface SetOp {
	op: 'set';
	/** Id of the line to change. */
	line: string;
	/** New content of the whole line. */
	text?: string;
	/** Replacement of one fragment of the line's content. */
	replace?: TextReplacement;
	/** New marks of the line. */
	marks?: string[];
	/** New origins of the line. */
	from?: string[];
	/**
	 * New variants of the line; `null` takes them away. Without the
	 * field a set that gives the line a new content takes them away
	 * too, and any other set leaves them.
	 */
	variants?: LineVariants | null;
	/** What a tutorial says about the change; it stands under the line. */
	note?: string;
}

/**
 * Replaces one fragment of a line and leaves the rest, so two steps can
 * change different parts of the same line whichever of them was taken.
 */
export interface TextReplacement {
	/** The fragment to replace; it must occur in the line exactly once. */
	find: string;
	/** The text put in its place. */
	with: string;
}

/** A line to insert: bare content, or content with an id, marks and origins. */
export type NewLine = string | LineSpec;

/**
 * The other contents a line may come out with while nothing in the
 * source settles it, e.g. another name of a method. The engine carries
 * them and does not choose among them: a view may show them in turn.
 */
export interface LineVariants {
	/**
	 * Name of the group the line varies with. The lines of one group
	 * change together, each to its text of the same position, so a name
	 * stays the same wherever it stands. All lines of a group have the
	 * same number of texts.
	 */
	group: string;
	/** The alternative contents of the line, at least one; the content the line has is not among them. */
	texts: string[];
}

/** One turn of the variants: a group and the position its lines move to. */
export interface DriftTurn {
	/** Name of the group. */
	group: string;
	/** The position the lines of the group take: at 0 a line shows its own content, at `n` its variant number `n`, counted from 1. */
	position: number;
}

/** A line to insert, with its optional attributes. */
export interface LineSpec {
	/** Content of the line; indentation is written as tab characters. */
	text: string;
	/**
	 * Identifier of the line, unique among the lines of all panes in
	 * every state the scenario can reach. Needed only when a later
	 * operation or another line's `from` refers to the line.
	 */
	id?: string;
	/**
	 * Marks of the line, e.g. `guess`. The engine does not interpret
	 * them: it counts the ones the legend lists, and the view writes
	 * them to the line's `data-marks` attribute.
	 */
	marks?: string[];
	/** Ids of the lines this line was made from, usually in another pane. */
	from?: string[];
	/** The other contents the line may come out with. */
	variants?: LineVariants;
}

/** A line of a pane in a computed state. */
export interface Line {
	/** The id given in the scenario, or a generated one for a line inserted without an id. */
	id: string;
	/** Content of the line. */
	text: string;
	/** Marks of the line. */
	marks: string[];
	/** Ids of the lines this line was made from. */
	from: string[];
	/** The other contents the line may come out with; absent for a line that is settled. */
	variants?: LineVariants;
}

/** Content of one pane in a computed state, with what the last step did to it. */
export interface PaneState {
	/** Id of the pane. */
	id: string;
	/** The lines, top to bottom. */
	lines: Line[];
	/** Ids of the lines the last step inserted. */
	inserted: string[];
	/** Ids of the lines the last step changed in place. */
	changed: string[];
	/** The lines the last step removed, as they were when removed. */
	removed: Line[];
}

/** The part of a step a tutorial shows at the moment. */
export interface PartRef {
	/** Number of the part within its step, from 1. */
	number: number;
	/** How many parts the step has. */
	count: number;
	/** The note of the part. */
	note: string;
	/** Id of the pane that holds the change the note is about. */
	pane: string;
	/** Id of the line the note stands under; `null` puts it at the top of the pane. */
	after: string | null;
}

/** A step applied up to one of its parts. */
export interface PartialStep {
	/** The panes, with what the parts applied did to them. */
	panes: PaneState[];
	/** The last part applied; `undefined` for a step without notes. */
	part: PartRef | undefined;
}

/** How a scenario is played. */
export interface PlayOptions {
	/** Whether the presentation is a tutorial: a step is taken part by part, each with its note. */
	tutor?: boolean;
}

/** A step a button can lead to. */
export interface StepRef {
	/** Id of the step. */
	id: string;
	/** Name of the step: the label of the button. */
	name: string;
}

/** A step of the scenario as the trail shows it. */
export interface TrailStop {
	/** Id of the step. */
	id: string;
	/** Name of the step. */
	name: string;
	/**
	 * Where the step stands relative to the path taken: `taken` is on
	 * the path behind the current step, `current` is the current step,
	 * `ahead` can still be reached from it, and `skipped` no longer
	 * can.
	 */
	status: 'taken' | 'current' | 'ahead' | 'skipped';
}

/**
 * How many lines one step, or several steps together, touched:
 * inserted, changed in place or removed. Blank lines are not counted.
 */
export interface LineCount {
	/** Lines touched in the `source` panes together. */
	source: number;
	/** How many of the `source` panes were touched. */
	sourcePanes: number;
	/** Lines touched in the `derived` panes together. */
	derived: number;
	/** How many of the `derived` panes were touched. */
	derivedPanes: number;
}

/** A mark of the legend with how many lines carry it. */
export interface MarkCount {
	/** The mark. */
	id: string;
	/** What the mark means. */
	label: string;
	/** How many lines of all panes carry the mark. */
	lines: number;
}

/** What the presentation shows at one moment. It depends only on the path taken. */
export interface PresentationState {
	/** Ids of the steps taken so far, the start step first. */
	path: string[];
	/** Id of the current step: the last one of `path`. */
	stepId: string;
	/** The current step. */
	step: Step;
	/** The panes, in display order. */
	panes: PaneState[];
	/** The steps reachable from the current one, in button order; none while parts of the current step are still to come. */
	next: StepRef[];
	/** In a tutorial: the part of the current step shown last. `undefined` anywhere else, at the start step and in a step without notes. */
	part: PartRef | undefined;
	/** Whether the current step is not the start step, so there is one to go back from. */
	canGoBack: boolean;
	/** Every step of the scenario, the start step first and a step always behind the steps that lead to it. */
	trail: TrailStop[];
	/** The marks of the legend, in its order, each with how many lines carry it at the moment. */
	marks: MarkCount[];
	/** What the current step touched, as far as it is shown; all zero at the start step, where counting begins. */
	stepCount: LineCount;
	/** What the steps after the start step touched together; a line touched by two steps counts twice. */
	totalCount: LineCount;
}

/** A text effect: `type` writes a line key by key behind a caret, `scramble` lets it settle out of random characters in colours that keep changing. */
export type EffectKind = 'type' | 'scramble';

/** A stretch of a line as a text effect shows it at one moment. */
export interface Segment {
	/**
	 * `text` shows as it is, `flux` is random characters that keep
	 * changing, `fresh` is new characters that show as themselves while
	 * their line still settles, `pending` takes its room but is not
	 * visible, `selected` is marked the way an editor marks what is
	 * about to be deleted, and `caret` marks the place of the next
	 * keystroke and has no text.
	 */
	kind: 'text' | 'flux' | 'fresh' | 'pending' | 'selected' | 'caret';
	/** The characters of the stretch. */
	text: string;
	/** For `flux` and `fresh`: which colour of a scramble the stretch has at the moment, a whole number from 0 up to `TONES`. */
	tone?: number;
}

/** The change of one line, split into what stays and what differs. */
export interface LineChange {
	/** What the old and the new content share at the start. */
	head: string;
	/** The stretch of the old content that goes. */
	old: string;
	/** The stretch of the new content that comes in its place. */
	fresh: string;
	/** What the old and the new content share at the end. */
	tail: string;
}

/** A line whose content on screen changes, for a text effect. */
export interface RevealItem {
	/** Id of the line. */
	id: string;
	/** What the line showed before; empty for a line that was not there. */
	from: string;
	/** What the line shows in the end; empty for a line that goes. */
	to: string;
	/** Whether the whole line goes. */
	removed?: boolean;
	/** For a line that goes: whether it stands right under the item before it, which goes too. */
	joined?: boolean;
}

/** A `RevealItem` laid out in time. */
export interface PlannedReveal extends RevealItem {
	/** The change from `from` to `to`. */
	change: LineChange;
	/** When the effect on the line starts, in milliseconds from the start of the whole. */
	start: number;
	/** For typing: when what goes is deleted; until then it is being selected. */
	cut: number;
	/** When the effect on the line ends. */
	end: number;
	/**
	 * For a scramble: for every character of the new stretch, the share
	 * of the line's time after which it shows as itself. For a line
	 * that goes, the same for its old content, read backwards: a
	 * character with the time `t` stops showing as itself at `1 - t`.
	 */
	times: number[];
}

/** One problem found in a scenario document. */
export interface ScenarioIssue {
	/** Stable kebab-case code, e.g. `unknown-line`. */
	code: string;
	/** Description of the problem. */
	message: string;
	/** Place in the document, e.g. `steps.limit.diffs.code[2]`. */
	where: string;
	/** For a problem that shows on a particular path: the steps taken, the failing one last. */
	path?: string[];
}

/** Format tag of this version of the catalogue document. */
export type CatalogueFormat = 'hhhop-demo-catalogue/1';

/** One scenario of a catalogue. */
export interface CatalogueEntry {
	/** Id of the scenario, the one its document carries; an address of the stage names the scenario by it. */
	id: string;
	/** Title of the scenario, the one its document carries. */
	title: string;
	/** Address of the scenario document, relative to the address of the catalogue. */
	src: string;
}

/** A catalogue document, as loaded from JSON: the scenarios a stage offers. */
export interface Catalogue {
	/** Format tag; a document carrying any other value is rejected. */
	format: CatalogueFormat;
	/** The scenarios, in display order; the first one is shown when none is asked for. */
	scenarios: CatalogueEntry[];
}

/** What a visitor has set on a stage; a setting the visitor has not touched is absent. */
export interface StageSettings {
	/** Pace of what a move shows, as a share of the usual one (see `ViewOptions.speed`). */
	speed?: number;
	/** Whether moves are shown in motion (see `ViewOptions.motion`). */
	motion?: boolean;
	/** Size of the text of a presentation, as a share of the usual one. */
	text?: number;
}

/** Options of `loadScenario` and `loadCatalogue`. */
export interface LoadOptions {
	/** The function that fetches the document; the global `fetch` by default. */
	fetch?: typeof fetch;
	/** Signal that cancels the request. */
	signal?: AbortSignal;
}

/** How the steps of a scenario are offered: `buttons` are the buttons of the next steps beside a trail of dots, `list` is a list of all steps to tick off. */
export type StepsLayout = 'buttons' | 'list';

/** How a presentation is shown. */
export interface ViewOptions extends PlayOptions {
	/**
	 * Whether the presentation takes the keyboard focus when it is
	 * shown, so its keys work at once. It leaves the focus where it is
	 * when something on the page already has it.
	 */
	focus?: boolean;
	/**
	 * How fast the changes of a move are shown, as a share of the usual
	 * pace: at 0.5 everything takes twice as long, at 2 half as long.
	 * 1 by default. A number below 0.1 counts as 0.1 and one above 10
	 * as 10; anything that is not a number above zero counts as 1.
	 */
	speed?: number;
	/**
	 * Whether a move forward shows its changes in motion: the text
	 * effects, the turns of the panes and the slides. Without the
	 * option the presentation follows the visitor's system, which may
	 * ask for reduced motion.
	 */
	motion?: boolean;
	/**
	 * How the steps are offered: as `buttons` above the panes, the
	 * default, or as a `list` of all steps, where a step taken is
	 * ticked off and one that can come next is a button.
	 */
	steps?: StepsLayout;
}

/** Options of `mount`. */
export interface MountOptions extends LoadOptions, ViewOptions {}
