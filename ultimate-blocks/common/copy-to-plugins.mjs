/**
 * Copy the built ub-common library into both plugins.
 *
 * The free plugin imports the prebuilt library from library/ub-common and Pro
 * from inc/libraries/ub-common (both are committed), so after `vite build` the
 * fresh dist has to replace both copies. Every file of an old copy is removed
 * first, except info.json, so files the new build no longer makes do not
 * linger.
 */
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, 'dist');
const targets = [
	path.resolve(here, '../ultimate-blocks/library/ub-common'),
	path.resolve(here, '../pro/inc/libraries/ub-common'),
];
const keep = new Set(['info.json']);

if (!existsSync(source)) {
	throw new Error(`No build found at ${source}. Run vite build first.`);
}

for (const target of targets) {
	for (const entry of readdirSync(target)) {
		if (!keep.has(entry)) {
			rmSync(path.join(target, entry), { recursive: true, force: true });
		}
	}

	cpSync(source, target, { recursive: true });

	console.log(`Copied ${source} to ${target}`);
}
