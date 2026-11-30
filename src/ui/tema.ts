import type { EstadoStock } from '@/domain/productos';

export const colores = {
  primario: '#2196F3',
  fondo: '#f5f5f5',
  tarjeta: '#ffffff',
  texto: '#222222',
  textoSuave: '#666666',
  borde: '#dddddd',
  peligro: '#e53935',
  exito: '#43a047',
  aviso: '#fb8c00',
};

export const colorStock: Record<EstadoStock, string> = {
  agotado: colores.peligro,
  bajo: colores.aviso,
  disponible: colores.exito,
};
