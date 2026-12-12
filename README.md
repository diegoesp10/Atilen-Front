# Atilen · Frontend

SPA de **Atilen**, la plataforma con la que un club de fútbol de categoría absoluta (amateur, regional y
nacional) se gestiona entero, del vestuario a la taquilla: sus técnicos y sus plantillas, los entrenamientos y las
convocatorias, el acta de cada partido con su vídeo y la nota de cada jugador, la taquilla, los pases entre clubes y la
nota a los árbitros. Sin cuenta, cualquiera consulta las ligas (calendario, clasificación y actas oficiales), el
previsor de resultados, los aciertos de la previa y las notas de los árbitros.

- **Club**: vincula sus equipos y nombra a sus técnicos cada temporada con un código de acceso; lleva su licencia (lleva un
  equipo y cada uno más se paga aparte) y el espacio de vídeo de cada equipo, la **taquilla** de sus partidos en casa (también en directo desde la puerta), los **pases** (los da,
  los vende y cobra su saldo), la nota al equipo arbitral de sus partidos y los **cambios de horario** con el rival
  (hasta mandarlos a la federación); consulta todo lo de sus plantillas, sin escribirlo, cada una o todas juntas en la
  agenda del club.
- **Cuerpo técnico**: gestiona la plantilla de su equipo (fichas, lesiones, entrenamientos con sus ejercicios y su
  asistencia, convocatorias), genera un código personal para cada jugador y, tras cada partido, rellena el acta interna
  (minutos, goles, asistencias, tiros, pases, paradas, tarjetas…; la nota se calcula sola), la compara con el **acta
  oficial de la federación** (asturfutbol.es) y puede subir el **vídeo del partido** y pedir su análisis automático, que
  propone datos para el acta.
- **Jugador**: se vincula a su ficha, ve en su panel cuánto aporta a nivel individual, a su equipo y frente al resto de
  la liga, tiene la agenda de su equipo y firma sus convocatorias.
- **Sin club**: jugadores y técnicos también pueden darse de alta con una licencia individual. Con club o sin él, tienen
  sus herramientas propias: el seguimiento de equipos y jugadores, sus jugadas destacadas y, el técnico, su agenda y su
  biblioteca de ejercicios.

Lo interno de cada plantilla es privado: alguien de fuera solo ve el acta interna o el vídeo de un partido con un
**pase**, que el club o su cuerpo técnico le manda directamente a su cuenta (sea otro club, un técnico o un jugador) o le
da cuando lo pide desde la app, si la plantilla lo permite.

La API vive en su propio repositorio: [Atilen-Back](https://github.com/diegoesp10/Atilen-Back).

## Arranque rápido

Requisitos: Node 20.19+ o 22.12+ (lo que pide Vite 8; la imagen de Docker usa Node 24), pnpm y la API arrancada en
`http://localhost:5080` (ver repo del backend). El lockfile es `pnpm-lock.yaml`, el mismo que instala la imagen.

```bash
pnpm install
```

```bash
pnpm dev
```

La aplicación queda en `http://localhost:5173` (el origen que admite el CORS de la API de desarrollo). Las URL de la
API (`VITE_API_URL`, puerto 5080) y del servicio de vídeo del backend (`VITE_MEDIA_URL`, puerto 5081: subida,
reproducción y descarga de los vídeos, rutas `/media`) se configuran en `.env.development`; `.env.example` documenta
las variables disponibles. En desarrollo, `/login?backendTest=1` quita la validación del navegador en «Entrar» para
probar la del backend.

## Scripts

| Script | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo con HMR |
| `pnpm build` | Comprobación de la paleta (`scripts/check-palette.mjs`) y de los marcadores (`scripts/check-tags.mjs`), type-check (`vue-tsc -b`) y build de producción en `dist/`, con `licencias-de-terceros.txt` (falla si entra una dependencia sin licencia permisiva) y un `.gz` de cada archivo de texto. Las librerías pesadas van en chunks propios y estables (`vite.config.ts` → `codeSplitting.groups`): `vue` (con `vue-router` y `pinia`), `echarts` (solo en las páginas con gráficos) y `fullcalendar` (la agenda) |
| `pnpm preview` | Sirve el build de producción |
| `pnpm typecheck` | Solo type-check |
| `pnpm lint` | ESLint (`eslint.config.ts`): las reglas recomendadas de Vue y de TypeScript, sin un solo aviso; `pnpm lint --fix` arregla lo que sabe arreglar solo |
| `pnpm lint:colors` | Solo la comprobación de la paleta: falla con un tono de Tailwind sin token ni justificación |
| `pnpm lint:tags` | Solo la comprobación de los marcadores y avisos: falla con una pastilla o un fondo pastel hechos a mano ([docs/diseno.md](docs/diseno.md), «Rótulos») |
| `pnpm lint:format` | Lo básico del `.editorconfig` en todos los archivos de texto (UTF-8 sin BOM, espacios, sin espacios al final, salto de línea final); idioma y organización del código en [docs/convenciones.md](docs/convenciones.md) |
| `pnpm test` | Tests unitarios y de componentes (Vitest), en modo vigilancia; `pnpm test run`, una sola pasada, y con `CI=true` (la CI), una pasada con cobertura |
| `pnpm test:coverage` | Una pasada con cobertura: resumen en la consola e informe en `coverage/` (HTML y `lcov.info`) |
| `pnpm test:e2e` | Tests de punta a punta (Playwright) contra el build servido, con la API simulada |

## Documentación

- [Stack y estructura](docs/arquitectura.md): las librerías, sus versiones y para qué se usa cada una, y qué hay en cada carpeta
- [Diseño](docs/diseno.md): temas claro y oscuro, colores y tipografía, «Mi suscripción» y el cobro por equipo, el menú de la cuenta, nada desbordado de 280 a 2560 px, los avisos y el fondo
- [Navegación y datos](docs/navegacion-y-datos.md): Volver, errores, «Actualizando», sesión, contraseña y verificación, app instalable y push, temporada, peticiones y carga, directo y buscador
- [Textos legales](docs/textos-legales.md): privacidad, condiciones y cookies, fuentes de datos, licencias del software de terceros y el pie
- [Flujos de prueba](docs/flujos-de-prueba.md): recorridos para probar la app a mano: club, cuerpo técnico, jugador, sin club, sin cuenta, administración y FakeDatos
- [Tests](docs/tests.md): unitarios y de componentes (Vitest) y de punta a punta (Playwright con la API simulada)
- [Docker](docs/docker.md): la imagen de la web con Nginx, Start-Docker.ps1, el aviso «Actualizando» y abrirla desde el móvil
- [CI/CD](docs/ci-cd.md): cuándo corre la CI, `main` protegida, el despliegue con la imagen en GHCR, volver a una versión y cómo encender el despliegue
- [Siguientes pasos sugeridos](docs/siguientes-pasos.md): lo que queda por hacer
- [Convenciones](docs/convenciones.md): idioma, formato y cómo se organiza el código
