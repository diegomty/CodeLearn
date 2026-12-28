export const SHELLS = ['Bash', 'PowerShell', 'CMD', 'Cisco IOS', 'Python', 'SQL', 'Otro'] as const;
export type Shell = (typeof SHELLS)[number];

/** Colores disponibles para un área (los tonos están en constants/theme.ts). */
export const AREA_COLORS = ['green', 'blue', 'amber', 'purple', 'teal', 'pink', 'red', 'gray'] as const;
export type AreaColor = (typeof AREA_COLORS)[number];

export type Area = {
  id: string;
  name: string;
  description: string;
  color: AreaColor;
  /** Símbolo corto que la identifica, p. ej. `</>`. */
  symbol: string;
  createdAt: number;
};

export type AreaDraft = Pick<Area, 'name' | 'description' | 'color' | 'symbol'>;

export type CommandPart = {
  token: string;
  meaning: string;
};

export type PracticeStats = {
  attempts: number;
  /** Intentos resueltos a la primera, sin pistas. */
  correct: number;
  /** Fecha (ms) de la última práctica; 0 si nunca. */
  last: number;
};

export type Command = {
  id: string;
  /** Área a la que pertenece; null = sin área. */
  areaId: string | null;
  title: string;
  command: string;
  description: string;
  category: string;
  shell: Shell;
  tags: string[];
  parts: CommandPart[];
  notes: string;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  stats: PracticeStats;
};

/** Lo que el usuario edita en el formulario. */
export type CommandDraft = Pick<
  Command,
  'areaId' | 'title' | 'command' | 'description' | 'category' | 'shell' | 'tags' | 'parts' | 'notes'
>;
