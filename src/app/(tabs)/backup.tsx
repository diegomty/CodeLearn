import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button, Card, T } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseBackup, serializeBackup } from '@/lib/backup';
import { confirmAsync, exportJson, pickJsonText } from '@/lib/platform';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

export default function BackupScreen() {
  const t = useTheme();
  const toast = useToast();
  const { commands, areas, importBackup } = useCommands();
  const [busy, setBusy] = useState(false);

  const stats = useMemo(() => {
    const attempts = commands.reduce((n, c) => n + c.stats.attempts, 0);
    const correct = commands.reduce((n, c) => n + c.stats.correct, 0);
    return {
      total: commands.length,
      practiced: commands.filter((c) => c.stats.attempts > 0).length,
      accuracy: attempts ? Math.round((correct / attempts) * 100) : null,
    };
  }, [commands]);

  const onExport = async () => {
    setBusy(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await exportJson(`codelearn-${date}.json`, serializeBackup({ areas, commands }));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo exportar');
    } finally {
      setBusy(false);
    }
  };

  const onImport = async () => {
    setBusy(true);
    try {
      const text = await pickJsonText();
      if (text === null) return;
      const incoming = parseBackup(text);
      const ok = await confirmAsync(
        'Importar copia',
        `Se importarán ${incoming.commands.length} comandos. Los que ya tengas con el mismo identificador se reemplazarán por la versión de la copia.`,
        'Importar',
      );
      if (!ok) return;
      const { added, updated, areas: newAreas } = await importBackup(incoming);
      const areaText = newAreas ? `, ${newAreas} ${newAreas === 1 ? 'área' : 'áreas'}` : '';
      toast(`Importados: ${added} nuevos, ${updated} actualizados${areaText}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo importar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <T variant="title">Copia de seguridad</T>

      <Card>
        <View style={styles.statsRow}>
          <Stat label="comandos" value={String(stats.total)} />
          <Stat label={areas.length === 1 ? 'área' : 'áreas'} value={String(areas.length)} />
          <Stat label="practicados" value={String(stats.practiced)} />
          <Stat label="a la primera" value={stats.accuracy === null ? '—' : `${stats.accuracy}%`} />
        </View>
      </Card>

      <Card>
        <T variant="heading">Exportar</T>
        <T color="textSecondary">
          Guarda todas tus áreas, tus comandos y tu progreso en un archivo JSON. Úsalo como respaldo o para pasarlos a otro dispositivo.
        </T>
        <Button label="Exportar copia" kind="primary" disabled={busy || !commands.length} onPress={onExport} />
      </Card>

      <Card>
        <T variant="heading">Importar</T>
        <T color="textSecondary">
          Carga una copia exportada desde esta app o desde el prototipo web. Los comandos se suman a los que ya tienes.
        </T>
        <Button label="Importar copia" disabled={busy} onPress={onImport} />
      </Card>

      <T variant="small" color="textSecondary">
        Tus datos se guardan solo en este dispositivo, en una base de datos local. Si desinstalas la app se borran, así que
        exporta una copia de vez en cuando.
      </T>
      <T variant="small" style={{ color: t.textSecondary, fontFamily: Fonts.mono }}>
        CodeLearn v1.0.0
      </T>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={styles.stat}>
      <T style={[styles.statValue, { color: t.accent }]}>{value}</T>
      <T variant="small" color="textSecondary">
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  stat: { flexBasis: '25%', flexGrow: 1, minWidth: 80, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700', fontFamily: Fonts.mono },
});
