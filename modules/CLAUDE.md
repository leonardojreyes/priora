# modules

Módulos de negocio, uno por carpeta. Hoy solo existe `ejemplo`, que es la **plantilla de estructura**: cópiala al crear un módulo.

## Estructura (hexagonal)

```
modules/<modulo>/
  domain/          entidades y reglas; sin infraestructura
  application/     casos de uso y puertos; su index.ts es la superficie pública
  infrastructure/  repositorios, adaptadores (Drizzle, pg-boss)
  interface/       controladores y DTO; importa application
  test/            pruebas Vitest
  package.json  tsconfig.json   (workspace @priora/<modulo>)
```

## Reglas (las vigila `pnpm lint:arch`)

- `domain/` no importa NestJS, Drizzle, pg-boss, Next ni otras capas del módulo.
- Un módulo usa a otro **solo** por su `application/` público; nunca por `domain/` ni `infrastructure/`.
- Los módulos no importan nada de `apps/`, y ni `apps/` ni `modules/` referencian la carpeta de herramientas locales (`lint:arch` lo vigila).
- `packages/workflow-engine` no importa módulos.

## Convenciones

- Toda tabla de negocio con `tenant_id` y RLS (`FORCE ROW LEVEL SECURITY`); toda entidad lleva `tenantId` obligatorio, como `Ejemplo`.
- Cada módulo con su prueba de aislamiento `expectTenantIsolation` (disponible desde 0.6).
- Todo cambio de negocio o de configuración emite un evento inmutable en la bitácora.
- Código y nombres técnicos en inglés, salvo términos del dominio (`docs/specs/dominio.md` §2). Nunca nombres de la plantilla bancaria.
- Pruebas primero; el módulo nuevo se cuenta en `pnpm test` solo si tiene script `test`.

## Cómo probar

```
pnpm --filter @priora/<modulo> test
pnpm lint:arch
pnpm typecheck
```
