/* ============================================================
   GYM Verano · /api/sync
   Guarda todos los datos en un archivo JSON privado de Vercel Blob
   (gym/datos.json). Se lee sin caché, así lo que carga un celular
   aparece enseguida en el otro.

   GET  /api/sync                         → { docs: { tabla: [registros] }, tomb: { tabla: { id: ts } } }
   PUT  /api/sync  { docs, tomb }         → mezcla por registro (gana el más nuevo, campo _u)
   Para que dos celulares no se pisen, se escribe con If-Match (etag) y se reintenta.
   ============================================================ */
const { put, get } = require('@vercel/blob');

const PATH = (process.env.GYM_PREFIX || 'gym/') + 'datos.json';
const TABLAS = ['usuarios', 'sesiones', 'comidas', 'sueno', 'carreras', 'agua', 'fotos'];

function vacio() { const d = { docs: {}, tomb: {} }; TABLAS.forEach(t => { d.docs[t] = []; d.tomb[t] = {}; }); return d; }

function normalizar(x) {
  const d = vacio();
  if (!x || typeof x !== 'object') return d;
  TABLAS.forEach(t => {
    if (x.docs && Array.isArray(x.docs[t])) d.docs[t] = x.docs[t].filter(r => r && r.id);
    if (x.tomb && x.tomb[t] && typeof x.tomb[t] === 'object') d.tomb[t] = x.tomb[t];
  });
  return d;
}

// Mezcla b dentro de a: por id gana el _u más alto; un borrado gana si es más nuevo que el registro
function mezclar(a, b) {
  const out = vacio();
  TABLAS.forEach(t => {
    const tomb = Object.assign({}, a.tomb[t]);
    Object.entries(b.tomb[t] || {}).forEach(([id, ts]) => { if (!tomb[id] || ts > tomb[id]) tomb[id] = ts; });
    const map = {};
    a.docs[t].concat(b.docs[t]).forEach(r => {
      const prev = map[r.id];
      if (!prev || (r._u || 0) >= (prev._u || 0)) map[r.id] = r;
    });
    out.docs[t] = Object.values(map).filter(r => !(tomb[r.id] && tomb[r.id] >= (r._u || 0)));
    out.tomb[t] = tomb;
  });
  return out;
}

async function leer() {
  const r = await get(PATH, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return { datos: vacio(), etag: null };
  const txt = await new Response(r.stream).text();
  let datos;
  try { datos = normalizar(JSON.parse(txt)); } catch (e) { datos = vacio(); }
  // get() devuelve el etag "débil" (W/"…"); put({ ifMatch }) necesita el fuerte
  const etag = r.blob.etag ? String(r.blob.etag).replace(/^W\//, '') : null;
  return { datos, etag };
}

async function leerBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString('utf8');
  return s ? JSON.parse(s) : {};
}

function responder(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return responder(res, 503, { error: 'Sin almacenamiento configurado' });

    if (req.method === 'GET') {
      const { datos } = await leer();
      return responder(res, 200, Object.assign({ ok: true, ts: Date.now() }, datos));
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const entrante = normalizar(await leerBody(req));
      for (let intento = 0; intento < 4; intento++) {
        const { datos, etag } = await leer();
        const merged = mezclar(datos, entrante);
        try {
          await put(PATH, JSON.stringify(merged), Object.assign({
            access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
          }, etag ? { ifMatch: etag } : {}));
          return responder(res, 200, Object.assign({ ok: true }, merged));
        } catch (e) {
          // Otro celular guardó justo antes: volver a leer y mezclar
          if (e && /precondition|412/i.test(String(e.name) + String(e.message))) { await new Promise(r => setTimeout(r, 150 + Math.random() * 300)); continue; }
          throw e;
        }
      }
      return responder(res, 409, { error: 'Muchos cambios a la vez, probá de nuevo' });
    }

    responder(res, 405, { error: 'Método no permitido' });
  } catch (e) {
    console.error(e);
    responder(res, 500, { error: String((e && e.message) || e) });
  }
};
