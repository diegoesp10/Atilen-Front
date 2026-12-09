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

## Stack

- Vue 3.5 (`<script setup>`) + TypeScript estricto (`vue-tsc -b`)
- Vite 8 (Rolldown), con tres complementos propios en `vite.config.ts`: precarga de la fuente, las licencias del
  software de terceros (`build/thirdPartyLicenses.ts`, ver «Textos legales») y un `.gz` de cada archivo de texto del
  build, que Nginx sirve tal cual
- Tailwind CSS 4 (configuración CSS-first en `src/style.css`)
- Pinia (sesión, temporada, avisos, ajustes, consentimiento…), Vue Router (guardas `requiresAuth`, `guestOnly` y
  `profileOnly`, rutas anidadas para la plantilla) y VueUse
- [Apache ECharts 6](https://echarts.apache.org) con [vue-echarts 8](https://vue-echarts.dev) para los gráficos: solo
  se registran los tipos que se usan (`src/charts/setup.ts`), con un tema por cada tema de la interfaz
  (`src/charts/theme.ts`) y en un chunk aparte que solo se descarga en las páginas con gráficos
- [FullCalendar 7](https://fullcalendar.io) (`@fullcalendar/vue3`, con `temporal-polyfill`) para las agendas (la del
  técnico y la del club), también en su propio chunk
- [Plyr](https://plyr.io) para el reproductor de vídeo, jsPDF para el acta en papel y `qrcode` para el QR del segundo
  factor del administrador
- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) para recortar en el navegador la foto de la ficha: modelo en
  `public/models` y motor WASM en `public/vendor/mediapipe`, servidos desde la propia web
- Los iconos de Font Awesome 7 (`@fortawesome/free-solid-svg-icons`): `src/icons.ts` lista solo los que se usan y los
  pinta su propio `<Icon icon="chevron-down" />`, sin el núcleo de Font Awesome ni su componente de Vue; y la tipografía
  **Archivo**, también servida desde la propia web (`@fontsource-variable/archivo`)

Solo dependencias con licencia libre para publicar y vender el servicio: MIT o Apache 2.0 (la fuente, OFL 1.1; los
iconos, CC BY 4.0). Nada de pago ni copyleft.

## Diseño

Tema **claro y oscuro** (`src/style.css`): todos los colores son variables CSS (`--t-*`) con un valor por tema, y las
utilidades de Tailwind apuntan a ellas (`@theme inline`), así que las vistas no saben de temas. Con cuenta, el tema se
elige en «Apariencia» del menú de la cuenta (abajo) o en su configuración (`ThemeSettingsCard`, un `ChoiceToggle` con Claro,
Oscuro y «Como el sistema»; las dos listas salen de `components/settings/options.ts`): en *Configuración* el club, el técnico
y el administrador, y el jugador en *Mi perfil*. Sin sesión, la cabecera lleva un sol o una luna delante de «Entrar» (`components/layout/ThemeToggle.vue`, que
pasa al tema contrario del que se ve con `settings.toggleTheme`), y con la hamburguesa, la línea «Tema claro» / «Tema
oscuro» del menú; con sesión no sale. Se guarda en el dispositivo (`stores/settings.ts`, atributo `data-theme`
en `<html>`, fijado antes de pintar desde `public/theme-init.js` para evitar parpadeos) y, sin elección, es el oscuro.
La escala `slate` es la escala de grises de la interfaz (slate-900 texto principal, slate-500 secundario, slate-200
líneas, slate-50 relleno sutil), `brand-*` es el azul de la marca y `surface`/`line`/`canvas` las superficies. Lo que
tiene significado va siempre por su token y nunca por un tono de Tailwind: estados (`danger`, `warning`, `success`,
`info`, con sus variantes `-strong`, `-soft` y `-line`), resultados (`win`, `draw`, `loss`), lo tuyo (`own`), el titular
(`starter`), `gold` y `scrim`.
`scripts/check-palette.mjs` hace fallar el build si aparece otro tono: los colores de categoría (tipos de ejercicio,
local y visitante…) se justifican allí uno a uno.

Tipografía: **Archivo** (variable) para todo; titulares y etiquetas la estrechan (`font-display`) y las cifras grandes
usan números tabulares (`font-figures`). La letra más pequeña es `text-2xs` (11 px). Hay tres anchos de página:
`max-w-narrow` (formularios y listas de una columna), `max-w-medium` (páginas de dos columnas, como el buscador o el
pago) y `max-w-page` (el marco de todo lo demás, hasta 2240 px: en pantallas de hasta ese ancho el contenido va de
lado a lado con el mismo margen que la cabecera, y en una de 2560 px quedan 200 px de fondo a cada lado). La
cabecera no lleva marco y ocupa todo el ancho. En una pantalla ancha la marca va a la izquierda del todo, la cuenta a la
derecha del todo, y el menú, centrado en la pantalla. Para eso es una rejilla 1fr / auto / 1fr: si el lado
más ancho no cabe en su mitad, el menú se aparta del centro lo justo. El sitio de sobra es para el menú, el nombre de la
marca y el buscador.

**Mi suscripción** (`/mi-suscripcion`, `views/subscription/MySubscriptionView.vue`, 09-12-2026), desde el menú de la
cuenta del club y del técnico (al jugador el router le lleva a «Mi perfil»). Una sola petición,
`api.licensing.subscription()` (`GET /api/licensing/subscription`, tipos en `types/subscription.ts`), y un panel según
quién la tiene, con las tarjetas en `components/licensing/subscription/` y sus textos y cuentas aparte, en
`subscriptionView.ts` (con sus pruebas). **Club** (`ClubSubscriptionPanel`): `ClubLicenseSummary` (estado, plan, barra del
periodo, próximo cobro, cambios para la renovación; contratar o renovar, «Técnicos y facturación» y cancelar o reactivar la
renovación, que devuelve la licencia y repinta todas las tarjetas; dice para cuántos técnicos es la licencia, en todos
los equipos: en teoría, un equipo con su entrenador por cada una), `SubscriptionItemsCard` («Tus licencias»: la de club,
sus equipos, las de técnico, el total con las que están en uso y libres, y el espacio, con su precio por periodo si está
contratada), `ClubStorageCard` (el espacio de cada equipo con `TeamStorageItem` y «Qué ocupa cada partido»),
`ClubHighlightsCard` (las de sus jugadores y las del cuerpo técnico que cubre ahora) y
`SubscriptionStaffCard` (por equipo, quién ocupa cada licencia de técnico, canjeado o pendiente, y «Nombrar a un técnico»
o, con todas ocupadas, qué hace falta). **Técnico** (`CoachSubscriptionPanel`): solo lo suyo, nunca precios del club ni el
resto del cuerpo técnico (la API ya no lo manda). `CoachClubCoverCard` por cada club que le cubre (hasta cuándo, sus equipos
con la función y las fechas del nombramiento y «Abrir la plantilla», y el espacio de vídeo de cada uno de sus equipos, nunca el de los demás),
`CoachIndividualCard` (su licencia individual o que le cubre el club) y `CoachHighlightsCard` (sus jugadas guardadas de
las que puede tener). En *Mi club*, `LicensePanel` se queda en corto: estado, días, técnicos nombrados, espacio ocupado entre todos los
equipos (y cuántos no tienen sitio) y el botón «Mi suscripción».

**Cobro por equipo y al momento** (desde el 09-12-2026): la licencia de club lleva un equipo (`catalog.includedTeams`) y
paga aparte cada uno más (`catalog.team`), sus técnicos y las ampliaciones de espacio de cada equipo. `plans.ts` reúne las
cuentas: `billedTeamsOf` (los equipos que se pagan, la misma cuenta que la API), `LicenseAddOns` (técnicos, equipos de
más y ampliaciones), `currentAddOns` y `renewalAddOns` (lo de ahora y lo de la renovación, con lo quitado fuera),
`subscriptionPrice`, `subscriptionLabel`, `addOnProration` (la parte que queda hasta la renovación, contando hoy, la
misma cuenta que la API; 0 en la prueba) y `chargeNotice`, que dice lo cobrado (`chargedNowCents`, que devuelven los
cambios de técnicos, de equipos y de ampliaciones) o que entra en el primer cobro. Antes de cada cambio, el diálogo de
confirmación dice lo que se cobrará hoy con el método de pago guardado y lo que se pagará desde la renovación; al vincular
o quitar un equipo (en *Mi club* y en la ficha del equipo) lo hace `teamBilling.ts`, que con la renovación cancelada no
deja añadir equipos.

**Menú de la cuenta** (`components/layout/account/`): con sesión, la cara de la cuenta (`AccountAvatar`: el escudo del
club, la foto del jugador o del técnico, o el icono; solo en el botón, no se repite dentro) despliega `AccountMenu` y,
dentro, `AccountMenuPanel`: arriba el email con el que se entra (`auth.email`, que sale del token de la sesión) y debajo
quién es (nombre, tipo de cuenta y su equipo, también en el título del botón), cada uno en una sola línea (`ui/FitText`:
si no cabe, la letra encoge hasta 9 px y, si ni así, se corta con «…» y el texto entero va en el título); luego «Mi perfil» (técnico y jugador), «Mi suscripción» (club y técnico), «Configuración», «Apariencia» (el tema) e
«Idioma» (`MenuSubmenu`, una lista al lado, a la izquierda, con la elegida marcada), y «Cerrar sesión» en rojo, que
`AppShell` confirma antes de cerrar. El administrador tiene el mismo menú tras «Administrador», con «Actualizar» (solo
en `/jobs`) y «Configuración», sin su nombre. «Idioma» solo ofrece el español: la lista está preparada en
`components/settings/options.ts` (`LANGUAGE_OPTIONS`) para cuando haya traducciones, y elegirlo aún no guarda nada.
Teclado: Enter, espacio o la flecha abajo abren el menú en su primera opción; las flechas recorren el nivel (`menuKeys.ts`,
con `data-menu-level` y `data-menu-item`), la derecha abre un submenú en la opción marcada, la izquierda y Escape lo
cierran, y Escape cierra el menú y vuelve al botón. En el menú ☰ va el mismo panel (`inline`): los submenús se abren
debajo, como un grupo de opciones, con la elegida a la vista. Estilos: `.menu-panel`, `.menu-item` y `.menu-separator`
en `style.css`.

La regla es que nada se desborde ni se corte con «…», de 280 a 2560 px de ancho: la cabecera (`AppShell`) mide lo que
cabe con `useFit` y pasa de buscador ancho a lupa y de menú a hamburguesa; las pestañas son `ResponsiveTabs` (se pliegan
en un menú) y las tablas que tienen que caber, `FitBox`. Para elegir: `SearchSelect` es el desplegable con buscador
(grupos y teclado) que sustituye a los `<select>` nativos; `ChoiceToggle`, la opción entre pocas (en fila o en
rejilla); `SearchCombobox`, el buscador que no toca la lista de debajo. Una liga se elige siempre igual, con
`TerritoryLeagueSelect` (`components/competitions`): dos `SearchSelect`, «Ámbito» (Nacional o la comunidad que la
organiza) y «Liga» (solo las de ese ámbito), uno al lado del otro si su caja da para los dos (`@container`) y si no, uno
debajo del otro. Los ámbitos salen de las propias ligas que manda la API (`CompetitionDto.territory`, con
`competitionOptions` y `optionsInTerritory` de `utils/territories.ts`), nunca de una lista fija: una comunidad nueva
aparece sola en cuanto el backend tiene ligas suyas. Al cambiar de ámbito se elige la primera liga del nuevo, que es la
de tu club si la tiene (van arriba, con «Tu club»); de entrada, la primera de la lista. Lo usan Liga (sus tres
pestañas), Equipos, la jornada y el previsor de la portada y, con «Categoría», Árbitros. Las tablas se ordenan con `useSort` +
`SortHeader` (si `FitBox` las pasa a fichas, con el «Ordenar por» de `SortPicker`) y las listas de jugadores se pueden agrupar por posición (`GroupByPositionToggle`). Iconos de **Font
Awesome** (`src/icons.ts`). Los escudos (`TeamCrest`) van en un círculo claro en listas y fichas; dentro de los eventos
de los calendarios, con `bare`, enteros y sin círculo, sobre el color del evento (la API ya los sirve sin el fondo
blanco pintado). En la cabecera de la ficha de cada equipo y en la de «Mi club» el escudo va a la izquierda y el
nombre, la insignia y el subtítulo a su lado, con las acciones a la derecha (en el móvil, debajo): hueco `leading` de
`PageHeader` con `TeamCrest size="xl" shape="tile" decorative`, una tesela cuadrada de esquinas redondeadas de 64 px
(80 desde sm) donde el escudo se ve entero, sin que un círculo le recorte las puntas. En «Mi club» el escudo es además
un enlace a Configuración, donde se cambia (con `aria-label`, porque el escudo va sin texto). Las cuentas verificadas (las que han aceptado el correo del alta) llevan junto a su nombre
`VerifiedBadge` (`components/clubs`): un sello azul propio con su tic que, al pasar el ratón o al pulsarlo, abre una
tarjeta con «Club verificado», «Técnico verificado» o «Jugador verificado» (`kind`) y desde cuándo lo está
(`verifiedAt` / `clubVerifiedAt` de la API). Los clubes, en el buscador (clubes y equipos), en Equipos, en el título de la
ficha de cada equipo y del panel del club (hueco `title-badge` de `PageHeader`, pegado a la última palabra) y en el
desplegable del alta; jugadores y técnicos, en el buscador, tras el apellido en su ficha (hueco `name-badge` de
`PlayerHeroCard`: ficha pública, perfil interno, «Mi panel» y perfil del técnico), en la plantilla y en el cuerpo técnico
de cada equipo. Dentro de un enlace o de una fila que se pulsa (`in-link`) no es un botón y pulsarlo abre la tarjeta sin
seguir el enlace.

**Avisos**: cuatro sitios, cada uno para lo suyo, y todo aviso se pulsa para ir a donde está.
- **Bajo la cabecera**, solo lo que hay que tener presente o hacer ya: el «Modo administrador» y «Estás viendo la
  temporada…» (dicen en qué vista estás) y «Sin licencia vigente» (`LicenseBanner`: la licencia caducada bloquea lo
  privado hasta renovarla).
- **La campanita** (`components/alerts/AlertBell.vue`), todo lo demás: los avisos del servidor (`stores/alerts.ts`) y,
  arriba de todo, los que salen del estado de la cuenta mientras apliquen (`stores/accountNotices.ts`, con los textos en
  `utils/accountNotices.ts` y cada uno pintado por `AccountNoticeItem`): «Verifica tu cuenta», con su acción «Mandarme
  otro correo» / «Mandarlo otra vez» en el propio aviso (`ResendVerificationAction`), y, al técnico y al jugador, que la
  prueba de su club acaba en una semana o menos (al club y a quien tiene licencia individual se lo dice el servidor).
  Cuentan en el número de la campanita, del título de la pestaña y del icono de la app (`useUnreadBadge`) hasta que se
  abre; lo visto se recuerda solo en memoria, así que al recargar lo que sigue pendiente vuelve a contar. La campanita
  enseña **solo lo nuevo**: lo que no se había visto al abrirla sigue a la vista mientras está abierta y, a la próxima,
  ya no sale (ni plegado: no hay «Ver anteriores»); todo queda en «Avisos», al pie («Ver todos los avisos»). Cada aviso se
  pulsa: los del servidor llevan a su `link` (la convocatoria, la sanción, el pase...) y quedan leídos (`useOpenAlert`,
  con `alertTarget` de `utils/alertKinds.ts`, que reúne además el icono y la etiqueta de cada tipo); los de la cuenta,
  a su ficha en «Avisos» (`alertsPageFor(key)`; su título es un enlace que cubre el aviso, y su botón y su «i» van por
  encima y no navegan). Al pie, «Ver todos los avisos». Las «i» y los avisos flotantes van a `<body>` (`data-popover`,
  `data-toast-host`): pulsarlos no cierra la campanita, y el Escape de una «i» cierra solo la explicación.
- **La página «Avisos»** (`/avisos`, `views/AlertsView.vue`, de cualquier cuenta con sesión, no del administrador):
  lo de la campanita entero. Arriba, «Tu cuenta», cada aviso de la cuenta en una ficha (`AccountNoticeCard`) con lo que
  hay que hacer paso a paso (`steps` de `utils/accountNotices.ts`) y su botón (`accountNoticeActions.ts`, el mismo que en
  la campanita); debajo, «Lo que te ha llegado» (`AlertCard`): los nuevos y los anteriores (los 50 nuevos y los 20
  anteriores que da `GET /api/alerts`), enteros, con su fecha, su último día o «Resuelto», el filtro «Todos / Sin leer»
  y «Marcar todo como leído». Entrar es verlos, como abrir la campanita. `?ver=` (la clave de uno de la cuenta o el id
  de uno del servidor) señala el que se pulsó: lo recuadra, baja hasta él y le pone el foco; la ruta no mueve el scroll
  con él (`scrollBehavior`) porque los datos pueden llegar después. No es `?aviso=`: ese es el de las notificaciones push
  (`pwa.ts`), que lo marca como leído y lo quita de la dirección.
- **Avisos flotantes** (toasts) para confirmar lo que se acaba de hacer o decir que no se ha podido: `useToast()`
  (`composables/useToast.ts`, `toast.success/info/warning/error(mensaje, { title, durationMs, key })`, también fuera de
  componentes, como `confirmDialog`) y `ToastHost`, montado una vez en `AppShell`. Arriba a la izquierda, justo bajo la
  cabecera y alineados con su contenido (a lo ancho en el móvil), y por encima de las ventanas abiertas; el más nuevo
  arriba. En el móvil el panel de la campanita se abre en ese mismo sitio: mientras está abierto
  (`useKeepToastsOffTop`, de `composables/useToastPlacement.ts`) salen abajo, el más nuevo abajo y por encima del panel
  de la subida y del aviso de cookies, y no vuelven arriba hasta que no queda ninguno a la vista. Como mucho 4 a la vez, y el mismo aviso (o la misma `key`) sustituye al anterior en vez de apilarse. Se van
  solos (5 s las confirmaciones, 8 s avisos y errores; `durationMs: null` para que solo se cierren con la X) y su tiempo
  se para con el ratón encima, el foco dentro o la pestaña oculta; la raya de abajo enseña lo que queda. Lectores de
  pantalla: la lista (`<ol>` «Notificaciones») se puede recorrer, y lo que se anuncia va por dos zonas vivas fijas, una
  cortés (`role="status"`) para confirmaciones y otra urgente (`role="alert"`) para avisos y errores. El primero:
  «Correo enviado a…» al pedir otro correo de verificación (`useResendVerification`, con el límite de la API en uno de
  aviso).

Fondo fijo: `components/backgrounds/GrassField.vue`, una imagen de césped (`public/textures/grass`, generada con IA para
la app; ver su `LICENSE.txt`) que aparece cuando el navegador está ocioso y, en escritorio, se mueve con el viento con
un shader de WebGL 2 escrito a mano (`grassWind.ts`, sin librerías); se queda quieta con «reducir movimiento», en pantallas pequeñas o táctiles, con poca memoria o
sin WebGL 2, se para con una ventana abierta o tras 20 s sin actividad, y con «ahorro de datos» no se carga. Las
pantallas de acceso (`AuthPanel`) llevan la pizarra táctica de `AuthPitchPlay`, una jugada que se dibuja sola en bucle;
lo que ofrece la app está en «Qué incluye» (`AppFeaturesInfo`), en *Darme de alta*. El logotipo (`BrandMark`, el mismo dibujo
que `public/favicon.svg`) es una A dorada cuyo travesaño es un balón, en el punto de saque de un campo azul; animado
(una órbita que gira y se alarga y se acorta, el balón que rueda y un latido leve) hace de indicador de carga
(`LoadingState`, `LoadingBar`) y encabeza las páginas de error (`ErrorPage`). Todo lo que dice «cargando» va al mismo
ritmo tranquilo, una respiración de 2,4 s (`--loader-breath` y `--loader-ease` en `style.css`): el logotipo, el brillo
de los esqueletos (`.skeleton`), la barra de arriba de `LoadingBar` (un carril tenue que cruza un destello acelerando y
frenando) y `.busy-spinner`, el único anillo de carga de la app (el de `v-busy` en los botones y en los pasos de una
espera: un aro tenue con un arco que gira a velocidad constante y crece y mengua en cada vuelta; toma el color del
texto y vale a cualquier tamaño). Mientras llegan los datos, `LoadingState` pinta en su sitio el logotipo con lo que se
está cargando y el esqueleto con la forma de lo que viene (ver «Carga» en *Navegación y datos*). Lo que se recarga con
datos a la vista se atenúa (`.is-refreshing`, tras 120 ms para no parpadear) en vez de desaparecer, y `useSmoothSwap` cambia el contenido de una caja
sin que salte: lleva la altura de la anterior a la nueva y termina con un fundido corto (nada de eso con
`prefers-reduced-motion`). Los gráficos tienen un tema de ECharts por cada tema de la interfaz (`charts/theme.ts`).

## Navegación y datos

- **Volver**: toda página que no es principal (`meta.root`) ni de error muestra en el marco un único botón «Volver»
  (`BackButton`): vuelve al estado anterior del historial del router o, si se entró por URL, a donde diga la página
  (`useBackFallback`) o a la ruta padre. Al volver, el scroll espera a que la página llegue a donde estaba.
- **Errores**: `useAsync` lleva a `/error/servidor` cuando la API no responde o falla (5xx) y a la página 404 cuando el
  recurso no existe; las dos (`ErrorPage`) usan el logotipo animado y ofrecen reintentar, volver o ir al inicio. Una
  dirección con un id que no es un GUID va directa al 404. Tras desplegar una versión nueva, una pestaña abierta con la
  anterior se recarga una vez sola.
- **Actualizando** (09-12-2026): mientras se publica una versión nueva, la app no está caída sino «actualizando», y no
  va a la página de error. Estado global en `stores/appStatus.ts` (`live` o `updating`, con desde cuándo y cuánto se
  calcula que tarda); lo enciende `http.ts` al recibir el 503 marcado de la web (cabecera `X-Atilen-Status: updating`,
  `api/appStatus.ts`), que falla con el código `app.updating` (`isUpdatingError`; `useAsync` no lo lleva a
  `/error/servidor`), y también la pregunta a `/app-status.json` al arrancar y desde la página de error. Entonces toda
  ruta lleva a `/actualizando` (`router/updatingGuard.ts`, recordando la página en `?volver=`; desde la de error, la que
  falló), una página a pantalla completa sin la cabecera (`meta.bare`), `views/UpdatingView.vue`: el tablero del cuarto
  árbitro (`components/status/SubstitutionBoard.vue`, flechas de cambio y los minutos que faltan), la cuenta atrás, la
  barra y «Probar ahora»; vuelve a preguntar cada 15 s, al llegar al tiempo previsto y al volver a la pestaña, y al
  acabar recarga entera en la página a la que se iba (la versión nueva trae sus ficheros). Los cálculos, aparte, en
  `components/status/updating.ts`. Lo encienden los scripts de despliegue (ver «Docker» y «CI/CD»).
- **Sesión**: token de acceso corto (15 minutos) y cuenta guardados en el navegador; la sesión se renueva sola con una
  cookie HttpOnly que el código de la web no puede leer (`POST /api/auth/refresh`, solo viaja a `/api/auth`). El
  almacén (`stores/auth.ts`, `renew`) renueva un minuto antes de que caduque, al abrir la web con uno caducado (la
  primera navegación lo espera) y, si hace falta, antes de una petición o tras un 401 (`http.ts` la repite una vez).
  Una sola renovación a la vez en todo el navegador (Web Locks): la pestaña que llega después se queda con el token de
  la que ya renovó. Sin conexión se reintenta; si la API ya no la renueva (caducada, cerrada en otro sitio, otra
  contraseña), la sesión termina y se sale de lo privado. «Mantener la sesión iniciada» (al entrar) la deja 30 días
  sin usarla; sin marcar, se cierra al cerrar el navegador. «Cerrar sesión» la cierra en el servidor (`/api/auth/logout`).
  Lo guardado por sesión (caché de lecturas, fotos, selección del comparador) va por `auth.sessionKey`, que no cambia
  al renovar. El administrador no renueva. Una sola sesión por navegador (`stores/sessionSync.ts`): la de una cuenta
  o la del administrador, nunca las dos, y las demás pestañas se enteran.
- **Contraseña olvidada**: «¿Has olvidado tu contraseña?» en «Entrar» (y en la configuración, bajo la contraseña actual)
  lleva a `/recuperar-contrasena`, que pide el enlace (`POST /api/auth/password/forgot`: la respuesta es la misma exista
  o no la cuenta). El enlace del correo abre `/contrasena-nueva#token`: el token va detrás de `#`, así que no llega al
  servidor al abrir la página ni sale en el `Referer`; la página lo saca de la dirección al montarse, comprueba el enlace
  sin gastarlo (`/api/auth/password/reset/check`) y pide la contraseña nueva dos veces con las reglas del alta
  (`PasswordChecklist`). Al guardarla (`/api/auth/password/reset`) la API cierra todas las sesiones de la cuenta: si la de
  este navegador era de esa cuenta, se olvida y se va a «Entrar» con el email escrito y el aviso (en memoria,
  `auth.recoveryEmail` y `auth.passwordReset`, nunca en la dirección ni en el navegador); con otra cuenta dentro, esa sigue.
- **Verificar la cuenta**: al terminar el alta llega al correo un enlace a `/verificar-cuenta#token` (`VerifyAccountView`,
  sin sesión y con el token tratado igual que el de la contraseña): `POST /api/auth/verify` verifica la cuenta y la página
  enseña la insignia con desde cuándo (si la cuenta de este navegador es esa, `auth.setAccount` la marca ya). Mientras
  `account.verifiedAt` sea null, la campanita lleva arriba el aviso «Verifica tu cuenta» (cuenta en su número hasta que
  se abre; visto, sigue en «Avisos» y vuelve a la campanita al recargar), con el correo de la cuenta (el del token, `auth.email`), el porqué en la «i» y «Mandarme otro correo»
  (`POST /api/auth/verification`); ya no hay banda bajo la cabecera. Pulsarlo lleva a su ficha en «Avisos»
  (`/avisos?ver=verify-account`), con los pasos y el mismo botón. En Configuración (club y técnico) y en la de «Mi
  perfil» (jugador) va además `AccountVerificationCard`, «Verifica tu cuenta», con el aviso, a qué correo llega y
  «Mandarme el correo»; al volver a la pestaña pide la cuenta otra vez (`refreshAccount`) y, si ya está verificada, se
  va. Los dos piden el correo con `useResendVerification` y comparten lo pedido (`stores/accountVerification.ts`: tras
  pedirlo, los dos dicen a qué correo salió y ofrecen «Mandarlo otra vez»). Lo que pasa lo dice un aviso flotante:
  «Correo enviado a…»; si se pide otro antes de tiempo (uno cada 2 minutos y 5 al día, `auth.verification_too_soon`),
  el texto de la API en uno de aviso; si ya estaba verificada (`auth.already_verified`), uno informativo y el aviso se
  va. Verificada, «Cuenta» (o la ficha de «Mi perfil») dice «Verificada desde el…» con la insignia; si no, «Sin verificar».
- **App instalable**: `public/manifest.webmanifest` (iconos en `public/icons/`, que salen del favicon con
  `node scripts/build-icons.mjs` (Chrome sin ventana); el de la pantalla de inicio del iPhone, en `index.html`) y el
  service worker `public/sw.js`, que `utils/serviceWorker.ts` registra cuando la página ya ha cargado (`src/pwa.ts`,
  desde `main.ts`). Solo guarda la página sin conexión (`public/offline.html`) y su escudo: las
  páginas van siempre a la red (con *navigation preload*, sin esperar a que arranque) y la API y `/media` no pasan por
  él. «Instalar la app» sale cuando el navegador lo ofrece (`beforeinstallprompt`: Chrome, Edge y Android); en iPhone,
  «Añadir a pantalla de inicio» de Safari.
- **Notificaciones push**: `stores/push.ts` sabe cómo están en este navegador (sin soporte, sin https, iPhone fuera de
  la pantalla de inicio o con un iOS anterior al 16.4, servidor sin claves, permiso bloqueado, activadas o no), pide el
  permiso al pulsar (Safari solo lo pide así), suscribe con la clave pública de `/api/push/config` y apunta el
  dispositivo en la cuenta. Ningún paso espera sin límite: el servicio push del navegador tiene 30 s (Chrome y Edge
  tardan de 3 a 5), el navegador 10 s y la API 30 s al apuntar el dispositivo; un fallo del servicio push (`AbortError`)
  se reintenta una vez y, si vuelve a fallar, se dice en castellano (con el arreglo de Brave, que lo trae apagado) y el
  original queda en la consola. Si la suscripción llega cuando ya no se espera, se quita. Mientras tanto, `step` dice
  qué se está haciendo (permiso, conectar, guardar o desactivar). Al abrir la configuración, una suscripción de este
  navegador que la cuenta no tiene se quita; al entrar comprueba de quién es (si era de otra cuenta, la quita) y, si el
  servidor ha cambiado de clave, suscribe de nuevo; «Cerrar sesión» la quita (`auth.$onAction`, en `pwa.ts`).
  `components/settings/PushSettingsCard.vue` («Notificaciones», en Configuración y en «Mi perfil» del jugador) lleva el
  interruptor (al pulsarlo pasa a la posición pedida con un anillo girando y una línea dice el paso), la prueba (si su
  servicio ya no conoce la suscripción, se desactivan y lo dice), los tipos de aviso, los dispositivos e «Instalar la
  app». En las pruebas, `test/fakePush.ts` simula el navegador (permiso, service worker y servicio push). El service
  worker pinta cada push (título, texto y enlace del aviso; con `tag`, el mismo aviso sustituye al anterior) y, al
  tocarlo, abre su página: con
  la app abierta se lo pide por `postMessage` y el router navega sin recargar; si no, abre una ventana. `?aviso=` marca
  el aviso como leído y se quita de la dirección. Si el navegador cambia la suscripción por su cuenta
  (`pushsubscriptionchange`), el service worker manda la nueva a `/api/push/renew` sin sesión; en desarrollo, con la API
  en otro puerto, su dirección le llega en `?api=`.
- **Temporada**: la que se está viendo va en la cabecera (`SeasonSwitcher`) y en cada petición (cabecera `X-Season`);
  cambiarla vuelve a montar la página, y una temporada pasada es de solo consulta.
- **Peticiones**: `src/api/http.ts` comparte las lecturas en vuelo, guarda las respuestas por sesión y las revalida por
  detrás, deja que una página adelante (`prefetch`) lo que va a pedir y dice en la barra de carga (`LoadingBar`) qué se
  está cargando («Guardando el acta…»). Una lectura que no acaba en 20 s se corta y cuenta como sin conexión; las
  escrituras no se cortan, porque podrían haberse hecho igual en la API.
- **Carga**: cada vez que una página, una ficha, una pestaña o un buscador espera datos de la API, en su sitio sale
  `LoadingState` (`components/ui/loading/`) en el mismo momento en que empieza la espera, también si la respuesta llega
  enseguida: el logotipo animado con lo que se está cargando («Cargando la ficha…») y un esqueleto con la forma de lo
  que viene (`shape`: `page`, `profile`, `stats`, `cards`, `table`, `list`, `matches`, `chart`, `lines` o `mark`; una
  forma que solo tiene un sitio va en su hueco, con piezas `.skeleton`). Una vez pintado no se va antes de 500 ms:
  `http()` hace esperar lo que falte a las lecturas que llegan antes, también si fallan (`stores/loading.ts` sabe qué
  indicadores hay a la vista y cuándo se pintaron); si la respuesta llega en el mismo fotograma, como lo que sale de la
  caché, no se llega a ver. Lo que ocupa su sitio entra con un fundido de 280 ms (`useRevealSuccessor`). A los 6 s dice
  que está tardando más de lo normal; la lectura se corta a los 20 s con su aviso, y si a los 25 s sigue sin llegar
  nada, ofrece «Volver a intentarlo» (`@retry` o, sin él, recarga la página). La barra de arriba (`LoadingBar`, con
  `useLoaderGate`) sale también en el momento, al pinchar en un enlace, con el mismo mínimo; su etiqueta flotante solo
  aparece si la espera pasa de 400 ms y no hay un `LoadingState` que ya lo diga. Los paneles que se descargan aparte
  (portada de cada cuenta, apartados de `/jobs`) enseñan el mismo indicador mientras baja su código, y el hueco de un
  gráfico brilla mientras llega ECharts. Todos los tiempos, en `utils/loaderTiming.ts`. No sale en las recargas
  silenciosas de las páginas en directo (`silent`: ni barra ni espera) ni en los botones, que tienen su `v-busy`. Con
  `prefers-reduced-motion`, sin fundidos ni brillos, con el mismo mínimo.
- **En directo**: la convocatoria, el cambio de horario y la página de la plantilla (cada 15 s), la compresión de los
  vídeos y su análisis se ponen al día solos: preguntan solo por una huella o por el avance y piden lo entero cuando
  cambia (`useLivePoll`); con la pestaña oculta no preguntan. En la plantilla, `useSquadSync` junta las dos cosas: tras
  un cambio propio (una posición, una baja, una lesión) vuelve a pedir la plantilla sin barra de carga y sube una
  revisión con la que la temporada, los lesionados, las sanciones y los que están a prueba piden lo suyo en silencio;
  si la huella (`/api/squads/:id/stamp`) no coincide con la del detalle, olvida lo leído (`forgetReads`) y hace lo
  mismo. La taquilla en directo (`useBoxOffice`) pinta cada toque al momento, lo guarda en una cola del
  navegador (`utils/boxOfficeStorage.ts`) y lo manda en lotes con su id (los reintentos no cuentan dos veces); sin cobertura, la cola espera y se manda
  sola al volver (también tras recargar), y la huella, cada 5 s, trae lo de las otras puertas. La campanita (`AlertBell`) es de cualquier cuenta y el latido de presencia (`usePresenceHeartbeat`)
  alimenta «Gente en sesión». Los avisos sin leer salen también fuera de la página (`useUnreadBadge`, en `App.vue`):
  delante del título de la pestaña («(3) Atilen», «(99+)» por encima de 99) y, con la app instalada, en su icono
  (`navigator.setAppBadge`). Con la pestaña oculta no hay latido: cada push que llega, el service worker se lo dice a
  las pestañas abiertas (`postMessage` `tt-alerts`) y `pwa.ts` vuelve a pedir los avisos.
- **Buscador**: `SearchPalette` busca ligas, equipos, clubes, jugadores, técnicos, partidos y tus plantillas; se abre
  con Ctrl+F, ⌘F o «/» y tiene su página en `/buscar` (con cuenta).

## Textos legales

La **política de privacidad** (`/privacidad`), las **condiciones de uso** (`/condiciones`) y la **política de cookies**
(`/cookies`), y las **fuentes de datos** (`/fuentes-de-datos`), están en `src/views/legal/` sobre
`components/legal/LegalPage.vue` (todo el ancho del marco de la página, como el resto de vistas; en la tabla de
cookies la finalidad se lleva la mitad y el tipo y la duración parten en líneas); se enlazan desde el pie y el registro
exige aceptar las dos primeras. Los datos del titular (razón social, NIF, domicilio, correos de contacto —`info@`,
`privacidad@` y `soporte@` de atilen.com, alias del buzón del dominio—, alojamiento, pasarela de pago, envío de correos), la fecha de versión (`legalVersion`) y las fuentes de datos con su atribución están en `src/legal/entity.ts`: los
valores entre corchetes son marcadores que hay que rellenar antes de abrir el servicio al público. El catálogo de
cookies sale de la base de datos (se edita en `/jobs`, *Cookies*; publicar una versión nueva vuelve a pedir el
consentimiento) y la política explica cada dato por lo que hace, sin su nombre técnico. `CookieBanner` tiene dos piezas:
el aviso al entrar, una tarjeta flotante sin velo (personalizar, rechazar todo o aceptar todo, que pesan lo mismo; el pie
y la subida de vídeo le dejan sitio con `--cookie-panel-h` mientras está a la vista), y las preferencias, una ventana
(`Modal`) con una fila por categoría y su interruptor (necesarias y preferencias fijas, analítica apagada de salida); lo
que guarda cada categoría va tras su «i». Cerrar la ventana sin elegir vuelve al aviso. Se abre en cualquier momento
desde «Preferencias de cookies» del pie, con el icono del interruptor (`PrivacyChoicesIcon`). La elección vale un año o
hasta que cambie la política, se comparte entre pestañas y, si el navegador manda la señal GPC, la ventana lo avisa. Lo que depende del permiso arranca y se para con `whenAllowed`
(`utils/consentScripts.ts`): la analítica propia (`utils/analytics.ts`) no escucha, no crea ni envía nada sin
consentimiento y nada sale a terceros; un script de terceros se deja en `index.html` como
`<script type="text/plain" data-cookie-category="Analytics" src="…">` y solo se carga con permiso (al retirarlo, se
recarga la página). Los textos están redactados
conforme al RGPD/LOPDGDD para el modelo actual (cuentas de club, cuerpo técnico y jugador, solo de mayores de edad;
datos de fuentes públicas; nota calculada; pases por partido; vídeo y su análisis; lesiones con sus documentos;
notificaciones push) y conviene que los revise un abogado antes de comercializar la aplicación.

**Fuentes de datos** (`/fuentes-de-datos`, pública): `views/legal/DataSourcesView.vue` sobre `LegalPage`, con un
apartado por web (`components/legal/DataSourceSection.vue`, ancla `#<id>` de la fuente): quién la publica, una tabla
«Qué se toma / Para qué» (en el móvil, una tarjeta por fila) y sus límites. Sale de la misma lista `dataSources` de
`src/legal/entity.ts` que citan las condiciones y la privacidad (`id`, `kind`, `site`, `publisher`, `url`, `territory`,
el resumen `what` de los textos legales, `uses`, `limits` y, si la tiene, la `licence` de sus datos): una federación
nueva es una entrada más en esa lista, nunca otra página. `kind` separa las de la competición (`competitionSources`:
futbolasturiano.es y asturfutbol.es, las que traen datos de personas y por eso cita también la privacidad) de las que
dicen dónde están los campos (`placeSources`: OpenStreetMap, que las condiciones citan aparte con su licencia ODbL). Lo
que se escribe ahí se comprueba antes en los proveedores del backend. La licencia de OpenStreetMap pide además citarlo
donde se enseñan sus datos: `GroundCard` pone «Ubicación: © OpenStreetMap», enlazado a `openStreetMapCopyrightUrl`,
junto a «Ver en el mapa» de cada campo ubicado.

**Licencias del software de terceros** (`/licencias-de-terceros.txt`, enlazada desde el apartado 12 de las condiciones
con `thirdPartyLicensesUrl`): el minificador quita los comentarios de licencia de cada archivo, así que el complemento
`build/thirdPartyLicenses.ts` junta en el build los avisos de copyright y el texto de la licencia (y el `NOTICE` y la
carpeta `licenses/`, si los trae) de cada paquete de npm que entra en la web —los módulos del grafo de Rolldown, más el
CSS base de Tailwind y los helpers de Vite— y el modelo del recorte de la foto, que no es un paquete. Sin versiones, que
no las pide ninguna licencia. Solo pasan licencias permisivas (`ALLOWED_LICENSES`: MIT, ISC, BSD, Apache-2.0, 0BSD,
CC-BY-4.0, OFL-1.1, Zlib, Unlicense, CC0, BlueOak; con OR basta una): **si entra una dependencia con otra (GPL, AGPL,
de pago…) o sin el texto de su licencia, el build falla** y dice cuál. Un paquete que no trae su texto toma el oficial
de `build/license-texts/` (hoy Apache-2.0, para `@mediapipe/tasks-vision`). Nginx lo sirve con `charset utf-8`. En
`vite dev` no existe: sale con `pnpm build`.

**Pie** (`components/layout/AppFooter.vue`, en `AppShell`, en todas las páginas), **centrado** (09-12-2026): los enlaces
—Asistencia (`mailto:` a `soporte@`), Fuentes de datos, Condiciones de uso, Política de privacidad y Política de
cookies—, «Preferencias de cookies» con su interruptor y, debajo, «© año titular» en gris: el año es el de hoy y el
titular, `legalEntity.name` (`copyrightHolder`; mientras sea un marcador entre corchetes, «Atilen»). Desde `sm`, una fila
que baja de línea centrada. En el móvil, una rejilla de dos columnas con cada enlace centrado en la suya (una sola por
debajo de 20rem, por el ancho del pie con `@container`); con un número impar, el último ocupa las dos, y «Preferencias de
cookies» va aparte como una píldora con borde. Nunca «…» ni desplazamiento lateral, de 280 a 2560 px.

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

### Flujos de prueba

Ninguna cuenta ni contraseña de prueba está en este repositorio: las cuentas se crean en *Darme de alta* (`/registro`).

**Club**: *Darme de alta* → «Club», eligiendo el club en el desplegable (`ClubPicker`: sus equipos quedan
vinculados). Si la API pide invitación para la beta, el alta de un club necesita la del administrador (enlace
`/registro?beta=CÓDIGO`, que deja el club elegido). → *Mi club*: «Gestión del club» (Agenda del club, Taquilla, Pases,
Licencias y Nombrar técnicos) y una tarjeta por equipo con su licencia y sus técnicos vigentes («Abrir plantilla» la crea si aún no
la tiene esta temporada) → **«Nombrar a un técnico»** (equipo, nombre, rol y validez; por defecto hasta el final de la
temporada) → **«Crear nombramiento y código»**: aparece el **código de acceso** para entregárselo. «Nombramientos» va
**por equipo** (`components/clubs/appointmentGroups.ts`, 09-12-2026): cada equipo del club, en el orden de «Equipos del
club» y también sin nadie, con su cuerpo técnico debajo, sus vigentes y por canjear y «Nombrar», que deja el equipo
elegido en el formulario; los de un equipo que ya no es del club, al final. Desde ahí se prorroga, acorta o revoca cada uno. El club consulta todo lo de sus plantillas («Tu club ·
consulta») sin escribir en ellas. En *Licencias* (`/licencias`, también `/precios`) contrata la licencia de club con todos
sus equipos, las de técnico y las ampliaciones del espacio de cada equipo (`TeamStorageItem` con `StoragePacksEditor`,
o `StoragePacksBlocked` si no se puede ampliar; la prueba empieza con el alta del club e incluye ya el espacio base de
cada equipo); la calculadora suma equipos, técnicos y ampliaciones; y paga en `/pago/:session`: con la pasarela simulada, un
formulario como el de Stripe con sus tarjetas de prueba (no se cobra nada); con Stripe, la vuelta desde su página. En
*Pases* (`/club/pases`): solicitudes de acceso, «Generados» (todos los pases de sus equipos, con quién los dio y si se
han canjeado), «Generar un pase», precios, ventas y cobros (el saldo se pide con «Cobrar»; sin la cuenta de cobro del
club activa, los pases solo pueden ser gratis). En *Espacio de vídeo* (`/club/espacio`, desde «Vídeos guardados» de
*Mi suscripción* y desde los avisos de la campanita, con `?equipo={teamId}`, que resalta ese equipo, lo trae a la vista y
filtra lo suyo): la barra de todos juntos (`StorageMeter`, GB de 1000 MB con `formatStorage`, como los cuenta la API;
ámbar desde el 80 %, con `storageLevel` de `plans.ts`, el mismo umbral con el que la API avisa al club en la campanita
con `VideoStorageLow`, equipo por equipo, y rojo lleno), los avisos con los equipos sin sitio o con poco, «Espacio de
cada equipo» (una ficha `TeamStorageItem` por equipo con su barra, sus vídeos, sus jugadas, sus subidas y su editor de
ampliaciones, que no baja de lo que ocupan sus vídeos: el «−» se para ahí y dice por qué; «Ver cuáles» lleva a lo suyo),
«Vídeos y jugadas de cada equipo» (un `ChoiceToggle` entre «Vídeos» y «Jugadas», otro por equipo, y dos tablas ordenables
con `useSort` y `FitBox` que comparten las clases de `storageTable.ts`: `StorageVideosTable`, cuyo «Ver» abre el vídeo en
el acta, y `StorageClipsTable`, cada recorte que ocupa espacio con su tramo, lo que ocupa, si ya no está el partido y
quién lo tiene, con los textos de `storageClips.ts`; su «Ver» abre `ClubClipPlayerModal`, que pide el ticket del recorte
y reproduce solo el tramo, sin cargar el partido), las subidas en curso y «Comprobar en el almacén»; los vídeos los borra
el cuerpo técnico.
Al subir un vídeo, `VideoUploader` pide lo que le queda al equipo y no deja empezar uno que no cabe (la barra de `VideoFileCheck` pinta lo ocupado, lo que ocupará el vídeo y lo que quedará). Con lo que admite el partido ya subido (el completo o las dos partes, que no se mezclan), en lugar del formulario sale un aviso de que hay que eliminar antes el que hay. En *Taquilla* (`/club/taquilla`, pide la licencia del club
vigente) se trabaja **por equipo**: arriba, `TeamSwitcher` (escudo, nombre y liga) elige uno de los que cubre la
licencia del club o, con varios, «Todo el club»; cada equipo dice en la lista lo más urgente (abierta, hoy en casa o
cuántos sin apuntar) y al pie lleva «Añadir equipos al club» (*Mi club*, `/#equipos`, que baja a los filiales por
añadir o a los equipos con `useSettledScroll`, aunque las tarjetas de arriba carguen después). A su lado, sus partidos en casa,
por jugar y sin apuntar. El equipo queda en la dirección (`?equipo=<id>` o `?equipo=todos`) y, sin él, se abre el del
partido que llega en la dirección, el que tiene la taquilla abierta o juega hoy, o el primero (`boxOfficeTeams.ts`).
Del equipo elegido: solo los partidos en casa, en un calendario de la temporada con el de hoy recuadrado y el elegido arriba.
Debajo, el resumen sigue al partido elegido (en la tabla o en el calendario): solo sus cifras (sin entrada, personas,
entradas y recaudación), con la media de la temporada debajo para comparar; sin apuntar, «—» y por qué, nunca un 0.
Sin partido elegido (o con «Ver la temporada»), lo que va de temporada en los partidos apuntados, por partido o en total
(`ChoiceToggle` «Media por partido / Total»). El
día del partido, «Iniciar la recaudación» (tipos de entrada y precios) lleva a la **taquilla en directo**
(`/club/taquilla/:matchId`): un botón grande por tipo de entrada y otro «Sin entrada» (cada toque, una persona),
«Deshacer» siempre abajo, personas y recaudado a la vista y «Cerrar la taquilla». «Enlace para la puerta» saca un
enlace con QR (`/taquilla/:token`) para quien cobra sin cuenta: la misma pantalla, solo de ese partido. Cerrada, se
corrige a mano (por ejemplo, con lo contado en papel); la tabla de jugados lleva los escudos y el total apuntado al pie.
«Exportar» abre `ExportAttendanceModal`: el equipo (o todo el club), el formato (`ChoiceToggle` Excel / CSV) y una tabla
ordenable de los partidos con taquilla, con casilla por fila, cabecera y totales de lo marcado fijos al desplazarse y
fichas apiladas en estrecho (`FitBox`). Sale marcado solo el partido elegido en la página o, si no hay, todos; con todos
se pide la temporada entera. El archivo lo arma la API (`?format=xlsx|csv`) y se descarga con su mismo nombre
(`exportFile.ts`). «Añadir partido» (siempre en la cabecera, y en
el aviso si no hay ninguno) abre `OwnMatchModal`: un partido propio que no trae la liga (Amistoso, Copa, Torneo u Otro
con `ChoiceToggle`, equipo si hay varios, rival o nombre, día, hora y campo), que sale en el calendario y en la tabla
con su tipo y lleva su taquilla igual; «Editar el partido» lo cambia o lo borra con su taquilla, nunca con ella abierta
(`ownMatch.ts`: sin rival, el partido va por su nombre). Para probar el directo hace falta un partido en casa ese día:
basta con añadir un amistoso para hoy. En *Agenda* (`/club/agenda`): los
entrenamientos y partidos de todas sus plantillas en un solo calendario, cada uno con el escudo de su equipo (el del
club si no tiene; el filial que comparte escudo, con su letra al lado: «B»), filtro por equipo y «Lo próximo»; en el
mes salen todos los de cada día (la fila crece, sin «+N más»), y a
la misma hora, en el orden de «Lo próximo». Es la única agenda del club, con lo que antes tenía la pestaña de cada
plantilla: el entrenamiento se abre ahí mismo (`TrainingSessionModal`, en solo lectura; `?sesion=` lo abre al entrar)
y el partido, en su convocatoria; con un equipo elegido (`?plantilla=`, o el único), también su biblioteca de
ejercicios. Arriba, dos pestañas (`ResponsiveTabs`): *Calendario* y *Asistencia* (`?tab=asistencia`), con la asistencia
a los entrenamientos (`TrainingAttendancePanel`) de un equipo: el elegido o, sin elegir, el primero (ahí el filtro no
tiene «Todos»); se pide solo al abrir la pestaña, y el equipo elegido pasa de una pestaña a la otra. También pide la
licencia del club vigente. En la ficha de cada equipo suyo corrige la
plantilla publicada (`ClubRosterEditor`) y apunta las medidas del terreno de juego (`TeamPitchEditor`, que usa el
analizador de vídeo); el escudo se cambia en *Configuración* y es el que se ve en la cabecera en lugar del icono del perfil
(entero, sin círculo: `CrestImage`; también en el pie del menú del móvil; sin escudo, el icono). En *Configuración* también
está «Tu federación» (`components/settings/ClubFederationCard.vue`): la Federación Nacional y la de su comunidad
(`components/federations/FederationList.vue`) y el desplegable «Comunidad», que sale sola por la provincia o la liga de
sus equipos («Según sus equipos (Asturias)») y se puede cambiar a cualquiera de las 19. Y «Redes sociales»
(`components/settings/ClubSocialLinksCard.vue`): un campo por red (web del club, Instagram, X, Facebook, TikTok y YouTube,
en el orden de `utils/socialLinks.ts`) donde vale el enlace del perfil o solo el usuario; la API lo guarda en la dirección
https de cada red (`PUT /api/clubs/me/social-links`), los errores salen debajo de su campo y lo guardado se ve arriba como
en la ficha. En la ficha pública de cada equipo (`/equipos/:teamId`, también sin cuenta), el apartado «El club» enseña las
del club (`components/clubs/ClubSocialLinks.vue`: píldoras con el icono de marca de Font Awesome —`@fortawesome/free-brands-svg-icons`,
solo los cinco que se registran en `src/icons.ts`— y el usuario, que abren en otra pestaña con
`rel="noopener noreferrer"`; solo direcciones https). Si el club no ha puesto ninguna, no sale nada. Solo el club: ni el
cuerpo técnico ni los jugadores tienen redes en su perfil.

**Cuerpo técnico**: *Darme de alta* → «Cuerpo técnico» → «Con código de mi club» y el código de acceso (con la cuenta
ya creada, en `/codigo-acceso`) → *Mis plantillas* → la plantilla, con cuatro pestañas (su agenda, con los
entrenamientos y los jugadores a prueba, y la asistencia, en su pestaña, están en la *Agenda* del menú: ver
*Herramientas propias*):

- *Plantilla*: arriba, «Gestión de la plantilla» (visibilidad, «Privada» o «Abierta a solicitudes» de pases; número
  de convocados; «Proveedor de datos»: «Importar fichas de la federación» con la comunidad del equipo al lado y la
  explicación tras la «i», `FederationRosterImport`) y los que no tienen posición. La importación avisa de que puede
  tardar, consulta qué fichas publica la federación de esa comunidad sin tocar nada y abre `FederationRosterModal`: las
  nuevas con su casilla y su posición (la de su ficha publicada si la hay; obligatoria), las dudosas sin marcar (puede
  ser alguien que ya está o solo trae el nombre de pila), y aparte las de baja y las que hay que aclarar. Si la
  federación de la comunidad aún no se lee, la categoría no se publica o el equipo no está enlazado, lo dice en vez
  del botón activo. Bajo cada ficha, de dónde salió (`squadPlayerSourceLabels`). Debajo, dos subpestañas (`ResponsiveTabs` en píldoras, la elegida en `?tab=`, y «Plantilla»
  vuelve a ella desde las otras pestañas): **«Temporada»** (`SquadSeasonTable`: PJ, minutos, goles, tarjetas, nota…)
  y **«Fichas e invitaciones»** (`?tab=fichas`; el aviso de una posible lesión, `#lesiones`, también la abre): fichas
  («Añadir jugador» crea una a mano, con su posición; junto a cada jugador, «Generar código» o «Enlace de alta»,
  `/registro?invite=…`; el que se va pasa a «De baja» y se puede reincorporar), lesionados y cuerpo técnico. Lo que se
  cambia en las fichas o en las lesiones sale al momento en la temporada, en los lesionados y en las sanciones, y lo que
  cambia otro, sin recargar (`useSquadSync`, ver *En directo*).
- *Partidos y actas*: cada partido con el estado de su acta.
- *Estadísticas*: gráficos del equipo (resultados y puntos, nota media por partido, reparto de goles, minutos y ranking
  de nota) y tabla ordenable; cada nombre abre la ficha del jugador con su nota partido a partido, el desglose de la
  nota y su radar por 90'; desde ella, **«En la liga»** (`/plantillas/:squadId/jugadores/:id/liga`). Encima,
  **«Datos del equipo»** (`TeamSeasonStats`, también en la previa): barras frente a la media de sus rivales o, con
  «Comparar con», frente a un rival con datos, de uno en uno, con «Media / Ida / Vuelta». La media contra un rival la
  calcula `utils/teamStats.ts` como la API; la ida y la vuelta vienen de la API (`leg`), con el calendario entero.
- *Comparador*: hasta 4 jugadores (radar superpuesto, cara a cara, nota por partido y acciones por 90').
- **En la liga** (`SquadPlayerLeagueView`): el jugador frente a los de su puesto en toda la liga (de su plantilla y de
  las abiertas a solicitudes, con 90' o más en las actas internas, de donde salen sus cifras): las cifras de su puesto
  por 90', el acierto en el pase, la nota y los minutos, cada una con su percentil, su puesto («2.º de 14»), la media y
  el mejor, y un radar de percentiles. «Comparar como» lo mide con otro puesto. «Uno a uno» superpone hasta 3 jugadores: sus compañeros de puesto y, de las plantillas
  abiertas a solicitudes, los que han hecho público su perfil (del resto solo cuentan las medias).

Cada partido (`/plantillas/:squadId/partidos/:matchId`) tiene sus pestañas: **«Acta del partido»** (la oficial),
**«Convocatoria»** (convocados, cita, envío y respuestas; se pone al día sola y lleva candado en cuanto empieza el
partido) y **«Previa»** (la que se abre antes del partido: probabilidades con sus razones, forma de los dos equipos y
jugadores en forma del rival). Cuando ya se ha jugado, además:

- **«Acta interna»**: marcar quién jugó, rellenar sus líneas y **«Guardar acta»** (la nota de cada jugador se calcula
  sola; el dorsal es el del acta oficial y no se escribe a mano). Con el acta oficial cerrada y la interna aún vacía,
  llega **precargada** con lo de la federación (quién jugó, titular, minutos, goles, tarjetas y roja) y lo cambiado se
  marca hasta guardar; con líneas ya apuntadas, **«Completar con el acta oficial»** lo trae a lo que falte, y un aviso
  dice quién sale en la oficial sin ficha (y quién se ha marcado como jugado sin estar en ella). «Acta en papel» da un
  PDF para apuntar en directo. La
  sección **«Del vídeo»** (`VideoProposalPanel`): «Analizar el vídeo» (en segundo plano), estado y calidad del
  análisis, cuál de los dos equipos es el tuyo, los datos del equipo propuestos frente a los del acta con una casilla
  cada uno, los jugadores seguidos con su recorte para asignarlos a una ficha, «Ver en el vídeo» cada acción en su
  segundo, «Completar con el acta oficial» (si está cerrada) y **«Volcar al acta»** (doble confirmación si cambia algo
  ya apuntado).
- **«Comparador»**: acta interna frente a la oficial, con las discrepancias marcadas y las líneas oficiales sin ficha.
- **«Vídeo»**: al elegir el archivo, `readVideoFileInfo` (`utils/videoFileInfo.ts`) lo lee en el navegador sin
  mandarlo (contenedor por su firma; del MP4, códec, resolución, fps y duración de la caja `moov`, saltando de caja en caja
  por sus cabeceras; lo demás y si se reproduce, de un `<video preload="metadata">`) y `VideoFileCheck` dice «Apto»,
  «Apto, con avisos» o «No apto» con cada requisito de `videoChecks.ts` (obligatorios: formato MP4/WebM, H.264 o un WebM
  que se reproduce, hasta 20 GB y que quepa en el espacio del equipo; recomendados: 1080p en horizontal y una duración que
  cuadre con «Qué subes»). La subida por trozos vive en el almacén `videoUpload` (no en la página) y se ve en `UploadDock`,
  el panel flotante de `AppShell`, en cualquier página hasta que termina o se cancela (pausa, reanudar, cancelar; al
  terminar, «Ver el vídeo» y «Generar un pase»); en el móvil va a lo ancho y sube el aviso de carga con
  `--upload-dock-offset`. Si se cierra la pestaña, se continúa eligiendo el mismo archivo. El servicio de vídeo prueba si comprimirlo
  lo aligera y solo entonces lo comprime: la tarjeta lee la fase del avance («Preparando la compresión» en 0,
  «Comprimiendo · N % · quedan…» con lo que queda calculado en `MatchVideos` por el avance que va viendo, y «Guardando el
  comprimido» en 100);
  «Analizar el vídeo» lleva a «Del vídeo» y «Generar un pase», a «Pases». La API solo admite análisis donde tiene
  `Analysis:Enabled` (hoy, Development y FakeDatos). Cada vídeo dice cuántas personas distintas lo han visto («N
  visualizaciones», a todos los que pueden verlo): `VideoPlayer` emite `watched` cuando lleva 10 s de vídeo avanzando
  reproduciéndose (los saltos no cuentan) y la lista lo apunta con el mismo ticket (`api.videos.recordView`, también desde
  «Ver en el vídeo»); un fallo ahí no se enseña. Quien lo subió y el club del equipo (`canSeeViewers`) tienen «Quién lo
  ha visto» (`VideoViewersModal`: persona, primera y última vez y veces, ordenable y en bloques si no cabe). El
  reproductor lleva los botones de ±10 s de Plyr y, como en las apps de vídeo, doble clic (o dos toques, que se miden a
  mano porque no todos los móviles mandan el doble clic) en el tercio izquierdo o derecho salta 10 s; en el centro, la
  pantalla completa de Plyr. Con poco ancho, consultas de contenedor quitan los ±10 s, la ventana flotante y el volumen y,
  por debajo de 260 px, el tiempo y la velocidad. Las explicaciones de la tarjeta y del subidor van en `InfoTip` (botón
  «i» que las enseña al pasar el ratón o al pulsarlo, en `<body>` y dentro de la pantalla), no en la página.
- **Jugadas destacadas** (`components/highlights/`): debajo del reproductor, a quien puede guardarlas (el cuerpo
  técnico y los jugadores de la plantilla dueña del vídeo; lo dice `canCreate` de `GET
  /media/videos/{id}/highlight-editor`), `HighlightEditor`: inicio y final con «Aquí» (el segundo en que va el vídeo;
  el final, 10 s después; el tramo es de `composables/useClipRange` y lo enseña `ClipRangeFields`, los mismos que en
  las jugadas adjuntas a las notas a los árbitros), «Ver el tramo» (`VideoPlayer` expone `currentTime`, `seek` y `playRange`, que se para al
  final del tramo y se suelta al saltar fuera), título, tipo, protagonistas (solo el cuerpo técnico, hasta 11) y
  «Mandársela también a los protagonistas con cuenta». En «Del vídeo», `VideoMomentsModal` tiene para el técnico «Guardar como jugada»:
  el mismo editor con el borrador de la acción (4 s antes, 10 s de tramo, el título con quién y el tipo de
  `highlightKindOf`), que se guarda con origen Ojeador. El recorte lo hace el servicio de vídeo en segundo plano: la
  biblioteca (`HighlightLibrary`, con filtro por tipo) pregunta cada 5 s con `useLivePoll` mientras alguna está en
  cola o preparándose, y cada tarjeta (`HighlightCard`) tiene su portada (`HighlightPoster`, con `httpBlob`), «Ver»
  (`HighlightPlayerModal`, con su ticket como los vídeos), «Editar» (`HighlightEditModal`: título, tipo y, en las del
  cuerpo técnico, protagonistas), «Mandar» (`HighlightSendModal`, solo el cuerpo técnico: a quien tiene cuenta y sitio,
  con los protagonistas ya marcados; «Sin sitio para más jugadas» si no le cabe) y «Quitar». Todo va por
  `api.highlights` al servicio de vídeo (`/media/highlights`). Al jugador le llega el aviso `HighlightReceived` y, al
  dejar el club, `HighlightCoverEnded` («Tus jugadas pasan a tu cuenta»).
- **Cupo de jugadas** (06-12-2026): el editor (`quota` de su respuesta) y la biblioteca (`GET /media/highlights/quota`)
  lo enseñan con la misma cuenta, `highlightQuotaView` de `highlights.ts`: al técnico, «N de 200 · te las cubre el
  club»; al jugador, las que le cubre su club a la vez («3 de 10 · te las cubre el CD …») o, con su licencia, hasta el
  máximo por cuenta. Si no puede guardar otra, `HighlightQuotaAlert` dice por qué y, si se arregla con su licencia,
  enlaza a `/licencias`, donde `IndividualLicenseSection` deja contratarla también al jugador con club. En la
  biblioteca del jugador cada tarjeta dice quién la cubre («Te la cubre el …», «Te la cubre tu licencia» o «Sin club
  que la cubra»). La biblioteca pide la lista y el cupo a la vez, pero solo la lista es imprescindible: si el cupo no
  llega, sale igual (con sus jugadas o el vacío «Aún no tienes jugadas» y cómo guardar la primera) sin esa línea. La
  cuenta del club ve las de sus jugadores en *Jugadas destacadas* (`/club/jugadas`, `ClubHighlightsView`, desde
  «Jugadas destacadas» de *Mi suscripción* y desde *Espacio de vídeo*): por equipo, cada jugador con cuántas le cubre de las que le tocan
  (`ClubHighlightsPlayer`, en ámbar «Sin sitio») y sus jugadas para verlas (`HighlightCard` de solo lectura), y aparte
  los que ya no están en el club; mientras ningún jugador tenga ninguna, en vez de esa lista sale el vacío «Aún no hay
  jugadas» con cómo se guardan. El número por jugador y el máximo por
  cuenta se cambian en /jobs (*Precios y prueba de las licencias*).
- **«Pases»**: quién de fuera ve el acta interna o el vídeo de este partido. **«Árbitros»**: la nota al equipo arbitral.
  Con la nota, el club o el cuerpo técnico puede **adjuntar jugadas** del vídeo de este partido que subió su equipo
  (aciertos o errores del árbitro; hasta 5): «Adjuntar una jugada» abre `RefereeClipCutModal` (el vídeo del equipo con
  su ticket, inicio y final con «Aquí», «Acierto» o «Error» con `ChoiceToggle`, la decisión, el minuto y qué se ve,
  pasado antes por la lista de palabras prohibidas). Quedan en la nota como borrador (`RefereeClipDrafts`: cuántas van
  de las que caben, «Adjuntar una jugada» y la lista, donde se pueden quitar) y van en el mismo guardado; las dos
  confirmaciones dicen cuántas lleva, y «No votar» avisa de que no se guardan. Con la nota ya puesta, quien la puso ve
  **«Añadir jugadas a tu nota»** mientras quepan (`myClipsLeft`; el vídeo suele subirse días después): el mismo
  `RefereeClipDrafts`, «Guardar las jugadas» con una confirmación (son definitivas) y `api.referees.attachClips`
  (`POST …/rating/clips`). Mientras se
  recortan, `MatchOfficialsPanel` pregunta cada 8 s con `useLivePoll` (sin caché). `RefereeClipList` las enseña en cada
  nota (`TeamRatingItem` en el partido y `RefereeRatingItem` en la ficha del árbitro), también sin cuenta: portada
  pública con «Acierto»/«Error» (`RefereeVerdictBadge`), la decisión, el minuto y la explicación; al pulsarla,
  `RefereeClipPlayerModal` la reproduce directamente desde `/media/referee-clips/{id}/stream`, sin ticket. La que se
  prepara sale «Preparándose…» y la que retiró la administración, «Retirada por la administración». Nombres y límites
  en `components/referees/refereeClips.ts`.
- **«Cambio de horario»** (`?tab=horario`, `components/reschedules/RescheduleChannel.vue`): antes del partido (o con él
  aplazado), para el club y el cuerpo técnico de los dos equipos (el administrador solo mira; los jugadores no la ven).
  Sin solicitud, «Pedir un cambio de horario» abre `RescheduleProposalForm` (fecha, hora y motivo opcional). Abierta, la
  propuesta que está sobre la mesa arriba («Te toca contestar» en ámbar) con «Aceptar», «Proponer otra» y
  «Rechazar» o «Retirar la solicitud» (los tres con `confirmDialog`), y debajo la conversación como un chat
  (`RescheduleConversation`: lo tuyo a la derecha, lo del rival a la izquierda y lo que pasa solo en el centro) con el
  cuadro para escribir. Con acuerdo (al aceptar, la API lo manda sola a la federación de la liga si tiene correo: la
Federación Nacional en las ligas nacionales y la de la comunidad en las autonómicas):
  «Enviar a la federación» (si entonces no pudo salir), «Descargar el acuerdo» (PDF con jsPDF, `utils/rescheduleAgreement.ts`, con hueco para la firma y el sello de cada club), «Ya lo hemos presentado»
  y «Anular el acuerdo». Se pone al día cada 15 s con la huella (`useLivePoll`). La fecha del partido no se toca: la
  solicitud pasa sola a «Aplicado» cuando el calendario de la liga publica la hora acordada. La página del partido la
  pide al abrirse para avisar en cualquier pestaña («X quiere cambiar el horario» con «Contestar») y marcar la pestaña;
  «Partidos y actas» lleva el distintivo en cada partido y el panel del club y del técnico, la tarjeta
  `ReschedulesDashboardCard` (`/api/reschedules/mine`). Debajo, «Federaciones de *equipo*» (`FederationList`): la
  Federación Nacional y la de la comunidad del equipo de quien mira, con su correo y «Para este partido» en la que recibe
  el acuerdo (si es de otra comunidad, sale también). En la administración, la pestaña «Federación»
  (`FederationContactsPanel`) pone el correo y «A la atención de» de la Federación Nacional, siempre a la vista, y de
  cada comunidad autónoma (las 17 y Ceuta y Melilla), que se elige en un `SearchSelect` con «con correo» o «sin correo»
  en cada una; al entrar, Asturias. Las frases con la federación («la federación de Asturias», de dónde sale la
  comunidad) están en `utils/federations.ts`; el PDF del acuerdo dice a qué federación va.

**Acta sin cerrar por el árbitro**: mientras la federación tiene publicadas las alineaciones pero el árbitro aún no ha
cerrado el acta (sin goles, cambios ni tarjetas), la app lo marca con un reloj de arena (`SheetOpenBadge`; los textos, en
`components/sheet/sheetOpen.ts`): en la cabecera de la página del partido y del acta interna (y en su pestaña «Acta del
partido»), en el acta pública (con cuándo se miró por última vez y desde cuándo la vuelve a mirar la app, cada 6 horas),
en la jornada de la liga, en los partidos del equipo y de la plantilla, en la agenda y el calendario, en el comparador
y en «Del vídeo» y el acta interna (aún no se pueden completar con ella). La marca se quita sola en cuanto se cierra: el
acta pública vuelve a leer la copia guardada a la hora en que toca mirarla y, desde entonces, cada 2 minutos (nunca
fuerza una descarga). En `/jobs` → «Descargas en directo», esas actas salen «Sin cerrar» con la última consulta y la
próxima, y la tarjeta de las actas enseña lo último de la pasada en segundo plano (las que siguen sin cerrar y las que
el árbitro acaba de cerrar).

**Jugador**: el cuerpo técnico genera el código personal de su ficha (o le pasa el «Enlace de alta») → *Darme de alta*
→ «Jugador» → «Con código de mi club» y el código: aparece la única ficha que autoriza → **«Crear mi cuenta y vincular
mi ficha»** (la cuenta se crea con el nombre de la ficha y el código solo vale una vez) → *Mi panel*: su próxima
convocatoria de partido y, aparte, sus próximos entrenamientos, su temporada, sus dorsales, su aporte al equipo, frente a la liga (y «Compárate con los de
tu puesto», que abre *En la liga*), sus gráficos, sus sugerencias al acta y sus últimas actas. *Mi plantilla* y *Partidos* muestran la plantilla y las actas de su equipo.
*Agenda* (`/mi-agenda`, `PlayerAgendaLayoutView`) es la de su plantilla, la única que tiene (la plantilla ya no tiene
pestaña «Agenda»), con dos pestañas (`ResponsiveTabs`):

- *Calendario* (`/mi-agenda`, `PlayerAgendaView` con `components/trainings/SquadAgendaBoard`): el calendario
  (`TrainingCalendar`: Mes, Semana, Día y Lista) con los entrenamientos y partidos de `GET /api/squads/{id}/agenda`,
  «Lo próximo» al lado (`AgendaList`, con «Has confirmado» en los que ya ha dicho que va), el entrenamiento abierto ahí
  mismo (`TrainingSessionModal`: sus ejercicios, su asistencia con «Voy» / «No podré ir» con motivo / «Al final sí voy»
  y, de sus compañeros, solo el resumen sin nombres de `TrainingAttendanceSummary`; `?sesion=` lo abre al entrar, como
  llegan los avisos de entrenamiento y los enlaces de *Mi panel*), el partido en su convocatoria, para firmarla, y la
  biblioteca de la plantilla en solo lectura.
- *Mis convocatorias* (`/mi-agenda/convocatorias`, `MyCallUpsView`), solo de partidos: las que tiene que firmar (o, si
  no va, darse por enterado), con la cita y las notas, y las de los partidos ya jugados, plegadas. La pestaña cuenta las
  que faltan por contestar (`composables/usePlayerCallUps`: la agenda y la pestaña leen las mismas, así que al firmar
  el número cambia a la vez). Los entrenamientos no están aquí: no son convocatorias ni se firman. Hasta el 05-12-2026
  era una entrada propia de la cabecera; `/mis-convocatorias` (la de los avisos de antes) lleva a esta pestaña, y las
  demás cuentas que abren cualquiera de las dos van a su propia agenda.

En *Mi perfil*
(icono de la cabecera): foto (asistente con recorte automático y editor a mano, todo en el navegador), quién ve su
perfil, configuración y desvincularse. Una cuenta de jugador sin plantilla se vincula luego en `/invitacion` («Vincular mi
ficha»).

**Sin club**: *Darme de alta* → «Jugador» o «Cuerpo técnico» → «Sin club, por mi cuenta» (`/registro?sinclub=1` lo deja
elegido): sin código; el jugador da su nombre y su posición, el técnico su nombre, y la cuenta empieza con un mes de
prueba de su licencia individual, con el precio a la vista antes de crearla (**«Crear mi cuenta sin club»**). Que la
prueba está a punto de acabar lo avisa la campanita (el aviso de caducidad de la API) y, si la licencia caduca, una banda
bajo la cabecera (`LicenseBanner`), que se queda hasta renovarla; al técnico
sin club, el menú le lleva a *Mi panel*. La licencia individual se contrata en *Licencias* (`IndividualLicenseSection`),
por meses o por años, y allí se ve también si ya la cubre la del club, con la opción de cancelar la individual que siga
renovándose (sin sesión, esa página enseña los dos precios y lleva al alta sin club).

**Herramientas propias** (jugador y técnico, con club o sin él; en el menú). El jugador tiene *Seguimiento*
(`/seguimiento`: «Seguir» en la ficha de un equipo o de un jugador, con sus próximos partidos, sus números según las
actas oficiales y una nota que solo ve quien la escribe) y *Mis jugadas* (`/mis-jugadas`, `MyHighlightsView`: sus
jugadas destacadas, las que recorta y las que le manda su cuerpo técnico). El técnico tiene **Agenda** (`/agenda`,
`AgendaLayoutView`), con cuatro pestañas (`ResponsiveTabs`) y, si es del cuerpo técnico de alguna plantilla, una
quinta, *Asistencia*:

- *Calendario* (`/agenda`, `AgendaView` + `components/personal/AgendaCalendar`), la única agenda del técnico: Mes,
  Semana, Día y Lista (la vista se recuerda en `tt.calendar.view`, la misma que en la agenda del club) con sus
  **sesiones propias** (con sus ejercicios, sin jugadores ni asistencia) y, si forma parte del cuerpo técnico de alguna
  plantilla, también **sus partidos y sus entrenamientos**: lo que da `GET /api/squads/{id}/agenda` de cada una, junto
  con `GET /api/coaches/me/planner`. Se pide de una vez la ventana del mes de hoy y de «Lo próximo» y, al salir de
  ella, el tramo que se ve (`components/personal/agenda.ts` junta y ordena). Cada cosa con su aspecto: el partido
  relleno y con balón (el jugado, del color de su resultado y, con el acta oficial sin cerrar, el reloj de arena; el
  que está por jugar, con la convocatoria y los no disponibles), el entrenamiento con el fondo del color de su tipo y la
  sesión propia en blanco con la franja de su tipo y un lápiz; con varias plantillas, cada partido y entrenamiento lleva
  el escudo de su equipo (el filial que comparte escudo, con su letra), y la leyenda lo explica. Es también la agenda de
  cada plantilla, con lo que antes era su pestaña: con varias, `ChoiceToggle` elige «Todas» o una (`?plantilla=`); al
  lado, «Lo próximo» (`AgendaList`: lo último realizado y lo que viene, de dos semanas atrás a cinco por delante); con
  una plantilla elegida (o la única), su biblioteca (`ExerciseLibraryModal`) y los jugadores a prueba
  (`TrialPlayersModal`); la asistencia va en su pestaña, no debajo. Lo de cada plantilla (su ficha, su
  biblioteca y los de prueba) se pide una vez y se guarda en `components/trainings/squadDesks.ts`, el mismo que usa la
  agenda del club. La sesión propia se
  abre en su ventana (`PlannedSessionModal`); el entrenamiento, aquí mismo (`TrainingSessionModal`, con la lista para
  pasar lista, el doble check de quien ha contestado desde la app y el resumen de `TrainingAttendanceSummary`;
  `?sesion=` lo abre al entrar), y el partido, en su página (antes de jugarse, en la convocatoria). Dos botones crean
  cosas distintas:
  «Nueva sesión propia» (`PlannedSession`, `POST /api/coaches/me/planner`: solo del técnico, sin jugadores) y, con
  plantillas, «Nuevo entrenamiento» (`TrainingSession`, `POST /api/squads/{id}/trainings`: citación y lista), que es
  entonces el principal; el «i» de al lado explica la diferencia. Al pulsar un hueco, con plantillas,
  `AgendaPlanChooser` pregunta si es una sesión propia o un entrenamiento de qué plantilla (`TrainingPlanModal` con la
  biblioteca de esa plantilla; «Nuevo entrenamiento» va directo a la plantilla elegida); sin plantillas (cuenta sin
  club), solo lo suyo y «Nueva sesión propia» pasa a ser el principal.
- *Asistencia* (`/agenda/asistencia`, `AgendaAttendanceView`), solo con plantillas: la asistencia a los entrenamientos
  (`TrainingAttendancePanel`) de una plantilla, la de `?plantilla=` (la elegida en el calendario: las pestañas
  *Calendario* y *Asistencia* se la pasan) o, sin elegir, la primera; con varias, `ChoiceToggle` elige otra (sin
  «Todas»). Se pide al abrir la pestaña y cada vez sale al día.
- *Biblioteca* (`/agenda/biblioteca`, `MyLibraryView`): sus ejercicios, que puede copiar a la biblioteca de su
  plantilla o traerse los de ella.
- *Jugadas* (`/agenda/jugadas`, `AgendaHighlightsView`): sus jugadas destacadas, con la misma `HighlightLibrary`.
- *Seguimiento* (`/agenda/seguimiento`, el mismo `FollowsView` con `embedded`).

Las direcciones de antes siguen valiendo: `/planificacion` y `/biblioteca` redirigen a la Agenda, y `/seguimiento`, con
cuenta de técnico, a su pestaña (y `/mis-jugadas` a la de *Jugadas*; al jugador, `/agenda/jugadas` le lleva a *Mis
jugadas*); `/agenda` y `/mi-agenda` llevan a la agenda de quien entra (la del técnico, la del
club o la del jugador). La antigua pestaña de la plantilla (`/plantillas/:squadId/agenda`, también
`/entrenamientos`, con o sin `?sesion=`), a la que siguen llevando los avisos de la API, lleva al técnico de esa
plantilla a su Agenda con ella elegida, al club a la suya y al jugador de esa plantilla a la suya (`router/squadAgenda.ts`,
que usa también `SquadAccessCard`); a cualquier otro, a la plantilla. El administrador, que no tiene agenda propia, la
consulta en esa misma dirección (`SquadAgendaView` con `SquadAgendaBoard`, en solo lectura: calendario, «Lo próximo»,
cada entrenamiento con sus ejercicios, la convocatoria de cada partido y la biblioteca), a la que lleva el botón
«Agenda» de la cabecera de la plantilla, que solo ve él. Además, el técnico ve la previa en la página de cualquier partido que no sea de su
equipo. Sin una licencia que le cubra, cada herramienta dice lo que falta y dónde contratarla (`OwnToolsLocked`); lo
guardado se conserva.

**Sin cuenta**: *Liga*, con la **jornada en curso** (o la próxima) de la liga elegida (ámbito y liga) y navegación al resto, la
clasificación con las plazas reales de ascenso y descenso, el previsor de resultados (`/liga?vista=previsor`) y los
**aciertos de la previa** (`/liga?vista=aciertos`, `PreviewAccuracy`: de los partidos ya jugados, cuántos acabaron como
la previa daba por más probable, de todas las ligas y de la elegida, liga a liga, jornada a jornada, según lo clara que
la veía y partido a partido en una jornada; con sesión, como en el previsor, primero «Tu club» o «Tu equipo» si juega en
la liga elegida, con `TeamPreviewAccuracy`: su cuenta, una casilla por jornada y sus partidos con lo que daba la previa
visto por el equipo, victoria, empate o derrota). La tarjeta `PreviewAccuracyCard`, sin ECharts, va en la portada con
todas las ligas y en los paneles del club, del técnico y del jugador con lo de sus equipos (`teamId` en la llamada; con
varios, un `ChoiceToggle` para elegir cuál; sin equipo, todas las ligas);
*Equipos*, por ámbito y liga, y la ficha de cada uno (próximo partido, resultados, calendario, plantilla publicada,
cuerpo técnico de las actas y dorsales usados: `TeamShirtNumbers` pone cada número con quién lo llevó y su parte del uso
de ese número, sus partidos con él entre todos los partidos en que salió, repartida con `shirtNumberRows` y
`sharesOf100` de `utils/shirtNumbers.ts` para que los de un número sumen 100 %; la ficha del jugador y «Mi panel», con
`ShirtNumberUsage`, siguen con el porcentaje de la API, la parte de sus partidos con cada dorsal); la página de cada
partido, con el acta oficial, el equipo arbitral y las notas que le ponen los equipos; *Árbitros*, por ámbito, categoría
y función; *Licencias* y los textos legales. Con cualquier cuenta, además: el buscador, la ficha de cada jugador con sus
actas oficiales y el perfil de cada técnico. Lo interno de otra plantilla solo se ve con un pase de su club
(`/pase/CÓDIGO`, que dice quién lo da: el club o, a la cuenta a la que se lo mandó, el técnico con su club, con
`passGiver`), que se le puede pedir desde el partido si su plantilla está «Abierta a solicitudes». *Mis pases*
(`/mis-pases`, cada pestaña con `?tab=`) lo reúne todo:
«Canjeados», «Por canjear» (los pases de sus solicitudes aprobadas y los que le han mandado, con quién se lo mandó),
«Solicitudes» y, el cuerpo técnico, «Generados» (los que ha dado, si se han canjeado, quién y cuándo) y «Generar un
pase» (`PassGenerator`: elige plantilla y partido y debajo sale el mismo `MatchPassesPanel` de la pestaña «Pases» del
acta interna; plantilla y partido van en la dirección; al cambiar de partido el panel no se vuelve a montar: lo
anterior queda atenuado y sin poder tocarse hasta que llega lo nuevo, que entra con `useSmoothSwap`). Solo se revocan
los pases que siguen sin canjear (`revocable`): uno canjeado, aunque fuera gratis, ya no. Al generar, «Mandarlo a una cuenta» (`PassRecipientPicker`)
pregunta al servidor mientras se escribe (`GET /api/squads/{id}/pass-recipients`, desde 2 letras y tras 250 ms; una
respuesta que llega tarde no pisa la lista) y lo escrito no va a la analítica (sin `trackSearch` y con `data-no-track`,
porque son nombres de personas). El pase mandado sale como «Mandado» en los generados y al destinatario le llega un
aviso (`PassReceived`) que lleva a «Por canjear».

**Administración**: `/jobs` (también `/cargatrabajo`), sin enlace en el menú. Entra con el usuario del administrador
(ver el README del backend) y, en Pilot y Production, con el código de 6 cifras de una app de autenticación (la primera
vez, con su QR). Pestañas: Trabajos y scrapeos, Descargas en directo, Aciertos de la previa, Gente en sesión, Licencias y cobros, Histórico de
pases, Vídeos, Clubes e invitaciones (las invitaciones de la beta y «Clubes verificados», `ClubVerificationsPanel`,
desde cuándo está verificado cada club y, al que no lo está, «Reenviar el correo» para que lo acepte), Moderación (comentarios y jugadas adjuntas de las notas a los árbitros, `RefereeClipsModeration`, y palabras prohibidas), Uso de la web, Cookies, Lesiones (tipos y sitios del cuerpo), Federación y Correo. Con su
sesión, la cabecera lleva «Administrador», el menú de la cuenta (`AccountMenu`, sin el nombre del usuario) con «Actualizar»
(solo en `/jobs`: vuelve a cargar sus datos, `adminSession.requestRefresh`), «Configuración» (`/configuracion`; `/ajustes`, su dirección de antes, lleva ahí), «Apariencia», «Idioma»
y «Cerrar sesión» (lo confirma); con la hamburguesa, lo mismo dentro del menú. La página ya no lleva esos botones.
«Correo» (`EmailAdminPanel`, 05-12-2026) enseña cómo está el envío en ese entorno (`GET /api/admin/email`: «Salen
todos», «Pruebas» con la lista de direcciones a las que sí salen, «No sale ninguno» o «Sin configurar» con el porqué;
servidor, remitente, a dónde van las respuestas y si el buzón está puesto, nunca su contraseña) y «Probar el envío»
(`POST /api/admin/email/test`), que manda en el momento un ejemplo de cada correo de la app a la dirección elegida
(«Prueba ·» en el asunto, enlaces que no valen) y dice de cada uno si el servidor lo aceptó, si se quedó en la carpeta
o por qué no salió.
«Aciertos de la previa» (`PreviewAccuracyAdminPanel`, 07-12-2026) enseña lo que guarda el trabajo `preview-accuracy`
para la temporada elegida (`GET /api/admin/preview-accuracy`): si está al día o cuántos partidos jugados faltan por
contar, cuándo cambió, la próxima y la última pasada (con su resumen y sus errores), los totales (acierta, falla,
exacto y por contar) y la tabla liga a liga (ordenable, apilada en móvil con `FitBox`) que se abre jornada a jornada.
«Recalcular ahora» lanza el trabajo (`POST /api/admin/jobs/preview-accuracy/run`); mientras calcula, la pestaña se
recarga sola cada 4 s con su barra de progreso, y «En directo» lleva a «Descargas en directo». El trabajo también se
lanza solo cuando la copia de los datos reales trae resultados (jornada de las ligas o actas cerradas).
«Vídeos» (`VideosAdminPanel`, 02-12-2026) habla con el servicio de vídeo (`/media/admin/videos`): dónde se guardan
(siempre Cloudflare R2: el bucket y la carpeta del entorno), totales (vídeos, lo que ocupan y las subidas a medias), la tabla de todos los vídeos con club, quién lo subió, estado, tamaño, vistas y
archivo (filtros por club y estado, ordenable, apilada en móvil con `FitBox`), «Ver» en una ventana con el reproductor
(ticket propio del administrador, no cuenta como visualización) y «Revisión del almacén», que lista los archivos sin
vídeo y los vídeos sin archivo y borra los sobrantes de más de 24 h tras confirmarlo. Su sesión dura
lo que la pestaña y nunca convive con la de una cuenta; sin cuenta abierta, con ella se recorre toda la web en solo
lectura (banda «Modo administrador»).

**Contraseña olvidada**: «Entrar» → «¿Has olvidado tu contraseña?» → el email de la cuenta. En desarrollo y en
FakeDatos solo salen de verdad (por el SMTP de Zoho, con el buzón puesto en el `.env`) los correos a `@atilen.com`;
los demás, como los de las cuentas inventadas, quedan como `.eml` en la carpeta que dice el README del backend
(*Correo*). Su enlace abre «Contraseña nueva» (`/contrasena-nueva#…`) y, tras guardarla, «Entrar» con el aviso. Lo mismo el correo para
verificar la cuenta que llega al darse de alta (o con «Mandarme otro correo»): su enlace abre `/verificar-cuenta#…`. Las
cuentas inventadas de FakeDatos ya están verificadas.

**Notificaciones**: Configuración (el jugador, «Mi perfil») → «Notificaciones» → activarlas (el navegador pide permiso) →
«Mandar una de prueba». Para un aviso de verdad, con el jugador suscrito en un navegador, enviar su convocatoria desde la
cuenta del técnico en otro navegador o perfil. Solo funcionan en un contexto seguro: `http://127.0.0.1:8180` o
`localhost` en el propio equipo y https desde cualquier otro (un túnel); en iPhone, además, con la web añadida a la
pantalla de inicio. Las claves VAPID las pone el `Start-Docker.ps1` del backend.

**FakeDatos**: `.\Start-Docker.ps1 -Environment FakeDatos` (o la API con su perfil `FakeDatos` y `pnpm dev`) trabaja
sobre la base `atilen_DatosFake`, con clubes, plantillas y actas internas inventados y sin segundo factor del
administrador: el sitio para probar estos flujos sin tocar datos de nadie.

## Scripts

| Script | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo con HMR |
| `pnpm build` | Comprobación de la paleta (`scripts/check-palette.mjs`), type-check (`vue-tsc -b`) y build de producción en `dist/`, con `licencias-de-terceros.txt` (falla si entra una dependencia sin licencia permisiva) y un `.gz` de cada archivo de texto. Las librerías pesadas van en chunks propios y estables (`vite.config.ts` → `codeSplitting.groups`): `vue` (con `vue-router` y `pinia`), `echarts` (solo en las páginas con gráficos) y `fullcalendar` (la agenda) |
| `pnpm preview` | Sirve el build de producción |
| `pnpm typecheck` | Solo type-check |
| `pnpm lint:colors` | Solo la comprobación de la paleta: falla con un tono de Tailwind sin token ni justificación |
| `pnpm lint:format` | Lo básico del `.editorconfig` en todos los archivos de texto (UTF-8 sin BOM, espacios, sin espacios al final, salto de línea final); idioma y organización del código en [docs/convenciones.md](docs/convenciones.md) |
| `pnpm test` | Tests unitarios y de componentes (Vitest), en modo vigilancia; `pnpm test run`, una sola pasada, y con `CI=true` (la CI), una pasada con cobertura |
| `pnpm test:coverage` | Una pasada con cobertura: resumen en la consola e informe en `coverage/` (HTML y `lcov.info`) |
| `pnpm test:e2e` | Tests de punta a punta (Playwright) contra el build servido, con la API simulada |

## Tests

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

Una composición que importa se comprueba midiendo las cajas (`boundingBox`) en varias anchuras, de 280 a 2560 px: la
cabecera de la ficha del equipo (`e2e/ficha-equipo.spec.ts`) mira que el escudo vaya a la izquierda y entero, el nombre
a su lado con el subtítulo alineado, «Vincular a mi club» a la derecha (en el móvil, debajo) y que nada se salga; la de
«Mi club» (`e2e/mi-club.spec.ts`), lo mismo con el buscador y que el escudo lleve a Configuración; y la taquilla del
club (`e2e/taquilla-club.spec.ts`, también en móvil), que el selector de equipo y la ventana de exportar no se salgan,
además del cambio de equipo (en la dirección), «Añadir equipos al club» y la descarga con su nombre. El cobro por
equipo y el espacio de cada equipo (`e2e/equipos-y-espacio.spec.ts`): ampliar el espacio de un equipo y añadir técnicos
con la licencia pagada (el diálogo dice lo que se cobra hoy y el aviso, lo cobrado), y la página de espacio abierta desde
un aviso con `?equipo=`, todo sin salirse de 280 a 2560 px. Lo
que no es JSON, como el escudo, lo sirve un `page.route` propio registrado después de `mockApi` (gana la última ruta).

## Docker

La web se sirve con Nginx en un contenedor (`atilen-web`) que reenvía `/api` a la API y `/media` al servicio de
vídeo ([Atilen-Back](https://github.com/diegoesp10/Atilen-Back), contenedores `api` y `videos`) por la red
`atilen-net`: web, API y servicio de vídeo comparten origen, así que la imagen se construye con `VITE_API_URL` y
`VITE_MEDIA_URL` vacíos (con Node 24 y `pnpm install --frozen-lockfile`; los `.env` no entran en la imagen). Con Docker
Desktop en modo Linux:

```powershell
.\Start-Docker.ps1                            # web + API de desarrollo en http://127.0.0.1:8180 (/jobs: administración)
.\Start-Docker.ps1 -Environment FakeDatos     # web + API con datos inventados
.\Start-Docker.ps1 -Environment Pilot         # web + API del piloto con clubes
.\Start-Docker.ps1 -Environment Production    # web + API de publicación (secretos en .env.production del backend)
.\Start-Docker.ps1 -SkipBuild                 # reutiliza las imágenes
.\Start-Docker.ps1 -Environment FakeDatos -Red  # además abierta a la red local, para el móvil (p. ej. la taquilla)
.\Start-Docker.ps1 -UpdateMinutes 3           # lo que avisa «Actualizando» que tarda el cambio (1 por defecto)
```

**Aviso «Actualizando»**: mientras se cambia el contenedor, quien tenga la web abierta ve la página «Actualizando» y no
un error. Lo enciende y lo apaga `atilen-status` (`docker/atilen-status.sh`, en la imagen), que deja
`updating.json` en el volumen `atilen-status` (montado en `/var/atilen/status`, así sobrevive al cambio del propio
contenedor; el resto del disco sigue de solo lectura). Mientras está, Nginx responde a `/api` y `/media` con un 503
marcado (`X-Atilen-Status: updating`, `Retry-After`) y `/app-status.json` cuenta desde cuándo y cuánto tarda; sin él,
`{"status":"live"}`, y una API caída sigue dando su 502. Los dos `Start-Docker.ps1` lo encienden antes de `compose up` y
lo apagan al acabar, salga bien o mal; a mano, con la web en marcha:

```powershell
docker exec atilen-web atilen-status updating 5   # unos 5 minutos
docker exec atilen-web atilen-status live
```

Si Docker Desktop no responde, lo abre antes el `scripts/Start-DockerDesktop.ps1` del backend: fuera de la capa
virtual de las apps empaquetadas (Claude, Codex) y sin el socket viejo que deja un cierre sin su parada, por el que
Docker se cae al arrancar (ver el README del backend). Si la API no está en marcha, el script la arranca antes con el `Start-Docker.ps1` del backend
y en el mismo entorno (carpeta `..\backend`, o la que diga `-BackendPath`). Si ya hay una API en marcha de otro entorno, solo avisa: la web
habla con esa, y para cambiarla hay que lanzar el script del backend. La imagen de la web es la misma en todos los
entornos; lo que cambia es la API (ver el README del backend). `TT_WEB_PORT` cambia el puerto (8180 por defecto).

**Desde el móvil en la misma red** (la puerta de la taquilla, un pase, una invitación): `-Red` hace que la web escuche
también en la red local (`TT_WEB_BIND=0.0.0.0`; sin `-Red` vuelve a solo `127.0.0.1`) y el script dice su dirección,
p. ej. `http://192.168.1.20:8180`. Los enlaces y los QR se arman con la dirección con la que se abre la web, así que en
el ordenador también hay que entrar por esa (y volver a iniciar sesión: la sesión va por dirección). El cortafuegos de
Windows ya deja pasar a Docker Desktop; si el móvil no llega, mira que la Wi-Fi no aísle a sus clientes. Sin https la
página no es un contexto seguro: no hay notificaciones, ni copiar al portapapeles, ni pantalla siempre encendida en la
puerta (la taquilla genera sus identificadores sin `crypto.randomUUID`). Para todo eso, o desde fuera de casa, un túnel
con https como el del piloto.

- `nginx.conf`: rutas de la SPA (el HTML siempre sin caché), proxy de `/api` (hasta 300 s, por la sincronización manual
  de `/jobs`) y de `/media`: reproducción y descarga por rangos sin búfer (hasta 1 h) y subida en trozos de 16 MB que
  pasan directos al servicio de vídeo, sin tocar el disco del contenedor (peticiones de hasta 20 MB). Sirve los `.gz`
  del build tal cual y comprime al vuelo las respuestas de la API; caché de un año en `/assets` y de una semana en
  `models/`, `textures/`, `vendor/` e `icons/` (los de la app); el manifest (con su tipo) y `sw.js` van sin caché, para
  que una versión nueva del service worker llegue en la siguiente visita. Resuelve `api` y `videos` en cada petición,
  así que arranca aunque no estén.
- `nginx-security-headers.inc`: CSP con todo desde la propia web, también la fuente (`'wasm-unsafe-eval'` y `blob:` solo
  para el recorte de fotos y los vídeos; los pagos de Stripe son una navegación a su página), `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`. `media-src` admite además
  `https://*.r2.cloudflarestorage.com`: los vídeos están en Cloudflare R2 y `/media/videos/{id}/stream` responde con una
  redirección a un enlace firmado del bucket y el reproductor lo carga desde allí (sin `crossorigin`, así que el bucket
  no necesita regla CORS). Para probar con otro servidor compatible con S3, la imagen admite el argumento de build
  `TT_EXTRA_MEDIA_SRC` (otro origen más en `media-src`).
- Para cumplir la CSP sin scripts en línea, el tema claro/oscuro se aplica desde `public/theme-init.js`, y los iconos
  del reproductor (Plyr) se sirven desde `public/vendor/plyr` en vez de su CDN.
- Contenedor sin privilegios (`nginx-unprivileged`, sin capacidades, `no-new-privileges`), de solo lectura con `/tmp`
  en memoria y 64 MB de memoria; el puerto solo escucha en `127.0.0.1` (en toda la red local con `-Red`) y
  `GET /healthz` es su comprobación de salud.

## CI/CD

GitHub Actions, en `.github/workflows/`:

- **CI** (`ci.yml`): en cada pull request a `develop` o `main` y en cada push a `develop`. Instala con
  `pnpm install --frozen-lockfile` (Node 24 y pnpm 10.33.0, como la imagen) y pasa la paleta, el formato (`pnpm lint:format`), el type-check y el build,
  y también `pnpm lint` y `pnpm test` en cuanto existan esos scripts, sin tocar el workflow. El resumen de cada ejecución
  lleva el tamaño del build, del archivo más pesado al más ligero y en gzip (`scripts/bundle-report.mjs`), y si los tests
  dejan `coverage/`, se guarda como artefacto. En paralelo pasa los tests de punta a punta (`pnpm test:e2e`, en
  Chromium; si fallan, guarda `playwright-report/` y `test-results/` como artefacto) y construye la imagen de Docker
  (amd64 y arm64) sin publicarla, para que un cambio que rompe el Dockerfile o el Nginx se vea en la pull request.
- **Despliegue** (`deploy.yml`): en cada push a `main`. Pasa el mismo CI, publica la imagen en GHCR
  (`ghcr.io/diegoesp10/atilen-front`, con las etiquetas `sha-<commit>`, `main` y `latest`) y, si el despliegue está
  encendido, la arranca en el servidor por SSH: copia `compose.yaml` y ejecuta allí `deploy/remote-deploy.sh`, que baja la
  imagen, enciende el aviso «Actualizando» (`ATILEN_UPDATE_MINUTES`, 2 por defecto), la arranca y espera a que `/healthz`
  responda; si no llega a estar sana, vuelve a la que había y el despliegue falla. El aviso se apaga al acabar, salga
  bien o mal. Después prueba la web publicada. Hay un solo despliegue a la vez, y el siguiente espera.
- **Volver a una versión**: *Actions → Despliegue → Run workflow* en `main` con la etiqueta de la imagen (p. ej.
  `sha-1a2b3c4`) despliega esa imagen tal cual, sin CI ni build. En el servidor, `deployments.log` apunta cada despliegue.
- Dependabot abre una pull request al mes contra `develop` con las acciones de los workflows al día.

**Encender el despliegue** (hasta entonces, cada push a `main` solo publica la imagen):

1. En el servidor: Docker con Compose v2, un usuario para desplegar en el grupo `docker` con su propia clave SSH y, delante,
   un proxy con https (Caddy, Nginx, un túnel de Cloudflare…) hacia `127.0.0.1:8180`. La API y el servicio de vídeo
   (Atilen-Back) van en la misma red `atilen-net`, como `api` y `videos`; el despliegue crea la red si no existe.
2. En GitHub, *Settings → Environments*: crear `production`, limitado a la rama `main` (y con aprobación manual, si se
   quiere un botón antes de cada despliegue), con los secretos de abajo.
3. En *Settings → Secrets and variables → Actions → Variables*: las variables del repositorio. `DEPLOY_ENABLED=true` lo
   enciende; si falta alguna obligatoria, el despliegue falla diciendo cuál.
4. El paquete de GHCR nace privado: hacerlo público en sus ajustes (solo lleva la web ya compilada, la misma que descarga
   cualquier navegador) o dar al servidor un token con `read:packages` en `GHCR_PULL_TOKEN`.

| Nombre | Dónde | Para qué |
|---|---|---|
| `DEPLOY_ENABLED` | variable | `true` para desplegar. Sin ella, solo se publica la imagen |
| `DEPLOY_HOST` | variable | servidor, por nombre o IP (obligatoria) |
| `DEPLOY_USER` | variable | usuario SSH del servidor (obligatoria) |
| `DEPLOY_PORT` | variable | puerto SSH (22 por defecto) |
| `DEPLOY_PATH` | variable | carpeta del servidor donde va `compose.yaml` (`/opt/atilen/frontend` por defecto) |
| `PRODUCTION_URL` | variable | dirección pública, p. ej. `https://atilen.example`: enlace del entorno y prueba tras desplegar |
| `TT_WEB_BIND`, `TT_WEB_PORT` | variables | dónde escucha la web en el servidor (`127.0.0.1` y `8180` por defecto) |
| `VITE_API_URL`, `VITE_MEDIA_URL` | variables | solo si la API o el vídeo no comparten origen con la web (vacías por defecto) |
| `IMAGE_PLATFORMS` | variable | arquitecturas de la imagen (`linux/amd64,linux/arm64` por defecto) |
| `GHCR_PULL_USER` | variable | dueño del token de GHCR (por defecto, el dueño del repositorio) |
| `DEPLOY_SSH_KEY` | secreto de `production` | clave privada SSH del usuario de despliegue (obligatorio) |
| `DEPLOY_SSH_KNOWN_HOSTS` | secreto de `production` | huella del servidor, la salida de `ssh-keyscan -p <puerto> <servidor>` (obligatorio) |
| `GHCR_PULL_TOKEN` | secreto de `production` | token con `read:packages`, solo si el paquete de GHCR es privado |

## Estructura

```
.github/          workflows/ci.yml (CI) y workflows/deploy.yml (imagen en GHCR y despliegue), dependabot.yml
build/            thirdPartyLicenses.ts (licencias del software de terceros, con sus pruebas en __tests__) y
                  license-texts/ (textos oficiales para el paquete que no trae el suyo)
deploy/           remote-deploy.sh: lo que ejecuta el despliegue en el servidor (bajar, avisar, arrancar, volver atrás)
docker/           atilen-status.sh: enciende y apaga el aviso «Actualizando» dentro del contenedor de la web
public/           theme-init.js (tema antes de pintar), favicon, textures/grass (césped del fondo), models y
                  vendor/mediapipe (recorte de fotos), vendor/plyr (iconos y vídeo vacío del reproductor);
                  manifest.webmanifest, sw.js, offline.html e icons/ (la app instalable y las notificaciones)
scripts/          check-palette.mjs: ningún tono de Tailwind sin token o sin justificar; bundle-report.mjs: tamaño
                  del build para el resumen del CI
src/
├── pwa.ts        la app instalable: registra el service worker, abre lo que se toca en una notificación y la
│                 suscripción de cada sesión
├── api/          http.ts (fetch con JWT renovado al vuelo, X-Season, caché, prefetch y sessionCall para renovar o
│                 cerrar la sesión con su cookie; reexporta ApiError y los demás errores, que están en errors.ts), index.ts (`api`, montado con un archivo por recurso:
│                 auth.ts, clubs.ts, squads.ts, trainings.ts, videos.ts, passes.ts...; lo que comparten, en cacheTimes.ts
│                 y queryString.ts), admin.ts (administración), videoUpload.ts (trozos de la subida), loadingLabels.ts (barra de carga),
│                 appStatus.ts (si la web se está actualizando: /app-status.json y el 503 marcado)
├── types/        espejo de los DTOs de la API (api/ y trainings/, la de entrenamientos: un archivo por tema e
│                 index.ts, que los reexporta todos; más los de asistencia y cuentas sin club)
├── stores/       auth, adminSession, sessionSync (una sesión por navegador), season, alerts (campanita),
│                 accountNotices (avisos de la cuenta en la campanita), accountVerification (verificar la cuenta), search,
│                 settings (tema), consent (cookies), push (notificaciones), loading (lo que se carga y los
│                 indicadores a la vista), compareSelection y
│                 videoUpload (la subida de un vídeo, que sigue al cambiar de página) y appStatus (en marcha o actualizando)
├── router/       rutas y guardas (requiresAuth, guestOnly, profileOnly, internal; ids de la URL solo GUID);
│                 updatingGuard.ts: mientras se actualiza, toda ruta a /actualizando
├── composables/  useAsync, useSquad, useSquadSync (la plantilla al día), useLivePoll, useBoxOffice (taquilla en directo), useFit, useSort, useBackFallback, useConfirm, useModalStack, useClipRange (tramo de una jugada),
│                 useSmoothSwap (cambio de contenido sin saltos), useLoaderGate (cuándo se ve un indicador), useRevealSuccessor (fundido de lo que llega),
│                 usePositionGrouping, usePresenceHeartbeat, useUnreadBadge (avisos en la pestaña), useAuthImage (imágenes con sesión), useAccountLicense,
│                 useToast (avisos flotantes), useResendVerification («Mandarlo otra vez» con su aviso),
│                 useOpenAlert (abrir un aviso: leído y a su página), useToastPlacement (dónde salen los avisos flotantes),
│                 useSettledScroll (bajar a un ancla aunque lo de arriba cargue después)…
├── directives/   v-busy (botón ocupado)
├── utils/        formato y etiquetas, ámbitos, lesiones (sitio y ocasión), sanciones, dato de cada puesto, acta en
│                 papel (jsPDF), recorte de la foto (MediaPipe), analítica propia, validación de formularios y
│                 serviceWorker.ts (registro e «Instalar la app»), videoFileInfo.ts (lee un vídeo antes de subirlo),
│                 loaderTiming.ts (los tiempos de la carga), motion.ts (movimiento reducido), accountNotices.ts (los avisos
│                 de la cuenta, con sus pasos), alertKinds.ts (tipo, días que quedan y a dónde lleva cada aviso),
│                 accessToken.ts (lo que dice el token de acceso: caducidad, sesión y email; lo usa stores/auth.ts),
│                 webPush.ts (lo del navegador para las notificaciones push: qué tiene, sus claves, nombre del
│                 dispositivo, esperas con límite y sus fallos en castellano; lo usa stores/push.ts) y
│                 boxOfficeStorage.ts (lo que la taquilla guarda en el navegador: qué móvil es, la cola de toques y los
│                 que se pueden deshacer; lo usa useBoxOffice)
├── legal/        entity.ts: titular, fecha de versión y fuentes de datos (de los textos legales y de «Fuentes de datos»)
├── charts/       ECharts: registro y tema, ejes, degradados, constructores de opciones y gráficos del previsor y de
│                 los aciertos de la previa (previewAccuracy.ts; sus cuentas y textos, en utils/previewAccuracy.ts)
├── components/
│   ├── layout/       AppShell (cabecera y «Volver»), AppFooter (pie), account/ (menú de la cuenta), ThemeToggle,
│   │                 AuthPanel, BrandMark, LoadingBar, SeasonSwitcher
│   ├── backgrounds/  GrassField (césped del fondo con viento)
│   ├── auth/         AuthPitchPlay (pizarra de las pantallas de acceso), AppFeaturesInfo («Qué incluye»),
│   │                 ChangePasswordCard, AccountVerificationCard («Verifica tu cuenta» en la configuración)
│   ├── ui/           SearchSelect, ChoiceToggle, SearchCombobox, ResponsiveTabs, FitBox, SortHeader, SortPicker,
│   │                 BackButton, Modal, ConfirmDialog, ToastHost y ToastItem (avisos flotantes), ErrorPage, StatCard,
│   │                 Badge, Alert, InfoTip (ayuda tras un botón «i»), loading/ (LoadingState, el indicador de carga, y sus
│   │                 esqueletos)…
│   ├── sheet/        InternalSheetTable (acta interna), OfficialSheetPanel, SheetComparison, SheetReferees,
│   │                 VideoProposalPanel («Del vídeo», con VideoCrop y VideoMomentsModal), SheetOpenBadge (acta
│   │                 sin cerrar por el árbitro)
│   ├── videos/       MatchVideos (lista, análisis, pases y visualizaciones), VideoUploader (elegir y comprobar),
│   │                 VideoFileCheck (apto o no, requisitos y espacio), videoChecks.ts, UploadDock (panel flotante de
│   │                 la subida), VideoPlayer (Plyr; ±10 s con botones y doble clic a los lados; avisa cuando cuenta como
│   │                 visto), VideoViewersModal (quién lo ha visto)
│   ├── highlights/   HighlightEditor (recortar bajo el vídeo), ClipRangeFields (inicio y final de un tramo), HighlightLibrary (la biblioteca), HighlightCard,
│   │                 HighlightPoster, HighlightPlayerModal, HighlightEditModal, HighlightSendModal, HighlightQuotaAlert,
│   │                 ClubHighlightsPlayer (un jugador en la página del club), ClubClipPlayerModal (un recorte desde
│   │                 «Espacio de vídeo»), useTicketedStream (pide el ticket y el enlace del reproductor, sin respuestas
│   │                 viejas) y highlights.ts (tipos, tiempos y cupo)
│   ├── trainings/    TrainingCalendar (FullCalendar; con eventos de varios equipos en la agenda del club, cada uno con
│   │                 CalendarTeamMark: su escudo y la letra del filial de teamMarks), calendarLayout.ts (medidas y horas
│   │                 que comparte con AgendaCalendar: Mes, Semana y Día en el mismo alto, Semana y Día con las horas
│   │                 desplazándose por dentro y abiertas en lo primero), squadDesks.ts (lo de cada plantilla en las agendas del
│   │                 técnico y del club), SquadAgendaBoard (la agenda de una sola plantilla: la del jugador y la que
│   │                 consulta el administrador),
│   │                 sesiones, ejercicios y biblioteca, jugadores a prueba,
│   │                 MatchCallUpPanel (convocatoria) y attendance/ (asistencia en cuatro vistas)
│   ├── squads/       SquadAccessCard, lesiones (InjuryPanel, InjuryFormModal, InjuryDocuments), DisciplineBadge,
│   │                 SquadSeasonTable, AddSquadPlayerModal
│   ├── players/      PlayerPhotoWizard y PhotoEditor (foto de la ficha), PlayerHeroCard, PlayerMatchLog…
│   ├── teams/        TeamCrest, CrestImage, TeamSwitcher (elegir el equipo con el que se trabaja), PlayerAvatar, ClubRosterEditor, TeamPitchEditor, TeamStaffCard…
│   ├── matches/      MatchPreview (previa), NextMatchCard, MatchResultPill, MatchdayFixtures, HeroMatchday…
│   ├── competitions/ TerritoryLeagueSelect (elegir el ámbito y luego la liga, en toda la app)
│   ├── league/       LeaguePredictor (previsor), PredictionList, TeamForecast, PreviewAccuracy, PreviewAccuracyCard y
│   │                 TeamPreviewAccuracy (aciertos de la previa; el último, los de tu equipo)
│   ├── referees/     MatchOfficialsPanel y la nota al equipo arbitral (StarInput, StarRating…); las jugadas adjuntas:
│   │                 RefereeClipCutModal (recortarla), RefereeClipDrafts (las preparadas, sin guardar), RefereeClipList,
│   │                 RefereeClipPlayerModal, RefereeVerdictBadge y refereeClips.ts
│   ├── passes/       MatchPassesPanel (pestaña «Pases» del acta interna), PassGenerator, PassRecipientPicker (a
│   │                 qué cuenta mandar el pase), las tablas de Mis pases (GivenPassesTable, PassesToRedeemTable,
│   │                 RedeemedPassesTable y MyPassRequestsTable, con passes.ts), RequestAccessModal,
│   │                 ClubBalanceCard («Cobrar»), ClubPayoutsTab
│   ├── attendance/   taquilla: BoxOfficeBoard (la de la puerta, en directo), HomeMatchCalendar (partidos en casa),
│   │                 TicketTypesModal (tipos y precios), DoorLinkModal (enlace con QR), OwnMatchModal
│   │                 (partidos propios: amistosos, copa, torneos; nombres y tipos en ownMatch.ts),
│   │                 ExportAttendanceModal (exportar en Excel o CSV, con exportFile.ts) y boxOfficeTeams.ts
│   │                 (qué equipo se abre y lo que dice de cada uno el selector)
│   ├── licensing/    PlanCards, LicensePanel (la licencia en corto en *Mi club*), LicenseBanner,
│   │                 IndividualLicenseSection (licencia individual), MockCheckoutForm (pasarela simulada), StorageMeter,
│   │                 TeamStorageItem, StoragePacksEditor y StoragePacksBlocked (espacio de cada equipo),
│   │                 StorageVideosTable y StorageClipsTable (los vídeos y las jugadas que lo ocupan, con storageTable.ts
│   │                 y storageClips.ts), plans.ts
│   │                 (precios y cobro al momento), teamBilling.ts (vincular o quitar un equipo); subscription/: «Mi suscripción» (ClubSubscriptionPanel y
│   │                 CoachSubscriptionPanel con sus tarjetas; textos y cuentas en subscriptionView.ts)
│   ├── personal/     herramientas propias: FollowButton, FollowCard, OwnToolsPanel, OwnToolsLocked, AgendaCalendar
│   │                 (con agenda.ts), AgendaPlanChooser, PlannedSessionModal y ExerciseCopyModal (copiar ejercicios
│   │                 entre tu biblioteca y la plantilla)
│   ├── admin/        paneles de /jobs y AdminMfaStep (segundo factor)
│   ├── search/       SearchPalette, SearchTrigger, DashboardSearch
│   └── alerts/ (AlertBell, la campanita; AccountNoticeItem y ResendVerificationAction, los avisos de la cuenta en ella;
│       AccountNoticeCard y AlertCard, sus fichas en la página «Avisos»; accountNoticeActions.ts), charts/, clubs/ (ClubPicker, ClubCrestEditor, VerifiedBadge; appointmentGroups.ts, los nombramientos por equipo), federations/ (FederationList:
│       la nacional y la de la comunidad de un equipo), home/ (escaparates de la portada), legal/ (LegalPage, MailLink, DataSourceSection), privacy/ (CookieBanner,
│       PrivacyChoicesIcon), settings/ (PushSettingsCard: las notificaciones; ClubFederationCard: «Tu federación»), status/
│       (SubstitutionBoard y updating.ts, la página «Actualizando») y suggestions/
│       (sugerencias de los jugadores al acta)
└── views/        HomeView (portada o panel de cada cuenta), LoginView, RegisterView, ForgotPasswordView
                  (/recuperar-contrasena), ResetPasswordView (/contrasena-nueva), VerifyAccountView
                  (/verificar-cuenta), JoinView (/invitacion),
                  TeamsView, TeamDetailView, PlayerCardView, MatchDetailView, LeagueView, SearchView, SettingsView, AlertsView («Avisos»),
                  ServerErrorView, NotFoundView y UpdatingView (/actualizando: publicando una versión nueva, no un error)
    ├── subscription/ MySubscriptionView (/mi-suscripcion): «Mi suscripción» del club y del técnico
    ├── club/     ClubHomeView, LicensePlansView (/licencias), LicenseCheckoutView (/pago), ClubPassesView,
    │             ClubAttendanceView (/club/taquilla), ClubBoxOfficeView (/club/taquilla/:matchId, en directo),
    │             ClubAgendaView (/club/agenda), ClubStorageView (/club/espacio), ClubHighlightsView (/club/jugadas)
    ├── attendance/ DoorBoxOfficeView (/taquilla/:token): la taquilla con el enlace de la puerta, sin cuenta
    ├── coach/    CoachHomeView, CoachProfileView, RedeemView (/codigo-acceso)
    ├── player/   PlayerDashboardView, PlayerAgendaLayoutView (/mi-agenda, con PlayerAgendaView y MyCallUpsView), MyProfileView,
    │             MyHighlightsView (/mis-jugadas)
    ├── squad/    SquadLayoutView (cabecera y pestañas) con SquadPlayersView, SquadMatchesView, SquadStatsView,
    │             SquadCompareView, SquadPlayerProfileView y MatchSheetView (el partido); las antiguas direcciones de
    │             la convocatoria y de la agenda redirigen (a su pestaña y a la agenda de cada cuenta), salvo la de
    │             la agenda para el administrador: SquadAgendaView, la agenda de la plantilla en solo lectura
    ├── personal/ AgendaLayoutView (/agenda) con AgendaView, AgendaAttendanceView, MyLibraryView, AgendaHighlightsView
    │             y FollowsView;
    │             FollowsView (/seguimiento)
    ├── passes/   PassRedeemView (/pase), MyPassesView (/mis-pases)
    ├── referees/ RefereesView, RefereeView
    ├── admin/    JobsView (/jobs)
    └── legal/    PrivacyView, TermsView, CookiesView, DataSourcesView
```

Convenciones:

- Los tipos de `src/types/` deben mantenerse alineados con los DTOs del backend (los enums viajan como string).
- Las llamadas a la API pasan siempre por `src/api/` (`api`, de `index.ts`, con un archivo por recurso; la administración,
  `admin.ts`); los errores llegan
  como `ApiError` con `fieldErrors` (claves en camelCase) para pintarlos bajo cada campo.
- Las vistas usan `useAsync` para carga/error, `LoadingState` mientras llegan los datos (nunca un «Cargando…» suelto
  ni un esqueleto a mano fuera de su hueco) y los componentes de `ui/` para mantener el mismo lenguaje visual.
- Lo que puede hacer cada cuenta lo decide la API (`canManage`, `canEdit`, `canSupervise`, `canView`, 403); la UI solo
  oculta lo que no procede.
- Colores solo con tokens (`pnpm lint:colors`), desplegables con `SearchSelect`, pocas opciones con `ChoiceToggle`,
  tablas ordenables con `useSort` + `SortHeader`, y nada cortado con «…» de 280 a 2560 px.
- Al usuario nunca se le enseña el nombre técnico de una cookie o de un dato guardado en el navegador: solo qué hace.
- Cada función nueva tiene su línea en «Qué incluye» (`components/auth/AppFeaturesInfo.vue`) y su sitio en las
  condiciones, la privacidad o la política de cookies, subiendo `legalVersion` (`src/legal/entity.ts`).
- Los tests van junto al código, en la carpeta `__tests__/` de cada sitio (`src/test/` tiene el arranque y las
  fábricas de datos); los recorridos por la web, en `e2e/`. Ver «Tests».

## Siguientes pasos sugeridos

- Pasarela de pago real: la página de pago ya admite la vuelta de Stripe Checkout, pero la API usa la simulada en todos
  los entornos; falta también la cuenta de cobro real de los clubes, sin la que los pases solo pueden ser gratis.
- Rellenar el acta desde el móvil nada más terminar el partido, también sin cobertura (la web ya se instala como app;
  hoy, el acta en papel), y retransmisión en directo de los partidos.
- Rellenar los datos del titular en `src/legal/entity.ts` antes de abrir el servicio al público.
