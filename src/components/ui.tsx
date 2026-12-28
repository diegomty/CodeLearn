import { type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { Fonts, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { segments } from '@/lib/commands';

type TProps = TextProps & {
  color?: ThemeColor;
  variant?: 'body' | 'title' | 'heading' | 'small' | 'label' | 'mono';
};

export function T({ color = 'text', variant = 'body', style, ...rest }: TProps) {
  const t = useTheme();
  return <Text {...rest} style={[styles[variant], { color: t[color] }, style]} />;
}

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, kind = 'secondary', size = 'md', style, disabled, ...rest }: ButtonProps) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.accent : kind === 'secondary' ? t.surface : 'transparent';
  const fg = kind === 'primary' ? t.onAccent : kind === 'danger' ? t.danger : t.text;
  const border = kind === 'primary' ? t.accent : kind === 'ghost' ? 'transparent' : t.border;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        { backgroundColor: bg, borderColor: border },
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.7 },
        style,
      ]}>
      <Text style={[styles.buttonText, size === 'sm' && styles.buttonTextSm, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: active ? t.text : t.border, backgroundColor: active ? t.text : 'transparent' },
        pressed && { opacity: 0.7 },
      ]}>
      <Text style={[styles.chipText, { color: active ? t.background : t.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'shell' }) {
  const t = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: t.surfaceAlt }]}>
      <Text
        style={[
          styles.badgeText,
          { color: tone === 'shell' ? t.accent : t.textSecondary },
          tone === 'shell' && { fontFamily: Fonts.mono },
        ]}>
        {label}
      </Text>
    </View>
  );
}

/** Muestra un comando en monoespaciado, con las `{{variables}}` resaltadas. */
export function CommandText({ command, numberOfLines }: { command: string; numberOfLines?: number }) {
  const t = useTheme();
  return (
    <Text style={[styles.mono, { color: t.text }]} numberOfLines={numberOfLines} selectable>
      {segments(command).map((s, i) => (
        <Text key={i} style={s.isVar ? { color: t.variable } : undefined}>
          {s.text}
        </Text>
      ))}
    </Text>
  );
}

export function CodeBox({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.codeBox, { backgroundColor: t.codeBackground, borderColor: t.border }, style]}>{children}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, style]}>{children}</View>;
}

type FieldProps = TextInputProps & { label?: string; hint?: string; mono?: boolean };

export function Field({ label, hint, mono, style, multiline, ...rest }: FieldProps) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      {label && <T variant="label" color="textSecondary">{label}</T>}
      <TextInput
        placeholderTextColor={t.textSecondary}
        multiline={multiline}
        {...rest}
        style={[
          styles.input,
          { backgroundColor: t.background, borderColor: t.border, color: t.text },
          mono && { fontFamily: Fonts.mono },
          multiline && styles.inputMultiline,
          style,
        ]}
      />
      {hint && <T variant="small" color="textSecondary">{hint}</T>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 22 },
  title: { fontSize: 26, fontWeight: '700' },
  heading: { fontSize: 17, fontWeight: '700', lineHeight: 23 },
  small: { fontSize: 12, lineHeight: 17 },
  label: { fontSize: 13, fontWeight: '600' },
  mono: { fontFamily: Fonts.mono, fontSize: 14, lineHeight: 20 },
  button: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSm: { minHeight: 34, paddingHorizontal: Spacing.two + 2 },
  buttonText: { fontSize: 15, fontWeight: '600' },
  buttonTextSm: { fontSize: 13 },
  chip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '500' },
  badge: { borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12 },
  codeBox: {
    borderWidth: 1,
    borderRadius: Radius.md - 2,
    padding: Spacing.two + 2,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  card: { borderWidth: 1, borderRadius: Radius.md, padding: 14, gap: Spacing.two },
  field: { gap: Spacing.one },
  input: { borderWidth: 1, borderRadius: Radius.md - 2, paddingHorizontal: 11, paddingVertical: 9, fontSize: 16 },
  inputMultiline: { minHeight: 64, textAlignVertical: 'top' },
});
