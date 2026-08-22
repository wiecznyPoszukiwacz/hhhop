/**
 * Tests of the CLI: commands, exit codes and JSON output.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, '..', 'src', 'cli.mjs');
const fixtures = join(here, '..', '..', 'test', 'fixtures');
const repoRoot = join(here, '..', '..', '..', '..');

/**
 * Runs the CLI.
 * @param args Arguments.
 * @returns Exit code and captured output.
 */
function run(args: string[]): { code: number; stdout: string; stderr: string } {
	const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
	return { code: result.status ?? -1, stdout: result.stdout, stderr: result.stderr };
}

describe('hhhop CLI', () => {
	it('check exits 0 on a clean file and prints a summary', () => {
		const result = run(['check', join(fixtures, 'appendix-a.hhhop'), '--no-color']);
		assert.equal(result.code, 0, result.stdout + result.stderr);
		assert.match(result.stdout, /1 file, 0 errors, 1 warning/);
	});

	it('check exits 1 when errors are found and --json emits diagnostics', () => {
		const result = run(['check', join(repoRoot, 'first.hhhop'), '--json']);
		assert.equal(result.code, 1);
		const parsed = JSON.parse(result.stdout) as { diagnostics: Array<{ code: string }> };
		assert.ok(parsed.diagnostics.some(diagnostic => diagnostic.code === 'initAndConstructor'));
	});

	it('dump prints the AST and report prints the metadata', () => {
		const dump = run(['dump', join(fixtures, 'appendix-a.hhhop'), '--json']);
		assert.equal(dump.code, 0);
		const ast = JSON.parse(dump.stdout) as { documents: Array<{ declarations: Array<{ kind: string }> }> };
		assert.equal(ast.documents[0]?.declarations.filter(declaration => declaration.kind === 'class').length, 1);
		const report = run(['report', join(fixtures, 'appendix-a.hhhop')]);
		assert.equal(report.code, 0);
		assert.match(report.stdout, /ShoppingCart -> \(none\)/);
	});

	it('exits 2 on usage errors and unreadable roots', () => {
		assert.equal(run([]).code, 2);
		assert.equal(run(['bogus', 'x']).code, 2);
		assert.equal(run(['check', join(fixtures, 'does-not-exist')]).code, 2);
		assert.equal(run(['--help']).code, 0);
	});
});
