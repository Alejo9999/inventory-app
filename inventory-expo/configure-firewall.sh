#!/bin/bash

# Script para configurar Windows Firewall para Expo desde WSL2

echo "🔥 Configurando Windows Firewall para Expo..."

# Obtener la IP de WSL2
WSL_IP=$(hostname -I | awk '{print $1}')
echo "📍 IP de WSL2: $WSL_IP"

# Crear comandos de PowerShell para ejecutar en Windows
POWERSHELL_COMMANDS="
# Eliminar reglas anteriores si existen
Remove-NetFireWallRule -DisplayName 'Expo WSL2' -ErrorAction SilentlyContinue

# Crear nuevas reglas para Expo
New-NetFireWallRule -DisplayName 'Expo WSL2 Inbound' -Direction Inbound -LocalPort 8081 -Action Allow -Protocol TCP
New-NetFireWallRule -DisplayName 'Expo WSL2 Outbound' -Direction Outbound -LocalPort 8081 -Action Allow -Protocol TCP

# Configurar proxy de puerto (port forwarding)
netsh interface portproxy delete v4tov4 listenport=8081 listenaddress=0.0.0.0
netsh interface portproxy add v4tov4 listenport=8081 listenaddress=0.0.0.0 connectport=8081 connectaddress=$WSL_IP

Write-Host 'Firewall configurado para Expo en WSL2' -ForegroundColor Green
"

echo "⚠️  INSTRUCCIONES:"
echo "1. Copia el siguiente comando:"
echo "2. Ábrelo en PowerShell como ADMINISTRADOR en Windows"
echo "3. Pégalo y presiona Enter"
echo ""
echo "=== COMANDO PARA POWERSHELL COMO ADMIN ==="
echo "$POWERSHELL_COMMANDS"
echo "=========================================="
echo ""
echo "💡 Alternativamente, puedes ejecutar este archivo:"
echo "   start-expo-firewall.ps1"

# Crear archivo PowerShell
cat > start-expo-firewall.ps1 << 'EOF'
# Configuración de Firewall para Expo en WSL2
# Ejecutar como Administrador

Write-Host "Configurando Windows Firewall para Expo WSL2..." -ForegroundColor Yellow

# Eliminar reglas anteriores
Remove-NetFireWallRule -DisplayName 'Expo WSL2*' -ErrorAction SilentlyContinue

# Crear reglas de firewall
New-NetFireWallRule -DisplayName 'Expo WSL2 Inbound' -Direction Inbound -LocalPort 8081 -Action Allow -Protocol TCP
New-NetFireWallRule -DisplayName 'Expo WSL2 Outbound' -Direction Outbound -LocalPort 8081 -Action Allow -Protocol TCP

Write-Host "Firewall configurado correctamente!" -ForegroundColor Green
Write-Host "Ahora puedes usar Expo desde móvil" -ForegroundColor Green

pause
EOF

echo "✅ Archivo PowerShell creado: start-expo-firewall.ps1"
echo "📁 Ubicación: $(pwd)/start-expo-firewall.ps1"
