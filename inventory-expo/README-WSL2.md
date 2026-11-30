# Inventory App - Configuración WSL2

# Inventory App - Configuración WSL2

# Desarrollo en WSL2 - Aplicación de Inventario

## ⚠️ Importante: Pruebas móviles

**Para probar en móvil, es recomendable usar Windows directamente** ya que la IP de WSL2 no es accesible desde otros dispositivos de la red.

## 🚀 Configuración Recomendada

### Para desarrollo diario (WSL2):
- ✅ Desarrollo y debugging en navegador web
- ✅ Fast refresh y hot reload
- ✅ Todas las funcionalidades CRUD
- ✅ Sin necesidad de port forwarding

### Para pruebas móviles (Windows):
- ✅ IP accesible desde móviles en la misma red
- ✅ QR code funciona sin problemas
- ✅ No requiere configuraciones complejas

Ver instrucciones completas en: **WINDOWS-SETUP.md**

## Inicio Rápido

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Usar el script de desarrollo (recomendado):**
   ```bash
   ./start-dev.sh
   ```

3. **O iniciar manualmente en modo web:**
   ```bash
   npm start
   # Luego presiona 'w' para abrir en navegador
   ```

## 📱 Cómo Probar la App

### En Navegador Web (Recomendado)
1. Ejecuta: `npm start`
2. Se abre automáticamente en http://localhost:19006
3. ¡Listo! Puedes probar toda la funcionalidad

### En Móvil (Si quieres)
1. Instala **Expo Go** en tu teléfono
2. Ejecuta: `npm run start:mobile`
3. En la terminal presiona `s` → selecciona "tunnel"
4. Escanea el QR con Expo Go

## 🔧 Comandos Útiles

```bash
# Desarrollo
npm start                    # Inicia en web (ideal para WSL2)
npm run start:mobile        # Para conectar móvil
npm run test                # Ejecuta tests
npm run test:watch          # Tests en modo watch

# Debugging
npx expo doctor            # Diagnóstica problemas
npx expo install --fix     # Arregla dependencias
```

## 🐛 Solución de Problemas

### ❌ "Unable to open browser"
```bash
# Copia manualmente la URL que aparece en terminal
# Normalmente: http://localhost:19006
```

### ❌ "Metro bundler not starting"
```bash
# Limpia caché
npx expo start --clear
```

### ❌ "Want to use mobile but tunnel fails"
```bash
# Usa el modo normal y presiona 's' en terminal
npm run start:mobile
# Luego presiona 's' → selecciona 'tunnel'
```

## 📊 Funcionalidades de la App

- ✅ **CRUD Completo**: Crear, leer, actualizar, eliminar productos
- ✅ **Persistencia Local**: Los datos se guardan automáticamente
- ✅ **Validación**: Formularios con validación completa
- ✅ **Datos de Prueba**: Productos costarricenses predefinidos
- ✅ **Navegación**: Interfaz intuitiva entre pantallas
- ✅ **Testing**: 23 tests unitarios

## 🛠️ Tech Stack

- **Expo SDK 53**
- **React Native 0.79**
- **TypeScript**
- **React Navigation 6**
- **AsyncStorage**
- **Jest + Testing Library**

---

💡 **Tip**: El modo tunnel es perfecto para desarrollo en WSL2. ¡No necesitas port forwarding nunca más!
