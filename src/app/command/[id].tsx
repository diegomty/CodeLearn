import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PartsTable } from '@/components/parts-table';
import { Screen } from '@/components/screen';
import { Badge, Button, Card, CodeBox, CommandText, Field, T } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fillTemplate, statText, varsOf } from '@/lib/commands';
import { confirmAsync, copyToClipboard } from '@/lib/platform';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

export default function CommandDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const toast = useToast();
  const { getById, getArea, loaded, remove, toggleFavorite } = useCommands();
  const [values, setValues] = useState<Record<string, string>>({});
  const item = getById(id);

  if (!item) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Comando' }} />
        {loaded && <T color="textSecondary">Este comando ya no existe.</T>}
      </Screen>
    );
  }

  const area = getArea(item.areaId);
  const vars = varsOf(item.command);
  const filled = fillTemplate(item.command, values);

  const copy = async (text: string) => toast((await copyToClipboard(text)) ? 'Copiado' : 'No se pudo copiar');

  const onDelete = async () => {
    if (await confirmAsync('¿Eliminar comando?', `«${item.title}» se borrará. No se puede deshacer.`, 'Eliminar', true)) {
      await remove(item.id);
      toast('Eliminado');
      router.back();
    }
  };

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              style={styles.headerButton}
              onPress={() => router.push({ pathname: '/editor', params: { id: item.id } })}>
              <T style={{ color: t.accent, fontWeight: '600' }}>Editar</T>
            </Pressable>
          ),
        }}
      />

      <View style={styles.head}>
        <T variant="title" style={styles.flex}>
          {item.title}
        </T>
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={item.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
          onPress={() => toggleFavorite(item.id)}>
          <T style={[styles.star, { color: item.favorite ? t.variable : t.textSecondary }]}>{item.favorite ? '★' : '☆'}</T>
        </Pressable>
      </View>

      <View style={styles.meta}>
        <Badge label={item.shell} tone="shell" />
        {area && <Badge label={area.name} />}
        {!!item.category && <Badge label={item.category} />}
        {item.tags.map((tag) => (
          <Badge key={tag} label={`#${tag}`} />
        ))}
      </View>

      <CodeBox>
        <View style={styles.flex}>
          <CommandText command={item.command} />
        </View>
        <Button label="Copiar" size="sm" onPress={() => copy(item.command)} />
      </CodeBox>

      {!!item.description && <T>{item.description}</T>}

      {vars.length > 0 && (
        <Card>
          <T variant="heading">Rellenar variables</T>
          {vars.map((v) => (
            <Field
              key={v}
              label={v}
              mono
              value={values[v] ?? ''}
              onChangeText={(text) => setValues((prev) => ({ ...prev, [v]: text }))}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              placeholder={`valor de ${v}`}
            />
          ))}
          <CodeBox>
            <View style={styles.flex}>
              <CommandText command={filled} />
            </View>
            <Button label="Copiar" size="sm" kind="primary" onPress={() => copy(filled)} />
          </CodeBox>
        </Card>
      )}

      {item.parts.length > 0 && (
        <Card>
          <T variant="heading">Desglose</T>
          <PartsTable parts={item.parts} />
        </Card>
      )}

      {!!item.notes && (
        <View style={[styles.notes, { borderLeftColor: t.variable, backgroundColor: t.surfaceAlt }]}>
          <T variant="label" color="variable">
            Notas
          </T>
          <T style={styles.notesText}>{item.notes}</T>
        </View>
      )}

      <T variant="small" color="textSecondary" style={{ fontFamily: Fonts.mono }}>
        {statText(item.stats)}
      </T>

      <Button label="Eliminar comando" kind="danger" onPress={onDelete} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  headerButton: { paddingHorizontal: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  star: { fontSize: 28, lineHeight: 32 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  notes: { borderLeftWidth: 3, borderRadius: 6, padding: 10, gap: 2 },
  notesText: { fontSize: 14, lineHeight: 20 },
});
