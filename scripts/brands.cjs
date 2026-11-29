/**
 * Plataformas, licencias y franja de marcas del contenido base, con los
 * logotipos reales que envió Nathan. Cada marca se muestra como una baldosa
 * 16:9 (web/public/brands/tiles/<clave>.webp, ver gen-brand-tiles.cjs).
 *
 * setup-db.cjs las usa para las instalaciones nuevas. En las que ya existen,
 * applyBrandUpdates() se ejecuta una sola vez por versión: cambia el logotipo
 * de cada marca por su baldosa (solo si sigue siendo uno que puse yo, no uno
 * subido en el panel), añade las plataformas y licencias nuevas que falten y
 * renueva la franja de marcas si sigue siendo una de las mías.
 *
 * since: versión en la que se añadió la marca (1 = 2026-09-29, 2 = rediseño).
 * v1: logotipo real de la versión 1, que ahora también se sustituye.
 */

const PLATFORMS = [
  { name: 'Netflix', key: 'netflix', section: 'cine', v1: 'netflix.webp' },
  { name: 'Disney+', key: 'disney-plus', section: 'cine', v1: 'disney-plus.webp' },
  { name: 'HBO Max', key: 'hbo-max', section: 'cine' },
  { name: 'Prime Video', key: 'prime-video', section: 'cine', v1: 'prime-video.webp' },
  { name: 'Apple TV', key: 'apple-tv', section: 'cine', since: 2 },
  { name: 'Spotify', key: 'spotify', section: 'musica' },
  { name: 'YouTube Premium', key: 'youtube', section: 'musica' },
  { name: 'Paramount+', key: 'paramount-plus', section: 'cine' },
  { name: 'Crunchyroll', key: 'crunchyroll', section: 'cine' },
  { name: 'ViX Premium', key: 'vix', section: 'cine', since: 1, v1: 'vix.webp' },
  { name: 'Rakuten Viki', key: 'rakuten-viki', section: 'cine', since: 1, v1: 'rakuten-viki.webp' },
  { name: 'Tele Latino', key: 'tele-latino', section: 'deportes', since: 1, v1: 'tele-latino.webp' },
  { name: 'Flujo TV', key: 'flujo-tv', section: 'deportes', since: 1, v1: 'flujo-tv.webp' },
  { name: 'Deezer', key: 'deezer', section: 'musica', since: 2 },
  { name: 'Tidal', key: 'tidal', section: 'musica', since: 2 },
  { name: 'Plex', key: 'plex', section: 'cine', since: 2 },
  { name: 'Emby', key: 'emby', section: 'cine', since: 2 },
  { name: 'Universal+', key: 'universal-plus', section: 'cine', since: 3 },
  { name: 'DAZN', key: 'dazn', section: 'deportes', since: 3 },
  { name: 'Xbox Game Pass', key: 'xbox-game-pass', section: 'gaming', since: 3 },
  { name: 'PS Plus', key: 'ps-plus', section: 'gaming', since: 3 },
  { name: 'Duolingo Plus', key: 'duolingo', section: 'gaming', since: 3 },
];

const LICENSES = [
  { name: 'Windows 10 / 11', type: 'Sistema Operativo', key: 'windows-11', section: 'software', v1: 'windows-11.webp', was: 'Windows 11 Pro' },
  { name: 'Microsoft Office 2021', type: 'Ofimática', key: 'office-2021', section: 'software' },
  { name: 'Office 365', type: 'Suscripción', key: 'microsoft-365', section: 'software', v1: 'microsoft-365.webp', was: 'Microsoft 365' },
  { name: 'Adobe Creative Cloud', type: 'Diseño', key: 'adobe-cc', section: 'ia' },
  { name: 'Canva Pro', type: 'Diseño', key: 'canva', section: 'ia' },
  { name: 'CapCut Pro', type: 'Edición de video', key: 'capcut', section: 'ia' },
  { name: 'ChatGPT Go', type: 'Inteligencia Artificial', key: 'chatgpt', section: 'ia', was: 'ChatGPT Plus' },
  { name: 'Gemini Go + almacenamiento Google', type: 'Inteligencia Artificial', key: 'gemini', section: 'ia', since: 2, was: 'Gemini' },
  { name: 'Google One', type: 'Almacenamiento', key: 'google-one', section: 'ia' },
  { name: 'OneDrive', type: 'Almacenamiento', key: 'onedrive', section: 'ia' },
  { name: 'Dropbox', type: 'Almacenamiento', key: 'dropbox', section: 'ia' },
  { name: 'VPN Premium', type: 'Seguridad', key: 'vpn', section: 'ia' },
  { name: 'Antivirus Premium', type: 'Seguridad', key: 'antivirus', section: 'software' },
  { name: 'Perplexity Pro', type: 'Inteligencia Artificial', key: 'perplexity', section: 'ia', since: 1, v1: 'perplexity.webp' },
];

/** Plataformas que quitó del catálogo (2026-11-10: TV Mágico). */
const REMOVED_PLATFORMS = ['tv-magico'];

/**
 * Borra una sola vez las plataformas retiradas en instalaciones que ya las
 * tenían, con sus traducciones, y las saca de los combos.
 */
async function removePlatforms(prisma, log = console.log) {
  const gone = await prisma.platform.findMany({ where: { slug: { in: REMOVED_PLATFORMS } }, select: { id: true, name: true } });
  if (!gone.length) return 0;
  const ids = gone.map((p) => p.id);
  for (const combo of await prisma.combo.findMany({ select: { id: true, platformIds: true } })) {
    const kept = String(combo.platformIds || '').split(',').filter((v) => v && !ids.includes(Number(v)));
    if (kept.join(',') !== combo.platformIds) await prisma.combo.update({ where: { id: combo.id }, data: { platformIds: kept.join(',') } });
  }
  await prisma.contentTranslation.deleteMany({ where: { resource: 'platforms', recordId: { in: ids } } });
  await prisma.platform.deleteMany({ where: { id: { in: ids } } });
  log(`   ✓ Quitado del catálogo: ${gone.map((p) => p.name).join(', ')}.`);
  return gone.length;
}

/** Secciones del catálogo, en el orden en que se muestran (la web tiene sus títulos). */
const SECTIONS = ['cine', 'deportes', 'musica', 'ia', 'gaming', 'software'];

/**
 * Descripciones que dio Nathan para algunas marcas, [español, inglés]. Las
 * demás llevan la genérica ("Suscripción premium a X.").
 */
const DESCRIPTIONS = {
  dazn: ['Toda la pasión del deporte en HD.', 'All the passion of sport in HD.'],
  'flujo-tv': [
    'Todo en uno: eventos deportivos en directo, canales en vivo, streaming, películas y series completas.',
    'All in one: live sports events, live channels, streaming, movies and full series.',
  ],
  'tele-latino': [
    'Todo en uno: eventos deportivos en directo, canales en vivo, streaming, películas y series completas.',
    'All in one: live sports events, live channels, streaming, movies and full series.',
  ],
  spotify: ['Spotify Premium, sin anuncios.', 'Spotify Premium, ad-free.'],
  deezer: ['Deezer Premium, sin anuncios.', 'Deezer Premium, ad-free.'],
  tidal: ['Audio Hi-Fi, sin anuncios.', 'Hi-Fi audio, ad-free.'],
  youtube: ['YouTube sin anuncios.', 'YouTube without ads.'],
  'windows-11': ['Activación permanente.', 'Permanent activation.'],
  'microsoft-365': ['Cuentas y licencias.', 'Accounts and licenses.'],
};

const tile = (key) => `/brands/tiles/${key}.webp`;

/** Franja de marcas: las baldosas de las marcas con logotipo real. */
const LOGO_KEYS = [
  ['Netflix', 'netflix'], ['Disney+', 'disney-plus'], ['HBO Max', 'hbo-max'], ['Prime Video', 'prime-video'],
  ['Apple TV', 'apple-tv'], ['Spotify', 'spotify'], ['YouTube', 'youtube'], ['Paramount+', 'paramount-plus'],
  ['Crunchyroll', 'crunchyroll'], ['ViX', 'vix'], ['Windows 11', 'windows-11'], ['Microsoft 365', 'microsoft-365'],
  ['Adobe', 'adobe-cc'], ['Canva', 'canva'], ['CapCut', 'capcut'], ['ChatGPT', 'chatgpt'], ['Gemini', 'gemini'],
  ['Perplexity', 'perplexity'],
];
const LOGOS = LOGO_KEYS.map(([name, key]) => ({ name, image: tile(key) }));

/** Franja de marcas de las primeras versiones (baldosas provisionales). */
const OLD_LOGOS = ['windows-11', 'adobe-cc', 'netflix', 'canva', 'spotify', 'dropbox'].map((k) => `/brands/${k}.svg`);
/** Franja de marcas de la versión 1 (logotipos reales sueltos). */
const V1_LOGOS = [
  'windows-11-wordmark', 'office-365-wordmark', 'netflix', 'disney-plus', 'prime-video', 'vix',
  'rakuten-viki', 'tele-latino', 'flujo-tv', 'perplexity',
].map((k) => `/brands/${k}.webp`);

/** Logotipos que puse yo en versiones anteriores (se pueden sustituir). */
const previous = (item) => [`/brands/${item.key}.svg`, ...(item.v1 ? [`/brands/${item.v1}`] : [])];

/** Descripción genérica de una marca según su nombre, [español, inglés]. */
const platformDescription = (name) => [`Suscripción premium a ${name}.`, `Premium ${name} subscription.`];
const licenseDescription = (name) => [`Licencia original de ${name}.`, `Genuine ${name} license.`];
/** Descripción de base de una plataforma o licencia, [español, inglés]. */
const baseDescription = (resource, record) =>
  DESCRIPTIONS[record.slug] || (resource === 'platforms' ? platformDescription : licenseDescription)(record.name);

const platformData = (p, order) => ({
  name: p.name,
  slug: p.key,
  section: p.section,
  description: (DESCRIPTIONS[p.key] || platformDescription(p.name))[0],
  logo: tile(p.key),
  order,
  active: true,
});
const licenseData = (l, order) => ({
  name: l.name,
  slug: l.key,
  type: l.type,
  section: l.section,
  description: (DESCRIPTIONS[l.key] || licenseDescription(l.name))[0],
  image: tile(l.key),
  order,
  active: true,
});

/**
 * after: última versión ya aplicada en esta instalación (0 = ninguna). Solo se
 * añaden las marcas posteriores, para no volver a crear una que borraste.
 */
async function applyBrandUpdates(prisma, { translateNew, after = 0 } = {}, log = console.log) {
  let changed = 0;
  // 1) Logotipo de una versión anterior -> baldosa, solo si no lo cambiaste.
  for (const p of PLATFORMS) {
    for (const logo of previous(p)) {
      const r = await prisma.platform.updateMany({ where: { slug: p.key, logo }, data: { logo: tile(p.key) } });
      changed += r.count;
    }
  }
  for (const l of LICENSES) {
    for (const image of previous(l)) {
      const r = await prisma.license.updateMany({ where: { slug: l.key, image }, data: { image: tile(l.key) } });
      changed += r.count;
    }
  }
  // 2) Plataformas y licencias nuevas, al final de la lista, si faltan.
  const created = [];
  for (const [model, resource, list, data] of [
    [prisma.platform, 'platforms', PLATFORMS, platformData],
    [prisma.license, 'licenses', LICENSES, licenseData],
  ]) {
    const last = await model.findFirst({ orderBy: { order: 'desc' }, select: { order: true } });
    let order = (last?.order ?? -1) + 1;
    for (const item of list.filter((x) => x.since > after && x.since <= 2)) {
      if (await model.findUnique({ where: { slug: item.key } })) continue;
      created.push([resource, await model.create({ data: data(item, order++) })]);
    }
  }
  changed += created.length;
  if (translateNew && created.length) await translateNew(created);
  // 3) Franja de marcas: se renueva solo si sigue siendo una de las mías.
  const logos = await prisma.logo.findMany({ select: { image: true } });
  const mine = [...OLD_LOGOS, ...V1_LOGOS];
  if (logos.length && logos.every((l) => mine.includes(l.image))) {
    await prisma.logo.deleteMany();
    await prisma.logo.createMany({ data: LOGOS.map((l, i) => ({ ...l, order: i, active: true })) });
    changed += LOGOS.length;
  }
  if (changed) log(`   ✓ ${changed} cambios de logotipos, plataformas y licencias`);
}

/**
 * Catálogo por secciones (2026-11-10), una sola vez en instalaciones que ya
 * existían: pone cada plataforma y licencia en su sección (solo si no tiene),
 * cambia nombres y descripciones que siguen siendo los míos por los que dio
 * Nathan (también su traducción al inglés) y añade las marcas nuevas que
 * falten. Lo que editaste en el panel no se toca.
 */
async function applyCatalogSections(prisma, { translateNew } = {}, log = console.log) {
  let changed = 0;
  for (const [model, resource, list] of [
    [prisma.platform, 'platforms', PLATFORMS],
    [prisma.license, 'licenses', LICENSES],
  ]) {
    for (const item of list) {
      const rec = await model.findUnique({ where: { slug: item.key } });
      if (!rec) continue;
      const data = {};
      if (!rec.section) data.section = item.section;
      // Nombre: solo si sigue siendo el que puse yo.
      const oldName = item.was && rec.name === item.was ? item.was : null;
      if (oldName) data.name = item.name;
      // Descripción: solo si sigue siendo la genérica del nombre anterior.
      const generic = (resource === 'platforms' ? platformDescription : licenseDescription)(oldName || rec.name);
      const next = DESCRIPTIONS[item.key] || (oldName ? baseDescription(resource, { slug: item.key, name: item.name }) : null);
      if (next && rec.description === generic[0] && next[0] !== generic[0]) {
        data.description = next[0];
        await prisma.contentTranslation.updateMany({
          where: { resource, recordId: rec.id, field: 'description', value: generic[1] },
          data: { value: next[1] },
        });
      }
      if (Object.keys(data).length) {
        await model.update({ where: { id: rec.id }, data });
        changed++;
      }
    }
  }
  // Marcas nuevas de esta versión, al final de la lista, si faltan.
  const created = [];
  for (const [model, resource, list, data] of [
    [prisma.platform, 'platforms', PLATFORMS, platformData],
    [prisma.license, 'licenses', LICENSES, licenseData],
  ]) {
    const last = await model.findFirst({ orderBy: { order: 'desc' }, select: { order: true } });
    let order = (last?.order ?? -1) + 1;
    for (const item of list.filter((x) => x.since === 3)) {
      if (await model.findUnique({ where: { slug: item.key } })) continue;
      created.push([resource, await model.create({ data: data(item, order++) })]);
    }
  }
  changed += created.length;
  if (translateNew && created.length) await translateNew(created);
  if (changed) log(`   ✓ ${changed} cambios del catálogo por secciones`);
}

module.exports = {
  PLATFORMS,
  LICENSES,
  SECTIONS,
  DESCRIPTIONS,
  LOGOS,
  OLD_LOGOS,
  V1_LOGOS,
  platformData,
  licenseData,
  baseDescription,
  applyBrandUpdates,
  applyCatalogSections,
  REMOVED_PLATFORMS,
  removePlatforms,
};
