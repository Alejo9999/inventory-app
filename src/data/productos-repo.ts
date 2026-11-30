import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Producto, ProductoValores } from '@/domain/productos';

/** El código de barras ya está registrado en otro producto. */
export class CodigoDuplicadoError extends Error {
  constructor(readonly codigo: string) {
    super(`El código ${codigo} ya está registrado`);
    this.name = 'CodigoDuplicadoError';
  }
}

function esCodigoDuplicado(e: unknown): boolean {
  return e instanceof Error && /UNIQUE constraint failed: productos\.codigo/.test(e.message);
}

const COLUMNAS = 'id, nombre, codigo, cantidad, precio, creado, actualizado';

/**
 * Acceso a la tabla productos. Es la única parte de la app que conoce SQL,
 * así que se puede cambiar por otra fuente (Supabase, Sheets) sin tocar las pantallas.
 */
export function crearRepoProductos(db: SQLiteDatabase) {
  return {
    listar(): Promise<Producto[]> {
      return db.getAllAsync<Producto>(`SELECT ${COLUMNAS} FROM productos`);
    },

    async crear(valores: ProductoValores): Promise<Producto> {
      const ahora = new Date().toISOString();
      const producto: Producto = {
        id: randomUUID(),
        ...valores,
        creado: ahora,
        actualizado: ahora,
      };
      try {
        await db.runAsync(
          `INSERT INTO productos (${COLUMNAS}) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          producto.id,
          producto.nombre,
          producto.codigo,
          producto.cantidad,
          producto.precio,
          producto.creado,
          producto.actualizado,
        );
      } catch (e) {
        if (valores.codigo && esCodigoDuplicado(e)) throw new CodigoDuplicadoError(valores.codigo);
        throw e;
      }
      return producto;
    },

    async actualizar(id: string, valores: ProductoValores): Promise<void> {
      try {
        await db.runAsync(
          `UPDATE productos
              SET nombre = ?, codigo = ?, cantidad = ?, precio = ?, actualizado = ?
            WHERE id = ?`,
          valores.nombre,
          valores.codigo,
          valores.cantidad,
          valores.precio,
          new Date().toISOString(),
          id,
        );
      } catch (e) {
        if (valores.codigo && esCodigoDuplicado(e)) throw new CodigoDuplicadoError(valores.codigo);
        throw e;
      }
    },

    /** Suma o resta sobre el valor guardado (no sobre el que tenga la pantalla) y nunca baja de 0. */
    async ajustarCantidad(id: string, cambio: number): Promise<void> {
      await db.runAsync(
        `UPDATE productos SET cantidad = MAX(0, cantidad + ?), actualizado = ? WHERE id = ?`,
        cambio,
        new Date().toISOString(),
        id,
      );
    },

    async eliminar(id: string): Promise<void> {
      await db.runAsync('DELETE FROM productos WHERE id = ?', id);
    },
  };
}

export type RepoProductos = ReturnType<typeof crearRepoProductos>;
