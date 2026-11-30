import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Escaner } from '@/components/escaner';
import { CodigoDuplicadoError } from '@/data/productos-repo';
import {
  type CampoProducto,
  normalizarCodigo,
  type ProductoValores,
  textoPrecioEnEdicion,
  validarProducto,
} from '@/domain/productos';
import { useInventario } from '@/state/inventario';
import { colores } from '@/ui/tema';

export type ProductoFormInicial = {
  nombre: string;
  codigo: string;
  cantidad: string;
  precio: string;
};

type Props = {
  inicial: ProductoFormInicial;
  /** Producto que se está editando (para no avisar que su propio código está repetido). */
  idActual?: string;
  textoGuardar: string;
  onGuardar: (valores: ProductoValores) => Promise<void>;
  /** Contenido extra debajo del formulario (por ejemplo, el botón Eliminar). */
  children?: ReactNode;
};

export function ProductoForm({ inicial, idActual, textoGuardar, onGuardar, children }: Props) {
  const { porCodigo } = useInventario();
  const insets = useSafeAreaInsets();
  const [campos, setCampos] = useState(inicial);
  const [errores, setErrores] = useState<Partial<Record<CampoProducto, string>>>({});
  const [guardando, setGuardando] = useState(false);
  const [escaneando, setEscaneando] = useState(false);

  const cambiar = (campo: CampoProducto, valor: string) => {
    setCampos((c) => ({ ...c, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const codigo = normalizarCodigo(campos.codigo);
  const otro = codigo ? porCodigo(codigo) : undefined;
  const codigoRepetido = otro && otro.id !== idActual ? otro : undefined;

  const guardar = async () => {
    const r = validarProducto(campos);
    if (!r.ok) {
      setErrores(r.errores);
      return;
    }
    if (codigoRepetido) {
      setErrores({ codigo: 'Este código ya está registrado' });
      return;
    }
    setGuardando(true);
    try {
      await onGuardar(r.valores);
    } catch (e) {
      if (e instanceof CodigoDuplicadoError) {
        setErrores({ codigo: 'Este código ya está registrado' });
      } else {
        console.error(e);
        setErrores({ nombre: 'No se pudo guardar. Intenta de nuevo.' });
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Campo etiqueta="Nombre del producto *" error={errores.nombre}>
          <TextInput
            style={[styles.input, errores.nombre && styles.inputError]}
            placeholder="Ej: Control PS5 DualSense"
            value={campos.nombre}
            onChangeText={(v) => cambiar('nombre', v)}
            autoCapitalize="sentences"
            maxLength={120}
          />
        </Campo>

        <Campo etiqueta="Cantidad *" error={errores.cantidad}>
          <TextInput
            style={[styles.input, errores.cantidad && styles.inputError]}
            placeholder="Ej: 10"
            value={campos.cantidad}
            onChangeText={(v) => cambiar('cantidad', v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={7}
          />
        </Campo>

        <Campo etiqueta="Precio de venta (pesos) *" error={errores.precio}>
          <View style={[styles.input, styles.fila, errores.precio && styles.inputError]}>
            <Text style={styles.prefijo}>$</Text>
            <TextInput
              style={styles.inputPrecio}
              placeholder="Ej: 300.000"
              value={campos.precio}
              onChangeText={(v) => cambiar('precio', textoPrecioEnEdicion(v))}
              keyboardType="number-pad"
              maxLength={13}
            />
          </View>
        </Campo>

        <Campo etiqueta="Código de barras (opcional)" error={errores.codigo}>
          <View style={styles.filaCodigo}>
            <TextInput
              style={[styles.input, styles.flex, errores.codigo && styles.inputError]}
              placeholder="Escanea o escribe el código"
              value={campos.codigo}
              onChangeText={(v) => cambiar('codigo', v)}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={64}
            />
            <Pressable
              style={styles.botonEscanear}
              onPress={() => setEscaneando(true)}
              accessibilityRole="button"
              accessibilityLabel="Escanear código de barras"
            >
              <Text style={styles.botonEscanearTexto}>📷</Text>
            </Pressable>
          </View>
          {codigoRepetido ? (
            <Pressable
              style={styles.aviso}
              onPress={() =>
                router.replace({ pathname: '/producto/[id]', params: { id: codigoRepetido.id } })
              }
            >
              <Text style={styles.avisoTexto}>
                Este código ya es de “{codigoRepetido.nombre}”. Toca aquí para abrirlo.
              </Text>
            </Pressable>
          ) : null}
        </Campo>

        <Pressable
          style={[styles.guardar, guardando && styles.deshabilitado]}
          onPress={guardar}
          disabled={guardando}
          accessibilityRole="button"
        >
          <Text style={styles.guardarTexto}>{guardando ? 'Guardando…' : textoGuardar}</Text>
        </Pressable>

        {children}
      </ScrollView>

      <Escaner
        visible={escaneando}
        onCodigo={(c) => {
          setEscaneando(false);
          cambiar('codigo', c);
        }}
        onCerrar={() => setEscaneando(false)}
      />
    </KeyboardAvoidingView>
  );
}

function Campo({
  etiqueta,
  error,
  children,
}: {
  etiqueta: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contenido: { padding: 20, gap: 18 },
  campo: { gap: 6 },
  etiqueta: { fontSize: 15, fontWeight: '600', color: colores.texto },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 17,
    backgroundColor: colores.tarjeta,
    color: colores.texto,
  },
  inputError: { borderColor: colores.peligro },
  fila: { flexDirection: 'row', alignItems: 'center' },
  prefijo: { fontSize: 17, color: colores.textoSuave, marginRight: 4 },
  inputPrecio: { flex: 1, fontSize: 17, minHeight: 48, color: colores.texto },
  filaCodigo: { flexDirection: 'row', gap: 8 },
  botonEscanear: {
    width: 56,
    borderRadius: 8,
    backgroundColor: colores.exito,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonEscanearTexto: { fontSize: 22 },
  error: { color: colores.peligro, fontSize: 13 },
  aviso: { backgroundColor: '#fff3e0', borderRadius: 8, padding: 10 },
  avisoTexto: { color: '#e65100', fontSize: 14 },
  guardar: {
    backgroundColor: colores.primario,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  deshabilitado: { opacity: 0.6 },
  guardarTexto: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
