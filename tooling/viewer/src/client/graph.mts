/**
 * Fullscreen symbol graph: extraction of a declaration graph from the
 * ribbon tree, a small force-directed layout and a canvas view with
 * pan/zoom/hover/click-to-jump. No dependencies, browser-only for the
 * view; extraction and layout are pure and testable.
 */

import type { ViewTree } from './types.mjs';

/** One graph node: a top-level declaration. */
export interface GraphNode {
	/** ViewNode id of the declaration; the jump target. */
	id: string;
	label: string;
	kind: string;
	/** Total in+out degree, drives the radius. */
	degree: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
}

/** One directed, weighted edge between node indices. */
export interface GraphEdge {
	from: number;
	to: number;
	weight: number;
}

/** The extracted symbol graph. */
export interface Graph {
	nodes: GraphNode[];
	edges: GraphEdge[];
}

/** Component kinds — their labels render permanently. */
const COMPONENT_KINDS = new Set(['app', 'api', 'service', 'class', 'utility', 'external']);

/**
 * The declaration a node belongs to: its root, or — when the root is a
 * per-kind group — the group child on the path. Declarations map to
 * themselves.
 */
export function declarationOf(tree: ViewTree, id: string): string | undefined {
	const chain: string[] = [id];
	let current = id;
	while (tree.parentOf.has(current)) {
		current = tree.parentOf.get(current)!;
		chain.unshift(current);
	}
	const root = tree.byId.get(chain[0]!);
	if (!root) return undefined;
	return root.kind === 'group' ? chain[1] : chain[0];
}

/**
 * Extracts the declaration graph: nodes are components and grouped
 * declarations, edges aggregate the `→` links from each place of use
 * up to its owning declaration. Initial positions lie on a
 * deterministic golden-angle spiral.
 */
export function buildGraph(tree: ViewTree): Graph {
	const nodes: GraphNode[] = [];
	const indexOf = new Map<string, number>();
	const addNode = (id: string): void => {
		const view = tree.byId.get(id);
		if (!view || indexOf.has(id)) return;
		const index = nodes.length;
		const angle = index * 2.39996; // Golden angle, keeps starts spread out.
		const radius = 20 * Math.sqrt(index + 1);
		indexOf.set(id, index);
		nodes.push({
			id,
			label: view.label,
			kind: view.kind,
			degree: 0,
			x: Math.cos(angle) * radius,
			y: Math.sin(angle) * radius,
			vx: 0,
			vy: 0,
		});
	};
	for (const root of tree.roots) {
		if (root.kind !== 'group') {
			addNode(root.id);
			continue;
		}
		for (const child of root.children) {
			if (child.kind !== 'link' && child.kind !== 'group') addNode(child.id);
		}
	}
	const weights = new Map<string, GraphEdge>();
	for (const node of tree.byId.values()) {
		if (node.kind !== 'link' || !node.linkTo || !node.label.startsWith('→')) continue;
		const fromId = declarationOf(tree, node.id);
		const toId = declarationOf(tree, node.linkTo);
		if (!fromId || !toId || fromId === toId) continue;
		const from = indexOf.get(fromId);
		const to = indexOf.get(toId);
		if (from === undefined || to === undefined) continue;
		const key = `${from}>${to}`;
		const edge = weights.get(key);
		if (edge) {
			edge.weight += 1;
		} else {
			weights.set(key, { from, to, weight: 1 });
		}
	}
	const edges = [...weights.values()];
	for (const edge of edges) {
		nodes[edge.from]!.degree += 1;
		nodes[edge.to]!.degree += 1;
	}
	return { nodes, edges };
}

/**
 * One layout iteration: pairwise repulsion, springs along edges and a
 * gentle pull to the origin, integrated with damping. `alpha` in (0,1]
 * scales all forces so the simulation can cool down.
 */
export function stepLayout(graph: Graph, alpha: number): void {
	const { nodes, edges } = graph;
	const REPULSE = 4000;
	const SPRING = 0.02;
	const LENGTH = 90;
	const CENTER = 0.01;
	const DAMPING = 0.85;
	for (let i = 0; i < nodes.length; i++) {
		for (let j = i + 1; j < nodes.length; j++) {
			const a = nodes[i]!;
			const b = nodes[j]!;
			let dx = b.x - a.x;
			let dy = b.y - a.y;
			let d2 = dx * dx + dy * dy;
			if (d2 < 1) {
				// Coincident nodes: push apart along a deterministic direction.
				dx = 1;
				dy = (i % 3) - 1;
				d2 = 1;
			}
			const force = (REPULSE * alpha) / d2;
			const d = Math.sqrt(d2);
			a.vx -= (dx / d) * force;
			a.vy -= (dy / d) * force;
			b.vx += (dx / d) * force;
			b.vy += (dy / d) * force;
		}
	}
	for (const edge of edges) {
		const a = nodes[edge.from]!;
		const b = nodes[edge.to]!;
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
		const force = (d - LENGTH) * SPRING * alpha * Math.min(edge.weight, 3);
		a.vx += (dx / d) * force;
		a.vy += (dy / d) * force;
		b.vx -= (dx / d) * force;
		b.vy -= (dy / d) * force;
	}
	for (const node of nodes) {
		node.vx -= node.x * CENTER * alpha;
		node.vy -= node.y * CENTER * alpha;
		node.x += node.vx;
		node.y += node.vy;
		node.vx *= DAMPING;
		node.vy *= DAMPING;
	}
}

/** Radius of a node on screen, from its degree. */
function radiusOf(node: GraphNode): number {
	return 4 + 2 * Math.sqrt(node.degree);
}

/** Options of the canvas graph view. */
export interface GraphViewOptions {
	/** Declaration to highlight initially, if any. */
	highlightId?: string;
	/** Called with the declaration id when a node is clicked. */
	onJump: (id: string) => void;
}

/** Canvas renderer and interaction layer of the symbol graph. */
export class GraphView {
	private readonly canvas = document.createElement('canvas');
	private readonly ctx = this.canvas.getContext('2d')!;
	private readonly colors: Record<string, string> = {};
	private scale = 1;
	private offsetX = 0;
	private offsetY = 0;
	private alpha = 1;
	private rafId = 0;
	private hovered = -1;
	private dragging = false;
	private moved = false;
	private lastX = 0;
	private lastY = 0;

	/** Captures theme colors and wires pointer handlers. */
	public constructor(
		private readonly graph: Graph,
		private readonly options: GraphViewOptions,
	) {
		const style = getComputedStyle(document.documentElement);
		const read = (name: string, fallback: string): string =>
			style.getPropertyValue(name).trim() || fallback;
		this.colors['accent'] = read('--accent', '#8aadf4');
		this.colors['sig'] = read('--sig', '#8bd5ca');
		this.colors['error'] = read('--error', '#ed8796');
		this.colors['warning'] = read('--warning', '#eed49f');
		this.colors['dim'] = read('--fg-dim', '#70707e');
		this.colors['fg'] = read('--fg', '#c8c8d4');
		this.colors['bg'] = read('--bg', '#101014');
		this.canvas.addEventListener('mousedown', this.onMouseDown);
		this.canvas.addEventListener('mousemove', this.onMouseMove);
		this.canvas.addEventListener('mouseup', this.onMouseUp);
		this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
	}

	/** Sizes the canvas to the container, centers the view, starts. */
	public mount(container: HTMLElement): void {
		container.append(this.canvas);
		const dpr = window.devicePixelRatio || 1;
		const width = container.clientWidth;
		const height = container.clientHeight;
		this.canvas.width = width * dpr;
		this.canvas.height = height * dpr;
		this.canvas.style.width = `${width}px`;
		this.canvas.style.height = `${height}px`;
		this.ctx.scale(dpr, dpr);
		this.offsetX = width / 2;
		this.offsetY = height / 2;
		this.tick();
	}

	/** Stops the animation loop. */
	public destroy(): void {
		cancelAnimationFrame(this.rafId);
	}

	/** Multiplies the zoom factor around the view center. */
	public zoomBy(factor: number): void {
		this.scale = Math.min(8, Math.max(0.1, this.scale * factor));
		this.draw();
	}

	/** Resets pan and zoom to the initial centered view. */
	public resetView(): void {
		this.scale = 1;
		this.offsetX = parseFloat(this.canvas.style.width) / 2;
		this.offsetY = parseFloat(this.canvas.style.height) / 2;
		this.draw();
	}

	/** Animation frame: advance the cooling simulation and redraw. */
	private readonly tick = (): void => {
		if (this.alpha > 0.02) {
			for (let i = 0; i < 3; i++) stepLayout(this.graph, this.alpha);
			this.alpha *= 0.97;
			this.rafId = requestAnimationFrame(this.tick);
		}
		this.draw();
	};

	/** Screen → graph coordinates. */
	private toGraph(x: number, y: number): { x: number; y: number } {
		return { x: (x - this.offsetX) / this.scale, y: (y - this.offsetY) / this.scale };
	}

	/** Index of the node under a screen position, or -1. */
	private nodeAt(x: number, y: number): number {
		const point = this.toGraph(x, y);
		for (let i = this.graph.nodes.length - 1; i >= 0; i--) {
			const node = this.graph.nodes[i]!;
			const r = radiusOf(node) + 2;
			const dx = node.x - point.x;
			const dy = node.y - point.y;
			if (dx * dx + dy * dy <= r * r) return i;
		}
		return -1;
	}

	private readonly onMouseDown = (event: MouseEvent): void => {
		this.dragging = true;
		this.moved = false;
		this.lastX = event.offsetX;
		this.lastY = event.offsetY;
	};

	private readonly onMouseMove = (event: MouseEvent): void => {
		if (this.dragging) {
			const dx = event.offsetX - this.lastX;
			const dy = event.offsetY - this.lastY;
			if (Math.abs(dx) + Math.abs(dy) > 2) this.moved = true;
			this.offsetX += dx;
			this.offsetY += dy;
			this.lastX = event.offsetX;
			this.lastY = event.offsetY;
			this.draw();
			return;
		}
		const hovered = this.nodeAt(event.offsetX, event.offsetY);
		if (hovered !== this.hovered) {
			this.hovered = hovered;
			this.canvas.style.cursor = hovered >= 0 ? 'pointer' : 'default';
			this.draw();
		}
	};

	private readonly onMouseUp = (event: MouseEvent): void => {
		const wasDrag = this.moved;
		this.dragging = false;
		this.moved = false;
		if (wasDrag) return;
		const index = this.nodeAt(event.offsetX, event.offsetY);
		if (index >= 0) this.options.onJump(this.graph.nodes[index]!.id);
	};

	private readonly onWheel = (event: WheelEvent): void => {
		event.preventDefault();
		const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
		// Zoom around the cursor: keep the point under it fixed.
		this.offsetX = event.offsetX - (event.offsetX - this.offsetX) * factor;
		this.offsetY = event.offsetY - (event.offsetY - this.offsetY) * factor;
		this.scale = Math.min(8, Math.max(0.1, this.scale * factor));
		this.draw();
	};

	/** Color of a node by its declaration kind. */
	private colorOf(kind: string): string {
		if (COMPONENT_KINDS.has(kind)) return this.colors['accent']!;
		if (kind === 'type' || kind === 'struct' || kind === 'enum') return this.colors['sig']!;
		if (kind === 'error') return this.colors['error']!;
		if (kind === 'bus' || kind === 'channel' || kind === 'event') return this.colors['warning']!;
		return this.colors['dim']!;
	}

	/** Node indices adjacent to the given one (either direction). */
	private neighborsOf(index: number): Set<number> {
		const neighbors = new Set<number>();
		for (const edge of this.graph.edges) {
			if (edge.from === index) neighbors.add(edge.to);
			if (edge.to === index) neighbors.add(edge.from);
		}
		return neighbors;
	}

	/** Full redraw of edges, nodes and labels. */
	private draw(): void {
		const { ctx } = this;
		const width = parseFloat(this.canvas.style.width);
		const height = parseFloat(this.canvas.style.height);
		ctx.save();
		ctx.fillStyle = this.colors['bg']!;
		ctx.fillRect(0, 0, width, height);
		ctx.translate(this.offsetX, this.offsetY);
		ctx.scale(this.scale, this.scale);
		const focus = this.hovered >= 0
			? this.hovered
			: this.graph.nodes.findIndex((n) => n.id === this.options.highlightId);
		const neighbors = focus >= 0 ? this.neighborsOf(focus) : undefined;
		for (const edge of this.graph.edges) {
			const a = this.graph.nodes[edge.from]!;
			const b = this.graph.nodes[edge.to]!;
			const active = focus >= 0 && (edge.from === focus || edge.to === focus);
			ctx.strokeStyle = active ? this.colors['accent']! : this.colors['dim']!;
			ctx.globalAlpha = active ? 0.9 : 0.25;
			ctx.lineWidth = Math.min(edge.weight, 3) / this.scale;
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		this.graph.nodes.forEach((node, index) => {
			const r = radiusOf(node);
			ctx.fillStyle = this.colorOf(node.kind);
			ctx.beginPath();
			ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
			ctx.fill();
			if (index === focus) {
				ctx.strokeStyle = this.colors['fg']!;
				ctx.lineWidth = 2 / this.scale;
				ctx.stroke();
			}
		});
		ctx.font = `${11 / this.scale}px monospace`;
		ctx.fillStyle = this.colors['fg']!;
		this.graph.nodes.forEach((node, index) => {
			const emphasized = index === focus || neighbors?.has(index);
			const always = COMPONENT_KINDS.has(node.kind) || this.scale > 1.5;
			if (!always && !emphasized) return;
			ctx.globalAlpha = emphasized ? 1 : 0.7;
			ctx.fillText(node.label, node.x + radiusOf(node) + 3 / this.scale, node.y + 3 / this.scale);
		});
		ctx.restore();
	}
}
