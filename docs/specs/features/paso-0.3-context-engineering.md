# Paso 0.3 · Context engineering verificado

**Fuente:** `FASE0.md` §0.3. **Rama:** `fase0/0.3`. **ADR aplicables:** 0001 (hexagonal, límites), 0013 (CI, matriz de sistemas operativos), 0019 (pruebas), 0020 (desarrollo nativo).
**Objetivo:** que Claude trabaje con poco contexto y sin correcciones manuales.
**Criterio de salida:** (1) `CLAUDE.md` raíz ≤ 150 líneas y `CLAUDE.md` en `apps/api`, `apps/web`, `packages/workflow-engine` y `modules/` (≤ 40 líneas cada uno); (2) `ARCHITECTURE.md` coincide con el esqueleto real; (3) los hooks pasan sus pruebas automáticas en macOS y tienen verificación documentada en Windows; (4) los 8 subagentes y los 10 comandos de `.claude/` probados, con `/diagnosticar` sin editar nada; (5) `/spec` → `/plan` → `/tasks` → `/implement` → `/review` genera `modules/ping` con su prueba sin correcciones del responsable, y luego se borra en el mismo PR.

**Nota:** no hubo `/spec` previa para este paso; este documento resume el alcance de `FASE0.md` y añade el plan.

## Plan técnico

### 0. Estado de partida (leído, no supuesto)
- `CLAUDE.md` raíz: 77 líneas. `ARCHITECTURE.md`: 122 líneas, ya corregido para desarrollo nativo en 0.2/T15. No existe ningún `CLAUDE.md` por carpeta.
- 4 hooks + `_comun.mjs` en `.claude/hooks/` (Node estándar, sin bash), registrados en `.claude/settings.json`. **No tienen pruebas automáticas.**
- 10 comandos y 8 subagentes en `.claude/`.
- Ya existe una cola `ping` en `apps/worker` (`PING_QUEUE`) y un `modules/ejemplo`. El módulo `ping` de este paso es otra cosa; ver riesgo R4.

### 1. Hallazgos de una sonda de solo lectura sobre los hooks (macOS)
Se alimentaron los hooks con JSON de entrada simulado (script en el scratchpad, sin tocar el repo):

| Caso | Resultado | Valoración |
| --- | --- | --- |
| Escribir `.env` y `apps/api/.env.local` | bloqueado (2) | correcto |
| Escribir `.env.example` | permitido (0) | correcto |
| Escribir en `docs/referencia/` | bloqueado (2) | correcto |
| `rm -rf /tmp/x`, `rm -r -f src`, `Remove-Item -Recurse` | bloqueado | correcto |
| `rm -rf node_modules` | permitido | correcto (carpeta regenerable) |
| `git push origin HEAD:main` | bloqueado | correcto |
| **`rm --recursive --force src`** | **permitido (0)** | **hueco:** las opciones largas evaden la regla |
| **`git commit -m "docs: explain rm -rf rule"`** | **bloqueado (2)** | **falso positivo:** la regla lee el texto del mensaje |
| `git rm -r modules/ping` | bloqueado (regla `rm -r`) | **falso positivo que afecta al borrado de `ping`** (R3) |

Además, durante esta sesión el propio hook bloqueó un comando de prueba que solo mencionaba `rm -rf` dentro de un texto: confirma el falso positivo.

### 2. Archivos a crear o cambiar

**Documentación de contexto**
- `apps/api/CLAUDE.md`, `apps/web/CLAUDE.md`, `packages/workflow-engine/CLAUDE.md`, `modules/CLAUDE.md` (≤ 40 líneas cada uno): qué hay, convenciones, cómo probar. Se redactan leyendo el código real de cada carpeta, no la arquitectura teórica. Contenido previsto:
  - `apps/api`: CJS con `@Inject` explícito (sin metadatos de decoradores), `/health`, prefijo `api/v1`, OpenAPI generado (`pnpm contracts:generate`/`contracts:check`), solo `DATABASE_URL_APP`/`API_PORT`.
  - `apps/web`: next-intl `es-EC`, textos en `messages/es-EC.json`, sin nombres de la plantilla bancaria, `WEB_PORT`.
  - `packages/workflow-engine`: TS puro, sin imports de `apps/` ni `modules/`, cobertura ≥ 90 %.
  - `modules/`: cuatro capas, `domain` sin infraestructura, un módulo usa a otro solo por su `application` pública, `expectTenantIsolation` desde 0.6.
- `CLAUDE.md` raíz: revisión (queda ≤ 150 líneas); quitar lo que ya esté en los de carpeta y sincronizar el bloque "Comandos" con `package.json` real (hoy dice "se completan en el paso 0.2").
- `ARCHITECTURE.md`: auditoría contra el árbol real (workspaces, scripts, `infra/`, `.local/`); cambios solo donde difiera.

**Hooks y pruebas**
- `scripts/test/hooks.test.mjs` (nuevo, Vitest): lanza cada hook con `spawnSync('node', [...])`, `CLAUDE_PROJECT_DIR` y JSON por stdin, y comprueba el código de salida. Corre igual en macOS y Windows. Casos: los de la tabla de §1 más `formatear-y-validar` (un `.ts` mal formateado en un directorio de `mkdtemp` bajo `os.tmpdir()`, con `CLAUDE_PROJECT_DIR` apuntando allí y la configuración de Prettier copiada, queda formateado; nunca se escribe en el repo) y `verificar-al-terminar` solo en la rama `stop_hook_active: true` (permite); los demás casos de ese hook usan un repositorio temporal para no lanzar `pnpm test` completo ni caer en recursión. Se usa `spawnSync('node', …)` sin `shell`, y los archivos de prueba se escriben con LF.
- `.claude/hooks/bloquear-comandos.mjs`: (a) reconocer `--recursive`/`--force`; (b) permitir `git rm` solo bajo `modules/`, `apps/` o `packages/` y con el árbol sin cambios sin confirmar (excepción acotada, no global; el borrado recursivo con `rm` sigue bloqueado y se usa `git rm -r`); (c) ignorar el texto entre comillas **solo** cuando el comando raíz es `git commit`, `echo` o `printf`; para `bash|sh|pwsh -c` y `$(...)` se analiza su contenido. Casos negativos obligatorios en las pruebas: `bash -c` con un borrado recursivo, `sh -c` con comillas simples y `$(...)` con un borrado recursivo. Cada cambio entra con su caso de prueba escrito antes.
- `docs/fase0/guia-de-ejecucion.md`: sección "Verificar los hooks" (comando de pruebas y lista manual para Windows).

**Comandos y subagentes**
- `.claude/commands/implement.md`: hoy dice "crea o cambia a la rama `feat/<fase>-<slug>`", lo que contradice la regla del `CLAUDE.md` raíz (rama por paso) y mandaría el módulo `ping` fuera de `fase0/0.3`. Cambiar a "si ya estás en una rama `fase*/` o `feat/`, no cambies de rama".
- `docs/fase0/pruebas-contexto.md` (nuevo, breve): matriz de humo con una invocación por subagente y por comando, resultado esperado y resultado observado.

**Módulo `ping`** (creado y luego borrado en el mismo PR)
- `modules/ping/{domain,application,infrastructure,interface}` replicando la estructura de `modules/ejemplo` (`package.json`, `tsconfig.json`, script `test`, workspace recogido por pnpm) para que `pnpm test` y `turbo` ejecuten su prueba; `interface` debe importar `application` para que `lint:arch` ejercite una dependencia válida. Sin tablas ni endpoint: no entra en juego RLS, migraciones ni la deriva de OpenAPI. La spec de `ping` declara por escrito que `expectTenantIsolation` no aplica (sin datos de negocio), para que `revisor-multiempresa` no lo marque. Al borrarlo se ejecuta `pnpm install` y se comprueba que `pnpm-lock.yaml` queda coherente y `pnpm lint:arch` en verde. Se genera exclusivamente con el flujo `/spec` → `/review`; el responsable no corrige nada.
- Su spec vive en `docs/specs/features/paso-0.3-ping.md`; se borra con el módulo y queda registrada en el reporte.

### 3. Entidades, migraciones, contratos, motor y plantillas
Ninguno. No hay tablas nuevas, ni cambios de API, ni de `packages/workflow-engine`, ni de esquemas de plantilla. `expectTenantIsolation` no aplica (no hay datos de negocio; llega en 0.6).

### 4. Estrategia de pruebas
- **Unidad/automática:** `hooks.test.mjs` (≈ 15 casos); ampliar `documentacion.test.mjs` con: existencia de los 4 `CLAUDE.md` de carpeta, límites de 150/40 líneas, y que las rutas y comandos citados en `ARCHITECTURE.md` y `CLAUDE.md` existan en el árbol y en `package.json`, con lista de exclusión explícita para rutas futuras o locales (`.local/`, `modules/<modulo>`, módulos de fases posteriores).
- **Arquitectura:** `pnpm lint:arch` en verde con `modules/ping` presente (con su importación `interface` → `application`) y luego sin él; la prueba de `ping` en verde antes de borrarlo.
- **Verificación con agentes (no automatizable):** matriz de humo de subagentes y comandos; `/diagnosticar` con error provocado (falla temporal de una prueba, creada y revertida por el responsable o por un paso explícito) y comprobación de que `git status --porcelain` (incluye archivos sin seguimiento) y `git diff` son idénticos antes y después.
- **Windows:** ver R1.
- **e2e:** no aplica (sin interfaz nueva).

### 5. Riesgos
- **R1. Windows no se puede probar desde este equipo.** Las pruebas de hooks son multiplataforma, pero la ejecución real en Windows requiere una máquina o el CI. Mitigación: se entrega la prueba y la lista manual; el criterio de salida (3) exige verificación en Windows; si no se ejecuta, queda como **excepción explícita aprobada por el responsable** y "pendiente de Windows" en `estado.md`, salvo que él la ejecute o 0.4 añada la matriz (ADR-0013). Riesgos concretos a vigilar: `shell: true` en `spawnSync` con rutas con espacios, separadores `\` en `file_path` (ya normalizados por `relativa`), y `$CLAUDE_PROJECT_DIR` en `settings.json` (requiere el shell de Claude Code en Windows).
- **R2. `/diagnosticar` no está reforzado por un hook.** Su "no edites" es solo una instrucción. Se verifica con `git status`, no se garantiza. Alternativa descartada: hook que bloquee escrituras mientras corre el comando (Claude Code no expone el comando activo a los hooks de forma fiable).
- **R3. El borrado de `ping` choca con el hook.** `git rm -r modules/ping` y `rm -rf modules/ping` están bloqueados. Se resuelve con el cambio (b) de `bloquear-comandos`; sin él, el responsable tendría que borrar a mano y se rompería el criterio "sin correcciones".
- **R4. Confusión de nombres `ping`.** El worker ya tiene una cola `ping` (ADR-0008). Mitigación: la spec de `ping` declara explícitamente que no la toca ni la reutiliza.
- **R5. "Sin correcciones" es subjetivo y esta misma sesión arrastra contexto.** La corrida de `ping` se hace en una sesión nueva (`/clear` + `/estado`) y el criterio se mide así: número de correcciones del responsable = 0, anotado en el reporte; si hay alguna, se registra qué la causó y se ajusta el contexto o el comando.
- **R6. Los `CLAUDE.md` envejecen.** Mitigación: la prueba de rutas y comandos citados detecta deriva básica; el `documentador` los actualiza al cerrar cada historia (ya está en su definición).

### 6. Alternativas descartadas
- **Probar hooks solo a mano.** No es repetible y no sirve para la matriz de CI de 0.4.
- **Reescribir los hooks en TypeScript.** Hoy son `.mjs` sin dependencias a propósito (arrancan rápido, sin compilar); no hay razón para cambiarlo.
- **`ping` con tabla y endpoint.** Probaría más cosas, pero arrastra RLS, migración y OpenAPI, que son el alcance de 0.6; el objetivo aquí es medir el flujo de Claude, no el dominio.
- **Añadir `apps/worker/CLAUDE.md` ahora.** Es útil (tenant en el payload, `migrate:false`), pero `FASE0.md` fija cuatro carpetas. Queda como pregunta abierta.

### 6b. Comprobación menor
Al editar `implement.md`, verificar que `plan.md` y `tasks.md` no repiten la instrucción de rama.

### 7. ADR
No contradice ninguno. No se necesita ADR nuevo. La matriz de CI en macOS+Windows sigue pendiente de decidirse en 0.4 (nota en `estado.md`).

### 8. Orden propuesto para `/tasks`
1. Pruebas de hooks (rojas) → 2. correcciones de `bloquear-comandos` → 3. `CLAUDE.md` de carpeta + ajuste de la raíz y pruebas de documentación → 4. auditoría de `ARCHITECTURE.md` → 5. `implement.md` y matriz de humo de agentes/comandos (incl. `/diagnosticar`) → 6. guía de Windows → 7. corrida de `ping` en sesión limpia, borrado y reporte.

### 9. Preguntas abiertas
1. ¿Hay una máquina Windows disponible para la lista manual, o se difiere a la matriz de CI de 0.4?
2. ¿Añadimos `apps/worker/CLAUDE.md` además de los cuatro de `FASE0.md`?
3. ¿Aceptas permitir `git rm` en el hook (R3), o prefieres borrar `ping` a mano y relajar "sin correcciones" solo para ese paso?

## Tareas

Supuestos mientras las preguntas abiertas no se respondan: (1) Windows se difiere a una excepción documentada (T7); (2) sin `apps/worker/CLAUDE.md`; (3) `git rm` acotado permitido. Si cambian, se ajustan T2, T3 y T7. Verificación común a todas: `pnpm typecheck` y `pnpm lint`. `pnpm --filter @priora/scripts test` es la suite de `scripts/`.

- [x] **T1 · Pruebas de los hooks sobre el comportamiento actual** · `scripts/test/hooks.test.mjs` con los casos que hoy son correctos (`.env`, `.env.local`, `.env.example`, `docs/referencia/`, ADR aceptado, borrado recursivo de ruta no segura, borrado de `node_modules`, push a `main`, `formatear-y-validar` en `mkdtemp`, `verificar-al-terminar` con `stop_hook_active`); `spawnSync` sin `shell`, sin escribir en el repo · `pnpm --filter @priora/scripts exec vitest run test/hooks.test.mjs` en verde. *Sin dependencias.*
- [x] **T2 · Corregir `bloquear-comandos`** · pruebas primero (rojas por la razón correcta): opciones largas de borrado recursivo, texto entre comillas de `git commit`/`echo`/`printf`, casos negativos `bash -c`, `sh -c` y `$(...)`, `git rm -r` acotado a `modules/`, `apps/`, `packages/` con árbol limpio; luego el cambio mínimo en el hook · misma suite en verde y los casos de T1 siguen en verde · `pnpm --filter @priora/scripts exec vitest run test/hooks.test.mjs`. *Depende de T1.*
- [x] **T3 · `CLAUDE.md` de carpeta** · `apps/api`, `apps/web`, `packages/workflow-engine`, `modules/` (≤ 40 líneas: qué hay, convenciones, cómo probar), redactados leyendo el código real; ampliar `documentacion.test.mjs` con existencia y límite de líneas (150 la raíz, 40 cada carpeta), primero en rojo · `pnpm --filter @priora/scripts exec vitest run test/documentacion.test.mjs`. *Sin dependencias.*
- [x] **T4 · Raíz y `ARCHITECTURE.md`** · actualizar el bloque "Comandos" y el mapa de `CLAUDE.md` raíz (≤ 150 líneas) y auditar `ARCHITECTURE.md` contra el árbol real; prueba nueva de rutas y comandos citados con lista de exclusión explícita, primero en rojo · `pnpm --filter @priora/scripts exec vitest run test/documentacion.test.mjs`. *Depende de T3 (el mapa menciona los `CLAUDE.md` nuevos).*
- [x] **T5 · Regla de rama en `/implement`** · cambiar `.claude/commands/implement.md` (no cambiar de rama si ya se está en `fase*/` o `feat/`) y comprobar que `plan.md` y `tasks.md` no la repiten; prueba de documentación que la vigila · `pnpm --filter @priora/scripts exec vitest run test/documentacion.test.mjs`. *Sin dependencias.*
- [ ] **T6 · Matriz de humo de subagentes y comandos** · `docs/fase0/pruebas-contexto.md` con una invocación por cada uno de los 8 subagentes y los 10 comandos (esperado y observado); `/diagnosticar` con un error provocado temporal (revertido al terminar) y `git status --porcelain` y `git diff` idénticos antes y después; corregir las definiciones que fallen · el documento sin filas vacías, `git status` limpio al terminar y `pnpm --filter @priora/scripts exec vitest run test/documentacion.test.mjs`. *Depende de T2, T3 y T5.*
- [ ] **T7 · Verificación en Windows** · sección "Verificar los hooks" en `docs/fase0/guia-de-ejecucion.md` (comando de pruebas y lista manual) y nota en `estado.md`: ejecutada en Windows, o excepción aprobada por el responsable y pendiente · enlace y comando válidos según `pnpm --filter @priora/scripts exec vitest run test/documentacion.test.mjs`. *Depende de T1 y T2; requiere respuesta a la pregunta 1.*
- [ ] **T8 · Corrida de `ping` en sesión limpia** · tras `/clear` y `/estado`: `/spec` → `/plan` → `/tasks` → `/implement` → `/review` de `modules/ping` (estructura de `modules/ejemplo`, `interface` importa `application`, sin tablas ni endpoint, spec en `docs/specs/features/paso-0.3-ping.md`); anotar el número de correcciones del responsable (objetivo: 0) · `pnpm test`, `pnpm lint:arch`, `pnpm typecheck` en verde con `ping` presente. *Depende de T2, T3, T4 y T5. Una tarea por sesión: es la sesión completa del flujo.*
- [ ] **T9 · Borrar `ping` y cerrar el paso** · `git rm -r modules/ping` y su spec, `pnpm install`, lockfile coherente; actualizar `estado.md`, marcar 0.3 en `TODO.md` y reporte con el formato de `FASE0.md` §8 · `pnpm test`, `pnpm lint:arch`, `pnpm typecheck`, `pnpm build` en verde y `git ls-files modules` sin `ping`. *Depende de T6, T7 y T8.*

**Orden de ejecución sugerido:** T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 (sesión nueva) → T9. T1/T2, T3/T4 y T5 son ramas independientes y podrían intercambiarse, pero T8 exige todas las anteriores.
