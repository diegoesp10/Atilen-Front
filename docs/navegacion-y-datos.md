# Navegación y datos

- **Menú principal y barra de abajo** (11-12-2026): los apartados de cada cuenta salen de
  `components/layout/nav/mainNav.ts` (`buildNavLinks`, datos y reglas sin Vue, probados en su `__tests__`), y
  `useMainNav` los saca de la sesión. En el escritorio van en el menú de la cabecera (`AppShell`). En el móvil y la tablet
  (menos de 1024 px, o con el dedo hasta 1366 px, el ancho de un iPad Pro en horizontal) van en la **barra de abajo**,
  como en las apps (`TabBar.vue`): cuatro apartados con su icono de Font Awesome y, en el quinto hueco, «Más»
  (`TabBarMore.vue`), una hoja que sube con el resto de apartados, la temporada y la cuenta (el mismo panel que el
  desplegable de la cabecera, con su correo, Mi perfil, Mi suscripción, Configuración, Apariencia, Idioma y «Cerrar
  sesión»). Arriba quedan la marca, el buscador y la campanita (el botón «Buscar» de los paneles de inicio, `DashboardSearch`, solo sale en el escritorio). Los cuatro de cada cuenta: el club, «Mi club», «Agenda»,
  «Pases» y «Taquilla»; el técnico, «Mis plantillas» (o «Mi panel» sin club), «Agenda», «Equipos» y «Liga»; el jugador
  con equipo, «Mi panel», «Mi plantilla», «Partidos» y «Agenda»; el jugador sin equipo, «Mi panel», «Mis jugadas»,
  «Seguimiento» y «Equipos»; sin sesión, «Inicio», «Equipos», «Liga» y «Árbitros» («Configuración» y el tema, en
  «Más»; «Entrar» siempre arriba y «Darme de alta» también, salvo a 280 px, que pasa a «Más»); el administrador,
  «Administración», «Equipos», «Liga» y «Árbitros». Van los primeros de la cabecera; los marcados `secondary` («Mis
  pases» y «Árbitros») ceden su hueco (`splitTabBar`), y los rótulos largos llevan uno corto (`short`: «Plantillas»,
  «Jugadas») con el entero para el lector de pantalla (`tabBarAriaLabel`). En una ventana de escritorio donde el menú
  no cabe (los diez apartados del jugador en un portátil de 1280 px, por ejemplo) también bajan los apartados, pero la cuenta y la
  temporada siguen arriba (paso `tucked` de `useFit`); ya no hay menú ☰. La hoja se cierra al elegir, al navegar, al
  pulsar fuera, con Escape (el foco vuelve a «Más») y al volver a pulsar «Más», que se marca cuando la página abierta es
  de las suyas (un apartado de dentro o, en el móvil, la cuenta). Lo que mide la barra queda en `--tab-bar-h` y lo que
  tapa abajo, en `--bottom-inset` (`style.css`): el pie deja ese hueco debajo, y el aviso de cookies, los avisos
  flotantes, la subida de vídeo, la etiqueta de carga y la barra de la taquilla van encima; los desplegables que se
  colocan solos no cuentan ese trozo como sitio libre (`utils/viewport.ts`), y `scroll-padding-bottom` evita que un
  campo con el foco quede debajo. Con el dedo, mientras se escribe en un campo (`useOnScreenKeyboard`), la barra baja y
  se esconde para dejar sitio al teclado sin soltar su hueco, para que la página no se mueva al tocar un botón.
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
  `components/status/updating.ts`. Lo encienden los scripts de despliegue (ver [«Docker»](docker.md) y [«CI/CD»](ci-cd.md)).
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
- **Pedir el piloto**: mientras la beta está cerrada (`registration-options` dice que un club necesita invitación,
  `useClubInviteRequired`), la portada, los precios y el campo de la invitación del alta llevan a `/piloto`
  (`PilotRequestView`, sin cuenta). Manda club, nombre, cargo, correo, teléfono, equipos y mensaje a
  `POST /api/pilot-requests`, que responde siempre 202 (aunque ya lo hubiera pedido) o 429 tras tres en una hora; el
  campo `website`, fuera de la vista y del tabulador, es la trampa para robots. La administración las ve y las convierte
  en invitación en «Clubes e invitaciones» de `/jobs`.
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
  desde `main.ts`). Guarda la página sin conexión (`public/offline.html`) y su escudo y, solo con un acta preparada
  para el campo, la app (caché `tt-field`: la página, los archivos de la raíz que carga (`theme-init.js`, el favicon y
  el manifiesto) y los de `/assets` e `/icons` que necesita la página del partido, según `/field-files.json`, que saca
  el build del grafo de módulos (`build/fieldFiles.ts`: el arranque y la página con todo lo que carga, unos 2,3 MB de los
  5,5 de la app), más los que ha cargado la pestaña (`utils/fieldFiles.ts`); casa lo guardado sin mirar `Vary` (los
  scripts de módulo llevan `Origin`). Lo que ya no usa se borra en cada preparación, y todo, al no quedar ninguna acta
  en el móvil o al salir de la cuenta): las páginas van siempre a la red (con *navigation preload*, sin esperar a que
  arranque) y, sin conexión, salen de esa copia o, sin ella, de la página sin conexión; la API y `/media` no pasan por
  él. «Instalar la app» sale cuando el navegador lo ofrece (`beforeinstallprompt`: Chrome, Edge y Android); en iPhone,
  «Añadir a pantalla de inicio» de Safari. Al mantener pulsado el icono, cuatro accesos directos (`shortcuts`): Agenda
  (`/agenda`, que el router lleva a la de cada cuenta), Avisos, Taquilla (`/club/taquilla`) y Liga; y la ventana de
  instalar de Chrome enseña dos capturas de la taquilla de la puerta (`screenshots`, una estrecha y otra ancha). Los iconos
  de los accesos (`public/icons/shortcut-*.png`) y las capturas (`public/screenshots/`) los saca `pnpm pwa:assets`
  (`e2e/pwa-assets/assets.pwa.ts`, con la propia web y la API simulada, sin datos de nadie), y
  `src/__tests__/manifest.spec.ts` comprueba que todo lo que nombra el manifiesto existe, mide lo que dice y lleva a una
  página de verdad. `public/robots.txt` deja indexar lo público y aparta la API, los vídeos, las zonas de cada cuenta y
  los enlaces con código (la taquilla de la puerta, un pase, una invitación); `src/__tests__/robots.spec.ts` vigila que
  siga siendo válido y no aparte ninguna página pública.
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
  `prefers-reduced-motion`, sin fundidos ni brillos, con el mismo mínimo. Si una parte de la página no llega, en su
  sitio sale `LoadError` con el motivo y «Volver a intentarlo» (ver «Cargar, vacío y error» en [*Diseño*](diseno.md)).
- **En directo**: la convocatoria, el cambio de horario y la página de la plantilla (cada 15 s), la compresión de los
  vídeos y su análisis se ponen al día solos: preguntan solo por una huella o por el avance y piden lo entero cuando
  cambia (`useLivePoll`); con la pestaña oculta no preguntan. En la plantilla, `useSquadSync` junta las dos cosas: tras
  un cambio propio (una posición, una baja, una lesión) vuelve a pedir la plantilla sin barra de carga y sube una
  revisión con la que la temporada, los lesionados, las sanciones y los que están a prueba piden lo suyo en silencio;
  si la huella (`/api/squads/:id/stamp`) no coincide con la del detalle, olvida lo leído (`forgetReads`) y hace lo
  mismo. La taquilla en directo (`useBoxOffice`) pinta cada toque al momento, lo guarda en una cola del
  navegador (`utils/boxOfficeStorage.ts`) y lo manda en lotes con su id (los reintentos no cuentan dos veces); sin cobertura, la cola espera y se manda
  sola al volver (también tras recargar), y la huella, cada 5 s, trae lo de las otras puertas. El acta interna
  (`useInternalSheet`) hace lo mismo: lo escrito se guarda en el navegador (`sheetDraft.ts`, de la cuenta que lo
  escribe) y al guardar solo van las líneas cambiadas, cada una con la versión que se leyó; sin cobertura se queda
  pendiente y se reintenta (2, 4, 8, 15 y 30 s, y con el evento `online`); con un 409 se vuelve a pedir el acta, lo de
  los demás se pone debajo (`sheetMerge.ts`) y, si chocan en una línea, `SheetSyncNotices` enseña las dos. La copia del
  acta para abrirla sin conexión la lleva `useFieldCopy` (`utils/sheetCopies.ts`). El acta se abre a la hora del
  partido: antes, la del cuerpo técnico trae `opensAt` y `useTimeReached` la abre sola a esa hora (un temporizador,
  sin preguntar al servidor, así que también con la copia del móvil); si para el servidor aún no es la hora
  (`sheet.match_not_started`, el reloj del móvil va por delante), lo pendiente se vuelve a mandar en 30 s. La campanita (`AlertBell`) es de cualquier cuenta y el latido de presencia (`usePresenceHeartbeat`)
  alimenta «Gente en sesión». Los avisos sin leer salen también fuera de la página (`useUnreadBadge`, en `App.vue`):
  delante del título de la pestaña («(3) Atilen», «(99+)» por encima de 99) y, con la app instalada, en su icono
  (`navigator.setAppBadge`). Con la pestaña oculta no hay latido: cada push que llega, el service worker se lo dice a
  las pestañas abiertas (`postMessage` `tt-alerts`) y `pwa.ts` vuelve a pedir los avisos.
- **Buscador**: `SearchPalette` busca ligas, equipos, clubes, jugadores, técnicos, partidos y tus plantillas; se abre
  con Ctrl+F, ⌘F o «/» y tiene su página en `/buscar` (con cuenta).
- **Documentos privados** (titulaciones y documentos de lesión): la API los sirve solo con sesión y sin caché
  (`private, no-store`); `utils/privateFile.ts` los pide con `httpBlob` y los abre en una pestaña o los descarga. Una
  titulación privada, o un documento que no se enseña, da un 404 a los demás. Antes de subir la foto de una titulación,
  `withoutImageMetadata` la vuelve a pintar en un lienzo (hasta
  3000 px por lado) para quitarle los datos de la cámara y del lugar; si no puede, sube la original. En el perfil del
  técnico, `CoachQualificationsCard` recibe la lista de `CoachProfileDto.qualifications` (en el de otro, solo las
  públicas) y cada alta, cambio o borrado devuelve la lista entera, que sustituye a la de la página sin recargarla.
