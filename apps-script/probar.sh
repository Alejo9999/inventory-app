#!/usr/bin/env bash
# Prueba el endpoint publicado. Uso:
#   export URL_ENDPOINT='https://script.google.com/macros/s/.../exec'
#   export CLAVE_APP='...'
#   bash apps-script/probar.sh catalogo
#   bash apps-script/probar.sh venta      # registra una venta de prueba de $1.000 en efectivo
set -euo pipefail

: "${URL_ENDPOINT:?Falta URL_ENDPOINT}"
: "${CLAVE_APP:?Falta CLAVE_APP}"

post() {
  # -L sigue la redirección de Google (POST → GET a script.googleusercontent.com).
  curl -sSL -H 'Content-Type: text/plain;charset=utf-8' --data-binary @- "$URL_ENDPOINT"
  echo
}

case "${1:-}" in
  ping)
    curl -sSL "$URL_ENDPOINT"
    echo
    ;;
  catalogo)
    printf '{"clave":"%s","accion":"catalogo"}' "$CLAVE_APP" | post | head -c 1500
    echo
    ;;
  venta)
    id="prueba-$(date +%s)"
    cuerpo=$(printf '{"clave":"%s","accion":"registrarVenta","idVenta":"%s","vendedor":"Alejo","filas":[{"producto":"PRUEBA endpoint","tipo":"Producto","cantidad":1,"total":1000,"metodoPago":"Efectivo"}]}' "$CLAVE_APP" "$id")
    echo "Primera vez:"
    printf '%s' "$cuerpo" | post
    echo "Reintento (debe decir duplicada: true):"
    printf '%s' "$cuerpo" | post
    ;;
  *)
    echo "Uso: $0 ping|catalogo|venta" >&2
    exit 1
    ;;
esac
