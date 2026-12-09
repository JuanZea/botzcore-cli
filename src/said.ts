import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A plugin as its maker writes it (plugin.json, in its folder), and as it is published (dist/plugin.json), which is
// what botzcore reads at its link (botzcore, cloud/plugins.ts): written the same there.

/** What went wrong, in words for whoever runs the command: said, and nothing more. */
export class Failed extends Error {}

/** As its maker writes it. `files`: what it hands out to anyone, each by the name it is published as and the file it is made from. */
export type Said = { id: string; name: string; description: string; version: string; apps?: string[]; files?: Record<string, string> };

/** As it is published: what it is, and what tells each of its parts apart (their SHA-256, in hex). */
export type Manifest = Omit<Said, 'files'> & { speaks: number; ui?: string; icon?: string; engine?: Record<string, string>; files?: Record<string, string> };

/** The systems an engine of botzcore runs on, as a program for each is named: `engine-<system>`. */
export const systems = ['linux-x64', 'darwin-arm64', 'darwin-x64', 'win32-x64'] as const;

/** This machine's, where it is one of them. */
export const here = (): string | undefined => {
	const name = `${process.platform}-${process.arch}`;
	return (systems as readonly string[]).includes(name) ? name : undefined;
};

export const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9-]{1,30}$/.test(value);

/** What a file it hands out may be called: none of the names its own parts have where it is published. */
export const isFileName = (name: string) => /^[\w.-]{1,80}$/.test(name) && name !== 'plugin.json' && name !== 'ui.js' && name !== 'icon.svg' && !name.startsWith('engine-');

const semver = /^\d+\.\d+\.\d+(-[\w.]+)?$/;

/** The contract this CLI's kit speaks, as kit/ui.ts says it: read, not brought in, for it is written for a page. */
export const speaks = Number(/^export const speaks = (\d+);$/m.exec(readFileSync(join(import.meta.dir, '../kit/ui.ts'), 'utf8'))?.[1]);

/** Reads the plugin of a folder, and says what is wrong with it, all at once. */
export function read(folder: string): Said {
	const told = join(folder, 'plugin.json');
	if (!existsSync(told)) throw new Failed('Aquí no hay ningún plugin: falta plugin.json. Para empezar uno, botzcore plugin new <id>.');
	let said: Said;
	try {
		said = JSON.parse(readFileSync(told, 'utf8'));
	} catch {
		throw new Failed('plugin.json no es JSON válido.');
	}
	const wrong: string[] = [];
	if (!isId(said.id)) wrong.push('«id» tiene que ser una palabra corta en minúsculas: letras, cifras y guiones, empezando por una letra (2 a 31).');
	for (const field of ['name', 'description'] as const) if (typeof said[field] !== 'string' || !said[field].trim()) wrong.push(`Falta «${field}».`);
	if (typeof said.version !== 'string' || !semver.test(said.version)) wrong.push('«version» tiene que ser como 1.2.3.');
	if (said.apps !== undefined && !(Array.isArray(said.apps) && said.apps.every((app) => typeof app === 'string'))) wrong.push('«apps» tiene que ser una lista de nombres de apps, como ["osz"].');
	if (said.files !== undefined) {
		if (typeof said.files !== 'object' || said.files === null || Array.isArray(said.files)) wrong.push('«files» tiene que ser un objeto: { "nombre-publicado": "archivo" }.');
		else
			for (const [name, from] of Object.entries(said.files)) {
				if (!isFileName(name)) wrong.push(`«${name}» no vale como nombre de archivo: ni plugin.json, ni ui.js, ni icon.svg, ni empezar por engine-.`);
				if (typeof from !== 'string' || !existsSync(join(folder, from))) wrong.push(`El archivo de «${name}», «${from}», no está.`);
			}
	}
	const icon = join(folder, 'icon.svg');
	if (existsSync(icon)) {
		const drawn = readFileSync(icon, 'utf8');
		if (drawn.length > 64 * 1024) wrong.push('icon.svg pesa más de 64 KB: un icono cabe en mucho menos.');
		if (!/<svg[\s>]/.test(drawn)) wrong.push('icon.svg no es un SVG.');
	}
	if (!existsSync(join(folder, 'ui.ts')) && !existsSync(join(folder, 'engine/Cargo.toml'))) wrong.push('No tiene ni parte de página (ui.ts) ni de máquina (engine/): no haría nada.');
	if (wrong.length) throw new Failed(`plugin.json:\n${wrong.map((one) => `  - ${one}`).join('\n')}`);
	return said;
}
