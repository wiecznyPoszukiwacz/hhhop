/** Shared locations and loaders of the site tests. */

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Root of the `@hhhop/site` package (tests run from `dist/test`). */
export const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Root of the repository. */
export const REPO_ROOT = resolve(PACKAGE_ROOT, '..', '..');
/** The repository's current ONBOARDING.md. */
export const LIVE_ONBOARDING = join(REPO_ROOT, 'ONBOARDING.md');

/** Reads a file of `test/fixtures` as text. */
export function readFixture(name: string): string {
	return readFileSync(join(PACKAGE_ROOT, 'test', 'fixtures', name), 'utf8');
}

/** Reads the ONBOARDING.md frozen at commit 9197b64, the input the JSON fixtures were made from. */
export function frozenOnboarding(): string {
	return readFixture('ONBOARDING-9197b64.md');
}

/** Reads the repository's current ONBOARDING.md. */
export function liveOnboarding(): string {
	return readFileSync(LIVE_ONBOARDING, 'utf8');
}

/** The three code fences of a well-formed feature. */
export const FENCES = ['```hhhop', 'type A string', '```', '', '```ts', 'type A = string;', '```', '', '```go', 'type A string', '```'];

/** Builds the lines of one well-formed feature. */
export function featureLines(n: number, title: string): string[] {
	return [`## ${n}. ${title}`, '', `Lede of ${title}. More text.`, '', '**What hhhop offers.** A keyword `kw`.', '', ...FENCES, ''];
}

/** Builds a small well-formed document around the given features region. */
export function documentWith(region: string[]): string {
	return [
		'# Title',
		'',
		'## Reading a spec in one minute',
		'',
		'One minute text.',
		'',
		'## Contents',
		'',
		...region,
		'# Also in the language',
		'',
		'Also text.',
		'',
		'# What the implementor must always honor',
		'',
		'Must text.',
		'',
		'# Where to go next',
		'',
	].join('\n');
}
