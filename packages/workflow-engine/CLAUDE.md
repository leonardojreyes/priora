# packages/workflow-engine

Motor de flujos propio (ADR-0004). Hoy es un esqueleto: `src/index.ts` solo exporta `ENGINE_NAME`. El diseño está en `docs/specs/motor-flujos.md` y en ADR-0004.

## Reglas

- **TypeScript puro.** No importa nada de `apps/`, `modules/`, NestJS, Drizzle, pg-boss ni Node específico de infraestructura. Lo vigila `pnpm lint:arch` (regla `workflow-engine-aislado`).
- La persistencia entra por un **puerto** (interfaz) que implementan los módulos; el motor no conoce la base de datos.
- Catálogo **cerrado** de nodos: no agregues un tipo de nodo sin ampliar antes la spec.
- Definiciones versionadas e inmutables: publicar una versión nunca altera ítems en curso.
- Condiciones de reglas detrás de un puerto propio (`json-logic-js` está poco mantenido, ADR-0010).
- Nunca nombres de la plantilla bancaria: todo viene de la configuración.
- Paquete ESM, consumido compilado desde `dist/` (`exports` en `package.json`).

## Cobertura

Umbral **≥ 90 %** en líneas, funciones, ramas y sentencias (`vitest.config.ts`). Por debajo, la prueba falla; no bajes el umbral para pasar.

## Cómo probar

```
pnpm --filter @priora/workflow-engine test
pnpm --filter @priora/workflow-engine test:coverage   # aplica el umbral
pnpm --filter @priora/workflow-engine build
pnpm lint:arch
```

Pruebas primero: escribe el caso, míralo fallar y luego implementa.
