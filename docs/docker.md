# Docker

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
Docker se cae al arrancar (ver [*Docker*](https://github.com/diegoesp10/Atilen-Back/blob/HEAD/docs/docker.md) en el backend). Si la API no está en marcha, el script la arranca antes con el `Start-Docker.ps1` del backend
y en el mismo entorno (carpeta `..\backend`, o la que diga `-BackendPath`). Si ya hay una API en marcha de otro entorno, solo avisa: la web
habla con esa, y para cambiarla hay que lanzar el script del backend. La imagen de la web es la misma en todos los
entornos; lo que cambia es la API (ver [*Docker*](https://github.com/diegoesp10/Atilen-Back/blob/HEAD/docs/docker.md) en el backend). `TT_WEB_PORT` cambia el puerto (8180 por defecto).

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
