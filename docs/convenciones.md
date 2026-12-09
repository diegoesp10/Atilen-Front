# Convenciones del frontal

Lo que no se deduce del código y vale para cualquiera que lo toque (personas, Claude o Codex). El diseño (tokens,
componentes propios, anchos, cómo se pliega todo de 280 a 2560 px) está en «Diseño» del README.

## Idioma

| Qué | Idioma | Ejemplo |
|---|---|---|
| Componentes, funciones, variables, tipos y archivos de `src/` | Inglés | `MatchSheetView.vue`, `useBoxOffice`, `formatMatchDate` |
| Rutas de la web (las ve el usuario en la barra de direcciones) | Español | `/configuracion`, `/plantillas/:id/agenda` |
| Nombres de los tests (`it`, `test`) y de los specs de e2e | Español | `taquilla.spec.ts`, `it('sin conexión, actualizando igual')` |
| Scripts de Node de `scripts/` | Español | `check-palette.mjs` (`PERMITIDOS`) |
| Comentarios, documentación (README y `docs/`), mensajes de commit y todo texto que ve el usuario | Español | `// La taquilla de la puerta se usa en el móvil.` |

Restos del nombre anterior que se quedan a propósito: las claves `tt.*` del navegador.

## Formato

- `.editorconfig` manda: 2 espacios, UTF-8 sin BOM, sin espacios al final de la línea y con salto de línea al final.
  La CI lo comprueba con `pnpm lint:format` (`scripts/check-format.mjs`).
- Colores solo por tokens: `pnpm lint:colors` (`scripts/check-palette.mjs`) falla con la paleta de Tailwind a pelo.
- `pnpm typecheck` (vue-tsc) en modo estricto; la CI no deja pasar un error de tipos.

## Organización

- `src/views/` las páginas (una por ruta), `src/components/<área>/` sus piezas y, cuando un componente se parte,
  `src/components/<área>/<tema>/` sus hijos (como `components/licensing/subscription/`).
- Un componente de más de ~500 líneas se parte: funciones puras a un `.ts` junto a él, lógica de estado a un composable
  `use<Algo>.ts` (en `src/composables/` solo si lo usa más de uno) y trozos de plantilla con sentido propio a componentes
  hijos con `defineProps`, `defineEmits` y `defineModel`.
- Los módulos de TypeScript grandes son carpetas con un `index.ts` que lo reexporta todo, para que los `import` no
  cambien: `src/types/api/` (los DTO de la API, por tema) y `src/api/` (una llamada por recurso, montadas en `api`).

## Tests

- Unitarios con Vitest en `__tests__/` junto al código que prueban; fábricas de datos en `src/test/factories.ts`.
- E2E con Playwright en `e2e/`, contra la web compilada y la API simulada (`e2e/support/mockApi.ts`): una pantalla que
  hace una llamada nueva necesita su respuesta en la API simulada.
