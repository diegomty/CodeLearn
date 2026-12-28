import { type SQLiteDatabase } from 'expo-sqlite';

import { AREA_COLORS, SHELLS, type Area, type AreaColor, type Command, type CommandPart, type Shell } from '@/lib/types';

type Row = {
  id: string;
  area_id: string | null;
  title: string;
  command: string;
  description: string;
  category: string;
  shell: string;
  tags: string;
  parts: string;
  notes: string;
  favorite: number;
  created_at: number;
  updated_at: number;
  attempts: number;
  correct: number;
  last_practiced: number;
};

function parseJsonArray<T>(s: string): T[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function fromRow(r: Row): Command {
  return {
    id: r.id,
    areaId: r.area_id,
    title: r.title,
    command: r.command,
    description: r.description,
    category: r.category,
    shell: SHELLS.includes(r.shell as Shell) ? (r.shell as Shell) : 'Otro',
    tags: parseJsonArray<string>(r.tags),
    parts: parseJsonArray<CommandPart>(r.parts),
    notes: r.notes,
    favorite: r.favorite === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    stats: { attempts: r.attempts, correct: r.correct, last: r.last_practiced },
  };
}

export async function getAllCommands(db: SQLiteDatabase): Promise<Command[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM commands');
  return rows.map(fromRow);
}

const UPSERT_SQL = `
  INSERT INTO commands (id, area_id, title, command, description, category, shell, tags, parts, notes,
                        favorite, created_at, updated_at, attempts, correct, last_practiced)
  VALUES ($id, $areaId, $title, $command, $description, $category, $shell, $tags, $parts, $notes,
          $favorite, $createdAt, $updatedAt, $attempts, $correct, $last)
  ON CONFLICT(id) DO UPDATE SET
    area_id = excluded.area_id, title = excluded.title, command = excluded.command, description = excluded.description,
    category = excluded.category, shell = excluded.shell, tags = excluded.tags, parts = excluded.parts,
    notes = excluded.notes, favorite = excluded.favorite, created_at = excluded.created_at,
    updated_at = excluded.updated_at, attempts = excluded.attempts, correct = excluded.correct,
    last_practiced = excluded.last_practiced`;

function toParams(c: Command) {
  return {
    $id: c.id,
    $areaId: c.areaId,
    $title: c.title,
    $command: c.command,
    $description: c.description,
    $category: c.category,
    $shell: c.shell,
    $tags: JSON.stringify(c.tags),
    $parts: JSON.stringify(c.parts),
    $notes: c.notes,
    $favorite: c.favorite ? 1 : 0,
    $createdAt: c.createdAt,
    $updatedAt: c.updatedAt,
    $attempts: c.stats.attempts,
    $correct: c.stats.correct,
    $last: c.stats.last,
  };
}

export async function upsertCommand(db: SQLiteDatabase, c: Command): Promise<void> {
  await db.runAsync(UPSERT_SQL, toParams(c));
}

/** Inserta o reemplaza varios comandos. Llamar dentro de una transacción si se necesita atomicidad. */
export async function upsertCommands(db: SQLiteDatabase, list: readonly Command[]): Promise<void> {
  const stmt = await db.prepareAsync(UPSERT_SQL);
  try {
    for (const c of list) await stmt.executeAsync(toParams(c));
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteCommand(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM commands WHERE id = ?', id);
}

export async function setFavorite(db: SQLiteDatabase, id: string, favorite: boolean): Promise<void> {
  await db.runAsync('UPDATE commands SET favorite = ? WHERE id = ?', favorite ? 1 : 0, id);
}

export async function recordPractice(db: SQLiteDatabase, id: string, clean: boolean, at: number): Promise<void> {
  await db.runAsync(
    'UPDATE commands SET attempts = attempts + 1, correct = correct + ?, last_practiced = ? WHERE id = ?',
    clean ? 1 : 0,
    at,
    id,
  );
}

type AreaRow = { id: string; name: string; description: string; color: string; symbol: string; created_at: number };

export async function getAllAreas(db: SQLiteDatabase): Promise<Area[]> {
  const rows = await db.getAllAsync<AreaRow>('SELECT * FROM areas ORDER BY created_at, name');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    color: AREA_COLORS.includes(r.color as AreaColor) ? (r.color as AreaColor) : 'gray',
    symbol: r.symbol,
    createdAt: r.created_at,
  }));
}

export async function upsertArea(db: SQLiteDatabase, a: Area): Promise<void> {
  await db.runAsync(
    `INSERT INTO areas (id, name, description, color, symbol, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name, description = excluded.description, color = excluded.color, symbol = excluded.symbol`,
    [a.id, a.name, a.description, a.color, a.symbol, a.createdAt],
  );
}

/** Borra el área; sus comandos se conservan como «Sin área». */
export async function deleteArea(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE commands SET area_id = NULL WHERE area_id = ?', [id]);
    await db.runAsync('DELETE FROM areas WHERE id = ?', [id]);
  });
}
