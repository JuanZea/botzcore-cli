import { afterAll, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { made } from '../src/new.ts';
import { pack } from '../src/pack.ts';
import { Failed, isFileName, read, speaks } from '../src/said.ts';

const at = mkdtempSync(join(tmpdir(), 'botzcore-cli-'));
afterAll(() => rmSync(at, { recursive: true, force: true }));
const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

test('a new plugin is a folder ready to be its repository', () => {
	const folder = made(at, 'sound', false);
	for (const file of ['plugin.json', 'ui.ts', 'package.json', 'tsconfig.json', '.gitignore', '.github/workflows/release.yml']) expect(existsSync(join(folder, file))).toBe(true);
	expect(read(folder)).toMatchObject({ id: 'sound', name: 'Sound', version: '0.1.0' });
	expect(() => made(at, 'sound', false)).toThrow(Failed);
	expect(() => made(at, 'No', false)).toThrow(Failed);
});

test('packed, it is flat, and its plugin.json tells each of its parts apart', async () => {
	const folder = join(at, 'sound');
	writeFileSync(join(folder, 'house.ts'), 'export default { fetch: () => new Response("hola") };');
	const said = JSON.parse(readFileSync(join(folder, 'plugin.json'), 'utf8'));
	writeFileSync(join(folder, 'plugin.json'), JSON.stringify({ ...said, apps: ['osz'], files: { 'house.mjs': 'house.ts' } }));
	const manifest = await pack(folder);
	const dist = join(folder, 'dist');
	expect(JSON.parse(readFileSync(join(dist, 'plugin.json'), 'utf8'))).toEqual(manifest);
	expect(manifest).toMatchObject({ id: 'sound', speaks, apps: ['osz'] });
	expect(manifest.ui).toBe(sha256(join(dist, 'ui.js')));
	expect(manifest.files).toEqual({ 'house.mjs': sha256(join(dist, 'house.mjs')) });
	expect(manifest).not.toHaveProperty('signature');
});

test('what is wrong with a plugin.json is said all at once', () => {
	const folder = join(at, 'wrong');
	made(at, 'wrong', false);
	writeFileSync(join(folder, 'plugin.json'), JSON.stringify({ id: 'Wrong', name: 'W', description: '', version: '1', files: { 'ui.js': 'nada.ts' } }));
	try {
		read(folder);
		throw new Error('it was read');
	} catch (wrong) {
		expect(wrong).toBeInstanceOf(Failed);
		const said = (wrong as Error).message;
		for (const field of ['«id»', '«description»', '«version»', '«ui.js»', '«nada.ts»']) expect(said).toContain(field);
	}
});

test('a file it hands out is never called as one of its own parts', () => {
	for (const name of ['house.mjs', 'a_b-1.json']) expect(isFileName(name)).toBe(true);
	for (const name of ['plugin.json', 'ui.js', 'engine-linux-x64', '../x', 'a/b', '']) expect(isFileName(name)).toBe(false);
});
