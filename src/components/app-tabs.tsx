import { NativeTabs } from 'expo-router/native-tabs';

import { useTheme } from '@/hooks/use-theme';

export default function AppTabs() {
  const t = useTheme();
  return (
    <NativeTabs
      backgroundColor={t.surface}
      indicatorColor={t.surfaceAlt}
      tintColor={t.accent}
      labelStyle={{ selected: { color: t.text } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Biblioteca</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="terminal" md="terminal" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="practice">
        <NativeTabs.Trigger.Label>Practicar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'graduationcap', selected: 'graduationcap.fill' }} md="school" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="backup">
        <NativeTabs.Trigger.Label>Copia</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="externaldrive" md="backup" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
