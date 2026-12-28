import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AreaTile } from '@/components/area-tile';
import { CommandCard } from '@/components/command-card';
import { Button, T } from '@/components/ui';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAreaTones, useTheme } from '@/hooks/use-theme';
import { progressByArea, type AreaScope } from '@/lib/areas';
import { filterCommands } from '@/lib/commands';
import { copyToClipboard } from '@/lib/platform';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

const openArea = (id: AreaScope) => router.push({ pathname: '/area/[id]', params: { id } });

export default function LibraryScreen() {
  const t = useTheme();
  const tones = useAreaTones();
  const toast = useToast();
  const { commands, areas, loaded, getArea, toggleFavorite } = useCommands();
  const [query, setQuery] = useState('');

  const progress = useMemo(() => progressByArea(commands), [commands]);
  const unassigned = progress.get('');
  const overall = useMemo(
    () => ({ total: commands.length, practiced: commands.filter((c) => c.stats.attempts > 0).length }),
    [commands],
  );
  const searching = !!query.trim();
  const results = useMemo(
    () => (searching ? filterCommands(commands, { query, category: '', shell: '', favoritesOnly: false }) : []),
    [commands, query, searching],
  );

  const onCopy = useCallback(
    async (text: string) => toast((await copyToClipboard(text)) ? 'Copiado' : 'No se pudo copiar'),
    [toast],
  );
  const onToggleFavorite = useCallback((id: string) => void toggleFavorite(id), [toggleFavorite]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: t.background }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <T variant="title" style={styles.flex}>
            <T variant="title" style={{ color: t.accent, fontFamily: Fonts.mono }}>
              &gt;_{' '}
            </T>
            Biblioteca
          </T>
          <Button label="+ Nuevo" kind="primary" size="sm" onPress={() => router.push('/editor')} />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar en todas las áreas…"
          placeholderTextColor={t.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel="Buscar en todas las áreas"
          style={[styles.search, { backgroundColor: t.surface, borderColor: t.border, color: t.text }]}
        />
      </View>

      {searching ? (
        <FlatList
          data={results}
          keyExtractor={(it) => it.id}
          renderItem={({ item }) => (
            <CommandCard
              item={item}
              areaName={getArea(item.areaId)?.name}
              onToggleFavorite={onToggleFavorite}
              onCopy={onCopy}
            />
          )}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <View style={styles.empty}>
              <T variant="heading">Nada coincide</T>
              <T color="textSecondary">Prueba con otra palabra.</T>
              <Button label="Borrar búsqueda" size="sm" onPress={() => setQuery('')} />
            </View>
          }
        />
      ) : (
        loaded && (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.titleRow}>
              <T variant="heading" style={styles.flex}>
                Áreas
              </T>
              <Button label="+ Nueva área" size="sm" onPress={() => router.push('/area-editor')} />
            </View>
            <View style={styles.grid}>
              {areas.map((a) => (
                <AreaTile
                  key={a.id}
                  name={a.name}
                  description={a.description}
                  symbol={a.symbol}
                  tone={tones[a.color]}
                  progress={progress.get(a.id)}
                  onPress={() => openArea(a.id)}
                />
              ))}
              {unassigned && (
                <AreaTile
                  name="Sin área"
                  description="Comandos que todavía no has organizado"
                  symbol="?"
                  tone={tones.gray}
                  progress={unassigned}
                  onPress={() => openArea('none')}
                />
              )}
              <AreaTile
                name="Todos los comandos"
                description="Todas las áreas juntas"
                symbol="*"
                tone={t.textSecondary}
                progress={overall}
                onPress={() => openArea('all')}
              />
            </View>
          </ScrollView>
        )
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  search: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    gap: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  empty: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.six },
});
