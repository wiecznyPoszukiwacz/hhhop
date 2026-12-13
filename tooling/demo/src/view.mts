/**
 * DOM view of a presentation: the panes, the current step and the
 * buttons that move between steps. This is the only module of the
 * package that touches the DOM.
 *
 * The panes stand on two sides, the `source` ones and the `derived`
 * ones, and a side shows one of its panes at a time. Above it stand
 * the tabs of its panes: a pane has its tab while it holds a line, so
 * a file comes with its first line and goes with its last. A tab is a
 * button that shows its pane; on a side of one pane it is plain text.
 * The tab of a pane the last step touched is marked `is-touched`.
 *
 * The view draws every pane anew when its content changes. Appearance
 * belongs to the stylesheet, which keys on the classes and `data-`
 * attributes written here. The only inline styles the view sets are
 * two custom properties: `--demo-shift` of a line, the distance from
 * the place the line had before the redraw, for the stylesheet to slide
 * it from there, and `--demo-speed` of the presentation, the pace the
 * stylesheet divides the times of its slides by. The presentation is
 * marked `data-motion`, `on` or `off`, for the stylesheet to move
 * things or keep them still (see the option `motion`).
 *
 * After a move forward the panes that change take their turns, in
 * display order, and the side of a pane shows it for its turn: the
 * pane is redrawn and what changed in it is shown by a text effect,
 * and after a pause the next pane of the side follows. In a `source`
 * pane the change is typed in. Before the first `derived` pane the
 * side of those panes shows for a moment that it is being worked on,
 * marked `is-working`; what changed in such a pane settles out of
 * random characters, in colours that keep changing until the line has
 * settled. A line that goes stays in its place, marked `is-removed`,
 * until its pane has shown it going. The option `speed` sets the pace
 * of all that: the text effects, the moment of work, the pauses and
 * the slides; `setSpeed` changes it for the moves to come. A click on
 * a tab while the turns are still on ends them at once: every pane
 * shows what it holds. Without motion, which the option `motion` and
 * `setMotion` decide and otherwise the visitor's system, a move
 * forward shows its whole state at once, as any other move does.
 *
 * A tutorial shows the note of the current part in its pane, under the
 * line it is about, with the buttons that lead on: to the next part
 * or, after the last one, to the next steps.
 *
 * The trail, next to the buttons, shows every step of the scenario as
 * a dot. A step on the path behind the current one is a button that
 * returns to it.
 *
 * With the option `steps` set to `list` the presentation, marked
 * `data-steps="list"`, has a list of all steps in place of the buttons
 * of the next steps and of the trail, for the stylesheet to set beside
 * the panes. A step on the path is ticked off, and one behind the
 * current step is a button that returns to it; a step that can come
 * next is a button that takes it.
 *
 * The legend, under the counter, says what the marks of lines mean
 * and how many lines carry each of them at the moment. A marked line
 * has the meaning of its marks as its hint.
 *
 * Inside the presentation the right arrow key leads on, to the next
 * part of a tutorial or else to the first of the next steps, and the
 * left one leaves the current step. The keys are heard while the focus
 * is in the presentation; a click anywhere in it brings the focus
 * there.
 *
 * The name and the description of the current step keep the room the
 * tallest of all steps needs, so the panes below stay where they are
 * from step to step: the texts of all steps lie under the one shown,
 * invisible, marked `demo-ghost`.
 */

import { driftedText, driftGroups, driftPause, nextTurn } from './drift.mjs';
import { loadScenario } from './load.mjs';
import { linkMap } from './links.mjs';
import { Player } from './player.mjs';
import { Reveal, speedOf } from './reveal.mjs';
import { ScenarioError } from './scenario.mjs';
import { panesOn } from './sides.mjs';
import type { EffectKind, Line, LineCount, MountOptions, PaneSide, PaneState, PresentationState, RevealItem, Scenario, Segment, TrailStop, ViewOptions } from './types.mjs';

/** Label of the button that goes back one step. */
const BACK_LABEL = 'Back';
/** Label of the button that returns to the start step. */
const RESTART_LABEL = 'Start over';
/** Label of the count of what the current step touched. */
const STEP_COUNT_LABEL = 'This step';
/** Label of the count of what all steps so far touched. */
const TOTAL_COUNT_LABEL = 'So far';
/** Name of the trail, for assistive technology. */
const TRAIL_LABEL = 'Steps';
/** What a button of the trail says in front of the name of its step. */
const BACK_TO_LABEL = 'Back to';
/** What the trail says behind the name of a step that can no longer be reached. */
const SKIPPED_LABEL = 'skipped';
/** What the list of steps says behind the name of a step on the path. */
const DONE_LABEL = 'done';
/** What the list of steps says behind the name of a step that is still to come. */
const TODO_LABEL = 'to do';
/** Label of the button of a note that shows the next part of the step. */
const NEXT_PART_LABEL = 'Next';
/** The key that leads on, as `KeyboardEvent.key` names it. */
const FORWARD_KEY = 'ArrowRight';
/** The key that leaves the current step, as `KeyboardEvent.key` names it. */
const BACK_KEY = 'ArrowLeft';
/** Label a side shows while its panes are being worked on. */
const WORKING_LABEL = 'AI at work';
/** Time the side of the panes about to change shows that they are being worked on, in milliseconds at the usual pace. */
const WORK_DURATION = 900;
/** Time a pane that has had its turn stays in sight before the next pane of its side takes over, in milliseconds at the usual pace. */
const TURN_PAUSE = 500;
/** The sides, in the order they are shown. */
const SIDES: readonly PaneSide[] = ['source', 'derived'];
/** Name of the tabs of each side, for assistive technology. */
const SIDE_LABELS: Record<PaneSide, string> = { source: 'Source files', derived: 'Derived files' };

/** How many notes were shown so far, in all presentations of the page: the source of their ids. */
let notesShown = 0;

/** Creates an element with the class `className` and, when given, the text `text`. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Returns `count` followed by `noun` in the number it calls for, e.g. `1 line` or `3 lines`. */
function plural(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Describes `lines` touched in `files` files in words, e.g. `14 lines in 4 files`, or `0 lines` when no file was touched. */
function describeSide(lines: number, files: number): string {
	return files > 0 ? `${plural(lines, 'line')} in ${plural(files, 'file')}` : plural(0, 'line');
}

/**
 * Describes `count` in words, e.g. `2 lines in cart.hhhop → 14 lines
 * in 4 files`. `source` is the title of the `source` pane of a scenario
 * that has one such; for any other scenario it is `undefined`, and the
 * files touched on that side are counted too, e.g. `3 lines in 2 files
 * → 14 lines in 4 files`.
 */
function describeCount(count: LineCount, source: string | undefined): string {
	const written = source === undefined ? describeSide(count.source, count.sourcePanes) : `${plural(count.source, 'line')} in ${source}`;
	return `${written} → ${describeSide(count.derived, count.derivedPanes)}`;
}

/**
 * Builds the item of `stop` for the list of steps; `next` holds the ids
 * of the steps that can come next, in button order. The step is a
 * button when it is on the path behind the current one, to return to,
 * or can come next; any other is plain text. What the stylesheet shows
 * in front of the name, a box ticked or not, is said behind it for
 * assistive technology.
 */
function taskOf(stop: TrailStop, next: readonly string[]): HTMLLIElement {
	const item = element('li', 'demo-task-item');
	item.dataset['status'] = stop.status;
	if (stop.status === 'current') item.setAttribute('aria-current', 'step');
	const task = element(stop.status === 'taken' || next.includes(stop.id) ? 'button' : 'span', 'demo-task', stop.name);
	if (task instanceof HTMLButtonElement) {
		task.type = 'button';
		task.dataset['step'] = stop.id;
		if (next[0] === stop.id) task.setAttribute('aria-keyshortcuts', FORWARD_KEY);
	}
	const done = stop.status === 'taken' || stop.status === 'current';
	task.append(element('span', 'demo-task-state', `, ${done ? DONE_LABEL : stop.status === 'skipped' ? SKIPPED_LABEL : TODO_LABEL}`));
	item.append(task);
	return item;
}

/**
 * Returns a box that holds `node` and is as tall as the tallest of
 * `texts` makes an element like it: every text lies in the box under
 * `node`, in an invisible copy of it that assistive technology skips.
 * `node` must still be empty.
 */
function reserve(node: HTMLElement, texts: readonly string[]): HTMLElement {
	const box = element('div', 'demo-reserve');
	box.append(node);
	for (const text of new Set(texts)) {
		const ghost = node.cloneNode(false) as HTMLElement;
		ghost.classList.add('demo-ghost');
		ghost.textContent = text;
		ghost.setAttribute('aria-hidden', 'true');
		box.append(ghost);
	}
	return box;
}

/** Describes `stop` in words, e.g. `Back to: Start`: the text of its dot in the trail. */
function describeStop(stop: TrailStop): string {
	if (stop.status === 'taken') return `${BACK_TO_LABEL}: ${stop.name}`;
	return stop.status === 'skipped' ? `${stop.name} (${SKIPPED_LABEL})` : stop.name;
}

/** Shows one scenario inside a root element and lets the visitor move through its steps. */
export class PresentationView {
	/** The element the presentation lives in. */
	private readonly root: HTMLElement;
	/** Holds the path taken and computes the state. */
	private readonly player: Player;
	/** The outermost element of the presentation. */
	private readonly frame: HTMLElement;
	/** How fast the changes of a move are shown, as a share of the usual pace. */
	private speed: number;
	/** Whether moves are shown in motion; `undefined` leaves that to the visitor's system. */
	private motion: boolean | undefined;
	/** Whether the steps are offered as a list to tick off, not as buttons beside a trail. */
	private readonly listed: boolean;
	/** The side each pane stands on, keyed by pane id, in display order. */
	private readonly sides = new Map<string, PaneSide>();
	/** The element of each pane, keyed by pane id. */
	private readonly paneNodes = new Map<string, HTMLElement>();
	/** The tab of each pane, keyed by pane id. */
	private readonly tabs = new Map<string, HTMLElement>();
	/** Id of the pane each side shows. */
	private readonly opened = new Map<PaneSide, string>();
	/** Ids of the panes drawn with the marks of a step that touched them. */
	private readonly touched = new Set<string>();
	/** The element holding the lines of each pane, keyed by pane id. */
	private readonly paneBodies = new Map<string, HTMLElement>();
	/** Shows the name of the current step. */
	private readonly stepName: HTMLElement;
	/** Shows the description of the current step. */
	private readonly stepDescription: HTMLElement;
	/** Shows what the current step touched. */
	private readonly stepCount: HTMLElement;
	/** Shows what all steps so far touched. */
	private readonly totalCount: HTMLElement;
	/** Title of the `source` pane, which the counter names, when the scenario has one such. */
	private readonly sourceTitle: string | undefined;
	/** Shows what the marks of lines mean and how many lines carry each. */
	private readonly legend: HTMLElement;
	/** What every mark of the legend means, keyed by mark. */
	private readonly markLabels: Map<string, string>;
	/** Goes back one step. */
	private readonly backButton: HTMLButtonElement;
	/** Returns to the start step. */
	private readonly restartButton: HTMLButtonElement;
	/** Holds one button per step reachable from the current one. */
	private readonly nextButtons: HTMLElement;
	/** Holds one dot per step of the scenario or, when the steps are a list, one task per step. */
	private readonly trail: HTMLOListElement;
	/** The element of every line shown, keyed by line id. */
	private readonly lineNodes = new Map<string, HTMLElement>();
	/** The content of every line shown, keyed by line id; while a text effect plays, a line may show less than this. */
	private readonly texts = new Map<string, string>();
	/** The text effect that is playing, when one is. */
	private effect: Reveal | undefined;
	/** The timer that ends the moment in which panes show that they are being worked on, while it runs. */
	private working: number | undefined;
	/** The timer that ends the pause between the turns of two panes, while it runs. */
	private pausing: number | undefined;
	/** Whether panes are still taking their turns after a move forward. */
	private playing = false;
	/** Id of the step whose panes have shown that already, so the later parts of the step do not repeat it. */
	private worked: string | undefined;
	/** The note shown, when one is. */
	private note: HTMLElement | undefined;
	/** For every line shown that has links: the ids of the lines linked to it. */
	private links = new Map<string, string[]>();
	/** The elements that carry `is-traced` or `is-linked` at the moment. */
	private marked: HTMLElement[] = [];
	/** Id of the linked line under the pointer. */
	private pointed: string | undefined;
	/** Id of the linked line the keyboard moved the focus to. */
	private focused: string | undefined;
	/** Id of the linked line pinned by a click or a tap. */
	private pinned: string | undefined;
	/** Id of the line whose links are shown at the moment. */
	private traced: string | undefined;
	/** The position each group of variants shows, keyed by group; a group without an entry shows the lines' own content. */
	private readonly positions = new Map<string, number>();
	/** The timer of the next turn of the variants, while it runs. */
	private drifting: number | undefined;
	/** The text effect of a turn of the variants, while it plays. */
	private turnEffect: Reveal | undefined;
	/** Ids of the lines the turn that is playing changes. */
	private turnLines: string[] = [];

	/** Builds the presentation of `scenario` in `root`, replacing the root's content, and shows the start step. */
	public constructor(root: HTMLElement, scenario: Scenario, options: ViewOptions = {}) {
		this.root = root;
		this.player = new Player(scenario, options);

		this.frame = element('section', 'demo');
		this.frame.dataset['scenario'] = scenario.id;
		this.speed = speedOf(options.speed);
		this.frame.style.setProperty('--demo-speed', String(this.speed));
		this.motion = options.motion;
		this.animated();
		this.listed = options.steps === 'list';
		if (this.listed) this.frame.dataset['steps'] = 'list';
		// A click anywhere inside brings the focus here, and with it the keys.
		this.frame.tabIndex = -1;
		this.frame.addEventListener('keydown', (event) => this.press(event));
		const panes = element('div', 'demo-panes');
		for (const side of SIDES) {
			const ids = new Set(panesOn(scenario, side));
			if (ids.size === 0) continue;
			const box = element('div', 'demo-side');
			box.dataset['side'] = side;
			const tabs = element('div', 'demo-tabs');
			tabs.setAttribute('role', 'group');
			tabs.setAttribute('aria-label', SIDE_LABELS[side]);
			box.append(tabs);
			for (const pane of scenario.panes) {
				if (!ids.has(pane.id)) continue;
				// A side of one pane has nothing to switch between.
				const tab = element(ids.size > 1 ? 'button' : 'span', 'demo-tab', pane.title);
				if (tab instanceof HTMLButtonElement) tab.type = 'button';
				tab.dataset['pane'] = pane.id;
				tabs.append(tab);
				const figure = element('figure', 'demo-pane');
				figure.dataset['pane'] = pane.id;
				figure.dataset['language'] = pane.language;
				figure.setAttribute('aria-label', pane.title);
				const body = element('div', 'demo-lines');
				figure.append(body);
				box.append(figure);
				this.sides.set(pane.id, side);
				this.tabs.set(pane.id, tab);
				this.paneNodes.set(pane.id, figure);
				this.paneBodies.set(pane.id, body);
			}
			if (side === 'derived') {
				// Decoration only: what the panes hold afterwards is what counts.
				const status = element('span', 'demo-side-status', WORKING_LABEL);
				status.setAttribute('aria-hidden', 'true');
				tabs.append(status);
			}
			panes.append(box);
		}
		panes.addEventListener('pointerover', (event) => {
			this.pointed = this.linkedLineAt(event.target);
			this.trace();
		});
		panes.addEventListener('pointerout', (event) => {
			this.pointed = this.linkedLineAt(event.relatedTarget);
			this.trace();
		});
		panes.addEventListener('focusin', (event) => {
			// Only a focus the keyboard moved counts: a click or a tap focuses the line too, and that one is a pin.
			if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
			this.focused = this.linkedLineAt(event.target);
			this.trace();
			if (this.focused !== undefined) this.follow(this.focused);
		});
		panes.addEventListener('focusout', () => {
			this.focused = undefined;
			this.trace();
		});
		panes.addEventListener('click', (event) => {
			const tab = event.target instanceof Element ? event.target.closest<HTMLElement>('button.demo-tab') : null;
			if (tab) {
				// What is pinned stays pinned, so its links can be looked up pane by pane.
				this.finish();
				this.open(tab.dataset['pane'] ?? '');
				return;
			}
			// A click that ends a text selection is not a pin.
			if (document.getSelection()?.isCollapsed === false) return;
			const id = this.linkedLineAt(event.target);
			this.pinned = id === this.pinned ? undefined : id;
			this.trace();
			if (this.pinned !== undefined) this.follow(this.pinned);
		});

		const step = element('div', 'demo-step');
		step.setAttribute('aria-live', 'polite');
		this.stepName = element('p', 'demo-step-name');
		this.stepDescription = element('p', 'demo-step-description');
		const count = element('p', 'demo-count');
		this.stepCount = element('span', 'demo-count-step');
		this.totalCount = element('span', 'demo-count-total');
		const sources = panesOn(scenario, 'source');
		this.sourceTitle = sources.length === 1 ? scenario.panes.find((pane) => pane.id === sources[0])?.title : undefined;
		// With all panes on one side there is nothing to set against anything.
		count.hidden = sources.length === 0 || sources.length === scenario.panes.length;
		count.append(this.stepCount, this.totalCount);
		this.legend = element('p', 'demo-legend');
		this.markLabels = new Map(Object.entries(scenario.marks ?? {}).map(([mark, spec]) => [mark, spec.label]));
		this.legend.hidden = this.markLabels.size === 0;
		const steps = Object.values(scenario.steps);
		step.append(
			reserve(this.stepName, steps.map((each) => each.name)),
			reserve(this.stepDescription, steps.map((each) => each.description)),
			count,
			this.legend,
		);

		const controls = element('div', 'demo-controls');
		this.nextButtons = element('div', 'demo-next');
		this.backButton = element('button', 'demo-button demo-back', BACK_LABEL);
		this.restartButton = element('button', 'demo-button demo-restart', RESTART_LABEL);
		this.backButton.type = 'button';
		this.restartButton.type = 'button';
		this.backButton.setAttribute('aria-keyshortcuts', BACK_KEY);
		this.trail = element('ol', this.listed ? 'demo-tasks' : 'demo-trail');
		this.trail.setAttribute('aria-label', TRAIL_LABEL);
		if (this.listed) controls.append(this.trail, this.backButton, this.restartButton);
		else controls.append(this.nextButtons, this.backButton, this.restartButton, this.trail);

		this.backButton.addEventListener('click', () => this.move(this.player.back(), false));
		this.restartButton.addEventListener('click', () => this.move(this.player.restart(), false));
		this.nextButtons.addEventListener('click', (event) => {
			const button = event.target instanceof Element ? event.target.closest('button') : null;
			const stepId = button?.dataset['step'];
			if (stepId !== undefined) this.move(this.player.advance(stepId), true);
		});
		this.trail.addEventListener('click', (event) => {
			const button = event.target instanceof Element ? event.target.closest('button') : null;
			const stepId = button?.dataset['step'];
			if (stepId === undefined) return;
			// In a list of steps a button leads on as well as back.
			if (this.player.state.next.some((next) => next.id === stepId)) this.move(this.player.advance(stepId), true);
			else this.move(this.player.backTo(stepId), false);
		});

		// The buttons come first so they stay where they are while the panes below grow and shrink.
		this.frame.append(element('h2', 'demo-title', scenario.title), controls, step, panes);
		const state = this.player.state;
		this.renderStep(state);
		this.redraw(state.panes, false, false, false);
		root.replaceChildren(this.frame);
		if (options.focus === true && document.activeElement === document.body) this.frame.focus({ preventScroll: true });
		this.drift();
	}

	/** Sets the pace of what the moves to come show (see `ViewOptions.speed`); what is on its way keeps its pace. */
	public setSpeed(speed: number): void {
		this.speed = speedOf(speed);
		this.frame.style.setProperty('--demo-speed', String(this.speed));
	}

	/**
	 * Sets whether moves are shown in motion (see `ViewOptions.motion`);
	 * `undefined` leaves that to the visitor's system again. Without
	 * motion, the turns a move left in progress end at once.
	 */
	public setMotion(motion: boolean | undefined): void {
		this.motion = motion;
		if (this.animated()) {
			this.drift();
			return;
		}
		this.finish();
		this.still();
	}

	/** Tells whether moves are shown in motion at the moment, and marks the presentation `data-motion` to say so. */
	private animated(): boolean {
		const animated = this.motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.frame.dataset['motion'] = animated ? 'on' : 'off';
		return animated;
	}

	/**
	 * Makes the move of a key pressed inside the presentation: the
	 * right arrow leads on (see `Player.forward`), the left one leaves
	 * the current step. A key held down, a key with a modifier and a
	 * key that has nowhere to lead are left to the browser.
	 */
	private press(event: KeyboardEvent): void {
		if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		let state: PresentationState | undefined;
		if (event.key === FORWARD_KEY) state = this.player.forward();
		else if (event.key === BACK_KEY && this.player.state.canGoBack) state = this.player.back();
		if (!state) return;
		event.preventDefault();
		// What has the focus inside a pane may go with the move; the frame keeps the keys coming.
		if (document.activeElement?.closest('.demo-panes')) this.frame.focus({ preventScroll: true });
		this.move(state, event.key === FORWARD_KEY);
	}

	/**
	 * Shows `state` after a move the visitor made, and keeps the
	 * keyboard focus on a usable button. After a move `forward` the
	 * changes come with text effects, unless the presentation is shown
	 * without motion: the panes that change take their turns (see
	 * `unfold`), and the others show the state at once. Any other move
	 * shows the whole state at once: one forward lets every side show
	 * the first of its panes that changed, and after one back a side
	 * shows the pane it showed, while that one has its tab. The note of
	 * a tutorial part comes as soon as its pane is drawn.
	 */
	private move(state: PresentationState, forward: boolean): void {
		this.halt();
		this.dismiss();
		if (!forward || this.frame.dataset['step'] !== state.stepId) this.worked = undefined;
		this.renderStep(state);
		const part = state.part;
		if (forward && this.animated()) {
			const changing = state.panes.filter((pane) => this.differs(pane));
			// Until its turn a pane shows the state before the move, without the marks of the step before.
			for (const pane of changing) {
				for (const line of this.paneBodies.get(pane.id)?.children ?? []) line.classList.remove('is-inserted', 'is-changed');
				this.touched.delete(pane.id);
			}
			this.redraw(state.panes.filter((pane) => !changing.includes(pane)), true, false, false);
			if (part && !changing.some((pane) => pane.id === part.pane)) this.annotate(state);
			this.playing = true;
			this.unfold(state, changing);
		} else {
			this.redraw(state.panes, state.canGoBack, false, forward);
			this.annotate(state);
		}
		// With a note to come, the focus waits for its buttons.
		if (!part) this.refocus();
		this.drift();
	}

	/**
	 * Gives the first of `panes` its turn and then the others theirs.
	 * The side of the pane shows it; the pane is redrawn as `state` has
	 * it, and what changed is typed in, or in a `derived` pane settles
	 * out of random characters, after the moment of work the step
	 * starts such panes with (see `work`). Before the next pane of the
	 * same side takes over there is a pause, and a pane left without a
	 * line keeps its tab for that long. After the last turn the side of
	 * the note shows the pane of the note again.
	 */
	private unfold(state: PresentationState, panes: readonly PaneState[]): void {
		const [pane, ...later] = panes;
		if (!pane) {
			this.playing = false;
			for (const caret of this.frame.querySelectorAll('.demo-caret')) caret.remove();
			if (this.note && state.part) {
				this.open(state.part.pane);
				this.refocus(this.note.querySelector('button') ?? undefined);
			}
			return;
		}
		const derived = this.sides.get(pane.id) !== 'source';
		/** Redraws the pane and plays its effect. */
		const show = (): void => {
			const items = this.redraw([pane], true, true, true);
			if (state.part?.pane === pane.id) this.annotate(state);
			this.play(derived ? 'scramble' : 'type', items, () => {
				const stays = pane.lines.length > 0;
				if (stays) this.sweep(this.leftovers([pane]));
				/** Leaves the pane for the ones after it. */
				const leave = (): void => {
					if (!stays) this.sweep(this.leftovers([pane]));
					this.unfold(state, later);
				};
				const next = later[0];
				if (next && this.sides.get(next.id) === this.sides.get(pane.id)) this.pause(leave);
				else leave();
			});
		};
		if (!derived) {
			show();
			return;
		}
		// A file that is there already is in sight while it is worked on.
		if (this.tabs.get(pane.id)?.hidden === false) this.open(pane.id);
		this.work(state.stepId, [pane], show);
	}

	/** Calls `done` after the pause between the turns of two panes; a pause the next move cuts short never ends. */
	private pause(done: () => void): void {
		this.pausing = window.setTimeout(() => {
			this.pausing = undefined;
			done();
		}, TURN_PAUSE / this.speed);
	}

	/** Ends at once the turns a move forward left in progress: every pane shows the state, and the note of the part stands. */
	private finish(): void {
		if (!this.playing) return;
		const state = this.player.state;
		this.halt();
		this.redraw(state.panes, state.canGoBack, false, false);
		if (!this.note) this.annotate(state);
	}

	/**
	 * Draws `panes` (see `renderPane`) and brings the tabs in line with
	 * them. With `lead` every side then shows the first of the panes
	 * drawn that differed from what it showed. Returns the lines for a
	 * text effect, pane after pane.
	 */
	private redraw(panes: readonly PaneState[], showChanges: boolean, animated: boolean, lead: boolean): RevealItem[] {
		const changing = lead ? panes.filter((pane) => this.differs(pane)) : [];
		const items = panes.flatMap((pane) => this.renderPane(pane, showChanges, animated));
		this.syncTabs();
		for (const side of SIDES) {
			const first = changing.find((pane) => this.sides.get(pane.id) === side && this.tabs.get(pane.id)?.hidden === false);
			if (first) this.open(first.id);
		}
		return items;
	}

	/**
	 * Brings the tabs in line with what the panes hold. A pane has its
	 * tab while it holds a line, one that is going included, or the
	 * note; on a side where no pane does, the first pane has its tab.
	 * The tab of a pane drawn with the marks of a step that touched it
	 * is marked `is-touched`. A side whose pane lost its tab shows the
	 * first of its panes that has one.
	 */
	private syncTabs(): void {
		for (const side of SIDES) {
			const ids = [...this.sides].flatMap(([id, at]) => (at === side ? [id] : []));
			const filled = ids.filter((id) => this.paneBodies.get(id)?.querySelector('.demo-line, .demo-note'));
			const tabbed = filled.length > 0 ? filled : ids.slice(0, 1);
			for (const id of ids) {
				const tab = this.tabs.get(id);
				if (!tab) continue;
				tab.hidden = !tabbed.includes(id);
				tab.classList.toggle('is-touched', this.touched.has(id));
			}
			const opened = this.opened.get(side);
			const next = opened !== undefined && tabbed.includes(opened) ? opened : tabbed[0];
			if (next !== undefined) this.open(next);
		}
	}

	/** Lets the side of the pane `id` show that pane, and its tab say so. */
	private open(id: string): void {
		const side = this.sides.get(id);
		if (side === undefined) return;
		this.opened.set(side, id);
		for (const [other, at] of this.sides) {
			if (at !== side) continue;
			this.paneNodes.get(other)?.classList.toggle('is-shown', other === id);
			const tab = this.tabs.get(other);
			if (tab instanceof HTMLButtonElement) tab.setAttribute('aria-pressed', String(other === id));
		}
		// Which tabs the links shown light depends on the panes shown.
		this.traced = undefined;
		this.trace();
	}

	/** Returns the id of the pane that holds `node`. */
	private paneOf(node: Element): string | undefined {
		return node.closest<HTMLElement>('.demo-pane')?.dataset['pane'];
	}

	/** Stops what the last move left in progress: a text effect, the moment in which a side shows that its panes are being worked on, or the pause between the turns of two panes. */
	private halt(): void {
		this.playing = false;
		this.effect?.stop();
		this.effect = undefined;
		window.clearTimeout(this.working);
		this.working = undefined;
		window.clearTimeout(this.pausing);
		this.pausing = undefined;
		for (const side of this.frame.querySelectorAll('.is-working')) side.classList.remove('is-working');
		this.rest();
	}

	/** Returns the content the line `line` shows: its own, or the variant its group is at. */
	private textOf(line: Line): string {
		return driftedText(line, this.positions.get(line.variants?.group ?? '') ?? 0);
	}

	/** Waits for the next turn of the variants; a wait in progress starts anew. Without motion, and in a state without variants, there is nothing to wait for. */
	private drift(): void {
		window.clearTimeout(this.drifting);
		this.drifting = undefined;
		if (!this.animated() || driftGroups(this.player.state.panes).size === 0) return;
		this.drifting = window.setTimeout(() => {
			this.drifting = undefined;
			this.turnOver();
		}, driftPause(Math.random) / this.speed);
	}

	/**
	 * Makes a turn of the variants: the lines of one group, picked at
	 * random, settle into another of their contents, all at once, and
	 * the wait for the next turn begins. While a move is still shown,
	 * and while the page is hidden, the turn is put off; a presentation
	 * taken out of the page makes no more turns.
	 */
	private turnOver(): void {
		if (!this.frame.isConnected) return;
		const panes = this.player.state.panes;
		const busy = this.playing || this.effect !== undefined || this.turnEffect !== undefined || document.hidden;
		const turn = busy ? undefined : nextTurn(driftGroups(panes), this.positions, Math.random);
		if (!turn) {
			this.drift();
			return;
		}
		this.positions.set(turn.group, turn.position);
		const items: RevealItem[] = [];
		for (const line of panes.flatMap((pane) => pane.lines)) {
			if (line.variants?.group !== turn.group || !this.lineNodes.has(line.id)) continue;
			const to = this.textOf(line);
			items.push({ id: line.id, from: this.texts.get(line.id) ?? '', to });
			this.texts.set(line.id, to);
		}
		this.turnLines = items.map((item) => item.id);
		const effect = new Reveal('scramble', items, (id, segments) => this.show(id, segments), () => undefined, () => {
			if (this.turnEffect !== effect) return;
			this.turnEffect = undefined;
			this.turnLines = [];
			this.drift();
		}, this.speed);
		this.turnEffect = effect;
		effect.start();
	}

	/** Stops the drift of the variants: the wait for the next turn, and a turn that is playing, whose lines show at once what they were turning to. */
	private rest(): void {
		window.clearTimeout(this.drifting);
		this.drifting = undefined;
		this.turnEffect?.stop();
		this.turnEffect = undefined;
		for (const id of this.turnLines) {
			const node = this.lineNodes.get(id);
			if (node) node.textContent = this.texts.get(id) ?? '';
		}
		this.turnLines = [];
	}

	/** Ends the drift of the variants: no turn is waited for, and every line shows its own content again. */
	private still(): void {
		this.rest();
		this.positions.clear();
		for (const line of this.player.state.panes.flatMap((pane) => pane.lines)) {
			const node = this.lineNodes.get(line.id);
			if (!line.variants || !node || this.texts.get(line.id) === line.text) continue;
			node.textContent = line.text;
			this.texts.set(line.id, line.text);
		}
	}

	/** Tells whether `pane` differs from what its element shows: in its lines or in their content. */
	private differs(pane: PaneState): boolean {
		const shown = [...(this.paneBodies.get(pane.id)?.children ?? [])].flatMap((node) => {
			const id = node instanceof HTMLElement && !node.classList.contains('is-removed') ? node.dataset['line'] : undefined;
			return id === undefined ? [] : [id];
		});
		return shown.length !== pane.lines.length || pane.lines.some((line, index) => shown[index] !== line.id || this.texts.get(line.id) !== this.textOf(line));
	}

	/**
	 * Lets the sides of `panes`, which are about to change, show for a
	 * moment that they are being worked on, and then calls `done`. With
	 * no pane to change, and when the step `stepId` has shown that
	 * already, `done` is called at once. A moment the next move cuts
	 * short never ends.
	 */
	private work(stepId: string, panes: PaneState[], done: () => void): void {
		if (panes.length === 0 || this.worked === stepId) {
			done();
			return;
		}
		this.worked = stepId;
		for (const pane of panes) this.paneNodes.get(pane.id)?.closest('.demo-side')?.classList.add('is-working');
		this.working = window.setTimeout(() => {
			this.working = undefined;
			for (const side of this.frame.querySelectorAll('.is-working')) side.classList.remove('is-working');
			done();
		}, WORK_DURATION / this.speed);
	}

	/** Moves the keyboard focus, when a move took it away, to `preferred` or else to the first usable button. The page does not scroll away from a note. */
	private refocus(preferred?: HTMLElement): void {
		const focused = document.activeElement;
		const lost = !(focused instanceof HTMLElement) || !this.root.contains(focused) || (focused instanceof HTMLButtonElement && focused.disabled);
		if (lost) (preferred ?? this.onward() ?? this.backButton).focus({ preventScroll: this.note !== undefined });
	}

	/** Returns the first button outside the panes that leads to a next step, when there is one. */
	private onward(): HTMLButtonElement | null {
		return this.listed ? this.trail.querySelector<HTMLButtonElement>('[data-status="ahead"] button') : this.nextButtons.querySelector('button');
	}

	/**
	 * Shows the note of the part of `state`, when it has one, in its
	 * pane, which must be drawn already: under the line the note is
	 * about and under the lines that are going from there. The side of
	 * the pane shows it. The note carries the buttons that lead on: to
	 * the next part or, after the last one, to the steps reachable from
	 * here.
	 */
	private annotate(state: PresentationState): void {
		const part = state.part;
		const body = part ? this.paneBodies.get(part.pane) : undefined;
		if (!part || !body) return;
		const note = element('div', 'demo-note');
		note.setAttribute('role', 'note');
		const text = element('p', 'demo-note-text', part.note);
		text.id = `demo-note-${++notesShown}`;
		/** Builds a button of the note that makes the move `act`. */
		const button = (label: string, act: () => PresentationState): HTMLButtonElement => {
			const node = element('button', 'demo-button demo-forward', label);
			node.type = 'button';
			node.setAttribute('aria-describedby', text.id);
			node.addEventListener('click', () => this.move(act(), true));
			return node;
		};
		const buttons = part.number < part.count
			? [button(NEXT_PART_LABEL, () => this.player.proceed())]
			: state.next.map((next) => button(next.name, () => this.player.advance(next.id)));
		buttons[0]?.setAttribute('aria-keyshortcuts', FORWARD_KEY);
		const actions = element('div', 'demo-note-actions');
		actions.append(...buttons, element('span', 'demo-note-progress', `${part.number} / ${part.count}`));
		note.append(text, actions);
		const under = part.after === null ? undefined : this.lineNodes.get(part.after);
		let below = under ? under.nextElementSibling : body.firstElementChild;
		while (below?.classList.contains('is-removed')) below = below.nextElementSibling;
		this.settle(() => body.insertBefore(note, below));
		this.note = note;
		this.syncTabs();
		this.open(part.pane);
		note.scrollIntoView({ block: 'nearest' });
		this.refocus(buttons[0]);
	}

	/** Takes the note shown away. */
	private dismiss(): void {
		const note = this.note;
		if (!note) return;
		this.note = undefined;
		this.settle(() => note.remove());
		this.syncTabs();
	}

	/** Plays the text effect `effect` on `items` and calls `done` when it is over; an effect stopped by the next move never ends. */
	private play(effect: EffectKind, items: RevealItem[], done: () => void): void {
		const show = (id: string, segments: Segment[]): void => this.show(id, segments);
		const drop = (ids: string[]): void => this.sweep(ids.flatMap((id) => this.lineNodes.get(id) ?? []));
		const reveal = new Reveal(effect, items, show, drop, () => {
			if (this.effect === reveal) this.effect = undefined;
			done();
		}, this.speed);
		this.effect = reveal;
		reveal.start();
	}

	/** Shows `segments` as the content of the line `id`: plain text as it is, every other stretch in an element the stylesheet keys on, with its colour of a scramble as `data-tone`. */
	private show(id: string, segments: Segment[]): void {
		this.lineNodes.get(id)?.replaceChildren(...segments.map((segment) => {
			if (segment.kind === 'text') return segment.text;
			const node = element('span', `demo-${segment.kind}`, segment.text);
			if (segment.tone !== undefined) node.dataset['tone'] = String(segment.tone);
			return node;
		}));
	}

	/** Scrolls `body`, when it scrolls on its own as in the stage layout, so that `line` is in sight; a line already in sight stays where it is. */
	private reveal(body: HTMLElement, line: Element): void {
		if (body.scrollHeight <= body.clientHeight) return;
		const bounds = line.getBoundingClientRect();
		const top = bounds.top - body.getBoundingClientRect().top + body.scrollTop;
		const inSight = top >= body.scrollTop && top + bounds.height <= body.scrollTop + body.clientHeight;
		if (!inSight) body.scrollTo({ top: Math.max(0, top - body.clientHeight / 4) });
	}

	/** Returns the id of the line that holds `target`, when that line has links. */
	private linkedLineAt(target: EventTarget | null): string | undefined {
		const id = target instanceof Element ? target.closest<HTMLElement>('.demo-line')?.dataset['line'] : undefined;
		return id !== undefined && this.links.has(id) ? id : undefined;
	}

	/**
	 * Shows the links of the line under the pointer, or else of the line
	 * the keyboard focused, or else of the pinned line: that line and
	 * the lines linked to it are marked, the ones marked before are not.
	 * A linked line in a pane that is not shown marks the tab of its
	 * pane as well.
	 */
	private trace(): void {
		const traced = this.pointed ?? this.focused ?? this.pinned;
		if (traced === this.traced) return;
		this.traced = traced;
		for (const node of this.marked) node.classList.remove('is-traced', 'is-linked');
		this.marked = [];
		this.frame.classList.toggle('is-tracing', traced !== undefined);
		if (traced === undefined) return;
		const node = this.lineNodes.get(traced);
		if (node) {
			node.classList.add('is-traced');
			this.marked.push(node);
		}
		for (const id of this.links.get(traced) ?? []) {
			const linked = this.lineNodes.get(id);
			if (!linked) continue;
			linked.classList.add('is-linked');
			this.marked.push(linked);
			const pane = this.paneOf(linked) ?? '';
			const tab = this.tabs.get(pane);
			if (!tab || this.paneNodes.get(pane)?.classList.contains('is-shown')) continue;
			tab.classList.add('is-linked');
			this.marked.push(tab);
		}
	}

	/**
	 * Brings the lines linked to the line `id` in sight. A side that
	 * shows neither that line nor a line linked to it shows the first of
	 * its panes that holds a linked one, and every pane that does not
	 * hold the line `id` scrolls so that its first linked line is in
	 * sight.
	 */
	private follow(id: string): void {
		const origin = this.lineNodes.get(id);
		const linked = (this.links.get(id) ?? []).flatMap((other) => this.lineNodes.get(other) ?? []);
		for (const side of SIDES) {
			const shown = this.paneBodies.get(this.opened.get(side) ?? '');
			if (!shown || (origin && shown.contains(origin)) || linked.some((node) => shown.contains(node))) continue;
			const pane = linked.flatMap((node) => this.paneOf(node) ?? []).find((other) => this.sides.get(other) === side);
			if (pane !== undefined) this.open(pane);
		}
		for (const body of this.paneBodies.values()) {
			if (origin && body.contains(origin)) continue;
			const line = linked.find((node) => body.contains(node));
			if (line) this.reveal(body, line);
		}
	}

	/** Draws everything of `state` but the panes: the current step, the counter, the legend, and the buttons with the trail or else the list of steps. */
	private renderStep(state: PresentationState): void {
		this.frame.dataset['step'] = state.stepId;
		this.pointed = undefined;
		this.focused = undefined;
		this.pinned = undefined;
		this.trace();
		this.links = linkMap(state.panes);
		this.stepName.textContent = state.step.name;
		this.stepDescription.textContent = state.step.description;
		this.stepCount.textContent = state.canGoBack ? `${STEP_COUNT_LABEL}: ${describeCount(state.stepCount, this.sourceTitle)}` : '';
		this.totalCount.textContent = state.canGoBack ? `${TOTAL_COUNT_LABEL}: ${describeCount(state.totalCount, this.sourceTitle)}` : '';
		this.legend.replaceChildren(...state.marks.map((mark) => {
			const item = element('span', 'demo-legend-item', `${mark.label}: ${plural(mark.lines, 'line')}`);
			item.dataset['mark'] = mark.id;
			return item;
		}));
		this.backButton.disabled = !state.canGoBack;
		this.restartButton.disabled = !state.canGoBack;
		if (this.listed) {
			// A scenario of one step has no list to show.
			this.trail.hidden = state.trail.length < 2;
			const next = state.next.map((each) => each.id);
			this.trail.replaceChildren(...state.trail.map((stop) => taskOf(stop, next)));
			return;
		}
		this.nextButtons.replaceChildren(...state.next.map((next, index) => {
			const button = element('button', 'demo-button demo-forward', next.name);
			button.type = 'button';
			button.dataset['step'] = next.id;
			if (index === 0) button.setAttribute('aria-keyshortcuts', FORWARD_KEY);
			return button;
		}));
		// A scenario of one step has no trail to show.
		this.trail.hidden = state.trail.length < 2;
		this.trail.replaceChildren(...state.trail.map((stop) => {
			const item = element('li', 'demo-trail-item');
			item.dataset['status'] = stop.status;
			if (stop.status === 'current') item.setAttribute('aria-current', 'step');
			const text = describeStop(stop);
			const dot = element(stop.status === 'taken' ? 'button' : 'span', 'demo-trail-stop');
			if (dot instanceof HTMLButtonElement) {
				dot.type = 'button';
				dot.dataset['step'] = stop.id;
			}
			dot.title = text;
			dot.append(element('span', 'demo-trail-label', text));
			item.append(dot);
			return item;
		}));
	}

	/**
	 * Draws the lines of `pane`; `showChanges` tells whether to mark
	 * what the last step did, which at the start step, where everything
	 * is new, it does not. A line that was there before slides from its
	 * old place, and the pane, when it scrolls on its own, brings the
	 * first marked line in sight or, without marks, returns to its top.
	 *
	 * With `animated` a line that is no longer in the pane stays where
	 * it was, marked `is-removed`, until `sweep` takes it away, and the
	 * result lists, top to bottom, the lines that go and the lines
	 * whose content differs from what the pane showed, for a text
	 * effect.
	 */
	private renderPane(pane: PaneState, showChanges: boolean, animated: boolean): RevealItem[] {
		const body = this.paneBodies.get(pane.id);
		if (!body) return [];
		if (showChanges && pane.inserted.length + pane.changed.length + pane.removed.length > 0) this.touched.add(pane.id);
		else this.touched.delete(pane.id);
		const kept = new Set(pane.lines.map((line) => line.id));
		const tops = new Map<string, number>();
		const before = new Map<string, string>();
		// The lines that go, listed under the id of the nearest line above them that stays; under '' when there is none.
		const gone = new Map<string, HTMLElement[]>();
		let above = '';
		for (const node of body.children) {
			const id = node instanceof HTMLElement ? node.dataset['line'] : undefined;
			if (!(node instanceof HTMLElement) || id === undefined) continue;
			this.lineNodes.delete(id);
			// A line an interrupted effect left behind is dropped.
			if (node.classList.contains('is-removed')) continue;
			tops.set(id, this.topOf(node));
			before.set(id, this.texts.get(id) ?? '');
			this.texts.delete(id);
			if (kept.has(id)) above = id;
			else if (animated) gone.set(above, [...(gone.get(above) ?? []), node]);
		}
		const items: RevealItem[] = [];
		/** Marks the elements of the lines that went from under the line `id` as going, lists them for the effect, and returns them. */
		const going = (id: string): HTMLElement[] => (gone.get(id) ?? []).map((node, index) => {
			const line = node.dataset['line'] ?? '';
			const from = before.get(line) ?? '';
			node.className = 'demo-line is-removed';
			node.removeAttribute('tabindex');
			node.textContent = from;
			this.lineNodes.set(line, node);
			items.push({ id: line, from, to: '', removed: true, joined: index > 0 });
			return node;
		});
		body.replaceChildren(...going(''), ...pane.lines.flatMap((line) => {
			const node = this.renderLine(line, pane, showChanges);
			const from = before.get(line.id) ?? '';
			const text = this.textOf(line);
			if (animated && from !== text) items.push({ id: line.id, from, to: text });
			this.texts.set(line.id, text);
			return [node, ...going(line.id)];
		}));
		const marked = body.querySelector('.is-inserted, .is-changed, .is-removed');
		if (marked) this.reveal(body, marked);
		else if (!showChanges) body.scrollTo({ top: 0 });
		for (const line of pane.lines) {
			const node = this.lineNodes.get(line.id);
			if (node) this.slide(node, tops.get(line.id) ?? this.topOf(node));
		}
		// The links shown hold on to the elements just replaced.
		this.traced = undefined;
		this.trace();
		return items;
	}

	/** Returns the lines of `panes` still marked `is-removed`. */
	private leftovers(panes: PaneState[]): HTMLElement[] {
		return panes.flatMap((pane) => [...(this.paneBodies.get(pane.id)?.querySelectorAll<HTMLElement>('.is-removed') ?? [])]);
	}

	/** Takes `lines`, marked `is-removed`, away. */
	private sweep(lines: HTMLElement[]): void {
		if (lines.length === 0) return;
		this.settle(() => {
			for (const node of lines) {
				this.lineNodes.delete(node.dataset['line'] ?? '');
				node.remove();
			}
		});
		this.syncTabs();
	}

	/** Makes `change`, which adds or takes away content of the panes; every line it moves, and the note, slides to its new place from where it was seen. */
	private settle(change: () => void): void {
		const tops = new Map<HTMLElement, number>();
		for (const node of [...this.lineNodes.values(), ...(this.note ? [this.note] : [])]) tops.set(node, this.topOf(node));
		change();
		for (const [node, top] of tops) {
			if (node.isConnected) this.slide(node, top);
		}
	}

	/** Returns how far below the top of its pane's content `node` is seen at the moment, a slide in progress included. */
	private topOf(node: HTMLElement): number {
		const body = node.parentElement;
		return body ? node.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop : 0;
	}

	/** Lets `node` slide to its place from `top`, where it was seen before; a node that is where it was stays as it is. */
	private slide(node: HTMLElement, top: number): void {
		// Without the class the animation is gone, so one more slide can start.
		node.classList.remove('is-moved');
		const shift = top - this.topOf(node);
		if (Math.abs(shift) < 0.5) return;
		node.style.setProperty('--demo-shift', `${shift}px`);
		node.classList.add('is-moved');
	}

	/** Builds the element of one line; `showChanges` tells whether to mark what the last step did. */
	private renderLine(line: Line, pane: PaneState, showChanges: boolean): HTMLElement {
		const node = element('div', 'demo-line', this.textOf(line));
		node.dataset['line'] = line.id;
		if (line.marks.length > 0) node.dataset['marks'] = line.marks.join(' ');
		const hints = line.marks.flatMap((mark) => this.markLabels.get(mark) ?? []);
		if (hints.length > 0) node.title = hints.join(', ');
		if (line.from.length > 0) node.dataset['from'] = line.from.join(' ');
		if (this.links.has(line.id)) node.tabIndex = 0;
		this.lineNodes.set(line.id, node);
		if (showChanges && pane.inserted.includes(line.id)) node.classList.add('is-inserted');
		else if (showChanges && pane.changed.includes(line.id)) node.classList.add('is-changed');
		return node;
	}
}

/** Replaces the content of `root` with a description of `error`; a `ScenarioError` lists every problem it carries. */
export function renderError(root: HTMLElement, error: unknown): void {
	const box = element('div', 'demo-error');
	box.setAttribute('role', 'alert');
	box.append(element('p', 'demo-error-message', error instanceof Error ? error.message : String(error)));
	if (error instanceof ScenarioError) {
		const list = element('ul', 'demo-error-issues');
		for (const issue of error.issues) {
			const path = issue.path ? ` (path: ${issue.path.join(' > ')})` : '';
			list.append(element('li', 'demo-error-issue', `${issue.where || 'document'}: ${issue.message}${path}`));
		}
		box.append(list);
	}
	root.replaceChildren(box);
}

/**
 * Loads the scenario at `url` and shows it in `root`, replacing the
 * root's content. When that fails, the root shows the reason instead
 * and the result is `undefined`. A load cancelled through
 * `options.signal` leaves the root as it is.
 */
export async function mount(root: HTMLElement, url: string | URL, options: MountOptions = {}): Promise<PresentationView | undefined> {
	try {
		const scenario = await loadScenario(url, options);
		if (options.signal?.aborted) return undefined;
		return new PresentationView(root, scenario, options);
	} catch (error) {
		if (options.signal?.aborted) return undefined;
		console.error(error);
		renderError(root, error);
		return undefined;
	}
}
