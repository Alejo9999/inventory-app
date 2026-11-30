import type { SQLiteDatabase } from 'expo-sqlite';

export const NOMBRE_DB = 'inventario.db';

/**
 * Migraciones en orden. Cada una corre una sola vez; la versión se guarda en PRAGMA user_version.
 * Para cambiar el esquema, agrega una nueva al final (nunca edites una que ya salió).
 */
const MIGRACIONES: string[] = [
  `
  CREATE TABLE productos (
    id          TEXT PRIMARY KEY NOT NULL,
    nombre      TEXT NOT NULL,
    codigo      TEXT,
    cantidad    INTEGER NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
    precio      INTEGER NOT NULL CHECK (precio >= 0),
    creado      TEXT NOT NULL,
    actualizado TEXT NOT NULL
  );
  CREATE UNIQUE INDEX productos_codigo ON productos (codigo) WHERE codigo IS NOT NULL;
  `,
];

export async function migrar(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = fila?.user_version ?? 0;
  while (version < MIGRACIONES.length) {
    const sql = MIGRACIONES[version];
    const siguiente = version + 1;
    // La migración y el número de versión se guardan juntos: o quedan los dos o ninguno.
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(`${sql}
PRAGMA user_version = ${siguiente};`);
    });
    version = siguiente;
  }
}
