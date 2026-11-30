import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ETIQUETA_STOCK, estadoStock, formatoPesos, type Producto } from '@/domain/productos';
import { colores, colorStock } from '@/ui/tema';

type Props = {
  producto: Producto;
  onAbrir: (id: string) => void;
  onAjustar: (id: string, cambio: number) => void;
};

export const ProductoFila = memo(function ProductoFila({ producto, onAbrir, onAjustar }: Props) {
  const estado = estadoStock(producto.cantidad);
  // La zona de datos abre el producto y los botones +/- van aparte: si estuvieran dentro de otro
  // botón, el lector de pantalla de Android no los reconocería.
  return (
    <View style={styles.tarjeta}>
      <Pressable
        style={({ pressed }) => [styles.datos, pressed && styles.presionada]}
        onPress={() => onAbrir(producto.id)}
        accessibilityRole="button"
        accessibilityLabel={`Editar ${producto.nombre}`}
      >
        <Text style={styles.nombre} numberOfLines={2}>
          {producto.nombre}
        </Text>
        <View style={[styles.etiqueta, { backgroundColor: colorStock[estado] }]}>
          <Text style={styles.etiquetaTexto}>{ETIQUETA_STOCK[estado]}</Text>
        </View>
        <Text style={styles.precio}>{formatoPesos(producto.precio)}</Text>
        <Text style={styles.detalle}>
          Valor: {formatoPesos(producto.precio * producto.cantidad)}
        </Text>
        {producto.codigo ? <Text style={styles.detalle}>Código: {producto.codigo}</Text> : null}
      </Pressable>

      <View style={styles.ajuste}>
        <Pressable
          style={[styles.boton, styles.menos, producto.cantidad === 0 && styles.deshabilitado]}
          onPress={() => onAjustar(producto.id, -1)}
          disabled={producto.cantidad === 0}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Restar uno a ${producto.nombre}`}
        >
          <Text style={styles.botonTexto}>−</Text>
        </Pressable>
        <Text style={styles.cantidad} accessibilityLabel={`Cantidad ${producto.cantidad}`}>
          {producto.cantidad}
        </Text>
        <Pressable
          style={[styles.boton, styles.mas]}
          onPress={() => onAjustar(producto.id, 1)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Sumar uno a ${producto.nombre}`}
        >
          <Text style={styles.botonTexto}>+</Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.tarjeta,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    gap: 8,
  },
  datos: { flex: 1, gap: 3, alignItems: 'flex-start' },
  presionada: { opacity: 0.6 },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  etiqueta: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  etiquetaTexto: { color: '#fff', fontSize: 12, fontWeight: '700' },
  precio: { fontSize: 16, fontWeight: '700', color: colores.primario },
  detalle: { fontSize: 13, color: colores.textoSuave },
  ajuste: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  boton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menos: { backgroundColor: colores.peligro },
  mas: { backgroundColor: colores.exito },
  deshabilitado: { opacity: 0.35 },
  botonTexto: { color: '#fff', fontSize: 22, fontWeight: '700', lineHeight: 26 },
  cantidad: {
    minWidth: 34,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: colores.texto,
  },
});
