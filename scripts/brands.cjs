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
  { name: 'Netflix', key: 'netflix', v1: 'netflix.webp' },
  { name: 'Disney+', key: 'disney-plus', v1: 'disney-plus.webp' },
  { name: 'HBO Max', key: 'hbo-max' },
  { name: 'Prime Video', key: 'prime-video', v1: 'prime-video.webp' },
  { name: 'Apple TV', key: 'apple-tv', since: 2 },
  { name: 'Spotify', key: 'spotify' },
  { name: 'YouTube Premium', key: 'youtube' },
  { name: 'Paramount+', key: 'paramount-plus' },
  { name: 'Crunchyroll', key: 'crunchyroll' },
  { name: 'ViX Premium', key: 'vix', since: 1, v1: 'vix.webp' },
  { name: 'Rakuten Viki', key: 'rakuten-viki', since: 1, v1: 'rakuten-viki.webp' },
  { name: 'Tele Latino', key: 'tele-latino', since: 1, v1: 'tele-latino.webp' },
  { name: 'Flujo TV', key: 'flujo-tv', since: 1, v1: 'flujo-tv.webp' },
  { name: 'TV Mágico', key: 'tv-magico', since: 2 },
  { name: 'Deezer', key: 'deezer', since: 2 },
  { name: 'Tidal', key: 'tidal', since: 2 },
  { name: 'Plex', key: 'plex', since: 2 },
  { name: 'Emby', key: 'emby', since: 2 },
];

const LICENSES = [
  { name: 'Windows 11 Pro', type: 'Sistema Operativo', key: 'windows-11', v1: 'windows-11.webp' },
  { name: 'Microsoft Office 2021', type: 'Ofimática', key: 'office-2021' },
  { name: 'Microsoft 365', type: 'Suscripción', key: 'microsoft-365', v1: 'microsoft-365.webp' },
  { name: 'Adobe Creative Cloud', type: 'Diseño', key: 'adobe-cc' },
  { name: 'Canva Pro', type: 'Diseño', key: 'canva' },
  { name: 'CapCut Pro', type: 'Edición de video', key: 'capcut' },
  { name: 'ChatGPT Plus', type: 'Inteligencia Artificial', key: 'chatgpt' },
  { name: 'Gemini', type: 'Inteligencia Artificial', key: 'gemini', since: 2 },
  { name: 'Google One', type: 'Almacenamiento', key: 'google-one' },
  { name: 'OneDrive', type: 'Almacenamiento', key: 'onedrive' },
  { name: 'Dropbox', type: 'Almacenamiento', key: 'dropbox' },
  { name: 'VPN Premium', type: 'Seguridad', key: 'vpn' },
  { name: 'Antivirus Premium', type: 'Seguridad', key: 'antivirus' },
  { name: 'Perplexity Pro', type: 'Inteligencia Artificial', key: 'perplexity', since: 1, v1: 'perplexity.webp' },
];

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

const platformData = (p, order) => ({
  name: p.name,
  slug: p.key,
  description: `Suscripción premium a ${p.name}.`,
  logo: tile(p.key),
  order,
  active: true,
});
const licenseData = (l, order) => ({
  name: l.name,
  slug: l.key,
  type: l.type,
  description: `Licencia original de ${l.name}.`,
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
    for (const item of list.filter((x) => x.since > after)) {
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

module.exports = { PLATFORMS, LICENSES, LOGOS, OLD_LOGOS, V1_LOGOS, platformData, licenseData, applyBrandUpdates };
