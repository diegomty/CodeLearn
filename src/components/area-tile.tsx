import { Pressable, StyleSheet, View } from 'react-native';

import { T } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type AreaProgress } from '@/lib/areas';

type Props = {
  name: string;
  description?: string;
  symbol: string;
  tone: string;
  progress?: AreaProgress;
  onPress: () => void;
};

/** Tarjeta de un área en la pantalla principal. */
export function AreaTile({ name, description, symbol, tone, progress, onPress }: Props) {
  const t = useTheme();
  const total = progress?.total ?? 0;
  const practiced = progress?.practiced ?? 0;
  const count = `${total} ${total === 1 ? 'comando' : 'comandos'}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count}, ${practiced} practicados`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: t.surface, borderColor: t.border },
        pressed && { opacity: 0.8 },
      ]}>
      <AreaSymbol symbol={symbol} tone={tone} />
      <View style={styles.texts}>
        <T variant="heading" numberOfLines={2}>
          {name}
        </T>
        {!!description && (
          <T variant="small" color="textSecondary" numberOfLines={2}>
            {description}
          </T>
        )}
        <T variant="small" style={{ color: tone, fontWeight: '600' }}>
          {count}
          {practiced > 0 && ` · ${practiced} practicados`}
        </T>
        <View style={[styles.bar, { backgroundColor: t.surfaceAlt }]}>
          <View style={[styles.barFill, { backgroundColor: tone, width: `${total ? (practiced / total) * 100 : 0}%` }]} />
        </View>
      </View>
    </Pressable>
  );
}

export function AreaSymbol({ symbol, tone }: { symbol: string; tone: string }) {
  const t = useTheme();
  return (
    <View style={[styles.symbol, { backgroundColor: t.codeBackground, borderColor: tone }]}>
      <T style={[styles.symbolText, { color: tone }]} numberOfLines={1}>
        {symbol}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  // Dos columnas en el teléfono cuando caben; si no, una.
  tile: {
    flexGrow: 1,
    flexBasis: 240,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 14,
  },
  texts: { flex: 1, minWidth: 0, gap: Spacing.one },
  symbol: { width: 46, height: 46, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  symbolText: { fontFamily: Fonts.mono, fontSize: 15, fontWeight: '700' },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: Spacing.half },
  barFill: { height: '100%' },
});
