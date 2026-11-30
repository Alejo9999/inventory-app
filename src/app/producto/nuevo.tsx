import { router, useLocalSearchParams } from 'expo-router';

import { ProductoForm } from '@/components/producto-form';
import { useInventario } from '@/state/inventario';

export default function NuevoProducto() {
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  const { crear } = useInventario();

  return (
    <ProductoForm
      inicial={{ nombre: '', codigo: codigo ?? '', cantidad: '', precio: '' }}
      textoGuardar="Agregar producto"
      onGuardar={async (valores) => {
        await crear(valores);
        router.back();
      }}
    />
  );
}
