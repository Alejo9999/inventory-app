# Endpoint de Apps Script

La app lee el catálogo y registra ventas en el Sheet "Venta" a través de este script.
Va pegado al Sheet (Extensiones → Apps Script) y se publica como aplicación web.

| Archivo           | Qué es                                                         |
| ----------------- | -------------------------------------------------------------- |
| `Logica.js`       | Validación y armado de filas. Sin APIs de Google, tiene tests. |
| `Codigo.js`       | `doGet` / `doPost`: lee Catálogo y escribe en Registro.        |
| `appsscript.json` | Manifiesto: zona horaria de Bogotá, permisos y aplicación web. |
| `probar.sh`       | Prueba el endpoint publicado con `curl`.                       |
| `*.test.js`       | Tests (`npm test`). `Codigo.test.js` usa un Sheet simulado.    |

## Cómo funciona

Todo va por `POST` con un cuerpo JSON. La clave va en el cuerpo, no en la URL, para que no quede
en historiales ni registros. `GET` solo responde `{ ok: true }` para comprobar que la URL sirve.

```jsonc
// Catálogo
{ "clave": "...", "accion": "catalogo" }
// → { "ok": true, "datos": { "recargos": { "Addi": 0.1, ... }, "productos": [{ "producto", "categoria", "precioBase", "actualizado" }] } }

// Registrar venta (una fila por método de pago)
{
  "clave": "...",
  "accion": "registrarVenta",
  "idVenta": "uuid generado por la app",
  "vendedor": "Alejo",
  "fecha": "2026-11-30",          // opcional; por defecto, hoy en Bogotá
  "filas": [
    { "producto": "Series S", "tipo": "Producto", "cantidad": 1, "total": 50000, "metodoPago": "Efectivo" },
    { "producto": "Series S", "tipo": "Producto", "cantidad": 1, "total": 55000, "metodoPago": "Addi" }
  ]
}
// → { "ok": true, "datos": { "idVenta": "...", "duplicada": false, "filas": [1010, 1011] } }
// Error → { "ok": false, "error": { "codigo": "DATOS_INVALIDOS", "mensaje": "Fila 1: ..." } }
```

Reglas:

- Escribe solo **A:G** y **M** de Registro. H:K son fórmulas `ARRAYFORMULA` desde la fila 1; si se
  escribe en ellas, aunque sea vacío, se rompen.
- La columna **M "ID app"** se crea sola la primera vez. Guarda el `idVenta`: si la app reintenta
  una venta que ya llegó, no se duplica (`duplicada: true`).
- `total` es el precio final **ya con recargo**, en pesos enteros.
- La fecha se calcula en hora de Bogotá, aunque el Sheet tenga otra zona horaria.
- Los textos que empiezan con `=`, `+`, `-` o `@` se guardan como texto, no como fórmula.
- Usa un bloqueo para que dos ventas al mismo tiempo no escriban en la misma fila.

## Instalación (primero en una copia de prueba)

1. Abre el Sheet "Venta" → **Archivo → Hacer una copia** → nómbrala `Venta (pruebas)`.
2. En la copia: **Archivo → Configuración → Zona horaria → (GMT-05:00) Bogotá**.
   El original está en _America/Indianapolis_, que en verano va una hora adelante de Bogotá.
3. **Extensiones → Apps Script**.
4. En **Configuración del proyecto** (engranaje), marca **Mostrar el archivo de manifiesto
   "appsscript.json"**.
5. En **Editor**:
   - Borra el contenido de `Código.gs` y pega `Codigo.js`.
   - Crea un archivo de secuencia de comandos `Logica` y pega `Logica.js`.
   - Reemplaza `appsscript.json` por el de esta carpeta.
6. Genera una clave (en Ubuntu):
   ```bash
   openssl rand -hex 24
   ```
   En **Configuración del proyecto → Propiedades de la secuencia de comandos** agrega
   `CLAVE_APP` con ese valor. No la pongas en el código ni en Git.
7. **Implementar → Nueva implementación → Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
   - Autoriza los permisos (solo pide acceso a esta hoja de cálculo).
   - Copia la URL que termina en `/exec`.
8. Prueba desde Ubuntu:
   ```bash
   export URL_ENDPOINT='https://script.google.com/macros/s/.../exec'
   export CLAVE_APP='la clave del paso 6'
   bash apps-script/probar.sh ping
   bash apps-script/probar.sh catalogo
   bash apps-script/probar.sh venta
   ```
   La venta de prueba aparece al final de Registro como "PRUEBA endpoint" por $1.000. Bórrala después.

Para actualizar el código: pega los archivos de nuevo y usa **Implementar → Gestionar
implementaciones → Editar → Nueva versión**. Así la URL no cambia.

## Seguridad

- "Cualquier persona" significa que la URL no pide cuenta de Google. Lo que protege los datos es
  `CLAVE_APP`: sin ella, el endpoint no responde nada.
- La clave va dentro del APK, así que alguien con el APK podría sacarla. Para una app instalada
  solo en los celulares del local es aceptable. Si se filtra, cambia `CLAVE_APP` en las
  propiedades y en la app.
- El script solo tiene permiso sobre la hoja a la que está pegado (`spreadsheets.currentonly`).
