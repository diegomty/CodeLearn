import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PartsTable } from '@/components/parts-table';
import { Screen } from '@/components/screen';
import { Badge, Button, Card, Chip, CommandText, T } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { inScope, type AreaScope } from '@/lib/areas';
import {
  categoriesOf,
  diffAnswer,
  hintTokens,
  isCorrectAnswer,
  maxHints,
  pickPracticeRound,
  promptFor,
  varsOf,
  type AnswerDiff,
} from '@/lib/commands';
import { type Command } from '@/lib/types';
import { useCommands } from '@/store/commands-context';

type Result = { id: string; title: string; solved: boolean; clean: boolean };

type Session = {
  queue: string[];
  idx: number;
  results: Result[];
  hint: number;
  failed: boolean;
  /** null mientras se responde; true/false cuando la pregunta terminó (resuelta o revelada). */
  solved: boolean | null;
  diff: AnswerDiff | null;
};

const COUNTS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 0, label: 'Todos' },
];

/** Al llegar desde el botón «Practicar» de un área, se empieza con esa área elegida. */
export default function PracticeScreen() {
  const { area, t } = useLocalSearchParams<{ area?: string; t?: string }>();
  return <Practice key={`${area ?? ''}-${t ?? ''}`} initialScope={area ?? 'all'} />;
}

function Practice({ initialScope }: { initialScope: AreaScope }) {
  const { commands, areas, getById, getArea, recordPractice } = useCommands();
  const [scope, setScope] = useState<AreaScope>(initialScope);
  const [category, setCategory] = useState('');
  const [count, setCount] = useState(5);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [finished, setFinished] = useState(false);

  // Si el área elegida se borra, se vuelve a «Todas».
  const activeScope: AreaScope = scope === 'none' || areas.some((a) => a.id === scope) ? scope : 'all';
  const scoped = useMemo(() => inScope(commands, activeScope), [commands, activeScope]);
  const hasUnassigned = commands.some((c) => c.areaId === null);
  const categories = useMemo(() => categoriesOf(scoped), [scoped]);
  const activeCategory = categories.includes(category) ? category : '';
  const pool = useMemo(
    () => scoped.filter((c) => (!activeCategory || c.category === activeCategory) && (!favoritesOnly || c.favorite)),
    [scoped, activeCategory, favoritesOnly],
  );

  const start = () => {
    const round = pickPracticeRound(pool, count, Date.now());
    setFinished(false);
    setSession({ queue: round.map((c) => c.id), idx: 0, results: [], hint: 0, failed: false, solved: null, diff: null });
  };

  if (session && finished) {
    return <Summary results={session.results} onAgain={start} onSetup={() => setSession(null)} />;
  }

  if (session) {
    const current = getById(session.queue[session.idx]);
    const next = () => {
      if (session.idx + 1 >= session.queue.length) setFinished(true);
      else setSession({ ...session, idx: session.idx + 1, hint: 0, failed: false, solved: null, diff: null });
    };
    if (!current) {
      // El comando se borró a mitad de la sesión: lo saltamos.
      return <Skip onSkip={next} />;
    }
    const finish = (solved: boolean) => {
      const clean = solved && !session.failed && session.hint === 0;
      void recordPractice(current.id, clean);
      setSession({
        ...session,
        solved,
        results: [...session.results, { id: current.id, title: current.title, solved, clean }],
      });
    };
    return (
      <Question
        key={`${session.idx}-${current.id}`}
        cmd={current}
        areaName={getArea(current.areaId)?.name}
        position={session.idx + 1}
        total={session.queue.length}
        session={session}
        onCheck={(answer) => {
          if (isCorrectAnswer(current, answer)) finish(true);
          else setSession({ ...session, failed: true, diff: diffAnswer(current, answer) });
        }}
        onHint={() => setSession({ ...session, hint: Math.min(session.hint + 1, maxHints(current.command)) })}
        onReveal={() => finish(false)}
        onNext={next}
        onQuit={() => setFinished(true)}
      />
    );
  }

  return (
    <Screen>
      <T variant="title">Practicar</T>
      <T color="textSecondary">
        Te muestro para qué sirve un comando y tú lo escribes de memoria. Salen primero los que no has practicado o los que
        más te cuestan.
      </T>

      <View style={styles.group}>
        <T variant="label" color="textSecondary">
          Área
        </T>
        <View style={styles.wrap}>
          <Chip label="Todas las áreas" active={activeScope === 'all'} onPress={() => setScope('all')} />
          {areas.map((a) => (
            <Chip key={a.id} label={a.name} active={activeScope === a.id} onPress={() => setScope(a.id)} />
          ))}
          {hasUnassigned && <Chip label="Sin área" active={activeScope === 'none'} onPress={() => setScope('none')} />}
        </View>
      </View>

      <View style={styles.group}>
        <T variant="label" color="textSecondary">
          Categoría
        </T>
        <View style={styles.wrap}>
          <Chip label="Todas" active={!activeCategory} onPress={() => setCategory('')} />
          {categories.map((c) => (
            <Chip key={c} label={c} active={activeCategory === c} onPress={() => setCategory(c)} />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <T variant="label" color="textSecondary">
          Cuántos comandos
        </T>
        <View style={styles.wrap}>
          {COUNTS.map((o) => (
            <Chip key={o.value} label={o.label} active={count === o.value} onPress={() => setCount(o.value)} />
          ))}
          <Chip label="★ Solo favoritos" active={favoritesOnly} onPress={() => setFavoritesOnly((v) => !v)} />
        </View>
      </View>

      <Button label="Empezar" kind="primary" disabled={!pool.length} onPress={start} />
      <T variant="small" color="textSecondary">
        {pool.length
          ? `${pool.length} ${pool.length === 1 ? 'comando disponible' : 'comandos disponibles'}`
          : 'No hay comandos con esos filtros.'}
      </T>
    </Screen>
  );
}

type QuestionProps = {
  cmd: Command;
  areaName?: string;
  position: number;
  total: number;
  session: Session;
  onCheck: (answer: string) => void;
  onHint: () => void;
  onReveal: () => void;
  onNext: () => void;
  onQuit: () => void;
};

function Question({ cmd, areaName, position, total, session, onCheck, onHint, onReveal, onNext, onQuit }: QuestionProps) {
  const t = useTheme();
  const [answer, setAnswer] = useState('');
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const vars = varsOf(cmd.command);
  const answered = session.solved !== null;
  const clean = session.solved && !session.failed && session.hint === 0;
  const max = maxHints(cmd.command);

  const check = () => {
    if (!answer.trim() || answered) return;
    onCheck(answer);
    inputRef.current?.focus();
  };

  return (
    <Screen>
      <View style={styles.progressRow}>
        <T variant="small" color="textSecondary">
          Comando {position} de {total}
        </T>
        <Button label="Terminar" kind="ghost" size="sm" onPress={onQuit} />
      </View>
      <View style={[styles.bar, { backgroundColor: t.surfaceAlt }]}>
        <View style={[styles.barFill, { backgroundColor: t.accent, width: `${((position - 1) / total) * 100}%` }]} />
      </View>

      <Card>
        <View style={styles.wrap}>
          <Badge label={cmd.shell} tone="shell" />
          {!!areaName && <Badge label={areaName} />}
          {!!cmd.category && <Badge label={cmd.category} />}
        </View>
        <T variant="heading" style={styles.qTitle}>
          {cmd.title}
        </T>
        {!!cmd.description && <T>{cmd.description}</T>}
        {vars.length > 0 && (
          <T color="textSecondary">
            Usa el valor que quieras para:{' '}
            {vars.map((v, i) => (
              <Text key={v} style={{ color: t.variable, fontFamily: Fonts.mono }}>
                {v}
                {i < vars.length - 1 ? ', ' : ''}
              </Text>
            ))}
          </T>
        )}

        <View style={[styles.prompt, { backgroundColor: t.codeBackground, borderColor: answered ? t.border : t.accent }]}>
          <T style={[styles.promptSign, { color: t.accent }]}>{promptFor(cmd.shell)}</T>
          <TextInput
            ref={inputRef}
            value={answer}
            onChangeText={setAnswer}
            onSubmitEditing={check}
            editable={!answered}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            submitBehavior="submit"
            returnKeyType="done"
            placeholder="escribe el comando…"
            placeholderTextColor={t.textSecondary}
            accessibilityLabel="Escribe el comando"
            style={[styles.promptInput, { color: t.text }]}
          />
        </View>

        {!answered && session.diff && (
          <View style={[styles.feedback, { backgroundColor: t.badBackground }]}>
            <T style={styles.bold}>
              Todavía no.
              {session.diff.missing > 0 && ` Faltan ${session.diff.missing} parte(s).`}
              {session.diff.missing < 0 && ` Sobran ${-session.diff.missing} parte(s).`} En verde lo que está en su sitio:
            </T>
            <View style={styles.tokens}>
              {session.diff.tokens.map((tok, i) => (
                <Text
                  key={i}
                  style={[
                    styles.token,
                    { color: tok.ok ? t.accent : t.danger, backgroundColor: tok.ok ? t.okBackground : t.badBackground },
                    !tok.ok && styles.tokenBad,
                  ]}>
                  {tok.text}
                </Text>
              ))}
            </View>
          </View>
        )}

        {!answered && session.hint > 0 && (
          <View style={[styles.feedback, { backgroundColor: t.surfaceAlt }]}>
            <T style={styles.bold}>
              Pista {session.hint}/{max}
            </T>
            <View style={styles.tokens}>
              {hintTokens(cmd.command, session.hint).map((tok, i) => (
                <Text key={i} style={[styles.token, { color: tok.hidden ? t.textSecondary : t.text }]}>
                  {tok.text}
                </Text>
              ))}
            </View>
          </View>
        )}

        {answered && (
          <View style={[styles.feedback, { backgroundColor: session.solved ? t.okBackground : t.surfaceAlt }]}>
            <T style={styles.bold}>{clean ? '¡Correcto a la primera!' : session.solved ? 'Correcto.' : 'Esta era la respuesta:'}</T>
            <CommandText command={cmd.command} />
            {cmd.parts.length > 0 && (
              <View style={styles.answerParts}>
                <PartsTable parts={cmd.parts} />
              </View>
            )}
            {!!cmd.notes && (
              <T variant="small" color="textSecondary">
                {cmd.notes}
              </T>
            )}
          </View>
        )}

        <View style={styles.wrap}>
          {answered ? (
            <Button label={position === total ? 'Ver resultados' : 'Siguiente'} kind="primary" onPress={onNext} />
          ) : (
            <>
              <Button label="Comprobar" kind="primary" disabled={!answer.trim()} onPress={check} />
              <Button label="Pista" disabled={session.hint >= max} onPress={onHint} />
              <Button label="Ver respuesta" kind="ghost" onPress={onReveal} />
            </>
          )}
        </View>
      </Card>
    </Screen>
  );
}

function Summary({ results, onAgain, onSetup }: { results: Result[]; onAgain: () => void; onSetup: () => void }) {
  const t = useTheme();
  const clean = results.filter((r) => r.clean).length;
  return (
    <Screen>
      <T variant="title">Sesión terminada</T>
      {results.length ? (
        <Card>
          <T style={[styles.score, { color: t.accent }]}>
            {clean}/{results.length}
          </T>
          <T color="textSecondary">a la primera, sin pistas</T>
          <View style={styles.results}>
            {results.map((r, i) => (
              <View key={`${i}-${r.id}`} style={styles.resultRow}>
                <T>{r.clean ? '✅' : r.solved ? '🟡' : '❌'}</T>
                <T style={styles.flex}>{r.title}</T>
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <T color="textSecondary">No respondiste ningún comando.</T>
      )}
      <View style={styles.wrap}>
        <Button label="Otra ronda" kind="primary" onPress={onAgain} />
        <Button label="Cambiar opciones" onPress={onSetup} />
      </View>
    </Screen>
  );
}

function Skip({ onSkip }: { onSkip: () => void }) {
  return (
    <Screen>
      <T color="textSecondary">Este comando se eliminó durante la sesión.</T>
      <Button label="Siguiente" kind="primary" onPress={onSkip} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  group: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: '100%' },
  qTitle: { fontSize: 20, lineHeight: 26 },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md - 2,
    paddingHorizontal: 12,
    marginTop: Spacing.two,
  },
  promptSign: { fontFamily: Fonts.mono },
  // outlineWidth: en web el borde verde del recuadro ya indica el foco.
  promptInput: { flex: 1, fontFamily: Fonts.mono, fontSize: 16, paddingVertical: 12, outlineWidth: 0 },
  feedback: { borderRadius: Radius.md - 2, padding: 12, gap: Spacing.two },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  token: { fontFamily: Fonts.mono, fontSize: 14, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 4 },
  tokenBad: { textDecorationLine: 'underline' },
  answerParts: { marginTop: Spacing.one },
  score: { fontSize: 36, fontWeight: '700', fontFamily: Fonts.mono },
  results: { gap: 6, marginTop: Spacing.two },
  resultRow: { flexDirection: 'row', gap: Spacing.two },
});
