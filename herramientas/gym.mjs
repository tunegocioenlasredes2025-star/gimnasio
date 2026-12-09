#!/usr/bin/env node
/* ============================================================
   GYM Verano · herramienta de consola
   Para cargar datos cuando Mateo o Stalla los dicen por chat
   (peso, sueño, una salida a correr) sin tocar el celular.

   Habla con la misma API que la app: https://gimnasio-theta.vercel.app/api/sync

   Ejemplos:
     node herramientas/gym.mjs ver
     node herramientas/gym.mjs peso Mateo 60.5
     node herramientas/gym.mjs peso Stalla 71 2026-12-18
     node herramientas/gym.mjs sueno Mateo 23:30 07:15
     node herramientas/gym.mjs correr Stalla 25 4.2
     node herramientas/gym.mjs meta Mateo kcal 3000

   Con otra URL:  GYM_URL=https://otra.vercel.app node herramientas/gym.mjs ver
   ============================================================ */

const BASE = (process.env.GYM_URL || 'https://gimnasio-theta.vercel.app').replace(/\/$/, '');
const API = BASE + '/api/sync';
const TABLAS = ['usuarios', 'sesiones', 'comidas', 'sueno', 'carreras', 'agua', 'fotos'];

const hoyISO = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD local
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };

function salir(msg) { console.error('\n✗ ' + msg + '\n'); process.exit(1); }

async function bajar() {
  const r = await fetch(API, { cache: 'no-store' });
  if (!r.ok) salir('No se pudo leer la nube (' + r.status + ')');
  const j = await r.json();
  const docs = {}; TABLAS.forEach(t => { docs[t] = Array.isArray(j.docs && j.docs[t]) ? j.docs[t] : []; });
  return { docs, tomb: (j.tomb || {}) };
}

async function subir(docs) {
  const paquete = { docs: {}, tomb: {} };
  TABLAS.forEach(t => { paquete.docs[t] = docs[t] || []; paquete.tomb[t] = {}; });
  const r = await fetch(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(paquete) });
  if (!r.ok) salir('No se pudo guardar en la nube (' + r.status + ')');
  return r.json();
}

function buscarAtleta(docs, nombre) {
  const n = String(nombre || '').trim().toLowerCase();
  const u = docs.usuarios.find(x => (x.nombre || '').trim().toLowerCase() === n)
         || docs.usuarios.find(x => (x.nombre || '').trim().toLowerCase().startsWith(n));
  if (!u) salir('No encontré a "' + nombre + '". Hay: ' + docs.usuarios.map(x => x.nombre).join(', '));
  return u;
}

function nuevoId(pre) { return pre + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
function horas(acost, lev) {
  const [h1, m1] = acost.split(':').map(Number), [h2, m2] = lev.split(':').map(Number);
  let d = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (d <= 0) d += 24 * 60;
  return Math.round(d / 6) / 10;
}
function validarHora(v, que) {
  if (!/^\d{1,2}:\d{2}$/.test(String(v || ''))) salir(que + ' tiene que ser una hora tipo 23:30');
  return String(v).padStart(5, '0');
}
function validarFecha(v) {
  if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) salir('La fecha va como 2026-12-18');
  return v || hoyISO();
}

/* ---------------------------------- comandos ---------------------------------- */

async function cmdVer() {
  const { docs } = await bajar();
  console.log('\n  ' + BASE + '\n');
  for (const u of docs.usuarios) {
    const ses = docs.sesiones.filter(s => s.usuarioId === u.id);
    const sue = docs.sueno.filter(s => s.usuarioId === u.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const car = docs.carreras.filter(c => c.usuarioId === u.id);
    const fot = docs.fotos.filter(f => f.usuarioId === u.id);
    const ultSue = sue[0];
    console.log(`  ${u.nombre}`);
    console.log(`    peso        ${u.pesoCorporal != null ? u.pesoCorporal + ' kg' : '—'}   altura ${u.alturaCm || '—'} cm   PIN ${u.pin ? 'sí' : 'no'}   foto ${u.avatar ? 'sí' : 'no'}`);
    console.log(`    entrenos    ${ses.length}   salidas a correr ${car.length}   fotos de progreso ${fot.length}`);
    console.log(`    anoche      ${ultSue ? ultSue.horas + ' h (' + ultSue.fecha + ')' : '—'}`);
    const h = (u.pesoHistorial || []).slice(-3).map(p => `${p.fecha}: ${p.peso}`).join('  ·  ');
    if (h) console.log(`    pesos       ${h}`);
    console.log('');
  }
}

async function cmdPeso(nombre, kg, fecha) {
  if (!nombre || !kg) salir('Uso: peso <atleta> <kg> [fecha]');
  const peso = num(kg);
  if (peso < 25 || peso > 250) salir('Ese peso no parece de una persona: ' + kg);
  const f = validarFecha(fecha);
  const { docs } = await bajar();
  const u = buscarAtleta(docs, nombre);
  const antes = u.pesoCorporal;
  u.pesoCorporal = peso;
  u.pesoHistorial = (u.pesoHistorial || []).filter(p => p.fecha !== f);
  u.pesoHistorial.push({ fecha: f, peso, altura: u.alturaCm, edad: u.edad });
  u.pesoHistorial.sort((a, b) => a.fecha.localeCompare(b.fecha));
  u._u = Date.now();
  await subir({ usuarios: [u] });
  const dif = antes ? ` (antes ${antes} kg, ${peso > antes ? '+' : ''}${Math.round((peso - antes) * 10) / 10})` : '';
  console.log(`\n✓ ${u.nombre}: ${peso} kg el ${f}${dif}\n`);
}

async function cmdSueno(nombre, acost, lev, fecha) {
  if (!nombre || !acost || !lev) salir('Uso: sueno <atleta> <me acosté> <me levanté> [fecha]');
  const a = validarHora(acost, 'La hora de acostarse'), l = validarHora(lev, 'La hora de levantarse');
  const f = validarFecha(fecha);
  const { docs } = await bajar();
  const u = buscarAtleta(docs, nombre);
  const viejo = docs.sueno.find(s => s.usuarioId === u.id && s.fecha === f);
  const reg = Object.assign({ id: nuevoId('SU'), usuarioId: u.id, fecha: f, calidad: null }, viejo || {}, {
    acostarse: a, levantarse: l, horas: horas(a, l), _u: Date.now(),
  });
  await subir({ sueno: [reg] });
  console.log(`\n✓ ${u.nombre} durmió ${reg.horas} h el ${f} (${a} → ${l})\n`);
}

async function cmdCorrer(nombre, minutos, km, fecha) {
  if (!nombre || !minutos) salir('Uso: correr <atleta> <minutos> [km] [fecha]');
  const f = validarFecha(fecha);
  const { docs } = await bajar();
  const u = buscarAtleta(docs, nombre);
  const reg = {
    id: nuevoId('CA'), usuarioId: u.id, fecha: f,
    minutos: num(minutos), km: km ? num(km) : 0, sensacion: null, seguido: false, notas: 'cargada desde la compu',
    _u: Date.now(),
  };
  await subir({ carreras: [reg] });
  console.log(`\n✓ ${u.nombre}: ${reg.minutos}' corriendo${reg.km ? ' · ' + reg.km + ' km' : ''} el ${f}\n`);
}

async function cmdMeta(nombre, clave, valor) {
  const validas = ['kcal', 'p', 'c', 'g', 'agua', 'sueno'];
  if (!nombre || !clave) salir('Uso: meta <atleta> <' + validas.join('|') + '> <valor>   (valor vacío = volver al automático)');
  if (!validas.includes(clave)) salir('La meta tiene que ser una de: ' + validas.join(', '));
  const { docs } = await bajar();
  const u = buscarAtleta(docs, nombre);
  u.metasManual = Object.assign({}, u.metasManual || {});
  if (valor === undefined || valor === '') delete u.metasManual[clave];
  else u.metasManual[clave] = num(valor);
  u._u = Date.now();
  await subir({ usuarios: [u] });
  console.log(`\n✓ ${u.nombre} · meta ${clave} = ${valor || 'automática'}\n`);
}

const AYUDA = `
GYM Verano · cargar datos desde la compu

  node herramientas/gym.mjs ver
  node herramientas/gym.mjs peso   <atleta> <kg> [fecha]
  node herramientas/gym.mjs sueno  <atleta> <hh:mm acostarse> <hh:mm levantarse> [fecha]
  node herramientas/gym.mjs correr <atleta> <minutos> [km] [fecha]
  node herramientas/gym.mjs meta   <atleta> <kcal|p|c|g|agua|sueno> [valor]

Las fechas van como 2026-12-18. Sin fecha, es hoy.
`;

const [cmd, ...args] = process.argv.slice(2);
const mapa = { ver: cmdVer, peso: cmdPeso, sueno: cmdSueno, sueño: cmdSueno, correr: cmdCorrer, meta: cmdMeta };
if (!cmd || !mapa[cmd]) { console.log(AYUDA); process.exit(cmd ? 1 : 0); }
mapa[cmd](...args).catch(e => salir(String((e && e.message) || e)));
