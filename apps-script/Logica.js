/**
 * Lógica pura del endpoint: validación y armado de filas.
 * No usa APIs de Google, así que se puede probar con Jest (Logica.test.js).
 * En Apps Script todos los archivos comparten el ámbito global.
 */

var METODOS_PAGO = ['Efectivo', 'Nequi', 'QR', 'Llave', 'Nu', 'Bold', 'Addi', 'Sistecrédito'];
var TIPOS = ['Producto', 'Reparación', 'Servicio', 'Gasto'];
var VENDEDORES = ['Alejo', 'Harry'];
var MAX_FILAS_POR_VENTA = 20;
var MAX_TOTAL = 100000000;
var MAX_DIAS_ATRAS = 31;
var OFFSET_BOGOTA_MS = -5 * 60 * 60 * 1000; // Colombia no tiene horario de verano.
var MS_POR_DIA = 24 * 60 * 60 * 1000;

function errorEndpoint(codigo, mensaje) {
  var e = new Error(mensaje);
  e.codigo = codigo;
  return e;
}

/** Fecha de hoy en Bogotá como 'YYYY-MM-DD'. */
function hoyBogota(ahora) {
  var d = new Date(ahora.getTime() + OFFSET_BOGOTA_MS);
  return d.toISOString().slice(0, 10);
}

/** 'YYYY-MM-DD' → número de serie de fecha de Sheets (días desde 30/12/1899). */
function fechaASerial(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if (!m) throw errorEndpoint('DATOS_INVALIDOS', 'Fecha inválida: ' + iso);
  var y = Number(m[1]);
  var mes = Number(m[2]);
  var dia = Number(m[3]);
  var utc = Date.UTC(y, mes - 1, dia);
  var check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== mes - 1 ||
    check.getUTCDate() !== dia
  ) {
    throw errorEndpoint('DATOS_INVALIDOS', 'Fecha inválida: ' + iso);
  }
  return Math.round((utc - Date.UTC(1899, 11, 30)) / MS_POR_DIA);
}

/** Evita que un texto que empieza con = + - @ se interprete como fórmula. */
function textoSeguro(valor) {
  var s = String(valor).replace(/\s+/g, ' ').trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function esEntero(n, min, max) {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

/**
 * Valida el cuerpo de 'registrarVenta' y lo normaliza.
 * Lanza errorEndpoint('DATOS_INVALIDOS', ...) con un mensaje claro.
 */
function validarVenta(body, ahora) {
  function invalido(msg) {
    return errorEndpoint('DATOS_INVALIDOS', msg);
  }

  if (typeof body.idVenta !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(body.idVenta)) {
    throw invalido('idVenta debe ser un texto de 8 a 64 letras, números o guiones');
  }
  if (VENDEDORES.indexOf(body.vendedor) === -1) {
    throw invalido('vendedor debe ser uno de: ' + VENDEDORES.join(', '));
  }

  var hoy = hoyBogota(ahora);
  var fecha = body.fecha === undefined || body.fecha === null ? hoy : body.fecha;
  var serial = fechaASerial(fecha);
  var serialHoy = fechaASerial(hoy);
  if (serial > serialHoy) throw invalido('La fecha no puede ser futura');
  if (serial < serialHoy - MAX_DIAS_ATRAS) {
    throw invalido('La fecha no puede tener más de ' + MAX_DIAS_ATRAS + ' días');
  }

  if (!Array.isArray(body.filas) || body.filas.length === 0) {
    throw invalido('filas debe tener al menos una fila');
  }
  if (body.filas.length > MAX_FILAS_POR_VENTA) {
    throw invalido('Máximo ' + MAX_FILAS_POR_VENTA + ' filas por venta');
  }

  var filas = body.filas.map(function (f, i) {
    var donde = 'Fila ' + (i + 1) + ': ';
    if (!f || typeof f !== 'object') throw invalido(donde + 'no es un objeto');

    var producto = typeof f.producto === 'string' ? textoSeguro(f.producto) : '';
    if (producto.length === 0 || producto.length > 200) {
      throw invalido(donde + 'producto debe tener entre 1 y 200 caracteres');
    }

    var tipo = f.tipo === undefined || f.tipo === null || f.tipo === '' ? '' : f.tipo;
    if (tipo !== '' && TIPOS.indexOf(tipo) === -1) {
      throw invalido(donde + 'tipo debe ser uno de: ' + TIPOS.join(', '));
    }

    var cantidad = f.cantidad === undefined || f.cantidad === null ? '' : f.cantidad;
    if (cantidad !== '' && !esEntero(cantidad, 1, 1000)) {
      throw invalido(donde + 'cantidad debe ser un entero entre 1 y 1000');
    }

    if (!esEntero(f.total, 1, MAX_TOTAL)) {
      throw invalido(donde + 'total debe ser un entero en pesos mayor que 0');
    }

    if (METODOS_PAGO.indexOf(f.metodoPago) === -1) {
      throw invalido(donde + 'metodoPago debe ser uno de: ' + METODOS_PAGO.join(', '));
    }

    return {
      producto: producto,
      tipo: tipo,
      cantidad: cantidad,
      total: f.total,
      metodoPago: f.metodoPago,
    };
  });

  return {
    idVenta: body.idVenta,
    fecha: fecha,
    fechaSerial: serial,
    vendedor: body.vendedor,
    filas: filas,
  };
}

/** Filas para Registro!A:G (H:K son fórmulas: no se escriben). */
function filasParaRegistro(venta) {
  return venta.filas.map(function (f) {
    return [
      venta.fechaSerial,
      f.producto,
      f.tipo,
      f.cantidad,
      f.total,
      venta.vendedor,
      f.metodoPago,
    ];
  });
}

/** 'dd/mm/yyyy' → 'YYYY-MM-DD', o null si no es una fecha. */
function fechaVisibleAIso(texto) {
  var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(texto).trim());
  if (!m) return null;
  var iso = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  try {
    fechaASerial(iso);
    return iso;
  } catch (_e) {
    return null;
  }
}

/**
 * Convierte Catálogo!A6:G en objetos.
 * valores: getValues() de A:C. fechasVisibles: getDisplayValues() de G.
 */
function armarCatalogo(valores, fechasVisibles) {
  var productos = [];
  for (var i = 0; i < valores.length; i++) {
    var nombre = String(valores[i][0]).trim();
    if (!nombre) continue;
    var precio = valores[i][2];
    productos.push({
      producto: nombre,
      categoria: String(valores[i][1]).trim() || null,
      precioBase: typeof precio === 'number' && precio >= 0 ? Math.round(precio) : null,
      actualizado: fechaVisibleAIso(fechasVisibles[i] ? fechasVisibles[i][0] : ''),
    });
  }
  return productos;
}

/** Lee Catálogo!B1:B3 (Addi, Bold, Sistecrédito). */
function armarRecargos(b1b3) {
  var nombres = ['Addi', 'Bold', 'Sistecrédito'];
  var recargos = { Efectivo: 0, Nequi: 0, QR: 0, Llave: 0, Nu: 0 };
  nombres.forEach(function (nombre, i) {
    var v = b1b3[i] ? b1b3[i][0] : null;
    if (typeof v !== 'number' || v < 0 || v > 1) {
      throw errorEndpoint('CONFIGURACION', 'Recargo de ' + nombre + ' inválido en Catálogo');
    }
    recargos[nombre] = v;
  });
  return recargos;
}

/** Comparación de la clave sin cortar en el primer carácter distinto. */
function claveCorrecta(recibida, configurada) {
  if (typeof configurada !== 'string' || configurada.length < 32) {
    throw errorEndpoint('CONFIGURACION', 'Falta la propiedad CLAVE_APP (mínimo 32 caracteres)');
  }
  if (typeof recibida !== 'string' || recibida.length !== configurada.length) return false;
  var diff = 0;
  for (var i = 0; i < configurada.length; i++) {
    diff |= configurada.charCodeAt(i) ^ recibida.charCodeAt(i);
  }
  return diff === 0;
}

if (typeof module !== 'undefined') {
  module.exports = {
    METODOS_PAGO: METODOS_PAGO,
    hoyBogota: hoyBogota,
    fechaASerial: fechaASerial,
    textoSeguro: textoSeguro,
    validarVenta: validarVenta,
    filasParaRegistro: filasParaRegistro,
    fechaVisibleAIso: fechaVisibleAIso,
    armarCatalogo: armarCatalogo,
    armarRecargos: armarRecargos,
    claveCorrecta: claveCorrecta,
  };
}
