/**
 * Bus-flow view: buses drawn as horizontal pipes across the screen
 * with their channels nested inside ("pipes in a pipe"). Components
 * publishing events sit above the buses with arrows down into the
 * channel they emit into, labelled with the event name and payload
 * type; listening components sit below — one arrow per `when` handler
 * (plus channel-level `listens:` arrows) — so a component handling
 * several events shows several arrows. Arrows and event types are
 * keyboard-navigable: the view highlights the current selection and
 * the app shows its details. This module is pure model extraction
 * plus SVG rendering — the app owns keyboard routing and jump wiring.
 */

import type { Corpus, Operation } from '@hhhop/parser';

import { printOperationSignature, printType } from './print.mjs';

/** One publisher or listener arrow of the flow. */
export interface FlowEdge {
	component: string;
	channel: string;
	/** Emitted event (publisher) or handled event (`when` listener). */
	event?: string;
	payload?: string;
	/** Printed operations behind the edge: emit sites or the handler. */
	sites?: string[];
	/** Qualified symbol of the first site, for Enter-jumps. */
	siteSymbol?: string;
}

/** A channel pipe with its declared events. */
export interface ChannelInfo {
	name: string;
	envelope: string;
	delivery?: string;
	events: { name: string; payload: string }[];
}

/** A bus pipe with its channel pipes. */
export interface BusInfo {
	name: string;
	channels: ChannelInfo[];
}

/** Everything the bus view draws. */
export interface BusData {
	buses: BusInfo[];
	publishers: FlowEdge[];
	listeners: FlowEdge[];
}

/** Keyboard selection inside the view: an arrow or an event type. */
export interface BusSelection {
	kind: 'edge' | 'event';
	index: number;
}

/** One declared event with its location, for event navigation. */
export interface EventInfo {
	name: string;
	payload: string;
	channel: string;
	bus: string;
}

/** All arrows in stable order (publishers first) — selection space. */
export function flowEdges(data: BusData): FlowEdge[] {
	return [...data.publishers, ...data.listeners];
}

/** All declared events in drawing order — selection space. */
export function listEvents(data: BusData): EventInfo[] {
	return data.buses.flatMap((bus) => bus.channels.flatMap((channel) =>
		channel.events.map((event) => ({ ...event, channel: channel.name, bus: bus.name }))));
}

/** Extracts the bus-flow model from a parsed corpus. */
export function buildBusData(corpus: Corpus): BusData {
	const channelNames = new Set(corpus.channels.map((c) => c.name));
	const eventByName = new Map(corpus.events.map((e) => [e.name, e]));
	const toChannelInfo = (channel: Corpus['channels'][number]): ChannelInfo => ({
		name: channel.name,
		envelope: printType(channel.envelopeType),
		delivery: channel.delivery,
		events: corpus.events.filter((e) => e.channel === channel.name)
			.map((e) => ({ name: e.name, payload: printType(e.payloadType) })),
	});
	const buses: BusInfo[] = corpus.buses.map((bus) => ({
		name: bus.name,
		channels: corpus.channels.filter((c) => c.bus === bus.name).map(toChannelInfo),
	}));
	// Channels over an undeclared bus still get a pipe to live in.
	const declaredBuses = new Set(corpus.buses.map((b) => b.name));
	for (const orphan of corpus.channels.filter((c) => !declaredBuses.has(c.bus))) {
		const holder = buses.find((b) => b.name === orphan.bus)
			?? buses[buses.push({ name: orphan.bus, channels: [] }) - 1]!;
		holder.channels.push(toChannelInfo(orphan));
	}
	const printOp = (op: Operation): string =>
		`${op.intent} ${op.name}${printOperationSignature(op)}`;
	const publishers: FlowEdge[] = [];
	const listeners: FlowEdge[] = [];
	for (const component of corpus.components) {
		const operations = [
			...component.operations,
			...component.listeners,
			...(component.lifecycle.init ? [component.lifecycle.init] : []),
			...(component.lifecycle.deinit ? [component.lifecycle.deinit] : []),
			...component.properties.flatMap((p) => p.accessors),
		];
		const emitters = new Map<string, Operation[]>();
		for (const op of operations) {
			for (const name of op.effective.emits) {
				const list = emitters.get(name) ?? [];
				list.push(op);
				emitters.set(name, list);
			}
		}
		for (const name of [...emitters.keys()].sort()) {
			const event = eventByName.get(name);
			if (!event || !channelNames.has(event.channel)) continue;
			const ops = emitters.get(name)!;
			publishers.push({
				component: component.name,
				channel: event.channel,
				event: name,
				payload: printType(event.payloadType),
				sites: ops.map(printOp),
				siteSymbol: `${component.name}.${ops[0]!.name}`,
			});
		}
		// One arrow per `when` handler; a component with several handlers
		// gets several arrows, one per handled event.
		const whenChannels = new Set<string>();
		for (const listener of component.listeners) {
			const event = eventByName.get(listener.name);
			if (!event || !channelNames.has(event.channel)) continue;
			whenChannels.add(event.channel);
			listeners.push({
				component: component.name,
				channel: event.channel,
				event: listener.name,
				payload: printType(event.payloadType),
				sites: [printOp(listener)],
				siteSymbol: `${component.name}.${listener.name}`,
			});
		}
		// Channel-level `listens:` entries not already covered by a `when`.
		for (const channel of [...new Set(component.effective.listensChannels)].sort()) {
			if (!channelNames.has(channel) || whenChannels.has(channel)) continue;
			listeners.push({ component: component.name, channel });
		}
	}
	return { buses, publishers, listeners };
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Approximate monospace advance width in pixels at the view's size. */
const CH = 8;
/** Component box height. */
const BOX_H = 26;
/** Horizontal gap between component boxes. */
const GAP_X = 24;
/** Outer margin of the drawing. */
const MARGIN = 16;
/** Channel pipe height. */
const CHAN_H = 30;
/** Vertical gap between channel pipes. */
const CHAN_GAP = 10;
/** Bus pipe padding below the last channel. */
const BUS_PAD = 14;
/** Height of a bus pipe's label strip. */
const BUS_LABEL_H = 26;
/** Vertical gap between bus pipes. */
const BUS_GAP = 24;
/** Vertical distance between staggered label layers. */
const LABEL_STEP = 13;

/** Creates an SVG element with the given attributes. */
function svgEl<K extends keyof SVGElementTagNameMap>(
	tag: K, attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
	const el = document.createElementNS(SVG_NS, tag);
	for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
	return el;
}

/** Creates a positioned SVG text element. */
function svgText(
	x: number, y: number, content: string, className: string, anchor = 'start',
): SVGTextElement {
	const text = svgEl('text', { x, y, 'text-anchor': anchor, class: className });
	text.textContent = content;
	return text;
}

/** Width of a component box for its name. */
function boxW(name: string): number {
	return name.length * CH + 24;
}

/** Clamps a value into an inclusive range. */
function clamp(value: number, low: number, high: number): number {
	return Math.max(low, Math.min(high, value));
}

/** Geometry of one laid-out rectangle. */
interface Rect { x: number; y: number; w: number; h: number; }

/** Lays out a row of component boxes; returns geometry by name. */
function layoutRow(names: string[], y: number): Map<string, Rect> {
	const out = new Map<string, Rect>();
	let x = MARGIN;
	for (const name of names) {
		out.set(name, { x, y, w: boxW(name), h: BOX_H });
		x += boxW(name) + GAP_X;
	}
	return out;
}

/** Appends a clickable component box group. */
function appendBox(
	svg: SVGSVGElement, name: string, rect: Rect, className: string,
	onJump: (name: string) => void,
): void {
	const group = svgEl('g', { class: className });
	group.append(
		svgEl('rect', { x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: 6 }),
		svgText(rect.x + rect.w / 2, rect.y + rect.h / 2 + 4, name, '', 'middle'),
	);
	group.addEventListener('click', () => onJump(name));
	svg.append(group);
}

/**
 * Appends one curved arrow. The label rides along the arrow inside
 * the free flow gap; `layer` (of `layers`) picks its height so labels
 * of parallel arrows use the whole gap instead of piling up on one
 * line.
 */
function appendEdge(
	svg: SVGSVGElement,
	from: { x: number; y: number }, to: { x: number; y: number },
	label: string | undefined, layer: number, layers: number, className: string,
): void {
	const bend = Math.min(50, Math.abs(to.y - from.y) / 2);
	svg.append(svgEl('path', {
		class: className,
		d: `M ${from.x} ${from.y} C ${from.x} ${from.y + bend}, `
			+ `${to.x} ${to.y - bend}, ${to.x} ${to.y}`,
		'marker-end': 'url(#bp-arrow)',
	}));
	if (label) {
		const ly = from.y + 16 + (layer % layers) * LABEL_STEP;
		const t = clamp((ly - from.y) / (to.y - from.y || 1), 0.1, 0.9);
		const lx = from.x + (to.x - from.x) * t + 6;
		svg.append(svgText(lx, ly, label,
			`bp-edge-label${/bp-selected|bp-hl/.test(className) ? ' bp-hl' : ''}`));
	}
}

/**
 * Renders the whole flow as one SVG: publisher row, bus pipes with
 * nested channel pipes, listener row, and the labelled arrows. The
 * selection (an arrow or an event type) is highlighted: a selected
 * event also lights up its channel, sources and listeners.
 */
export function renderBusView(
	data: BusData,
	onJump: (name: string) => void,
	selection?: BusSelection,
): SVGSVGElement {
	const edges = flowEdges(data);
	const events = listEvents(data);
	const selectedEdge = selection?.kind === 'edge' ? edges[selection.index] : undefined;
	const selectedEvent = selection?.kind === 'event' ? events[selection.index] : undefined;
	const pubNames = [...new Set(data.publishers.map((e) => e.component))];
	const consNames = [...new Set(data.listeners.map((e) => e.component))];
	const rowWidth = (names: string[]): number =>
		names.reduce((x, name) => x + boxW(name) + GAP_X, MARGIN) + MARGIN - GAP_X;
	const busMin = data.buses.reduce((w, bus) => Math.max(
		w,
		bus.name.length * CH + 80,
		...bus.channels.map((ch) =>
			(ch.name.length + ch.envelope.length + (ch.delivery?.length ?? 0)) * CH + 160),
	), 0);
	const width = Math.max(rowWidth(pubNames), rowWidth(consNames), busMin + 2 * MARGIN, 720);
	// Label layers scale with arrow count; the flow gap grows to fit.
	const pubLayers = clamp(data.publishers.length, 2, 6);
	const consLayers = clamp(data.listeners.filter((e) => e.event).length, 2, 6);
	const pubGap = 46 + pubLayers * LABEL_STEP;
	const consGap = 46 + consLayers * LABEL_STEP;

	// Highlight sets for the selected event: its sources and listeners.
	const relatesToEvent = (edge: FlowEdge): boolean => !!selectedEvent
		&& (edge.event === selectedEvent.name
			|| (!edge.event && edge.channel === selectedEvent.channel));
	const hlComponents = new Set(edges.filter(relatesToEvent).map((e) => e.component));

	const svg = svgEl('svg', { class: 'bp' });
	const defs = svgEl('defs');
	const marker = svgEl('marker', {
		id: 'bp-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5,
		markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse',
	});
	marker.append(svgEl('path', { d: 'M0,0 L10,5 L0,10 z', class: 'bp-arrowhead' }));
	defs.append(marker);
	svg.append(defs);

	const pubRects = layoutRow(pubNames, MARGIN);
	let y = MARGIN + BOX_H + pubGap;

	// Bus pipes with their channel pipes; channel geometry by name.
	const chanRects = new Map<string, Rect>();
	for (const bus of data.buses) {
		const n = bus.channels.length;
		const busH = BUS_LABEL_H + n * CHAN_H + Math.max(0, n - 1) * CHAN_GAP + BUS_PAD;
		const busRect: Rect = { x: MARGIN, y, w: width - 2 * MARGIN, h: busH };
		svg.append(svgEl('rect', {
			class: 'bp-bus',
			x: busRect.x, y: busRect.y, width: busRect.w, height: busRect.h, rx: 16,
		}));
		const busLabel = svgText(busRect.x + 16, busRect.y + 18, `bus ${bus.name}`, 'bp-bus-label');
		busLabel.addEventListener('click', () => onJump(bus.name));
		svg.append(busLabel);
		let cy = busRect.y + BUS_LABEL_H;
		for (const channel of bus.channels) {
			const rect: Rect = { x: busRect.x + 14, y: cy, w: busRect.w - 28, h: CHAN_H };
			chanRects.set(channel.name, rect);
			const active = selectedEvent?.channel === channel.name
				|| selectedEdge?.channel === channel.name;
			const group = svgEl('g', { class: `bp-channel${active ? ' bp-hl' : ''}` });
			group.append(svgEl('rect', {
				x: rect.x, y: rect.y, width: rect.w, height: rect.h, rx: 12,
			}));
			const name = svgText(rect.x + 14, rect.y + CHAN_H / 2 + 4, channel.name, 'bp-chan-name');
			const type = svgText(
				rect.x + 14 + (channel.name.length + 1) * CH, rect.y + CHAN_H / 2 + 4,
				`: ${channel.envelope}${channel.delivery ? `  · delivery: ${channel.delivery}` : ''}`,
				'bp-chan-type');
			group.append(name, type);
			if (channel.events.length) {
				const marked = selectedEvent && selectedEvent.channel === channel.name;
				group.append(svgText(
					rect.x + rect.w - 14, rect.y + CHAN_H / 2 + 4,
					`⚡ ${channel.events.map((e) =>
						marked && e.name === selectedEvent.name ? `[${e.name}]` : e.name).join(', ')}`,
					`bp-chan-events${marked ? ' bp-hl' : ''}`, 'end'));
			}
			group.addEventListener('click', () => onJump(channel.name));
			svg.append(group);
			cy += CHAN_H + CHAN_GAP;
		}
		y += busH + BUS_GAP;
	}

	const consTop = y - BUS_GAP + consGap;
	const consRects = layoutRow(consNames, consTop);
	const height = consTop + BOX_H + MARGIN;
	svg.setAttribute('width', String(width));
	svg.setAttribute('height', String(height));
	svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

	// Arrows. Endpoints spread out along the channel so parallel arrows
	// stay tellable apart; labels ride different layers of the gap.
	const spread = (index: number, total: number): number => (index - (total - 1) / 2) * 12;
	const edgeClass = (edge: FlowEdge, index: number): string => `bp-edge`
		+ (selectedEdge === edges[index] ? ' bp-selected' : '')
		+ (relatesToEvent(edge) ? ' bp-hl' : '');
	const pubPerChan = new Map<string, number>();
	for (const edge of data.publishers) {
		pubPerChan.set(edge.channel, (pubPerChan.get(edge.channel) ?? 0) + 1);
	}
	const pubSeen = new Map<string, number>();
	data.publishers.forEach((edge, index) => {
		const box = pubRects.get(edge.component);
		const chan = chanRects.get(edge.channel);
		if (!box || !chan) return;
		const k = pubSeen.get(edge.channel) ?? 0;
		pubSeen.set(edge.channel, k + 1);
		const tx = clamp(box.x + box.w / 2, chan.x + 24, chan.x + chan.w - 24)
			+ spread(k, pubPerChan.get(edge.channel) ?? 1);
		appendEdge(svg,
			{ x: box.x + box.w / 2, y: box.y + box.h },
			{ x: tx, y: chan.y },
			`${edge.event} · ${edge.payload}`, index, pubLayers, edgeClass(edge, index));
	});
	const consPerChan = new Map<string, number>();
	for (const edge of data.listeners) {
		consPerChan.set(edge.channel, (consPerChan.get(edge.channel) ?? 0) + 1);
	}
	const consSeen = new Map<string, number>();
	data.listeners.forEach((edge, index) => {
		const box = consRects.get(edge.component);
		const chan = chanRects.get(edge.channel);
		if (!box || !chan) return;
		const k = consSeen.get(edge.channel) ?? 0;
		consSeen.set(edge.channel, k + 1);
		const fx = clamp(box.x + box.w / 2, chan.x + 24, chan.x + chan.w - 24)
			+ spread(k, consPerChan.get(edge.channel) ?? 1);
		appendEdge(svg,
			{ x: fx, y: chan.y + chan.h },
			{ x: box.x + box.w / 2, y: box.y },
			edge.event ? `when ${edge.event}` : undefined,
			index, consLayers, edgeClass(edge, data.publishers.length + index));
	});

	for (const [name, rect] of pubRects) {
		const active = hlComponents.has(name) || selectedEdge?.component === name;
		appendBox(svg, name, rect, `bp-pub${active ? ' bp-hl' : ''}`, onJump);
	}
	for (const [name, rect] of consRects) {
		const active = hlComponents.has(name) || selectedEdge?.component === name;
		appendBox(svg, name, rect, `bp-cons${active ? ' bp-hl' : ''}`, onJump);
	}
	return svg;
}
