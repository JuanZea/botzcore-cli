import { watch } from 'node:fs';
import { join, relative } from 'node:path';
import { pack } from './pack.ts';
import { Failed } from './said.ts';

// A plugin being made, served on this machine as it would be published: its link, pasted in a botzcore that runs on
// this same machine (Ajustes → «Plugins»), is all botzcore needs. Built again each time something of it changes;
// botzcore asks its link again within half a minute.

export async function dev(folder: string, port: number): Promise<void> {
	const dist = join(folder, 'dist');
	const build = async () => {
		try {
			const manifest = await pack(folder);
			console.log(`${new Date().toLocaleTimeString()} ${manifest.id} ${manifest.version}: listo.`);
		} catch (wrong) {
			console.error(wrong instanceof Failed ? wrong.message : wrong);
		}
	};
	await build();

	Bun.serve({
		port,
		hostname: '127.0.0.1',
		async fetch(request) {
			const name = new URL(request.url).pathname.slice(1);
			const file = Bun.file(join(dist, name));
			if (!/^[\w.-]+$/.test(name) || !(await file.exists())) return new Response(null, { status: 404 });
			return new Response(file, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
		}
	});
	console.log(`\nSirviéndolo en http://localhost:${port}\nPega ese enlace en tu botzcore local, en Ajustes → «Plugins». Ctrl+C para parar.\n`);

	let waiting: ReturnType<typeof setTimeout> | undefined;
	let building = Promise.resolve();
	watch(folder, { recursive: true }, (_, changed) => {
		const at = changed ? relative(folder, join(folder, changed.toString())) : '';
		if (/^(dist|node_modules|\.git)(\/|$)|(^|\/)target(\/|$)/.test(at)) return;
		clearTimeout(waiting);
		waiting = setTimeout(() => (building = building.then(build)), 200);
	});
	await new Promise(() => {});
}
