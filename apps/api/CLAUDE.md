# apps/api

API HTTP de Priora: NestJS 12 sobre Express. Hoy solo expone `GET /health`; los módulos de negocio llegan en fases posteriores.

## Qué hay

- `src/main.ts` arranca el servidor; `app.factory.ts` arma la app (la usan también las pruebas y el generador de OpenAPI); `app.module.ts` registra los módulos.
- `src/health/` controlador y `DatabaseService` (`select 1` con tope de 2 s como `priora_app`).
- `src/config.ts` lee la configuración **solo** de variables de entorno: `DATABASE_URL_APP` (obligatoria) y `API_PORT` (3001 por defecto).
- `src/generar-openapi.ts` genera el contrato sin conectarse a la base.

## Convenciones

- Paquete CJS (sin `"type": "module"`). Esbuild y Vitest no emiten metadatos de decoradores: inyecta siempre con `@Inject(Clase)` explícito.
- Prefijo global `api/v1`, salvo `health`. Swagger en `/api/docs` y `/api/docs-json`.
- Cada operación lleva `operationId` fijo (p. ej. `getHealth`): el cliente generado depende de él.
- Conecta como `priora_app`, nunca con un rol con BYPASSRLS. Toda tabla de negocio con `tenant_id` y RLS.
- No escribas nombres de la plantilla bancaria en código.

## Cómo probar

```
pnpm --filter @priora/api test        # Vitest (usa NestJS Testing)
pnpm --filter @priora/api build       # tsc a dist/
pnpm contracts:generate               # tras cambiar controladores o DTO
pnpm contracts:check                  # falla si el contrato o el cliente derivan
pnpm verificar:esqueleto              # con `pnpm dev` en marcha
```

Si cambias un endpoint o un DTO, regenera y commitea `packages/contracts`.
