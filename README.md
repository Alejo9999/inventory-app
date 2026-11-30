# 📦 Inventario

App de Android para llevar el inventario del local: productos, cantidades, precios en pesos y
escaneo de códigos de barras con la cámara.

Hecha con Expo SDK 58, Expo Router y TypeScript. La versión anterior (React Native 0.64 y
Expo SDK 53) quedó archivada en el tag `v0-abandonado`.

## Funcionalidades

### Gestión de productos

- **Agregar:** nombre, cantidad, precio y código de barras (opcional, para consolas usadas o
  productos sin código).
- **Editar:** nombre, cantidad, precio y código. El formulario siempre muestra los datos guardados.
- **Eliminar:** con confirmación.
- **Ajuste rápido:** botones − y + en cada producto. La cantidad nunca baja de 0.

### Escaneo de códigos de barras

- Usa la cámara trasera (EAN-13, EAN-8, UPC, Code 128, Code 39, Code 93, ITF-14 y QR).
- **Desde la lista:** si el código ya existe, abre ese producto para editarlo; si no, abre
  "Agregar producto" con el código ya escrito.
- **Desde el formulario:** el botón 📷 llena el campo del código.
- Si escribes o escaneas un código que ya es de otro producto, la app avisa y deja abrirlo.

### Inventario

- Buscador por nombre (sin importar mayúsculas ni tildes) o por código.
- Resumen: cantidad de productos, unidades y valor total del inventario.
- Estado de stock: **Sin stock** (0), **Stock bajo** (menos de 5) y **En stock**.
- Precios en pesos colombianos: se escriben como `1.500.000` y se muestran como `$1.500.000`.

### Datos

- Se guardan en el celular con SQLite y quedan guardados aunque se cierre la app.
- Cada cambio se guarda primero y luego se muestra, así la pantalla siempre coincide con lo guardado.
- ⚠️ Por ahora no hay respaldo: si se desinstala la app, se pierde el inventario.

## Próximas mejoras

1. Respaldo: exportar e importar el inventario.
2. Importar los productos de la pestaña Catálogo del Sheet "Venta".
3. **Ventas que restan del inventario**, registrándolas también en el Sheet (ya hay un endpoint de
   Apps Script en `apps-script/`).
4. Historial de movimientos (entradas, salidas y ajustes).

## Desarrollo

Se trabaja en **WSL2 (Ubuntu)**, con el repo dentro de Linux (`~/inventory-app`, nunca en `/mnt/c`).
Requiere Node 22 (`nvm`).

```bash
npm install
npx expo start --tunnel   # abrir en el celular con Expo Go (Windows 10 no deja usar la red local desde WSL)
npm test                  # tests
npm run lint              # ESLint
npm run typecheck         # TypeScript
npm run format            # Prettier
```

Para agregar dependencias usa `npx expo install <paquete>`, que elige versiones compatibles con el SDK.

### Instalar en Android (APK)

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Al terminar, EAS da un enlace para descargar el APK e instalarlo en el celular.

## Estructura

```
src/
├── app/                     # Pantallas (Expo Router)
│   ├── _layout.tsx          # Base de datos, estado y navegación
│   ├── index.tsx            # Inventario: buscador, resumen y lista
│   └── producto/
│       ├── nuevo.tsx        # Agregar producto
│       └── [id].tsx         # Editar o eliminar producto
├── components/
│   ├── escaner.tsx          # Cámara para códigos de barras
│   ├── producto-fila.tsx    # Tarjeta de producto con − y +
│   └── producto-form.tsx    # Formulario de agregar y editar
├── data/
│   ├── db.ts                # SQLite y migraciones
│   └── productos-repo.ts    # Única parte que conoce SQL
├── domain/                  # Reglas del negocio, sin React (con tests)
│   ├── productos.ts         # Validación, pesos, stock, búsqueda
│   └── recargos.ts          # Recargos por método de pago (para ventas)
├── state/inventario.tsx     # Estado del inventario (React Context)
└── ui/tema.ts               # Colores
apps-script/                 # Endpoint del Sheet para la fase de ventas
```
