#!/usr/bin/env bash
# Se ejecuta en el servidor de producción, lanzado por el trabajo "deploy" de .github/workflows/deploy.yml: llega por
# SSH en la entrada estándar (ssh ... 'bash -s'), precedido de las variables de abajo, así que ni el script ni el token
# pasan por la línea de comandos del servidor. También vale a mano, en el servidor, para volver a una imagen anterior:
#   ATILEN_WEB_IMAGE=ghcr.io/diegoesp10/atilen-front:sha-1a2b3c4 DEPLOY_PATH=/opt/atilen/frontend bash remote-deploy.sh
#
# Variables:
#   ATILEN_WEB_IMAGE  (obligatoria) imagen a desplegar, p. ej. ghcr.io/diegoesp10/atilen-front:sha-1a2b3c4
#   DEPLOY_PATH       (obligatoria) carpeta del servidor con el compose.yaml que deja ahí el workflow
#   TT_WEB_BIND       dirección en la que escucha la web (por defecto 127.0.0.1: detrás del proxy con https)
#   TT_WEB_PORT       puerto en el servidor (por defecto 8180)
#   GHCR_USER         usuario de GitHub para bajar la imagen, si el paquete de GHCR es privado
#   GHCR_TOKEN        token con read:packages de ese usuario; vacío si el paquete es público
#   ATILEN_UPDATE_MINUTES  lo que se avisa que tarda el cambio (por defecto 2)
#
# Pasos: crea la red atilen-net si no existe (la comparte con la API y el servicio de vídeo de Atilen-Back), baja la
# imagen, enciende el aviso «actualizando» (docker/atilen-status.sh), arranca el contenedor y espera a que su comprobación
# de salud (/healthz) responda. Si no llega a estar sano, vuelve a la imagen que había y termina con error. El aviso se
# apaga al acabar, salga bien o mal.
set -euo pipefail

: "${ATILEN_WEB_IMAGE:?Falta ATILEN_WEB_IMAGE}"
: "${DEPLOY_PATH:?Falta DEPLOY_PATH}"
export ATILEN_WEB_IMAGE
export TT_WEB_BIND="${TT_WEB_BIND:-127.0.0.1}"
export TT_WEB_PORT="${TT_WEB_PORT:-8180}"

cd "$DEPLOY_PATH"
compose=(docker compose --file compose.yaml)

if ! docker network inspect atilen-net >/dev/null 2>&1; then
  echo "Creando la red atilen-net"
  docker network create atilen-net >/dev/null
fi

# La imagen que está en marcha ahora, para volver a ella si la nueva no arranca.
previous_image="$(docker inspect --format '{{.Config.Image}}' atilen-web 2>/dev/null || true)"
echo "En marcha: ${previous_image:-ninguna}. Nueva: $ATILEN_WEB_IMAGE"

# El aviso «actualizando» vive en el volumen atilen-status y lo maneja el contenedor de la web que esté en marcha. Sin
# web, o con una imagen anterior a este aviso, no hace nada.
app_status() {
  docker exec atilen-web atilen-status "$@" >/dev/null 2>&1 || true
}

finish() {
  app_status live
  if [[ -n "${GHCR_TOKEN:-}" ]]; then docker logout ghcr.io >/dev/null 2>&1 || true; fi
}
trap finish EXIT

if [[ -n "${GHCR_TOKEN:-}" ]]; then
  printf '%s' "$GHCR_TOKEN" | docker login ghcr.io --username "${GHCR_USER:?Falta GHCR_USER}" --password-stdin >/dev/null
fi

# Mientras se baja la imagen, la web sigue funcionando: el aviso sale justo antes del cambio.
"${compose[@]}" pull web
app_status updating "${ATILEN_UPDATE_MINUTES:-2}"

if "${compose[@]}" up --detach --no-build --wait --wait-timeout 120 web; then
  echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) $ATILEN_WEB_IMAGE" >> deployments.log
  # Solo las capas que ya no usa ninguna imagen con etiqueta: las de despliegues anteriores se quedan para volver a ellas.
  docker image prune --force >/dev/null
  echo "Desplegada $ATILEN_WEB_IMAGE"
  exit 0
fi

echo "La nueva imagen no ha llegado a estar sana. Registros del contenedor:" >&2
"${compose[@]}" logs --tail 50 web >&2 || true

if [[ -n "$previous_image" && "$previous_image" != "$ATILEN_WEB_IMAGE" ]]; then
  echo "Volviendo a $previous_image" >&2
  ATILEN_WEB_IMAGE="$previous_image" "${compose[@]}" up --detach --no-build --wait --wait-timeout 120 web || true
fi
exit 1
