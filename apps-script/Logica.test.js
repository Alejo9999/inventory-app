const { describe, expect, it } = require('@jest/globals');
const L = require('./Logica');

// 30/11/2026 a las 22:00 en Bogotá = 01/12/2026 03:00 UTC.
const NOCHE_BOGOTA = new Date('2026-12-01T03:00:00Z');

const ventaValida = (cambios = {}) => ({
  idVenta: '3f2b9c1e-0000-4000-8000-000000000001',
  vendedor: 'Alejo',
  filas: [
    { producto: 'Control PS5', tipo: 'Producto', cantidad: 1, total: 110000, metodoPago: 'Addi' },
  ],
  ...cambios,
});

describe('fechas', () => {
  it('usa la fecha de Bogotá y no la de UTC', () => {
    expect(L.hoyBogota(NOCHE_BOGOTA)).toBe('2026-11-30');
  });

  it('convierte a número de serie de Sheets', () => {
    expect(L.fechaASerial('2026-01-03')).toBe(46025); // valor real de Registro!A2
    expect(L.fechaASerial('1899-12-30')).toBe(0);
  });

  it('rechaza fechas que no existen', () => {
    expect(() => L.fechaASerial('2026-02-30')).toThrow();
    expect(() => L.fechaASerial('30/11/2026')).toThrow();
  });

  it('convierte dd/mm/yyyy a ISO', () => {
    expect(L.fechaVisibleAIso('5/11/2026')).toBe('2026-11-05');
    expect(L.fechaVisibleAIso('')).toBeNull();
    expect(L.fechaVisibleAIso('31/02/2026')).toBeNull();
  });
});

describe('textoSeguro', () => {
  it('escapa textos que Sheets tomaría como fórmula', () => {
    expect(L.textoSeguro('=IMPORTXML("x")')).toBe('\'=IMPORTXML("x")');
    expect(L.textoSeguro('+57 300')).toBe("'+57 300");
  });

  it('limpia espacios de más', () => {
    expect(L.textoSeguro('  control   ps5 ')).toBe('control ps5');
  });
});

describe('validarVenta', () => {
  it('acepta una venta normal y le pone la fecha de hoy en Bogotá', () => {
    const v = L.validarVenta(ventaValida(), NOCHE_BOGOTA);
    expect(v.fecha).toBe('2026-11-30');
    expect(v.fechaSerial).toBe(L.fechaASerial('2026-11-30'));
    expect(v.filas).toHaveLength(1);
  });

  it('acepta un pago dividido (varias filas)', () => {
    const v = L.validarVenta(
      ventaValida({
        filas: [
          { producto: 'Series S', total: 50000, metodoPago: 'Efectivo' },
          { producto: 'Series S', total: 55000, metodoPago: 'Addi' },
        ],
      }),
      NOCHE_BOGOTA,
    );
    expect(L.filasParaRegistro(v)).toEqual([
      [v.fechaSerial, 'Series S', '', '', 50000, 'Alejo', 'Efectivo'],
      [v.fechaSerial, 'Series S', '', '', 55000, 'Alejo', 'Addi'],
    ]);
  });

  it.each([
    ['idVenta corto', { idVenta: 'abc' }],
    ['vendedor desconocido', { vendedor: 'Pedro' }],
    ['fecha futura', { fecha: '2026-12-01' }],
    ['fecha muy vieja', { fecha: '2026-10-01' }],
    ['sin filas', { filas: [] }],
    ['total con decimales', { filas: [{ producto: 'x', total: 10.5, metodoPago: 'Nu' }] }],
    ['total como texto', { filas: [{ producto: 'x', total: '1000', metodoPago: 'Nu' }] }],
    ['total cero', { filas: [{ producto: 'x', total: 0, metodoPago: 'Nu' }] }],
    ['método desconocido', { filas: [{ producto: 'x', total: 1000, metodoPago: 'Daviplata' }] }],
    [
      'tipo desconocido',
      { filas: [{ producto: 'x', tipo: 'Otro', total: 1000, metodoPago: 'Nu' }] },
    ],
    ['producto vacío', { filas: [{ producto: '   ', total: 1000, metodoPago: 'Nu' }] }],
    ['cantidad cero', { filas: [{ producto: 'x', cantidad: 0, total: 1000, metodoPago: 'Nu' }] }],
  ])('rechaza: %s', (_nombre, cambios) => {
    expect(() => L.validarVenta(ventaValida(cambios), NOCHE_BOGOTA)).toThrow(
      expect.objectContaining({ codigo: 'DATOS_INVALIDOS' }),
    );
  });

  it('rechaza más de 20 filas', () => {
    const filas = Array.from({ length: 21 }, () => ({
      producto: 'x',
      total: 1000,
      metodoPago: 'Nu',
    }));
    expect(() => L.validarVenta(ventaValida({ filas }), NOCHE_BOGOTA)).toThrow();
  });
});

describe('catálogo', () => {
  it('arma productos, salta filas vacías y deja null el precio que falta', () => {
    const valores = [
      ['Playstation 5 digital', 'Consola', 3100000],
      ['', '', ''],
      ['PS5 Astrobot', 'Juego', ''],
    ];
    const fechas = [['15/11/2026'], [''], ['']];
    expect(L.armarCatalogo(valores, fechas)).toEqual([
      {
        producto: 'Playstation 5 digital',
        categoria: 'Consola',
        precioBase: 3100000,
        actualizado: '2026-11-15',
      },
      { producto: 'PS5 Astrobot', categoria: 'Juego', precioBase: null, actualizado: null },
    ]);
  });

  it('lee los recargos de B1:B3', () => {
    expect(L.armarRecargos([[0.1], [0.07], [0.12]])).toMatchObject({
      Addi: 0.1,
      Bold: 0.07,
      Sistecrédito: 0.12,
      Efectivo: 0,
    });
    expect(() => L.armarRecargos([['10%'], [0.07], [0.12]])).toThrow();
  });
});

describe('claveCorrecta', () => {
  const clave = 'a'.repeat(40);

  it('acepta la clave exacta y rechaza las demás', () => {
    expect(L.claveCorrecta(clave, clave)).toBe(true);
    expect(L.claveCorrecta('a'.repeat(39) + 'b', clave)).toBe(false);
    expect(L.claveCorrecta(undefined, clave)).toBe(false);
  });

  it('falla si la clave configurada es muy corta', () => {
    expect(() => L.claveCorrecta('corta', 'corta')).toThrow(
      expect.objectContaining({ codigo: 'CONFIGURACION' }),
    );
  });
});
