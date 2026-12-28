import { TabList, TabSlot, TabTrigger, Tabs, type TabListProps, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** En el navegador: barra superior con pestañas en lugar de las pestañas nativas. */
export default function AppTabs() {
  return (
    <Tabs>
      {/* Los TabTrigger deben ser hijos directos de TabList para que el router detecte las pantallas. */}
      <TabList asChild>
        <TopBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Biblioteca</TabButton>
          </TabTrigger>
          <TabTrigger name="practice" href="/practice" asChild>
            <TabButton>Practicar</TabButton>
          </TabTrigger>
          <TabTrigger name="backup" href="/backup" asChild>
            <TabButton>Copia</TabButton>
          </TabTrigger>
        </TopBar>
      </TabList>
      <TabSlot style={{ flex: 1 }} />
    </Tabs>
  );
}

function TopBar({ children, style: _style, ...props }: TabListProps) {
  const t = useTheme();
  return (
    <View {...props} style={[styles.bar, { backgroundColor: t.background, borderColor: t.border }]}>
      <View style={styles.inner}>
        <Text style={[styles.brand, { color: t.text }]}>
          <Text style={{ color: t.accent, fontFamily: Fonts.mono }}>&gt;_ </Text>CodeLearn
        </Text>
        {children}
      </View>
    </View>
  );
}

// `ref` se descarta: su tipo (View) no coincide con el de Pressable y no lo necesitamos.
function TabButton({ children, isFocused, ref: _ref, ...props }: TabTriggerSlotProps) {
  const t = useTheme();
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [styles.tab, isFocused && { backgroundColor: t.surfaceAlt }, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.tabText, { color: isFocused ? t.text : t.textSecondary }]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: 1, alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  brand: { fontWeight: '700', fontSize: 15, marginRight: 'auto' },
  tab: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.sm + 2 },
  tabText: { fontWeight: '600', fontSize: 14 },
});
