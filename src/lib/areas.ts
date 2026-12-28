import { fold } from './commands';
import { type Area, type AreaDraft, type Command } from './types';

/** Qué comandos se están viendo: todos, los que no tienen área, o los de un área (su id). */
export type AreaScope = 'all' | 'none' | (string & {});

export const AREA_SYMBOLS = ['</>', '>_', '<->', '[=]', '{ }', '#', '$', '@', '*', '!', '?', '%'] as const;

export function inScope(items: readonly Command[], scope: AreaScope): Command[] {
  if (scope === 'all') return [...items];
  if (scope === 'none') return items.filter((c) => c.areaId === null);
  return items.filter((c) => c.areaId === scope);
}

export type AreaProgress = { total: number; practiced: number };

/** Totales por área. La clave '' reúne los comandos sin área. */
export function progressByArea(items: readonly Command[]): Map<string, AreaProgress> {
  const out = new Map<string, AreaProgress>();
  for (const c of items) {
    const key = c.areaId ?? '';
    const p = out.get(key) ?? { total: 0, practiced: 0 };
    p.total += 1;
    if (c.stats.attempts > 0) p.practiced += 1;
    out.set(key, p);
  }
  return out;
}

const sameName = (a: string, b: string) => fold(a.trim()) === fold(b.trim());

/** Mensaje de error si el nombre no vale; null si es correcto. */
export function areaNameError(name: string, areas: readonly Area[], selfId?: string): string | null {
  if (!name.trim()) return 'Escribe un nombre para el área.';
  if (areas.some((a) => a.id !== selfId && sameName(a.name, name))) return 'Ya tienes un área con ese nombre.';
  return null;
}

export function cleanAreaDraft(d: AreaDraft): AreaDraft {
  return { ...d, name: d.name.trim(), description: d.description.trim(), symbol: d.symbol.trim() || '#' };
}

export type Backup = { areas: Area[]; commands: Command[] };

export type MergePlan = Backup & { added: number; updated: number };

/**
 * Prepara una copia para guardarla junto a lo que ya hay:
 * - si ya existe un área con el mismo nombre, sus comandos van a la existente;
 * - si la copia no indica área (copias antiguas), los comandos conservan la que ya tenían.
 */
export function planImport(current: Backup, incoming: Backup): MergePlan {
  const areaIdMap = new Map<string, string>();
  const areas: Area[] = [];
  for (const a of incoming.areas) {
    const twin = current.areas.find((x) => x.id !== a.id && sameName(x.name, a.name));
    if (twin) {
      areaIdMap.set(a.id, twin.id);
    } else {
      areaIdMap.set(a.id, a.id);
      areas.push(a);
    }
  }
  const existingAreas = new Set(current.areas.map((a) => a.id));
  const existing = new Map(current.commands.map((c) => [c.id, c]));

  const commands = incoming.commands.map((c) => {
    const wanted = c.areaId === null ? null : (areaIdMap.get(c.areaId) ?? (existingAreas.has(c.areaId) ? c.areaId : null));
    return { ...c, areaId: wanted ?? existing.get(c.id)?.areaId ?? null };
  });
  const updated = commands.filter((c) => existing.has(c.id)).length;
  return { areas, commands, added: commands.length - updated, updated };
}
