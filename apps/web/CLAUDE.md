# apps/web

Interfaz de Priora: Next.js 16 (App Router), React 19 y next-intl. Hoy es una página de inicio con los seis módulos del producto; el sistema de diseño llega en 0.5.

## Qué hay

- `src/app/layout.tsx` y `page.tsx`: layout y página de inicio.
- `src/modulos.ts`: claves de los módulos visibles (entrada, clasificación, priorización, decisiones, ejecución, indicadores).
- `src/i18n/request.ts`: un solo idioma, `es-EC`.
- `messages/es-EC.json`: todos los textos de la interfaz.
- `scripts/next.mjs`: lanza `next` sin telemetría y con `WEB_PORT` (3000 por defecto).

## Convenciones

- Español de Ecuador. Ningún texto visible en el código: va en `messages/es-EC.json` y se lee con next-intl.
- Nunca nombres de la plantilla bancaria en código ni en mensajes ("Mesa de Demanda", "VPEG", "Medios Tecnológicos", "Cumplimiento"); una prueba lo verifica.
- Paquete ESM. Vitest corre con jsdom; no hay Tailwind ni shadcn hasta 0.5.
- `next-env.d.ts` y `*.tsbuildinfo` están ignorados por git.
- Usa el cliente generado de `packages/contracts` para llamar a la API; no escribas `fetch` a mano.
- Componentes y tokens compartidos irán en `packages/ui`, no aquí.

## Cómo probar

```
pnpm --filter @priora/web test        # Vitest + Testing Library
pnpm --filter @priora/web typecheck
pnpm --filter @priora/web build
pnpm dev                              # api + worker + web
pnpm verificar:esqueleto              # la web responde 200
```
