# @botzcore/cli

La línea de órdenes de botzcore. Por ahora, para hacer plugins: `botzcore plugin …`.

## Qué es un plugin

Algo que le añade a botzcore sin ser parte de él, en un repositorio propio. Tiene una parte de página (`ui.ts`),
una de máquina (`engine/`, un programa en Rust que el motor de la persona arranca a su lado) o las dos.

**Un plugin es un enlace**: una dirección pública donde está su compilado. botzcore lee de ahí, cada vez, lo que
haya: no se fija a una versión. Encender un plugin es confiar en quien lo hizo, y nada va firmado. Lo único que se
comprueba es que cada parte sea la que dice su `plugin.json`, para no mezclar partes de dos versiones.

## Lo publicado

Una carpeta plana (los assets de un release no tienen subcarpetas):

| Archivo | Qué es |
|---|---|
| `plugin.json` | `id`, `name`, `description`, `version`, `speaks` (el contrato), `apps` si es solo para algunas apps, y el SHA-256 de cada parte: `ui`, `icon`, `engine` (por sistema) y `files` |
| `ui.js` | Su parte de página |
| `icon.svg` | Su icono, si tiene un `icon.svg` junto a su `plugin.json`: botzcore lo enseña junto a su nombre y junto a cada almacén que pone (hasta 64 KB) |
| `engine-<sistema>` | Su programa, para `linux-x64`, `darwin-arm64`, `darwin-x64` y `win32-x64` |
| `<nombre>` | Cada archivo que reparte (`files` en su `plugin.json`) |

## Órdenes

| Orden | Qué hace |
|---|---|
| `botzcore plugin new <id> [--engine]` | Crea la carpeta de un plugin, lista para ser su repositorio, con el workflow que lo publica |
| `botzcore plugin check` | Comprueba `plugin.json`, los tipos, y que `ui.ts` se construye |
| `botzcore plugin pack [--engines <carpeta>]` | Lo deja en `dist/` como se publica. Sin `--engines`, con el programa de esta máquina (`cargo build`) |
| `botzcore plugin dev [--port <n>]` | Lo sirve en `http://localhost:4747` y lo reconstruye al cambiar algo: ese enlace se pega en el botzcore local, en Ajustes → «Plugins» |

## Publicar

Con el workflow que trae: sube `version` en `plugin.json` y empuja el tag `v<versión>`. GitHub compila su programa
para cada sistema, lo empaqueta y lo deja en el release de ese tag. Su enlace para botzcore es el del repositorio
(`https://github.com/<dueño>/<repo>`), que lleva a su último release.

Fuera de GitHub: `botzcore plugin pack --engines <carpeta>` y subir `dist/` a cualquier dirección pública.

## El kit

Los tipos de lo que botzcore le da a la parte de página: `import type { Kit, Parts } from '@botzcore/cli/kit'`.
`kit/ui.ts` es el contrato, escrito igual en botzcore (`app/src/ui/plugins/kit.ts`); si cambia lo que un plugin ya
usa, sube `speaks`. El de la parte de máquina va copiado en cada plugin, en `engine/kit`.

## Desarrollo

`bun test` y `bun run check`. Para probar el CLI antes de publicarlo, un plugin lo toma de esta carpeta con
`BOTZCORE_CLI_FROM=file:<ruta>` al crearlo.
