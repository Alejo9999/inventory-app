import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

import { migrar, NOMBRE_DB } from '@/data/db';
import { InventarioProvider } from '@/state/inventario';
import { colores } from '@/ui/tema';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={NOMBRE_DB} onInit={migrar}>
      <InventarioProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colores.primario },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colores.fondo },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Inventario' }} />
          <Stack.Screen name="producto/nuevo" options={{ title: 'Agregar producto' }} />
          <Stack.Screen name="producto/[id]" options={{ title: 'Editar producto' }} />
        </Stack>
      </InventarioProvider>
    </SQLiteProvider>
  );
}
