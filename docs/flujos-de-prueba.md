# Flujos de prueba

Ninguna cuenta ni contraseña de prueba está en este repositorio: las cuentas se crean en *Darme de alta* (`/registro`).

**Club**: *Darme de alta* → «Club», eligiendo el club en el desplegable (`ClubPicker`: sus equipos quedan
vinculados). Si la API pide invitación para la beta, el alta de un club necesita la del administrador (enlace
`/registro?beta=CÓDIGO`, que deja el club elegido). Sin invitación, el club la pide en **«Pedir el piloto»** (`/piloto`,
enlazado desde la portada, los precios y el campo de la invitación del alta, solo mientras la beta está cerrada:
`useClubInviteRequired`): club, nombre, cargo, correo, teléfono, equipos y mensaje; la respuesta es siempre la misma y
lleva un campo trampa para robots fuera de la vista. Al administrador le llega un correo y la solicitud sale en
«Clubes e invitaciones». → *Mi club*: arriba, **«Primeros pasos»** mientras le falte alguno (`ClubGettingStarted`, con
la lógica en `home/gettingStarted.ts`, sacada de lo que ya tiene el club sin guardar nada aparte): verificar la cuenta
(«Mandar el correo otra vez»), equipos, abrir la plantilla, nombrar a un técnico, que entre con su código, jugadores en
la plantilla (`activePlayers` de cada equipo) y contratar la licencia; con todo hecho, no sale. Después, «Gestión del club» (Agenda del club, Taquilla, Pases,
Licencias y Nombrar técnicos) y una tarjeta por equipo con su licencia y sus técnicos vigentes («Abrir plantilla» la crea si aún no
la tiene esta temporada) → **«Nombrar a un técnico»** (equipo, nombre, rol y validez; por defecto hasta el final de la
temporada) → **«Crear nombramiento y código»**: aparece el **código de acceso** para entregárselo. «Nombramientos» va
**por equipo** (`components/clubs/appointmentGroups.ts`, 09-12-2026): cada equipo del club, en el orden de «Equipos del
club» y también sin nadie, con su cuerpo técnico debajo, sus vigentes y por canjear y «Nombrar», que deja el equipo
elegido en el formulario (si el formulario está plegado, lo abre); los de un equipo que ya no es del club, al final.
Cada técnico lleva su puesto en un rótulo y al lado su equipo (`StaffRoleTag`: «Fisio · CD Vallobín», con el
escudo). Desde ahí se prorroga, acorta o revoca cada uno. «Licencia del club» cuenta los técnicos a la vista
(`StaffSeatsCounter`: «4/10», «Te quedan 6 plazas», una casilla por plaza; lo mismo en *Mi suscripción*) junto al
espacio de vídeo. **Cada tarjeta del panel se pliega** pulsando su título (`PanelCard` / `usePanelCollapse`, 11-12-2026):
Primeros pasos, Gestión del club, cada plantilla, Árbitros, Aciertos de la previa, Equipos, Filiales, Licencia, Nombrar
y Nombramientos; plegada deja a la vista su estado (la licencia, «4/10 técnicos») y este navegador lo recuerda
(`tt.panel.*`). Un enlace o un botón que lleva a algo de una tarjeta plegada la abre. En «Aciertos de la previa» el club
elige el equipo en un desplegable con todos los suyos (`previewTeamChoices.ts`; los que aún no han jugado salen con «sin
partidos jugados»). El club consulta todo lo de sus plantillas («Tu club · consulta») sin escribir en ellas. En *Licencias* (`/licencias`, también `/precios`) contrata la licencia de club con todos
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
a los entrenamientos (`TrainingAttendancePanel`) de un equipo: el elegido o, sin elegir, el primero. En el calendario
el filtro tiene «Todos» (los entrenamientos y partidos de todos los equipos); en la asistencia, un desplegable «Equipo»
(`SearchSelect`) siempre a la vista con todos los equipos del club, y los que no tienen plantilla esta temporada salen
sin poder elegirse; se pide solo al abrir la pestaña, y el equipo elegido pasa de una pestaña a la otra. También pide la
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
del club (`components/clubs/ClubSocialLinks.vue`: enlaces con el icono de marca de Font Awesome —`@fortawesome/free-brands-svg-icons`,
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
  del botón activo. Bajo cada ficha, de dónde salió (`squadPlayerSourceLabels`). Debajo, dos subpestañas (`ResponsiveTabs`, variante `pills`, la elegida en `?tab=`, y «Plantilla»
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
jugadores en forma del rival). Desde la hora del partido, sin esperar al resultado, «Acta interna» y «Comparador»; y
cuando ya se ha jugado, el resto:

- **«Acta interna»**: se abre a la hora del partido (el cuerpo técnico entra directamente en ella mientras se juega):
  marcar quién jugó, rellenar sus líneas y **«Guardar acta»** (la nota de cada jugador se calcula sola, y sin resultado
  todavía espera a que llegue; el dorsal es el del acta oficial y no se escribe a mano). Antes del partido, el cuerpo
  técnico ya la ve con la hora a la que se abre, «Acta en papel» y «Preparar para el campo»: a esa hora se abre sola,
  sin recargar y también sin conexión. Mientras falta el acta oficial, un aviso lo dice (cuando llegue, se compara en
  el «Comparador» y la app avisa a los dos equipos: el aviso «Acta oficial · ha llegado» de la campanita). Con el acta oficial cerrada y la interna aún vacía,
  llega **precargada** con lo de la federación (quién jugó, titular, minutos, goles, tarjetas y roja) y lo cambiado se
  marca hasta guardar; con líneas ya apuntadas, **«Completar con el acta oficial»** lo trae a lo que falte, y un aviso
  dice quién sale en la oficial sin ficha (y quién se ha marcado como jugado sin estar en ella). «Acta en papel» da un
  PDF para apuntar en directo. Lo escrito sigue al recargar (aviso con «Descartarlo»); sin conexión, «Guardar acta» lo
  deja «pendiente» y se envía solo al volver. Si otro técnico guarda la misma línea mientras tanto, sale lo suyo frente
  a lo tuyo, con «Quedarme con lo mío» y «Usar lo guardado» (igual en los datos del equipo). **«Preparar para el
  campo»** guarda el acta y la app en el móvil: sin conexión (el servidor parado vale), la dirección del partido se abre
  con esa copia en la pestaña del acta interna. La
  sección **«Del vídeo»** (`VideoProposalPanel`): «Analizar el vídeo» (en segundo plano), estado y calidad del
  análisis, cuál de los dos equipos es el tuyo, los datos del equipo propuestos frente a los del acta con una casilla
  cada uno, los jugadores seguidos con su recorte para asignarlos a una ficha, «Ver en el vídeo» cada acción en su
  segundo, «Completar con el acta oficial» (si está cerrada) y **«Volcar al acta»** (doble confirmación si cambia algo
  ya apuntado).
- **«Comparador»**: acta interna frente a la oficial, con las discrepancias marcadas y las líneas oficiales sin ficha;
  sin acta oficial todavía, dice que la app la descarga sola y avisa a los dos equipos al llegar.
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
cerrado el acta (sin goles, cambios ni tarjetas), la app lo marca con un rótulo ámbar (`SheetOpenBadge`; en las casillas del calendario, un reloj de arena; los textos, en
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
  Semana, Día y Lista (la vista se recuerda en `tt.calendar.view`, la misma que en la agenda del club; en el móvil, el
  Mes es como el del iPhone: puntos por día, se desliza de mes y debajo lo del día que se toca) con sus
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

**Administración**: `/jobs` (también `/cargatrabajo`), sin enlace en el menú; el apartado abierto va en la dirección
(`/jobs?apartado=licenses`, el enlace de los correos al administrador). Entra con el usuario del administrador
(ver [*Trabajos en segundo plano*](https://github.com/diegoesp10/Atilen-Back/blob/HEAD/docs/trabajos.md) en el backend) y, en Pilot y Production, con el código de 6 cifras de una app de autenticación (la primera
vez, con su QR). Pestañas: Trabajos y scrapeos, Descargas en directo, Aciertos de la previa, Gente en sesión, Licencias y cobros, Histórico de
pases, Vídeos, Clubes e invitaciones («Solicitudes de piloto», `PilotRequestsPanel`: abiertas o todas, marcar contactada,
descartar o recuperar, e «Invitar», que busca el club en el catálogo con el mismo buscador que las invitaciones,
`InvitationClubPicker`, crea la invitación y copia el enlace; las invitaciones de la beta y «Clubes verificados», `ClubVerificationsPanel`,
desde cuándo está verificado cada club y, al que no lo está, «Reenviar el correo» para que lo acepte), Moderación (comentarios y jugadas adjuntas de las notas a los árbitros, `RefereeClipsModeration`, y palabras prohibidas), Uso de la web, Cookies, Lesiones (tipos y sitios del cuerpo), Federación y Correo. Con su
sesión, la cabecera lleva «Administrador», el menú de la cuenta (`AccountMenu`, sin el nombre del usuario) con «Actualizar»
(solo en `/jobs`: vuelve a cargar sus datos, `adminSession.requestRefresh`), «Configuración» (`/configuracion`; `/ajustes`, su dirección de antes, lleva ahí), «Apariencia», «Idioma»
y «Cerrar sesión» (lo confirma); en el móvil y la tablet, lo mismo en «Más» de la barra de abajo. La página ya no lleva esos botones.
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
los demás, como los de las cuentas inventadas, quedan como `.eml` en la carpeta que dice el backend
([*Correo*](https://github.com/diegoesp10/Atilen-Back/blob/HEAD/docs/correo.md)). Su enlace abre «Contraseña nueva» (`/contrasena-nueva#…`) y, tras guardarla, «Entrar» con el aviso. Lo mismo el correo para
verificar la cuenta que llega al darse de alta (o con «Mandarme otro correo»): su enlace abre `/verificar-cuenta#…`. Las
cuentas inventadas de FakeDatos ya están verificadas.

**Entrar con huella o cara** (opcional; la contraseña sigue valiendo): Configuración (el jugador, «Mi perfil») →
«Entrar con huella o cara» → «Añadir este dispositivo» → la contraseña y un nombre → el dispositivo pide la huella, la
cara o el PIN (Windows Hello, Touch ID, Face ID, el desbloqueo de Android o un gestor de contraseñas). Después, en
«Entrar», «Entrar con huella o cara» o tocar el email (el navegador la ofrece ahí). Solo en `localhost` o por https
(el túnel); en `http://127.0.0.1:8180` no aparece, porque los navegadores no las admiten en una IP, y una passkey de
`localhost` no vale en el túnel ni al revés. Con Chrome o Edge se puede probar sin huella: herramientas de desarrollo →
«WebAuthn» → «Enable virtual authenticator environment». Al añadirla llega un correo de aviso.

**Notificaciones**: Configuración (el jugador, «Mi perfil») → «Notificaciones» → activarlas (el navegador pide permiso) →
«Mandar una de prueba». Para un aviso de verdad, con el jugador suscrito en un navegador, enviar su convocatoria desde la
cuenta del técnico en otro navegador o perfil. Solo funcionan en un contexto seguro: `http://127.0.0.1:8180` o
`localhost` en el propio equipo y https desde cualquier otro (un túnel); en iPhone, además, con la web añadida a la
pantalla de inicio. Las claves VAPID las pone el `Start-Docker.ps1` del backend.

**FakeDatos**: `.\Start-Docker.ps1 -Environment FakeDatos` (o la API con su perfil `FakeDatos` y `pnpm dev`) trabaja
sobre la base `atilen_DatosFake`, con clubes, plantillas y actas internas inventados y sin segundo factor del
administrador: el sitio para probar estos flujos sin tocar datos de nadie.
