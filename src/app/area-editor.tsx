import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AreaTile } from '@/components/area-tile';
import { Button, Chip, Field, T } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAreaTones, useTheme } from '@/hooks/use-theme';
import { AREA_SYMBOLS, areaNameError } from '@/lib/areas';
import { confirmAsync } from '@/lib/platform';
import { AREA_COLORS, type AreaColor } from '@/lib/types';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

const COLOR_NAMES: Record<AreaColor, string> = {
  green: 'Verde',
  blue: 'Azul',
  amber: 'Ámbar',
  purple: 'Morado',
  teal: 'Turquesa',
  pink: 'Rosa',
  red: 'Rojo',
  gray: 'Gris',
};

export default function AreaEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { loaded, getArea } = useCommands();
  const existing = getArea(id ?? null);
  // El formulario se monta cuando el área ya está cargada (p. ej. al recargar la página).
  if (id && !existing) return loaded ? <T>Esta área ya no existe.</T> : null;
  return <AreaForm key={id ?? 'nueva'} id={id} />;
}

function AreaForm({ id }: { id?: string }) {
  const t = useTheme();
  const tones = useAreaTones();
  const toast = useToast();
  const { areas, commands, getArea, saveArea, removeArea } = useCommands();
  const existing = getArea(id ?? null);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [color, setColor] = useState<AreaColor>(
    existing?.color ?? AREA_COLORS.find((c) => !areas.some((a) => a.color === c)) ?? 'gray',
  );
  const [symbol, setSymbol] = useState(existing?.symbol ?? '>_');
  const [busy, setBusy] = useState(false);

  const count = id ? commands.filter((c) => c.areaId === id).length : 0;
  const error = areaNameError(name, areas, id);

  const onSave = async () => {
    if (error || busy) return;
    setBusy(true);
    try {
      await saveArea({ name, description, color, symbol }, id);
      toast('Área guardada');
      router.back();
    } catch {
      toast('No se pudo guardar');
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!id) return;
    const what = count ? ` Sus ${count} comandos no se borran: pasan a «Sin área».` : '';
    if (!(await confirmAsync('¿Eliminar área?', `«${existing?.name}» se borrará.${what}`, 'Eliminar', true))) return;
    setBusy(true);
    try {
      await removeArea(id);
      toast('Área eliminada');
      if (router.canDismiss()) router.dismissAll();
      else router.replace('/');
    } catch {
      toast('No se pudo eliminar');
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: t.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: id ? 'Editar área' : 'Nueva área' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.preview}>
          <AreaTile
            name={name.trim() || 'Nombre del área'}
            description={description.trim()}
            symbol={symbol}
            tone={tones[color]}
            progress={{ total: count, practiced: 0 }}
            onPress={() => {}}
          />
        </View>

        <Field
          label="Nombre del área"
          value={name}
          onChangeText={setName}
          maxLength={60}
          placeholder="Ej: Git, Docker, Bases de datos…"
          hint={name.trim() ? (error ?? undefined) : undefined}
        />
        <Field
          label="Descripción (opcional)"
          value={description}
          onChangeText={setDescription}
          maxLength={120}
          placeholder="Qué tipo de comandos guardas aquí"
        />

        <View style={styles.group}>
          <T variant="label" color="textSecondary">
            Color
          </T>
          <View style={styles.wrap}>
            {AREA_COLORS.map((c) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={COLOR_NAMES[c]}
                accessibilityState={{ selected: color === c }}
                onPress={() => setColor(c)}
                style={[styles.swatch, { borderColor: color === c ? t.text : 'transparent' }]}>
                <View style={[styles.swatchInner, { backgroundColor: tones[c] }]} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <T variant="label" color="textSecondary">
            Símbolo
          </T>
          <View style={styles.wrap}>
            {AREA_SYMBOLS.map((s) => (
              <Chip key={s} label={s} active={symbol === s} onPress={() => setSymbol(s)} />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          {id && <Button label="Eliminar área" kind="danger" disabled={busy} onPress={onDelete} />}
          <View style={styles.flex} />
          <Button label="Cancelar" kind="ghost" onPress={() => router.back()} />
          <Button label="Guardar" kind="primary" disabled={!!error || busy} onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  preview: { flexDirection: 'row', pointerEvents: 'none' },
  group: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  swatch: { width: 44, height: 44, borderRadius: Radius.pill, borderWidth: 2, padding: 4 },
  swatchInner: { flex: 1, borderRadius: Radius.pill },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.two },
});
