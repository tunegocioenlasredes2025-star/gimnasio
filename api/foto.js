/* ============================================================
   GYM Verano · /api/foto
   Guarda las fotos de progreso en Vercel Blob PRIVADO
   (gym/fotos/<id>.jpg). La app sólo guarda la ficha y una
   miniatura chica en datos.json; la foto grande vive acá.

   PUT  /api/foto?id=FT123   body = la imagen (image/jpeg)
   GET  /api/foto?id=FT123   → la imagen
   DELETE /api/foto?id=FT123 → la borra
   ============================================================ */
const { put, get, del } = require('@vercel/blob');

const PREFIJO = (process.env.GYM_PREFIX || 'gym/') + 'fotos/';
const MAX = 3 * 1024 * 1024; // 3 MB por foto (la app las manda ~200 KB)

function rutaDe(id) {
  const limpio = String(id || '').replace(/[^A-Za-z0-9_-]/g, '');
  return limpio ? PREFIJO + limpio + '.jpg' : null;
}

function error(res, code, msg) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error: msg }));
}

async function cuerpo(req) {
  const trozos = [];
  let total = 0;
  for await (const c of req) {
    total += c.length;
    if (total > MAX) throw new Error('La foto es muy grande');
    trozos.push(c);
  }
  return Buffer.concat(trozos);
}

module.exports = async function handler(req, res) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return error(res, 503, 'Sin almacenamiento configurado');
    const url = new URL(req.url, 'http://x');
    const ruta = rutaDe(url.searchParams.get('id'));
    if (!ruta) return error(res, 400, 'Falta el id de la foto');

    if (req.method === 'GET') {
      const r = await get(ruta, { access: 'private' });
      if (!r || r.statusCode !== 200 || !r.stream) return error(res, 404, 'Foto no encontrada');
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/jpeg');
      // El id no se reusa nunca, así que el celular la puede guardar para siempre
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
      return res.end(buf);
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const bytes = await cuerpo(req);
      if (!bytes.length) return error(res, 400, 'Vino vacía');
      await put(ruta, bytes, {
        access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'image/jpeg',
      });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      return res.end(JSON.stringify({ ok: true, bytes: bytes.length }));
    }

    if (req.method === 'DELETE') {
      try { await del(ruta, { access: 'private' }); } catch (e) {}
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ ok: true }));
    }

    return error(res, 405, 'Método no permitido');
  } catch (e) {
    console.error(e);
    return error(res, 500, String((e && e.message) || e));
  }
};
