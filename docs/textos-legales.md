# Textos legales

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
titulaciones del cuerpo técnico, privadas hasta que cada técnico las hace públicas; notificaciones push; copias de
seguridad cifradas cada pocas horas en el bucket de R2 de las copias, en la UE, que se guardan hasta 13 meses —7 días, 8
semanas y 13 meses, como las borra el bucket; docs/copias-de-seguridad.md del backend— con el compromiso de volver a
borrar lo suprimido si hubiera que restaurar una) y conviene que los revise un abogado antes de comercializar la aplicación.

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
cookies—, «Preferencias de cookies» con su interruptor y, debajo y a la derecha (10-12-2026), «© año titular» en gris: el año es el de hoy y el
titular, `legalEntity.name` (`copyrightHolder`; mientras sea un marcador entre corchetes, «Atilen»). Desde `sm`, una fila
que baja de línea centrada. En el móvil, una rejilla de dos columnas con cada enlace centrado en la suya (una sola por
debajo de 20rem, por el ancho del pie con `@container`); con un número impar, el último ocupa las dos, y «Preferencias de
cookies» va aparte como una píldora con borde. Nunca «…» ni desplazamiento lateral, de 280 a 2560 px.
