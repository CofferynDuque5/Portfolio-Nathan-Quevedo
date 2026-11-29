/**
 * Genera la versión pequeña (320×180) de cada baldosa de marca en
 * web/public/brands/tiles/320/<clave>.webp. Las páginas la ofrecen en `srcset`
 * para que el móvil no descargue la imagen de 640×360 cuando no la necesita.
 *
 * Uso: node scripts/gen-tile-thumbs.cjs   (se ejecuta también al final de gen-brand-tiles.cjs)
 */
const fs = require('node:fs');
const path = require('node:path');
// sharp es dependencia de la API (server/): se busca allí.
const sharp = require(require.resolve('sharp', { paths: [require('path').join(__dirname, '../server')] }));

const SRC = path.resolve(__dirname, '../web/public/brands/tiles');
const OUT = path.join(SRC, '320');

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.webp'));
  for (const f of files) {
    await sharp(path.join(SRC, f)).resize(320, 180).webp({ quality: 82 }).toFile(path.join(OUT, f));
  }
  console.log(`✓ ${files.length} miniaturas en ${path.relative(process.cwd(), OUT)}`);
}

module.exports = main;
if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
