/**
 * Prueba Codigo.js contra un Sheet simulado en memoria.
 * Carga Logica.js y Codigo.js como lo hace Apps Script: en un mismo ámbito global.
 */
const { beforeEach, describe, expect, it } = require('@jest/globals');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CLAVE = 'k'.repeat(40);

function crearHoja(filas, maxFilas, maxColumnas) {
  const grid = Array.from({ length: maxFilas }, (_, r) =>
    Array.from({ length: maxColumnas }, (_, c) =>
      filas[r] && filas[r][c] !== undefined ? filas[r][c] : '',
    ),
  );
  const escritas = [];
  const hoja = {
    grid,
    escritas,
    getMaxRows: () => grid.length,
    getMaxColumns: () => grid[0].length,
    getLastRow: () => {
      for (let r = grid.length - 1; r >= 0; r--) if (grid[r].some((v) => v !== '')) return r + 1;
      return 0;
    },
    insertRowsAfter: (_despues, n) => {
      for (let i = 0; i < n; i++) grid.push(Array(grid[0].length).fill(''));
    },
    insertColumnsAfter: (_despues, n) => grid.forEach((fila) => fila.push(...Array(n).fill(''))),
    getRange: (fila, col, nf = 1, nc = 1) => {
      if (typeof fila === 'string') {
        const m = /^([A-Z])(\d+):([A-Z])(\d+)$/.exec(fila);
        const c1 = m[1].charCodeAt(0) - 64;
        const c2 = m[3].charCodeAt(0) - 64;
        return hoja.getRange(Number(m[2]), c1, Number(m[4]) - Number(m[2]) + 1, c2 - c1 + 1);
      }
      const leer = () =>
        Array.from({ length: nf }, (_, i) => grid[fila - 1 + i].slice(col - 1, col - 1 + nc));
      const rango = {
        getValues: leer,
        getDisplayValues: () => leer().map((f) => f.map(String)),
        getValue: () => grid[fila - 1][col - 1],
        setValue: (v) => {
          grid[fila - 1][col - 1] = v;
          escritas.push({ fila, col, nf: 1, nc: 1 });
          return rango;
        },
        setValues: (vals) => {
          vals.forEach((f, i) => f.forEach((v, j) => (grid[fila - 1 + i][col - 1 + j] = v)));
          escritas.push({ fila, col, nf, nc });
          return rango;
        },
        setNumberFormat: () => rango,
        setFontWeight: () => rango,
        createTextFinder: (texto) => ({
          matchEntireCell: () => ({
            findAll: () =>
              leer()
                .map((f, i) => (f.some((v) => v === texto) ? { getRow: () => fila + i } : null))
                .filter(Boolean),
          }),
        }),
      };
      return rango;
    },
  };
  return hoja;
}

function cargar(hojas, clave = CLAVE) {
  const ctx = {
    console,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: (n) => hojas[n] || null }),
      flush: () => {},
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => clave }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (texto) => ({ setMimeType: () => JSON.parse(texto) }),
    },
  };
  vm.createContext(ctx);
  for (const archivo of ['Logica.js', 'Codigo.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, archivo), 'utf8'), ctx);
  }
  return (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
}

const ENCABEZADO = [
  'Fecha',
  'Producto o servicio',
  'Tipo',
  'Cantidad',
  'Total',
  'Vendedor',
  'Método de pago',
  'Comisión',
  'Fecha cobrable',
  'Quincena de cobro',
  'Estado comisión',
  'Nota de revisión',
];

describe('doPost', () => {
  let registro;
  let post;

  beforeEach(() => {
    registro = crearHoja(
      [ENCABEZADO, [46025, 'abono arreglo control', 'Reparación', 1, 50000, 'Alejo', 'Nequi']],
      5,
      12,
    );
    const catalogo = crearHoja(
      [
        ['Recargo Addi', 0.1],
        ['Recargo Bold', 0.07],
        ['Recargo Sistecrédito', 0.12],
        [],
        ['Producto o servicio', 'Categoría', 'Precio base'],
        ['Control PS5', 'Control', 300000, '', '', '', '15/11/2026'],
      ],
      10,
      8,
    );
    post = cargar({ Registro: registro, Catálogo: catalogo });
  });

  const venta = {
    clave: CLAVE,
    accion: 'registrarVenta',
    idVenta: 'venta-0001-abcd',
    vendedor: 'Alejo',
    filas: [
      { producto: 'Series S', total: 50000, metodoPago: 'Efectivo' },
      { producto: 'Series S', total: 55000, metodoPago: 'Addi' },
      { producto: 'Control', total: 10000, metodoPago: 'Nu' },
      { producto: 'Juego', total: 20000, metodoPago: 'QR' },
      { producto: 'Forro', total: 30000, metodoPago: 'Bold' },
    ],
  };

  it('rechaza una clave incorrecta', () => {
    const r = post({ ...venta, clave: 'x'.repeat(40) });
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ codigo: 'NO_AUTORIZADO' }) });
    expect(registro.escritas).toHaveLength(0);
  });

  it('devuelve el catálogo con recargos', () => {
    const r = post({ clave: CLAVE, accion: 'catalogo' });
    expect(r.ok).toBe(true);
    expect(r.datos.recargos.Addi).toBe(0.1);
    expect(r.datos.productos).toEqual([
      {
        producto: 'Control PS5',
        categoria: 'Control',
        precioBase: 300000,
        actualizado: '2026-11-15',
      },
    ]);
  });

  it('agrega filas después de la última, crea filas si faltan y escribe solo A:G y M', () => {
    const r = post(venta);
    expect(r).toEqual({
      ok: true,
      datos: { idVenta: 'venta-0001-abcd', duplicada: false, filas: [3, 4, 5, 6, 7] },
    });
    expect(registro.grid[2].slice(1, 7)).toEqual(['Series S', '', '', 50000, 'Alejo', 'Efectivo']);
    expect(registro.grid[1][12]).toBe(''); // fila vieja sin ID
    expect(registro.grid[0][12]).toBe('ID app');
    expect(registro.grid[6][12]).toBe('venta-0001-abcd');
    // Nunca toca H:L (fórmulas y notas).
    for (const e of registro.escritas) {
      const desde = e.col;
      const hasta = e.col + e.nc - 1;
      expect(hasta < 8 || desde > 12).toBe(true);
    }
  });

  it('no duplica si la app reintenta la misma venta', () => {
    post(venta);
    const r = post(venta);
    expect(r.datos).toEqual({
      idVenta: 'venta-0001-abcd',
      duplicada: true,
      filas: [3, 4, 5, 6, 7],
    });
    expect(registro.grid.filter((f) => f[1] === 'Series S')).toHaveLength(2);
  });

  it('responde con error claro si los datos son inválidos', () => {
    const r = post({ ...venta, filas: [{ producto: 'x', total: -5, metodoPago: 'Nu' }] });
    expect(r.ok).toBe(false);
    expect(r.error.codigo).toBe('DATOS_INVALIDOS');
    expect(r.error.mensaje).toMatch(/Fila 1/);
  });

  it('avisa si falta una pestaña', () => {
    post = cargar({});
    const r = post({ clave: CLAVE, accion: 'catalogo' });
    expect(r.error.codigo).toBe('CONFIGURACION');
  });
});
