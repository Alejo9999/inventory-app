/**
 * Recargos por método de pago, sobre el precio base.
 * Fuente: pestaña Catálogo del Sheet "Venta" (celdas B1:B3).
 */
export const METODOS_PAGO = [
  'Efectivo',
  'Nequi',
  'QR',
  'Llave',
  'Nu',
  'Bold',
  'Addi',
  'Sistecrédito',
] as const;

export type MetodoPago = (typeof METODOS_PAGO)[number];

export const RECARGOS: Record<MetodoPago, number> = {
  Efectivo: 0,
  Nequi: 0,
  QR: 0,
  Llave: 0,
  Nu: 0,
  Bold: 0.07,
  Addi: 0.1,
  Sistecrédito: 0.12,
};

/** Precio final en pesos (entero) para un precio base y un método de pago. */
export function precioConRecargo(precioBase: number, metodo: MetodoPago): number {
  if (!Number.isFinite(precioBase) || precioBase < 0) {
    throw new Error(`Precio base inválido: ${precioBase}`);
  }
  return Math.round(precioBase * (1 + RECARGOS[metodo]));
}
