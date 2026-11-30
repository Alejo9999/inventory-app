import { type BarcodeType, CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/ui/tema';

/** Formatos usados en productos de tienda (EAN/UPC) y etiquetas propias (Code 128, QR). */
const FORMATOS: BarcodeType[] = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
  'code39',
  'code93',
  'itf14',
  'qr',
];

type Props = {
  visible: boolean;
  onCodigo: (codigo: string) => void;
  onCerrar: () => void;
};

/** Escáner de códigos de barras a pantalla completa con la cámara trasera. */
export function Escaner({ visible, onCodigo, onCerrar }: Props) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCerrar}>
      {visible ? <ContenidoEscaner onCodigo={onCodigo} onCerrar={onCerrar} /> : null}
    </Modal>
  );
}

function ContenidoEscaner({ onCodigo, onCerrar }: Omit<Props, 'visible'>) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const insets = useSafeAreaInsets();
  // La cámara reporta el mismo código varias veces por segundo: solo usamos el primero.
  const yaLeido = useRef(false);

  const cerrar = (
    <Pressable
      style={[styles.cerrar, { bottom: insets.bottom + 24 }]}
      onPress={onCerrar}
      accessibilityRole="button"
    >
      <Text style={styles.cerrarTexto}>Cancelar</Text>
    </Pressable>
  );

  if (!permiso) {
    return <View style={styles.fondo}>{cerrar}</View>;
  }

  if (!permiso.granted) {
    return (
      <View style={[styles.fondo, styles.centro]}>
        <Text style={styles.mensaje}>Para escanear códigos, la app necesita usar la cámara.</Text>
        <Pressable
          style={styles.permitir}
          onPress={() => (permiso.canAskAgain ? pedirPermiso() : Linking.openSettings())}
          accessibilityRole="button"
        >
          <Text style={styles.permitirTexto}>
            {permiso.canAskAgain ? 'Permitir cámara' : 'Abrir ajustes'}
          </Text>
        </Pressable>
        {cerrar}
      </View>
    );
  }

  return (
    <View style={styles.fondo}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: FORMATOS }}
        onBarcodeScanned={({ data }) => {
          const codigo = data.trim();
          if (yaLeido.current || codigo === '') return;
          yaLeido.current = true;
          onCodigo(codigo);
        }}
      />
      <View style={[styles.centro, StyleSheet.absoluteFill]} pointerEvents="none">
        <View style={styles.marco} />
        <Text style={styles.ayuda}>Apunta al código de barras</Text>
      </View>
      {cerrar}
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: '#000' },
  centro: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  marco: {
    width: '80%',
    height: 160,
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 16,
  },
  ayuda: { color: '#fff', marginTop: 16, fontSize: 16, fontWeight: '600' },
  mensaje: { color: '#fff', fontSize: 17, textAlign: 'center', marginBottom: 20 },
  permitir: {
    backgroundColor: colores.primario,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permitirTexto: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cerrar: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  cerrarTexto: { fontSize: 16, fontWeight: '700', color: colores.texto },
});
