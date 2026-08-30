/** Tests of the WebSocket frame codec. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { decodeFrame, encodeFrame } from '../src/server/ws.mjs';

/** Masks a payload the way a client would and builds a client frame. */
function clientTextFrame(text: string, maskKey: Buffer): Buffer {
	const payload = Buffer.from(text, 'utf8');
	const masked = Buffer.from(payload);
	for (let i = 0; i < masked.length; i++) masked[i]! ^= maskKey[i % 4]!;
	let header: Buffer;
	if (payload.length < 126) {
		header = Buffer.from([0x81, 0x80 | payload.length]);
	} else {
		header = Buffer.alloc(4);
		header[0] = 0x81;
		header[1] = 0x80 | 126;
		header.writeUInt16BE(payload.length, 2);
	}
	return Buffer.concat([header, maskKey, masked]);
}

test('server frame round-trips through the decoder', () => {
	const frame = encodeFrame(0x1, Buffer.from('hello', 'utf8'));
	const decoded = decodeFrame(frame);
	assert.ok(decoded);
	assert.equal(decoded.fin, true);
	assert.equal(decoded.opcode, 0x1);
	assert.equal(decoded.payload.toString('utf8'), 'hello');
	assert.equal(decoded.consumed, frame.length);
});

test('masked client frame is unmasked', () => {
	const frame = clientTextFrame('żółć', Buffer.from([1, 2, 3, 4]));
	const decoded = decodeFrame(frame);
	assert.ok(decoded);
	assert.equal(decoded.payload.toString('utf8'), 'żółć');
});

test('extended 16-bit length frames decode', () => {
	const text = 'x'.repeat(300);
	const decoded = decodeFrame(clientTextFrame(text, Buffer.from([9, 8, 7, 6])));
	assert.ok(decoded);
	assert.equal(decoded.payload.toString('utf8'), text);
});

test('incomplete buffers return undefined', () => {
	const frame = encodeFrame(0x1, Buffer.from('hello'));
	assert.equal(decodeFrame(frame.subarray(0, 1)), undefined);
	assert.equal(decodeFrame(frame.subarray(0, frame.length - 1)), undefined);
});

test('large frames use the 64-bit length form and round-trip', () => {
	const text = 'y'.repeat(70000);
	const frame = encodeFrame(0x1, Buffer.from(text));
	assert.equal(frame[1], 127);
	const decoded = decodeFrame(frame);
	assert.ok(decoded);
	assert.equal(decoded.payload.length, 70000);
});
