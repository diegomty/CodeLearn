import { type Backup } from './areas';
import { newId } from './id';
import { AREA_COLORS, SHELLS, type Area, type AreaColor, type Command, type Shell } from './types';

export const BACKUP_FORMAT = 'codelearn-backup';
/** 1: solo comandos. 2: comandos y áreas. */
export const BACKUP_VERSION = 2;

type Unknown = Record<string, unknown>;

const str = (v: unknown, max = 10_000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max);
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const idOrNull = (v: unknown) => (typeof v === 'string' && v ? v.slice(0, 100) : null);

/**
 * Valida un comando venido de un archivo externo.
 * Acepta tanto el formato de la app como el del prototipo web. Devuelve null si no sirve.
 */
export function sanitizeCommand(input: unknown, now = Date.now()): Command | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Unknown;
  const command = str(o.command).trim();
  if (!command) return null;
  const stats = (o.stats && typeof o.stats === 'object' ? o.stats : {}) as Unknown;
  const shell = SHELLS.includes(o.shell as Shell) ? (o.shell as Shell) : 'Otro';
  return {
    id: idOrNull(o.id) ?? newId(),
    areaId: idOrNull(o.areaId),
    title: str(o.title, 200).trim() || command.slice(0, 200),
    command,
    description: str(o.description),
    category: str(o.category, 100).trim(),
    shell,
    tags: Array.isArray(o.tags) ? [...new Set(o.tags.map((t) => str(t, 60).trim()).filter(Boolean))] : [],
    parts: Array.isArray(o.parts)
      ? o.parts
          .filter((p): p is Unknown => !!p && typeof p === 'object' && !!(p as Unknown).token)
          .map((p) => ({ token: str(p.token, 500), meaning: str(p.meaning, 1000) }))
      : [],
    notes: str(o.notes),
    favorite: !!o.favorite,
    createdAt: num(o.createdAt) || now,
    updatedAt: num(o.updatedAt) || now,
    stats: { attempts: num(stats.attempts), correct: num(stats.correct), last: num(stats.last) },
  };
}

/** Valida un área venida de un archivo externo. Devuelve null si no sirve. */
export function sanitizeArea(input: unknown, now = Date.now()): Area | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Unknown;
  const id = idOrNull(o.id);
  const name = str(o.name, 60).trim();
  if (!id || !name) return null;
  return {
    id,
    name,
    description: str(o.description, 300),
    color: AREA_COLORS.includes(o.color as AreaColor) ? (o.color as AreaColor) : 'gray',
    symbol: str(o.symbol, 4).trim() || '#',
    createdAt: num(o.createdAt) || now,
  };
}

export function serializeBackup({ areas, commands }: Backup, now = Date.now()): string {
  return JSON.stringify(
    { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date(now).toISOString(), areas, commands },
    null,
    2,
  );
}

/** Lee una copia: el formato de la app (objeto con `commands`) o el del prototipo (array). */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es JSON válido.');
  }
  const obj = (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as Unknown;
  const list = Array.isArray(data) ? data : Array.isArray(obj.commands) ? obj.commands : null;
  if (!list) throw new Error('El archivo no es una copia de CodeLearn.');
  const areas = (Array.isArray(obj.areas) ? obj.areas : [])
    .map((a) => sanitizeArea(a))
    .filter((a): a is Area => a !== null);
  const commands = list.map((c) => sanitizeCommand(c)).filter((c): c is Command => c !== null);
  if (!commands.length && !areas.length) throw new Error('La copia no contiene comandos válidos.');
  return { areas, commands };
}
