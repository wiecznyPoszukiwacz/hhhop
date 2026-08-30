/** Tests of the bus-flow model extraction. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCorpus } from '@hhhop/parser';

import { buildBusData } from '../src/client/buses.mjs';

const SOURCE = `reference lang TypeScript

type LogEntry string
type UserPayload string

bus Backbone

channel Audit LogEntry over Backbone
	delivery: at-least-once

event UserCreated UserPayload via Audit

service Users
	op create() -> void
		emits:
			UserCreated
		steps:
			return

service Auditor
	listens:
		Audit

service Sessions
	when UserCreated(payload UserPayload)
		steps:
			return
`;

test('buildBusData maps buses, channels, events, publishers and listeners', () => {
	const corpus = new Map([['flow.hhhop', SOURCE]]);
	const data = buildBusData(parseCorpus(corpus).corpus);
	assert.equal(data.buses.length, 1);
	const bus = data.buses[0]!;
	assert.equal(bus.name, 'Backbone');
	assert.equal(bus.channels.length, 1);
	const channel = bus.channels[0]!;
	assert.equal(channel.name, 'Audit');
	assert.equal(channel.envelope, 'LogEntry');
	assert.equal(channel.delivery, 'at-least-once');
	assert.deepEqual(channel.events, [{ name: 'UserCreated', payload: 'UserPayload' }]);
	assert.equal(data.publishers.length, 1);
	const publisher = data.publishers[0]!;
	assert.equal(publisher.component, 'Users');
	assert.equal(publisher.channel, 'Audit');
	assert.equal(publisher.event, 'UserCreated');
	assert.equal(publisher.payload, 'UserPayload');
	assert.match(publisher.sites?.[0] ?? '', /^op create/);
	assert.equal(publisher.siteSymbol, 'Users.create');
});

test('when handlers become per-event listener edges, listens: stays channel-level', () => {
	const corpus = new Map([['flow.hhhop', SOURCE]]);
	const data = buildBusData(parseCorpus(corpus).corpus);
	assert.equal(data.listeners.length, 2);
	const [byChannel, byWhen] = data.listeners;
	assert.equal(byChannel!.component, 'Auditor');
	assert.equal(byChannel!.channel, 'Audit');
	assert.equal(byChannel!.event, undefined);
	assert.equal(byWhen!.component, 'Sessions');
	assert.equal(byWhen!.event, 'UserCreated');
	assert.equal(byWhen!.payload, 'UserPayload');
	assert.match(byWhen!.sites?.[0] ?? '', /^when UserCreated/);
	assert.equal(byWhen!.siteSymbol, 'Sessions.UserCreated');
});

test('channels over an undeclared bus still get a pipe', () => {
	const corpus = new Map([['orphan.hhhop', `reference lang TypeScript

type M string

channel Loose M over Ghost
`]]);
	const data = buildBusData(parseCorpus(corpus).corpus);
	const ghost = data.buses.find((b) => b.name === 'Ghost');
	assert.ok(ghost);
	assert.deepEqual(ghost.channels.map((c) => c.name), ['Loose']);
});
