# Configuración para Windows (Desarrollo Móvil)

## 🎯 Para pruebas en móvil, es recomendable usar Windows directamente

### Pasos para configurar en Windows:

1. **Instalar Node.js en Windows:**
   - Descargar desde: https://nodejs.org/
   - Versión LTS recomendada

2. **Instalar Expo CLI globalmente:**
   ```cmd
   npm install -g @expo/cli
   ```

3. **Copiar el proyecto a Windows:**
   ```cmd
   # Desde una carpeta en Windows (ej: C:\Projects\)
   git clone https://github.com/Alejo9999/inventory-app.git
   cd inventory-app\inventory-expo
   ```

4. **Instalar dependencias:**
   ```cmd
   npm install
   ```

5. **Iniciar para móvil:**
   ```cmd
   expo start
   ```

### ✅ Ventajas del desarrollo en Windows:
- IP accesible desde móviles en la misma red WiFi
- No requiere port forwarding ni configuraciones complejas
- Expo funciona nativamente sin problemas de conectividad
- Hot reload funciona perfectamente en móvil

### 📱 Uso en móvil:
1. Asegúrate de estar en la misma red WiFi
2. Escanea el código QR con Expo Go
3. ¡Listo! La app se carga automáticamente

---

## 🔄 Flujo de trabajo híbrido sugerido:

### Para desarrollo principal (WSL2):
```bash
cd /home/alejo/inventory-app/inventory-expo
npm start  # Modo web - http://localhost:8081
```

### Para pruebas móviles (Windows):
```cmd
cd C:\Projects\inventory-app\inventory-expo
expo start  # QR code accesible desde móvil
```

### Sincronización de código:
```bash
# En WSL2 - hacer commit de cambios
git add .
git commit -m "Nuevas funcionalidades"
git push origin main

# En Windows - obtener últimos cambios
git pull origin main
```
