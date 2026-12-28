import { type SQLiteDatabase } from 'expo-sqlite';

import { EXAMPLE_AREAS, seedAreas, seedServerCommands } from '@/lib/seed-areas';

/**
 * v2: áreas. Crea la tabla, las tres áreas iniciales y los comandos de Cisco.
 * El SQL va escrito aquí (no se reutiliza repo.ts) para que esta migración siga funcionando
 * igual aunque el esquema cambie en el futuro.
 */
export async function migrateToV2(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE areas (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT 'gray',
      symbol TEXT NOT NULL DEFAULT '#',
      created_at INTEGER NOT NULL
    );
    ALTER TABLE commands ADD COLUMN area_id TEXT;
    CREATE INDEX idx_commands_area ON commands (area_id);
  `);

  for (const a of seedAreas()) {
    await db.runAsync(
      'INSERT INTO areas (id, name, description, color, symbol, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [a.id, a.name, a.description, a.color, a.symbol, a.createdAt],
    );
  }

  // Los ejemplos de la v1 pasan a su área. Los comandos propios se quedan «Sin área».
  for (const [command, areaId] of Object.entries(EXAMPLE_AREAS)) {
    await db.runAsync('UPDATE commands SET area_id = ? WHERE command = ?', [areaId, command]);
  }

  for (const c of seedServerCommands()) {
    await db.runAsync(
      `INSERT OR IGNORE INTO commands
         (id, area_id, title, command, description, category, shell, tags, parts, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        c.id,
        c.areaId,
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
}
