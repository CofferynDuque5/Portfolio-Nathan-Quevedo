import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { tileSrcSet } from '../../web/src/lib/tileImage';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const brands = require('../../scripts/brands.cjs');
const publicDir = path.resolve(__dirname, '../../web/public');

test('todos los logotipos del contenido base existen', () => {
  const files = [
    ...brands.PLATFORMS.map((p: { key: string }, i: number) => brands.platformData(p, i).logo),
    ...brands.LICENSES.map((l: { key: string }, i: number) => brands.licenseData(l, i).image),
    ...brands.LOGOS.map((l: { image: string }) => l.image),
    ...brands.OLD_LOGOS,
    ...brands.V1_LOGOS,
  ];
  for (const f of files) assert.ok(existsSync(path.join(publicDir, f)), `falta ${f}`);
});

test('la franja de marcas solo usa logotipos reales', () => {
  for (const l of brands.LOGOS) assert.match(l.image, /^\/brands\/tiles\/.+\.webp$/, l.name);
});

function fakePrisma(rows: Record<string, Record<string, unknown>[]>) {
  const match = (r: Record<string, unknown>, where: Record<string, unknown>) => Object.entries(where).every(([k, v]) => r[k] === v);
  const model = (name: string) => ({
    updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
      const hit = rows[name].filter((r) => match(r, where));
      hit.forEach((r) => Object.assign(r, data));
      return { count: hit.length };
    },
    findFirst: async () => [...rows[name]].sort((a, b) => (b.order as number) - (a.order as number))[0] ?? null,
    findUnique: async ({ where }: { where: Record<string, unknown> }) => rows[name].find((r) => match(r, where)) ?? null,
    findMany: async () => rows[name],
    create: async ({ data }: { data: Record<string, unknown> }) => {
      const row = { id: rows[name].length + 1, ...data };
      rows[name].push(row);
      return row;
    },
    deleteMany: async () => { rows[name] = []; },
    createMany: async ({ data }: { data: Record<string, unknown>[] }) => { rows[name].push(...data); },
  });
  return { platform: model('platform'), license: model('license'), logo: model('logo') };
}

test('todas las marcas usan su baldosa 16:9', () => {
  for (const p of brands.PLATFORMS) assert.equal(brands.platformData(p, 0).logo, `/brands/tiles/${p.key}.webp`);
  for (const l of brands.LICENSES) assert.equal(brands.licenseData(l, 0).image, `/brands/tiles/${l.key}.webp`);
});

test('en una instalación sin actualizar cambia solo lo que puse yo y añade todas las marcas nuevas', async () => {
  const rows = {
    platform: [
      { id: 1, slug: 'netflix', logo: '/brands/netflix.svg', order: 0 },
      { id: 2, slug: 'disney-plus', logo: '/uploads/mi-logo.png', order: 1 },
      { id: 3, slug: 'vix', logo: '/uploads/vix.png', order: 2 },
    ],
    license: [{ id: 1, slug: 'windows-11', image: '/brands/windows-11.svg', order: 5 }],
    logo: brands.OLD_LOGOS.map((image: string, i: number) => ({ id: i + 1, image })),
  } as Record<string, Record<string, unknown>[]>;
  const translated: string[] = [];
  await brands.applyBrandUpdates(fakePrisma(rows), { translateNew: async (c: [string, { slug: string }][]) => c.forEach(([, r]) => translated.push(r.slug)) }, () => {});

  assert.equal(rows.platform[0].logo, '/brands/tiles/netflix.webp');
  assert.equal(rows.platform[1].logo, '/uploads/mi-logo.png', 'no toca un logo cambiado en el panel');
  assert.equal(rows.license[0].image, '/brands/tiles/windows-11.webp');
  const added = ['apple-tv', 'rakuten-viki', 'tele-latino', 'flujo-tv', 'deezer', 'tidal', 'plex', 'emby'];
  assert.deepEqual(rows.platform.slice(3).map((p) => [p.slug, p.order]), added.map((s, i) => [s, i + 3]));
  assert.deepEqual(rows.license.slice(1).map((l) => l.slug), ['gemini', 'perplexity']);
  assert.deepEqual(translated, [...added, 'gemini', 'perplexity']);
  assert.equal(rows.logo.length, brands.LOGOS.length);
});

test('tras la versión 1 cambia sus logotipos y solo añade las marcas nuevas del rediseño', async () => {
  const rows = {
    platform: [
      { id: 1, slug: 'netflix', logo: '/brands/netflix.webp', order: 0 },
      { id: 2, slug: 'hbo-max', logo: '/brands/hbo-max.svg', order: 1 },
    ],
    license: [{ id: 1, slug: 'perplexity', image: '/brands/perplexity.webp', order: 0 }],
    logo: brands.V1_LOGOS.map((image: string, i: number) => ({ id: i + 1, image })),
  } as Record<string, Record<string, unknown>[]>;
  await brands.applyBrandUpdates(fakePrisma(rows), { after: 1 }, () => {});

  assert.equal(rows.platform[0].logo, '/brands/tiles/netflix.webp');
  assert.equal(rows.platform[1].logo, '/brands/tiles/hbo-max.webp');
  assert.equal(rows.license[0].image, '/brands/tiles/perplexity.webp');
  const slugs = rows.platform.map((p) => p.slug);
  assert.ok(!slugs.includes('rakuten-viki'), 'no vuelve a crear una plataforma de la versión 1 que se borró');
  assert.deepEqual(slugs.slice(2), ['apple-tv', 'deezer', 'tidal', 'plex', 'emby']);
  assert.deepEqual(rows.license.slice(1).map((l) => l.slug), ['gemini']);
  assert.ok(rows.logo.every((l) => String(l.image).startsWith('/brands/tiles/')));
});

test('cada marca del contenido base tiene una sección válida del catálogo', () => {
  for (const item of [...brands.PLATFORMS, ...brands.LICENSES]) {
    assert.ok(brands.SECTIONS.includes(item.section), `${item.key}: ${item.section}`);
  }
  for (const key of ['dazn', 'universal-plus', 'xbox-game-pass', 'ps-plus', 'duolingo']) {
    assert.ok(brands.PLATFORMS.some((p: { key: string }) => p.key === key), key);
  }
});

test('el catálogo por secciones respeta lo editado en el panel', async () => {
  const rows = {
    platform: [
      { id: 1, slug: 'netflix', name: 'Netflix', description: 'Suscripción premium a Netflix.', section: null, order: 0 },
      { id: 2, slug: 'dazn', name: 'DAZN', description: 'Mi texto', section: 'cine', order: 1 },
    ],
    license: [
      { id: 1, slug: 'windows-11', name: 'Windows 11 Pro', description: 'Licencia original de Windows 11 Pro.', section: null, order: 0 },
      { id: 2, slug: 'chatgpt', name: 'ChatGPT Pro de Nathan', description: 'Licencia original de ChatGPT Pro de Nathan.', section: null, order: 1 },
      { id: 3, slug: 'gemini', name: 'Gemini', description: 'Licencia original de Gemini.', section: null, order: 2 },
    ],
    logo: [],
  } as Record<string, Record<string, unknown>[]>;
  const translations = [
    { resource: 'licenses', recordId: 1, field: 'description', value: 'Genuine Windows 11 Pro license.' },
  ];
  const prisma = {
    ...fakePrisma(rows),
    contentTranslation: {
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
        const hit = translations.filter((r) => Object.entries(where).every(([k, v]) => (r as Record<string, unknown>)[k] === v));
        hit.forEach((r) => Object.assign(r, data));
        return { count: hit.length };
      },
    },
  };
  for (const m of ['platform', 'license'] as const) {
    (prisma[m] as Record<string, unknown>).update = async ({ where, data }: { where: { id: number }; data: Record<string, unknown> }) =>
      Object.assign(rows[m].find((r) => r.id === where.id)!, data);
  }
  const created: string[] = [];
  await brands.applyCatalogSections(prisma, { translateNew: async (c: [string, { slug: string }][]) => c.forEach(([, r]) => created.push(r.slug)) }, () => {});

  assert.equal(rows.platform[0].section, 'cine');
  assert.equal(rows.platform[1].section, 'cine', 'no cambia una sección elegida en el panel');
  assert.equal(rows.platform[1].description, 'Mi texto', 'no cambia una descripción editada');
  assert.equal(rows.license[0].name, 'Windows 10 / 11');
  assert.equal(rows.license[0].description, 'Activación permanente.');
  assert.equal(translations[0].value, 'Permanent activation.');
  assert.equal(rows.license[1].name, 'ChatGPT Pro de Nathan', 'no cambia un nombre editado');
  assert.equal(rows.license[2].name, 'Gemini Go + almacenamiento Google');
  assert.equal(rows.license[2].description, 'Licencia original de Gemini Go + almacenamiento Google.');
  assert.deepEqual(created, ['universal-plus', 'xbox-game-pass', 'ps-plus', 'duolingo'], 'DAZN ya existía');
});

test('TV Mágico se quita del catálogo, de sus traducciones y de los combos', async () => {
  assert.ok(!brands.PLATFORMS.some((p: { key: string }) => p.key === 'tv-magico'));
  let platforms = [{ id: 7, slug: 'tv-magico', name: 'TV Mágico' }, { id: 1, slug: 'netflix', name: 'Netflix' }];
  let translations = [{ resource: 'platforms', recordId: 7 }, { resource: 'platforms', recordId: 1 }];
  const combos = [{ id: 1, platformIds: '1,7,2' }];
  const prisma = {
    platform: {
      findMany: async ({ where }: any) => platforms.filter((p) => where.slug.in.includes(p.slug)),
      deleteMany: async ({ where }: any) => { platforms = platforms.filter((p) => !where.id.in.includes(p.id)); },
    },
    combo: {
      findMany: async () => combos,
      update: async ({ where, data }: any) => { combos.find((c) => c.id === where.id)!.platformIds = data.platformIds; },
    },
    contentTranslation: {
      deleteMany: async ({ where }: any) => { translations = translations.filter((t) => !(t.resource === where.resource && where.recordId.in.includes(t.recordId))); },
    },
  };
  assert.equal(await brands.removePlatforms(prisma, () => {}), 1);
  assert.deepEqual(platforms.map((p) => p.slug), ['netflix']);
  assert.deepEqual(translations.map((t) => t.recordId), [1]);
  assert.equal(combos[0].platformIds, '1,2');
  assert.equal(await brands.removePlatforms(prisma, () => {}), 0, 'una segunda vez no hace nada');
});

test('cada baldosa tiene su versión de 320 px para el srcset', () => {
  const dir = path.join(publicDir, 'brands/tiles');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.webp'))) {
    assert.ok(existsSync(path.join(dir, '320', f)), `falta brands/tiles/320/${f}`);
  }
});

test('srcset solo para baldosas propias, nunca para subidas ni URLs externas', () => {
  assert.deepEqual(tileSrcSet('/brands/tiles/netflix.webp', '160px'), {
    srcSet: '/brands/tiles/320/netflix.webp 320w, /brands/tiles/netflix.webp 640w',
    sizes: '160px',
  });
  assert.deepEqual(tileSrcSet('/uploads/general/x.webp', '160px'), {});
  assert.deepEqual(tileSrcSet('https://cdn.example.com/brands/tiles/x.webp', '160px'), {});
  assert.deepEqual(tileSrcSet(null, '160px'), {});
});
