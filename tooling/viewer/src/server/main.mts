/**
 * CLI entry point of the hhhop viewer.
 *
 * Usage: `hhhop-viewer <dir|glob> [--port N] [--host H]`
 *
 * Serves the frontend over HTTP, pushes parse snapshots over WebSocket
 * at `/ws`, and watches the corpus for changes.
 */

import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ClientMessage } from '../shared/protocol.mjs';
import { createStaticHandler } from './static.mjs';
import { CorpusStore } from './store.mjs';
import { WebSocketHub } from './ws.mjs';

/** Parsed command-line options. */
interface CliOptions {
	target: string;
	port: number;
	host: string;
}

/** Parses `argv` (after the two Node prefixes) into options. */
export function parseArgs(argv: string[]): CliOptions | undefined {
	let target: string | undefined;
	let port = 4270;
	let host = '127.0.0.1';
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]!;
		if (arg === '--port') port = Number(argv[++i]);
		else if (arg === '--host') host = String(argv[++i]);
		else if (!arg.startsWith('-') && target === undefined) target = arg;
		else return undefined;
	}
	if (target === undefined || !Number.isInteger(port) || port < 1 || port > 65535) {
		return undefined;
	}
	return { target, port, host };
}

/** Wires the store, HTTP server and WebSocket hub, then listens. */
function main(): void {
	const options = parseArgs(process.argv.slice(2));
	if (!options) {
		console.error('usage: hhhop-viewer <dir|glob> [--port N] [--host H]');
		process.exitCode = 1;
		return;
	}

	const store = new CorpusStore(options.target);
	const snapshot = store.load();
	console.log(`parsed ${snapshot.files.length} file(s) from ${snapshot.root}`);
	store.startWatching();

	const hub = new WebSocketHub((text, reply) => {
		try {
			const message = JSON.parse(text) as ClientMessage;
			if (message.type === 'refresh') {
				store.load();
			} else if (store.current) {
				reply(JSON.stringify(store.current));
			}
		} catch {
			// Malformed client messages are ignored.
		}
	}, (reply) => {
		if (store.current) reply(JSON.stringify(store.current));
	});
	store.onSnapshot((next) => hub.broadcast(JSON.stringify(next)));

	const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
	const handler = createStaticHandler({
		publicDir: join(packageRoot, 'public'),
		clientDir: join(packageRoot, 'dist', 'src', 'client'),
	});

	const server = createServer((request, response) => {
		void handler(request, response);
	});
	server.on('upgrade', (request, socket) => {
		if (new URL(request.url ?? '/', 'http://localhost').pathname === '/ws') {
			hub.handleUpgrade(request, socket);
		} else {
			socket.destroy();
		}
	});
	server.listen(options.port, options.host, () => {
		console.log(`hhhop viewer at http://${options.host}:${options.port}/`);
	});

	const shutdown = (): void => {
		store.stop();
		server.close();
		process.exit(0);
	};
	process.on('SIGINT', shutdown);
	process.on('SIGTERM', shutdown);
}

// Run only when invoked directly, not when imported by tests.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
	main();
}
