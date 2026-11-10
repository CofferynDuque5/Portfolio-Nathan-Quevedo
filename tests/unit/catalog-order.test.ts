import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderMessage, durationsFor, matchesSearch, maxProfilesFor } from '../../web/src/lib/order';
import { cleanIds, cleanList, prepareCombo } from '../../server/src/lib/catalog';
import { es } from '../../web/src/i18n/dictionaries/es';
import { en } from '../../web/src/i18n/dictionaries/en';

const labels = { duration: 'Duración', profiles: 'Perfiles', includes: 'Incluye', note: 'Nota', link: 'Ficha' };

test('el pedido junta duración, perfiles, nota y ficha en un solo mensaje', () => {
  const msg = buildOrderMessage({
    intro: es.whatsapp.platform('Netflix'),
    labels,
    duration: '3 meses',
    profiles: '2 perfiles',
    note: '  para mi mamá ',
    url: 'https://catalogo.nvcorx.com/catalogo/netflix',
  });
  assert.equal(
    msg,
    [
      'Hola, vengo del catálogo de servicios. Quiero pedir Netflix.',
      '• Duración: 3 meses',
      '• Perfiles: 2 perfiles',
      '• Nota: para mi mamá',
      'Ficha: https://catalogo.nvcorx.com/catalogo/netflix',
    ].join('\n')
  );
});

test('un combo lista lo que incluye y se omite lo que no se eligió', () => {
  const msg = buildOrderMessage({
    intro: es.whatsapp.combo('Combo Cine'),
    labels,
    includes: ['Netflix', 'Disney+'],
    note: '   ',
  });
  assert.equal(msg, 'Hola, vengo del catálogo de servicios. Quiero pedir este combo: Combo Cine.\n• Incluye: Netflix, Disney+');
});

test('la nota se corta a 300 caracteres', () => {
  const msg = buildOrderMessage({ intro: 'x', labels, note: 'a'.repeat(400) });
  assert.equal(msg.split('\n')[1], `• Nota: ${'a'.repeat(300)}`);
});

test('todos los mensajes de WhatsApp dicen que vienen del catálogo', () => {
  for (const [dict, prefix] of [
    [es, 'Hola, vengo del catálogo de servicios.'],
    [en, "Hi, I'm coming from your service catalog."],
  ] as const) {
    for (const [key, value] of Object.entries(dict.whatsapp)) {
      const text = typeof value === 'function' ? (value as (s: string) => string)('X') : value;
      if (['duration', 'profiles', 'includes', 'note', 'link'].includes(key)) continue;
      assert.ok(text.startsWith(prefix), `${key}: ${text}`);
    }
  }
});

test('duraciones y perfiles: los de la app o los de siempre', () => {
  assert.deepEqual(durationsFor({ durations: '1 mes, 12 meses' }, '1 mes, 3 meses'), ['1 mes', '12 meses']);
  assert.deepEqual(durationsFor({ durations: ' ' }, '1 mes, 3 meses'), ['1 mes', '3 meses']);
  assert.equal(maxProfilesFor({ section: 'cine' }), 5);
  assert.equal(maxProfilesFor({ section: 'ia' }), 0);
  assert.equal(maxProfilesFor({ section: 'ia' }, true), 5);
  assert.equal(maxProfilesFor({ section: 'cine', maxProfiles: 0 }), 0);
  assert.equal(maxProfilesFor({ maxProfiles: 99 }), 20);
});

test('el buscador ignora tildes y mayúsculas y pide todas las palabras', () => {
  assert.ok(matchesSearch('musica', 'Música y streaming premium'));
  assert.ok(matchesSearch('DISNEY plus', 'Disney Plus', 'cine'));
  assert.ok(!matchesSearch('disney hbo', 'Disney Plus'));
  assert.ok(matchesSearch('', 'lo que sea'));
});

test('los combos guardan ids únicos y necesitan al menos dos plataformas', () => {
  assert.equal(cleanIds([3, '1', ' 3', 'x', -2, 0]), '3,1');
  assert.equal(cleanIds('5, 6,,7'), '5,6,7');
  assert.equal(cleanList(' 1 mes ,, 3 meses '), '1 mes, 3 meses');
  assert.equal(cleanList(' , '), null);
  assert.equal(prepareCombo({ name: 'Combo', platformIds: [1, 2] }).platformIds, '1,2');
  assert.throws(() => prepareCombo({ name: 'Combo', platformIds: '1,1' }), /al menos dos/);
});
