const fs = require('fs');
const path = require('path');

const OUT = path.resolve(__dirname, '../web/public/services');
fs.mkdirSync(OUT, { recursive: true });

// Símbolos tipo "line icon" (blanco, trazo), estética coherente con Lucide.
// Coordenadas pensadas para un área centrada de ~180x180.
const S = {
  play: `<path d="M -28 -34 L 34 0 L -28 34 Z" fill="#fff"/>`,
  monitor: `<rect x="-46" y="-38" width="92" height="60" rx="8" fill="none" stroke="#fff" stroke-width="7"/><path d="M -14 22 v 14 M 14 22 v 14 M -26 40 h 52" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  key: `<circle cx="-22" cy="22" r="20" fill="none" stroke="#fff" stroke-width="7"/><path d="M -8 8 L 42 -42 M 26 -26 l 12 12 M 12 -12 l 12 12" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  windows: `<g fill="#fff"><rect x="-40" y="-40" width="34" height="34" rx="4"/><rect x="6" y="-40" width="34" height="34" rx="4"/><rect x="-40" y="6" width="34" height="34" rx="4"/><rect x="6" y="6" width="34" height="34" rx="4"/></g>`,
  document: `<path d="M -32 -44 h 44 l 22 22 v 66 a 4 4 0 0 1 -4 4 h -62 a 4 4 0 0 1 -4 -4 v -84 a 4 4 0 0 1 4 -4 Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M 12 -44 v 22 h 22 M -18 8 h 36 M -18 26 h 36" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  sparkle: `<path d="M 0 -46 C 6 -14 14 -6 46 0 C 14 6 6 14 0 46 C -6 14 -14 6 -46 0 C -14 -6 -6 -14 0 -46 Z" fill="#fff"/>`,
  shield: `<path d="M 0 -46 L 40 -30 V 6 C 40 30 22 44 0 50 C -22 44 -40 30 -40 6 V -30 Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M -16 2 l 12 12 l 22 -26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  cloud: `<path d="M -34 24 a 26 26 0 0 1 4 -51 a 30 30 0 0 1 56 8 a 22 22 0 0 1 -6 43 Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`,
  briefcase: `<rect x="-46" y="-16" width="92" height="60" rx="8" fill="none" stroke="#fff" stroke-width="7"/><path d="M -20 -16 v -12 a 6 6 0 0 1 6 -6 h 28 a 6 6 0 0 1 6 6 v 12 M -46 12 h 92" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  headset: `<path d="M -40 12 v -6 a 40 40 0 0 1 80 0 v 6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><rect x="-48" y="10" width="20" height="34" rx="8" fill="#fff"/><rect x="28" y="10" width="20" height="34" rx="8" fill="#fff"/>`,
};

/**
 * slug -> logotipos (baldosas de web/public/brands/tiles) o un símbolo.
 * Fondo azul noche de "pantalla", como el resto del sitio; el marco amarillo
 * de selección rodea la primera baldosa.
 */
const SERVICES = {
  'streaming-premium':    { tiles: ['netflix', 'disney-plus', 'hbo-max', 'prime-video'] },
  'instalacion-remota':   { sym: 'monitor' },
  'licencias-software':   { tiles: ['windows-11', 'microsoft-365', 'adobe-cc', 'canva'] },
  'windows':              { tiles: ['windows-11'] },
  'office-365':           { tiles: ['microsoft-365'] },
  'suscripciones':        { tiles: ['spotify', 'youtube', 'chatgpt', 'capcut'] },
  'seguridad-digital':    { sym: 'shield' },
  'nube':                 { tiles: ['google-one', 'onedrive', 'dropbox'] },
  'software-profesional': { tiles: ['adobe-cc', 'canva', 'capcut'] },
  'soporte-tecnico':      { sym: 'headset' },
};

const W = 800;
const H = 500;
const INK = '#0d1333';
const SIGNAL = '#ffc83d';
const TILES = path.resolve(__dirname, '../web/public/brands/tiles');

/** Baldosa incrustada (las imágenes externas no cargan dentro de un <img> SVG). */
function tileImage(key, x, y, w, focus) {
  const h = Math.round((w * 9) / 16);
  const data = fs.readFileSync(path.join(TILES, `${key}.webp`)).toString('base64');
  const clip = `c-${key}-${x}`;
  const ring = focus
    ? `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="20" fill="none" stroke="${SIGNAL}" stroke-width="5"/>`
    : '';
  return `<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/></clipPath>
  <image href="data:image/webp;base64,${data}" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>${ring}`;
}

function layout(keys) {
  if (keys.length === 1) {
    const w = 500;
    return tileImage(keys[0], (W - w) / 2, (H - (w * 9) / 16) / 2, w, true);
  }
  if (keys.length === 3) {
    const w = 228;
    const gap = 22;
    const x0 = (W - (3 * w + 2 * gap)) / 2;
    const y = (H - (w * 9) / 16) / 2;
    return keys.map((k, i) => tileImage(k, x0 + i * (w + gap), y, w, i === 0)).join('\n  ');
  }
  const w = 290;
  const h = (w * 9) / 16;
  const gap = 26;
  const x0 = (W - (2 * w + gap)) / 2;
  const y0 = (H - (2 * h + gap)) / 2;
  return keys
    .map((k, i) => tileImage(k, x0 + (i % 2) * (w + gap), Math.round(y0 + Math.floor(i / 2) * (h + gap)), w, i === 0))
    .join('\n  ');
}

function symbol(sym) {
  const s = 230;
  return `<g transform="translate(${W / 2} ${H / 2})">
    <rect x="${-s / 2 - 8}" y="${-s / 2 - 8}" width="${s + 16}" height="${s + 16}" rx="52" fill="none" stroke="${SIGNAL}" stroke-width="5"/>
    <rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="44" fill="#ffffff"/>
    <g transform="scale(1.25)">${S[sym].replaceAll('#fff', INK)}</g>
  </g>`;
}

function svg(slug, cfg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" role="img" aria-label="${slug}">
  <defs>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="#ffffff" fill-opacity="0.035"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <rect width="${W}" height="${H}" fill="url(#scan)"/>
  ${cfg.tiles ? layout(cfg.tiles) : symbol(cfg.sym)}
</svg>`;
}

let n = 0;
for (const [slug, cfg] of Object.entries(SERVICES)) {
  fs.writeFileSync(path.join(OUT, `${slug}.svg`), svg(slug, cfg));
  n++;
}
console.log(`Generadas ${n} ilustraciones en web/public/services/`);
