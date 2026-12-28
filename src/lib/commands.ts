import { type Command, type Shell } from './types';

/** Coincide con `{{nombre}}` dentro de un comando. */
export const VAR_RE = /\{\{\s*([\w-]+)\s*\}\}/g;
const VAR_SPLIT_RE = /\{\{\s*[\w-]+\s*\}\}/;

/** Terminales donde las mayúsculas no importan. */
const CASE_INSENSITIVE: ReadonlySet<Shell> = new Set<Shell>(['PowerShell', 'CMD', 'Cisco IOS', 'SQL']);

export function normalize(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

/** Divide un comando en partes, respetando el texto entre comillas. */
export function tokenize(s: string): string[] {
  return normalize(s).match(/"[^"]*"|'[^']*'|\S+/g) ?? [];
}

/** Nombres de variables, sin repetir y en orden de aparición. */
export function varsOf(command: string): string[] {
  return [...new Set([...command.matchAll(VAR_RE)].map((m) => m[1]))];
}

/** Sustituye las variables que tengan valor; las vacías se quedan como `{{nombre}}`. */
export function fillTemplate(command: string, values: Record<string, string>): string {
  return command.replace(VAR_RE, (match, name: string) => values[name] || match);
}

export type Segment = { text: string; isVar: boolean };

/** Parte un comando en trozos de texto normal y de variable, para resaltarlos. */
export function segments(command: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of command.matchAll(VAR_RE)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ text: command.slice(last, start), isVar: false });
    out.push({ text: m[0], isVar: true });
    last = start + m[0].length;
  }
  if (last < command.length) out.push({ text: command.slice(last), isVar: false });
  return out;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Expresión regular que acepta cualquier valor no vacío en cada `{{variable}}`. */
export function templateRegex(template: string, shell: Shell): RegExp {
  const body = template.split(VAR_SPLIT_RE).map(escapeRegex).join('(.+)');
  return new RegExp(`^${body}$`, CASE_INSENSITIVE.has(shell) ? 'i' : '');
}

/** ¿La respuesta escrita equivale al comando guardado? Ignora espacios repetidos. */
export function isCorrectAnswer(cmd: Pick<Command, 'command' | 'shell'>, answer: string): boolean {
  const value = normalize(answer);
  if (!value) return false;
  return templateRegex(normalize(cmd.command), cmd.shell).test(value);
}

export type TokenCheck = { text: string; ok: boolean };

export type AnswerDiff = {
  tokens: TokenCheck[];
  /** Partes que faltan (positivo) o sobran (negativo). */
  missing: number;
};

/** Compara la respuesta parte por parte con el comando esperado. */
export function diffAnswer(cmd: Pick<Command, 'command' | 'shell'>, answer: string): AnswerDiff {
  const expected = tokenize(cmd.command);
  const got = tokenize(answer);
  return {
    tokens: got.map((text, i) => ({
      text,
      ok: expected[i] !== undefined && templateRegex(expected[i], cmd.shell).test(text),
    })),
    missing: expected.length - got.length,
  };
}

/** Número máximo de pistas: todas las partes menos la última. */
export function maxHints(command: string): number {
  return Math.max(tokenize(command).length - 1, 1);
}

/** Muestra las primeras `shown` partes y oculta el resto. */
export function hintTokens(command: string, shown: number): { text: string; hidden: boolean }[] {
  return tokenize(command).map((text, i) => ({ text: i < shown ? text : '···', hidden: i >= shown }));
}

/**
 * Prioridad para practicar: menor = sale antes.
 * Primero lo nunca practicado, luego lo que peor sale y lo que hace más tiempo no repasas.
 */
export function practicePriority(cmd: Pick<Command, 'stats'>, now: number, jitter = Math.random()): number {
  const { attempts, correct, last } = cmd.stats;
  if (!attempts) return -1 + jitter * 0.1;
  const ageDays = (now - last) / 86_400_000;
  return correct / attempts - Math.min(ageDays, 30) / 60 + jitter * 0.1;
}

export function shuffle<T>(arr: readonly T[], rand = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Elige los comandos de una ronda: los de mayor prioridad, en orden aleatorio. */
export function pickPracticeRound<T extends Pick<Command, 'stats'>>(pool: readonly T[], count: number, now: number): T[] {
  const sorted = [...pool].sort((a, b) => practicePriority(a, now) - practicePriority(b, now));
  return shuffle(count > 0 ? sorted.slice(0, count) : sorted);
}

export type Filters = { query: string; category: string; shell: string; favoritesOnly: boolean };

/** Minúsculas y sin tildes, para que «configuracion» encuentre «configuración». */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function filterCommands(items: readonly Command[], f: Filters): Command[] {
  const q = fold(f.query.trim());
  return items
    .filter((it) => {
      if (f.category && it.category !== f.category) return false;
      if (f.shell && it.shell !== f.shell) return false;
      if (f.favoritesOnly && !it.favorite) return false;
      if (!q) return true;
      return fold([it.title, it.command, it.description, it.category, it.notes, it.tags.join(' ')].join(' ')).includes(q);
    })
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt);
}

export function categoriesOf(items: readonly Command[]): string[] {
  return [...new Set(items.map((it) => it.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
}

export type CategoryGroup = { title: string; data: Command[] };

/**
 * Agrupa por categoría. El orden sale de la fecha de creación (no de la de edición),
 * para que marcar un favorito o corregir un texto no mueva las secciones de sitio.
 */
export function groupByCategory(items: readonly Command[]): CategoryGroup[] {
  const groups = new Map<string, Command[]>();
  for (const it of [...items].sort((a, b) => b.createdAt - a.createdAt)) {
    const list = groups.get(it.category);
    if (list) list.push(it);
    else groups.set(it.category, [it]);
  }
  return [...groups]
    .map(([title, data]) => ({ title, data }))
    .sort((a, b) => Number(!a.title) - Number(!b.title));
}

/** Símbolo del prompt según la terminal, para la pantalla de práctica. */
export function promptFor(shell: Shell): string {
  switch (shell) {
    case 'PowerShell':
      return 'PS>';
    case 'CMD':
      return 'C:\\>';
    case 'Cisco IOS':
      return '#';
    case 'Python':
      return '>>>';
    case 'SQL':
      return 'sql>';
    default:
      return '$';
  }
}

export function parseTags(s: string): string[] {
  return [...new Set(s.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean))];
}

export function statText(stats: Command['stats']): string {
  const { attempts, correct } = stats;
  if (!attempts) return 'Sin practicar todavía';
  const pct = Math.round((correct / attempts) * 100);
  return `Practicado ${attempts} ${attempts === 1 ? 'vez' : 'veces'} · ${pct}% a la primera`;
}
