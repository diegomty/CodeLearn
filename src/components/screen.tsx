import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = ScrollViewProps & {
  children: ReactNode;
  /** Bordes que respetan la zona segura. Las pantallas con cabecera de Stack no necesitan 'top'. */
  edges?: Edge[];
  scroll?: boolean;
};

/** Contenedor de pantalla: fondo del tema, zona segura y ancho máximo en pantallas grandes. */
export function Screen({ children, edges = ['top', 'left', 'right'], scroll = true, contentContainerStyle, ...rest }: Props) {
  const t = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: t.background }]}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, contentContainerStyle]}
          {...rest}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
});
