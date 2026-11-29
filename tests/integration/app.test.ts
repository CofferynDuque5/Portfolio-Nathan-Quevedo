/**
 * Pruebas de extremo a extremo de la API y de las páginas (sin navegador).
 * Requieren una base MySQL/MariaDB de prueba: TEST_DATABASE_URL=mysql://…/…_test
 * y la app compilada (npm run build).
 */
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, NOTIFY_EMAIL, startServer, TestServer, TEST_DB_URL } from './server';

/** Deshace el "quoted-printable" de un correo para poder buscar texto en él. */
function decodeMail(data: string): string {
  const joined = data.replace(/=\r\n/g, '');
  return Buffer.from(
    joined.replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
    'latin1'
  ).toString('utf8');
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

describe('app completa', { skip: TEST_DB_URL ? false : 'define TEST_DATABASE_URL para ejecutar estas pruebas' }, () => {
  let app: TestServer;
  let token = '';

  const api = async (path: string, init: RequestInit & { auth?: boolean } = {}) => {
    const res = await fetch(`${app.base}/api${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': UA,
        ...(init.auth ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
    const text = await res.text();
    let body: any = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, body };
  };
  const json = (data: unknown) => JSON.stringify(data);
  const page = async (path: string) => {
    const res = await fetch(`${app.base}${path}`, { redirect: 'manual', headers: { 'User-Agent': UA } });
    return { status: res.status, html: await res.text(), location: res.headers.get('location'), type: res.headers.get('content-type') };
  };

  before(async () => {
    app = await startServer();
  });
  after(async () => {
    await app?.stop();
  });

  describe('instalación', () => {
    test('una base vacía se prepara sola: tablas, contenido y traducciones', async () => {
      assert.match(app.logs(), /migración\(es\) aplicada/);
      assert.match(app.logs(), /traducciones al inglés del contenido base/);
      const health = await api('/health');
      assert.equal(health.status, 200);
    });
  });

  describe('contenido público', () => {
    test('español por defecto', async () => {
      const { status, body } = await api('/public/content');
      assert.equal(status, 200);
      assert.equal(body.settings.tagline, 'Servicios y Licencias Digitales Premium');
      assert.equal(body.services.length, 10);
      assert.equal(body.services.find((s: any) => s.slug === 'windows').title, 'Licencias Microsoft Windows');
      // Sin artículos publicados el menú no enlaza el blog.
      assert.equal(body.hasPosts, false);
      assert.match(body.contactInfo.find((c: any) => c.type === 'hours').value, /hora de Venezuela, UTC-4/);
    });

    test('con ?lang=en se sirve la traducción, también de la categoría incluida', async () => {
      const { body } = await api('/public/content?lang=en');
      assert.equal(body.settings.tagline, 'Premium Digital Services and Licenses');
      const windows = body.services.find((s: any) => s.slug === 'windows');
      assert.equal(windows.title, 'Microsoft Windows Licenses');
      assert.equal(windows.category.name, 'Licenses');
      assert.equal(body.faqs[0].question, 'Are the licenses genuine?');
      // Lo que no es texto (ni se traduce) no cambia.
      assert.equal(body.settings.whatsapp, (await api('/public/content')).body.settings.whatsapp);
    });

    test('SEO por idioma', async () => {
      const es = await api('/public/seo/servicios');
      const en = await api('/public/seo/servicios?lang=en');
      assert.equal(es.body.data.title, 'Servicios: streaming, licencias y soporte');
      assert.equal(en.body.data.title, 'Services: streaming, licenses and support');
    });
  });

  describe('formulario de contacto y métricas', () => {
    test('el formulario valida y guarda el mensaje', async () => {
      const bad = await api('/public/contact', { method: 'POST', body: json({ name: 'A', email: 'x', message: 'hola' }) });
      assert.equal(bad.status, 400);
      const ok = await api('/public/contact', {
        method: 'POST',
        body: json({ name: 'Ana Prueba', email: 'ana@example.com', subject: '<b>Precio</b>', message: 'Quiero una cotización.' }),
      });
      assert.equal(ok.status, 201);
    });

    test('cada mensaje nuevo llega por correo, listo para responder', async () => {
      const [mail] = await app.mail.waitFor(1);
      assert.ok(mail, 'no llegó ningún correo');
      assert.deepEqual(mail.to, [`<${NOTIFY_EMAIL}>`]);
      const raw = decodeMail(mail.data);
      assert.match(raw, /^Reply-To: Ana Prueba <ana@example\.com>/m);
      assert.match(raw, /^Subject: Nuevo mensaje de Ana Prueba: <b>Precio<\/b>/m);
      assert.match(raw, /Quiero una cotización\./);
      // En la versión HTML el texto del visitante va escapado.
      assert.ok(raw.includes('&lt;b&gt;Precio&lt;/b&gt;'));
      assert.ok(!raw.includes('<td style="padding:6px 0"><b>'));
      assert.match(raw, /https:\/\/example\.test\/admin\/messages/);
    });

    test('el formulario limita el tamaño de cada campo', async () => {
      const long = await api('/public/contact', {
        method: 'POST',
        body: json({ name: 'Ana', email: 'ana@example.com', message: 'x'.repeat(5001) }),
      });
      assert.equal(long.status, 400);
      assert.match(long.body.error, /demasiado largo/);
    });

    test('el formulario frena los envíos repetidos', async () => {
      const send = () =>
        api('/public/contact', {
          method: 'POST',
          body: json({ name: 'Ana', email: 'ana@example.com', message: 'Mensaje repetido.' }),
        });
      const statuses: number[] = [];
      for (let i = 0; i < 5; i++) statuses.push((await send()).status);
      assert.ok(statuses.includes(429), `se esperaba un 429, llegó ${statuses.join(',')}`);
    });

    test('las métricas descartan bots y el panel, y exigen login para leerlas', async () => {
      const event = (path: string, ua = UA) =>
        api('/public/track', {
          method: 'POST',
          headers: { 'User-Agent': ua },
          body: json({ type: 'pageview', path, visitorId: 'visitor-0001', sessionId: 'session-0001' }),
        });
      assert.equal((await event('/servicios?utm=x')).status, 204);
      assert.equal((await event('/en/services')).status, 204);
      assert.equal((await event('/servicios', 'Googlebot/2.1')).status, 204);
      assert.equal((await event('/admin')).status, 204);

      assert.equal((await api('/admin/analytics?days=7')).status, 401);
    });
  });

  describe('panel', () => {
    test('sin sesión no se puede leer ni traducir', async () => {
      assert.equal((await api('/admin/services')).status, 401);
      assert.equal((await api('/admin/translations/services/1?locale=en')).status, 401);
    });

    test('inicio de sesión del administrador', async () => {
      const { status, body } = await api('/auth/login', { method: 'POST', body: json(ADMIN) });
      assert.equal(status, 200);
      token = body.token;
      assert.ok(token);
    });

    test('el rol y el acceso se comprueban en la base de datos, no en la sesión', async () => {
      const editor = { email: 'editor@test.local', password: 'Editor-Test-1234' };
      const created = await api('/admin/users', {
        method: 'POST',
        auth: true,
        body: json({ name: 'Editor', ...editor, role: 'EDITOR' }),
      });
      assert.equal(created.status, 201);
      const userId = created.body.data.id;
      const login = await api('/auth/login', { method: 'POST', body: json(editor) });
      const asEditor = { Authorization: `Bearer ${login.body.token}` };

      assert.equal((await api('/admin/users', { headers: asEditor })).status, 403);
      await api(`/admin/users/${userId}`, { method: 'PUT', auth: true, body: json({ role: 'ADMIN' }) });
      assert.equal((await api('/admin/users', { headers: asEditor })).status, 200);
      await api(`/admin/users/${userId}`, { method: 'PUT', auth: true, body: json({ active: false }) });
      assert.equal((await api('/auth/me', { headers: asEditor })).status, 401);
      assert.equal((await api(`/admin/users/${userId}`, { method: 'DELETE', auth: true })).status, 200);
    });

    test('los datos inválidos no muestran detalles internos', async () => {
      const bad = await api('/admin/services', { method: 'POST', auth: true, body: json({ campoInventado: 1 }) });
      assert.equal(bad.status, 400);
      assert.equal(bad.body.error, 'Datos inválidos: revisa los campos enviados.');
    });

    test('el panel muestra los avisos por correo y envía un correo de prueba', async () => {
      const status = await api('/admin/notifications', { auth: true });
      assert.equal(status.status, 200);
      assert.deepEqual({ enabled: status.body.enabled, to: status.body.to }, { enabled: true, to: NOTIFY_EMAIL });
      assert.equal(status.body.pass, undefined);

      const before = app.mail.mails.length;
      const sent = await api('/admin/notifications/test', { method: 'POST', auth: true });
      assert.equal(sent.status, 200);
      const mails = await app.mail.waitFor(before + 1);
      assert.match(decodeMail(mails[before].data), /^Subject: Prueba de avisos por correo/m);
      assert.equal((await api('/admin/notifications/test', { method: 'POST' })).status, 401);
    });

    test('las métricas guardan solo visitas válidas y sin parámetros', async () => {
      const { status, body } = await api('/admin/analytics?days=7', { auth: true });
      assert.equal(status, 200);
      assert.equal(body.totals.pageviews, 2);
      const paths = body.pages.map((p: any) => p.label).sort();
      assert.deepEqual(paths, ['/en/services', '/servicios']);
    });
  });

  describe('proyectos y traducciones', () => {
    let id = 0;

    test('el panel empieza sin datos de prueba: ni proyectos de ejemplo ni redes sin perfil', async () => {
      const list = await api('/admin/projects', { auth: true });
      assert.equal(list.status, 200);
      assert.deepEqual(list.body.data, []);
      const social = (await api('/public/content')).body.socialLinks;
      assert.deepEqual(social.map((s: { url: string }) => s.url), ['https://wa.me/584225200631']);
    });

    test('un proyecto nuevo es un borrador y no se ve en el sitio', async () => {
      const created = await api('/admin/projects', {
        method: 'POST',
        auth: true,
        body: json({ title: 'Caso de prueba', summary: 'Resumen en español.', challenge: 'El reto.', tags: 'Prueba' }),
      });
      assert.equal(created.status, 201);
      assert.equal(created.body.data.slug, 'caso-de-prueba');
      assert.equal(created.body.data.status, 'DRAFT');
      id = created.body.data.id;
      assert.equal((await api('/public/projects/caso-de-prueba')).status, 404);
    });

    test('el slug no se puede repetir', async () => {
      const dup = await api('/admin/projects', { method: 'POST', auth: true, body: json({ title: 'Caso de prueba' }) });
      assert.equal(dup.status, 409);
    });

    test('al publicarlo aparece en el sitio con fecha', async () => {
      const pub = await api(`/admin/projects/${id}/publish`, { method: 'PATCH', auth: true, body: json({ published: true }) });
      assert.equal(pub.body.data.status, 'PUBLISHED');
      assert.ok(pub.body.data.publishedAt);
      const list = await api('/public/projects');
      assert.ok(list.body.data.some((p: any) => p.slug === 'caso-de-prueba'));
    });

    test('un texto con </script> no rompe los datos estructurados de la página', async () => {
      const evil = '</script><script>window.__hacked=1</script>';
      const upd = await api(`/admin/projects/${id}`, { method: 'PUT', auth: true, body: json({ seoDescription: evil }) });
      assert.equal(upd.status, 200);
      const { html } = await page('/proyectos/caso-de-prueba');
      assert.ok(!html.includes('<script>window.__hacked'));
      assert.ok(html.includes('\\u003c/script\\u003e\\u003cscript\\u003ewindow.__hacked'));
    });

    test('la traducción se guarda y el sitio en inglés la usa', async () => {
      const saved = await api(`/admin/translations/projects/${id}`, {
        method: 'PUT',
        auth: true,
        body: json({ locale: 'en', values: { title: 'Test case', summary: 'Summary in English.' } }),
      });
      assert.equal(saved.status, 200);
      assert.deepEqual(saved.body.values, { title: 'Test case', summary: 'Summary in English.' });
      assert.ok(saved.body.fields.includes('challenge'));

      const en = await api('/public/projects/caso-de-prueba?lang=en');
      assert.equal(en.body.data.title, 'Test case');
      assert.equal(en.body.data.challenge, 'El reto.'); // sin traducir: español
      const es = await api('/public/projects/caso-de-prueba');
      assert.equal(es.body.data.title, 'Caso de prueba');
    });

    test('un campo vacío borra su traducción (vuelve el español)', async () => {
      await api(`/admin/translations/projects/${id}`, {
        method: 'PUT',
        auth: true,
        body: json({ locale: 'en', values: { summary: '' } }),
      });
      const en = await api('/public/projects/caso-de-prueba?lang=en');
      assert.equal(en.body.data.summary, 'Resumen en español.');
      assert.equal(en.body.data.title, 'Test case');
    });

    test('se rechazan idiomas, campos y ajustes no traducibles', async () => {
      const put = (path: string, body: unknown) =>
        api(`/admin/translations/${path}`, { method: 'PUT', auth: true, body: json(body) });
      assert.equal((await put(`projects/${id}`, { locale: 'es', values: { title: 'x' } })).status, 400);
      assert.equal((await put(`projects/${id}`, { locale: 'en', values: { slug: 'x' } })).status, 400);
      assert.equal((await put('projects/999999', { locale: 'en', values: { title: 'x' } })).status, 404);

      const settings = await api('/admin/settings?perPage=100', { auth: true });
      const whatsapp = settings.body.data.find((s: any) => s.key === 'whatsapp');
      const aboutText = settings.body.data.find((s: any) => s.key === 'aboutText');
      assert.equal((await api(`/admin/translations/settings/${whatsapp.id}?locale=en`, { auth: true })).status, 400);
      const about = await api(`/admin/translations/settings/${aboutText.id}?locale=en`, { auth: true });
      assert.equal(about.status, 200);
      assert.match(about.body.values.value, /^Specialist in digital solutions/);
    });

    test('las páginas en inglés muestran el proyecto traducido', async () => {
      const list = await page('/en/projects');
      assert.equal(list.status, 200);
      assert.match(list.html, /Test case/);
      assert.match(list.html, /href="\/en\/projects\/caso-de-prueba"/);
      const detail = await page('/en/projects/caso-de-prueba');
      assert.equal(detail.status, 200);
      assert.match(detail.html, /<h1[^>]*>Test case<\/h1>/);
      assert.match(detail.html, /The challenge/);
    });

    test('al borrar el proyecto se borran sus traducciones', async () => {
      assert.equal((await api(`/admin/projects/${id}`, { method: 'DELETE', auth: true })).status, 200);
      // Un proyecto nuevo con el mismo id no puede heredarlas: el registro ya no existe.
      assert.equal((await api(`/admin/translations/projects/${id}?locale=en`, { auth: true })).status, 404);
      assert.equal((await page('/en/projects/caso-de-prueba')).status, 404);
    });
  });

  describe('blog', () => {
    let id = 0;
    const content = '## Primer paso\n\nTexto con **negrita** y un [enlace](javascript:alert(1)).\n\n<script>window.__blog=1</script>';

    test('un artículo nuevo es un borrador y no se ve en el sitio', async () => {
      const created = await api('/admin/posts', {
        method: 'POST',
        auth: true,
        body: json({ title: 'Cómo elegir una VPN', excerpt: 'Resumen del artículo.', content, tags: 'Seguridad, Guías' }),
      });
      assert.equal(created.status, 201);
      assert.equal(created.body.data.slug, 'como-elegir-una-vpn');
      assert.equal(created.body.data.status, 'DRAFT');
      id = created.body.data.id;
      assert.equal((await api('/public/posts/como-elegir-una-vpn')).status, 404);
      assert.equal((await api('/public/posts')).body.data.length, 0);
      assert.equal((await page('/blog/como-elegir-una-vpn')).status, 404);
    });

    test('los borradores solo se ven en el panel, con sesión', async () => {
      const drafts = await api('/admin/posts?status=DRAFT', { auth: true });
      assert.equal(drafts.body.data.length, 1);
      assert.equal((await api('/admin/posts')).status, 401);
    });

    test('con fecha futura queda programado hasta ese día', async () => {
      const future = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      const upd = await api(`/admin/posts/${id}`, { method: 'PUT', auth: true, body: json({ status: 'PUBLISHED', publishedAt: future }) });
      assert.equal(upd.status, 200);
      assert.equal((await api('/public/posts/como-elegir-una-vpn')).status, 404);
      await api(`/admin/posts/${id}`, { method: 'PUT', auth: true, body: json({ status: 'DRAFT', publishedAt: '' }) });
    });

    test('al publicarlo aparece con fecha y tiempo de lectura, sin el cuerpo en el listado', async () => {
      const pub = await api(`/admin/posts/${id}/publish`, { method: 'PATCH', auth: true, body: json({ published: true }) });
      assert.equal(pub.body.data.status, 'PUBLISHED');
      assert.ok(pub.body.data.publishedAt);
      const list = await api('/public/posts');
      assert.equal(list.body.data.length, 1);
      assert.equal(list.body.data[0].readingMinutes, 1);
      assert.equal(list.body.data[0].content, undefined);
      const one = await api('/public/posts/como-elegir-una-vpn');
      assert.equal(one.body.data.content, content);
      assert.equal((await api('/public/content')).body.hasPosts, true);
    });

    test('la página del artículo: Markdown seguro, índice, SEO y datos estructurados', async () => {
      const { status, html } = await page('/blog/como-elegir-una-vpn');
      assert.equal(status, 200);
      assert.match(html, /<h1[^>]*>Cómo elegir una VPN<\/h1>/);
      assert.match(html, /<h2[^>]*id="primer-paso"[^>]*>Primer paso<\/h2>/);
      assert.match(html, /<strong[^>]*>negrita<\/strong>/);
      assert.ok(!html.includes('href="javascript:'));
      assert.ok(!html.includes('<script>window.__blog'));
      assert.match(html, /"@type":"BlogPosting"/);
      assert.match(html, /<link rel="canonical" href="[^"]*\/blog\/como-elegir-una-vpn"/);
      assert.match(html, /hreflang="en" href="[^"]*\/en\/blog\/como-elegir-una-vpn"/i);
    });

    test('listado, filtro por etiqueta y RSS', async () => {
      const list = await page('/blog');
      assert.equal(list.status, 200);
      assert.match(list.html, /href="\/blog\/como-elegir-una-vpn"/);
      assert.match(list.html, /application\/rss\+xml/);
      const tagged = await page('/blog?etiqueta=seguridad');
      assert.match(tagged.html, /aria-current="page"[^>]*>Seguridad</);
      assert.match(tagged.html, /como-elegir-una-vpn/);
      const other = await page('/blog?etiqueta=otra');
      assert.ok(!other.html.includes('href="/blog/como-elegir-una-vpn"'));

      const rss = await page('/blog/rss.xml');
      assert.equal(rss.status, 200);
      assert.match(rss.type ?? '', /application\/rss\+xml/);
      assert.match(rss.html, /<title>Cómo elegir una VPN<\/title>/);
      assert.match(rss.html, /<category>Seguridad<\/category>/);
    });

    test('traducido al inglés en la API, la página, el RSS y el sitemap', async () => {
      const saved = await api(`/admin/translations/posts/${id}`, {
        method: 'PUT',
        auth: true,
        body: json({ locale: 'en', values: { title: 'How to choose a VPN', content: '## First step\n\nEnglish text.' } }),
      });
      assert.equal(saved.status, 200);
      assert.ok(saved.body.fields.includes('content'));

      const en = await api('/public/posts/como-elegir-una-vpn?lang=en');
      assert.equal(en.body.data.title, 'How to choose a VPN');
      assert.equal(en.body.data.excerpt, 'Resumen del artículo.'); // sin traducir: español

      const detail = await page('/en/blog/como-elegir-una-vpn');
      assert.equal(detail.status, 200);
      assert.match(detail.html, /<html[^>]*lang="en"/);
      assert.match(detail.html, /<h2[^>]*id="first-step"/);
      assert.match(detail.html, /All articles/);

      const rss = await page('/en/blog/rss.xml');
      assert.match(rss.html, /<title>How to choose a VPN<\/title>/);
      assert.match(rss.html, /<link>[^<]*\/en\/blog\/como-elegir-una-vpn<\/link>/);

      const sitemap = await page('/sitemap.xml');
      assert.match(sitemap.html, /<loc>[^<]*\/en\/blog\/como-elegir-una-vpn<\/loc>/);
    });

    test('el panel cuenta los artículos y al borrar se van sus traducciones', async () => {
      const stats = await api('/admin/stats', { auth: true });
      assert.equal(stats.body.counts.posts, 1);
      assert.equal(stats.body.counts.publishedPosts, 1);
      assert.equal((await api(`/admin/posts/${id}`, { method: 'DELETE', auth: true })).status, 200);
      assert.equal((await api(`/admin/translations/posts/${id}?locale=en`, { auth: true })).status, 404);
      assert.equal((await page('/blog/como-elegir-una-vpn')).status, 404);
    });
  });

  describe('testimonios', () => {
    let id = 0;

    test('sin testimonios la sección no aparece', async () => {
      assert.deepEqual((await api('/public/content')).body.testimonials, []);
      assert.ok(!(await page('/')).html.includes('id="testimonios"'));
    });

    test('valida las estrellas y el texto', async () => {
      const bad = await api('/admin/testimonials', { method: 'POST', auth: true, body: json({ name: 'Ana', quote: 'Hola', rating: 7 }) });
      assert.equal(bad.status, 400);
      const empty = await api('/admin/testimonials', { method: 'POST', auth: true, body: json({ name: 'Ana', quote: '  ' }) });
      assert.equal(empty.status, 400);
    });

    test('uno activo sale en la portada y en Sobre mí, en los dos idiomas', async () => {
      const created = await api('/admin/testimonials', {
        method: 'POST',
        auth: true,
        body: json({ name: 'Cliente de prueba', role: 'Cliente de streaming', quote: 'Todo funcionó a la primera.', rating: '5' }),
      });
      assert.equal(created.status, 201);
      assert.equal(created.body.data.rating, 5);
      id = created.body.data.id;

      const home = await page('/');
      assert.match(home.html, /id="testimonios"/);
      assert.match(home.html, /Todo funcionó a la primera\./);
      assert.match(home.html, /aria-label="5 de 5 estrellas"/);
      assert.match((await page('/sobre-mi')).html, /Cliente de prueba/);

      await api(`/admin/translations/testimonials/${id}`, {
        method: 'PUT',
        auth: true,
        body: json({ locale: 'en', values: { quote: 'Everything worked first time.', role: 'Streaming client' } }),
      });
      const en = await page('/en');
      assert.match(en.html, /What my clients say/);
      assert.match(en.html, /Everything worked first time\./);
      assert.match(en.html, /aria-label="5 out of 5 stars"/);
    });

    test('al desactivarlo desaparece del sitio', async () => {
      await api(`/admin/testimonials/${id}`, { method: 'PUT', auth: true, body: json({ active: false }) });
      assert.deepEqual((await api('/public/testimonials')).body.data, []);
      assert.ok(!(await page('/')).html.includes('Todo funcionó a la primera'));
      assert.equal((await api(`/admin/testimonials/${id}`, { method: 'DELETE', auth: true })).status, 200);
    });
  });

  describe('páginas del sitio', () => {
    test('español: sin prefijo, lang="es" y enlace a la versión en inglés', async () => {
      const home = await page('/');
      assert.equal(home.status, 200);
      assert.match(home.html, /<html lang="es"/);
      assert.match(home.html, /hrefLang="en" href="[^"]*\/en"/i);
      assert.match(home.html, /Servicios y Licencias Digitales Premium/);
      const services = await page('/servicios');
      assert.match(services.html, /Streaming, software y soporte, con garantía/);
    });

    test('los logotipos reales se sirven en plataformas, licencias y la franja de marcas', async () => {
      const platforms = (await api('/public/platforms')).body.data;
      const netflix = platforms.find((p: { slug: string }) => p.slug === 'netflix');
      assert.equal(netflix.logo, '/brands/tiles/netflix.webp');
      for (const slug of ['vix', 'apple-tv', 'deezer', 'tidal', 'plex', 'emby', 'dazn', 'ps-plus', 'universal-plus']) {
        assert.ok(platforms.some((p: { slug: string }) => p.slug === slug), slug);
      }
      assert.ok(!platforms.some((p: { slug: string }) => p.slug === 'tv-magico'), 'TV Mágico ya no está');
      const gemini = (await api('/public/licenses')).body.data.find((l: { slug: string }) => l.slug === 'gemini');
      assert.equal(gemini.image, '/brands/tiles/gemini.webp');
      const perplexity = (await api('/public/licenses?lang=en')).body.data.find((l: { slug: string }) => l.slug === 'perplexity');
      assert.equal(perplexity.type, 'Artificial intelligence');
      const logos = (await api('/public/logos')).body.data;
      assert.ok(logos.length > 0 && logos.every((l: { image: string }) => l.image.endsWith('.webp')));
      const img = await fetch(`${app.base}${netflix.logo}`);
      assert.equal(img.status, 200);
      assert.match(img.headers.get('content-type') ?? '', /image\/webp/);
    });

    test('el correo de contacto se ve en Contacto, con enlace y en los datos estructurados', async () => {
      const info = (await api('/public/content')).body.contactInfo;
      assert.deepEqual(info.map((c: { type: string }) => c.type), ['whatsapp', 'email', 'hours']);
      const contact = await page('/contacto');
      assert.ok(contact.html.includes('href="mailto:quevedomoralesnathan05@gmail.com"'));
      assert.ok(contact.html.includes('"email":"quevedomoralesnathan05@gmail.com"'));
      const en = (await api('/public/content?lang=en')).body.contactInfo;
      assert.equal(en.find((c: { type: string }) => c.type === 'email').label, 'Email');
    });

    test('evaluación de uso: sin enlaces vacíos y con pedido por plataforma', async () => {
      const home = await page('/');
      // Las redes del contenido base no llevan a un perfil: no se muestran.
      assert.ok(!home.html.includes('href="https://instagram.com/"'));
      // Sin proyectos ni artículos publicados, el menú no los enlaza.
      assert.ok(!/<a[^>]*href="\/blog"/.test(home.html));
      assert.ok(home.html.includes('aria-label="Pedir Netflix"'));
      assert.ok(home.html.includes('href="#contenido"'));
      // El formulario y las preguntas frecuentes viven en /contacto.
      assert.ok(!home.html.includes('id="faq"'));
      const services = await page('/servicios');
      // Plataformas y licencias se ven como un catálogo por secciones.
      for (const id of ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software']) {
        assert.ok(services.html.includes(`id="catalogo-${id}"`), id);
      }
      assert.ok(services.html.includes('Toda la pasión del deporte en HD.'));
      assert.ok(!services.html.includes('Suscripción premium a Netflix.'), 'sin descripciones genéricas');
      const en = await page('/en/services');
      assert.ok(en.html.includes('Sports and live action'));
      assert.ok(!services.html.includes('id="proceso"'));
      const contact = await page('/contacto');
      assert.ok(contact.html.includes('"@type":"FAQPage"'));
      const missing = await page('/no-existe');
      assert.equal(missing.status, 404);
      assert.ok(missing.html.includes('href="#contenido"'), 'la 404 tiene el menú del sitio');
    });

    test('la portada es corta, en primera persona y sin enlace al panel', async () => {
      const home = await page('/');
      const licenses: { name: string }[] = (await api('/public/licenses')).body.data;
      assert.ok(licenses.length > 6, 'el contenido base tiene más de 6 licencias');
      // La portada muestra todas las licencias en mosaico, cada una con su botón de pedido.
      for (const l of licenses) assert.ok(home.html.includes(l.name), `falta la licencia ${l.name}`);
      assert.ok(home.html.includes('Pedir es así de fácil'), 'bloque de cómo pedir');
      const services = await page('/servicios');
      assert.ok(services.html.includes('Configuro todo por ti, de forma remota.'));
      assert.ok(!home.html.includes('href="/admin"'), 'el pie no enlaza al panel');
      assert.ok(!home.html.includes('Hecho con Next.js'));
    });

    test('inglés: /en con rutas traducidas y lang="en"', async () => {
      const home = await page('/en');
      assert.equal(home.status, 200);
      assert.match(home.html, /<html lang="en"/);
      assert.match(home.html, /Premium Digital Services and Licenses/);
      assert.match(home.html, /property="og:locale" content="en_US"/);
      for (const [path, text] of [
        ['/en/services', 'Streaming, software and support, guaranteed'],
        ['/en/about', 'How I can help you'],
        ['/en/contact', 'What do you need activated?'],
        ['/en/projects', 'Projects that speak for themselves'],
      ]) {
        const res = await page(path);
        assert.equal(res.status, 200, path);
        assert.ok(res.html.includes(text), `${path}: falta "${text}"`);
        assert.match(res.html, /<html lang="en"/, path);
      }
    });

    test('fuera de /en no se puede forzar el inglés con la cabecera interna', async () => {
      const res = await fetch(`${app.base}/servicios`, { headers: { 'User-Agent': UA, 'x-locale': 'en' } });
      assert.match(await res.text(), /<html lang="es"/);
    });

    test('redirecciones y 404 por idioma', async () => {
      const spanishSegment = await page('/en/servicios');
      assert.equal(spanishSegment.status, 308);
      assert.match(spanishSegment.location ?? '', /\/en\/services$/);
      const adminUnderEn = await page('/en/admin');
      assert.ok([307, 308].includes(adminUnderEn.status));
      assert.match(adminUnderEn.location ?? '', /\/admin$/);
      const missing = await page('/en/no-existe');
      assert.equal(missing.status, 404);
      assert.match(missing.html, /Page not found/);
    });

    test('sitemap con cada página en los dos idiomas', async () => {
      const sitemap = await page('/sitemap.xml');
      assert.equal(sitemap.status, 200);
      assert.match(sitemap.html, /<loc>[^<]*\/en\/services<\/loc>/);
      assert.match(sitemap.html, /<loc>[^<]*\/servicios<\/loc>/);
      assert.match(sitemap.html, /hreflang="en" href="[^"]*\/en\/about"/);
    });

    test('imagen para redes en cada idioma', async () => {
      for (const lang of ['es', 'en']) {
        const og = await fetch(`${app.base}/og?lang=${lang}`);
        assert.equal(og.status, 200);
        assert.equal(og.headers.get('content-type'), 'image/png');
      }
    });
  });

  describe('catálogo: fichas, combos, buscador y panel', () => {
    test('la ficha de una app tiene duración, perfiles y el pedido dice que viene del catálogo', async () => {
      const item = await api('/public/catalog/netflix');
      assert.equal(item.status, 200);
      assert.equal(item.body.data.kind, 'platform');
      assert.ok(item.body.data.combos.length > 0, 'Netflix está en los combos de ejemplo');
      const fiche = await page('/catalogo/netflix');
      assert.equal(fiche.status, 200);
      assert.match(fiche.html, /<h1[^>]*>Netflix<\/h1>/);
      assert.ok(fiche.html.includes('3 meses'), 'duraciones por defecto');
      assert.ok(fiche.html.includes('Cuenta completa'), 'perfiles en streaming');
      assert.ok(fiche.html.includes(encodeURIComponent('Hola, vengo del catálogo de servicios.')), 'mensaje con origen');
      assert.ok(fiche.html.includes('https://nvstreaming.nvcorx.com/'), 'enlace a la tienda en streaming');
      assert.equal((await page('/catalogo/no-existe')).status, 404);
      const en = await page('/en/catalog/netflix');
      assert.equal(en.status, 200);
      assert.ok(en.html.includes(encodeURIComponent("Hi, I'm coming from your service catalog.")));
    });

    test('los combos de ejemplo tienen ficha y salen en el catálogo', async () => {
      const combos = await api('/public/combos');
      assert.equal(combos.status, 200);
      assert.ok(combos.body.data.length >= 2);
      const slug = combos.body.data[0].slug;
      const combo = await api(`/public/combos/${slug}`);
      assert.ok(combo.body.data.platforms.length >= 2);
      const fiche = await page(`/catalogo/combos/${slug}`);
      assert.equal(fiche.status, 200);
      assert.ok(fiche.html.includes(encodeURIComponent('Quiero pedir este combo')));
      const home = await page('/');
      assert.ok(home.html.includes('id="catalogo-combos"'));
      assert.ok(home.html.includes('Busca una app'), 'buscador');
    });

    test('un combo necesita dos plataformas distintas', async () => {
      const bad = await api('/admin/combos', { method: 'POST', auth: true, body: json({ name: 'Solo uno', platformIds: '1,1' }) });
      assert.equal(bad.status, 400);
    });

    test('destacar y ocultar desde el panel cambia el sitio', async () => {
      const list = await api('/admin/platforms?perPage=100', { auth: true });
      const hbo = list.body.data.find((p: { slug: string }) => p.slug === 'hbo-max');
      assert.ok(hbo);
      assert.equal((await api(`/admin/platforms/${hbo.id}/feature`, { method: 'PATCH' })).status, 401);
      assert.equal((await api(`/admin/platforms/${hbo.id}/feature`, { method: 'PATCH', auth: true })).status, 200);
      let pub = (await api('/public/platforms')).body.data;
      assert.ok(pub.find((p: { slug: string }) => p.slug === 'hbo-max').featured);
      await api(`/admin/platforms/${hbo.id}/toggle`, { method: 'PATCH', auth: true });
      pub = (await api('/public/platforms')).body.data;
      assert.ok(!pub.some((p: { slug: string }) => p.slug === 'hbo-max'), 'oculto');
      assert.equal((await page('/catalogo/hbo-max')).status, 404);
      await api(`/admin/platforms/${hbo.id}/toggle`, { method: 'PATCH', auth: true });
      await api(`/admin/platforms/${hbo.id}/feature`, { method: 'PATCH', auth: true });
    });

    test('las métricas cuentan lo pedido y lo buscado, sin datos personales', async () => {
      const ids = { visitorId: 'visitor-cat-0001', sessionId: 'session-cat-0001' };
      const send = (body: object) => api('/public/track', { method: 'POST', body: json({ ...ids, ...body }) });
      await send({ type: 'pageview', path: '/catalogo/netflix' });
      await send({ type: 'pageview', path: '/en/catalog/spotify' });
      await send({ type: 'whatsapp_click', path: '/catalogo/netflix', label: 'Netflix' });
      await send({ type: 'search_empty', path: '/', label: 'Crunchyroll' });
      await send({ type: 'search', path: '/', label: 'mi numero 8095551234' });
      const summary = (await api('/admin/analytics?days=7', { auth: true })).body;
      // Cada ficha cuenta aparte (no se agrupan todas bajo la misma).
      for (const slug of ['netflix', 'spotify']) {
        assert.ok(summary.itemViews.some((r: { label: string }) => r.label === slug), slug);
      }
      assert.ok(summary.itemOrders.some((r: { label: string }) => r.label === 'Netflix'));
      assert.ok(summary.emptySearches.some((r: { label: string }) => r.label === 'crunchyroll'));
      assert.ok(!JSON.stringify(summary.searches).includes('8095551234'));
      assert.equal(summary.hours.length, 24);
    });

    test('el pie lleva la tienda y el crédito de la desarrolladora al final', async () => {
      const home = await page('/');
      const footer = home.html.slice(home.html.lastIndexOf('<footer'));
      assert.ok(footer.includes('href="https://nvstreaming.nvcorx.com/"'));
      assert.ok(footer.includes('href="https://cofferyncode.nvcorx.com/"'));
      assert.ok(footer.indexOf('cofferyncode.nvcorx.com') > footer.indexOf('Todos los derechos reservados'));
    });
  });
  describe('seguridad (auditoría 2026-11-28)', () => {
    const upload = async (name: string, type: string, content: string) => {
      const form = new FormData();
      form.append('folder', 'general');
      form.append('files', new Blob([content], { type }), name);
      const res = await fetch(`${app.base}/api/admin/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': UA },
        body: form,
      });
      return { status: res.status, body: await res.json().catch(() => null) };
    };

    test('no se puede subir una página .html disfrazada de imagen', async () => {
      const res = await upload('ataque.html', 'image/svg+xml', '<script>alert(1)</script>');
      assert.equal(res.status, 400);
      assert.match(res.body.error, /no permitido/);
    });

    test('un archivo que no es imagen aunque se llame .png se rechaza con 400', async () => {
      const res = await upload('falsa.png', 'image/png', 'esto no es un png');
      assert.equal(res.status, 400);
      assert.match(res.body.error, /no es una imagen válida/);
    });

    test('los SVG subidos se sirven con CSP sandbox: su código no se ejecuta', async () => {
      const res = await upload('logo.svg', 'image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
      assert.equal(res.status, 201);
      const file = await fetch(`${app.base}${res.body.data[0].url}`);
      assert.equal(file.status, 200);
      assert.match(file.headers.get('content-security-policy') ?? '', /sandbox/);
      assert.match(file.headers.get('content-security-policy') ?? '', /default-src 'none'/);
      assert.equal(file.headers.get('x-content-type-options'), 'nosniff');
      // Limpieza: borra el archivo de prueba (la carpeta de subidas es la del proyecto).
      assert.equal((await api(`/admin/media/${res.body.data[0].id}`, { method: 'DELETE', auth: true })).status, 200);
    });

    test('un token firmado con otro algoritmo no abre el panel', async () => {
      const jwt = await import('jsonwebtoken');
      const forged = jwt.default.sign({ id: 1 }, 'test-secret-for-integration-tests-0123456789', { algorithm: 'HS512' });
      const res = await fetch(`${app.base}/api/admin/stats`, { headers: { Authorization: `Bearer ${forged}` } });
      assert.equal(res.status, 401);
      const none = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpZCI6MX0.';
      assert.equal((await fetch(`${app.base}/api/admin/stats`, { headers: { Authorization: `Bearer ${none}` } })).status, 401);
    });

    test('las páginas llevan CSP y Permissions-Policy', async () => {
      for (const path of ['/', '/admin/login', '/catalogo/netflix']) {
        const res = await fetch(`${app.base}${path}`, { headers: { 'User-Agent': UA } });
        const csp = res.headers.get('content-security-policy') ?? '';
        assert.match(csp, /object-src 'none'/, path);
        assert.match(csp, /frame-ancestors 'self'/, path);
        assert.match(res.headers.get('permissions-policy') ?? '', /camera=\(\)/, path);
      }
    });

    test('el optimizador de imágenes no sirve como proxy de dominios ajenos', async () => {
      const res = await fetch(`${app.base}/_next/image?url=${encodeURIComponent('https://example.com/x.png')}&w=64&q=75`);
      assert.equal(res.status, 400);
    });

    test('la sesión del panel va en una cookie httpOnly y lo que cambia datos exige la cabecera del panel', async () => {
      const login = await fetch(`${app.base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: json(ADMIN),
      });
      assert.equal(login.status, 200);
      const setCookie = login.headers.get('set-cookie') ?? '';
      assert.match(setCookie, /^nq_session=/);
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Strict/i);
      assert.match(setCookie, /Path=\/api/);
      const cookie = setCookie.split(';')[0];

      const me = await fetch(`${app.base}/api/auth/me`, { headers: { Cookie: cookie } });
      assert.equal(me.status, 200);

      // Sin la cabecera propia del panel, la cookie no basta para cambiar datos (CSRF).
      const body = json({ title: 'csrf', slug: 'csrf-prueba' });
      const forged = await fetch(`${app.base}/api/admin/faqs`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body });
      assert.equal(forged.status, 403);
      const read = await fetch(`${app.base}/api/admin/faqs`, { headers: { Cookie: cookie } });
      assert.equal(read.status, 200);

      const out = await fetch(`${app.base}/api/auth/logout`, { method: 'POST', headers: { Cookie: cookie } });
      assert.equal(out.status, 200);
      assert.match(out.headers.get('set-cookie') ?? '', /nq_session=;/);
    });

    test('el healthcheck comprueba también la base de datos', async () => {
      const res = await fetch(`${app.base}/api/health`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.status, 'ok');
      assert.equal(body.db, 'ok');
    });

    test('una ficha que no existe sigue siendo 404', async () => {
      assert.equal((await page('/catalogo/no-existe-nunca')).status, 404);
      assert.equal((await page('/catalogo/combos/no-existe-nunca')).status, 404);
    });

    test('peticiones mal formadas responden 400/404, nunca 500', async () => {
      for (const q of ['services?sortBy=nope', 'services?page=abc', 'services/abc']) {
        assert.equal((await api(`/admin/${q}`, { auth: true })).status, 400, q);
      }
      assert.equal((await api('/admin/no-existe', { auth: true })).status, 404);
      const bad = await fetch(`${app.base}/api/public/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{roto' });
      assert.equal(bad.status, 400);
      const inj = await api('/auth/login', { method: 'POST', body: json({ email: ["' OR 1=1 --"], password: { $gt: '' } }) });
      assert.equal(inj.status, 400);
    });
  });
});
