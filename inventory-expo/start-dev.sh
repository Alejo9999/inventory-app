#!/bin/bash

# Script para iniciar el desarrollo de la aplicación de inventario en WSL2
# Con WSLHostPatcher configurado para acceso móvil

echo "🚀 Iniciando aplicación de inventario..."
echo ""
echo "📱 DESARROLLO WEB:"
echo "   → http://localhost:8081"
echo ""
echo "📱 DESARROLLO MÓVIL:"
echo "   → Escanea el código QR con Expo Go"
echo "   → Funciona gracias a WSLHostPatcher"
echo ""
echo "🔧 Comandos disponibles:"
echo "   → Presiona 'w' para abrir en navegador"
echo "   → Presiona 'a' para Android (si tienes emulador)"
echo "   → Presiona 'r' para recargar"
echo "   → Presiona Ctrl+C para detener"
echo ""

# Cambiar al directorio del proyecto
cd "$(dirname "$0")"

# Verificar si WSLHostPatcher está funcionando
if grep -qi microsoft /proc/version; then
    echo "✅ WSL2 detectado"
    if pgrep -f "WSLHostPatcher" > /dev/null; then
        echo "✅ WSLHostPatcher activo - acceso móvil disponible"
    else
        echo "⚠️  WSLHostPatcher no detectado - ejecutando..."
        ~/wsl/WSLHostPatcher.exe 2>/dev/null || echo "⚠️  Instalar WSLHostPatcher para acceso móvil"
    fi
    export EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0
else
    echo "ℹ️  Modo estándar"
fi

# Iniciar Expo
npx expo start
        echo "🔧 Presiona 'w' para abrir en navegador web también"
        npx expo start --lan
        ;;
    "tunnel")
        echo "🌍 Modo TÚNEL - Para acceso remoto (requiere ngrok)"
        echo "📱 Funciona desde cualquier red"
        npx expo start --tunnel
        ;;
    *)
        echo "❌ Modo no válido. Usa:"
        echo "  ./start-dev.sh web     - Para desarrollo web"
        echo "  ./start-dev.sh mobile  - Para móviles en LAN"
        echo "  ./start-dev.sh tunnel  - Para acceso remoto"
        exit 1
        ;;
esac
