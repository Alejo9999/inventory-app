/* global SpreadsheetApp, PropertiesService, LockService, ContentService */
/* global errorEndpoint, validarVenta, filasParaRegistro, armarCatalogo, armarRecargos, claveCorrecta */
/* exported doGet, doPost */

/**
 * Endpoint de la app de inventario. Va pegado al Sheet "Venta"
 * (Extensiones → Apps Script) y se publica como aplicación web.
 *
 * Todo va por POST con un cuerpo JSON: { clave, accion, ... }.
 * La clave va en el cuerpo y no en la URL, para que no quede en historiales ni registros.
 * Acciones:
 *   - catalogo                       → { recargos, productos }
 *   - registrarVenta { idVenta, vendedor, fecha?, filas[] } → { idVenta, duplicada, filas }
 */

var VERSION = 1;
var HOJA_REGISTRO = 'Registro';
var HOJA_CATALOGO = 'Catálogo';
var FILA_INICIO_CATALOGO = 6;
var COLUMNA_ID = 13; // M
var TITULO_COLUMNA_ID = 'ID app';
var MAX_CUERPO = 50000;

function doGet() {
  // Solo para comprobar que la URL responde. No devuelve datos.
  return responder_({ ok: true, servicio: 'inventario', version: VERSION });
}

function doPost(e) {
  try {
    var body = leerCuerpo_(e);
    var configurada = PropertiesService.getScriptProperties().getProperty('CLAVE_APP');
    if (!claveCorrecta(body.clave, configurada)) {
      throw errorEndpoint('NO_AUTORIZADO', 'Clave incorrecta');
    }
    switch (body.accion) {
      case 'catalogo':
        return responder_({ ok: true, datos: leerCatalogo_() });
      case 'registrarVenta':
        return responder_({ ok: true, datos: registrarVenta_(body) });
      default:
        throw errorEndpoint('ACCION_INVALIDA', 'Acción desconocida: ' + body.accion);
    }
  } catch (err) {
    if (err && err.codigo) {
      return responder_({ ok: false, error: { codigo: err.codigo, mensaje: err.message } });
    }
    console.error(err && err.stack ? err.stack : err);
    return responder_({ ok: false, error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno' } });
  }
}

function leerCuerpo_(e) {
  var texto = e && e.postData && e.postData.contents;
  if (!texto) throw errorEndpoint('DATOS_INVALIDOS', 'Cuerpo vacío');
  if (texto.length > MAX_CUERPO) throw errorEndpoint('DATOS_INVALIDOS', 'Cuerpo demasiado grande');
  var body;
  try {
    body = JSON.parse(texto);
  } catch (_e) {
    throw errorEndpoint('DATOS_INVALIDOS', 'El cuerpo no es JSON válido');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw errorEndpoint('DATOS_INVALIDOS', 'El cuerpo debe ser un objeto JSON');
  }
  return body;
}

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function hoja_(nombre) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!hoja) throw errorEndpoint('CONFIGURACION', 'No existe la pestaña ' + nombre);
  return hoja;
}

function leerCatalogo_() {
  var hoja = hoja_(HOJA_CATALOGO);
  var recargos = armarRecargos(hoja.getRange('B1:B3').getValues());
  var ultima = hoja.getLastRow();
  var productos = [];
  if (ultima >= FILA_INICIO_CATALOGO) {
    var n = ultima - FILA_INICIO_CATALOGO + 1;
    var valores = hoja.getRange(FILA_INICIO_CATALOGO, 1, n, 3).getValues();
    var fechas = hoja.getRange(FILA_INICIO_CATALOGO, 7, n, 1).getDisplayValues();
    productos = armarCatalogo(valores, fechas);
  }
  return { recargos: recargos, productos: productos };
}

function registrarVenta_(body) {
  var venta = validarVenta(body, new Date());
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    throw errorEndpoint('OCUPADO', 'El Sheet está ocupado, intenta de nuevo');
  }
  try {
    var hoja = hoja_(HOJA_REGISTRO);
    asegurarColumnaId_(hoja);

    // Si la app reintenta la misma venta, no se duplica.
    var existentes = filasDeVenta_(hoja, venta.idVenta);
    if (existentes.length > 0) {
      return { idVenta: venta.idVenta, duplicada: true, filas: existentes };
    }

    var filas = filasParaRegistro(venta);
    var n = filas.length;
    var inicio = ultimaFilaConFecha_(hoja) + 1;
    var faltan = inicio + n - 1 - hoja.getMaxRows();
    if (faltan > 0) hoja.insertRowsAfter(hoja.getMaxRows(), faltan + 100);

    hoja.getRange(inicio, 1, n, 7).setValues(filas);
    hoja.getRange(inicio, 1, n, 1).setNumberFormat('dd/mm/yyyy');
    hoja.getRange(inicio, 5, n, 1).setNumberFormat('$#,##0');
    hoja.getRange(inicio, COLUMNA_ID, n, 1).setValues(
      filas.map(function () {
        return [venta.idVenta];
      }),
    );
    SpreadsheetApp.flush();

    var numeros = [];
    for (var i = 0; i < n; i++) numeros.push(inicio + i);
    return { idVenta: venta.idVenta, duplicada: false, filas: numeros };
  } finally {
    lock.releaseLock();
  }
}

/** Crea la columna M "ID app" si no existe. */
function asegurarColumnaId_(hoja) {
  if (hoja.getMaxColumns() < COLUMNA_ID) {
    hoja.insertColumnsAfter(hoja.getMaxColumns(), COLUMNA_ID - hoja.getMaxColumns());
  }
  var titulo = hoja.getRange(1, COLUMNA_ID);
  var actual = titulo.getValue();
  if (actual === '') {
    titulo.setValue(TITULO_COLUMNA_ID).setFontWeight('bold');
  } else if (actual !== TITULO_COLUMNA_ID) {
    throw errorEndpoint('CONFIGURACION', 'La columna M de Registro está ocupada: ' + actual);
  }
}

function filasDeVenta_(hoja, idVenta) {
  var ultima = hoja.getLastRow();
  if (ultima < 2) return [];
  return hoja
    .getRange(2, COLUMNA_ID, ultima - 1, 1)
    .createTextFinder(idVenta)
    .matchEntireCell(true)
    .findAll()
    .map(function (celda) {
      return celda.getRow();
    });
}

/** Última fila con fecha en la columna A (H:K tienen fórmulas, así que getLastRow no sirve solo). */
function ultimaFilaConFecha_(hoja) {
  var max = hoja.getMaxRows();
  var valores = hoja.getRange(1, 1, max, 1).getValues();
  for (var i = valores.length - 1; i >= 0; i--) {
    if (valores[i][0] !== '') return i + 1;
  }
  return 1;
}
