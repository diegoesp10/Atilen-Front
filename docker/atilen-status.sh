#!/bin/sh
# Enciende o apaga el aviso «Atilen se está actualizando» de la web. Lo usan los scripts de despliegue (deploy/remote-deploy.sh
# y los Start-Docker.ps1 de los dos repositorios) justo antes de cambiar los contenedores y al acabar:
#   docker exec atilen-web atilen-status updating 3   # unos 3 minutos
#   docker exec atilen-web atilen-status live
#   docker exec atilen-web atilen-status status
# Mientras está encendido, Nginx responde a /api y /media con un 503 marcado y /app-status.json lo cuenta (nginx.conf), y
# la web lleva a su página «Actualizando» en vez de a la de error. El fichero vive en el volumen atilen-status, así que
# sobrevive al cambio del propio contenedor de la web.
set -eu

dir=/var/atilen/status
file="$dir/updating.json"

case "${1:-}" in
  updating)
    minutes="${2:-5}"
    case "$minutes" in
      '' | *[!0-9]*) echo "Los minutos van en número entero: $minutes" >&2; exit 2 ;;
    esac
    # Se escribe aparte y se mueve: Nginx nunca lee un fichero a medias.
    tmp="$dir/.updating.$$"
    printf '{"status":"updating","since":"%s","retryAfterSeconds":%d}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$((minutes * 60))" > "$tmp"
    mv -f "$tmp" "$file"
    echo "Aviso encendido: actualizando (unos $minutes min)"
    ;;
  live)
    rm -f "$file"
    echo "Aviso apagado: en marcha"
    ;;
  status)
    if [ -f "$file" ]; then cat "$file"; else echo '{"status":"live"}'; fi
    ;;
  *)
    echo "Uso: atilen-status updating [minutos] | live | status" >&2
    exit 2
    ;;
esac
