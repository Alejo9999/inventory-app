import { describe, expect, it } from '@jest/globals';

import {
  ajustarCantidad,
  estadoStock,
  filtrarProductos,
  formatoPesos,
  leerPesos,
  normalizarCodigo,
  type Producto,
  resumenInventario,
  textoPrecioEnEdicion,
  validarProducto,
} from './productos';

const producto = (p: Partial<Producto>): Producto => ({
  id: p.id ?? p.nombre ?? 'x',
  nombre: 'Producto',
  codigo: null,
  cantidad: 1,
  precio: 1000,
  creado: '2026-11-30T00:00:00.000Z',
  actualizado: '2026-11-30T00:00:00.000Z',
  ...p,
});

describe('pesos', () => {
  it('lee precios escritos como en Colombia', () => {
    expect(leerPesos('1.500.000')).toBe(1_500_000);
    expect(leerPesos('$ 1.500.000')).toBe(1_500_000);
    expect(leerPesos('1500000')).toBe(1_500_000);
    expect(leerPesos('1,500,000')).toBe(1_500_000);
  });

  it('rechaza textos que no son precios', () => {
    expect(leerPesos('')).toBeNull();
    expect(leerPesos('abc')).toBeNull();
    expect(leerPesos('-500')).toBeNull();
  });

  it('formatea con punto de miles y signo de pesos', () => {
    expect(formatoPesos(1_500_000)).toBe('$1.500.000');
    expect(formatoPesos(0)).toBe('$0');
    expect(formatoPesos(999)).toBe('$999');
  });

  it('agrupa mientras se escribe', () => {
    expect(textoPrecioEnEdicion('1500000')).toBe('1.500.000');
    expect(textoPrecioEnEdicion('1.500.0001')).toBe('15.000.001');
    expect(textoPrecioEnEdicion('00')).toBe('0');
    expect(textoPrecioEnEdicion('')).toBe('');
  });
});

describe('validarProducto', () => {
  const base = { nombre: 'Control PS5', codigo: '', cantidad: '3', precio: '300.000' };

  it('acepta un producto sin código de barras', () => {
    expect(validarProducto(base)).toEqual({
      ok: true,
      valores: { nombre: 'Control PS5', codigo: null, cantidad: 3, precio: 300_000 },
    });
  });

  it('limpia espacios en nombre y código', () => {
    const r = validarProducto({ ...base, nombre: '  Control   PS5 ', codigo: ' 7501 234 ' });
    expect(r.ok && r.valores).toMatchObject({ nombre: 'Control PS5', codigo: '7501234' });
  });

  it('acepta cantidad 0 (producto registrado pero agotado)', () => {
    expect(validarProducto({ ...base, cantidad: '0' }).ok).toBe(true);
  });

  it('reporta todos los errores a la vez', () => {
    const r = validarProducto({ nombre: ' ', codigo: '', cantidad: '2.5', precio: '0' });
    expect(r.ok).toBe(false);
    expect(!r.ok && Object.keys(r.errores).sort()).toEqual(['cantidad', 'nombre', 'precio']);
  });

  it.each(['-1', 'abc', '', '1e3'])('rechaza la cantidad "%s"', (cantidad) => {
    expect(validarProducto({ ...base, cantidad }).ok).toBe(false);
  });
});

describe('stock', () => {
  it('clasifica el stock como en el README (bajo = menos de 5)', () => {
    expect(estadoStock(0)).toBe('agotado');
    expect(estadoStock(4)).toBe('bajo');
    expect(estadoStock(5)).toBe('disponible');
  });

  it('nunca deja la cantidad negativa', () => {
    expect(ajustarCantidad(0, -1)).toBe(0);
    expect(ajustarCantidad(3, 1)).toBe(4);
  });

  it('resume referencias, unidades y valor', () => {
    expect(
      resumenInventario([
        producto({ nombre: 'A', cantidad: 2, precio: 1000 }),
        producto({ nombre: 'B', cantidad: 0, precio: 5000 }),
        producto({ nombre: 'C', cantidad: 10, precio: 100 }),
      ]),
    ).toEqual({ referencias: 3, unidades: 12, valor: 3000, sinStock: 1, stockBajo: 1 });
  });
});

describe('filtrarProductos', () => {
  const lista = [
    producto({ nombre: 'Playstation 5 digital (Usada)', codigo: null }),
    producto({ nombre: 'Control PS5 DualSense', codigo: '711719399506' }),
    producto({ nombre: 'Árbol de levas', codigo: null }),
    producto({ nombre: 'control Xbox Series', codigo: '889842654706' }),
  ];

  it('sin consulta devuelve todo, ordenado por nombre', () => {
    expect(filtrarProductos(lista, '  ').map((p) => p.nombre)).toEqual([
      'Árbol de levas',
      'Control PS5 DualSense',
      'control Xbox Series',
      'Playstation 5 digital (Usada)',
    ]);
  });

  it('busca palabras en cualquier orden, sin importar mayúsculas ni tildes', () => {
    expect(filtrarProductos(lista, 'usada playstation').map((p) => p.nombre)).toEqual([
      'Playstation 5 digital (Usada)',
    ]);
    expect(filtrarProductos(lista, 'arbol')).toHaveLength(1);
    expect(filtrarProductos(lista, 'CONTROL')).toHaveLength(2);
  });

  it('busca por código de barras', () => {
    expect(filtrarProductos(lista, '8898').map((p) => p.nombre)).toEqual(['control Xbox Series']);
  });
});

describe('normalizarCodigo', () => {
  it('convierte vacío en null', () => {
    expect(normalizarCodigo('   ')).toBeNull();
    expect(normalizarCodigo(undefined)).toBeNull();
  });
});
