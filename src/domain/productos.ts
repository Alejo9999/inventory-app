/**
 * Reglas del inventario como funciones puras (sin React ni base de datos).
 */

export type Producto = {
  id: string;
  nombre: string;
  /** Código de barras. Opcional: consolas usadas, servicios, etc. no siempre tienen. */
  codigo: string | null;
  cantidad: number;
  /** Precio unitario en pesos colombianos, entero. */
  precio: number;
  creado: string;
  actualizado: string;
};

/** Datos que el usuario escribe en el formulario. */
export type ProductoValores = {
  nombre: string;
  codigo: string | null;
  cantidad: number;
  precio: number;
};

export type CampoProducto = 'nombre' | 'codigo' | 'cantidad' | 'precio';

export type ResultadoValidacion =
  | { ok: true; valores: ProductoValores }
  | { ok: false; errores: Partial<Record<CampoProducto, string>> };

export const STOCK_BAJO = 5;
const MAX_CANTIDAD = 1_000_000;
const MAX_PRECIO = 1_000_000_000;

// ---------- Pesos ----------

/**
 * Lee un precio escrito como en Colombia: "1.500.000", "$ 1.500.000", "1500000".
 * Los puntos y comas se toman como separadores de miles (no hay centavos).
 * Devuelve null si está vacío o tiene otros caracteres.
 */
export function leerPesos(texto: string): number | null {
  const limpio = texto.replace(/[\s$.,]/g, '');
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number(limpio);
  return Number.isSafeInteger(n) ? n : null;
}

/** 1500000 → "$1.500.000" */
export function formatoPesos(valor: number): string {
  const signo = valor < 0 ? '-' : '';
  return `${signo}$${agruparMiles(Math.abs(Math.round(valor)))}`;
}

/** 1500000 → "1.500.000" (para mostrar mientras se escribe). */
export function agruparMiles(valor: number): string {
  return String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Lo que el campo de precio muestra mientras se escribe: solo dígitos, agrupados. */
export function textoPrecioEnEdicion(texto: string): string {
  const digitos = texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digitos === '' ? '' : agruparMiles(Number(digitos));
}

// ---------- Validación ----------

export function normalizarCodigo(texto: string | null | undefined): string | null {
  const limpio = (texto ?? '').replace(/\s+/g, '');
  return limpio === '' ? null : limpio;
}

export function validarProducto(entrada: {
  nombre: string;
  codigo: string;
  cantidad: string;
  precio: string;
}): ResultadoValidacion {
  const errores: Partial<Record<CampoProducto, string>> = {};

  const nombre = entrada.nombre.replace(/\s+/g, ' ').trim();
  if (nombre === '') errores.nombre = 'Escribe el nombre del producto';
  else if (nombre.length > 120) errores.nombre = 'Máximo 120 caracteres';

  const codigo = normalizarCodigo(entrada.codigo);
  if (codigo !== null && codigo.length > 64) errores.codigo = 'Código demasiado largo';

  const textoCantidad = entrada.cantidad.trim();
  const cantidad = /^\d+$/.test(textoCantidad) ? Number(textoCantidad) : NaN;
  if (!Number.isInteger(cantidad) || cantidad > MAX_CANTIDAD) {
    errores.cantidad = 'La cantidad debe ser un número entero (0 o más)';
  }

  const precio = leerPesos(entrada.precio);
  if (precio === null || precio <= 0) errores.precio = 'El precio debe ser mayor a 0';
  else if (precio > MAX_PRECIO) errores.precio = 'Precio demasiado alto';

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    valores: { nombre, codigo, cantidad, precio: precio as number },
  };
}

// ---------- Stock ----------

export type EstadoStock = 'agotado' | 'bajo' | 'disponible';

export function estadoStock(cantidad: number): EstadoStock {
  if (cantidad <= 0) return 'agotado';
  if (cantidad < STOCK_BAJO) return 'bajo';
  return 'disponible';
}

export const ETIQUETA_STOCK: Record<EstadoStock, string> = {
  agotado: 'Sin stock',
  bajo: 'Stock bajo',
  disponible: 'En stock',
};

/** Nueva cantidad tras un ajuste rápido (+/-); nunca baja de 0. */
export function ajustarCantidad(actual: number, cambio: number): number {
  return Math.min(MAX_CANTIDAD, Math.max(0, actual + cambio));
}

export function resumenInventario(productos: readonly Producto[]) {
  let unidades = 0;
  let valor = 0;
  let sinStock = 0;
  let stockBajo = 0;
  for (const p of productos) {
    unidades += p.cantidad;
    valor += p.cantidad * p.precio;
    const estado = estadoStock(p.cantidad);
    if (estado === 'agotado') sinStock++;
    else if (estado === 'bajo') stockBajo++;
  }
  return { referencias: productos.length, unidades, valor, sinStock, stockBajo };
}

// ---------- Búsqueda ----------

/** Minúsculas y sin tildes, para comparar "Sistecrédito" con "sistecredito". */
export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Filtra por nombre (todas las palabras, en cualquier orden) o por código.
 * Ordena por nombre.
 */
export function filtrarProductos(productos: readonly Producto[], consulta: string): Producto[] {
  const palabras = normalizarTexto(consulta).split(/\s+/).filter(Boolean);
  const coinciden =
    palabras.length === 0
      ? [...productos]
      : productos.filter((p) => {
          const nombre = normalizarTexto(p.nombre);
          const codigo = p.codigo ?? '';
          return (
            palabras.every((w) => nombre.includes(w)) ||
            (palabras.length === 1 && codigo.includes(palabras[0]))
          );
        });
  return coinciden.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
