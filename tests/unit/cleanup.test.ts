import { test } from 'node:test';
import assert from 'node:assert/strict';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { removeTestData } = require('../../scripts/cleanup.cjs');

type Row = Record<string, unknown>;

/** Prisma de mentira con lo justo para removeTestData. */
function fakePrisma(rows: { project: Row[]; socialLink: Row[]; contentTranslation: Row[] }) {
  const fits = (r: Row, where: Row) =>
    Object.entries(where).every(([k, v]) => {
      if (v && typeof v === 'object') {
        const cond = v as { in?: unknown[]; startsWith?: string };
        if (cond.in) return cond.in.includes(r[k]);
        if (cond.startsWith !== undefined) return String(r[k]).startsWith(cond.startsWith);
      }
      return r[k] === v;
    });
  const model = (name: keyof typeof rows) => ({
    findMany: async ({ where }: { where: Row }) => rows[name].filter((r) => fits(r, where)),
    deleteMany: async ({ where }: { where: Row }) => {
      const before = rows[name].length;
      rows[name] = rows[name].filter((r) => !fits(r, where));
      return { count: before - rows[name].length };
    },
  });
  return { rows, project: model('project'), socialLink: model('socialLink'), contentTranslation: model('contentTranslation') };
}

test('quita los proyectos de ejemplo y las redes sin perfil, y nada más', async () => {
  const prisma = fakePrisma({
    project: [
      { id: 1, slug: 'ejemplo-servicio-streaming', status: 'DRAFT', title: '[Ejemplo] Streaming' },
      { id: 2, slug: 'ejemplo-soporte-remoto', status: 'PUBLISHED', title: '[Ejemplo] Soporte' }, // publicado: se queda
      { id: 3, slug: 'ejemplo-soporte-remoto-2', status: 'DRAFT', title: '[Ejemplo] Otro' }, // slug propio: se queda
      { id: 4, slug: 'mi-proyecto', status: 'DRAFT', title: 'Mi proyecto' },
    ],
    socialLink: [
      { id: 1, url: 'https://wa.me/584225200631' },
      { id: 2, url: 'https://instagram.com/' },
      { id: 3, url: 'https://instagram.com/nathanquevedo' },
      { id: 4, url: 'https://facebook.com/' },
      { id: 5, url: 'https://tiktok.com/' },
    ],
    contentTranslation: [
      { resource: 'projects', recordId: 1 },
      { resource: 'projects', recordId: 4 },
      { resource: 'platforms', recordId: 1 },
    ],
  });
  const logs: string[] = [];
  const result = await removeTestData(prisma, (m: string) => logs.push(m));

  assert.deepEqual(result, { projects: 1, social: 3 });
  assert.deepEqual(prisma.rows.project.map((p) => p.id), [2, 3, 4]);
  assert.deepEqual(prisma.rows.socialLink.map((s) => s.id), [1, 3]);
  assert.deepEqual(prisma.rows.contentTranslation, [
    { resource: 'projects', recordId: 4 },
    { resource: 'platforms', recordId: 1 },
  ]);
  assert.equal(logs.length, 1);

  // Una segunda pasada no encuentra nada y no escribe en el registro.
  assert.deepEqual(await removeTestData(prisma, (m: string) => logs.push(m)), { projects: 0, social: 0 });
  assert.equal(logs.length, 1);
});
