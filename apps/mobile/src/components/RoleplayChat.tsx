import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlatIcon } from './FlatIcons';
import type { QuickRoleplayMission, SupportedLocale } from '@lingopulse/shared';
import { Text, TextInput } from '../i18n';
import { sayEnglish, stopNeural } from '../services/neuralTts';
import { sendRoleplayTurn, type RoleplayLine } from '../services/roleplay';
import { playSfx } from '../services/sfx';
import { AiThinking } from './AiThinking';
import { RecorderPanel } from './RecorderPanel';
import { PressableScale } from './motion';
import { Badge, Button, Card, ProgressBar, Title } from './ui';
import { THEME, TYPE } from '../theme/colors';

/**
 * Conversación de roleplay con IA: el personaje responde a lo que dices (voz o texto),
 * mete un imprevisto y cierra la escena. Debajo de tus mensajes aparece un consejo breve si
 * algo se puede decir mejor. Al terminar se puntúa por la misión cumplida y las frases usadas.
 */
export function RoleplayChat({
  mission,
  locale,
  onFinish,
  onExit,
}: {
  mission: QuickRoleplayMission;
  locale: SupportedLocale;
  onFinish: (result: { score: number; speakingSec: number; usedPhrases: string[] }) => void;
  onExit: () => void;
}) {
  const [lines, setLines] = useState<RoleplayLine[]>([{ role: 'npc', text: mission.openingLineEn }]);
  const [tips, setTips] = useState<Record<number, string>>({});
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [used, setUsed] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [recorderKey, setRecorderKey] = useState(0);
  const speakingSec = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    sayEnglish(mission.openingLineEn, locale);
    return () => {
      mounted.current = false;
      stopNeural();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission.id]);

  const send = async (raw: string, voicedSec = 0) => {
    const text = raw.trim();
    if (!text || thinking || done) return;
    speakingSec.current += voicedSec;
    const history = lines;
    const learnerIndex = history.length;
    setLines([...history, { role: 'learner', text }]);
    setDraft('');
    setThinking(true);
    let r: Awaited<ReturnType<typeof sendRoleplayTurn>>;
    try {
      r = await sendRoleplayTurn(mission, history, text);
    } catch {
      setThinking(false);
      return;
    }
    if (!mounted.current) return;
    setThinking(false);
    setLines((prev) => [...prev, { role: 'npc', text: r.reply }]);
    if (r.tip) setTips((t) => ({ ...t, [learnerIndex]: r.tip! }));
    setUsed(r.usedPhrases);
    setProgress(r.progress);
    setRecorderKey((k) => k + 1);
    sayEnglish(r.reply, locale);
    if (r.done) {
      setDone(true);
      playSfx('fanfare');
      const turns = history.filter((l) => l.role === 'learner').length + 1;
      const phraseShare = mission.targetPhrases.length ? r.usedPhrases.length / mission.targetPhrases.length : 1;
      const score = Math.min(100, Math.round(55 + 30 * phraseShare + Math.min(15, turns * 5)));
      onFinish({ score, speakingSec: speakingSec.current, usedPhrases: r.usedPhrases });
    } else {
      playSfx('correct');
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.header}>
        <Title>{mission.title}</Title>
        <Button label="Salir" small variant="secondary" icon="close" onPress={onExit} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <FlatIcon name="target" size={15} color={THEME.violet} />
        <Text style={[TYPE.footnote, { flex: 1 }]}>{mission.scenarioEs}</Text>
      </View>
      <ProgressBar value={done ? 1 : Math.max(0.05, progress / 100)} color={THEME.violet} />

      <View style={styles.phrases}>
        {mission.targetPhrases.map((p) => {
          const ok = used.includes(p);
          return (
            <PressableScale key={p} hapticKind="light" onPress={() => sayEnglish(p, locale)}>
              <Badge label={p} icon={ok ? 'checkmark-circle' : 'add-circle-outline'} color={ok ? THEME.green : THEME.violet} bg={ok ? '#EAF8EF' : '#F3F0FF'} />
            </PressableScale>
          );
        })}
      </View>

      <View style={{ gap: 8 }}>
        {lines.map((l, i) => (
          <View key={i} style={{ gap: 4 }}>
            <View style={[styles.bubble, l.role === 'learner' ? styles.learner : styles.npc]}>
              {l.role === 'npc' ? (
                <View style={styles.npcHead}>
                  <Text style={styles.who}>{mission.rolePersona.split('·')[0]!.trim()}</Text>
                  <PressableScale hapticKind="light" onPress={() => sayEnglish(l.text, locale)} accessibilityLabel="Escuchar">
                    <FlatIcon name="volume" size={16} color={THEME.violet} />
                  </PressableScale>
                </View>
              ) : null}
              <Text style={[styles.text, l.role === 'learner' && { color: '#FFFFFF' }]}>{l.text}</Text>
            </View>
            {tips[i] ? (
              <View style={styles.tip}>
                <FlatIcon name="bulb" size={14} color={THEME.goldBright} />
                <Text style={styles.tipText}>{tips[i]}</Text>
              </View>
            ) : null}
          </View>
        ))}
        {thinking ? <AiThinking label="Pensando la respuesta" /> : null}
      </View>

      {done ? (
        <View style={styles.doneBox}>
          <FlatIcon name="trophy" size={22} color={THEME.goldBright} />
          <Text style={[TYPE.headline, { flex: 1 }]}>¡Misión cumplida!</Text>
          <Button label="Otra misión" small icon="map" onPress={onExit} />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <RecorderPanel
            key={recorderKey}
            locale={locale}
            hint="Responde en voz alta"
            onResult={(out) => void send(out.transcript, out.typed ? 0 : out.metrics.voicedMs / 1000)}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="O escribe tu respuesta…"
              placeholderTextColor={THEME.ink3}
              style={styles.input}
              onSubmitEditing={() => void send(draft)}
              returnKeyType="send"
              editable={!thinking}
            />
            <PressableScale
              hapticKind="select"
              onPress={() => void send(draft)}
              disabled={!draft.trim() || thinking}
              style={[styles.sendBtn, (!draft.trim() || thinking) && { opacity: 0.4 }]}
              accessibilityLabel="Enviar"
            >
              <FlatIcon name="arrow-up" size={20} color="#FFFFFF" />
            </PressableScale>
          </View>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  phrases: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bubble: { borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, maxWidth: '88%', gap: 4 },
  npc: { backgroundColor: THEME.fill, alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  learner: { backgroundColor: THEME.blue, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  npcHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  who: { fontSize: 12, fontWeight: '800', color: THEME.ink2 },
  text: { fontSize: 15.5, lineHeight: 21, color: THEME.ink },
  tip: { flexDirection: 'row', gap: 6, alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: '#FFF8E6', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 },
  tipText: { flex: 1, fontSize: 13, lineHeight: 18, color: THEME.ink },
  doneBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF8E6', borderRadius: 14, padding: 12 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderWidth: 1.5, borderColor: THEME.fill2, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15.5, color: THEME.ink },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: THEME.blue, alignItems: 'center', justifyContent: 'center' },
});
