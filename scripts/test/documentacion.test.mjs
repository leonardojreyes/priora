import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

const documentos = [
  'README.md',
  'ARCHITECTURE.md',
  'FASE0.md',
  'docs/fase0/base-tecnica.md',
  'docs/fase0/guia-de-ejecucion.md',
  'docs/fase0/estado.md',
];

// Enlaces markdown relativos `[texto](ruta)`; se ignoran URL, anclas y correos.
const enlacesRelativos = (texto) =>
  [...texto.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)]
    .map((m) => m[1].split('#')[0])
    .filter((ruta) => ruta && !/^([a-z]+:|\/\/)/i.test(ruta));

describe('documentación del paso 0.2', () => {
  it.each(documentos)('%s existe y sus enlaces relativos resuelven', (doc) => {
    expect(existsSync(join(raiz, doc)), `${doc} no existe`).toBe(true);
    const rotos = enlacesRelativos(leer(doc)).filter(
      (ruta) => !existsSync(resolve(raiz, dirname(doc), ruta)),
    );
    expect(rotos).toEqual([]);
  });

  it('la guía de ejecución documenta los comandos del esqueleto', () => {
    const guia = leer('docs/fase0/guia-de-ejecucion.md');
    for (const cmd of [
      'pnpm bootstrap',
      'pnpm dev',
      'pnpm verificar:esqueleto',
      'pnpm keycloak:start',
      'pnpm db:migrate',
      'pnpm ram-report',
    ]) {
      expect(guia, cmd).toContain(cmd);
    }
  });

  it('el README no pide Docker como requisito', () => {
    expect(leer('README.md')).not.toMatch(/Docker Desktop/i);
  });

  it('ARCHITECTURE.md no lista Mailpit ni infra/compose para desarrollo', () => {
    const arq = leer('ARCHITECTURE.md');
    expect(arq).not.toContain('infra/{keycloak,compose}');
    expect(arq).not.toMatch(/\|\s*Mailpit/);
  });

  it('FASE0.md §0.2 registra la desviación por ADR-0020', () => {
    const fase = leer('FASE0.md');
    const seccion = fase.slice(fase.indexOf('### 0.2 '), fase.indexOf('### 0.3 '));
    expect(seccion).toContain('ADR-0020');
  });

  it('base-tecnica.md P10 no menciona Compose como práctica de desarrollo', () => {
    const base = leer('docs/fase0/base-tecnica.md');
    const p10 = base.split('\n').find((l) => l.startsWith('| P10'));
    expect(p10).not.toMatch(/Compose,/);
  });
});

describe('.claude/settings.json', () => {
  const ajustes = JSON.parse(leer('.claude/settings.json'));
  const { allow, ask, deny } = ajustes.permissions;

  it('no deja permisos de docker compose', () => {
    for (const lista of [allow, ask, deny]) {
      expect(lista.filter((p) => p.includes('docker compose'))).toEqual([]);
    }
  });

  it('permite pnpm db:* y pnpm keycloak:* sin pedir confirmación, salvo db:reset', () => {
    expect(allow).toContain('Bash(pnpm db:*)');
    expect(allow).toContain('Bash(pnpm keycloak:*)');
    expect(ask).toContain('Bash(pnpm db:reset:*)');
  });
});

describe('rutas y comandos citados (paso 0.3)', () => {
  // Rutas que se citan pero no existen en el árbol versionado: locales o de fases posteriores.
  const exclusiones = new Set([
    '.local',
    'docs/security',
    'docs/releases',
    'infra/compose',
    'infra/helm',
    'infra/tofu',
    // Capas de un módulo, citadas sin su carpeta (`modules/<modulo>/…`).
    'domain',
    'application',
    'infrastructure',
    'interface',
  ]);
  const comandosPnpmIntegrados = new Set(['install', 'add', 'exec', 'run', 'dlx', 'remove']);

  // `{a,b}` de un nivel → una ruta por alternativa.
  const expandir = (ruta) => {
    const m = ruta.match(/^(.*)\{([^{}]+)\}(.*)$/);
    return m ? m[2].split(',').flatMap((alt) => expandir(m[1] + alt + m[3])) : [ruta];
  };
  const limpiar = (ruta) => ruta.replace(/\/+$/, '').replace(/^\.\//, '');
  const pareceRuta = (t) =>
    !t.startsWith('/') &&
    !/[\s<>*]/.test(t) &&
    !t.startsWith('pnpm') &&
    (t.includes('/') || /\.(md|json|mjs|ts|yaml)$/.test(t));

  const rutasEnBackticks = (texto) =>
    [...texto.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]).filter(pareceRuta);

  // Entradas del árbol de ARCHITECTURE.md §6 (bloque de código con ├──/└──).
  const rutasDelArbol = (texto) => {
    const bloque = texto.slice(texto.indexOf('## 6.'), texto.indexOf('## 7.'));
    return [...bloque.matchAll(/^[├└]── (.+)$/gm)]
      .map((m) => m[1].split('#')[0])
      .flatMap((linea) => linea.split('·'))
      .map((t) => t.trim())
      .filter((t) => t && !t.includes('<'));
  };

  const faltantes = (rutas) =>
    [...new Set(rutas.flatMap(expandir).map(limpiar))]
      .filter((r) => !exclusiones.has(r) && !existsSync(join(raiz, r)))
      .sort();

  const scripts = Object.keys(JSON.parse(leer('package.json')).scripts);
  const comandosCitados = (texto) =>
    [...texto.matchAll(/`pnpm ([a-z][\w:.-]*)[^`]*`|^pnpm ([a-z][\w:.-]*)/gm)]
      .map((m) => m[1] ?? m[2])
      .filter((c) => !comandosPnpmIntegrados.has(c));

  it.each(['CLAUDE.md', 'ARCHITECTURE.md'])('las rutas citadas en %s existen', (doc) => {
    expect(faltantes(rutasEnBackticks(leer(doc)))).toEqual([]);
  });

  it('el árbol de carpetas de ARCHITECTURE.md coincide con el repositorio', () => {
    expect(faltantes(rutasDelArbol(leer('ARCHITECTURE.md')))).toEqual([]);
  });

  it.each(['CLAUDE.md', 'ARCHITECTURE.md'])('los comandos pnpm citados en %s existen', (doc) => {
    const inexistentes = [...new Set(comandosCitados(leer(doc)))].filter(
      (c) => !scripts.includes(c),
    );
    expect(inexistentes).toEqual([]);
  });

  it('el bloque "Comandos" de CLAUDE.md lista los comandos de uso diario', () => {
    const bloque = leer('CLAUDE.md');
    for (const cmd of [
      'bootstrap',
      'dev',
      'test',
      'lint',
      'lint:arch',
      'typecheck',
      'build',
      'verificar:esqueleto',
      'contracts:generate',
      'db:migrate',
    ]) {
      expect(bloque, cmd).toMatch(new RegExp(`^pnpm ${cmd}( |$)`, 'm'));
    }
  });

  it('el mapa de CLAUDE.md menciona los CLAUDE.md de carpeta', () => {
    expect(leer('CLAUDE.md')).toContain('apps/api/CLAUDE.md');
  });
});

describe('CLAUDE.md de contexto (paso 0.3)', () => {
  const lineas = (ruta) => leer(ruta).trimEnd().split('\n').length;

  it('el CLAUDE.md raíz no supera 150 líneas', () => {
    expect(lineas('CLAUDE.md')).toBeLessThanOrEqual(150);
  });

  it.each([
    'apps/api/CLAUDE.md',
    'apps/web/CLAUDE.md',
    'packages/workflow-engine/CLAUDE.md',
    'modules/CLAUDE.md',
  ])('%s existe y no supera 40 líneas', (ruta) => {
    expect(existsSync(join(raiz, ruta)), `${ruta} no existe`).toBe(true);
    expect(lineas(ruta)).toBeLessThanOrEqual(40);
  });
});

describe('regla de rama en los comandos (paso 0.3)', () => {
  const implement = () => leer('.claude/commands/implement.md');

  it('/implement no cambia de rama si ya se está en fase*/ o feat/', () => {
    const texto = implement();
    expect(texto).toMatch(/fase\*\//);
    expect(texto).toMatch(/feat\//);
    expect(texto).toMatch(/no cambies de rama/i);
  });

  it('/implement ya no obliga a crear la rama feat/<fase>-<slug>', () => {
    expect(implement()).not.toMatch(/Crea o cambia a la rama/);
  });

  it.each(['plan.md', 'tasks.md'])('%s no repite la regla de rama', (archivo) => {
    const texto = leer(`.claude/commands/${archivo}`);
    expect(texto).not.toMatch(/git (checkout|switch)/);
    expect(texto).not.toMatch(/cambia(r)? a la rama/i);
  });
});

describe('matriz de humo de subagentes y comandos (paso 0.3)', () => {
  const ruta = 'docs/fase0/pruebas-contexto.md';
  const nombres = (carpeta) =>
    readdirSync(join(raiz, '.claude', carpeta))
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''));
  const filas = () =>
    leer(ruta)
      .split('\n')
      .filter((l) => l.startsWith('|') && !/^\|[\s-|]+\|$/.test(l))
      .map((l) =>
        l
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim()),
      );

  it('existe y no tiene celdas vacías', () => {
    expect(existsSync(join(raiz, ruta)), `${ruta} no existe`).toBe(true);
    const vacias = filas().filter((f) => f.some((c) => c === ''));
    expect(vacias).toEqual([]);
  });

  it.each([
    ['agents', 8],
    ['commands', 10],
  ])('tiene una fila por cada archivo de .claude/%s', (carpeta, cantidad) => {
    const esperados = nombres(carpeta);
    expect(esperados).toHaveLength(cantidad);
    const primeras = filas().map((f) => f[0].replace(/`/g, '').replace(/^\//, ''));
    for (const nombre of esperados) {
      expect(primeras, `falta ${nombre}`).toContain(nombre);
    }
  });
});

describe('verificación de hooks en Windows (paso 0.3)', () => {
  const seccion = () => {
    const guia = leer('docs/fase0/guia-de-ejecucion.md');
    const inicio = guia.indexOf('## Verificar los hooks');
    if (inicio === -1) return '';
    const resto = guia.slice(inicio + 1);
    const fin = resto.search(/\n## /);
    return fin === -1 ? resto : resto.slice(0, fin);
  };

  it('la guía tiene la sección "Verificar los hooks"', () => {
    expect(seccion(), 'falta la sección').not.toBe('');
  });

  it('la sección da el comando de pruebas automáticas de los hooks', () => {
    expect(seccion()).toContain(
      'pnpm --filter @priora/scripts exec vitest run test/hooks.test.mjs',
    );
  });

  it('la sección trae una lista manual para Windows con al menos un paso por hook', () => {
    const texto = seccion();
    const pasos = texto.split('\n').filter((l) => l.startsWith('- [ ]'));
    expect(pasos.length).toBeGreaterThanOrEqual(4);
    expect(texto).toMatch(/Windows/);
    for (const hook of [
      'proteger-archivos',
      'bloquear-comandos',
      'formatear-y-validar',
      'verificar-al-terminar',
    ]) {
      expect(texto, hook).toContain(hook);
    }
  });
});
