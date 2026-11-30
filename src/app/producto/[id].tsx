import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ProductoForm } from '@/components/producto-form';
import { agruparMiles, formatoPesos } from '@/domain/productos';
import { useInventario } from '@/state/inventario';
import { colores } from '@/ui/tema';

export default function EditarProducto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { porId, actualizar, eliminar } = useInventario();
  const producto = porId(id);
  // Al borrar, el producto desaparece de la lista antes de volver atrás.
  const [eliminando, setEliminando] = useState(false);

  if (!producto) {
    return (
      <View style={styles.centro}>
        <Text style={styles.texto}>
          {eliminando ? 'Producto eliminado' : 'Este producto ya no existe'}
        </Text>
      </View>
    );
  }

  const confirmarEliminar = () => {
    Alert.alert(
      'Eliminar producto',
      `¿Seguro que quieres eliminar “${producto.nombre}”? Esto no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setEliminando(true);
            try {
              await eliminar(producto.id);
              router.back();
            } catch (e) {
              console.error(e);
              setEliminando(false);
              Alert.alert('Error', 'No se pudo eliminar el producto.');
            }
          },
        },
      ],
    );
  };

  return (
    <ProductoForm
      // Si el producto cambia (por ejemplo, con +/- en la lista), el formulario arranca con los datos nuevos.
      key={producto.actualizado}
      idActual={producto.id}
      inicial={{
        nombre: producto.nombre,
        codigo: producto.codigo ?? '',
        cantidad: String(producto.cantidad),
        precio: agruparMiles(producto.precio),
      }}
      textoGuardar="Guardar cambios"
      onGuardar={async (valores) => {
        await actualizar(producto.id, valores);
        router.back();
      }}
    >
      <Text style={styles.detalle}>
        Valor en inventario: {formatoPesos(producto.precio * producto.cantidad)}
      </Text>
      <Pressable style={styles.eliminar} onPress={confirmarEliminar} accessibilityRole="button">
        <Text style={styles.eliminarTexto}>🗑️ Eliminar producto</Text>
      </Pressable>
    </ProductoForm>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  texto: { fontSize: 16, color: colores.textoSuave },
  detalle: { textAlign: 'center', color: colores.textoSuave, fontSize: 14 },
  eliminar: {
    borderWidth: 1,
    borderColor: colores.peligro,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  eliminarTexto: { color: colores.peligro, fontSize: 16, fontWeight: '700' },
});
