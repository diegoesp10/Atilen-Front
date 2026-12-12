# Diseño

Tema **claro y oscuro** (`src/style.css`): todos los colores son variables CSS (`--t-*`) con un valor por tema, y las
utilidades de Tailwind apuntan a ellas (`@theme inline`), así que las vistas no saben de temas. Con cuenta, el tema se
elige en «Apariencia» del menú de la cuenta (abajo) o en su configuración (`ThemeSettingsCard`, un `ChoiceToggle` con Claro,
Oscuro y «Como el sistema»; las dos listas salen de `components/settings/options.ts`): en *Configuración* el club, el técnico
y el administrador, y el jugador en *Mi perfil*. Sin sesión, la cabecera lleva un sol o una luna delante de «Entrar» (`components/layout/ThemeToggle.vue`, que
pasa al tema contrario del que se ve con `settings.toggleTheme`), y en el móvil y la tablet, la línea «Tema claro» /
«Tema oscuro» de «Más», en la barra de abajo; con sesión no sale. Se guarda en el dispositivo (`stores/settings.ts`, atributo `data-theme`
en `<html>`, fijado antes de pintar desde `public/theme-init.js` para evitar parpadeos) y, sin elección, es el oscuro.
La escala `slate` es la escala de grises de la interfaz (slate-900 texto principal, slate-500 secundario, slate-200
líneas, slate-50 relleno sutil), `brand-*` es el azul de la marca y `surface`/`line`/`canvas` las superficies. Lo que
tiene significado va siempre por su token y nunca por un tono de Tailwind: estados (`danger`, `warning`, `success`,
`info`, con su `-solid` para los rótulos y sus variantes `-strong`, `-soft` y `-line`), resultados (`win`, `draw`, `loss`),
lo tuyo (`own`), el titular (`starter`), `gold` y `scrim`. Los `-solid` son los macizos que llevan letra encima (blanca, o
`on-*` en el ámbar y en los resultados), con 4,5:1 en los dos temas; `-soft` queda solo para resaltar una celda o una
casilla de una gráfica, nunca para un marcador o un aviso.
`scripts/check-palette.mjs` hace fallar el build si aparece otro tono: los colores de categoría (tipos de ejercicio,
local y visitante…) se justifican allí uno a uno.

**Rótulos** (Diego, 12-12-2026: los marcadores redondeados con fondo pastel «hacen muy visible que los estilos están
hechos por una IA»): todo lo que etiqueta, cuenta o avisa lleva el grafismo de una retransmisión deportiva: color macizo,
extremos cortados en diagonal y letra en mayúsculas, estrecha y muy negra. Nunca una pastilla redondeada ni un fondo claro
de color. Cada cosa tiene su pieza en `components/ui`, con los colores en `tag.ts` (`TagTone`) y los tipos de aviso en
`notice.ts` (`NoticeKind`):
- `Badge`, el marcador («Vigente», «Lesionado», «Cada 1 h»): solo texto, sin icono dentro. Donde en estrecho no cabe la
  palabra, sale un icono en su lugar, nunca los dos.
- `CountTag`, una cifra (lo pendiente, los elementos de una pestaña), y `ResultTag` (`components/matches`), el resultado
  de un partido: la letra en su color y los goles al lado.
- `IconTag`, el icono que encabeza una tarjeta o una ventana, o el número de un paso.
- `Alert`, un aviso dentro de la página: un rótulo con icono y palabra («Error», «Aviso», «Hecho», «Información», o algo más
  concreto con `label`: «En pausa», «Te toca a ti») y debajo el texto en tinta normal sobre gris. El color solo va en el
  rótulo. `NoticeBar` es el mismo aviso a todo lo ancho, bajo la cabecera, y `NoticeTag`, el rótulo suelto.
- Lo que se pulsa tiene la misma forma, sin mayúsculas, gris sin elegir y azul macizo elegido: `FilterChip` (un filtro o una
  acción suelta), `ChoiceToggle` y las pestañas `pills` y `segmented` de `ResponsiveTabs`.

El corte sale de las utilidades de `style.css`: `slant` (recorta por los dos lados), `slant-end` (solo por la derecha) y
`slant-fill`, para lo que se pulsa, que pinta la forma en un `::before` y así no recorta ni el foco ni la zona táctil (el
color va en `--slant-fill`). Con los colores forzados del sistema, los tres llevan un borde recto. `scripts/check-tags.mjs`
(`pnpm lint:tags`, también en el build y en la CI) falla si alguien vuelve a hacer a mano una pastilla, un fondo claro de
estado, una caja pastel para un icono o un icono dentro de un `Badge`; lo que de verdad no es un marcador (la celda de una
tabla que no coincide, el mapa de calor de la asistencia) se justifica allí. Siguen redondos el día de hoy en la rejilla
del mes, los interruptores, los puntos y muestras de color, las barras de progreso, las fotos y los escudos.

Tipografía: **Archivo** (variable) para todo; titulares y etiquetas la estrechan (`font-display`) y las cifras grandes
usan números tabulares (`font-figures`). La letra más pequeña es `text-2xs` (11 px). Hay tres anchos de página:
`max-w-narrow` (formularios y listas de una columna), `max-w-medium` (páginas de dos columnas, como el buscador o el
pago) y `max-w-page` (el marco de todo lo demás, hasta 2240 px: en pantallas de hasta ese ancho el contenido va de
lado a lado con el mismo margen que la cabecera, y en una de 2560 px quedan 200 px de fondo a cada lado). La
cabecera no lleva marco y ocupa todo el ancho. En una pantalla ancha la marca va a la izquierda del todo, la cuenta a la
derecha del todo, y el menú, centrado en la pantalla. Para eso es una rejilla de tres columnas con los
lados en `minmax(max-content, 1fr)`: si el más ancho no cabe en su mitad, el menú se aparta del centro lo justo. Con `1fr`
a secas, un ancho mínimo dentro (`min-w-tap`, la zona del dedo) deja la columna más estrecha que lo que lleva, `useFit`
cree que cabe y una pieza tapa a otra. El sitio de sobra es para el menú, el nombre de la
marca y el buscador. En el móvil y la tablet el menú va en la **barra de abajo**, como en las apps (ver «Menú principal
y barra de abajo» en [*Navegación y datos*](navegacion-y-datos.md)): fija, con cuatro apartados con su icono y «Más»;
los cuatro y lo de «Más», en `components/layout/nav/mainNav.ts`. Se ve igual que la cabecera (`bg-surface`, raya
`border-line`); el apartado abierto va en `slate-900` con una raya de `brand-500` encima, los demás en `slate-500`, y los
rótulos, en `text-2xs` y en una línea: en el móvil más estrecho la letra se estrecha (Archivo, variable a lo ancho)
antes que cortarse.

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
si no cabe, la letra encoge hasta text-2xs, 11 px, y, si ni así, se corta con «…» y el texto entero va en el título); luego «Mi perfil» (técnico y jugador), «Mi suscripción» (club y técnico), «Configuración», «Apariencia» (el tema) e
«Idioma» (`MenuSubmenu`, una lista al lado, a la izquierda, con la elegida marcada), y «Cerrar sesión» en rojo, que
`AppShell` confirma antes de cerrar. El administrador tiene el mismo menú tras «Administrador», con «Actualizar» (solo
en `/jobs`) y «Configuración», sin su nombre. «Idioma» solo ofrece el español: la lista está preparada en
`components/settings/options.ts` (`LANGUAGE_OPTIONS`) para cuando haya traducciones, y elegirlo aún no guarda nada.
Teclado: Enter, espacio o la flecha abajo abren el menú en su primera opción; las flechas recorren el nivel (`menuKeys.ts`,
con `data-menu-level` y `data-menu-item`), la derecha abre un submenú en la opción marcada, la izquierda y Escape lo
cierran, y Escape cierra el menú y vuelve al botón. En «Más» de la barra de abajo va el mismo panel (`inline`): los
submenús se abren debajo, como un grupo de opciones, con la elegida a la vista. Lo que lleva (quién es, sus opciones y
cerrar la sesión) sale de `useAccountMenu`, el mismo para los dos sitios. Estilos: `.menu-panel`, `.menu-item` y `.menu-separator`
en `style.css`.

La regla es que nada se desborde ni se corte con «…», de 280 a 2560 px de ancho: la cabecera (`AppShell`) mide lo que
cabe con `useFit` y pasa de buscador ancho a lupa y del menú a la barra de abajo; las pestañas son `ResponsiveTabs` (se pliegan
en un menú) y las tablas que tienen que caber, `FitTable` (o `FitBox` a mano, si llevan algo especial). Una tabla nunca parte una palabra ni pisa la columna de al
lado: ninguna celda lleva tope de ancho (`max-w-*`, `max-w-0`, `table-fixed`), porque una celda con tope se queda en él
aunque su palabra más larga no quepa y el nombre se parte letra a letra (la primera columna fija de `.table-sticky`
tampoco lo tiene); la columna se estrecha sola bajando de línea por palabras. Un texto con ancho de partida lleva
`min-w-min` al lado (manda su palabra más larga) y, si detrás va otra columna fija, esta se corre lo que mida la primera
(`useFirstColumnWidth`, en la asistencia por día y por semana). Las etiquetas junto a un nombre (lesionado, sanción) van
en una fila que se pliega (`flex-wrap`) y bajan debajo antes que quitarle sitio. Solo códigos y direcciones se
parten por cualquier sitio (`break-all`, `wrap-anywhere`); un correo, con `EmailText`, baja tras la arroba o un punto. Las
tablas las mide `tableLayoutIssues` (`e2e/support/layout.ts`), de 280 a 2560 px, en los e2e de la plantilla, la taquilla,
la ficha del equipo y el acta interna; una página entera, `pageLayoutIssues`, en las de enlace con código y en la
administración. En el móvil, una tabla se lee
sin desplazar de lado: el ancho mínimo (`min-w-[30rem]`…) va solo desde 640 px (`sm:`), las celdas pasan de 8 a 4 px de
relleno y la columna que sobra (`col-sm`) dobla su texto debajo del nombre del dato (así lo hacen los datos del equipo
del acta interna y lo que propone el vídeo). Solo se desplazan las tablas anchas de la asistencia, con la primera
columna fija (`.table-sticky`). Una tabla es `position: relative` (`style.css`): lo que lleva dentro para el lector de
pantalla (`sr-only`, absoluto) se coloca respecto a ella y no ensancha la página. En una fila que se pliega
(`flex flex-wrap`) lo que tiene que encoger lleva un ancho de partida (`basis-40`): con `flex-1` a secas se queda en 0
y la columna de al lado no baja nunca (el nombre salía letra a letra en el historial del técnico y en los equipos del
vídeo). Un grupo de cifras en una celda (goles, tarjetas y minutos de la plantilla) es `flex-wrap`: en el móvil baja a
una segunda línea, cada cifra entera, antes que ensanchar la tabla. La cabecera que ordena (`SortHeader`) tiene una
zona de pulsación invisible que sobresale 4 px por los lados: si es la última columna, la celda lleva `pr-1` para que
esa zona no haga desplazable la tabla (pasaba con «TA/TR» del acta pública). Si lo más ancho de una columna es su
cabecera, `SortHeader` lleva `shortLabel`: por debajo de 640 px enseña esa palabra corta («Temp.» por «Temporada» en la
plantilla del equipo). Las columnas que el móvil oculta (`col-sm`) no se pierden: sus cifras van en la línea de debajo
del nombre (minutos, goles y asistencias en «Tus últimas actas» del jugador). El «Ordenar por» de `SortPicker`, el
único de la app (las fichas del acta, el acta interna en solo lectura y la previa), baja el desplegable con su flecha a
otra línea antes que cortar la columna elegida con «…». Si lo que no cabe es una columna con controles, también baja
bajo el nombre: en «Nombramientos» del club, por debajo de 768 px (`col-md` y un bloque `md:hidden`), el estado con su
código y la validez van debajo del técnico, también la fecha mientras se cambia; cada pieza es un componente
(`AppointmentStatus`, `AppointmentValidity`) que se pinta en los dos sitios. En el editor de la plantilla del club,
por debajo de 360 px (`col-xs`), la «Temporada» va bajo el jugador. Los botones de acción de una fila van uno encima de
otro en el móvil, a 8 px, para que sus zonas de 44 px no se pisen. Tres cifras en fila (el balance del técnico, la
taquilla del equipo) quitan relleno por debajo de 360 px: «Empatados» y «Sin apuntar» caben enteras. Una cifra dentro
de una barra (las probabilidades de la previa) solo se pinta si su tramo mide 2,5rem (`@container` en el tramo): con
un porcentaje fijo, un 14 % salía cortado a 280 px.

**Las tablas de la administración** son todas `FitTable` (`components/ui/FitTable.vue`, con sus tipos en `table.ts`), y
una tabla nueva, también: prueba tres formas y se queda la primera que cabe en su caja (no en la pantalla): tabla, tabla
con menos relleno y, si tampoco, una ficha por fila con el rótulo de cada dato y «Ordenar por». Las columnas se dicen una
vez (`FitColumn`) y de ahí salen la cabecera, los rótulos y el selector; cada celda es un slot con la clave de su columna
y el orden, el `useSort` de quien la usa. En la ficha, `bare` quita el rótulo a lo que se explica solo (un nombre, una
insignia, los botones) e `inline` junta los datos cortos en una línea. Con `class="max-h-…"` la lista va en su propio
scroll, y al refrescarse se queda donde estaba: `useFit` deja el scroll como lo encontró después de medir. Los filtros de
encima son `ChoiceToggle`, no pastillas sueltas, y los textos no llevan «…» ni a 280 px.

**Las páginas de enlace con código** (desde el 12-12-2026: contraseña nueva, verificar la cuenta, invitación, código del
técnico, pase, pago y puerta de la taquilla) se abren casi siempre en el móvil. El código se escribe en `CodeForm`, el
mismo en las tres páginas que lo piden: en el móvil, el campo y el botón van uno debajo del otro, a todo el ancho, como
el botón principal de la página. Un correo que no se puede cambiar va en texto, que baja de línea, y no en un campo, que
lo cortaba. Un importe va siempre en una línea con su «€»: si no cabe, baja la letra (`BoxOfficeTotals`). En los botones
de la puerta (`BoxOfficeButton`), el nombre de la entrada baja a 14 px por debajo de 360 px de pantalla, y el «+1» sube
encima de la cifra si no caben juntos. El nombre accesible de un botón sale de lo que se ve, completado con texto oculto
(`sr-only`), y no de un `aria-label` que diga otra cosa: así responde también a la voz (WCAG 2.5.3).

Las tarjetas de un panel principal se pliegan pulsando su
título (`PanelCard` con `collapseKey`; para una tarjeta con su propia cabecera, `usePanelCollapse` con `CollapseToggle`
y `CollapseRegion`): la flecha gira, el cuerpo se desliza (sin transición con movimiento reducido), plegado queda inerte
e invisible y a la vista sigue lo que resume la tarjeta (slot `collapsed` y `aside`). Se recuerda por navegador
(`tt.panel.<clave>`, solo si está plegada) y `expandPanelOf(el)` o un `#ancla` de dentro la abren. Para elegir: `SearchSelect` es el desplegable con buscador
(grupos y teclado) que sustituye a los `<select>` nativos; `ChoiceToggle`, la opción entre pocas (en fila o en
rejilla); `FilterChip`, un filtro suelto de una lista; `ToggleSwitch`, el sí o no con su nombre al lado (`role="switch"`; pulsar el nombre también lo cambia, y lo
que haya que explicar va en su hueco, con una «i» si hace falta); `SearchCombobox`, el buscador que no toca la lista de debajo. Una liga se elige siempre igual, con
`TerritoryLeagueSelect` (`components/competitions`): dos `SearchSelect`, «Ámbito» (Nacional o la comunidad que la
organiza) y «Liga» (solo las de ese ámbito), uno al lado del otro si su caja da para los dos (`@container`) y si no, uno
debajo del otro. Los ámbitos salen de las propias ligas que manda la API (`CompetitionDto.territory`, con
`competitionOptions` y `optionsInTerritory` de `utils/territories.ts`), nunca de una lista fija: una comunidad nueva
aparece sola en cuanto el backend tiene ligas suyas. Al cambiar de ámbito se elige la primera liga del nuevo, que es la
de tu club si la tiene (van arriba, con «Tu club»); de entrada, la primera de la lista. Lo usan Liga (sus tres
pestañas), Equipos, la jornada y el previsor de la portada y, con «Categoría», Árbitros. Las tablas se ordenan con `useSort` +
`SortHeader` (si `FitTable` o `FitBox` las pasan a fichas, con el «Ordenar por» de `SortPicker`) y las listas de jugadores se pueden agrupar por posición (`GroupByPositionToggle`). Iconos de **Font
Awesome** (`src/icons.ts`). Los escudos (`TeamCrest`) van en un círculo claro en listas y fichas; dentro de los eventos
de los calendarios, con `bare`, enteros y sin círculo, sobre el color del evento (la API ya los sirve sin el fondo
blanco pintado). En la cabecera de la ficha de cada equipo y en la de «Mi club» el escudo va a la izquierda y el
nombre, la insignia y el subtítulo a su lado, con las acciones a la derecha (en el móvil, debajo): hueco `leading` de
`PageHeader` con `TeamCrest size="xl" shape="tile" decorative`, una tesela cuadrada de esquinas redondeadas de 64 px
(80 desde sm) donde el escudo se ve entero, sin que un círculo le recorte las puntas. En «Mi club» un lápiz pequeño en
la esquina del escudo lleva a Configuración, donde se cambia (con `aria-label`, porque es solo el icono).

**Fotos y escudos en grande** (Diego, 11-12-2026: «siempre que se haga click en cualquier foto de perfil o de club en
toda la app»): pulsar un escudo o una foto de perfil la abre en grande en un visor (`ui/zoom`). Lo hacen solos
`TeamCrest`, `PlayerAvatar` (y con ellos `TeamName` y `PlayerName`) y la foto recortada de `PlayerHeroCard`, porque su
caja es `ZoomableImage`: una foto o escudo nuevo se pinta siempre con ellos y ya se amplía. El visor (`ImageViewer`, con
`useLightbox`) es una capa de la pila de modales: velo oscuro, la imagen centrada y sin deformar en una tarjeta clara
(los escudos y las fotos recortadas no traen fondo), con el nombre debajo, del ancho de la pantalla y como mucho al doble
de su tamaño (más se vería borrosa), pero nunca por debajo de 512 px por el lado largo si cabe: una imagen pequeña o un
escudo en SVG que solo trae su caja (el navegador le da 150 px de alto) también se ven grandes. La proporción se mide
como la pinta el navegador, no con `naturalWidth` y `naturalHeight`. Enseña la imagen más grande que hay: el escudo original, no la miniatura de 64 a
192 px que pinta la lista; las fotos se sirven en un solo tamaño. Se cierra con la equis, con Escape o pulsando fuera;
mientras está abierto la página no se mueve y el foco no sale de él, y al cerrarse vuelve a la imagen. Dónde está la
imagen decide cómo se pulsa (`zoomModeFor`, en `zoom.ts`):
- suelta, dentro de un enlace o de una fila que se pulsa: es un botón (`role="button"`, Enter al bajar la tecla y el
  espacio al soltarla, zona táctil de 44 px con `tap-target`); ampliar no sigue el enlace ni hace lo de la fila, que sigue
  igual en el resto. Con Ctrl, Cmd o Mayúsculas el enlace se abre como siempre;
- dentro de un botón (una tarjeta o una fila que es un botón): solo con el ratón o el dedo, porque un control dentro de
  otro no lo ve el lector de pantalla (regla nested-interactive de axe);
- dentro de lo que se elige (una opción, una pestaña, una casilla) no se amplía, ni con `zoomable` en false: los
  desplegables (`SearchSelect`, `SearchCombobox`), el cambio de equipo (`TeamSwitcher`) y el botón del menú de la cuenta,
  donde pulsar la imagen elige o abre el menú.

Sin imagen (las iniciales o el escudo genérico) no se abre nada. Las cuentas verificadas (las que han aceptado el correo del alta) llevan junto a su nombre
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
  privado hasta renovarla). Los tres son `NoticeBar`.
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
  componentes, como `confirmDialog`) y `ToastHost`, montado una vez en `AppShell`; cada uno (`ToastItem`) lleva su rótulo
  pegado encima. Arriba a la izquierda, justo bajo la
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
sin WebGL 2, se para con una ventana abierta o tras 20 s sin actividad, y con «ahorro de datos» no se carga. Por ser
fijo, nunca asoma por debajo del pie: la página ocupa al menos lo que se ve y no rebota (ver «Pie» en
[*Textos legales*](textos-legales.md)). Las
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
está cargando y el esqueleto con la forma de lo que viene (ver «Carga» en [*Navegación y datos*](navegacion-y-datos.md)). Lo que se recarga con
datos a la vista se atenúa (`.is-refreshing`, tras 120 ms para no parpadear) en vez de desaparecer, y `useSmoothSwap` cambia el contenido de una caja
sin que salte: lleva la altura de la anterior a la nueva y termina con un fundido corto (nada de eso con
`prefers-reduced-motion`). Los gráficos tienen un tema de ECharts por cada tema de la interfaz (`charts/theme.ts`).

**Gráficos en el móvil** (desde el 11-12-2026): `AppChart` mide su caja y cada constructor de opciones recibe ese
tamaño (`ChartSize`, `charts/layout.ts`); por debajo de 480 px de ancho (`isCompact`) cambia de forma para leerse:
leyenda arriba en las líneas que necesite (su alto se calcula como lo coloca ECharts, así nunca pisa el dibujo), nombres
de los ejes sobre su eje, los rankings con el nombre encima de cada barra y su alto según las filas, las acciones por 90'
en barras tumbadas, el reparto de goles con la leyenda entera debajo (sin páginas) y los radares con el radio en el que
caben los nombres de sus ejes (partidos entre palabras) y el alto justo (`fitRadar`, `fittedRadarHeight`). Las
etiquetas de los ejes que no caben se saltan (`hideOverlap`), nunca se pisan. En el escritorio, los de siempre. En la
cabecera de «Datos del equipo» (`TeamSeasonStats`), si los nombres no caben quedan los escudos y, en lo más estrecho,
los escudos con el punto de su color (`FitBox`). Los rivales en los globos de los gráficos van con «vs» y «en casa» o
«fuera».

**El mes en el móvil, como el del iPhone** (desde el 11-12-2026): una web no puede usar el calendario de iOS, así que
la vista *Mes* de las agendas (`TrainingCalendar` y `AgendaCalendar`) imita su patrón por debajo de 640 px
(`useCompactMonth`): el mes en una cuadrícula propia (`CalendarMonthGrid`, con `calendarMonth.ts`) con un punto del
color de cada cosa del día (tres como mucho y un «+»), hoy con el número en color y el día elegido en un círculo; se
cambia de mes deslizando a los lados o con las flechas, y debajo FullCalendar enseña el día elegido en su vista de
lista (`listDay`) con las mismas fichas de siempre. Con el teclado, las flechas mueven el día. En una lista estrecha
(`narrowListOptions` en `calendarLayout.ts`), por debajo de 336 px de calendario el día y la fecha van cortos («mié»,
«23 sept») y, por debajo de 260 px (móviles de 280 a 300 px), el día va encima de sus eventos: al lado les dejaba
menos de 100 px y el nombre del rival se partía.

**Con el dedo** (desde el 10-12-2026): con un puntero grueso (`pointer: coarse`: móvil y tableta), todo lo que se pulsa
tiene al menos 44 × 44 px de zona táctil (WCAG 2.5.5; `--tap-size` en `style.css`). Los botones (`.btn*`), las filas de
menú, los campos, las casillas con su etiqueta y los `<summary>` lo tienen solos; en un componente, `pointer-coarse:min-h-tap`
(o `h-tap` y `w-tap`) cuando el control puede crecer, y la utilidad `.tap-target` cuando no debe: agranda la zona con
un `::after` invisible, centrado, sin cambiar el dibujo (enlaces sueltos como «Ver todos», la «i» de la ayuda, el
interruptor, la X de un aviso). No se pone en algo que recorta lo de dentro (`overflow-hidden`, `truncate`) ni en un
enlace dentro de una frase, ni en enlaces apilados a menos de 44 px (los nombres de los dorsales): el `::after` de uno
pisaría al de al lado, así que ahí crece el propio enlace (`pointer-coarse:inline-flex pointer-coarse:min-h-tap`). Los
mandos del reproductor (Plyr) hacen lo mismo con su propio `::after`, y la barra de progreso mide 44 px de alto para
arrastrarla. Las diez estrellas de la nota al árbitro, en el móvil más estrecho, no
llegan a 24 px de ancho: la casilla numérica de al lado es la alternativa del tamaño debido (WCAG 2.5.8). El
calendario de la taquilla, con el dedo y menos de 20rem de ancho (siete días de 44 px y sus huecos no caben), cambia la
cuadrícula por la lista de partidos del mes (`pointer-coarse:@max-[20rem]` en `HomeMatchCalendar`): cada uno con su
día, el rival, la hora y cómo va su taquilla. En el iPhone, los campos van a 16 px para que Safari no amplíe la página al tocarlos.
**El notch y las barras del sistema**: `index.html` pide `viewport-fit=cover` y lo fijo a los bordes respeta las zonas
seguras (`--safe-top`, `--safe-right`, `--safe-bottom` y `--safe-left`, de `env(safe-area-inset-*)`): la cabecera, la
barra de abajo, el pie, el aviso de cookies, los avisos flotantes, la campanita, el panel de subida, la barra de la
taquilla y las ventanas. Lo que va pegado abajo se separa `--bottom-inset`: la barra de abajo (`--tab-bar-h`, con su
zona segura) si la hay y, si no, la zona segura. La app instalable lleva accesos directos (mantener pulsado el icono: Agenda, Avisos, Taquilla y Liga) y
capturas para la ventana de instalar (ver «App instalable» en [*Navegación y datos*](navegacion-y-datos.md)).

**Cargar, vacío y error**, siempre con su pieza y nunca con un párrafo suelto: mientras llega, `LoadingState`; si no hay
nada, `EmptyState` (`compact` dentro de una tarjeta o una lista); y si una parte de la página no se ha podido cargar,
`LoadError` (`components/ui/LoadError.vue`): lo dice como aviso de error, con el motivo, y con «Volver a intentarlo»
(`onRetry`) sin recargar la página. Un fallo nunca se hace pasar por «no hay nada» ni deja un esqueleto esperando para
siempre; la página entera que no carga va a `ErrorPage` (`useAsync`). Los errores de guardar (aprobar, pagar) van
aparte, sobre lo que se estaba haciendo, para que no salgan junto a una lista vacía. Los calendarios, que se descargan
aparte, ocupan su sitio desde el principio con `lazyCalendar` (`components/ui/loading/lazyCalendar.ts`).
