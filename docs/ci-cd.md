# CI/CD

GitHub Actions, en `.github/workflows/`:

- **CI** (`ci.yml`): en cada pull request a `main`, cada noche sobre `develop` y a mano (ver *Cuándo corre*). Instala con
  `pnpm install --frozen-lockfile` (Node 24 y pnpm 10.33.0, como la imagen) y pasa la paleta, los marcadores
  (`pnpm lint:tags`), el formato (`pnpm lint:format`), ESLint (`pnpm lint`, sin un solo aviso), el type-check, los tests
  (`pnpm test`) y el build. El resumen de cada ejecución lleva el tamaño del build, del archivo más pesado al más ligero y
  en gzip (`scripts/bundle-report.mjs`), y si los tests dejan `coverage/`, se guarda como artefacto. En paralelo pasa los tests de punta a punta (`pnpm test:e2e`, en
  Chromium; si fallan, guarda `playwright-report/` y `test-results/` como artefacto), con la accesibilidad dentro: axe
  (WCAG 2.2 AA, en los dos temas), la zona táctil de 44 px en el móvil y Lighthouse a 100 en accesibilidad, buenas
  prácticas y SEO en las páginas públicas (ver [*Tests*](tests.md)); y construye la imagen de Docker
  (amd64 y arm64) sin publicarla. La de amd64 la arranca como `compose.yaml` (solo lectura, sin capacidades, 64 MB) y
  prueba que Nginx sirve la portada, una ruta de la SPA, los archivos de `/assets` y `/app-status.json` con sus
  cabeceras (`scripts/docker-smoke.sh`, que también vale suelto con `bash`): construir no lee `nginx.conf`, así que sin
  esa prueba un Nginx roto pasaría la CI. Así, un cambio que rompe el Dockerfile o el Nginx se ve antes de desplegar.
- **Despliegue** (`deploy.yml`): en cada push a `main`. Pasa el mismo CI, publica la imagen en GHCR
  (`ghcr.io/diegoesp10/atilen-front`, con las etiquetas `sha-<commit>`, `main` y `latest`) y, si el despliegue está
  encendido, la arranca en el servidor por SSH: copia `compose.yaml` y ejecuta allí `deploy/remote-deploy.sh`, que baja la
  imagen, enciende el aviso «Actualizando» (`ATILEN_UPDATE_MINUTES`, 2 por defecto), la arranca y espera a que `/healthz`
  responda; si no llega a estar sana, vuelve a la que había y el despliegue falla. El aviso se apaga al acabar, salga
  bien o mal. Después prueba la web publicada. Hay un solo despliegue a la vez, y el siguiente espera.
- **Volver a una versión**: *Actions → Despliegue → Run workflow* en `main` con la etiqueta de la imagen (p. ej.
  `sha-1a2b3c4`) despliega esa imagen tal cual, sin CI ni build. En el servidor, `deployments.log` apunta cada despliegue.
- Dependabot abre una pull request al mes contra `develop` con las acciones de los workflows al día. La CI no salta sola
  en ella: se lanza a mano sobre su rama antes de fusionarla.

**Cuándo corre.** Un push a `develop` no lanza la CI: en un repositorio privado los minutos de GitHub Actions tienen cupo
al mes, común a todos los repositorios de la cuenta, y cada ejecución de esta gasta unos 20. Por eso:

- **Antes de subir a `develop` se pasan en local** `pnpm lint`, `pnpm typecheck`, `pnpm test run` y los e2e de lo tocado.
- Cada noche corre entera sobre `develop`. GitHub solo lee esa programación del `ci.yml` que hay en `main`: un cambio de
  hora vale desde que llega allí.
- A mano, para lo que no se ve en local (el Dockerfile, Nginx, una acción): *Actions → CI → Run workflow* con la rama, o
  `gh workflow run ci.yml --ref develop`.
- Sin minutos tampoco hay despliegue ni vuelta atrás desde GitHub, porque `deploy.yml` gasta del mismo cupo. A una imagen
  ya publicada se puede volver a mano en el servidor, con `deploy/remote-deploy.sh`.

**`main` protegida.** `main` solo cambia al fusionar una pull request en GitHub. `.githooks/pre-push` impide subir a ella
desde el equipo: suple la protección de la rama, que GitHub no da a un repositorio privado con el plan gratuito. Se instala
una vez por copia, desde la raíz (los worktrees lo comparten): `cp .githooks/pre-push .git/hooks/pre-push`.

**Encender el despliegue** (hasta entonces, cada push a `main` solo publica la imagen):

1. En el servidor: Docker con Compose v2, un usuario para desplegar en el grupo `docker` con su propia clave SSH y, delante,
   un proxy con https (Caddy, Nginx, un túnel de Cloudflare…) hacia `127.0.0.1:8180`. La API y el servicio de vídeo
   (Atilen-Back) van en la misma red `atilen-net`, como `api` y `videos`; el despliegue crea la red si no existe.
2. En GitHub, *Settings → Environments*: crear `production`, limitado a la rama `main`, con los secretos de abajo. En un
   repositorio privado hace falta GitHub Pro (que también devuelve la protección de `main`), y la aprobación manual antes
   de cada despliegue solo la hay en los públicos.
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
