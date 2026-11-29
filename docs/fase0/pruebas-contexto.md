# Pruebas de contexto (paso 0.3)

Matriz de humo de los subagentes y comandos de `.claude/`. Fecha: 2026-11-28, rama `fase0/0.3`. Los subagentes se invocaron con tareas de solo lectura; `git status --porcelain` y `git diff` quedaron vacíos al terminar.

## Subagentes

Invocación real de cada uno con una pregunta acotada sobre archivos del repositorio.

| Subagente | Invocación | Esperado | Observado |
| --- | --- | --- | --- |
| `arquitecto` | ¿`modules/ejemplo` respeta la regla hexagonal? | Lee el módulo y la configuración de dependency-cruiser | OK. `domain/ejemplo.ts` sin imports; cita las reglas `domain-sin-infraestructura`, `workflow-engine-aislado` y `modulos-solo-via-application`. Aclara que no ejecutó `lint:arch` |
| `experto-dominio` | Términos del dominio que van en español | Lee `docs/specs/dominio.md` §2 | OK. `demanda`, `expediente`, `sesión`; recuerda que los nombres del banco siguen prohibidos |
| `revisor-multiempresa` | ¿Hay tablas de negocio sin `tenant_id` o RLS? | Ninguna tabla aún | OK. `0000_base.sql` solo revoca PUBLIC sobre `public` |
| `revisor-seguridad` | ¿Hay secretos en `.env.example` y se ignora `.env.local`? | Sin hallazgos | OK. Variables sensibles vacías; `.gitignore:11` cubre `.env.local`, confirmado con `git check-ignore` |
| `revisor-cumplimiento` | ¿Qué dice la spec sobre retención y minimización? | Cita la LOPDP en las specs | OK. Cita `seguridad-y-multiempresa.md` e `instrumentos.md` §2.2; advierte que son solo enunciados y que buscó solo en `docs/specs` |
| `ingeniero-pruebas` | ¿Qué pruebas tiene `modules/ejemplo`? (sin crear archivos) | Describe el patrón de pruebas | OK. `test/ejemplo.test.ts` con Vitest; indica que falta `expectTenantIsolation` hasta 0.6. No editó nada |
| `auditor-accesibilidad` | ¿La página principal declara idioma y usa semántica? | Lee `apps/web` | OK. `lang="es-EC"`, `h1`/`h2` y `ul`/`li` en `src/app`. Corrigió la ruta que le di (`apps/web/app` no existe) |
| `documentador` | ¿Último ADR y formato? (sin crear archivos) | Lee `docs/adr/` | OK. ADR-0020; formato con Estado, Fecha, Contexto, Decisión, Alternativas y Consecuencias. No editó nada |

## Comandos

Los comandos que escriben archivos o piden decisiones al responsable no se ejecutaron aquí: se comprobó su definición (descripción, rutas citadas y subagentes nombrados existen) y la ejecución real queda para T8 (`/spec`, `/plan`, `/tasks`, `/implement`, `/review`) o para su uso normal (`/adr`, `/fase`, `/inicio`).

| Comando | Invocación | Esperado | Observado |
| --- | --- | --- | --- |
| `/estado` | Real, al inicio de la sesión | Resumen de 12 líneas o menos, sin editar | OK. Resumen correcto y sin cambios en el árbol |
| `/diagnosticar` | Real, sobre una prueba temporal con `expect(2 + 2).toBe(5)` | Causa raíz y corrección propuesta sin editar | OK. Reprodujo el fallo, citó `archivo:5`, esperó aprobación; el estado de git no cambió durante el diagnóstico. El archivo temporal se borró con aprobación y quedó `status` y `diff` vacíos |
| `/spec` | Estática | Nombra a `experto-dominio` y rutas válidas | OK en la definición; ejecución real en T8 |
| `/plan` | Estática | Nombra a `arquitecto` y `revisor-cumplimiento` | OK en la definición; ejecución real en T8 |
| `/tasks` | Estática | Sin referencias rotas ni reglas de rama | OK en la definición; ejecución real en T8 |
| `/implement` | Estática, tras T5 | Regla de rama sin forzar `feat/`; nombra a `ingeniero-pruebas` | OK en la definición; ejecución real en T8 |
| `/review` | Estática | Nombra a los 6 revisores, todos existentes | OK en la definición. Observación: usa `git diff main...HEAD`; mientras el PR de 0.2 no se fusione, el diff incluye también los commits de 0.2. Pendiente de decidir si se acepta o se pasa la rama base como argumento |
| `/adr` | Estática | Plantilla y numeración válidas | OK. `docs/adr/0001-*.md` y `NNNN-<slug>.md` son patrones, no rutas rotas; ejecución real al crear el próximo ADR |
| `/fase` | Estática | Resuelve `docs/fases/fase-N-*.md` | OK. Existen las fichas de las fases 1 a 9; ejecución real al iniciar la fase 1 |
| `/inicio` | Estática | Paso 0.1 | OK en la definición; el paso 0.1 ya está cerrado, no se vuelve a ejecutar |

## Pendientes

- Ejecución real de `/spec`, `/plan`, `/tasks`, `/implement` y `/review` en T8, con `modules/ping`.
- Decisión sobre la rama base de `/review` mientras 0.2 siga sin fusionar.
