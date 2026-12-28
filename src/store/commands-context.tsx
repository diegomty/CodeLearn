import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import * as repo from '@/db/repo';
import { cleanAreaDraft, planImport, type Backup } from '@/lib/areas';
import { newId } from '@/lib/id';
import { type Area, type AreaDraft, type Command, type CommandDraft } from '@/lib/types';

type CommandsStore = {
  commands: Command[];
  areas: Area[];
  loaded: boolean;
  getById: (id: string) => Command | undefined;
  /** Crea un comando (sin id) o actualiza uno existente. Devuelve el id. */
  save: (draft: CommandDraft, id?: string) => Promise<string>;
  remove: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  recordPractice: (id: string, clean: boolean) => Promise<void>;
  getArea: (id: string | null) => Area | undefined;
  /** Crea un área (sin id) o actualiza una existente. Devuelve el id. */
  saveArea: (draft: AreaDraft, id?: string) => Promise<string>;
  /** Borra el área; sus comandos quedan «Sin área». */
  removeArea: (id: string) => Promise<void>;
  importBackup: (incoming: Backup) => Promise<{ added: number; updated: number; areas: number }>;
};

const Ctx = createContext<CommandsStore | null>(null);

export function CommandsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [commands, setCommands] = useState<Command[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const [list, areaList] = await Promise.all([repo.getAllCommands(db), repo.getAllAreas(db)]);
    setCommands(list);
    setAreas(areaList);
    setLoaded(true);
  }, [db]);

  // Carga inicial. La base de datos ya está migrada cuando el proveedor de SQLite renderiza a sus hijos.
  useEffect(() => {
    let alive = true;
    Promise.all([repo.getAllCommands(db), repo.getAllAreas(db)]).then(([list, areaList]) => {
      if (!alive) return;
      setCommands(list);
      setAreas(areaList);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [db]);

  const getById = useCallback((id: string) => commands.find((c) => c.id === id), [commands]);

  const save = useCallback(
    async (draft: CommandDraft, id?: string) => {
      const now = Date.now();
      const existing = id ? commands.find((c) => c.id === id) : undefined;
      const cmd: Command = existing
        ? { ...existing, ...draft, updatedAt: now }
        : {
            ...draft,
            id: newId(),
            favorite: false,
            createdAt: now,
            updatedAt: now,
            stats: { attempts: 0, correct: 0, last: 0 },
          };
      await repo.upsertCommand(db, cmd);
      await reload();
      return cmd.id;
    },
    [db, commands, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      await repo.deleteCommand(db, id);
      await reload();
    },
    [db, reload],
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      const c = commands.find((x) => x.id === id);
      if (!c) return;
      await repo.setFavorite(db, id, !c.favorite);
      await reload();
    },
    [db, commands, reload],
  );

  const recordPractice = useCallback(
    async (id: string, clean: boolean) => {
      await repo.recordPractice(db, id, clean, Date.now());
      await reload();
    },
    [db, reload],
  );

  const getArea = useCallback((id: string | null) => areas.find((a) => a.id === id), [areas]);

  const saveArea = useCallback(
    async (draft: AreaDraft, id?: string) => {
      const existing = id ? areas.find((a) => a.id === id) : undefined;
      const area: Area = { ...(existing ?? { id: newId(), createdAt: Date.now() }), ...cleanAreaDraft(draft) };
      await repo.upsertArea(db, area);
      await reload();
      return area.id;
    },
    [db, areas, reload],
  );

  const removeArea = useCallback(
    async (id: string) => {
      await repo.deleteArea(db, id);
      await reload();
    },
    [db, reload],
  );

  const importBackup = useCallback(
    async (incoming: Backup) => {
      const plan = planImport({ areas, commands }, incoming);
      await db.withTransactionAsync(async () => {
        for (const a of plan.areas) await repo.upsertArea(db, a);
        await repo.upsertCommands(db, plan.commands);
      });
      await reload();
      return { added: plan.added, updated: plan.updated, areas: plan.areas.length };
    },
    [db, areas, commands, reload],
  );

  const value = useMemo(
    () => ({
      commands,
      areas,
      loaded,
      getById,
      save,
      remove,
      toggleFavorite,
      recordPractice,
      getArea,
      saveArea,
      removeArea,
      importBackup,
    }),
    [
      commands,
      areas,
      loaded,
      getById,
      save,
      remove,
      toggleFavorite,
      recordPractice,
      getArea,
      saveArea,
      removeArea,
      importBackup,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCommands(): CommandsStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCommands debe usarse dentro de <CommandsProvider>');
  return ctx;
}
