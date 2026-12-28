import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AreaSymbol } from '@/components/area-tile';
import { CommandCard } from '@/components/command-card';
import { Button, Chip, T } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAreaTones, useTheme } from '@/hooks/use-theme';
import { inScope, type AreaScope } from '@/lib/areas';
import { filterCommands, groupByCategory } from '@/lib/commands';
import { copyToClipboard } from '@/lib/platform';
import { SHELLS } from '@/lib/types';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

export default function AreaScreen() {
  const { id } = useLocalSearchParams<{ id: AreaScope }>();
  const t = useTheme();
  const tones = useAreaTones();
  const toast = useToast();
  const { commands, loaded, getArea, toggleFavorite } = useCommands();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [shell, setShell] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const area = getArea(id);
  const virtual = id === 'all' || id === 'none';
  const items = useMemo(() => inScope(commands, id), [commands, id]);
  const categories = useMemo(() => groupByCategory(items).flatMap((g) => g.title || []), [items]);
  const shells = useMemo(() => SHELLS.filter((s) => items.some((c) => c.shell === s)), [items]);
  // Si se borra el último comando de una categoría, ese filtro deja de aplicar.
  const activeCategory = categories.includes(category) ? category : '';
  const activeShell = shells.some((s) => s === shell) ? shell : '';

  const sections = useMemo(
    () => groupByCategory(filterCommands(items, { query, category: activeCategory, shell: activeShell, favoritesOnly })),
    [items, query, activeCategory, activeShell, favoritesOnly],
  );

  const onCopy = useCallback(
    async (text: string) => toast((await copyToClipboard(text)) ? 'Copiado' : 'No se pudo copiar'),
    [toast],
  );
  const onToggleFavorite = useCallback((cid: string) => void toggleFavorite(cid), [toggleFavorite]);

  const title = area?.name ?? (id === 'all' ? 'Todos los comandos' : id === 'none' ? 'Sin área' : 'Área');

  if (!area && !virtual) {
    return (
      <View style={[styles.root, styles.empty, { backgroundColor: t.background }]}>
        <Stack.Screen options={{ title: 'Área' }} />
        {loaded && <T color="textSecondary">Esta área ya no existe.</T>}
      </View>
    );
  }

  const practice = () => {
    // Cierra las pantallas apiladas encima de las pestañas y abre Practicar con esta área.
    if (router.canDismiss()) router.dismissAll();
    router.navigate({ pathname: '/practice', params: { area: id, t: String(Date.now()) } });
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.root, { backgroundColor: t.background }]}>
      <Stack.Screen
        options={{
          title,
          headerRight: area
            ? () => (
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  style={styles.headerButton}
                  onPress={() => router.push({ pathname: '/area-editor', params: { id: area.id } })}>
                  <T style={{ color: t.accent, fontWeight: '600' }}>Editar área</T>
                </Pressable>
              )
            : undefined,
        }}
      />
      <SectionList
        sections={sections}
        keyExtractor={(it) => it.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <T variant="heading">{section.title || 'Sin categoría'}</T>
            <T variant="small" color="textSecondary">
              {section.data.length}
            </T>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <CommandCard
              item={item}
              hideCategory
              areaName={id === 'all' ? getArea(item.areaId)?.name : undefined}
              onToggleFavorite={onToggleFavorite}
              onCopy={onCopy}
            />
          </View>
        )}
        // Se pasa como elemento (no como componente) para que la búsqueda no pierda el foco.
        ListHeaderComponent={
          <View style={styles.header}>
            {area && (
              <View style={styles.row}>
                <AreaSymbol symbol={area.symbol} tone={tones[area.color]} />
                <T color="textSecondary" style={styles.flex}>
                  {area.description || area.name}
                </T>
              </View>
            )}
            <View style={styles.row}>
              <Button
                label="+ Nuevo comando"
                kind="primary"
                size="sm"
                onPress={() => router.push({ pathname: '/editor', params: area ? { area: area.id } : {} })}
              />
              <Button label="Practicar" size="sm" disabled={!items.length} onPress={practice} />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar en esta lista…"
              placeholderTextColor={t.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              accessibilityLabel="Buscar en esta lista"
              style={[styles.search, { backgroundColor: t.surface, borderColor: t.border, color: t.text }]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Chip label="★ Favoritos" active={favoritesOnly} onPress={() => setFavoritesOnly((v) => !v)} />
              {shells.length > 1 &&
                shells.map((s) => (
                  <Chip key={s} label={s} active={activeShell === s} onPress={() => setShell(activeShell === s ? '' : s)} />
                ))}
            </ScrollView>
            {categories.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                <Chip label="Todas" active={!activeCategory} onPress={() => setCategory('')} />
                {categories.map((c) => (
                  <Chip
                    key={c}
                    label={c}
                    active={activeCategory === c}
                    onPress={() => setCategory(activeCategory === c ? '' : c)}
                  />
                ))}
              </ScrollView>
            )}
          </View>
        }
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <T variant="heading">{items.length ? 'Nada coincide' : 'Aquí todavía no hay comandos'}</T>
              <T color="textSecondary">
                {items.length ? 'Prueba con otra búsqueda o quita los filtros.' : 'Añade el primero con «+ Nuevo comando».'}
              </T>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  headerButton: { paddingHorizontal: Spacing.three },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.six,
  },
  header: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  search: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  chips: { gap: 6, paddingVertical: 2 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
    marginTop: Spacing.four,
    marginBottom: Spacing.two,
  },
  item: { marginBottom: 12 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingVertical: Spacing.six },
});
