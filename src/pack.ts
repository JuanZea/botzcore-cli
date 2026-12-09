import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Failed, here, read, speaks, systems, type Manifest } from './said.ts';

// A plugin as it is published: dist/, flat, for the assets of a release have no folders. Its plugin.json says what
// tells each of its parts apart, so that botzcore never mixes the parts of two versions. Nothing is signed: a plugin
// is trusted as its maker is.

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

/** Builds one file into one module for where it runs, and gives its bytes. */
async function bundle(from: string, to: string, target: 'browser', external: string[] = []): Promise<Uint8Array> {
	const built = await Bun.build({ entrypoints: [from], target, format: 'esm', minify: true, external });
	if (!built.success || !built.outputs[0]) throw new Failed(`No se construyó ${from}:\n${built.logs.map(String).join('\n')}`);
	const bytes = new Uint8Array(await built.outputs[0].arrayBuffer());
	writeFileSync(to, bytes);
	return bytes;
}

/** Builds its program for this machine with cargo, and gives where it was left. */
export function engineHere(folder: string): { system: string; file: string } {
	const system = here();
	if (!system) throw new Failed(`Esta máquina (${process.platform}-${process.arch}) no es de las que tienen motor de botzcore: ${systems.join(', ')}.`);
	const built = spawnSync('cargo', ['build', '--release', '--manifest-path', join(folder, 'engine/Cargo.toml')], { stdio: 'inherit' });
	if (built.error) throw new Failed('Para construir su programa hace falta cargo (Rust): https://rustup.rs');
	if (built.status !== 0) throw new Failed('Su programa no se construyó.');
	return { system, file: join(folder, 'engine/target/release', process.platform === 'win32' ? 'engine.exe' : 'engine') };
}

/** Leaves the plugin of a folder in its dist/, as it is published. `engines`: a folder with a program for each system (`engine-<system>`), as the release workflow builds them; without it, only this machine's. */
export async function pack(folder: string, { engines }: { engines?: string } = {}): Promise<Manifest> {
	const { files, ...said } = read(folder);
	const dist = join(folder, 'dist');
	rmSync(dist, { recursive: true, force: true });
	mkdirSync(dist, { recursive: true });
	const manifest: Manifest = { ...said, speaks };

	if (existsSync(join(folder, 'ui.ts'))) manifest.ui = sha256(await bundle(join(folder, 'ui.ts'), join(dist, 'ui.js'), 'browser'));

	// What it looks like, where it says: an SVG beside plugin.json, which botzcore shows it by.
	if (existsSync(join(folder, 'icon.svg'))) {
		copyFileSync(join(folder, 'icon.svg'), join(dist, 'icon.svg'));
		manifest.icon = sha256(readFileSync(join(folder, 'icon.svg')));
	}

	if (existsSync(join(folder, 'engine/Cargo.toml'))) {
		const programs: [string, string][] = engines
			? systems.map((system): [string, string] => [system, join(engines, `engine-${system}`)]).filter(([, file]) => existsSync(file))
			: [Object.values(engineHere(folder)) as [string, string]];
		if (!programs.length) throw new Failed(`En ${engines} no hay ningún programa: engine-<sistema>, de ${systems.join(', ')}.`);
		manifest.engine = {};
		for (const [system, file] of programs) {
			copyFileSync(file, join(dist, `engine-${system}`));
			manifest.engine[system] = sha256(readFileSync(file));
		}
	}

	if (files && Object.keys(files).length) {
		manifest.files = {};
		for (const [name, from] of Object.entries(files)) {
			const source = join(folder, from);
			// What is code is built into one module, for wherever it goes to run out on its own (a worker of Cloudflare's, say).
			const bytes = /\.(ts|js|mjs)$/.test(from) ? await bundle(source, join(dist, name), 'browser', ['cloudflare:*']) : (copyFileSync(source, join(dist, name)), readFileSync(source));
			manifest.files[name] = sha256(bytes);
		}
	}

	writeFileSync(join(dist, 'plugin.json'), `${JSON.stringify(manifest, null, '\t')}\n`);
	return manifest;
}
