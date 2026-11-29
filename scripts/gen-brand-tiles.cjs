/**
 * Genera las baldosas de marca (web/public/brands/tiles/<clave>.webp, 640×360)
 * a partir de los logotipos reales de assets/brand-logos/. Cada baldosa lleva
 * el logotipo centrado sobre el color de fondo de su marca, como las apps en
 * la pantalla de inicio de un televisor. Las marcas sin logotipo real llevan
 * su nombre.
 *
 * Uso: node scripts/gen-brand-tiles.cjs [clave ...]   (necesita sharp, que viene con Next)
 * Con claves, solo genera esas baldosas.
 */
const fs = require('fs');
const path = require('path');
// sharp es dependencia de la API (server/): se busca allí.
const sharp = require(require.resolve('sharp', { paths: [require('path').join(__dirname, '../server')] }));

const SRC = path.resolve(__dirname, '../assets/brand-logos');
const OUT = path.resolve(__dirname, '../web/public/brands/tiles');
const W = 640;
const H = 360;

/**
 * file: logotipo en assets/brand-logos; icon: es solo un símbolo (se dibuja más
 * pequeño); scale: corrige a ojo los logotipos de trazo fino o con mucho aire.
 */
const TILES = {
  // Plataformas
  netflix: { file: 'netflix.svg', bg: '#000000' },
  'disney-plus': { file: 'disney-plus.svg', bg: '#0b1b4d', scale: 2.2 },
  'hbo-max': { file: 'hbo-max.svg', bg: '#f1ecff' },
  'prime-video': { file: 'prime-video.svg', bg: '#ffffff', scale: 1.3 },
  spotify: { file: 'spotify.svg', bg: '#121212' },
  youtube: { file: 'youtube.svg', bg: '#ffffff', icon: true },
  'paramount-plus': { file: 'paramount-plus.svg', bg: '#ffffff', scale: 1.7 },
  crunchyroll: { file: 'crunchyroll.svg', bg: '#ffffff' },
  vix: { file: 'vix.png', bg: '#161616' },
  'rakuten-viki': { file: 'rakuten-viki.png', bg: '#ffffff' },
  'tele-latino': { file: 'tele-latino.png', bg: '#ffffff', scale: 1.6 },
  'flujo-tv': { file: 'flujo-tv.png', bg: '#ffffff', icon: true, scale: 1.8 },
  'apple-tv': { file: 'apple-tv.svg', bg: '#f5f5f7' },
  deezer: { file: 'deezer.svg', bg: '#ffffff', scale: 1.2 },
  plex: { file: 'plex.svg', bg: '#f3f3f3' },
  tidal: { file: 'tidal.svg', bg: '#ffffff', scale: 1.4 },
  emby: { file: 'emby.png', bg: '#ffffff', scale: 1.2 },
  // Símbolos de simple-icons (CC0), en blanco sobre el color de su marca.
  dazn: { file: 'dazn.svg', bg: '#0c161c', icon: true, scale: 1.3 },
  'ps-plus': { file: 'ps-plus.svg', bg: '#003791', icon: true, scale: 1.2 },
  duolingo: { file: 'duolingo.svg', bg: '#58cc02', icon: true, scale: 1.2 },
  'xbox-game-pass': { text: 'Xbox Game Pass', bg: '#107c10' },
  'universal-plus': { text: 'Universal+', bg: '#0a1f44' },
  // Licencias
  'windows-11': { file: 'windows-11.png', bg: '#eef5ff' },
  'office-2021': { file: 'office-365.svg', bg: '#fff4ee', iconOnly: true },
  'microsoft-365': { file: 'office-365.svg', bg: '#ffffff' },
  'adobe-cc': { file: 'adobe.svg', bg: '#ffffff', icon: true },
  canva: { file: 'canva.svg', bg: '#ffffff' },
  capcut: { file: 'capcut.svg', bg: '#ffffff' },
  chatgpt: { file: 'chatgpt.svg', bg: '#ffffff', scale: 1.3 },
  'google-one': { file: 'google-one.svg', bg: '#ffffff', icon: true },
  perplexity: { file: 'perplexity.png', bg: '#13343b', icon: true },
  gemini: { file: 'gemini.svg', bg: '#ffffff', scale: 1.3 },
  onedrive: { text: 'OneDrive', bg: '#0364b8' },
  dropbox: { text: 'Dropbox', bg: '#0061ff' },
  vpn: { text: 'VPN Premium', bg: '#1d2a5c' },
  antivirus: { text: 'Antivirus Premium', bg: '#0f5132' },
};

async function logoBuffer(t) {
  let img = sharp(path.join(SRC, t.file), { density: 200, limitInputPixels: false }).trim({ threshold: 1 });
  let buf = await img.png().toBuffer();
  if (t.iconOnly) {
    // Solo el símbolo: la parte izquierda, tan ancha como alta.
    const m = await sharp(buf).metadata();
    buf = await sharp(buf).extract({ left: 0, top: 0, width: Math.min(m.width, Math.round(m.height * 0.82)), height: m.height }).png().toBuffer();
  }
  // Mismo "peso visual" para todas: se ajusta el área según la proporción
  // del logotipo, sin pasar del 70 % del ancho ni del 60 % del alto.
  const m = await sharp(buf).metadata();
  const ratio = m.width / m.height;
  const area = W * H * (t.icon || t.iconOnly ? 0.1 : 0.15) * (t.scale || 1);
  let h = Math.sqrt(area / ratio);
  let w = h * ratio;
  const k = Math.min(1, (W * 0.7) / w, (H * 0.6) / h);
  const maxW = Math.round(w * k);
  const maxH = Math.round(h * k);
  return sharp(buf).resize(maxW, maxH, { fit: 'inside' }).png().toBuffer();
}

function textSvg(text) {
  const size = text.length > 12 ? 50 : 62;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${size}" fill="#ffffff">${text}</text></svg>`
  );
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  const tiles = Object.entries(TILES).filter(([key]) => !only.length || only.includes(key));
  for (const [key, t] of tiles) {
    const input = t.text ? textSvg(t.text) : await logoBuffer(t);
    await sharp({ create: { width: W, height: H, channels: 4, background: t.bg } })
      .composite([{ input, gravity: 'center' }])
      .webp({ quality: 90 })
      .toFile(path.join(OUT, `${key}.webp`));
  }
  console.log(`✓ ${tiles.length} baldosas en ${path.relative(process.cwd(), OUT)}`);
  await require('./gen-tile-thumbs.cjs')();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
