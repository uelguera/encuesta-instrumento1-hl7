/**
 * Instrumento 1 — Cuestionario en línea sobre interoperabilidad del SGH
 * Tesis: Diseño de un modelo de interoperabilidad HL7 (UNMSM, FISI) — Ulises Elguera Gallo
 *
 * Script vinculado a la hoja de cálculo de respuestas.
 * Sirve el formulario (Index.html) y guarda cada respuesta en la pestaña «Respuestas»,
 * con el puntaje por ítem, por dimensión, el promedio general y el nivel (apartado 3.9).
 */

const HOJA = 'Respuestas';

const PREGUNTAS = ['P1','P1.1','P2','P3','P3.1','P3.2','P3.3','P4',
  'P5','P6','P6.1','P7','P8','P8.1',
  'P9','P10','P11','P12',
  'P13','P14','P14.1','P15a','P15b','P15c','P15d','P16',
  'P17','P17.1','P17.2','P18','P19','P20',
  'P21','P22','P23','P24','P25',
  'P26','P27','P28'];

const DIMENSIONES = [
  ['Integración tecnológica',   ['P2','P3','P4']],
  ['Estandarización de datos',  ['P5','P6','P6.1','P7','P8','P8.1']],
  ['Seguridad de información',  ['P9','P10','P11','P12']],
  ['Automatización de procesos',['P13','P14','P15','P16']],
  ['Gobernanza TI',             ['P17','P18','P19','P20']]
];
const ITEMS_PUNTAJE = DIMENSIONES.reduce((a, d) => a.concat(d[1]), []);

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Cuestionario de interoperabilidad del SGH — UNMSM')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function encabezado_() {
  return ['Fecha y hora', 'Constancia', 'Código', 'RENIPRESS', 'IPRESS', 'Región', 'Categoría',
          'Cargo del informante', 'Años en el cargo']
    .concat(PREGUNTAS)
    .concat(ITEMS_PUNTAJE.map(p => 'Pje ' + p))
    .concat(DIMENSIONES.map(d => 'Dim: ' + d[0]))
    .concat(['Promedio general', 'Nivel', 'Respuesta repetida']);
}

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) sh = ss.insertSheet(HOJA);
  if (sh.getLastRow() === 0) {
    const h = encabezado_();
    sh.appendRow(h);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, h.length).setFontWeight('bold').setBackground('#1d3f72').setFontColor('#ffffff');
  }
  return sh;
}

const prom_ = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
const r2_ = n => n == null ? '' : Math.round(n * 100) / 100;

function nivel_(x) {
  if (x == null) return '';
  if (x < 1) return 'Inicial';
  if (x < 2) return 'Básico';
  if (x < 2.5) return 'Intermedio';
  return 'Avanzado';
}

function puntajes_(resp) {
  const val = id => {
    const v = (resp[id] && resp[id].vals) || [];
    return v.length ? Number(v[0]) : null;
  };
  const p = {};
  ITEMS_PUNTAJE.forEach(id => { p[id] = val(id); });
  // P15: promedio de P15a–P15d
  p['P15'] = prom_(['P15a','P15b','P15c','P15d'].map(val).filter(v => v != null));
  // P16: número de alertas marcadas (0 a 3)
  const v16 = (resp['P16'] && resp['P16'].vals) || [];
  p['P16'] = v16.length ? Math.min(3, v16.reduce((a, b) => a + Number(b), 0)) : null;

  const dims = DIMENSIONES.map(d => prom_(d[1].map(id => p[id]).filter(v => v != null)));
  const general = prom_(dims.filter(v => v != null));
  return { items: p, dims: dims, general: general };
}

/** Llamado desde el formulario. */
function guardarRespuesta(d) {
  if (!d || d.consentimiento !== true) throw new Error('Falta el consentimiento informado.');
  if (!/^IPRESS-(0[1-9]|[12][0-9]|30)$/.test(d.codigo || '')) throw new Error('IPRESS no válida.');
  const resp = d.resp || {};

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hoja_();
    const yaRespondio = sh.getLastRow() > 1 &&
      sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues().some(r => r[0] === d.codigo);

    const ahora = new Date();
    const constancia = 'I1-' + Utilities.formatDate(ahora, 'America/Lima', 'yyMMddHHmmss') +
                       '-' + Math.floor(Math.random() * 900 + 100);
    const pj = puntajes_(resp);
    const limpiar = s => String(s == null ? '' : s).replace(/^[=+\-@]/, "'$&").slice(0, 2000);

    const fila = [ahora, constancia, d.codigo, "'" + d.renipress, limpiar(d.nombre), limpiar(d.region),
                  limpiar(d.categoria), limpiar(d.cargo), Number(d.anios)]
      .concat(PREGUNTAS.map(id => limpiar(resp[id] ? resp[id].texto : '')))
      .concat(ITEMS_PUNTAJE.map(id => r2_(pj.items[id])))
      .concat(pj.dims.map(r2_))
      .concat([r2_(pj.general), nivel_(pj.general), yaRespondio ? 'Sí' : 'No']);

    sh.appendRow(fila);
    return { ok: true, folio: constancia };
  } finally {
    lock.releaseLock();
  }
}

/** IPRESS que ya enviaron respuesta: {código: fecha de la primera respuesta}. Lo usa el desplegable. */
function registradas() {
  const sh = hoja_();
  const out = {};
  if (sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(r => {
    if (r[2] && !out[r[2]]) out[r[2]] = r[0] instanceof Date
      ? Utilities.formatDate(r[0], 'America/Lima', 'dd/MM/yyyy') : String(r[0]);
  });
  return out;
}

/** Ejecutar una vez desde el editor para crear la pestaña y autorizar el script. */
function inicializar() {
  hoja_();
}

/**
 * Datos para la pestaña «Resultados» (dashboard). Solo devuelve el código IPRESS-xx,
 * nunca el nombre ni el RENIPRESS, ni los comentarios abiertos (P28).
 * Si una IPRESS respondió más de una vez, se usa su última respuesta.
 */
function datosDashboard() {
  const sh = hoja_();
  if (sh.getLastRow() < 2) return [];
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const col = n => h.indexOf(n);
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues();
  const dims = DIMENSIONES.map(d => col('Dim: ' + d[0]));
  const num = v => (v === '' || v == null) ? null : Number(v);
  const ultimo = {};
  filas.forEach(r => { if (r[col('Código')]) ultimo[r[col('Código')]] = r; });
  return Object.keys(ultimo).sort().map(c => {
    const r = ultimo[c];
    return {
      c: c,
      reg: String(r[col('Región')]),
      cat: String(r[col('Categoría')]),
      dims: dims.map(i => num(r[i])),
      g: num(r[col('Promedio general')]),
      niv: String(r[col('Nivel')]),
      p1: String(r[col('P1')]),
      p5: String(r[col('P5')]),
      p21: String(r[col('P21')]),
      p27: String(r[col('P27')])
    };
  });
}
