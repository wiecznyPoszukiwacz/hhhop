/**
 * Static file serving for the viewer's frontend: `public/` assets at the
 * web root and the compiled client modules under `/client/`.
 */

import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';

/** Content types for the file extensions the viewer serves. */
const MIME_TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
	'.map': 'application/json; charset=utf-8',
};

/** Roots the static handler is allowed to read from. */
export interface StaticRoots {
	/** Directory with `index.html` and `style.css`. */
	publicDir: string;
	/** Directory with the compiled client `.mjs` modules. */
	clientDir: string;
}

/** Resolves a request path to an absolute file path, or `undefined`. */
function resolvePath(roots: StaticRoots, urlPath: string): string | undefined {
	const clean = normalize(decodeURIComponent(urlPath)).replace(/^([/\\.])+/, '');
	if (urlPath === '/' || urlPath === '') return join(roots.publicDir, 'index.html');
	if (clean.startsWith('client/')) {
		return join(roots.clientDir, clean.slice('client/'.length));
	}
	return join(roots.publicDir, clean);
}

/**
 * Returns an HTTP request handler serving files from the given roots.
 * Unknown paths and read failures answer 404.
 */
export function createStaticHandler(roots: StaticRoots) {
	return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
		const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname;
		const filePath = resolvePath(roots, urlPath);
		try {
			if (!filePath) throw new Error('unresolved');
			const body = await readFile(filePath);
			const mime = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream';
			response.writeHead(200, { 'content-type': mime, 'cache-control': 'no-cache' });
			response.end(body);
		} catch {
			response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
			response.end('not found');
		}
	};
}
