// ESLint del frontal (docs/convenciones.md): las reglas recomendadas de Vue y de TypeScript, con información de tipos en
// los .ts. Lo ejecuta la CI (paso «Lint») y `pnpm lint`; `pnpm lint --fix` arregla lo que sabe arreglar solo.
import pluginVitest from '@vitest/eslint-plugin';
import { vueTsConfigs, withVueTs } from '@vue/eslint-config-typescript';
import { globalIgnores } from 'eslint/config';
import pluginPlaywright from 'eslint-plugin-playwright';
import pluginVue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';

export default withVueTs(
  { name: 'atilen/archivos', files: ['**/*.{ts,mts,vue}'] },
  globalIgnores([
    'dist/**',
    'dist-e2e/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    // Código de terceros copiado tal cual (MediaPipe): no se toca.
    'public/vendor/**',
  ]),
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommendedTypeChecked,
  {
    // En los .vue, typescript-eslint no ve los tipos que llegan de otros módulos (los toma como `any`; lo avisa el propio
    // @vue/eslint-config-typescript), y sus reglas con tipos fallan: no-unnecessary-type-assertion quitaba aserciones
    // necesarias. Aquí van las recomendadas sin tipos; los tipos de los .vue los comprueba vue-tsc.
    ...tseslint.configs.disableTypeChecked,
    name: 'atilen/vue-sin-tipos',
    files: ['**/*.vue'],
  },
  {
    name: 'atilen/typescript',
    rules: {
      // Lo que empieza por _ no se usa a propósito (un parámetro que pide la firma, lo que se quita de un objeto con
      // ...resto), como en noUnusedParameters de tsconfig.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    name: 'atilen/vue',
    rules: {
      // La maquetación del HTML de las plantillas es cosa de un formateador, no del lint: estas reglas solo mueven
      // atributos y saltos de línea, y reescribirían miles de líneas sin cambiar nada.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/html-indent': 'off',
      'vue/first-attribute-linebreak': 'off',
      'vue/html-closing-bracket-newline': 'off',
      // Todo lo vacío se cierra solo, también los elementos vacíos de HTML (<input />), como ya se escribía.
      'vue/html-self-closing': ['error', { html: { void: 'always', normal: 'always', component: 'always' } }],
      // Las piezas básicas de components/ui y el icono global: ninguna choca con un elemento de HTML.
      'vue/multi-word-component-names': ['error', { ignores: ['Alert', 'Badge', 'Modal', 'Icon'] }],
    },
  },
  {
    ...pluginVitest.configs.recommended,
    name: 'atilen/tests',
    files: ['src/**/__tests__/**', 'src/test/**'],
    rules: {
      ...pluginVitest.configs.recommended.rules,
      // Los tests montan componentes de prueba al lado del que prueban.
      'vue/one-component-per-file': 'off',
      // expect(objeto.metodo).toHaveBeenCalled() no llama al método: no hay `this` que perder.
      '@typescript-eslint/unbound-method': 'off',
      // Los dobles implementan contratos asíncronos devolviendo un valor fijo (async () => valor).
      '@typescript-eslint/require-await': 'off',
    },
  },
  {
    ...pluginPlaywright.configs['flat/recommended'],
    name: 'atilen/e2e',
    files: ['e2e/**'],
    rules: {
      ...pluginPlaywright.configs['flat/recommended'].rules,
      // Las respuestas de la API simulada son funciones asíncronas que a veces devuelven un valor fijo.
      '@typescript-eslint/require-await': 'off',
      // Cada pantalla se prueba en varios anchos y en el móvil: lo que cambia con el ancho (el menú ☰, qué baja de
      // línea) va en un if dentro del mismo test.
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-conditional-expect': 'off',
      // Las comprobaciones de accesibilidad (e2e/support/accessibility.ts) son aserciones con su propio nombre.
      'playwright/expect-expect': ['warn', { assertFunctionNames: ['expectAccessible', 'expectFingerSized'] }],
    },
  },
);
