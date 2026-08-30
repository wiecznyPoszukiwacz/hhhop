/**
 * Viewer client application: `<hhhop-app>` connects to the server's
 * WebSocket, adapts snapshots into the ribbon tree and drives the
 * Miller-columns UI with vim-style keys. Light DOM throughout — the
 * page stylesheet owns all presentation.
 */

import type { Diagnostic } from '@hhhop/parser';

import type { ServerMessage, SnapshotMessage } from '../shared/protocol.mjs';
import { buildBusData, flowEdges, listEvents, renderBusView } from './buses.mjs';
import type { BusData, BusSelection } from './buses.mjs';
import { buildGraph, declarationOf, GraphView } from './graph.mjs';
import { searchSymbols, searchText } from './search.mjs';
import {
	buildTree, HEADER_SECTIONS, nodeAtLine, nodeSourceRange, visibleChildren,
} from './tree.mjs';
import { TOGGLEABLE_CATEGORIES } from './types.mjs';
import type { ContentCategory, ViewNode, ViewTree } from './types.mjs';

/** One entry of the flattened diagnostics list. */
interface DiagEntry {
	diagnostic: Diagnostic;
	nodeId: string;
}

/** Which pane keyboard input is routed to. */
type Focus = 'ribbon' | 'diagnostics' | 'source' | 'search' | 'graph' | 'overlay' | 'buses';

/** One rendered search result and where Enter should take us. */
interface SearchResult {
	kind: string;
	text: string;
	where: string;
	/** Node to jump to; text hits resolve theirs via `nodeAtLine`. */
	nodeId: string | undefined;
}

/** Operation section kinds summarized on the preview card and hover. */
const SUMMARY_SECTIONS = new Set(['steps', 'must', 'should', 'effects']);

/** Node kinds the type-details overlay can present and inline. */
const TYPE_KINDS = new Set(['type', 'struct', 'enum']);

/** Member kinds hidden from lists while the `pub` view mode is on. */
const PRIVATE_KINDS = new Set(['hlpr', 'fn', 'state']);

/** Root element: state owner, WebSocket client and keyboard router. */
class HhhopApp extends HTMLElement {
	private tree: ViewTree | undefined;
	private snapshot: SnapshotMessage | undefined;
	private readonly hiddenCategories = new Set<ContentCategory>();
	/** Selection index per ribbon depth, over visible children. */
	private path: number[] = [0];
	private focusPane: Focus = 'ribbon';
	private diagOpen = false;
	private diagSelected = 0;
	private diagEntries: DiagEntry[] = [];
	/** Ribbon paths remembered before link jumps; popped by Backspace/u. */
	private jumpHistory: number[][] = [];
	/** Whether rows show secondary info (`deferred`, relations); key `m`. */
	private showExtras = false;
	/**
	 * View mode; key `P`. `priv` shows everything; `pub` hides private
	 * members (`hlpr`, `fn`, `state`) and exposes operation `effects`
	 * inline in the component view.
	 */
	private viewMode: 'priv' | 'pub' = 'priv';
	/**
	 * Whether subclass rows of the root column are collapsed under their
	 * parent (on by default; key `s`). Only rows whose parent is present
	 * in the list are collapsed — a class extending something outside
	 * the corpus keeps `treeDepth` 0 and stays visible.
	 */
	private hideSubclasses = true;
	/** Whether the raw-source pane replaces the ribbon; key `v`. */
	private sourceOpen = false;
	/** Fullscreen symbol-graph state; key `w`. */
	private graphOpen = false;
	private graphView: GraphView | undefined;
	/** Type-details overlay state; key `t`. */
	private overlayOpen = false;
	private overlayRoots: ViewNode[] = [];
	/** Bus-flow pane state; key `b`. */
	private busesOpen = false;
	/** Bus-flow model of the current snapshot, rebuilt on render. */
	private busData: BusData | undefined;
	/** Keyboard selection in the bus-flow pane (arrow or event type). */
	private busSelection: BusSelection | undefined;
	/** Search overlay state; `/` fuzzy symbols, `?` full text. */
	private searchOpen = false;
	private searchMode: 'symbol' | 'text' = 'symbol';
	private searchQuery = '';
	private searchSelected = 0;
	private searchResults: SearchResult[] = [];
	private socket: WebSocket | undefined;
	private connected = false;

	/** Wires the socket and the global key handler. */
	public connectedCallback(): void {
		this.connect();
		window.addEventListener('keydown', this.onKeyDown);
		this.render();
	}

	/** Opens the WebSocket and reconnects with a delay on loss. */
	private connect(): void {
		const url = `ws://${location.host}/ws`;
		this.socket = new WebSocket(url);
		this.socket.addEventListener('open', () => {
			this.connected = true;
			this.render();
		});
		this.socket.addEventListener('message', (event) => {
			const message = JSON.parse(String(event.data)) as ServerMessage;
			if (message.type === 'snapshot') this.applySnapshot(message);
		});
		this.socket.addEventListener('close', () => {
			this.connected = false;
			this.render();
			setTimeout(() => this.connect(), 1000);
		});
	}

	/** Installs a fresh snapshot, keeping the selection where possible. */
	private applySnapshot(snapshot: SnapshotMessage): void {
		this.snapshot = snapshot;
		this.tree = buildTree(snapshot);
		this.diagEntries = this.collectDiagEntries();
		this.clampPath();
		this.diagSelected = Math.min(this.diagSelected, Math.max(0, this.diagEntries.length - 1));
		this.render();
	}

	/** Flattens attached diagnostics into a jumpable list. */
	private collectDiagEntries(): DiagEntry[] {
		const entries: DiagEntry[] = [];
		const walk = (node: ViewNode): void => {
			for (const diagnostic of node.ownDiagnostics) {
				entries.push({ diagnostic, nodeId: node.id });
			}
			for (const child of node.children) walk(child);
		};
		for (const root of this.tree?.roots ?? []) walk(root);
		return entries.sort((a, b) => {
			const sa = a.diagnostic.span;
			const sb = b.diagnostic.span;
			return sa.file < sb.file ? -1 : sa.file > sb.file ? 1 : sa.startLine - sb.startLine;
		});
	}

	/** The visible list of nodes at one ribbon depth, along the path. */
	private listAt(depth: number): ViewNode[] {
		if (!this.tree) return [];
		let list = this.tree.roots.filter((root) => !this.hiddenCategories.has(root.category));
		if (this.hideSubclasses) list = list.filter((root) => !root.treeDepth);
		for (let d = 0; d < depth; d++) {
			const selected = list[this.path[d] ?? 0];
			if (!selected) return [];
			list = this.childrenOf(selected);
		}
		return list;
	}

	/** Visible children of a node under the active filters and view mode. */
	private childrenOf(node: ViewNode): ViewNode[] {
		const children = visibleChildren(node, this.hiddenCategories);
		return this.viewMode === 'pub'
			? children.filter((child) => !PRIVATE_KINDS.has(child.kind))
			: children;
	}

	/** The currently selected node, if any. */
	private selectedNode(): ViewNode | undefined {
		return this.listAt(this.path.length - 1)[this.path[this.path.length - 1] ?? 0];
	}

	/** Clamps every path index to its list; truncates emptied depths. */
	private clampPath(): void {
		const next: number[] = [];
		for (let d = 0; d < this.path.length; d++) {
			const list = this.listAt(d);
			if (!list.length) break;
			next.push(Math.min(this.path[d] ?? 0, list.length - 1));
		}
		this.path = next.length ? next : [0];
	}

	/** Routes keys to the focused pane; ignores modifier chords. */
	private readonly onKeyDown = (event: KeyboardEvent): void => {
		if (this.focusPane === 'search') {
			if (this.handleSearchKey(event)) event.preventDefault();
			return;
		}
		if (event.ctrlKey || event.altKey || event.metaKey) return;
		const handled = this.focusPane === 'diagnostics'
			? this.handleDiagKey(event.key)
			: this.focusPane === 'source'
				? this.handleSourceKey(event.key)
				: this.focusPane === 'graph'
					? this.handleGraphKey(event.key)
					: this.focusPane === 'overlay'
						? this.handleOverlayKey(event.key)
						: this.focusPane === 'buses'
							? this.handleBusesKey(event.key)
							: this.handleRibbonKey(event.key);
		if (handled) event.preventDefault();
	};

	/** Vim navigation and filter toggles for the ribbon pane. */
	private handleRibbonKey(key: string): boolean {
		const depth = this.path.length - 1;
		const list = this.listAt(depth);
		const index = this.path[depth] ?? 0;
		switch (key) {
			case 'j': case 'ArrowDown':
				if (index < list.length - 1) this.path[depth] = index + 1;
				break;
			case 'k': case 'ArrowUp':
				if (index > 0) this.path[depth] = index - 1;
				break;
			case 'g':
				this.path[depth] = 0;
				break;
			case 'G':
				this.path[depth] = Math.max(0, list.length - 1);
				break;
			case 'h': case 'ArrowLeft':
				if (this.path.length > 1) this.path.pop();
				break;
			case 'l': case 'ArrowRight': case 'Enter': {
				const node = this.selectedNode();
				if (node?.linkTo) {
					this.jumpHistory.push([...this.path]);
					this.jumpTo(node.linkTo);
				} else if (node && this.childrenOf(node).length) {
					this.path.push(0);
				}
				break;
			}
			case 'Backspace': case 'u': {
				const previous = this.jumpHistory.pop();
				if (previous) this.path = previous;
				break;
			}
			case 'd':
				this.diagOpen = !this.diagOpen;
				this.focusPane = this.diagOpen ? 'diagnostics' : 'ribbon';
				break;
			case 'm':
				this.showExtras = !this.showExtras;
				break;
			case 's':
				this.hideSubclasses = !this.hideSubclasses;
				this.clampPath();
				break;
			case 'P':
				this.viewMode = this.viewMode === 'pub' ? 'priv' : 'pub';
				this.clampPath();
				break;
			case 'v': {
				const node = this.selectedNode();
				if (!node || !nodeSourceRange(node)) return false;
				this.sourceOpen = true;
				this.focusPane = 'source';
				break;
			}
			case 't': {
				const targets = this.typeTargetsOf(this.selectedNode());
				if (!targets.length) return false;
				this.overlayRoots = targets;
				this.overlayOpen = true;
				this.focusPane = 'overlay';
				break;
			}
			case '/':
				this.openSearch('symbol');
				return true;
			case '?':
				this.openSearch('text');
				return true;
			case 'w':
				if (!this.tree) return false;
				this.graphOpen = true;
				this.focusPane = 'graph';
				break;
			case 'b':
				if (!this.snapshot) return false;
				this.busesOpen = true;
				this.focusPane = 'buses';
				break;
			case 'r':
				this.socket?.send(JSON.stringify({ type: 'refresh' }));
				break;
			default: {
				const toggle = TOGGLEABLE_CATEGORIES.find((t) => t.key === key);
				if (!toggle) return false;
				if (this.hiddenCategories.has(toggle.category)) this.hiddenCategories.delete(toggle.category);
				else this.hiddenCategories.add(toggle.category);
				this.clampPath();
			}
		}
		this.render();
		return true;
	}

	/** Navigation inside the diagnostics panel. */
	private handleDiagKey(key: string): boolean {
		switch (key) {
			case 'j': case 'ArrowDown':
				this.diagSelected = Math.min(this.diagSelected + 1, this.diagEntries.length - 1);
				break;
			case 'k': case 'ArrowUp':
				this.diagSelected = Math.max(this.diagSelected - 1, 0);
				break;
			case 'Enter': {
				const entry = this.diagEntries[this.diagSelected];
				if (entry) this.jumpTo(entry.nodeId);
				this.diagOpen = false;
				this.focusPane = 'ribbon';
				break;
			}
			case 'd': case 'Escape':
				this.diagOpen = false;
				this.focusPane = 'ribbon';
				break;
			default:
				return false;
		}
		this.render();
		return true;
	}

	/** Opens the search overlay in the given mode and focuses its input. */
	private openSearch(mode: 'symbol' | 'text'): void {
		this.searchOpen = true;
		this.searchMode = mode;
		this.searchQuery = '';
		this.searchSelected = 0;
		this.searchResults = [];
		this.focusPane = 'search';
		this.render();
	}

	/** Closes the search overlay and returns focus to the ribbon. */
	private closeSearch(): void {
		this.searchOpen = false;
		this.focusPane = 'ribbon';
		this.render();
	}

	/** Recomputes search results for the current query and mode. */
	private computeSearchResults(): void {
		if (!this.tree || !this.snapshot || !this.searchQuery) {
			this.searchResults = [];
			return;
		}
		if (this.searchMode === 'symbol') {
			this.searchResults = searchSymbols(this.searchQuery, this.tree.symbols).map((entry) => ({
				kind: entry.kind,
				text: entry.name,
				where: entry.file ? `${entry.file}:${entry.line ?? ''}` : '',
				nodeId: entry.id,
			}));
		} else {
			this.searchResults = searchText(this.searchQuery, this.snapshot.sources).map((hit) => ({
				kind: '',
				text: hit.text,
				where: `${hit.file}:${hit.line}`,
				nodeId: nodeAtLine(this.tree!, hit.file, hit.line)?.id,
			}));
		}
	}

	/** Navigation, jump and close inside the search overlay. */
	private handleSearchKey(event: KeyboardEvent): boolean {
		const key = event.key;
		const down = key === 'ArrowDown' || (event.ctrlKey && key === 'j');
		const up = key === 'ArrowUp' || (event.ctrlKey && key === 'k');
		if (down || up) {
			const last = Math.max(0, this.searchResults.length - 1);
			this.searchSelected = down
				? Math.min(this.searchSelected + 1, last)
				: Math.max(this.searchSelected - 1, 0);
			this.refreshSearchResults();
			return true;
		}
		if (key === 'Escape') {
			this.closeSearch();
			return true;
		}
		if (key === 'Enter') {
			const result = this.searchResults[this.searchSelected];
			if (result?.nodeId) {
				this.jumpHistory.push([...this.path]);
				this.closeSearch();
				this.jumpTo(result.nodeId);
				this.render();
			}
			return true;
		}
		return false; // Let the input receive the keystroke.
	}

	/** Closes the graph pane and returns focus to the ribbon. */
	private closeGraph(): void {
		this.graphView?.destroy();
		this.graphView = undefined;
		this.graphOpen = false;
		this.focusPane = 'ribbon';
	}

	/** Zoom and close keys inside the graph pane. */
	private handleGraphKey(key: string): boolean {
		switch (key) {
			case '+': case '=':
				this.graphView?.zoomBy(1.2);
				return true;
			case '-':
				this.graphView?.zoomBy(1 / 1.2);
				return true;
			case '0':
				this.graphView?.resetView();
				return true;
			case 'w': case 'Escape': case 'q':
				this.closeGraph();
				this.render();
				return true;
			default:
				return false;
		}
	}

	/** Moves the bus-flow selection over a list of the given length. */
	private moveBusSelection(kind: BusSelection['kind'], step: number, length: number): void {
		if (!length) return;
		const index = this.busSelection?.kind === kind
			? (this.busSelection.index + step + length) % length
			: step > 0 ? 0 : length - 1;
		this.busSelection = { kind, index };
		this.rerenderBuses();
	}

	/** Rerenders the bus-flow pane, preserving its scroll position. */
	private rerenderBuses(): void {
		const body = this.querySelector('.buses-body') as HTMLElement | null;
		const top = body?.scrollTop ?? 0;
		const left = body?.scrollLeft ?? 0;
		this.render();
		const next = this.querySelector('.buses-body') as HTMLElement | null;
		if (next) {
			next.scrollTop = top;
			next.scrollLeft = left;
		}
	}

	/** Jumps out of the bus-flow pane to a declaration or member. */
	private busJump(name: string): void {
		const symbol = this.tree?.symbols.find((s) => s.name === name);
		if (!symbol) return;
		this.jumpHistory.push([...this.path]);
		this.busesOpen = false;
		this.focusPane = 'ribbon';
		this.jumpTo(symbol.id);
		this.render();
	}

	/** Scrolling, selection, jumping and closing in the bus-flow pane. */
	private handleBusesKey(key: string): boolean {
		const body = this.querySelector('.buses-body') as HTMLElement | null;
		const data = this.busData;
		switch (key) {
			case 'j': case 'ArrowDown':
				body?.scrollBy(0, 40);
				return true;
			case 'k': case 'ArrowUp':
				body?.scrollBy(0, -40);
				return true;
			case 'h': case 'ArrowLeft':
				body?.scrollBy(-60, 0);
				return true;
			case 'l': case 'ArrowRight':
				body?.scrollBy(60, 0);
				return true;
			case 'g':
				if (body) body.scrollTop = 0;
				return true;
			case 'G':
				if (body) body.scrollTop = body.scrollHeight;
				return true;
			case 'n': case 'N':
				if (data) this.moveBusSelection('edge', key === 'n' ? 1 : -1, flowEdges(data).length);
				return true;
			case 'e': case 'E':
				if (data) this.moveBusSelection('event', key === 'e' ? 1 : -1, listEvents(data).length);
				return true;
			case 'Enter': {
				const target = this.busSelectionTarget();
				if (target) this.busJump(target);
				return true;
			}
			case 'b': case 'Escape': case 'q':
				this.busesOpen = false;
				this.busSelection = undefined;
				this.focusPane = 'ribbon';
				this.render();
				return true;
			default:
				return false;
		}
	}

	/** Symbol name an Enter-jump from the current selection targets. */
	private busSelectionTarget(): string | undefined {
		const data = this.busData;
		const selection = this.busSelection;
		if (!data || !selection) return undefined;
		if (selection.kind === 'edge') {
			const edge = flowEdges(data)[selection.index];
			return edge?.siteSymbol ?? edge?.component;
		}
		return listEvents(data)[selection.index]?.name;
	}

	/** One-line details of the bus-flow selection for the bottom strip. */
	private busDetailText(): string {
		const data = this.busData;
		const selection = this.busSelection;
		if (!data || !selection) return 'n/N: arrows · e/E: events · Enter: go to declaration';
		if (selection.kind === 'edge') {
			const edge = flowEdges(data)[selection.index];
			if (!edge) return '';
			const isPub = selection.index < data.publishers.length;
			const parts = [isPub
				? `⬆ ${edge.component} → ${edge.channel}`
				: `⬇ ${edge.channel} → ${edge.component}`];
			if (edge.event) parts.push(`event ${edge.event}${edge.payload ? ` : ${edge.payload}` : ''}`);
			if (edge.sites?.length) {
				parts.push(`${isPub ? 'emit in: ' : ''}${edge.sites.join(' · ')}`);
			}
			if (!edge.event && !isPub) parts.push('listens: (whole channel)');
			return parts.join('  ·  ');
		}
		const event = listEvents(data)[selection.index];
		if (!event) return '';
		const sources = [...new Set(data.publishers
			.filter((p) => p.event === event.name).map((p) => p.component))];
		const sinks = [...new Set(data.listeners
			.filter((l) => l.event === event.name || (!l.event && l.channel === event.channel))
			.map((l) => l.component))];
		return `event ${event.name} : ${event.payload}  ·  via ${event.channel} over ${event.bus}`
			+ `  ·  sources: ${sources.join(', ') || '—'}`
			+ `  ·  listeners: ${sinks.join(', ') || '—'}`;
	}

	/** Scrolling and closing inside the type-details overlay. */
	private handleOverlayKey(key: string): boolean {
		const body = this.querySelector('.overlay-body') as HTMLElement | null;
		switch (key) {
			case 'j': case 'ArrowDown':
				body?.scrollBy(0, 20);
				return true;
			case 'k': case 'ArrowUp':
				body?.scrollBy(0, -20);
				return true;
			case 'g':
				if (body) body.scrollTop = 0;
				return true;
			case 'G':
				if (body) body.scrollTop = body.scrollHeight;
				return true;
			case 't': case 'Escape': case 'q':
				this.overlayOpen = false;
				this.focusPane = 'ribbon';
				this.render();
				return true;
			default:
				return false;
		}
	}

	/** Scrolling and closing inside the raw-source pane. */
	private handleSourceKey(key: string): boolean {
		const body = this.querySelector('.source-body') as HTMLElement | null;
		switch (key) {
			case 'j': case 'ArrowDown':
				body?.scrollBy(0, 20);
				return true;
			case 'k': case 'ArrowUp':
				body?.scrollBy(0, -20);
				return true;
			case 'g':
				if (body) body.scrollTop = 0;
				return true;
			case 'G':
				if (body) body.scrollTop = body.scrollHeight;
				return true;
			case 'v': case 'Escape': case 'q':
				this.sourceOpen = false;
				this.focusPane = 'ribbon';
				this.render();
				return true;
			default:
				return false;
		}
	}

	/**
	 * Moves the ribbon selection to a node by id, following the parent
	 * chain and stopping at the deepest ancestor still visible under the
	 * active filters.
	 */
	private jumpTo(nodeId: string): void {
		if (!this.tree) return;
		const chain: string[] = [];
		for (let id: string | undefined = nodeId; id; id = this.tree.parentOf.get(id)) {
			chain.unshift(id);
		}
		// A jump into a collapsed subclass row reveals the subclasses.
		const rootNode = this.tree.byId.get(chain[0] ?? '');
		if (this.hideSubclasses && rootNode?.treeDepth) this.hideSubclasses = false;
		// A jump into a pub-hidden member falls back to the priv mode.
		if (this.viewMode === 'pub'
			&& chain.some((id) => PRIVATE_KINDS.has(this.tree!.byId.get(id)?.kind ?? ''))) {
			this.viewMode = 'priv';
		}
		const path: number[] = [];
		for (let depth = 0; depth < chain.length; depth++) {
			const list = this.listAt(depth);
			const index = list.findIndex((node) => node.id === chain[depth]);
			if (index < 0) break;
			path.push(index);
			this.path = [...path];
		}
		if (path.length) this.path = path;
	}

	/** Rerenders the panes from current state. */
	private render(): void {
		this.textContent = '';
		// The view mode as a root class drives its visual distinction.
		this.className = this.viewMode;
		this.append(
			this.sourceOpen
				? this.renderSourcePane()
				: this.graphOpen
					? this.renderGraphPane()
					: this.busesOpen ? this.renderBusesPane() : this.renderRibbon(),
			...(this.diagOpen ? [this.renderDiagnostics()] : []),
			...(this.searchOpen ? [this.renderSearch()] : []),
			...(this.overlayOpen ? [this.renderOverlay()] : []),
			this.renderStatusBar(),
		);
		if (this.graphOpen) this.mountGraph();
		if (this.searchOpen) {
			const input = this.querySelector('.search-input') as HTMLInputElement | null;
			input?.focus();
		}
		if (this.sourceOpen) {
			this.querySelector('.source-line.highlight')?.scrollIntoView({ block: 'start' });
			return;
		}
		this.querySelector('.row.selected.active')?.scrollIntoView({ block: 'nearest' });
		const ribbon = this.querySelector('.ribbon');
		if (ribbon) ribbon.scrollLeft = ribbon.scrollWidth;
	}

	/**
	 * Builds the bus-flow pane: buses as pipes with channels inside,
	 * publishers above and listeners below. Clicking any element jumps
	 * to its declaration in the ribbon.
	 */
	private renderBusesPane(): HTMLElement {
		const pane = document.createElement('div');
		pane.className = 'buses-pane';
		const heading = document.createElement('div');
		heading.className = 'buses-heading';
		heading.textContent = 'bus flow — n/N: arrows, e/E: events, Enter: go to, '
			+ 'click: jump, j/k/h/l: scroll, b/Esc: close';
		const body = document.createElement('div');
		body.className = 'buses-body';
		if (this.snapshot) {
			this.busData = buildBusData(this.snapshot.result.corpus);
			body.append(renderBusView(
				this.busData, (name) => this.busJump(name), this.busSelection));
		}
		const detail = document.createElement('div');
		detail.className = 'buses-detail';
		detail.textContent = this.busDetailText();
		pane.append(heading, body, detail);
		return pane;
	}

	/** Builds the graph pane container; the canvas mounts after append. */
	private renderGraphPane(): HTMLElement {
		const pane = document.createElement('div');
		pane.className = 'graph-pane';
		const heading = document.createElement('div');
		heading.className = 'graph-heading';
		heading.textContent =
			'symbol graph — click: jump, drag: pan, wheel/+/-: zoom, 0: reset, w/Esc: close';
		const body = document.createElement('div');
		body.className = 'graph-body';
		pane.append(heading, body);
		return pane;
	}

	/** Creates a fresh GraphView inside the just-rendered pane. */
	private mountGraph(): void {
		const body = this.querySelector('.graph-body') as HTMLElement | null;
		if (!body || !this.tree) return;
		this.graphView?.destroy();
		const selected = this.selectedNode();
		this.graphView = new GraphView(buildGraph(this.tree), {
			highlightId: selected ? declarationOf(this.tree, selected.id) : undefined,
			onJump: (id) => {
				this.jumpHistory.push([...this.path]);
				this.closeGraph();
				this.jumpTo(id);
				this.render();
			},
		});
		this.graphView.mount(body);
	}

	/** Builds the search overlay: prompt, input and the result list. */
	private renderSearch(): HTMLElement {
		const pane = document.createElement('div');
		pane.className = 'search';
		const line = document.createElement('div');
		line.className = 'search-line';
		const prompt = document.createElement('span');
		prompt.className = 'search-prompt';
		prompt.textContent = this.searchMode === 'symbol' ? '/' : '?';
		const input = document.createElement('input');
		input.className = 'search-input';
		input.value = this.searchQuery;
		input.addEventListener('input', () => {
			this.searchQuery = input.value;
			this.searchSelected = 0;
			this.refreshSearchResults();
		});
		const hint = document.createElement('span');
		hint.className = 'search-hint';
		hint.textContent = this.searchMode === 'symbol' ? 'symbols' : 'full text';
		line.append(prompt, input, hint);
		const results = document.createElement('div');
		results.className = 'search-results';
		pane.append(line, results);
		this.computeSearchResults();
		this.fillSearchResults(results);
		return pane;
	}

	/** Re-renders only the result list, keeping the input focused. */
	private refreshSearchResults(): void {
		const results = this.querySelector('.search-results') as HTMLElement | null;
		if (!results) return;
		this.computeSearchResults();
		this.searchSelected = Math.min(
			this.searchSelected, Math.max(0, this.searchResults.length - 1));
		results.textContent = '';
		this.fillSearchResults(results);
	}

	/** Fills the result container from `searchResults`. */
	private fillSearchResults(container: HTMLElement): void {
		this.searchResults.forEach((result, index) => {
			const row = document.createElement('div');
			row.className = `search-row${index === this.searchSelected ? ' selected' : ''}`;
			if (result.kind) {
				const kind = document.createElement('span');
				kind.className = 'kind';
				kind.textContent = result.kind;
				row.append(kind);
			}
			const text = document.createElement('span');
			text.className = 'text';
			text.textContent = result.text;
			row.append(text);
			if (result.where) {
				const where = document.createElement('span');
				where.className = 'where';
				where.textContent = result.where;
				row.append(where);
			}
			row.addEventListener('click', () => {
				if (!result.nodeId) return;
				this.jumpHistory.push([...this.path]);
				this.closeSearch();
				this.jumpTo(result.nodeId);
				this.render();
			});
			container.append(row);
		});
		container.querySelector('.search-row.selected')?.scrollIntoView({ block: 'nearest' });
	}

	/** Inlineable type declarations a node's `→` link children point to. */
	private linkTargets(node: ViewNode): ViewNode[] {
		const out: ViewNode[] = [];
		for (const child of node.children) {
			if (child.kind !== 'link' || !child.linkTo) continue;
			const target = this.tree?.byId.get(child.linkTo);
			if (target && TYPE_KINDS.has(target.kind) && !out.includes(target)) out.push(target);
		}
		return out;
	}

	/**
	 * Type declarations the overlay opens for a node: the node itself
	 * when it is one, its jump target for a link row, or the types its
	 * signature references via `→` link children otherwise.
	 */
	private typeTargetsOf(node: ViewNode | undefined): ViewNode[] {
		if (!node || !this.tree) return [];
		if (TYPE_KINDS.has(node.kind)) return [node];
		const jump = node.linkTo ? this.tree.byId.get(node.linkTo) : undefined;
		if (jump && TYPE_KINDS.has(jump.kind)) return [jump];
		return this.linkTargets(node);
	}

	/** Builds the type-details overlay floating above the ribbon. */
	private renderOverlay(): HTMLElement {
		const pane = document.createElement('div');
		pane.className = 'overlay';
		const heading = document.createElement('div');
		heading.className = 'overlay-heading';
		heading.textContent = 'type details — j/k/g/G: scroll, t/Esc: close';
		const body = document.createElement('div');
		body.className = 'overlay-body';
		for (const root of this.overlayRoots) {
			body.append(this.renderTypeBlock(root, new Set()));
		}
		pane.append(heading, body);
		return pane;
	}

	/**
	 * Renders one type declaration for the overlay: header line, member
	 * lines with their constraints, and — the point of the view —
	 * referenced struct/enum/type declarations inlined recursively under
	 * the member using them. `seen` holds the ids of the current
	 * inlining path so type cycles stop instead of recursing forever.
	 */
	private renderTypeBlock(decl: ViewNode, seen: ReadonlySet<string>): HTMLElement {
		const block = document.createElement('div');
		block.className = 'ov-block';
		const head = document.createElement('div');
		head.className = 'ov-head';
		const kind = document.createElement('span');
		kind.className = 'kind';
		kind.textContent = decl.kind;
		const label = document.createElement('span');
		label.className = 'label';
		label.textContent = decl.label;
		head.append(kind, label);
		if (decl.sig) {
			const sig = document.createElement('span');
			sig.className = 'sig';
			sig.textContent = decl.sig;
			head.append(sig);
		}
		if (decl.detail) {
			const detail = document.createElement('span');
			detail.className = 'detail';
			detail.textContent = ` ${decl.detail}`;
			head.append(detail);
		}
		block.append(head);
		const path = new Set([...seen, decl.id]);
		const addLine = (node: ViewNode, sub: boolean): void => {
			const line = document.createElement('div');
			line.className = `ov-line ov-${node.kind}${sub ? ' ov-sub' : ''}`;
			const text = document.createElement('span');
			text.textContent = node.label;
			line.append(text);
			if (node.sig) {
				const sig = document.createElement('span');
				sig.className = 'sig';
				sig.textContent = node.sig;
				line.append(sig);
			}
			block.append(line);
		};
		for (const member of decl.children) {
			if (member.kind === 'link' || member.kind === 'group') continue;
			addLine(member, false);
			for (const child of member.children) {
				if (child.kind === 'link' || child.kind === 'group') continue;
				addLine(child, true);
			}
			for (const target of this.linkTargets(member)) {
				if (!path.has(target.id)) block.append(this.renderTypeBlock(target, path));
			}
		}
		// Types referenced by the declaration itself (an alias base).
		for (const target of this.linkTargets(decl)) {
			if (!path.has(target.id)) block.append(this.renderTypeBlock(target, path));
		}
		return block;
	}

	/** Builds the raw-source pane: the whole file, element highlighted. */
	private renderSourcePane(): HTMLElement {
		const pane = document.createElement('div');
		pane.className = 'source-pane';
		const heading = document.createElement('div');
		heading.className = 'source-heading';
		const node = this.selectedNode();
		const range = node ? nodeSourceRange(node) : undefined;
		const content = range ? this.snapshot?.sources[range.file] : undefined;
		if (!range || content === undefined) {
			heading.textContent = 'no source for this node — v/Esc: close';
			pane.append(heading);
			return pane;
		}
		heading.textContent =
			`${range.file}:${range.startLine}–${range.endLine} — j/k/g/G: scroll, v/Esc: close`;
		const body = document.createElement('div');
		body.className = 'source-body';
		content.split('\n').forEach((text, index) => {
			const lineNo = index + 1;
			const inRange = lineNo >= range.startLine && lineNo <= range.endLine;
			const line = document.createElement('div');
			line.className = `source-line${inRange ? ' highlight' : ''}`;
			const no = document.createElement('span');
			no.className = 'source-no';
			no.textContent = String(lineNo).padStart(4);
			const textSpan = document.createElement('span');
			textSpan.className = 'source-text';
			textSpan.textContent = text;
			line.append(no, textSpan);
			body.append(line);
		});
		pane.append(heading, body);
		return pane;
	}

	/**
	 * Builds the Miller-columns ribbon: one column per path depth, then
	 * a summary card of the selected node — full contents show only
	 * after descending into it.
	 */
	private renderRibbon(): HTMLElement {
		const ribbon = document.createElement('div');
		ribbon.className = 'ribbon';
		const depths = this.path.length;
		for (let depth = 0; depth < depths; depth++) {
			const parent = depth > 0 ? this.listAt(depth - 1)[this.path[depth - 1] ?? 0] : undefined;
			ribbon.append(this.renderColumn(
				this.listAt(depth), this.path[depth] ?? 0, depth === depths - 1, parent));
		}
		const selected = this.selectedNode();
		if (selected) ribbon.append(this.renderPreviewCard(selected));
		return ribbon;
	}

	/** Builds the preview card: what the selection is, not its innards. */
	private renderPreviewCard(node: ViewNode): HTMLElement {
		const card = document.createElement('div');
		card.className = 'preview-card';
		const heading = document.createElement('div');
		heading.className = 'card-heading';
		heading.textContent = node.label + (node.sig ?? '');
		card.append(heading);
		if (node.extra) {
			const extra = document.createElement('div');
			extra.className = 'card-detail';
			extra.textContent = node.extra;
			card.append(extra);
		}
		if (node.detail) {
			const detail = document.createElement('div');
			detail.className = 'card-detail';
			detail.textContent = node.detail;
			card.append(detail);
		}
		for (const line of node.summaryProse) {
			const prose = document.createElement('div');
			prose.className = 'card-prose';
			prose.textContent = `~ ${line}`;
			card.append(prose);
		}
		if (node.opSig) card.append(...this.renderCardSections(node));
		const counts = new Map<string, number>();
		for (const child of node.children) {
			counts.set(child.kind, (counts.get(child.kind) ?? 0) + 1);
		}
		const parts = [...counts.entries()].map(([kind, count]) => `${count}×${kind}`);
		if (node.diagErrors) parts.push(`✘${node.diagErrors}`);
		if (node.diagWarnings) parts.push(`▲${node.diagWarnings}`);
		if (parts.length) {
			const meta = document.createElement('div');
			meta.className = 'card-meta';
			meta.textContent = parts.join(' · ');
			card.append(meta);
		}
		return card;
	}

	/**
	 * Preview-card blocks of an operation: description prose first, then
	 * the `steps` / `must` / `should` / `effects` sections with their
	 * lines, nested lines indented. Link and group children are skipped.
	 */
	private renderCardSections(node: ViewNode): HTMLElement[] {
		const blocks: HTMLElement[] = [];
		for (const child of node.children) {
			if (child.kind !== 'description') continue;
			const prose = document.createElement('div');
			prose.className = 'card-prose';
			prose.textContent = `~ ${child.label}`;
			blocks.push(prose);
		}
		for (const child of node.children) {
			if (!SUMMARY_SECTIONS.has(child.kind)) continue;
			const block = document.createElement('div');
			block.className = 'card-section';
			const heading = document.createElement('div');
			heading.className = 'card-section-kind';
			heading.textContent = `${child.kind}:`;
			block.append(heading);
			const walk = (current: ViewNode, indent: number): void => {
				for (const line of current.children) {
					if (line.kind === 'link' || line.kind === 'group') continue;
					const row = document.createElement('div');
					row.className = 'card-line';
					row.style.paddingLeft = `${indent}ch`;
					row.textContent = line.label;
					block.append(row);
					walk(line, indent + 2);
				}
			};
			walk(child, 1);
			blocks.push(block);
		}
		return blocks;
	}

	/**
	 * Builds the parameter part of a two-level operation signature: type
	 * above each parameter name, gaps instead of parens/commas/arrows.
	 */
	private renderOpSig(opSig: NonNullable<ViewNode['opSig']>): HTMLElement {
		const sig = document.createElement('span');
		sig.className = 'sig opsig';
		if (opSig.typeParams) sig.append(opSig.typeParams);
		for (const parameter of opSig.params) {
			const block = document.createElement('span');
			block.className = 'param';
			if (parameter.type) {
				const type = document.createElement('span');
				type.className = 'param-type';
				type.textContent = parameter.type;
				block.append(type);
			}
			const name = document.createElement('span');
			name.className = 'param-name';
			name.textContent = parameter.name;
			block.append(name);
			sig.append(block);
		}
		if (opSig.tail) sig.append(opSig.tail.trim());
		return sig;
	}

	/**
	 * Builds the header of an expanded column: the parent's name plus its
	 * general and binary info — flags (`deferred`, `view`, `override`,
	 * `returns self`), relations/detail, and one-line summaries of the
	 * parent's header-absorbed sections (`uses`, `guarantees`,
	 * `visibility`), which the row list below omits.
	 */
	private renderColumnHeader(parent: ViewNode): HTMLElement {
		const header = document.createElement('div');
		header.className = 'column-header';
		const name = document.createElement('div');
		name.className = 'col-head-name';
		const kind = document.createElement('span');
		kind.className = 'kind';
		kind.textContent = parent.kind;
		const label = document.createElement('span');
		label.className = 'label';
		label.textContent = parent.label;
		name.append(kind, label);
		header.append(name);
		const infos: string[] = [];
		if (parent.extra) infos.push(parent.extra);
		if (parent.detail) infos.push(parent.detail);
		for (const child of parent.children) {
			if (HEADER_SECTIONS.has(child.kind)) infos.push(`${child.kind} ${child.label}`);
		}
		if (infos.length) {
			const info = document.createElement('div');
			info.className = 'col-head-info';
			info.textContent = infos.join(' · ');
			header.append(info);
		}
		return header;
	}

	/**
	 * Hover text of an operation row: the operation's description prose
	 * followed by its `steps` / `must` / `should` / `effects` sections,
	 * nested lines indented. Link and group children are navigation
	 * artifacts, not content, and are skipped.
	 */
	private operationHoverText(node: ViewNode): string {
		const parts: string[] = [];
		for (const child of node.children) {
			if (child.kind === 'description') parts.push(`~ ${child.label}`);
		}
		for (const child of node.children) {
			if (!SUMMARY_SECTIONS.has(child.kind)) continue;
			parts.push(`${child.kind}:`);
			const walk = (current: ViewNode, indent: string): void => {
				for (const line of current.children) {
					if (line.kind === 'link' || line.kind === 'group') continue;
					parts.push(`${indent}${line.label}`);
					walk(line, `${indent}  `);
				}
			};
			walk(child, '  ');
		}
		return parts.join('\n');
	}

	/**
	 * Number of subclass rows collapsed under each visible root while
	 * `hideSubclasses` is on. Every hidden row (any depth) counts toward
	 * its nearest preceding visible ancestor — the whole collapsed
	 * subtree shows up in one marker.
	 */
	private collapsedSubcounts(): Map<string, number> {
		const counts = new Map<string, number>();
		if (!this.tree || !this.hideSubclasses) return counts;
		let current: ViewNode | undefined;
		for (const root of this.tree.roots) {
			if (root.treeDepth) {
				if (current) counts.set(current.id, (counts.get(current.id) ?? 0) + 1);
			} else {
				current = root;
			}
		}
		return counts;
	}

	/** Builds one ribbon column. */
	private renderColumn(
		nodes: ViewNode[], selectedIndex: number, active: boolean, parent?: ViewNode,
	): HTMLElement {
		const column = document.createElement('div');
		column.className = `column${active ? ' active' : ''}`;
		if (parent) column.append(this.renderColumnHeader(parent));
		const subCounts = parent ? undefined : this.collapsedSubcounts();
		nodes.forEach((node, index) => {
			const row = document.createElement('div');
			row.className = `row kind-${node.kind} cat-${node.category}`
				+ `${index === selectedIndex ? ' selected' : ''}${active ? ' active' : ''}`;
			if (node.treeDepth) row.style.paddingLeft = `${0.75 + node.treeDepth * 1.5}ch`;
			if (node.opSig) {
				const hover = this.operationHoverText(node);
				if (hover) row.title = hover;
			}
			const kind = document.createElement('span');
			kind.className = 'kind';
			kind.textContent = node.kind;
			const label = document.createElement('span');
			label.className = 'label';
			label.textContent = node.label;
			if (node.opSig) {
				const head = document.createElement('span');
				head.className = 'param op-head';
				if (node.opSig.returns) {
					const returns = document.createElement('span');
					returns.className = 'param-type';
					returns.textContent = node.opSig.returns;
					head.append(returns);
				}
				head.append(label);
				row.append(kind, head, this.renderOpSig(node.opSig));
			} else {
				row.append(kind, label);
				if (node.sig) {
					const sig = document.createElement('span');
					sig.className = 'sig';
					sig.textContent = node.sig;
					row.append(sig);
				}
			}
			if (this.viewMode === 'pub') {
				const effects = node.children.find((c) => c.kind === 'effects');
				if (effects) {
					const span = document.createElement('span');
					span.className = 'effects';
					span.textContent = `⚡ ${effects.label}`;
					row.append(span);
				}
			}
			if (this.showExtras && node.extra) {
				const extra = document.createElement('span');
				extra.className = 'extra';
				extra.textContent = node.extra;
				row.append(extra);
			}
			if (node.detail) {
				const detail = document.createElement('span');
				detail.className = 'detail';
				detail.textContent = node.detail;
				row.append(detail);
			}
			const collapsed = subCounts?.get(node.id);
			if (collapsed) {
				const subs = document.createElement('span');
				subs.className = 'subs';
				subs.textContent = `▾${collapsed}`;
				subs.title = `${collapsed} subclass row(s) hidden — s: show`;
				row.append(subs);
			}
			if (node.diagErrors || node.diagWarnings) {
				const marks = document.createElement('span');
				marks.className = 'marks';
				marks.textContent = [
					node.diagErrors ? `✘${node.diagErrors}` : '',
					node.diagWarnings ? `▲${node.diagWarnings}` : '',
				].filter(Boolean).join(' ');
				row.append(marks);
			}
			if (this.childrenOf(node).length) {
				const arrow = document.createElement('span');
				arrow.className = 'arrow';
				arrow.textContent = '▸';
				row.append(arrow);
			}
			row.addEventListener('click', () => {
				this.jumpTo(node.id);
				this.render();
			});
			column.append(row);
		});
		return column;
	}

	/** Builds the diagnostics panel. */
	private renderDiagnostics(): HTMLElement {
		const panel = document.createElement('div');
		panel.className = 'diagnostics';
		const heading = document.createElement('div');
		heading.className = 'diag-heading';
		heading.textContent = `diagnostics (${this.diagEntries.length}) — Enter: jump, d/Esc: close`;
		panel.append(heading);
		this.diagEntries.forEach((entry, index) => {
			const { span, severity, code, message } = entry.diagnostic;
			const row = document.createElement('div');
			row.className = `diag-row ${severity}${index === this.diagSelected ? ' selected' : ''}`;
			row.textContent =
				`${severity === 'error' ? '✘' : '▲'} ${span.file}:${span.startLine}:${span.startCol}`
				+ `  [${code}] ${message}`;
			row.addEventListener('click', () => {
				this.diagSelected = index;
				this.jumpTo(entry.nodeId);
				this.render();
			});
			panel.append(row);
		});
		if (this.diagSelected < this.diagEntries.length) {
			panel.children[this.diagSelected + 1]?.scrollIntoView({ block: 'nearest' });
		}
		return panel;
	}

	/** Builds the status bar: connection, counts, filters, breadcrumb. */
	private renderStatusBar(): HTMLElement {
		const bar = document.createElement('div');
		bar.className = 'statusbar';
		const errors = this.diagEntries.filter((e) => e.diagnostic.severity === 'error').length;
		const warnings = this.diagEntries.length - errors;
		const filters = TOGGLEABLE_CATEGORIES
			.map((t) => `${t.key}:${this.hiddenCategories.has(t.category) ? '·' : t.label}`)
			.join(' ') + ` m:${this.showExtras ? 'extras' : '·'}`
			+ ` s:${this.hideSubclasses ? 'subs▾' : '·'}`
			+ ` P:${this.viewMode}`;
		const crumbs: string[] = [];
		for (let depth = 0; depth < this.path.length; depth++) {
			const node = this.listAt(depth)[this.path[depth] ?? 0];
			if (node) crumbs.push(node.label);
		}
		const span = this.selectedNode()?.span;
		const where = span ? ` ${span.file}:${span.startLine}` : '';
		bar.textContent =
			`${this.connected ? '●' : '○'} ${this.snapshot?.files.length ?? 0} files`
			+ `  ✘${errors} ▲${warnings}`
			+ `  [${filters}]`
			+ `  ${crumbs.join(' ▸ ')}${where}`;
		return bar;
	}
}

customElements.define('hhhop-app', HhhopApp);
