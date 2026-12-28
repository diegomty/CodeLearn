import { StyleSheet, View } from 'react-native';

import { CommandText, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { type CommandPart } from '@/lib/types';

/** Tabla «parte → qué significa» del desglose de un comando. */
export function PartsTable({ parts }: { parts: CommandPart[] }) {
  return (
    <View style={styles.table}>
      {parts.map((p, i) => (
        <View key={`${i}-${p.token}`} style={styles.row}>
          <View style={styles.token}>
            <CommandText command={p.token} />
          </View>
          <T style={styles.meaning}>{p.meaning || '—'}</T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { gap: Spacing.two },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  token: { flexBasis: '35%', flexShrink: 0, maxWidth: 160 },
  meaning: { flex: 1, fontSize: 14, lineHeight: 20 },
});
