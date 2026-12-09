import { check } from './check.ts';
import { dev } from './dev.ts';
import { made } from './new.ts';
import { pack } from './pack.ts';
import { Failed } from './said.ts';

const help = `botzcore: para hacer plugins de botzcore.

  botzcore plugin new <id> [--engine]   Crea la carpeta de un plugin nuevo, lista para ser su repositorio
  botzcore plugin check                 Comprueba el plugin de esta carpeta
  botzcore plugin pack [--engines <c>]  Lo deja en dist/ tal como se publica
  botzcore plugin dev [--port <n>]      Lo sirve en esta máquina para probarlo en botzcore local

Publicarlo es dejar dist/ en una dirección pública: con el workflow que trae, al empujar un tag v*,
GitHub lo deja en un release, y su enlace es https://github.com/<dueño>/<repo>.`;

/** The value after a flag, where it was given. */
const flag = (args: string[], name: string) => {
	const at = args.indexOf(name);
	return at === -1 ? undefined : args[at + 1];
};

export async function run(args: string[], at = process.cwd()): Promise<number> {
	const [what, verb, ...rest] = args;
	try {
		if (what !== 'plugin' || !verb || verb === 'help' || args.includes('--help')) {
			console.log(help);
			return what === 'plugin' || !what || args.includes('--help') ? 0 : 1;
		}
		if (verb === 'new') {
			const id = rest.find((one) => !one.startsWith('--'));
			if (!id) throw new Failed('Dile cómo se llama: botzcore plugin new <id>');
			const folder = made(at, id, rest.includes('--engine'));
			console.log(`Hecho, en ${folder}. Ahí: bun install, y botzcore plugin dev para probarlo.`);
			return 0;
		}
		if (verb === 'check') {
			const said = await check(at);
			console.log(`${said.id} ${said.version}: bien.`);
			return 0;
		}
		if (verb === 'pack') {
			const manifest = await pack(at, { engines: flag(rest, '--engines') });
			console.log(`${manifest.id} ${manifest.version}, en dist/: plugin.json${manifest.ui ? ', ui.js' : ''}${manifest.icon ? ', icon.svg' : ''}${manifest.engine ? `, programa para ${Object.keys(manifest.engine).join(', ')}` : ''}${manifest.files ? `, ${Object.keys(manifest.files).join(', ')}` : ''}.`);
			return 0;
		}
		if (verb === 'dev') {
			await dev(at, Number(flag(rest, '--port') ?? 4747));
			return 0;
		}
		console.error(`No conozco «${verb}».\n\n${help}`);
		return 1;
	} catch (wrong) {
		if (wrong instanceof Failed) {
			console.error(wrong.message);
			return 1;
		}
		throw wrong;
	}
}
