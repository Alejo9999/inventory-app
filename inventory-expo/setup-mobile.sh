#!/bin/bash

# Script para configurar WSL2 para acceso móvil de Expo
echo "🔧 Configurando WSL2 para acceso móvil..."

# Obtener IP de WSL2
WSL_IP=$(hostname -I | awk '{print $1}')
echo "📍 IP de WSL2: $WSL_IP"

# Crear archivo PowerShell para configurar Windows
cat > /tmp/configure-wsl-expo.ps1 << 'EOF'
# Configurar Windows para acceso móvil a Expo en WSL2

# Obtener IP de Windows en la red local
$WindowsIP = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi*" | Where-Object {$_.PrefixOrigin -eq "Dhcp"}).IPAddress

if (-not $WindowsIP) {
    $WindowsIP = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Ethernet*" | Where-Object {$_.PrefixOrigin -eq "Dhcp"}).IPAddress
}

Write-Host "Windows IP: $WindowsIP" -ForegroundColor Green

# Eliminar reglas anteriores si existen
Remove-NetFireWallRule -DisplayName "Expo WSL2*" -ErrorAction SilentlyContinue
netsh interface portproxy delete v4tov4 listenport=8081

# Crear reglas de firewall
New-NetFireWallRule -DisplayName "Expo WSL2 Inbound" -Direction Inbound -LocalPort 8081 -Action Allow -Protocol TCP
New-NetFireWallRule -DisplayName "Expo WSL2 Outbound" -Direction Outbound -LocalPort 8081 -Action Allow -Protocol TCP

# Configurar port forwarding
$WSL_IP = "172.28.119.180"
netsh interface portproxy add v4tov4 listenport=8081 listenaddress=0.0.0.0 connectport=8081 connectaddress=$WSL_IP

Write-Host "✅ Port forwarding configurado:" -ForegroundColor Green
Write-Host "   Windows IP: $WindowsIP" -ForegroundColor Yellow
Write-Host "   WSL2 IP: $WSL_IP" -ForegroundColor Yellow
Write-Host "   Puerto: 8081" -ForegroundColor Yellow
Write-Host ""
Write-Host "🔥 IMPORTANTE: Usa esta IP en tu móvil:" -ForegroundColor Red
Write-Host "   http://$WindowsIP:8081" -ForegroundColor White -BackgroundColor Red
Write-Host ""
Write-Host "Para verificar configuración:" -ForegroundColor Cyan
Write-Host "   netsh interface portproxy show all" -ForegroundColor Gray

pause
EOF

echo ""
echo "🎯 INSTRUCCIONES:"
echo "1. Copia el archivo: /tmp/configure-wsl-expo.ps1"
echo "2. Ejecuta PowerShell como ADMINISTRADOR en Windows"
echo "3. Navega a la carpeta donde copiaste el archivo"
echo "4. Ejecuta: .\\configure-wsl-expo.ps1"
echo ""
echo "📋 O copia y pega estos comandos en PowerShell como ADMIN:"
echo ""
cat /tmp/configure-wsl-expo.ps1
echo ""