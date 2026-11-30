import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { crearRepoProductos } from '@/data/productos-repo';
import type { Producto, ProductoValores } from '@/domain/productos';

type Inventario = {
  productos: Producto[];
  cargando: boolean;
  error: string | null;
  recargar: () => Promise<void>;
  crear: (valores: ProductoValores) => Promise<Producto>;
  actualizar: (id: string, valores: ProductoValores) => Promise<void>;
  ajustarCantidad: (id: string, cambio: number) => Promise<void>;
  eliminar: (id: string) => Promise<void>;
  porId: (id: string) => Producto | undefined;
  porCodigo: (codigo: string) => Producto | undefined;
};

const InventarioContext = createContext<Inventario | null>(null);

/**
 * Estado del inventario. La base de datos es la fuente de verdad:
 * cada cambio se guarda primero y luego se vuelve a leer la lista,
 * así la pantalla nunca muestra algo que no quedó guardado.
 */
export function InventarioProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const repo = useMemo(() => crearRepoProductos(db), [db]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const aplicarLectura = useCallback((lectura: Promise<Producto[]>) => {
    return lectura.then(
      (lista) => {
        setProductos(lista);
        setError(null);
        setCargando(false);
      },
      (e: unknown) => {
        console.error(e);
        setError('No se pudo leer el inventario');
        setCargando(false);
      },
    );
  }, []);

  const recargar = useCallback(() => aplicarLectura(repo.listar()), [aplicarLectura, repo]);

  // Carga inicial: el estado se actualiza cuando la base de datos responde.
  useEffect(() => {
    void aplicarLectura(repo.listar());
  }, [aplicarLectura, repo]);

  const valor = useMemo<Inventario>(() => {
    const conRecarga =
      <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
      async (...args: A): Promise<R> => {
        const r = await fn(...args);
        await recargar();
        return r;
      };
    return {
      productos,
      cargando,
      error,
      recargar,
      crear: conRecarga(repo.crear),
      actualizar: conRecarga(repo.actualizar),
      ajustarCantidad: conRecarga(repo.ajustarCantidad),
      eliminar: conRecarga(repo.eliminar),
      porId: (id) => productos.find((p) => p.id === id),
      porCodigo: (codigo) => productos.find((p) => p.codigo === codigo),
    };
  }, [productos, cargando, error, recargar, repo]);

  return <InventarioContext.Provider value={valor}>{children}</InventarioContext.Provider>;
}

export function useInventario(): Inventario {
  const ctx = useContext(InventarioContext);
  if (!ctx) throw new Error('useInventario debe usarse dentro de InventarioProvider');
  return ctx;
}
