// PreToolUse (Bash): bloquea comandos destructivos o contra producción.
import { spawnSync } from 'node:child_process';
import { leerEntrada, bloquear, permitir, raizProyecto } from './_comun.mjs';

const comando = String(leerEntrada()?.tool_input?.command ?? '');
if (!comando) permitir();

// Carpetas que sí se pueden borrar sin pedir permiso (artefactos regenerables)
const borrablesSeguras = /^(\.\/)?((apps|packages|modules)\/[\w.-]+\/)?(node_modules|dist|build|coverage|\.turbo|\.next|playwright-report|test-results)\/?$/;

// GNU acepta abreviaturas únicas de las opciones largas (--r, --rec, ...).
const esRecursiva = (opciones) =>
  opciones.some(
    (o) =>
      (o.length >= 3 && '--recursive'.startsWith(o)) || (/^-[a-zA-Z]+$/.test(o) && /[rR]/.test(o)),
  );

function rmPeligroso(cmd) {
  // `git rm` se evalúa aparte (gitRmPeligroso); aquí solo el `rm` del sistema.
  for (const m of cmd.matchAll(/(?<!\bgit\s+)\brm\s+([^;&|]+)/g)) {
    const fichas = m[1].trim().split(/\s+/);
    if (!esRecursiva(fichas.filter((f) => f.startsWith('-')))) continue;
    const rutas = fichas.filter((f) => !f.startsWith('-'));
    // Sin rutas, las pone otro comando (xargs, tubería): no se puede comprobar, se bloquea.
    if (rutas.length === 0 || rutas.some((o) => !borrablesSeguras.test(o))) return true;
  }
  return false;
}

// `git rm -r` solo bajo modules/, apps/ o packages/ y con el árbol sin cambios sin confirmar.
const rutaGitPermitida = /^(\.\/)?(modules|apps|packages)\/\S+$/;

function arbolLimpio() {
  const r = spawnSync('git', ['status', '--porcelain'], { cwd: raizProyecto(), encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() === '';
}

function gitRmPeligroso(cmd) {
  for (const m of cmd.matchAll(/\bgit\s+rm\s+([^;&|]+)/g)) {
    const fichas = m[1].trim().split(/\s+/);
    if (!esRecursiva(fichas.filter((f) => f.startsWith('-')))) continue;
    const rutas = fichas.filter((f) => !f.startsWith('-'));
    const acotado = rutas.length > 0 && rutas.every((r) => rutaGitPermitida.test(r) && !r.split('/').includes('..'));
    if (!acotado || !arbolLimpio()) return true;
  }
  return false;
}

// Solo para git commit, echo y printf el texto entre comillas es dato, no comando.
// Si el texto cita una sustitución ($( ) o acentos graves) se analiza igualmente.
// Solo se aplica a una única sentencia: si fuera de las comillas hay `;`, `&`, `|`, saltos de
// línea o `\`, el comando se analiza entero (un borrado puede ir encadenado o en un intérprete).
function sinTextoCitado(cmd) {
  if (!/^\s*(git\s+commit|echo|printf)\b/.test(cmd)) return cmd;
  const reducido = cmd.replace(/"([^"]*)"|'([^']*)'/g, (cita, d, s) => (/\$\(|`/.test(d ?? s ?? '') ? cita : '""'));
  return /[;&|\n\\]/.test(reducido) ? cmd : reducido;
}

const reglas = [
  { si: rmPeligroso, motivo: 'rm recursivo fuera de carpetas de artefactos (node_modules, dist, .turbo, .next, coverage). Pide confirmación al responsable.' },
  { si: gitRmPeligroso, motivo: 'git rm -r solo se permite bajo modules/, apps/ o packages/ y con el árbol sin cambios sin confirmar. Pide confirmación al responsable.' },
  { si: (c) => /\b(Remove-Item|rmdir|del)\b.*(-Recurse|\/s)/i.test(c), motivo: 'Borrado recursivo en Windows. Pide confirmación al responsable.' },
  { si: (c) => /\bgit\s+push\b.*(--force|-f\b|--force-with-lease)/.test(c), motivo: 'git push forzado no está permitido.' },
  { si: (c) => /\bgit\s+push\b.*\b(main|master)\b/.test(c), motivo: 'No se empuja directo a main: abre un PR.' },
  { si: (c) => /\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f)/.test(c), motivo: 'Comando git destructivo. Pide confirmación al responsable.' },
  { si: (c) => /--no-verify\b/.test(c), motivo: 'No se saltan los hooks de git (--no-verify).' },
  { si: (c) => /\bdocker\s+(compose\s+down\s+.*-v|volume\s+(rm|prune)|system\s+prune)/.test(c), motivo: 'Borraría volúmenes de datos. Pide confirmación al responsable.' },
  { si: (c) => /\b(drop\s+(database|schema|table)|truncate\s+table)\b/i.test(c), motivo: 'SQL destructivo. Usa una migración revisada o pide confirmación.' },
  { si: (c) => /\b(kubectl|helm\s+(upgrade|install|uninstall)|tofu\s+(apply|destroy)|terraform)\b/.test(c), motivo: 'Comandos de infraestructura requieren aprobación del responsable.' },
  { si: (c) => /(curl|wget)[^|]*\|\s*(sh|bash|zsh|pwsh)/.test(c), motivo: 'No se ejecutan scripts descargados de internet.' },
  { si: (c) => /\b(prod|produccion|production)\b/i.test(c) && /(DATABASE_URL|psql|pg_dump|ssh|scp)/.test(c), motivo: 'Acceso a producción no permitido desde Claude.' },
  { si: (c) => /\bsudo\b/.test(c), motivo: 'sudo no está permitido.' },
];

const analizado = sinTextoCitado(comando);
for (const regla of reglas) {
  if (regla.si(analizado)) bloquear(`Bloqueado por bloquear-comandos: ${regla.motivo}\nComando: ${comando}`);
}
permitir();
