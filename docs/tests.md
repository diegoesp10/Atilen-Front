# Tests

**Unitarios y de componentes** (Vitest + Vue Test Utils + happy-dom): junto al código, en `src/**/__tests__/*.spec.ts`
(y los del build, en `build/__tests__/`).
`src/test/setup.ts` deja cada test limpio (Pinia nuevo, almacenamiento vacío y `fetch` que falla: ningún test sale a
la red) y `src/test/factories.ts` fabrica los datos de la API (equipos, partidos, sesiones con su token...). La API
se simula con `vi.spyOn(api.recurso, 'funcion')`, y los reintentos y esperas con `vi.useFakeTimers()`. La zona horaria
es la de Madrid (`vitest.config.ts`), para que las fechas salgan igual en cualquier máquina. Cubren la capa de
llamadas (`api/http.ts`, `api/videoUpload.ts`), los stores, las guardas del router y lo más delicado de actas,
convocatorias, entrenamientos, vídeos y taquilla. El type-check de `pnpm build` incluye los tests
(`tsconfig.vitest.json`).

**De punta a punta** (Playwright), en `e2e/`: `pnpm test:e2e` hace el build con `--mode e2e` (`.env.e2e`: la API en
`api.e2e.test`, un dominio que no existe) en `dist-e2e/`, lo sirve en el puerto 4173 y abre Chromium de escritorio y
de móvil. Cada test dice qué responde la API (`e2e/support/mockApi.ts`), así que no hace falta el backend ni una base
de datos, y comprueba lo que la web le manda. La primera vez hay que instalar el navegador:
`pnpm exec playwright install chromium` (en Linux, con `--with-deps`). Con `E2E_BASE_URL` se prueba contra una web
ya servida (construida también con `--mode e2e`). Si algo falla, la traza y la captura quedan en `test-results/` (y el informe, en CI, en
`playwright-report/`).

Para que no fallen a veces: lo que se lee de la página, con aserciones que esperan (`expect.poll`, `toBeVisible`...),
porque una tarjeta ya visible puede seguir cargando sus filas (`LoadingState`). En las páginas en directo, con
`page.clock.install()`, el reloj se adelanta hasta que se cumple lo esperado (`fastForwardUntil` en
`e2e/plantilla-fichas.spec.ts`): `useLivePoll` programa la siguiente pregunta cuando acaba la anterior, y un solo salto
puede llegar antes de que exista. Y cada llamada que hace la página tiene su respuesta en el test: un componente nuevo
que pregunta algo deja una llamada sin responder (`api.unhandled`) y el test que la vigila falla.

Sin cobertura: `api.setOffline(true)` corta la API simulada y avisa al navegador (`offline` / `online`), como en
`e2e/taquilla.spec.ts` y `e2e/acta-sin-cobertura.spec.ts` (el acta interna: lo escrito sigue al recargar, queda pendiente
y se manda sola, el choque de dos técnicos, la página abierta con la copia del móvil, el partido en juego sin resultado
con el aviso de que falta el acta oficial y el acta que se abre sola a la hora del partido con `page.clock`, en el
ordenador y en el móvil).
El service worker está fuera en los tests (`serviceWorkers: 'block'`) salvo en el de «Preparar para el campo», que lo
deja entrar (`test.use({ serviceWorkers: 'allow' })`): guarda el acta y la app, abre la página sin conexión de verdad
(el service worker la saca de su caché, con `/field-files.json` del build), apunta y lo manda al volver.

**Accesibilidad**, comprobada en el navegador y no en un comentario (desde el 10-12-2026): `e2e/accesibilidad.spec.ts`
abre las páginas públicas y el panel de un club y pasa axe (`@axe-core/playwright`, reglas de WCAG 2.2 A y AA, contraste
incluido) en el tema oscuro y en el claro, en el ordenador y en el móvil; en el móvil comprueba además que nada de lo
que se pulsa baje de 44 × 44 px de zona táctil (`smallTapTargets` cuenta el `::after` de `.tap-target` y la etiqueta de
una casilla, y deja fuera los enlaces dentro de una frase). Las piezas, en `e2e/support/accessibility.ts`; las páginas
y su espera (`settled`: sin raya de carga, sin esqueletos y sin nada a medio aparecer, que un contraste medido a mitad de
un fundido no vale), en `e2e/support/pages.ts`. `e2e/lighthouse.spec.ts` pasa Lighthouse por las páginas públicas en
modo instantánea (`e2e/support/lighthouse.ts`): Playwright abre la página con la API simulada en un Chromium con el
puerto de depuración y Lighthouse entra por él (con `puppeteer-core`) y revisa lo que hay sin volver a navegar; pide 100
en accesibilidad, buenas prácticas y SEO y, si falla, dice qué auditoría. Salta `robots-txt`: Lighthouse lo descarga con
un margen fijo de 2 s y, con la máquina cargada, falla aunque el fichero esté bien; en su lugar, `src/__tests__/robots.spec.ts`
comprueba que es válido y no aparta ninguna página pública, y una prueba de `e2e/lighthouse.spec.ts`, que se sirve como
texto. El rendimiento no se mide: con la API simulada y una máquina de la CI, la cifra no diría nada. Lighthouse ya no tiene categoría de app instalable (la quitó en la
versión 12): eso lo vigila `src/__tests__/manifest.spec.ts`. Los iconos de los accesos directos y las capturas del
manifiesto se vuelven a sacar con `pnpm pwa:assets` (`playwright.pwa.config.ts`, fuera de `pnpm test:e2e`).

**Nada desbordado a 360 px** (`e2e/estrecho.spec.ts`, en el ordenador y con el dedo): las gráficas de «Aciertos de la
previa» (cada `AppChart` es un `div` con `role="img"` y su nombre) y el calendario de la agenda del club, con una semana
cargada de entrenamientos y partidos de dos equipos, caben en un móvil de 360 px: la página no se desplaza de lado y
ninguna gráfica ni nada de la agenda sobresale por la derecha.

**Las páginas de enlace con código** (`e2e/enlaces-con-codigo.spec.ts`, en el ordenador y con el dedo): la contraseña
nueva, verificar la cuenta, la invitación, el código del técnico, el pase, el pago y la puerta de la taquilla, cada una en
todos sus estados (40: enlace válido, usado o incompleto, la API que falla, tarjeta rechazada, taquilla sin abrir, abierta
o cerrada…) y con nombres y correos largos. De 280 a 2560 px, `pageLayoutIssues` (`e2e/support/layout.ts`) no encuentra
nada que se salga de su tarjeta, ninguna palabra ni importe partido y nada cortado con «…» ni dentro de un campo; con el
dedo, además, todo mide 44 px y pasa axe. Para añadir un estado basta una línea en `SCENARIOS`.

**La administración** (`e2e/administracion.spec.ts`, en el ordenador y con el dedo): los quince apartados de `/jobs` y las
ventanas que abren (el análisis de un vídeo, la invitación a quien pide el piloto y los formularios de cookies, lesiones y
sitios del cuerpo), con lo que responde la API en `e2e/support/admin.ts`: nombres, correos y códigos largos con los tipos
de la web (`@/types/api`), así que un campo nuevo en un tipo no deja compilar la prueba hasta que se pone. Mira lo mismo que las
páginas de enlace con código y, además, que ninguna tabla pise la columna de al lado ni haya que desplazar nada de lado
(`se-desplaza`). Aparte, que una tabla que no cabe se ve en fichas y se ordena, y que la lista de gente en sesión no salta
arriba al refrescarse. Un apartado nuevo es una línea en `SECTIONS` y su respuesta en `adminHandlers`.

**El pie, lo último que se ve** (`e2e/pie.spec.ts`, en el ordenador y con el dedo): en una página corta (la de «no
existe») y en una larga (la privacidad), de 280 a 2560 px, la página no rebota (`overscroll-behavior-y: none` en la
raíz) y, bajada hasta el final, el pie queda pegado al borde de abajo, sin nada (ni el césped) por debajo. Con el dedo el
desplazamiento llega en otro fotograma, y la barra de abajo aparece en el siguiente y alarga el pie: la prueba insiste
(`expect.poll`) hasta que no queda nada por bajar y el pie toca el borde.

**La barra de abajo** (`e2e/barra-de-abajo.spec.ts`; el reparto de cada cuenta, en
`components/layout/nav/__tests__/mainNav.spec.ts`): en el móvil, el club lleva abajo «Mi club», «Agenda», «Pases» y
«Taquilla», con su icono, y «Más» (con la liga abierta, marcado) sube la hoja con «Equipos», «Liga» y «Árbitros», la
temporada y la cuenta; elegir navega y la cierra, y Escape también, con el foco de vuelta en «Más». El jugador con equipo
lleva su panel, su plantilla, los partidos y la agenda. Sin sesión, «Inicio» y lo público, «Entrar» siempre arriba y
«Darme de alta» en «Más» cuando a 280 px no cabe. En el escritorio no hay barra; en un portátil donde los diez apartados
del jugador no caben, bajan los apartados pero la cuenta y la temporada siguen arriba. De 280 a 1023 px y en una tablet
en horizontal con el dedo, nada se sale, cada hueco mide al menos 44 px, ningún rótulo se sale del suyo y la barra no
tapa el pie. Con el dedo, mientras se escribe en un campo, se esconde para dejar sitio al teclado.

Una composición que importa se comprueba midiendo las cajas (`boundingBox`) en varias anchuras, de 280 a 2560 px: la
cabecera de la ficha del equipo (`e2e/ficha-equipo.spec.ts`) mira que el escudo vaya a la izquierda y entero, el nombre
a su lado con el subtítulo alineado, «Vincular a mi club» a la derecha (en el móvil, debajo) y que nada se salga; la de
«Mi club» (`e2e/mi-club.spec.ts`), lo mismo con el buscador y que el escudo lleve a Configuración, y que a 280 px el
estado, el código y la validez de un nombramiento vayan bajo el técnico, con la fecha que se cambia ahí y la tabla sin
desplazarse, y a 768 px de vuelta en su columna con lo escrito; y la taquilla del club (`e2e/taquilla-club.spec.ts`,
también en móvil), que el selector de equipo y la ventana de exportar no se salgan, además del cambio de equipo (en la
dirección), «Añadir equipos al club», la descarga con su nombre y, con el dedo, los partidos del mes en lista, cada uno
de 44 px de alto, que se eligen tocándolos. El cobro por
equipo y el espacio de cada equipo (`e2e/equipos-y-espacio.spec.ts`): ampliar el espacio de un equipo y añadir técnicos
con la licencia pagada (el diálogo dice lo que se cobra hoy y el aviso, lo cobrado), y la página de espacio abierta desde
un aviso con `?equipo=`, todo sin salirse de 280 a 2560 px. El «Registro de actividad» de la administración
(`e2e/registro-actividad.spec.ts`): lo que enseña cada entrada, que los filtros y las páginas se piden al servidor y, con
un Pixel 7 dentro del grupo, axe, la zona táctil y que no se salga a 412 ni a 280 px. «Tus datos» en la Configuración
de un club (`e2e/mis-datos.spec.ts`): el ZIP se guarda con su nombre y tal cual lo manda la API, el aviso flotante lo
confirma y, al pedirlo otra vez, el límite va en otro aviso; en el móvil, axe, la zona táctil de toda la página y sin
salirse a 412 ni a 280 px. «Darme de baja» de un técnico (`e2e/darme-de-baja.spec.ts`): la pide con su contraseña
tras confirmarlo, la web olvida la sesión sin «Salir» y «Entrar» trae el email y la fecha; al volver a entrar, la API
responde que está pendiente y «Cancelar la baja» entra con lo escrito; en el móvil, axe, la zona táctil y sin salirse a
412 ni a 280 px. «Entrar con huella o cara» (`e2e/huella-o-cara.spec.ts`) con un autenticador virtual del navegador
(`WebAuthn.addVirtualAuthenticator` por CDP: huella aceptada sin tocar nada): un técnico añade el dispositivo en la
Configuración con su contraseña y el nombre propuesto, la API simulada comprueba el reto, la web y el usuario de lo que
firma el navegador y, tras olvidar la sesión, entra con el botón sin escribir la contraseña; con la contraseña mal no se
crea nada, y sin passkey en el dispositivo «Entrar» sigue como siempre, sin avisos. Las piezas, con Vitest:
`utils/passkeys` (conversión y fallos), `PasskeysCard` y `loginPasskey` (el botón, el autocompletado y una IP sin él).
Un fichero de la API simulada se responde con `file(tipo, contenido)` de `mockApi`; lo que
no pasa por `mockApi`, como el escudo, lo sirve un `page.route` propio registrado después (gana la última ruta).
