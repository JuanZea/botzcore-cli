import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Failed, read, type Said } from './said.ts';

// What can be told of a plugin before it is published: its plugin.json, its types, and that its part for the page
// builds. Its program is checked by cargo, as any Rust is.

export async function check(folder: string): Promise<Said> {
	const said = read(folder);
	// Each tsconfig of its own, for what runs in a page and what runs elsewhere are typed apart.
	const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
	for (const config of readdirSync(folder).filter((name) => /^tsconfig(\.[\w-]+)?\.json$/.test(name))) {
		const typed = spawnSync(process.execPath, [tsc, '--noEmit', '-p', join(folder, config)], { stdio: 'inherit' });
		if (typed.status !== 0) throw new Failed(`Los tipos no cuadran (${config}).`);
	}
	if (existsSync(join(folder, 'ui.ts'))) {
		const out = mkdtempSync(join(tmpdir(), 'botzcore-check-'));
		try {
			const built = await Bun.build({ entrypoints: [join(folder, 'ui.ts')], target: 'browser', format: 'esm', outdir: out });
			if (!built.success) throw new Failed(`ui.ts no se construye:\n${built.logs.map(String).join('\n')}`);
		} finally {
			rmSync(out, { recursive: true, force: true });
		}
	}
	return said;
}
