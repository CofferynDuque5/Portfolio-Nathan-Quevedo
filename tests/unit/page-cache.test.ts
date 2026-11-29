import { test } from 'node:test';
import assert from 'node:assert/strict';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createPageCache } = require('../../scripts/page-cache.cjs');

/** Respuesta mínima compatible con lo que usa la caché. */
function fakeRes() {
  const headers: Record<string, unknown> = {};
  const res = {
    statusCode: 200,
    body: '',
    setHeader: (k: string, v: unknown) => { headers[k.toLowerCase()] = v; },
    getHeaders: () => ({ ...headers }),
    header: (k: string) => headers[k.toLowerCase()],
    write(chunk: string) { res.body += chunk; return true; },
    end(chunk?: string) { if (chunk) res.body += chunk; },
  };
  return res;
}
const req = (url: string, headers: Record<string, string> = {}) => ({ method: 'GET', url, headers });

function page(html: string, extra: Record<string, string> = {}) {
  let renders = 0;
  const handle = (_req: unknown, res: ReturnType<typeof fakeRes>) => {
    renders++;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
    res.write(html.slice(0, 3));
    res.end(html.slice(3));
  };
  return { handle, renders: () => renders };
}

test('la segunda visita a una página pública sale de la caché, igual que la primera', () => {
  let t = 0;
  const cache = createPageCache({ seconds: 10, now: () => t });
  const p = page('<html>hola</html>', { 'Content-Security-Policy': "default-src 'self'" });
  const a = fakeRes();
  cache.serve(req('/servicios'), a, p.handle);
  const b = fakeRes();
  cache.serve(req('/servicios'), b, p.handle);
  assert.equal(p.renders(), 1);
  assert.equal(b.body, '<html>hola</html>');
  assert.equal(b.header('x-page-cache'), 'HIT');
  assert.equal(b.header('content-security-policy'), "default-src 'self'");
  t = 10_001;
  cache.serve(req('/servicios'), fakeRes(), p.handle);
  assert.equal(p.renders(), 2, 'caducada, se vuelve a renderizar');
});

test('nunca guarda el panel, la API, URLs con parámetros ni navegación interna de Next', () => {
  const cache = createPageCache({ seconds: 10 });
  for (const r of [
    req('/admin'), req('/admin/catalogo'), req('/api/public/content'), req('/uploads/a.png'),
    req('/servicios?q=x'), req('/robots.txt'), req('/servicios', { rsc: '1' }),
    { method: 'POST', url: '/contacto', headers: {} },
  ]) assert.equal(cache.cacheable(r), false, `${r.method} ${r.url}`);
  assert.equal(cache.cacheable(req('/')), true);
  assert.equal(cache.cacheable(req('/en/services')), true);
});

test('no guarda errores ni respuestas con cookies; clear() la vacía', () => {
  const cache = createPageCache({ seconds: 10 });
  const withCookie = page('<html>x</html>', { 'Set-Cookie': 'a=1' });
  cache.serve(req('/a'), fakeRes(), withCookie.handle);
  cache.serve(req('/a'), fakeRes(), withCookie.handle);
  assert.equal(withCookie.renders(), 2);

  const notFound = (_r: unknown, res: ReturnType<typeof fakeRes>) => { res.statusCode = 404; res.setHeader('Content-Type', 'text/html'); res.end('no'); };
  cache.serve(req('/b'), fakeRes(), notFound);
  assert.equal(cache.size, 0);

  const ok = page('<html>ok</html>');
  cache.serve(req('/c'), fakeRes(), ok.handle);
  assert.equal(cache.size, 1);
  cache.clear();
  cache.serve(req('/c'), fakeRes(), ok.handle);
  assert.equal(ok.renders(), 2);
});

test('con 0 segundos la caché está apagada', () => {
  const cache = createPageCache({ seconds: 0 });
  assert.equal(cache.cacheable(req('/')), false);
});
