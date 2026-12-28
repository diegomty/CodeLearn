import { SQLiteProvider } from 'expo-sqlite';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, T } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/db/migrations';
import { useTheme } from '@/hooks/use-theme';

const MAX_AUTO_RETRIES = 6;

/**
 * Abre la base de datos y reintenta si falla.
 * En el navegador, al recargar, la pestaña anterior puede tardar un momento en soltar el archivo.
 */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const t = useTheme();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onError = (e: Error) => {
    if (attempt < MAX_AUTO_RETRIES) {
      timer.current = setTimeout(() => setAttempt((a) => a + 1), 400 * (attempt + 1));
    } else {
      setError(e);
    }
  };

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: t.background }]}>
        <T variant="heading">No se pudo abrir la base de datos</T>
        <T color="textSecondary" style={styles.text}>
          {error.message}
        </T>
        <Button
          label="Reintentar"
          kind="primary"
          onPress={() => {
            setError(null);
            setAttempt(0);
          }}
        />
      </View>
    );
  }

  return (
    <SQLiteProvider key={attempt} databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded} onError={onError}>
      {children}
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four },
  text: { textAlign: 'center' },
});
