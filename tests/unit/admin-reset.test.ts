import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { resetAdminPassword } = require('../../scripts/setup-db.cjs');

type User = { id: number; email: string; passwordHash: string; active: boolean; role: string; name?: string };

function fakePrisma(users: User[]) {
  return {
    user: {
      findUnique: async ({ where }: { where: { email: string } }) => users.find((u) => u.email === where.email) ?? null,
      update: async ({ where, data }: { where: { id: number }; data: Partial<User> }) =>
        Object.assign(users.find((u) => u.id === where.id)!, data),
      create: async ({ data }: { data: Omit<User, 'id' | 'active'> }) => {
        const u = { id: users.length + 1, active: true, ...data };
        users.push(u);
        return u;
      },
    },
  };
}

function withEnv(value: string | undefined, fn: () => Promise<void>) {
  return async () => {
    const before = process.env.ADMIN_RESET_PASSWORD;
    if (value === undefined) delete process.env.ADMIN_RESET_PASSWORD;
    else process.env.ADMIN_RESET_PASSWORD = value;
    try {
      await fn();
    } finally {
      if (before === undefined) delete process.env.ADMIN_RESET_PASSWORD;
      else process.env.ADMIN_RESET_PASSWORD = before;
    }
  };
}

const email = process.env.ADMIN_EMAIL || 'admin@nathanquevedo.com';

test(
  'ADMIN_RESET_PASSWORD pone la contraseña nueva al administrador y lo reactiva',
  withEnv('Una-Clave-Nueva-2026', async () => {
    const users: User[] = [{ id: 1, email, passwordHash: 'x', active: false, role: 'EDITOR' }];
    await resetAdminPassword(fakePrisma(users), () => {});
    assert.ok(await bcrypt.compare('Una-Clave-Nueva-2026', users[0].passwordHash));
    assert.equal(users[0].active, true);
    assert.equal(users[0].role, 'ADMIN');
  })
);

test(
  'sin ADMIN_RESET_PASSWORD, o si es demasiado corta, no cambia nada',
  async () => {
    for (const value of [undefined, '', 'corta']) {
      await withEnv(value, async () => {
        const users: User[] = [{ id: 1, email, passwordHash: 'x', active: true, role: 'ADMIN' }];
        await resetAdminPassword(fakePrisma(users), () => {});
        assert.equal(users[0].passwordHash, 'x', String(value));
      })();
    }
  }
);

test(
  'si el administrador no existe, lo crea',
  withEnv('Una-Clave-Nueva-2026', async () => {
    const users: User[] = [];
    await resetAdminPassword(fakePrisma(users), () => {});
    assert.equal(users.length, 1);
    assert.equal(users[0].email, email);
    assert.equal(users[0].role, 'ADMIN');
  })
);
