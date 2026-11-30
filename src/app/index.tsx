import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Escaner } from '@/components/escaner';
import { ProductoFila } from '@/components/producto-fila';
import { filtrarProductos, formatoPesos, resumenInventario } from '@/domain/productos';
import { useInventario } from '@/state/inventario';
import { colores } from '@/ui/tema';

export default function InventarioPantalla() {
  const { productos, cargando, error, recargar, ajustarCantidad, porCodigo } = useInventario();
  const [consulta, setConsulta] = useState('');
  const [escaneando, setEscaneando] = useState(false);
  const insets = useSafeAreaInsets();

  const visibles = useMemo(() => filtrarProductos(productos, consulta), [productos, consulta]);
  const resumen = useMemo(() => resumenInventario(productos), [productos]);

  const abrir = useCallback((id: string) => {
    router.push({ pathname: '/producto/[id]', params: { id } });
  }, []);

  const ajustar = useCallback(
    (id: string, cambio: number) => {
      ajustarCantidad(id, cambio).catch((e) => {
        console.error(e);
        Alert.alert('Error', 'No se pudo cambiar la cantidad. Intenta de nuevo.');
      });
    },
    [ajustarCantidad],
  );

  const alEscanear = (codigo: string) => {
    setEscaneando(false);
    const existente = porCodigo(codigo);
    if (existente) {
      router.push({ pathname: '/producto/[id]', params: { id: existente.id } });
    } else {
      router.push({ pathname: '/producto/nuevo', params: { codigo } });
    }
  };

  if (cargando) {
    return (
      <View style={[styles.contenedor, styles.centro]}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.contenedor, styles.centro]}>
        <Text style={styles.vacioTitulo}>{error}</Text>
        <Pressable style={[styles.accion, styles.agregar]} onPress={recargar}>
          <Text style={styles.accionTexto}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.barra}>
        <View style={styles.acciones}>
          <Pressable
            style={[styles.accion, styles.escanear]}
            onPress={() => setEscaneando(true)}
            accessibilityRole="button"
          >
            <Text style={styles.accionTexto}>📷 Escanear</Text>
          </Pressable>
          <Pressable
            style={[styles.accion, styles.agregar]}
            onPress={() => router.push('/producto/nuevo')}
            accessibilityRole="button"
          >
            <Text style={styles.accionTexto}>+ Agregar producto</Text>
          </Pressable>
        </View>

        {productos.length > 0 ? (
          <>
            <TextInput
              style={styles.buscador}
              placeholder="Buscar por nombre o código"
              value={consulta}
              onChangeText={setConsulta}
              clearButtonMode="while-editing"
              autoCorrect={false}
              returnKeyType="search"
            />
            <View style={styles.resumen}>
              <Dato titulo="Productos" valor={String(resumen.referencias)} />
              <Dato titulo="Unidades" valor={String(resumen.unidades)} />
              <Dato titulo="Valor total" valor={formatoPesos(resumen.valor)} />
            </View>
            {resumen.sinStock + resumen.stockBajo > 0 ? (
              <Text style={styles.alerta}>
                {resumen.sinStock} sin stock · {resumen.stockBajo} con stock bajo
              </Text>
            ) : null}
          </>
        ) : null}
      </View>

      <FlatList
        data={visibles}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <ProductoFila producto={item} onAbrir={abrir} onAjustar={ajustar} />
        )}
        contentContainerStyle={[styles.lista, { paddingBottom: insets.bottom + 16 }]}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.vacio}>
            {productos.length === 0 ? (
              <>
                <Text style={styles.vacioTitulo}>No hay productos en el inventario</Text>
                <Text style={styles.vacioTexto}>
                  Agrega tu primer producto o escanea su código de barras.
                </Text>
              </>
            ) : (
              <Text style={styles.vacioTitulo}>Ningún producto coincide con “{consulta}”</Text>
            )}
          </View>
        }
      />

      <Escaner visible={escaneando} onCodigo={alEscanear} onCerrar={() => setEscaneando(false)} />
    </View>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.datoValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={styles.datoTitulo}>{titulo}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  centro: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  barra: {
    backgroundColor: colores.tarjeta,
    padding: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  acciones: { flexDirection: 'row', gap: 10 },
  accion: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  escanear: { backgroundColor: colores.exito },
  agregar: { backgroundColor: colores.primario },
  accionTexto: { color: '#fff', fontWeight: '700', fontSize: 15 },
  buscador: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  resumen: { flexDirection: 'row', gap: 8 },
  dato: { flex: 1, alignItems: 'center' },
  datoValor: { fontSize: 17, fontWeight: '700', color: colores.primario },
  datoTitulo: { fontSize: 12, color: colores.textoSuave },
  alerta: { textAlign: 'center', color: colores.aviso, fontWeight: '600' },
  lista: { padding: 12 },
  vacio: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 24, gap: 8 },
  vacioTitulo: { fontSize: 17, fontWeight: '700', color: colores.textoSuave, textAlign: 'center' },
  vacioTexto: { fontSize: 14, color: colores.textoSuave, textAlign: 'center' },
});
