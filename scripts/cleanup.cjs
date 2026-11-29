/**
 * Datos de prueba que traía el contenido base y que ya no se crean:
 * dos proyectos "[Ejemplo]" en borrador y las redes sociales sin perfil
 * (instagram.com, facebook.com y tiktok.com a secas).
 *
 * removeTestData() los borra una sola vez en las instalaciones que ya los
 * tenían. Solo toca los que siguen tal cual los dejé: un proyecto que se
 * editó o publicó, o una red con un perfil real, no se borra.
 */

const EXAMPLE_PROJECTS = ['ejemplo-servicio-streaming', 'ejemplo-soporte-remoto'];
const PLACEHOLDER_SOCIAL = [
  'https://instagram.com/', 'https://instagram.com',
  'https://facebook.com/', 'https://facebook.com',
  'https://tiktok.com/', 'https://tiktok.com',
];

async function removeTestData(prisma, log = console.log) {
  const projects = await prisma.project.findMany({
    where: { slug: { in: EXAMPLE_PROJECTS }, status: 'DRAFT', title: { startsWith: '[Ejemplo]' } },
    select: { id: true },
  });
  const ids = projects.map((p) => p.id);
  if (ids.length) {
    await prisma.contentTranslation.deleteMany({ where: { resource: 'projects', recordId: { in: ids } } });
    await prisma.project.deleteMany({ where: { id: { in: ids } } });
  }
  const social = await prisma.socialLink.deleteMany({ where: { url: { in: PLACEHOLDER_SOCIAL } } });
  const removed = ids.length + social.count;
  if (removed) log(`   ✓ Datos de prueba quitados: ${ids.length} proyecto(s) de ejemplo y ${social.count} red(es) sin perfil.`);
  return { projects: ids.length, social: social.count };
}

module.exports = { EXAMPLE_PROJECTS, PLACEHOLDER_SOCIAL, removeTestData };
