# Estado del proyecto Priora

> Léelo al iniciar cada sesión. Actualízalo al terminar cada tarea. Breve: lo histórico se resume, no se acumula.

## Ahora

- **Fase:** 0 (ligera)
- **Paso actual:** 0.3 Context engineering, en curso en `fase0/0.3` (creada desde `fase0/0.2`). Spec y plan en `docs/specs/features/paso-0.3-context-engineering.md`; T1 a T6 hechas, T7 a T9 pendientes. El paso 0.2 está cerrado y aprobado (2026-11-27); su PR a `main` sigue sin abrir.
- **Siguiente acción:** T7 (verificación de hooks en Windows). Respuestas del responsable (2026-11-28): el desarrollo es siempre en el MacBook Pro; hay un equipo Windows aparte solo para pruebas puntuales (T7 se ejecuta allí; la rama `fase0/0.3` ya está en `origin`), sin `apps/worker/CLAUDE.md`, `git rm -r` acotado permitido. No abrir PR sin que el responsable lo pida. Se empuja `fase0/0.3` al terminar cada tarea (acordado 2026-11-28).

## Decisiones tomadas (antes de abrir Claude Code)

- 2026-11-25 · Fase 0 ligera (Compose, sin Kubernetes hasta la fase 8).
- 2026-11-25 · Motor de flujos propio con definiciones versionadas y parametrizables desde administración (ADR-0004).
- 2026-11-25 · Canales: web responsiva + API; IA diferida con puerto definido (ADR-0016).
- 2026-11-25 · Backend TypeScript + NestJS; PostgreSQL con RLS; Keycloak.
- 2026-11-25 · Nombre de código: Priora (confirmado; nombre comercial pendiente de verificar marca y dominio).
- 2026-11-25 · Primera plantilla: marco metodológico bancario v2.0 (`docs/referencia/`), con nombres de áreas neutrales; segunda plantilla genérica para demostrar parametrización.

## Respuestas de arranque (paso 0.1)

| Pregunta | Respuesta |
| --- | --- |
| Nombre de código | Priora (confirmado) |
| Repositorio GitHub | https://github.com/leonardojreyes/priora (existe; el directorio local aún no es repo git: `git init` + remoto en 0.2) |
| Protección de `main` | no respondida; se asume sin protección, se documenta en 0.4 |
| Revisores humanos | Solo el responsable: usuario de GitHub `leonardojreyes` (deducido de la URL del repo) |
| Destino del primer despliegue | no respondida; por defecto: solo local hasta la fase 4 |
| Desarrolladores en Windows | no respondida; por defecto: sí, se prueba en ambos |
| PostgreSQL | Ya instalado localmente: 16.15, puerto 5432, con bases `orbyta` y `sigiso` de otros proyectos. **Opción B:** el responsable usa su instancia local en lugar del contenedor |

- 2026-11-25 · **Paso 0.1:** los 19 ADR (0001 a 0019) pasan a **Aceptado** tal cual, sin cambios de texto (decisión del responsable, opción b).
- 2026-11-25 · PostgreSQL local (opción B): se creará `priora` y `priora_test` sin tocar `orbyta` ni `sigiso`; roles `priora_migrator` y `priora_app` (los roles son globales del servidor). Contraseñas solo en `.env`.

## Observaciones técnicas del asistente (no incorporadas a los ADR; tratar en el paso indicado)

- **ADR-0004:** riesgo de que el motor crezca (temporizadores durables, paralelismo, versionado). Mantener catálogo cerrado de nodos y puerto de persistencia; la "exportación a BPMN 2.0" del ADR no se implementa hasta que un cliente la pida (paso: fase 2).
- **ADR-0006:** exigir `FORCE ROW LEVEL SECURITY`; rol migrador distinto del de aplicación y sin BYPASSRLS en este; envoltorio transaccional que falla sin empresa; `expectTenantIsolation` con caso de reutilización de pool; parte de las migraciones (políticas, trigger de bitácora) será SQL manual (paso 0.6).
- **ADR-0012:** 8 GB está justo (Docker Desktop ~2 GB + Keycloak ~768 MB + Node). Sugerido: Keycloak bajo un `profile` de Compose hasta 0.6, `DATABASE_URL` para usar PostgreSQL local, y fijar PostgreSQL 16.x en Compose y CI. Medir consumo real en 0.2 y reabrir con datos si no cabe. Estas ideas contradicen el texto aceptado en parte (0012 dice PostgreSQL en Compose; 0006 "versión vigente"): si se adoptan, requieren ADR nuevo que reemplace.
- **ADR-0010:** `json-logic-js` tiene poco mantenimiento; encapsularlo tras un puerto propio. **ADR-0013:** una matriz de CI macOS+Windows duplica el tiempo; decidir en 0.4.

## Pendientes y preguntas abiertas

- **El repositorio de GitHub `leonardojreyes/priora` es público** y `docs/referencia/` es confidencial; el responsable decidió (2026-11-25) que no importa. No se empuja nada sin que lo pida.
- Primer commit local (`chore: import initial project package`) hecho en `main` y rama de trabajo `fase0/0.2`; `main` aún no existe en el remoto.
- Confirmar usuario de GitHub del revisor, protección de `main`, destino de despliegue y pruebas en Windows (se aplican los valores por defecto hasta entonces).

- Montos de autorización de la Mesa de Demanda y rango de presupuesto de cambio moderado: "por definir" en el marco; la plantilla los deja en `null` (configurables).
- Instrumentos de la plantilla bancaria pendientes por fase: ver `plantillas/marco-tic-banca/plantilla.yaml › pendientes`.
- Feriados de Ecuador: cargar en la fase 1.

- **pg-boss y `priora_app`:** resuelto en T10. Con colas no particionadas (la opción por defecto) `createQueue` solo inserta una fila y `priora_app` no necesita CREATE en `pgboss`. Si una cola futura usa `partition: true`, habrá que crearla con el rol migrador.
- **Actualizar pg-boss:** `migrar` solo instala el esquema si falta; no aplica `getMigrationPlans` al subir de versión (tratar en la fase que fije la versión definitiva).

## Diferencias detectadas entre el marco y las specs

(ninguna aún)

## Historial resumido

- 2026-11-28 · 0.3 T6: `docs/fase0/pruebas-contexto.md` con la matriz de humo. Los 8 subagentes se invocaron de verdad (solo lectura) y respondieron bien; `/estado` y `/diagnosticar` se ejecutaron de verdad (este con una prueba temporal fallida, borrada con aprobación; `git status` y `git diff` vacíos al final). Los otros 8 comandos solo se verificaron en su definición: `/spec`, `/plan`, `/tasks`, `/implement`, `/review` se ejercitan de verdad en T8; `/adr`, `/fase`, `/inicio` quedan para su uso normal. Ninguna definición falló, así que no se corrigió ninguna. Observación pendiente: `/review` compara con `main`, y mientras el PR de 0.2 no se fusione el diff incluye los commits de 0.2. 3 pruebas nuevas en `documentacion.test.mjs` (32).
- 2026-11-28 · 0.3 T5: `/implement` ya no fuerza `feat/<fase>-<slug>`: si se está en `fase*/` o `feat/` no cambia de rama; solo crea `feat/` desde `main` u otra rama. `plan.md` y `tasks.md` no mencionaban ramas (nada que quitar). 4 pruebas nuevas en `documentacion.test.mjs` (29), 2 en rojo antes del cambio.
- 2026-11-28 · 0.3 T4: `CLAUDE.md` raíz (87 líneas) con bloque "Comandos" sincronizado con `package.json` (quitado `test:e2e`, que no existe aún; añadidos `build`, `lint:arch`, `verificar:esqueleto`, `contracts:*`, `keycloak:*`, `test:integration`) y mapa con `scripts/`, `.claude/`, `packages/config` y los `CLAUDE.md` de carpeta. `ARCHITECTURE.md` auditado: solo faltaba aclarar que hoy existe únicamente `modules/ejemplo` y que `docs/security` y `docs/releases` aún no se crean. `documentacion.test.mjs` (25) ahora comprueba que las rutas y los comandos `pnpm` citados existan, con lista de exclusión explícita (`.local`, `docs/security`, `docs/releases`, `infra/{compose,helm,tofu}` y las capas de módulo); estaba en rojo por 3 motivos reales antes de corregir los documentos.
- 2026-11-28 · 0.3 T3: `CLAUDE.md` en `apps/api`, `apps/web`, `packages/workflow-engine` y `modules/` (≤ 40 líneas, redactados leyendo el código real). `documentacion.test.mjs` ahora exige su existencia y los límites de 150 (raíz) y 40 (carpetas); estaba en rojo con 4 fallos antes de crear los archivos. Sin `apps/worker/CLAUDE.md` (decisión del responsable). El bloque "Comandos" de la raíz se actualiza en T4.
- 2026-11-28 · 0.3 T2: `bloquear-comandos` corregido (42 pruebas en `hooks.test.mjs`, 9 en rojo antes del cambio). Reconoce `--recursive` y `-R`; `git rm -r` solo bajo `modules/`, `apps/` o `packages/` con `git status --porcelain` vacío en `CLAUDE_PROJECT_DIR`; ignora el texto entre comillas solo si el comando raíz es `git commit`, `echo` o `printf` y no contiene `$(` ni acentos graves; `bash|sh|pwsh -c` y `$(...)` se siguen analizando. Los patrones se aplican sobre el texto del comando, así que un heredoc que cite un borrado recursivo sigue bloqueado (límite conocido; usar Edit/Write).
- 2026-11-28 · 0.3 T1: `scripts/test/hooks.test.mjs` (25 pruebas) sobre los 4 hooks como cajas negras (`spawnSync` sin `shell`, entrada JSON por stdin, directorios temporales con `mkdtemp`, sin escribir en el repo); cubre el comportamiento actual y pasa sin tocar los hooks. Para correr solo esa prueba: `pnpm --filter @priora/scripts exec vitest run test/hooks.test.mjs` (el `-- nombre` de `pnpm test` no filtra y ejecuta todo el paquete; la spec ya usa el comando correcto). La prueba de formateo falla si falta Prettier en lugar de pasar en silencio. Hallazgos de la sonda previa que corrige T2: opciones largas de borrado recursivo evaden el hook, y el hook bloquea comandos que solo citan ese texto entre comillas (incluido `git rm -r`).

- 2026-11-27 · 0.2 T15: documentación y permisos. `ARCHITECTURE.md` (§2 sin Mailpit ni Compose en desarrollo, §6 con `infra/{db,keycloak}` y `.local/`), `base-tecnica.md` (P10 y §3), nota de desviación ADR-0020 en `FASE0.md` §0.2, `README.md` (requisitos sin Docker y arranque), `docs/fase0/guia-de-ejecucion.md` nueva (comandos, versiones, problemas frecuentes) y `.claude/settings.json` sin `docker compose` y con `pnpm db:*` y `pnpm keycloak:*` (`db:reset` sigue pidiendo confirmación). Prueba `scripts/test/documentacion.test.mjs` (13) vigila enlaces y permisos. `pnpm build`, `test`, `typecheck`, `lint` y `lint:arch` en verde.
- 2026-11-27 · 0.2 T14: `pnpm verificar:esqueleto` consulta `/health` (200, `status: ok`, `db: up`) y la web (200) con tope de 3 s; comprueba ambos aunque falle uno y sale con código 1 con un mensaje que nombra el servicio, la URL y `pnpm dev` (o PostgreSQL si `db` no está `up`). Lógica en `scripts/lib/verificar-esqueleto.mjs` (18 pruebas con `fetch` simulado). Probado en macOS en rojo (sin `dev`) y en verde (con `dev`).
- 2026-11-27 · 0.2 T13: `pnpm bootstrap` (db:init, migraciones de desarrollo y pruebas, semilla, instala Keycloak si falta, realm; idempotente), `pnpm dev` (comprueba PostgreSQL como error y Keycloak como aviso, compila api y worker, levanta api + worker + web y los apaga con Ctrl+C o si uno cae) y `pnpm ram-report` (node/java/postgres con `ps` o `tasklist`). Lógica pura en `scripts/lib/orquestacion.mjs` (24 pruebas). Probado en macOS: `/health` 200 con `db: up`, web 200, tras SIGINT sin procesos ni puertos abiertos; con api + worker + web ~260 MB de node (Keycloak apagado). `next.config.ts` con `agentRules: false` para que Next no genere `AGENTS.md`. Windows sin probar.
- 2026-11-26 · 0.2 T12: Keycloak local. `pnpm keycloak:install|start|stop|status|reset|realm` (adaptado de sig-iso: Keycloak 26.8.2 y JRE Temurin 21.0.13+9 con SHA-256 fijado; solo en `127.0.0.1:8180`, heap de 512 MB). Realm `priora` desde `infra/keycloak/realm-priora.plantilla.json` (sin usuarios hasta 0.6; cliente `priora-web` confidencial con PKCE S256); el realm resuelto y los secretos quedan en `.local/` y `.env.local` (0600). La instalación se copió de `sig-iso/.local` (sin `data/`) en lugar de volver a descargarla; la marca `.instalado.json` coincide con las huellas fijadas. Probado a mano: arranca, el realm responde en `/realms/priora` y se detiene. 59 pruebas de unidad nuevas. Mientras corre no conviene tener el Keycloak de sig-iso (8080) por la RAM.
- 2026-11-26 · 0.2 T11: `apps/web` (Next.js 16.4.6, React 19.3.1, next-intl 4.16.2, MIT): página "Priora" con la lista de 6 módulos (entrada, clasificación, priorización, decisiones, ejecución, indicadores) con textos en `messages/es-EC.json`; sin nombres de la plantilla bancaria (la prueba lo verifica). `packages/ui` vacío. `apps/web/scripts/next.mjs` lanza `next` sin telemetría y con `WEB_PORT` (3000). Vitest usa jsdom y `oxc.jsx` (Vite 8). `next-env.d.ts` y `*.tsbuildinfo` ignorados. Sin Tailwind ni shadcn hasta 0.5.
- 2026-11-26 · 0.2 T10: `apps/worker` (ESM, pg-boss 12.39.0 MIT) como `priora_app` con `migrate:false` y `createSchema:false`; cola `ping` cuyo manejador exige `tenant_id` (ADR-0008) y deja una línea de registro; si falta, el trabajo falla. `pnpm --filter @priora/worker build|start|test` (la integración usa `priora_test`, migrada con `pnpm db:migrate -- --prueba`). Apagado limpio con SIGINT/SIGTERM.
- 2026-11-26 · 0.2 T9: `packages/contracts` con `openapi.json` (OpenAPI 3.1 generado desde la API con `apps/api/src/generar-openapi.ts`, sin base) y cliente orval 8.49.0 (MIT, fetch, un archivo) en `src/generated/api.ts`; `getHealth` con `operationId` fijo. `pnpm contracts:generate` y `pnpm contracts:check` (falla ante deriva de contrato o cliente; `scripts/lib/contratos.mjs`). El paquete se consume como TS fuente (`moduleResolution: Bundler`). Código generado excluido de Prettier y ESLint. orval agrega muchas dependencias transitivas: revisar licencias en 0.4.
- 2026-11-26 · 0.2 T8: `apps/api` (NestJS 12.6.2, Express): `GET /health` → `{status, version, db}` (200 `up` / 503 `down`, `select 1` con tope de 2 s como `priora_app`), prefijo `api/v1` (sin `health`), OpenAPI 3.1 en `/api/docs` y `/api/docs-json`; configuración solo por `DATABASE_URL_APP` y `API_PORT` (3001). Paquete CJS con `@Inject` explícito (esbuild/Vitest no emiten metadatos de decoradores). `pnpm --filter @priora/api build|start|test`. Dependencias MIT/Apache-2.0; scripts de build de esbuild y `@scarf/scarf` (telemetría) siguen sin aprobarse.
- 2026-11-26 · 0.2 T7: `pnpm db:migrate` (`--prueba` para `priora_test`), `db:seed` (vacío), `db:reset` (confirmación o `--si`; solo bases `priora*`), `db:generate` y `test:integration`. Migración base `infra/db/migrations/0000_base.sql` (drizzle numera desde 0000; es la "0001" de la spec: revoca PUBLIC sobre `public`). `migrar` crea `pgboss` con `getConstructionPlans` si falta y otorga a `priora_app` USAGE, DML y privilegios por defecto, nunca CREATE. drizzle-orm 0.45.4 (Apache-2.0), drizzle-kit 0.31.11 y pg-boss 12.39.0 (MIT). Vitest de `scripts` corre archivos en serie (las pruebas de integración comparan instantáneas del servidor). Corrección `sigsio` → `sigiso` en docs y prueba.
- 2026-11-26 · 0.2 T6: `pnpm db:init` (`scripts/lib/db-init.mjs`, `scripts/db-init.mjs`; `pg` 8.23.1 MIT). Roles `priora_migrator`, `priora_app`, `priora_test` (NOSUPERUSER, NOBYPASSRLS), bases `priora` y `priora_test` con `pg_trgm`, `.env.local` 0600, sin `DROP`, idempotente. Ejecutado dos veces sobre el PostgreSQL local; las demás bases y roles quedaron idénticos. El PostgreSQL local usa autenticación `trust` (cualquier clave conecta): la prueba de rotación de claves lo detecta y omite esa aserción.
- 2026-11-26 · 0.2 T5: `pnpm plantillas:validar <carpeta>` (`scripts/lib/validar-plantillas.mjs`, js-yaml 4.1.1 MIT): YAML, ids duplicados, enlaces rotos, flujos inexistentes, nodos inalcanzables o sin salida, decisiones sin `por_defecto`. Un `traspaso` cuenta como terminal. Pasa en ambas plantillas; 9 fixtures en `scripts/test/fixtures/plantillas/`.
- 2026-11-26 · 0.2 T4: `modules/ejemplo` (entidad `Ejemplo`, 4 capas), `.dependency-cruiser.cjs` (3 reglas), `pnpm lint:arch` (dependency-cruiser 18.9.0, MIT, en `@priora/scripts`) y comprobación de que `apps/` y `modules/` no referencian `.local/`. 9 fixtures en `scripts/test/fixtures/arquitectura/`.
- 2026-11-25 · 0.2 T3: `packages/workflow-engine` vacío (`ENGINE_NAME`), una prueba y umbral de cobertura 90% verificado (falla por debajo). `@vitest/coverage-v8` 5.1.2 agregado a `minimumReleaseAgeExclude`.
- 2026-11-25 · 0.2 T2: `.env.example`, `docs/fase0/variables-de-entorno.md` y prueba que los mantiene sincronizados (`scripts/`, paquete `@priora/scripts`, Vitest 5.1.2).
- 2026-11-25 · 0.2 T1: raíz del monorepo (pnpm 12.8.1, Turborepo 2.11, ESLint 10, Prettier 3.10, TypeScript 6.0.3 por compatibilidad con typescript-eslint 8.74, que exige TS < 6.1) y `packages/config`. ADR-0020 aceptado (desarrollo nativo sin Docker).
- 2026-11-25 · Paso 0.1 ejecutado: preguntas de arranque, resumen de ADR, 19 ADR aceptados, TODO 0.1 marcada.
- 2026-11-25 · Paquete inicial del proyecto generado (specs, plantillas, ADR propuestos, context engineering).
- 2026-11-25 · Nombre cambiado a Priora; agregados PRD.md, ARCHITECTURE.md, TODO.md y el comando /diagnosticar.
