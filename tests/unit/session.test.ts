import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durationMs, readCookie } from '../../server/src/lib/session';

test('la duración de la sesión se lee igual que JWT_EXPIRES_IN', () => {
  assert.equal(durationMs('7d'), 7 * 86400 * 1000);
  assert.equal(durationMs('12h'), 12 * 3600 * 1000);
  assert.equal(durationMs('30m'), 30 * 60 * 1000);
  assert.equal(durationMs('3600'), 3600 * 1000);
  assert.equal(durationMs(60), 60 * 1000);
  assert.equal(durationMs('raro'), 7 * 86400 * 1000);
});

test('lee una cookie concreta sin confundirla con otras', () => {
  const req = { headers: { cookie: 'a=1; nq_session=abc.def; nq_session_x=no' } } as never;
  assert.equal(readCookie(req, 'nq_session'), 'abc.def');
  assert.equal(readCookie(req, 'nada'), null);
  assert.equal(readCookie({ headers: {} } as never, 'nq_session'), null);
});
