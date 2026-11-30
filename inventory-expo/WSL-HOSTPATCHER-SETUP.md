# Configuración WSLHostPatcher - Solución Oficial de Expo

## 🚀 Configuración automática para desarrollo móvil en WSL2

### Paso 1: Descargar WSLHostPatcher

Ejecuta estos comandos en WSL2:

```bash
cd ~
mkdir wsl
cd wsl
wget https://github.com/CzBiX/WSLHostPatcher/releases/download/v0.1.0/release.zip
unzip release.zip
```

### Paso 2: Configurar ejecución automática

Agrega WSLHostPatcher a tu `.bashrc` para que se ejecute automáticamente:

```bash
echo "./wsl/WSLHostPatcher.exe" >> ~/.bashrc
```

### Paso 3: Reiniciar WSL2

Cierra la terminal WSL2 y ábrela de nuevo. Deberías ver:

```
Dll path: \\wsl$\Ubuntu\home\<yourname>\wsl\WSLHostPatch.dll
Found 1 WSL host
Patched 1
```

### Paso 4: ¡Usar Expo normalmente!

Ahora puedes usar Expo con acceso móvil:

```bash
cd /home/alejo/inventory-app/inventory-expo
npx expo start
```

El QR code funcionará desde tu móvil sin configuraciones adicionales.

## ✅ Ventajas de WSLHostPatcher:

- ✅ **Automático**: Se ejecuta cada vez que abres WSL2
- ✅ **Sin configuración manual**: No necesita port forwarding manual
- ✅ **Compatible con Expo**: Solución oficial recomendada
- ✅ **Funciona con todos los puertos**: No solo Expo, también otras herramientas
- ✅ **Seguro**: Solo afecta a tu instancia de WSL2

## 🔧 Comandos útiles después de la configuración:

```bash
# Desarrollo normal con acceso móvil
npx expo start

# También funciona con otros modos
npx expo start --lan
npx expo start --tunnel  # Ya no necesario, pero funciona

# Tu script personalizado también funcionará
./start-dev.sh
```

## 📱 Uso en móvil:

1. **Asegúrate de estar en la misma red WiFi**
2. **Abre Expo Go** en tu móvil
3. **Escanea el QR code** que aparece en la terminal
4. **¡Listo!** La app se carga automáticamente

---

## 🆚 Comparación de soluciones:

| Método | Complejidad | Funciona | Recomendación |
|--------|-------------|----------|---------------|
| Port forwarding manual | 🔴 Alta | ✅ Sí | ❌ No recomendado |
| Modo web únicamente | 🟢 Baja | ⚠️ Solo web | ⚠️ Limitado |
| WSLHostPatcher | 🟢 Baja | ✅ Todo | ✅ **RECOMENDADO** |
| Windows separado | 🟡 Media | ✅ Sí | ⚠️ Duplica trabajo |

## 🎯 Conclusión:

**WSLHostPatcher es la solución perfecta** para desarrollo Expo en WSL2. Una vez configurado, funciona automáticamente y no requiere mantenimiento.
