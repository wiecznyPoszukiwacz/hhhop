/**
 * Minimal WebSocket (RFC 6455) server for localhost use: text frames,
 * client-side masking, ping/pong and close handling. Attached to a Node
 * HTTP server's `upgrade` event. No compression, no extensions — the
 * viewer keeps the parser family's zero-runtime-dependency policy.
 */

import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';

/** Fixed GUID of the WebSocket handshake (RFC 6455 §4.2.2). */
const HANDSHAKE_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** Opcode values used by the frame codec. */
const enum Opcode {
	Continuation = 0x0,
	Text = 0x1,
	Binary = 0x2,
	Close = 0x8,
	Ping = 0x9,
	Pong = 0xa,
}

/** One parsed frame plus the number of bytes it consumed. */
export interface DecodedFrame {
	fin: boolean;
	opcode: number;
	payload: Buffer;
	consumed: number;
}

/**
 * Decodes a single frame from the start of `data`, unmasking when the
 * mask bit is set. Returns `undefined` when the buffer is incomplete.
 */
export function decodeFrame(data: Buffer): DecodedFrame | undefined {
	if (data.length < 2) return undefined;
	const first = data[0]!;
	const second = data[1]!;
	const fin = (first & 0x80) !== 0;
	const opcode = first & 0x0f;
	const masked = (second & 0x80) !== 0;
	let length = second & 0x7f;
	let offset = 2;
	if (length === 126) {
		if (data.length < offset + 2) return undefined;
		length = data.readUInt16BE(offset);
		offset += 2;
	} else if (length === 127) {
		if (data.length < offset + 8) return undefined;
		length = Number(data.readBigUInt64BE(offset));
		offset += 8;
	}
	const maskKey = masked ? data.subarray(offset, offset + 4) : undefined;
	if (masked) offset += 4;
	if (data.length < offset + length) return undefined;
	const payload = Buffer.from(data.subarray(offset, offset + length));
	if (maskKey) {
		for (let i = 0; i < payload.length; i++) payload[i]! ^= maskKey[i % 4]!;
	}
	return { fin, opcode, payload, consumed: offset + length };
}

/** Encodes one unmasked server→client frame. */
export function encodeFrame(opcode: number, payload: Buffer): Buffer {
	const length = payload.length;
	let header: Buffer;
	if (length < 126) {
		header = Buffer.from([0x80 | opcode, length]);
	} else if (length < 0x10000) {
		header = Buffer.alloc(4);
		header[0] = 0x80 | opcode;
		header[1] = 126;
		header.writeUInt16BE(length, 2);
	} else {
		header = Buffer.alloc(10);
		header[0] = 0x80 | opcode;
		header[1] = 127;
		header.writeBigUInt64BE(BigInt(length), 2);
	}
	return Buffer.concat([header, payload]);
}

/** One connected client socket with its receive state. */
class WsConnection {
	/** Bytes received but not yet decoded into complete frames. */
	private buffer: Buffer = Buffer.alloc(0);
	/** Payloads of an in-progress fragmented message. */
	private fragments: Buffer[] = [];

	public constructor(
		public readonly socket: Duplex,
		private readonly onText: (text: string) => void,
		private readonly onClose: () => void,
	) {
		socket.on('data', (chunk: Buffer) => this.feed(chunk));
		socket.on('close', () => this.onClose());
		socket.on('error', () => socket.destroy());
	}

	/** Sends one text frame to the client. */
	public sendText(text: string): void {
		if (!this.socket.writable) return;
		this.socket.write(encodeFrame(Opcode.Text, Buffer.from(text, 'utf8')));
	}

	/** Consumes incoming bytes and dispatches every complete frame. */
	private feed(chunk: Buffer): void {
		this.buffer = Buffer.concat([this.buffer, chunk]);
		for (;;) {
			const frame = decodeFrame(this.buffer);
			if (!frame) return;
			this.buffer = this.buffer.subarray(frame.consumed);
			this.dispatch(frame);
		}
	}

	/** Handles one decoded frame according to its opcode. */
	private dispatch(frame: DecodedFrame): void {
		switch (frame.opcode) {
			case Opcode.Text:
			case Opcode.Continuation:
				this.fragments.push(frame.payload);
				if (frame.fin) {
					const text = Buffer.concat(this.fragments).toString('utf8');
					this.fragments = [];
					this.onText(text);
				}
				break;
			case Opcode.Ping:
				this.socket.write(encodeFrame(Opcode.Pong, frame.payload));
				break;
			case Opcode.Close:
				this.socket.write(encodeFrame(Opcode.Close, Buffer.alloc(0)));
				this.socket.end();
				break;
			default:
				break; // Binary and unknown opcodes are ignored.
		}
	}
}

/**
 * WebSocket endpoint: performs the upgrade handshake and manages the set
 * of live connections. Wire it with `server.on('upgrade', ws.handleUpgrade)`.
 */
export class WebSocketHub {
	private readonly connections = new Set<WsConnection>();

	public constructor(
		/** Called with each complete text message from any client. */
		private readonly onMessage: (text: string, reply: (text: string) => void) => void,
		/** Called once per client right after a successful handshake. */
		private readonly onConnect?: (reply: (text: string) => void) => void,
	) {}

	/** Number of currently connected clients. */
	public get size(): number {
		return this.connections.size;
	}

	/** Performs the RFC 6455 handshake and adopts the socket. */
	public handleUpgrade = (request: IncomingMessage, socket: Duplex): void => {
		const key = request.headers['sec-websocket-key'];
		if (typeof key !== 'string' || request.headers.upgrade?.toLowerCase() !== 'websocket') {
			socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
			socket.destroy();
			return;
		}
		const accept = createHash('sha1').update(key + HANDSHAKE_GUID).digest('base64');
		socket.write(
			'HTTP/1.1 101 Switching Protocols\r\n' +
			'Upgrade: websocket\r\n' +
			'Connection: Upgrade\r\n' +
			`Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
		);
		const connection: WsConnection = new WsConnection(
			socket,
			(text) => this.onMessage(text, (out) => connection.sendText(out)),
			() => this.connections.delete(connection),
		);
		this.connections.add(connection);
		this.onConnect?.((out) => connection.sendText(out));
	};

	/** Sends one text message to every connected client. */
	public broadcast(text: string): void {
		for (const connection of this.connections) connection.sendText(text);
	}
}
