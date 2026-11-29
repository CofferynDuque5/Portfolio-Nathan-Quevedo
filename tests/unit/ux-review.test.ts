import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { isProfileUrl, sectionLink, showFeaturedBadges } from '../../web/src/lib/utils';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { applyCopyUpdates, UX_REVIEW } = require('../../scripts/copy-updates.cjs');
const scripts = path.resolve(__dirname, '../../scripts');

test('redes: solo se muestran las que llevan a un perfil', () => {
  for (const bare of ['https://instagram.com/', 'https://facebook.com', 'https://tiktok.com/?', '', 'instagram.com/nathan', 'javascript:alert(1)']) {
    assert.equal(isProfileUrl(bare), false, bare);
  }
  for (const ok of ['https://instagram.com/nathanquevedo', 'https://www.tiktok.com/@nathan', 'https://wa.me/584225200631', 'https://facebook.com/profile.php?id=1']) {
    assert.equal(isProfileUrl(ok), true, ok);
  }
});

test('"Destacado" solo se ve si lo llevan uno o dos servicios', () => {
  const list = (n: number) => Array.from({ length: 6 }, (_, i) => ({ featured: i < n }));
  assert.equal(showFeaturedBadges(list(0)), false);
  assert.equal(showFeaturedBadges(list(1)), true);
  assert.equal(showFeaturedBadges(list(2)), true);
  assert.equal(showFeaturedBadges(list(4)), false);
});

test('los enlaces a #contacto y #faq llevan a la página de contacto', () => {
  assert.equal(sectionLink('#contacto'), '/contacto');
  assert.equal(sectionLink('#faq'), '/contacto#faq');
  assert.equal(sectionLink('#servicios'), '#servicios');
  assert.equal(sectionLink('https://wa.me/1'), 'https://wa.me/1');
});

test('el horario con zona horaria ya está en el contenido base nuevo', () => {
  const setupDb = readFileSync(path.join(scripts, 'setup-db.cjs'), 'utf8');
  const seedTr = readFileSync(path.join(scripts, 'seed-translations.cjs'), 'utf8');
  for (const [, , , [before, after], en] of UX_REVIEW as [string, string, string, [string, string], [string, string]][]) {
    assert.ok(setupDb.includes(after) && !setupDb.includes(`'${before}'`), after);
    assert.ok(seedTr.includes(after) && seedTr.includes(en[1]), en[1]);
  }
});

test('el horario editado en el panel no se toca', async () => {
  const rows = [
    { id: 1, value: 'Lun a Sáb, 9:00 - 20:00' },
    { id: 2, value: 'Lun a Vie, 8:00 - 18:00' },
  ];
  const translations: { recordId: number; value: string }[] = [{ recordId: 1, value: 'Mon to Sat, 9:00 - 20:00' }];
  const prisma = {
    contactInfo: {
      findMany: async ({ where }: { where: { value: string } }) => rows.filter((r) => r.value === where.value),
      updateMany: async ({ where, data }: { where: { id: { in: number[] } }; data: { value: string } }) => {
        for (const r of rows) if (where.id.in.includes(r.id)) r.value = data.value;
      },
    },
    contentTranslation: {
      updateMany: async ({ where, data }: { where: { recordId: { in: number[] }; value: string }; data: { value: string } }) => {
        for (const t of translations) if (where.recordId.in.includes(t.recordId) && t.value === where.value) t.value = data.value;
      },
    },
  };
  await applyCopyUpdates(prisma, () => {}, UX_REVIEW, 'actualizados');
  assert.equal(rows[0].value, 'Lun a Sáb, 9:00 - 20:00 (hora de Venezuela, UTC-4)');
  assert.equal(rows[1].value, 'Lun a Vie, 8:00 - 18:00');
  assert.equal(translations[0].value, 'Mon to Sat, 9:00 - 20:00 (Venezuela time, UTC-4)');
});
