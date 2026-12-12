# Stack y estructura

## Stack

- Vue 3.5 (`<script setup>`) + TypeScript estricto (`vue-tsc -b`)
- Vite 8 (Rolldown), con cuatro complementos propios en `vite.config.ts`: precarga de la fuente, las licencias del
  software de terceros (`build/thirdPartyLicenses.ts`, ver [«Textos legales»](textos-legales.md)), la lista de lo que
  necesita la página del partido para abrirse sin conexión (`build/fieldFiles.ts`, en `/field-files.json`) y un `.gz` de
  cada archivo de texto del build, que Nginx sirve tal cual
- Tailwind CSS 4 (configuración CSS-first en `src/style.css`)
- Pinia (sesión, temporada, avisos, ajustes, consentimiento…), Vue Router (guardas `requiresAuth`, `guestOnly` y
  `profileOnly`, rutas anidadas para la plantilla) y VueUse
- [Apache ECharts 6](https://echarts.apache.org) con [vue-echarts 8](https://vue-echarts.dev) para los gráficos: solo
  se registran los tipos que se usan (`src/charts/setup.ts`), con un tema por cada tema de la interfaz
  (`src/charts/theme.ts`) y en un chunk aparte que solo se descarga en las páginas con gráficos; cada gráfico se
  calcula con lo que mide su caja (`src/charts/layout.ts`: leyendas, radares y altos que se adaptan al móvil)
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

## Estructura

```
.githooks/        pre-push: impide subir a main desde el equipo (docs/ci-cd.md)
.github/          workflows/ci.yml (CI) y workflows/deploy.yml (imagen en GHCR y despliegue), dependabot.yml
build/            thirdPartyLicenses.ts (licencias del software de terceros), fieldFiles.ts (lo que guarda el service
                  worker para el campo), sus pruebas en __tests__ y license-texts/ (textos oficiales para el paquete
                  que no trae el suyo)
deploy/           remote-deploy.sh: lo que ejecuta el despliegue en el servidor (bajar, avisar, arrancar, volver atrás)
docker/           atilen-status.sh: enciende y apaga el aviso «Actualizando» dentro del contenedor de la web
public/           theme-init.js (tema antes de pintar), favicon, textures/grass (césped del fondo), models y
                  vendor/mediapipe (recorte de fotos), vendor/plyr (iconos y vídeo vacío del reproductor);
                  manifest.webmanifest, sw.js, offline.html, icons/ y screenshots/ (la app instalable, sus accesos
                  directos y las notificaciones); robots.txt (lo que pueden indexar los buscadores)
scripts/          check-palette.mjs: ningún tono de Tailwind sin token o sin justificar; check-tags.mjs: ningún marcador
                  ni aviso hecho a mano; bundle-report.mjs: tamaño del build para el resumen del CI
src/
├── pwa.ts        la app instalable: registra el service worker, abre lo que se toca en una notificación y la
│                 suscripción de cada sesión
├── api/          http.ts (fetch con JWT renovado al vuelo, X-Season, caché, prefetch y sessionCall para renovar o
│                 cerrar la sesión con su cookie; reexporta ApiError y los demás errores, que están en errors.ts), index.ts (`api`, montado con un archivo por recurso:
│                 auth.ts, passkeys.ts (entrar con huella o cara y los dispositivos de la cuenta), clubs.ts, squads.ts, trainings.ts, videos.ts, passes.ts, pilot.ts (pedir el piloto)...; lo que comparten, en cacheTimes.ts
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
├── composables/  useAsync, useSquad, useSquadSync (la plantilla al día), useLivePoll, useBoxOffice (taquilla en directo), useFit, useHandheld (móvil o tablet), useSort, usePanelCollapse (tarjetas plegables), useBackFallback, useConfirm, useModalStack, useClipRange (tramo de una jugada),
│                 useSmoothSwap (cambio de contenido sin saltos), useLoaderGate (cuándo se ve un indicador), useRevealSuccessor (fundido de lo que llega),
│                 usePositionGrouping, usePresenceHeartbeat, useUnreadBadge (avisos en la pestaña), useAuthImage (imágenes con sesión), useAccountLicense,
│                 useToast (avisos flotantes), useResendVerification («Mandarlo otra vez» con su aviso), useClubInviteRequired (beta cerrada: enlazar a /piloto),
│                 useOpenAlert (abrir un aviso: leído y a su página), useToastPlacement (dónde salen los avisos flotantes),
│                 usePasskeySignIn (entrar con huella o cara en «Entrar»: el botón y el autocompletado del email),
│                 useSettledScroll (bajar a un ancla aunque lo de arriba cargue después), useTimeReached (llega una hora: el acta se abre al empezar)…
├── directives/   v-busy (botón ocupado)
├── utils/        formato y etiquetas, ámbitos, lesiones (sitio y ocasión), sanciones, dato de cada puesto, acta en
│                 papel (jsPDF), recorte de la foto (MediaPipe), analítica propia, validación de formularios y
│                 serviceWorker.ts (registro e «Instalar la app»), videoFileInfo.ts (lee un vídeo antes de subirlo),
│                 loaderTiming.ts (los tiempos de la carga), motion.ts (movimiento reducido), accountNotices.ts (los avisos
│                 de la cuenta, con sus pasos), alertKinds.ts (tipo, días que quedan y a dónde lleva cada aviso),
│                 accessToken.ts (lo que dice el token de acceso: caducidad, sesión y email; lo usa stores/auth.ts),
│                 webPush.ts (lo del navegador para las notificaciones push: qué tiene, sus claves, nombre del
│                 dispositivo, esperas con límite y sus fallos en castellano; lo usa stores/push.ts), passkeys.ts
│                 (WebAuthn para entrar con huella o cara: si el navegador y la dirección lo admiten, las opciones de
│                 la API a lo que pide el navegador y vuelta, sus fallos en castellano y el nombre propuesto del
│                 dispositivo), base64Url.ts y device.ts (lo que comparten las dos: base64url, sistema y navegador) y
│                 boxOfficeStorage.ts (lo que la taquilla guarda en el navegador: qué móvil es, la cola de toques y los
│                 que se pueden deshacer; lo usa useBoxOffice), sheetCopies.ts y fieldFiles.ts (la copia del acta
│                 interna para abrirla sin conexión y los archivos de la app que guarda para ella el service worker) y
│                 privateFile.ts (documentos privados: abrirlos o
│                 descargarlos con la sesión, formatos admitidos y quitar a una foto los datos de la cámara y del
│                 lugar antes de subirla; lo usan InjuryDocuments y las titulaciones)
├── legal/        entity.ts: titular, fecha de versión y fuentes de datos (de los textos legales y de «Fuentes de datos»)
├── charts/       ECharts: registro y tema, ejes, degradados, constructores de opciones y gráficos del previsor y de
│                 los aciertos de la previa (previewAccuracy.ts; sus cuentas y textos, en utils/previewAccuracy.ts)
├── components/
│   ├── layout/       AppShell (cabecera y «Volver»), AppFooter (pie), account/ (menú de la cuenta), nav/ (apartados
│   │                 principales: mainNav, useMainNav y la barra de abajo, TabBar con su «Más»), ThemeToggle,
│   │                 AuthPanel, BrandMark, LoadingBar, SeasonSwitcher
│   ├── backgrounds/  GrassField (césped del fondo con viento)
│   ├── auth/         AuthPitchPlay (pizarra de las pantallas de acceso), AppFeaturesInfo («Qué incluye»),
│   │                 ChangePasswordCard, PasskeysCard («Entrar con huella o cara»: los dispositivos de la cuenta),
│   │                 AccountVerificationCard («Verifica tu cuenta» en la configuración)
│   ├── ui/           SearchSelect, ChoiceToggle, ToggleSwitch (sí o no), CodeForm (el código que le han dado a alguien), EmailText, SearchCombobox, ResponsiveTabs, FitBox, FitTable (la tabla que cabe siempre; tipos en table.ts), PanelCard (tarjeta plegable; collapse/: CollapseToggle, CollapseRegion), SortHeader, SortPicker,
│   │                 BackButton, Modal, ConfirmDialog, ToastHost y ToastItem (avisos flotantes), ErrorPage, StatCard,
│   │                 los rótulos (Badge, CountTag, IconTag y FilterChip, con sus colores en tag.ts) y los avisos (Alert,
│   │                 NoticeBar y NoticeTag, con sus tipos en notice.ts), InfoTip (ayuda tras un botón «i»), EmptyState (nada que enseñar), LoadError (una parte
│   │                 que no ha llegado, con «Volver a intentarlo»), loading/ (LoadingState, el indicador de carga, sus
│   │                 esqueletos y lazyCalendar), zoom/ (ZoomableImage, la foto o el escudo que se ve en grande al
│   │                 pulsarlo; ImageViewer, el visor, con useLightbox; zoom.ts, cómo se pulsa según lo que la rodea)…
│   ├── sheet/        InternalSheetTable (acta interna), OfficialSheetPanel, SheetComparison, SheetReferees,
│   │                 VideoProposalPanel («Del vídeo», con VideoCrop y VideoMomentsModal; sus piezas en proposal/:
│   │                 AnalysisPartState, AnalysisQuality, TeamPicker, TrackedPlayers, ProposedTeamStats,
│   │                 videoProposal.ts, useVideoAnalysis y useAnalysisControls), SheetOpenBadge (acta sin cerrar por
│   │                 el árbitro)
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
│   │                 desplazándose por dentro y abiertas en lo primero), el mes del móvil como el del iPhone
│   │                 (useCompactMonth, CalendarMonthGrid y calendarMonth.ts: puntos por día, deslizar y el día debajo), squadDesks.ts (lo de cada plantilla en las agendas del
│   │                 técnico y del club), SquadAgendaBoard (la agenda de una sola plantilla: la del jugador y la que
│   │                 consulta el administrador),
│   │                 sesiones (TrainingSessionModal; sus piezas en training-session/: trainingSession.ts con las
│   │                 reglas, los composables de borradores, lista, lesiones y acciones, y cada parte de la ventana),
│   │                 ejercicios y biblioteca, jugadores a prueba,
│   │                 MatchCallUpPanel (convocatoria; sus piezas en call-up/: callUp.ts con las reglas, los composables
│   │                 del borrador, la selección, la lista, el repaso, los campos y las acciones, y sus tarjetas) y
│   │                 attendance/ (asistencia en cuatro vistas)
│   ├── squads/       SquadAccessCard, lesiones (InjuryPanel, con sus piezas en injury-panel/: injuryPanel.ts con las
│   │                 reglas, los composables de datos, acciones, formulario e historial, y cada parte del panel;
│   │                 InjuryFormModal, con las suyas en injury-form/: injuryForm.ts con las reglas, los composables
│   │                 de las listas, el sitio del cuerpo y dónde se lesionó, y sus campos; InjuryDocuments),
│   │                 DisciplineBadge, SquadSeasonTable, AddSquadPlayerModal
│   ├── players/      PlayerPhotoWizard y PhotoEditor (foto de la ficha; sus piezas en photo-editor/: PhotoControls,
│   │                 photoEditor.ts, photoPaint.ts, useCutoutMask y usePhotoPlacement), PlayerHeroCard, PlayerMatchLog…
│   ├── teams/        TeamCrest y PlayerAvatar (se ven en grande al pulsarlos), CrestImage, TeamSwitcher (elegir el equipo con el que se trabaja), ClubRosterEditor, TeamPitchEditor, TeamStaffCard…
│   ├── matches/      MatchPreview (previa), NextMatchCard, ResultTag y MatchResultPill (el resultado en un rótulo), MatchdayFixtures, HeroMatchday…
│   ├── competitions/ TerritoryLeagueSelect (elegir el ámbito y luego la liga, en toda la app)
│   ├── coaches/      qualifications/: CoachQualificationsCard (titulaciones del perfil del técnico), QualificationItem
│   │                 (una, como línea de currículum, con su documento), QualificationFormModal (añadir, cambiar o
│   │                 borrar, con el documento y quién la ve) y qualificationOptions.ts (tipos, topes, propuestas de
│   │                 título, periodo y el título de la cabecera)
│   ├── league/       LeaguePredictor (previsor), PredictionList, TeamForecast, PreviewAccuracy, PreviewAccuracyCard y
│   │                 TeamPreviewAccuracy (aciertos de la previa; el último, los de tu equipo)
│   ├── referees/     MatchOfficialsPanel y la nota al equipo arbitral (StarInput, StarRating…); las jugadas adjuntas:
│   │                 RefereeClipCutModal (recortarla), RefereeClipDrafts (las preparadas, sin guardar), RefereeClipList,
│   │                 RefereeClipPlayerModal, RefereeVerdictBadge y refereeClips.ts
│   ├── passes/       MatchPassesPanel (pestaña «Pases» del acta interna), PassGenerator, PassRecipientPicker (a
│   │                 qué cuenta mandar el pase), las tablas de Mis pases (GivenPassesTable, PassesToRedeemTable,
│   │                 RedeemedPassesTable y MyPassRequestsTable, con passes.ts), RequestAccessModal,
│   │                 ClubBalanceCard («Cobrar»), ClubPayoutsTab
│   ├── attendance/   taquilla: BoxOfficeBoard (la de la puerta, en directo, con BoxOfficeTotals y BoxOfficeButton), HomeMatchCalendar (partidos en casa),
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
│   ├── admin/        paneles de /jobs (PilotRequestsPanel, las solicitudes de piloto; InvitationClubPicker, el buscador de
│   │                 clubes que comparten con ClubInvitationsPanel, y clubInvitations.ts) y AdminMfaStep (segundo factor)
│   ├── search/       SearchPalette, SearchTrigger, DashboardSearch
│   └── alerts/ (AlertBell, la campanita; AccountNoticeItem y ResendVerificationAction, los avisos de la cuenta en ella;
│       AccountNoticeCard y AlertCard, sus fichas en la página «Avisos»; accountNoticeActions.ts), charts/, clubs/ (ClubPicker, ClubCrestEditor, VerifiedBadge; appointmentGroups.ts, los nombramientos por equipo), federations/ (FederationList:
│       la nacional y la de la comunidad de un equipo), home/ (escaparates de la portada), legal/ (LegalPage, MailLink, DataSourceSection), privacy/ (CookieBanner,
│       PrivacyChoicesIcon), settings/ (PushSettingsCard: las notificaciones; ClubFederationCard: «Tu federación»), status/
│       (SubstitutionBoard y updating.ts, la página «Actualizando») y suggestions/
│       (sugerencias de los jugadores al acta)
└── views/        HomeView (portada o panel de cada cuenta), LoginView, RegisterView, ForgotPasswordView
                  (/recuperar-contrasena), ResetPasswordView (/contrasena-nueva), VerifyAccountView
                  (/verificar-cuenta), JoinView (/invitacion), PilotRequestView (/piloto, pedir el piloto),
                  TeamsView, TeamDetailView, PlayerCardView, MatchDetailView, LeagueView, SearchView, SettingsView, AlertsView («Avisos»),
                  ServerErrorView, NotFoundView y UpdatingView (/actualizando: publicando una versión nueva, no un error)
    ├── subscription/ MySubscriptionView (/mi-suscripcion): «Mi suscripción» del club y del técnico
    ├── club/     ClubHomeView (sus piezas en home/, con ClubGettingStarted, los primeros pasos), LicensePlansView (/licencias), LicenseCheckoutView (/pago), ClubPassesView,
    │             ClubAttendanceView (/club/taquilla; sus piezas en attendance/: TeamBoxOfficeCard, SelectedMatchCard,
    │             AttendanceSummary, PlayedMatchesTable, AttendanceFormModal, clubAttendance.ts y los composables
    │             useAttendanceSelection, useAttendanceSeason, useBoxOfficeActions y useAttendanceForm),
    │             ClubBoxOfficeView (/club/taquilla/:matchId, en directo),
    │             ClubAgendaView (/club/agenda), ClubStorageView (/club/espacio), ClubHighlightsView (/club/jugadas)
    ├── attendance/ DoorBoxOfficeView (/taquilla/:token): la taquilla con el enlace de la puerta, sin cuenta
    ├── coach/    CoachHomeView, CoachProfileView, RedeemView (/codigo-acceso)
    ├── player/   PlayerDashboardView, PlayerAgendaLayoutView (/mi-agenda, con PlayerAgendaView y MyCallUpsView), MyProfileView,
    │             MyHighlightsView (/mis-jugadas)
    ├── squad/    SquadLayoutView (cabecera y pestañas) con SquadPlayersView, SquadMatchesView, SquadStatsView,
    │             SquadCompareView, SquadPlayerProfileView y MatchSheetView (el partido, con sus piezas en match-sheet/:
    │             MatchScoreCard, RivalAccessCard, el acta interna en tabla y en fichas, SheetTable y SheetCards,
    │             OfficialSheetNotices, SheetSyncNotices y FieldCopyNotice, sheetRows.ts, sheetMerge.ts (lo del móvil
    │             frente a lo guardado), sheetDraft.ts y los composables de su estado, como useInternalSheet,
    │             useOfficialFill y useFieldCopy); las antiguas direcciones de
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
  ni un esqueleto a mano fuera de su hueco), `EmptyState` si no hay nada, `LoadError` si una parte no ha llegado (nunca
  un vacío que esconda un fallo) y los componentes de `ui/` para mantener el mismo lenguaje visual.
- Lo que puede hacer cada cuenta lo decide la API (`canManage`, `canEdit`, `canSupervise`, `canView`, 403); la UI solo
  oculta lo que no procede.
- Marcadores, contadores y avisos solo con sus piezas (`pnpm lint:tags`; ver «Rótulos» en [*Diseño*](diseno.md)).
- Colores solo con tokens (`pnpm lint:colors`), desplegables con `SearchSelect`, pocas opciones con `ChoiceToggle`,
  tablas ordenables con `useSort` + `SortHeader`, y nada cortado con «…» de 280 a 2560 px.
- Al usuario nunca se le enseña el nombre técnico de una cookie o de un dato guardado en el navegador: solo qué hace.
- Cada función nueva tiene su línea en «Qué incluye» (`components/auth/AppFeaturesInfo.vue`) y su sitio en las
  condiciones, la privacidad o la política de cookies, subiendo `legalVersion` (`src/legal/entity.ts`).
- Los tests van junto al código, en la carpeta `__tests__/` de cada sitio (`src/test/` tiene el arranque y las
  fábricas de datos); los recorridos por la web, en `e2e/`. Ver «Tests».
