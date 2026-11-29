/**
 * Caché corta de las páginas públicas (HTML) delante de Next.js.
 *
 * Por qué: cada visita a una página pública la renderiza Next.js desde cero
 * (unos 40 ms de CPU). Con muchas visitas a la vez, el proceso se satura
 * (medido el 28-nov-2026: 23 páginas/s en el inicio). Las páginas públicas son
 * iguales para todos los visitantes, así que guardar el HTML unos segundos
 * multiplica la capacidad sin cambiar nada de lo que ve el visitante.
 *
 * Qué se guarda: solo GET de páginas públicas, sin "?" en la URL, sin
 * cabeceras de navegación interna de Next (RSC), respuesta 200 en HTML y sin
 * cookies. El panel (/admin), la API, /uploads y los archivos estáticos nunca.
 *
 * Duración: PAGE_CACHE_SECONDS (por defecto 10; 0 la desactiva).
 * En el despliegue de un solo proceso, cualquier cambio guardado desde el panel
 * vacía la caché al momento (ver clear()); con la API en otro proceso, los
 * cambios tardan como mucho esos segundos en verse.
 */

const SKIP = /^\/(admin|api|uploads|_next|og)(\/|$)/;
const MAX_ENTRIES = 300;

function createPageCache({ seconds = Number(process.env.PAGE_CACHE_SECONDS ?? 10), now = Date.now } = {}) {
  const ttl = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  const store = new Map();

  function cacheable(req) {
    if (!ttl || req.method !== 'GET') return false;
    const url = req.url || '';
    if (url.includes('?')) return false;
    const path = url.split('#')[0];
    if (SKIP.test(path)) return false;
    // Archivos (robots.txt, sitemap.xml, imágenes de /public): los sirve Next con su propia caché.
    if (/\.[a-z0-9]+$/i.test(path)) return false;
    const h = req.headers;
    if (h.rsc || h['next-router-prefetch'] || h['next-router-state-tree'] || h['next-action']) return false;
    if (h.authorization) return false;
    return true;
  }

  const keyOf = (req) => `${req.url}\n${req.headers['accept-encoding'] || ''}`;

  /** Responde desde la caché si puede; si no, deja que `handle` responda y guarda el resultado. */
  function serve(req, res, handle) {
    if (!cacheable(req)) return handle(req, res);
    const key = keyOf(req);
    const hit = store.get(key);
    if (hit && hit.expires > now()) {
      res.statusCode = 200;
      for (const [name, value] of Object.entries(hit.headers)) res.setHeader(name, value);
      res.setHeader('X-Page-Cache', 'HIT');
      res.end(hit.body);
      return undefined;
    }
    if (hit) store.delete(key);

    const chunks = [];
    const write = res.write;
    const end = res.end;
    const keep = (chunk, encoding) => {
      if (chunk == null || typeof chunk === 'function') return;
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
    };
    res.write = function (chunk, encoding, cb) {
      keep(chunk, encoding);
      return write.call(this, chunk, encoding, cb);
    };
    res.end = function (chunk, encoding, cb) {
      keep(chunk, encoding);
      try {
        const headers = res.getHeaders();
        const type = String(headers['content-type'] || '');
        if (res.statusCode === 200 && type.startsWith('text/html') && !headers['set-cookie']) {
          const saved = { ...headers };
          delete saved['x-page-cache'];
          if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
          store.set(key, { body: Buffer.concat(chunks), headers: saved, expires: now() + ttl });
        }
      } catch {
        /* si algo falla al guardar, la respuesta sigue igual */
      }
      return end.call(this, chunk, encoding, cb);
    };
    res.setHeader('X-Page-Cache', 'MISS');
    return handle(req, res);
  }

  return {
    serve,
    cacheable,
    clear: () => store.clear(),
    get size() {
      return store.size;
    },
  };
}

module.exports = { createPageCache };
