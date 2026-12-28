import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Chip, Field, T } from '@/components/ui';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { categoriesOf, parseTags, tokenize } from '@/lib/commands';
import { SHELLS, type CommandPart, type Shell } from '@/lib/types';
import { useCommands } from '@/store/commands-context';
import { useToast } from '@/store/toast-context';

type PartRow = CommandPart & { key: number };

// Clave estable para cada fila del desglose (para que React no confunda filas al borrar).
let partKeySeq = 0;
const newPartKey = () => partKeySeq++;

export default function EditorScreen() {
  const { id, area } = useLocalSearchParams<{ id?: string; area?: string }>();
  const t = useTheme();
  const toast = useToast();
  const { commands, areas, getById, getArea, save } = useCommands();
  const existing = id ? getById(id) : undefined;

  const [areaId, setAreaId] = useState<string | null>(existing ? existing.areaId : (area ?? null));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [command, setCommand] = useState(existing?.command ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  const [shell, setShell] = useState<Shell>(existing?.shell ?? 'Bash');
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [parts, setParts] = useState<PartRow[]>(() => (existing?.parts ?? []).map((p) => ({ ...p, key: newPartKey() })));
  const [saving, setSaving] = useState(false);

  // Solo las categorías del área elegida, para no mezclar temas.
  const categories = useMemo(() => categoriesOf(commands.filter((c) => c.areaId === areaId)), [commands, areaId]);
  const canSave = !!title.trim() && !!command.trim() && !saving;

  const updatePart = (key: number, patch: Partial<CommandPart>) =>
    setParts((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const generateParts = () => {
    const tokens = tokenize(command);
    if (!tokens.length) {
      toast('Escribe primero el comando');
      return;
    }
    // Conserva lo que ya hubieras explicado de las partes que se repiten.
    const known = new Map(parts.map((p) => [p.token.trim(), p.meaning]));
    setParts(tokens.map((token) => ({ token, meaning: known.get(token) ?? '', key: newPartKey() })));
  };

  const onSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await save(
        {
          areaId: getArea(areaId)?.id ?? null,
          title: title.trim(),
          command: command.trim(),
          description: description.trim(),
          category: category.trim(),
          shell,
          tags: parseTags(tags),
          parts: parts
            .map((p) => ({ token: p.token.trim(), meaning: p.meaning.trim() }))
            .filter((p) => p.token),
          notes: notes.trim(),
        },
        existing?.id,
      );
      toast('Guardado');
      router.back();
    } catch {
      toast('No se pudo guardar');
      setSaving(false);
    }
  };

  const monoInput = [styles.input, { backgroundColor: t.background, borderColor: t.border, color: t.text, fontFamily: Fonts.mono }];

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: t.surface }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Editar comando' : 'Nuevo comando' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.group}>
          <T variant="label" color="textSecondary">
            Área
          </T>
          <View style={styles.wrap}>
            {areas.map((a) => (
              <Chip key={a.id} label={a.name} active={areaId === a.id} onPress={() => setAreaId(a.id)} />
            ))}
            <Chip label="Sin área" active={areaId === null} onPress={() => setAreaId(null)} />
            <Chip label="+ Nueva área" active={false} onPress={() => router.push('/area-editor')} />
          </View>
        </View>

        <Field label="Nombre" value={title} onChangeText={setTitle} maxLength={120} placeholder="Ej: Escanear puertos de un host" />

        <Field
          label="Comando"
          value={command}
          onChangeText={setCommand}
          mono
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder="nmap -sV -p- {{ip}}"
          hint="Escribe {{nombre}} en las partes que cambian cada vez (IP, archivo, usuario…)."
        />

        <Field
          label="¿Para qué sirve?"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Explícalo con tus palabras: qué hace y cuándo lo usarías"
        />

        <View style={styles.group}>
          <T variant="label" color="textSecondary">
            Terminal / lenguaje
          </T>
          <View style={styles.wrap}>
            {SHELLS.map((s) => (
              <Chip key={s} label={s} active={shell === s} onPress={() => setShell(s)} />
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <Field label="Categoría" value={category} onChangeText={setCategory} placeholder="Redes, Archivos, Git…" />
          {categories.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row}>
              {categories.map((c) => (
                <Chip key={c} label={c} active={category.trim() === c} onPress={() => setCategory(c)} />
              ))}
            </ScrollView>
          )}
        </View>

        <Field label="Etiquetas" value={tags} onChangeText={setTags} autoCapitalize="none" placeholder="separadas por comas: nmap, puertos" />

        <View style={[styles.parts, { borderColor: t.border }]}>
          <T variant="label" color="textSecondary">
            Desglose: qué significa cada parte
          </T>
          {parts.map((p) => (
            <View key={p.key} style={styles.partRow}>
              <View style={styles.partInputs}>
                <TextInput
                  value={p.token}
                  onChangeText={(token) => updatePart(p.key, { token })}
                  placeholder="parte"
                  placeholderTextColor={t.textSecondary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  accessibilityLabel="Parte del comando"
                  style={monoInput}
                />
                <TextInput
                  value={p.meaning}
                  onChangeText={(meaning) => updatePart(p.key, { meaning })}
                  placeholder="qué significa"
                  placeholderTextColor={t.textSecondary}
                  accessibilityLabel="Significado"
                  style={[styles.input, { backgroundColor: t.background, borderColor: t.border, color: t.text }]}
                />
              </View>
              <Button
                label="✕"
                kind="ghost"
                size="sm"
                accessibilityLabel="Quitar fila"
                onPress={() => setParts((prev) => prev.filter((x) => x.key !== p.key))}
              />
            </View>
          ))}
          <View style={styles.wrap}>
            <Button label="Generar desde el comando" size="sm" onPress={generateParts} />
            <Button
              label="+ Añadir fila"
              size="sm"
              kind="ghost"
              onPress={() => setParts((prev) => [...prev, { token: '', meaning: '', key: newPartKey() }])}
            />
          </View>
        </View>

        <Field label="Notas" value={notes} onChangeText={setNotes} multiline placeholder="Advertencias, salida esperada, errores típicos…" />

        <View style={styles.actions}>
          <Button label="Cancelar" kind="ghost" onPress={() => router.back()} />
          <Button label={saving ? 'Guardando…' : 'Guardar'} kind="primary" disabled={!canSave} onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    gap: 14,
  },
  group: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { gap: 6 },
  parts: { borderWidth: 1, borderRadius: Radius.md, padding: 12, gap: 10 },
  partRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  partInputs: { flex: 1, gap: 6 },
  input: { borderWidth: 1, borderRadius: Radius.sm + 2, paddingHorizontal: 10, paddingVertical: 8, fontSize: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two, marginTop: Spacing.two },
});
