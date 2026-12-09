import { cpSync, existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Failed, isId } from './said.ts';

// A new plugin: a folder that is ready to be its own repository, with what botzcore needs of it and a workflow that
// publishes it on a tag. With a part for a machine (`--engine`), a crate of Rust that speaks with the engine.

const templates = join(import.meta.dir, '../templates');

/** Where the CLI is to be had from, for the plugin's package.json: npm once it is there, this folder until then. */
const cli = () => {
	const own = JSON.parse(readFileSync(join(import.meta.dir, '../package.json'), 'utf8')) as { version: string };
	return process.env.BOTZCORE_CLI_FROM ?? `^${own.version}`;
};

/** Writes what the templates say, with the plugin's own words in place, in every file under a folder. */
function fill(folder: string, words: Record<string, string>) {
	for (const name of readdirSync(folder)) {
		const at = join(folder, name);
		if (statSync(at).isDirectory()) fill(at, words);
		else writeFileSync(at, Object.entries(words).reduce((text, [word, said]) => text.replaceAll(word, said), readFileSync(at, 'utf8')));
	}
}

export function made(at: string, id: string, engine: boolean): string {
	if (!isId(id)) throw new Failed('El id tiene que ser una palabra corta en minúsculas: letras, cifras y guiones, empezando por una letra.');
	const folder = resolve(at, id);
	if (existsSync(folder)) throw new Failed(`Ya hay algo en ${folder}.`);
	cpSync(join(templates, 'plugin'), folder, { recursive: true });
	// npm leaves no .gitignore in what it publishes, so it goes without its dot.
	renameSync(join(folder, 'gitignore'), join(folder, '.gitignore'));
	if (engine) cpSync(join(templates, 'engine'), join(folder, 'engine'), { recursive: true });
	fill(folder, { __ID__: id, __NAME__: id[0]!.toUpperCase() + id.slice(1).replaceAll('-', ' '), __CLI__: cli() });
	return folder;
}
