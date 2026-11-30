/**
 * Flujos completos de la app con las pantallas reales (expo-router) y un inventario en memoria
 * en lugar de SQLite.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

import type { Producto, ProductoValores } from '@/domain/productos';

let mockProductos: Producto[] = [];
let mockVersion = 0;

jest.mock('expo-sqlite', () => ({
  SQLiteProvider: ({ children }: { children: unknown }) => children,
  useSQLiteContext: () => ({}),
}));

jest.mock('@/data/productos-repo', () => {
  const real = jest.requireActual<typeof import('@/data/productos-repo')>('@/data/productos-repo');
  const tocar = () => String(++mockVersion);
  const repo = {
    listar: async () => mockProductos.map((p) => ({ ...p })),
    crear: async (v: ProductoValores) => {
      if (v.codigo && mockProductos.some((p) => p.codigo === v.codigo)) {
        throw new real.CodigoDuplicadoError(v.codigo);
      }
      const p = { ...v, id: `id-${mockProductos.length + 1}`, creado: 't', actualizado: tocar() };
      mockProductos.push(p);
      return p;
    },
    actualizar: async (id: string, v: ProductoValores) => {
      mockProductos = mockProductos.map((p) =>
        p.id === id ? { ...p, ...v, actualizado: tocar() } : p,
      );
    },
    ajustarCantidad: async (id: string, cambio: number) => {
      mockProductos = mockProductos.map((p) =>
        p.id === id
          ? { ...p, cantidad: Math.max(0, p.cantidad + cambio), actualizado: tocar() }
          : p,
      );
    },
    eliminar: async (id: string) => {
      mockProductos = mockProductos.filter((p) => p.id !== id);
    },
  };
  return { ...real, crearRepoProductos: () => repo };
});

const producto = (p: Partial<Producto> & { id: string; nombre: string }): Producto => ({
  codigo: null,
  cantidad: 1,
  precio: 1000,
  creado: 't',
  actualizado: '0',
  ...p,
});

async function abrirApp() {
  await renderRouter('./src/app', { initialUrl: '/' });
}

const boton = (nombre: string | RegExp) => screen.getByRole('button', { name: nombre });

beforeEach(() => {
  mockProductos = [];
  mockVersion = 0;
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('inventario', () => {
  it('muestra el estado vacío sin botones de datos de prueba', async () => {
    await abrirApp();
    expect(await screen.findByText('No hay productos en el inventario')).toBeTruthy();
    expect(screen.queryByText(/datos de prueba/i)).toBeNull();
    expect(screen.queryByText(/limpiar todo/i)).toBeNull();
  });

  it('agrega un producto sin código, con precio en pesos', async () => {
    await abrirApp();
    await fireEvent.press(await screen.findByRole('button', { name: '+ Agregar producto' }));

    await fireEvent.changeText(
      await screen.findByPlaceholderText('Ej: Control PS5 DualSense'),
      'Control PS5',
    );
    await fireEvent.changeText(screen.getByPlaceholderText('Ej: 10'), '3');
    await fireEvent.changeText(screen.getByPlaceholderText('Ej: 300.000'), '300000');
    expect(screen.getByDisplayValue('300.000')).toBeTruthy();

    await fireEvent.press(boton('Agregar producto'));

    expect(await screen.findByText('Control PS5')).toBeTruthy();
    expect(screen.getByText('$300.000')).toBeTruthy();
    expect(screen.getByText('Stock bajo')).toBeTruthy();
    expect(screen.getByText('$900.000')).toBeTruthy(); // valor total del inventario
    expect(mockProductos[0]).toMatchObject({ nombre: 'Control PS5', codigo: null, precio: 300000 });
  });

  it('valida el formulario y muestra todos los errores', async () => {
    await abrirApp();
    await fireEvent.press(await screen.findByRole('button', { name: '+ Agregar producto' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Agregar producto' }));

    expect(screen.getByText('Escribe el nombre del producto')).toBeTruthy();
    expect(screen.getByText('La cantidad debe ser un número entero (0 o más)')).toBeTruthy();
    expect(screen.getByText('El precio debe ser mayor a 0')).toBeTruthy();
    expect(mockProductos).toHaveLength(0);
  });

  it('ajusta la cantidad con + y − sin bajar de 0', async () => {
    mockProductos = [producto({ id: 'a', nombre: 'Forro Switch', cantidad: 4 })];
    await abrirApp();

    await fireEvent.press(await screen.findByRole('button', { name: 'Sumar uno a Forro Switch' }));
    expect(await screen.findByText('En stock')).toBeTruthy();
    expect(mockProductos[0].cantidad).toBe(5);

    mockProductos[0].cantidad = 1;
    await fireEvent.press(boton('Restar uno a Forro Switch'));
    expect(await screen.findByText('Sin stock')).toBeTruthy();
    expect(mockProductos[0].cantidad).toBe(0);
  });

  it('busca por nombre sin tildes y por código', async () => {
    mockProductos = [
      producto({ id: 'a', nombre: 'Control PS5', codigo: '711719399506' }),
      producto({ id: 'b', nombre: 'Batería Xbox', codigo: '889842654706' }),
    ];
    await abrirApp();
    const buscador = await screen.findByPlaceholderText('Buscar por nombre o código');

    await fireEvent.changeText(buscador, 'bateria');
    expect(screen.getByText('Batería Xbox')).toBeTruthy();
    expect(screen.queryByText('Control PS5')).toBeNull();

    await fireEvent.changeText(buscador, '7117');
    expect(screen.getByText('Control PS5')).toBeTruthy();
    expect(screen.queryByText('Batería Xbox')).toBeNull();

    await fireEvent.changeText(buscador, 'nintendo');
    expect(screen.getByText('Ningún producto coincide con “nintendo”')).toBeTruthy();
  });

  it('avisa si el código de barras ya es de otro producto', async () => {
    mockProductos = [producto({ id: 'a', nombre: 'Control PS5', codigo: '7501' })];
    await abrirApp();
    await fireEvent.press(await screen.findByRole('button', { name: '+ Agregar producto' }));
    await fireEvent.changeText(
      await screen.findByPlaceholderText('Escanea o escribe el código'),
      '7501',
    );
    expect(
      screen.getByText('Este código ya es de “Control PS5”. Toca aquí para abrirlo.'),
    ).toBeTruthy();
  });

  it('edita con los datos actuales aunque la cantidad haya cambiado con +', async () => {
    mockProductos = [producto({ id: 'a', nombre: 'Control PS5', cantidad: 2, precio: 300000 })];
    await abrirApp();

    // El error de la app vieja: subir con + y luego editar devolvía la cantidad anterior.
    await fireEvent.press(await screen.findByRole('button', { name: 'Sumar uno a Control PS5' }));
    await waitFor(() => expect(screen.getByLabelText('Cantidad 3')).toBeTruthy());

    await fireEvent.press(boton('Editar Control PS5'));
    expect(await screen.findByDisplayValue('3')).toBeTruthy();
    expect(screen.getByDisplayValue('300.000')).toBeTruthy();

    await fireEvent.changeText(screen.getByDisplayValue('300.000'), '320000');
    await fireEvent.press(boton('Guardar cambios'));

    expect(await screen.findByText('$320.000')).toBeTruthy();
    expect(mockProductos[0]).toMatchObject({ cantidad: 3, precio: 320000 });
  });

  it('elimina solo después de confirmar', async () => {
    mockProductos = [producto({ id: 'a', nombre: 'Control PS5' })];
    const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await abrirApp();

    await fireEvent.press(await screen.findByRole('button', { name: 'Editar Control PS5' }));
    await fireEvent.press(await screen.findByRole('button', { name: '🗑️ Eliminar producto' }));
    expect(mockProductos).toHaveLength(1);

    const botones = alerta.mock.calls[0][2] as AlertButton[];
    const eliminar = botones.find((b) => b.style === 'destructive');
    await act(async () => {
      await eliminar?.onPress?.();
    });

    expect(await screen.findByText('No hay productos en el inventario')).toBeTruthy();
    expect(mockProductos).toHaveLength(0);
  });
});
