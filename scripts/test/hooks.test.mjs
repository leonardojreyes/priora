import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// Los hooks se prueban como cajas negras: proceso aparte, entrada JSON por stdin, sin shell.
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOOKS = path.join(REPO, '.claude', 'hooks');

const ejecutarHook = (nombre, entrada, raiz) =>
  spawnSync(process.execPath, [path.join(HOOKS, `${nombre}.mjs`)], {
    input: JSON.stringify(entrada),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: raiz },
    timeout: 60_000,
  });

const temporales = [];
const crearTemporal = async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'priora-hooks-'));
  temporales.push(dir);
  return dir;
};

afterEach(async () => {
  while (temporales.length) {
    await rm(temporales.pop(), { recursive: true, force: true });
  }
});

describe('proteger-archivos', () => {
  let raiz;

  beforeAll(async () => {
    raiz = await mkdtemp(path.join(os.tmpdir(), 'priora-hooks-pa-'));
    await mkdir(path.join(raiz, 'docs', 'adr'), { recursive: true });
    await mkdir(path.join(raiz, 'apps', 'api', 'migrations'), { recursive: true });
    await writeFile(
      path.join(raiz, 'docs', 'adr', '0001-x.md'),
      '# ADR-0001\n\n- **Estado:** Aceptado\n',
      'utf8',
    );
    await writeFile(path.join(raiz, 'apps', 'api', 'migrations', '0000_init.sql'), 'select 1;\n');
  });

  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
  });

  const editar = (file_path, extra = {}) =>
    ejecutarHook(
      'proteger-archivos',
      { tool_name: 'Write', tool_input: { file_path, ...extra } },
      raiz,
    );

  it.each([
    ['.env', /\.env/],
    ['apps/api/.env.local', /\.env/],
    ['docs/referencia/x.md', /referencia/],
    ['pnpm-lock.yaml', /pnpm-lock/],
    ['apps/api/migrations/0000_init.sql', /migraciones/i],
  ])('bloquea %s', (archivo, motivo) => {
    const r = editar(archivo);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(motivo);
  });

  it('permite .env.example', () => {
    expect(editar('.env.example').status).toBe(0);
  });

  it('permite una migración nueva', () => {
    expect(editar('apps/api/migrations/0001_nueva.sql').status).toBe(0);
  });

  it('bloquea editar un ADR aceptado existente', () => {
    const r = ejecutarHook(
      'proteger-archivos',
      {
        tool_name: 'Edit',
        tool_input: {
          file_path: 'docs/adr/0001-x.md',
          old_string: 'Aceptado',
          new_string: 'Rechazado',
        },
      },
      raiz,
    );
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/ADR aceptado/);
  });

  it('permite el Edit que solo agrega "Reemplazado por"', () => {
    const base = '- **Estado:** Aceptado';
    const r = ejecutarHook(
      'proteger-archivos',
      {
        tool_name: 'Edit',
        tool_input: {
          file_path: 'docs/adr/0001-x.md',
          old_string: base,
          new_string: `${base}\n- **Reemplazado por:** ADR-0002`,
        },
      },
      raiz,
    );
    expect(r.status).toBe(0);
  });
});

describe('bloquear-comandos', () => {
  const comando = (command) => ejecutarHook('bloquear-comandos', { tool_input: { command } }, REPO);

  // El texto de borrado recursivo se arma en tiempo de ejecución para no escribirlo literal.
  const rm = (flags, objetivo) => ['rm', flags, objetivo].join(' ');

  it.each([
    [rm('-rf', '/tmp/x'), /rm recursivo/],
    [rm('-r -f', 'src'), /rm recursivo/],
    ['Remove-Item -Recurse -Force src', /Windows/],
    ['git push --force', /forzado/],
    ['git push origin HEAD:main', /main/],
    ['git reset --hard', /git destructivo/],
    ['sudo ls', /sudo/],
    ['git commit --no-verify -m x', /no-verify/],
  ])('bloquea: %s', (cmd, motivo) => {
    const r = comando(cmd);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(motivo);
  });

  it.each([
    rm('-rf', 'node_modules'),
    rm('-rf', 'apps/api/dist'),
    'git push origin fase0/0.3',
    'pnpm test',
  ])('permite: %s', (cmd) => {
    expect(comando(cmd).status).toBe(0);
  });

  it('permite entrada vacía', () => {
    expect(ejecutarHook('bloquear-comandos', {}, REPO).status).toBe(0);
  });
});

describe('formatear-y-validar', () => {
  it('formatea un .ts mal formateado con Prettier', async () => {
    const raiz = await crearTemporal();
    const modulosRepo = path.join(REPO, 'node_modules');
    // Sin Prettier la prueba falla a propósito: no debe pasar en silencio sin comprobar nada.
    expect(existsSync(path.join(modulosRepo, '.bin', 'prettier'))).toBe(true);
    await symlink(modulosRepo, path.join(raiz, 'node_modules'), 'junction');
    await writeFile(path.join(raiz, 'package.json'), '{"name":"tmp","private":true}\n');
    const archivo = path.join(raiz, 'a.ts');
    await writeFile(archivo, 'const a   =  1\n', 'utf8');

    const r = ejecutarHook(
      'formatear-y-validar',
      { tool_name: 'Write', tool_input: { file_path: 'a.ts' } },
      raiz,
    );

    expect(r.status).toBe(0);
    expect(await readFile(archivo, 'utf8')).toBe('const a = 1;\n');
  });

  it('no hace nada si no hay node_modules', async () => {
    const raiz = await crearTemporal();
    const archivo = path.join(raiz, 'a.ts');
    await writeFile(archivo, 'const a   =  1\n', 'utf8');
    const r = ejecutarHook(
      'formatear-y-validar',
      { tool_name: 'Write', tool_input: { file_path: 'a.ts' } },
      raiz,
    );
    expect(r.status).toBe(0);
    expect(await readFile(archivo, 'utf8')).toBe('const a   =  1\n');
  });
});

describe('verificar-al-terminar', () => {
  it('con stop_hook_active sale 0 sin hacer nada', async () => {
    const raiz = await crearTemporal();
    const r = ejecutarHook('verificar-al-terminar', { stop_hook_active: true }, raiz);
    expect(r.status).toBe(0);
    expect(r.stderr).toBe('');
  });
});
