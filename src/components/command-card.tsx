import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, CodeBox, CommandText, T } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Command } from '@/lib/types';

type Props = {
  item: Command;
  /** Nombre del área, para listas que mezclan varias. */
  areaName?: string;
  /** Para listas ya agrupadas por categoría. */
  hideCategory?: boolean;
  onToggleFavorite: (id: string) => void;
  onCopy: (command: string) => void;
};

export const CommandCard = memo(function CommandCard({ item, areaName, hideCategory, onToggleFavorite, onCopy }: Props) {
  const t = useTheme();
  return (
    // Sin rol de botón: dentro hay otros botones (★ y Copiar) y en web no pueden anidarse.
    <Pressable
      accessibilityHint="Abre el detalle del comando"
      onPress={() => router.push({ pathname: '/command/[id]', params: { id: item.id } })}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
        pressed && { opacity: 0.85 },
      ]}>
      <View style={styles.head}>
        <T variant="heading" style={styles.title}>
          {item.title}
        </T>
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={item.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
          onPress={() => onToggleFavorite(item.id)}>
          <T style={[styles.star, { color: item.favorite ? t.variable : t.textSecondary }]}>{item.favorite ? '★' : '☆'}</T>
        </Pressable>
      </View>

      <View style={styles.meta}>
        <Badge label={item.shell} tone="shell" />
        {!!areaName && <Badge label={areaName} />}
        {!hideCategory && !!item.category && <Badge label={item.category} />}
        {item.tags.slice(0, 3).map((tag) => (
          <Badge key={tag} label={`#${tag}`} />
        ))}
      </View>

      <CodeBox>
        <View style={styles.flex}>
          <CommandText command={item.command} numberOfLines={3} />
        </View>
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Copiar comando"
          onPress={() => onCopy(item.command)}
          style={({ pressed }) => [styles.copy, { borderColor: t.border, backgroundColor: t.surface }, pressed && { opacity: 0.6 }]}>
          <T variant="small" style={styles.copyText}>
            Copiar
          </T>
        </Pressable>
      </CodeBox>

      {!!item.description && (
        <T color="textSecondary" numberOfLines={2}>
          {item.description}
        </T>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.md, padding: 14, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  title: { flex: 1 },
  star: { fontSize: 22, lineHeight: 24 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  flex: { flex: 1, minWidth: 0 },
  copy: { borderWidth: 1, borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  copyText: { fontWeight: '600' },
});
