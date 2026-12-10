#!/usr/bin/env bash
# Arranca la imagen de la web como la arranca compose.yaml (solo lectura, sin capacidades, 64 MB) y comprueba que Nginx
# la sirve. Construir la imagen no lee nginx.conf ni las cabeceras de seguridad: Nginx los lee al arrancar, así que un
# error en ellos solo se ve aquí. Lo ejecuta la CI (trabajo «Imagen de Docker»); suelto:
#   bash scripts/docker-smoke.sh <imagen> [puerto]
# Sin la API ni el servicio de vídeo: /api y /media no se prueban (Nginx los resuelve en cada petición).
set -euo pipefail

image="${1:?Uso: docker-smoke.sh <imagen> [puerto]}"
port="${2:-18080}"
name="atilen-web-smoke-$$"
base="http://127.0.0.1:$port"

finish() {
  local status=$?
  if ((status != 0)); then
    echo "--- Log del contenedor ---"
    docker logs "$name" 2>&1 | tail -n 50 || true
  fi
  docker rm -f "$name" >/dev/null 2>&1 || true
  exit "$status"
}
trap finish EXIT

docker run --detach --name "$name" --publish "127.0.0.1:$port:8080" \
  --read-only --tmpfs /tmp --memory 64m --cap-drop ALL --security-opt no-new-privileges:true \
  "$image" >/dev/null

# El HEALTHCHECK de la imagen (wget a /healthz) dice cuándo está lista; si Nginx no acepta su configuración, se para.
state=starting
for _ in $(seq 1 30); do
  state=$(docker inspect --format '{{.State.Health.Status}}' "$name")
  [[ "$state" == healthy ]] && break
  if [[ "$(docker inspect --format '{{.State.Running}}' "$name")" != true ]]; then
    echo "::error::El contenedor se ha parado al arrancar"
    exit 1
  fi
  sleep 2
done
if [[ "$state" != healthy ]]; then
  echo "::error::El contenedor no llega a estar sano ($state)"
  exit 1
fi

# expect <ruta> <estado HTTP> <texto>...: la respuesta (cabeceras y cuerpo) tiene ese estado y contiene cada texto.
expect() {
  local path="$1" status="$2" response code
  shift 2
  response=$(curl --silent --show-error --max-time 5 --include "$base$path")
  code=$(head -n 1 <<<"$response" | awk '{print $2}')
  if [[ "$code" != "$status" ]]; then
    echo "::error::$path responde $code y no $status"
    exit 1
  fi
  for text in "$@"; do
    if ! grep -qiF -- "$text" <<<"$response"; then
      echo "::error::$path no lleva «$text»"
      exit 1
    fi
  done
  echo "ok  $path ($code)"
}

expect /healthz 200 'ok'
# La portada y una ruta de la SPA (vuelve a index.html), con sus cabeceras de seguridad y sin caché.
expect / 200 'id="app"' 'Content-Security-Policy:' 'X-Content-Type-Options: nosniff' 'Cache-Control: no-cache'
expect /equipos 200 'id="app"' 'Content-Security-Policy:'
# Los archivos de Vite llevan su huella en el nombre: caché de un año.
asset=$(curl --silent --show-error --max-time 5 "$base/" | grep -oE '/assets/index-[^"]+\.js' | head -n 1)
if [[ -z "$asset" ]]; then
  echo "::error::La portada no enlaza el JavaScript de /assets"
  exit 1
fi
expect "$asset" 200 'Cache-Control: public, max-age=31536000, immutable' 'Content-Security-Policy:'
expect /assets/no-existe.js 404
# El aviso «Actualizando» (docker/atilen-status.sh) apagado: el sistema de ficheros de solo lectura no lo rompe.
expect /app-status.json 200 '{"status":"live"}' 'Cache-Control: no-store'
expect /api 404
