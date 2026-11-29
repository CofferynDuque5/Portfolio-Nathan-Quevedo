/**
 * Combos de ejemplo del catálogo (2026-11-11). Se crean una sola vez y solo
 * si no hay ningún combo; después se editan, ocultan o borran en el panel
 * (Catálogo > Combos). No llevan precio: lo pone Nathan.
 */

const EXAMPLES = [
  {
    slug: 'combo-cine',
    name: ['Combo Cine', 'Movie combo'],
    description: [
      'Netflix, Disney+ y Prime Video en un solo pedido.',
      'Netflix, Disney+ and Prime Video in a single order.',
    ],
    platforms: ['netflix', 'disney-plus', 'prime-video'],
  },
  {
    slug: 'combo-total',
    name: ['Combo Total', 'Full combo'],
    description: [
      'Las cuatro plataformas más vistas: Netflix, Disney+, HBO Max y Prime Video.',
      'The four most-watched platforms: Netflix, Disney+, HBO Max and Prime Video.',
    ],
    platforms: ['netflix', 'disney-plus', 'hbo-max', 'prime-video'],
  },
];

async function seedExampleCombos(prisma, log = console.log) {
  if ((await prisma.combo.count()) > 0) return 0;
  let created = 0;
  for (const [order, c] of EXAMPLES.entries()) {
    const found = await prisma.platform.findMany({ where: { slug: { in: c.platforms } }, select: { id: true, slug: true } });
    const ids = c.platforms.map((s) => found.find((p) => p.slug === s)?.id).filter(Boolean);
    if (ids.length < 2) continue;
    const combo = await prisma.combo.create({
      data: { slug: c.slug, name: c.name[0], description: c.description[0], platformIds: ids.join(','), order },
    });
    for (const field of ['name', 'description']) {
      await prisma.contentTranslation.create({
        data: { locale: 'en', resource: 'combos', recordId: combo.id, field, value: c[field][1] },
      });
    }
    created++;
  }
  if (created) log('   ✓ ' + created + ' combo(s) de ejemplo creados.');
  return created;
}

module.exports = { seedExampleCombos, EXAMPLE_COMBOS: EXAMPLES };
