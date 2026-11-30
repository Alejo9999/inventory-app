import { describe, expect, it } from '@jest/globals';
import { METODOS_PAGO, precioConRecargo } from './recargos';

describe('precioConRecargo', () => {
  it('no cobra recargo en efectivo, Nequi, QR, Llave ni Nu', () => {
    for (const metodo of ['Efectivo', 'Nequi', 'QR', 'Llave', 'Nu'] as const) {
      expect(precioConRecargo(100_000, metodo)).toBe(100_000);
    }
  });

  it('aplica 7% en Bold, 10% en Addi y 12% en Sistecrédito', () => {
    expect(precioConRecargo(100_000, 'Bold')).toBe(107_000);
    expect(precioConRecargo(100_000, 'Addi')).toBe(110_000);
    expect(precioConRecargo(100_000, 'Sistecrédito')).toBe(112_000);
  });

  it('redondea a pesos enteros', () => {
    expect(precioConRecargo(33_333, 'Bold')).toBe(35_666);
  });

  it('rechaza precios negativos o no numéricos', () => {
    expect(() => precioConRecargo(-1, 'Efectivo')).toThrow();
    expect(() => precioConRecargo(Number.NaN, 'Efectivo')).toThrow();
  });

  it('tiene recargo definido para cada método', () => {
    for (const metodo of METODOS_PAGO) {
      expect(Number.isInteger(precioConRecargo(1000, metodo))).toBe(true);
    }
  });
});
