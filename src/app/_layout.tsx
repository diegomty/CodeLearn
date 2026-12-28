import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DatabaseGate } from '@/components/database-gate';
import { Colors } from '@/constants/theme';
import { CommandsProvider } from '@/store/commands-context';
import { ToastProvider } from '@/store/toast-context';

export default function RootLayout() {
  const scheme = useColorScheme() === 'light' ? 'light' : 'dark';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.surface, text: c.text, border: c.border, primary: c.accent },
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navTheme}>
        <DatabaseGate>
          <CommandsProvider>
            <ToastProvider>
              <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
              <Stack screenOptions={{ headerTintColor: c.accent, headerTitleStyle: { color: c.text } }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="area/[id]" options={{ title: 'Área' }} />
                <Stack.Screen name="area-editor" options={{ presentation: 'modal', title: 'Nueva área' }} />
                <Stack.Screen name="command/[id]" options={{ title: 'Comando' }} />
                <Stack.Screen name="editor" options={{ presentation: 'modal', title: 'Nuevo comando' }} />
              </Stack>
            </ToastProvider>
          </CommandsProvider>
        </DatabaseGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
