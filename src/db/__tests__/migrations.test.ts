/** @jest-environment node */
import { describe, expect, it, jest } from '@jest/globals';
import { type SQLiteDatabase } from 'expo-sqlite';

import { seedCommands } from '@/lib/seed';
import { AREA_DEV, AREA_NETWORK, AREA_SERVER, EXAMPLE_AREAS, seedServerCommands } from '@/lib/seed-areas';

import { migrateDbIfNeeded, MIGRATIONS } from '../migrations';
import * as repo from '../repo';

jest.mock('expo-sqlite', () => ({}));

type NodeStatement = {
  all: (...p: unknown[]) => unknown[];
  get: (...p: unknown[]) => unknown;
  run: (...p: unknown[]) => unknown;
};
type NodeDb = { exec: (sql: string) => void; prepare: (sql: string) => NodeStatement };

/** SQLite de verdad (el que trae Node) con la misma forma que usa la app. */
function openDb(): SQLiteDatabase {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as unknown as {
    DatabaseSync: new (path: string) => NodeDb;
  };
  const db = new DatabaseSync(':memory:');
  const args = (p: unknown[]) => (p.length === 1 && Array.isArray(p[0]) ? p[0] : p);
  const api = {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...p: unknown[]) => db.prepare(sql).run(...args(p)),
    getAllAsync: async (sql: string, ...p: unknown[]) => db.prepare(sql).all(...args(p)),
    getFirstAsync: async (sql: string, ...p: unknown[]) => db.prepare(sql).get(...args(p)) ?? null,
    prepareAsync: async (sql: string) => {
      const st = db.prepare(sql);
      return { executeAsync: async (...p: unknown[]) => st.run(...args(p)), finalizeAsync: async () => {} };
    },
    withTransactionAsync: async (task: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api as unknown as SQLiteDatabase;
}

const total = seedCommands().length + seedServerCommands().length;

describe('migraciones', () => {
  it('instala desde cero: ejemplos, áreas y comandos de servidor', async () => {
    const db = openDb();
    await migrateDbIfNeeded(db);
    const commands = await repo.getAllCommands(db);
    expect(commands).toHaveLength(total);
    expect((await repo.getAllAreas(db)).map((a) => a.id)).toEqual([AREA_DEV, AREA_NETWORK, AREA_SERVER]);
    expect(commands.filter((c) => c.areaId === AREA_SERVER)).toHaveLength(seedServerCommands().length);
    expect(commands.every((c) => c.areaId !== null)).toBe(true);
  });

  it('todos los ejemplos de la v1 tienen un área asignada', () => {
    expect(Object.keys(EXAMPLE_AREAS).sort()).toEqual(seedCommands().map((c) => c.command).sort());
  });

  it('actualiza una base v1 sin perder comandos propios, favoritos ni progreso', async () => {
    const db = openDb();
    await MIGRATIONS[0](db);
    await db.execAsync('PRAGMA user_version = 1');
    await db.runAsync(
      `INSERT INTO commands (id, title, command, favorite, created_at, updated_at, attempts, correct, last_practiced)
       VALUES ('mio', 'Mío', 'whoami', 1, 1, 2, 5, 3, 99)`,
    );
    await db.runAsync("UPDATE commands SET attempts = 4, correct = 2 WHERE command = 'ss -tulpn'");

    await migrateDbIfNeeded(db);

    const commands = await repo.getAllCommands(db);
    expect(commands).toHaveLength(total + 1);
    expect(commands.find((c) => c.id === 'mio')).toMatchObject({
      areaId: null,
      favorite: true,
      stats: { attempts: 5, correct: 3, last: 99 },
    });
    expect(commands.find((c) => c.command === 'ss -tulpn')).toMatchObject({
      areaId: AREA_NETWORK,
      stats: { attempts: 4, correct: 2 },
    });
  });

  it('no repite nada si se abre otra vez', async () => {
    const db = openDb();
    await migrateDbIfNeeded(db);
    await repo.deleteCommand(db, 'cisco-enable');
    await migrateDbIfNeeded(db);
    expect(await repo.getAllCommands(db)).toHaveLength(total - 1);
  });
});

describe('áreas en la base de datos', () => {
  it('crea, edita y lista áreas', async () => {
    const db = openDb();
    await migrateDbIfNeeded(db);
    const area = { id: 'x', name: 'Git', description: '', color: 'pink' as const, symbol: '*', createdAt: 9e15 };
    await repo.upsertArea(db, area);
    await repo.upsertArea(db, { ...area, name: 'Git y GitHub' });
    expect((await repo.getAllAreas(db)).at(-1)).toEqual({ ...area, name: 'Git y GitHub' });
  });

  it('al borrar un área sus comandos se conservan sin área', async () => {
    const db = openDb();
    await migrateDbIfNeeded(db);
    await repo.deleteArea(db, AREA_SERVER);
    const commands = await repo.getAllCommands(db);
    expect(commands).toHaveLength(total);
    expect(commands.filter((c) => c.areaId === null)).toHaveLength(seedServerCommands().length);
  });

  it('guarda el área al crear o editar un comando', async () => {
    const db = openDb();
    await migrateDbIfNeeded(db);
    const c = { ...seedServerCommands()[0], areaId: AREA_DEV };
    await repo.upsertCommand(db, c);
    expect((await repo.getAllCommands(db)).find((x) => x.id === c.id)).toEqual(c);
  });
});
