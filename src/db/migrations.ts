import { type SQLiteDatabase } from 'expo-sqlite';

import { seedCommands } from '@/lib/seed';

import { migrateToV2 } from './migration-v2';

/**
 * Cada vez que cambie el esquema, añade un paso al final y no edites los anteriores:
 * así las bases de datos que ya existen en el teléfono se actualizan sin perder datos.
 */
export const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  // v1: esquema inicial + comandos de ejemplo
  async (db) => {
    await db.execAsync(`
      CREATE TABLE commands (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        command TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT '',
        shell TEXT NOT NULL DEFAULT 'Bash',
        tags TEXT NOT NULL DEFAULT '[]',
        parts TEXT NOT NULL DEFAULT '[]',
        notes TEXT NOT NULL DEFAULT '',
        favorite INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        correct INTEGER NOT NULL DEFAULT 0,
        last_practiced INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX idx_commands_category ON commands (category);
    `);
    // SQL propio y no repo.ts: en esta versión la tabla aún no tiene las columnas posteriores.
    for (const c of seedCommands()) {
      await db.runAsync(
        `INSERT INTO commands (id, title, command, description, category, shell, tags, parts, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.id,
          c.title,
          c.command,
          c.description,
          c.category,
          c.shell,
          JSON.stringify(c.tags),
          JSON.stringify(c.parts),
          c.notes,
          c.createdAt,
          c.updatedAt,
        ],
      );
    }
  },
  // v2: áreas y comandos de «Configuración de servidor»
  migrateToV2,
];

export const DATABASE_NAME = 'codelearn.db';

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`PRAGMA journal_mode = 'wal';`);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let v = current; v < MIGRATIONS.length; v++) {
    await db.withTransactionAsync(async () => {
      await MIGRATIONS[v](db);
      // PRAGMA no admite parámetros; v es un número controlado por nosotros.
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
