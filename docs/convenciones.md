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
- Marcadores y avisos solo con sus piezas: `pnpm lint:tags` (`scripts/check-tags.mjs`) falla con una pastilla hecha a mano.
- `pnpm typecheck` (vue-tsc) en modo estricto; la CI no deja pasar un error de tipos.
- `pnpm lint` (ESLint, `eslint.config.ts`) con las reglas recomendadas de Vue (`flat/recommended`) y de TypeScript con
  información de tipos, y sin un solo aviso (`--max-warnings 0`), como los avisos del backend. `pnpm lint --fix` arregla
  lo que sabe arreglar solo. Lo que se aparta de las recomendadas está en `eslint.config.ts`, cada regla con su porqué:
  - La maquetación del HTML de las plantillas (atributos por línea, sangría, saltos de línea) no la mira: es cosa de un
    formateador.
  - En los `.vue`, las reglas que necesitan tipos están apagadas: typescript-eslint no ve los tipos que llegan de otros
    módulos (los toma como `any`) y daba avisos falsos. Esos tipos los comprueba vue-tsc.
  - Lo que empieza por `_` no se usa a propósito.

## Organización

- `src/views/` las páginas (una por ruta), `src/components/<área>/` sus piezas y, cuando un componente se parte,
  `src/components/<área>/<tema>/` sus hijos (como `components/licensing/subscription/`).
- Un componente de más de ~500 líneas se parte: funciones puras a un `.ts` junto a él, lógica de estado a un composable
  `use<Algo>.ts` (en `src/composables/` solo si lo usa más de uno) y trozos de plantilla con sentido propio a componentes
  hijos con `defineProps`, `defineEmits` y `defineModel`.
- Un `.ts` no importa tipos de un `.vue`: sin el plugin de Vue, TypeScript y ESLint los ven como `any`. Los tipos que
  necesitan otros módulos van en un `.ts` junto al componente, que los importa de ahí (`components/ui/select.ts` para
  `SearchSelect`, `components/ui/choice.ts` para `ChoiceToggle`).
- Los módulos de TypeScript grandes son carpetas con un `index.ts` que lo reexporta todo, para que los `import` no
  cambien: `src/types/api/` (los DTO de la API, por tema) y `src/api/` (una llamada por recurso, montadas en `api`).

## Tests

- Unitarios con Vitest en `__tests__/` junto al código que prueban; fábricas de datos en `src/test/factories.ts`.
- E2E con Playwright en `e2e/`, contra la web compilada y la API simulada (`e2e/support/mockApi.ts`): una pantalla que
  hace una llamada nueva necesita su respuesta en la API simulada.
