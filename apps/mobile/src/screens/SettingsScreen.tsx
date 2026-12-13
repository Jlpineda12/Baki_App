import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { CEFR_LEVEL_META, CEFR_LEVELS } from '@lingopulse/shared';
import { Text, TextInput } from '../i18n';
import { useGame } from '../context/GameContext';
import { useAppState } from '../context/AppStateContext';
import { BakiBuddy } from '../components/BakiBuddy';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import { PressableScale, Reveal } from '../components/motion';
import { Badge, Card, Chip, ui } from '../components/ui';
import { displayPetName, levelFromXp } from '../game/pet';
import { hasAiConsent, revokeAiConsent } from '../services/aiConsent';
import { neuralTtsAvailable, sayEnglish } from '../services/neuralTts';
import { recheckServer, useServerReachable } from '../services/serverStatus';
import { isSfxMuted, playSfx, toggleSfxMuted } from '../services/sfx';
import { setVoicePrefs, useVoicePrefs, VOICE_SPEEDS } from '../services/voicePrefs';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';
const GOALS = [2, 3, 5];

function SettingsRow({
  icon,
  iconBg = PASTEL.violet,
  iconColor = '#6D4AFF',
  label,
  hint,
  onPress,
  danger,
}: {
  icon: string;
  iconBg?: string;
  iconColor?: string;
  label: string;
  hint?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <PressableScale onPress={onPress} hapticKind="select" style={styles.row} accessibilityLabel={label}>
      <View style={[styles.rowIcon, { backgroundColor: danger ? PASTEL.blush : iconBg }]}>
        <FlatIcon name={resolveFlatIcon(icon)} size={18} color={danger ? THEME.red : iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, danger && { color: THEME.red }]}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <FlatIcon name="chevron-right" size={16} color={THEME.ink3} />
    </PressableScale>
  );
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.optionRow}>
      <Text style={styles.optionLabel}>{label}</Text>
      <View style={styles.optionChips}>{children}</View>
    </View>
  );
}

/**
 * Ajustes limpios de Baki (estilo Headspace / Ahead):
 * - Tarjeta de perfil con tu Baki, nivel CEFR fijo, XP y racha.
 * - Preferencias de voz, acento (sin emojis de bandera), sonidos y meta diaria.
 * - Privacidad, soporte y eliminación segura con botones cómodos.
 */
export function SettingsScreen() {
  const { goBack, currentAccount, pet, petStage, progress, setLevel, streakView, logout, deleteAccount, replayTutorial, openScreen, setTab } = useGame();
  const [consent, setConsent] = useState<boolean | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    void hasAiConsent().then(setConsent);
  }, []);

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const levelMeta = CEFR_LEVEL_META[progress.level];
  const petName = displayPetName(pet.name);
  const playerLvl = levelFromXp(progress.xp);

  return (
    <View style={ui.screen}>
      {/* Cabecera limpia de pantalla completa */}
      <View style={styles.topBar}>
        <PressableScale onPress={goBack} style={styles.backBtn} accessibilityLabel="Volver">
          <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
        </PressableScale>
        <Text style={styles.topTitle}>Ajustes</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tarjeta de perfil con Baki */}
      <Reveal index={0}>
        <View style={styles.profileCard}>
          <View style={styles.profileBaki}>
            <BakiBuddy config={pet} stage={petStage.stage} size={78} showVoiceDots={false} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.profileName}>{currentAccount?.playerName ?? 'Estudiante'}</Text>
            <Text style={styles.profileSub}>
              Con {petName} · Nivel {playerLvl} · {progress.xp} XP
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              <Badge label={`${progress.level} · ${levelMeta.titleEs.split('·')[1]?.trim() ?? levelMeta.titleEs}`} color="#6D4AFF" bg="#FFFFFF" icon="crown" />
              <Badge label={`${streakView.streak}d racha`} color="#D95B00" bg={PASTEL.butter} icon="flame" />
            </View>
          </View>
        </View>
      </Reveal>

      {/* Selector de nivel CEFR */}
      <Reveal index={1}>
        <Card style={{ gap: 10 }}>
          <Text style={styles.cardHeading}>Nivel de inglés (CEFR)</Text>
          <View style={styles.optionChips}>
            {CEFR_LEVELS.map((lvl) => (
              <Chip
                key={lvl}
                label={lvl}
                active={progress.level === lvl}
                onPress={() => {
                  setLevel(lvl);
                  playSfx('tap');
                }}
              />
            ))}
          </View>
        </Card>
      </Reveal>

      {/* Voz, audio y meta diaria */}
      <Reveal index={1}>
        <VoiceAndGoalCard />
      </Reveal>

      {/* Cuenta y experiencia */}
      <Reveal index={2}>
        <Card style={{ gap: 4 }}>
          <Text style={styles.cardHeading}>Tu cuenta</Text>
          <SettingsRow
            icon="compass"
            iconBg={PASTEL.mint}
            iconColor={THEME.green}
            label="Ver guía rápida"
            hint="Repasa cómo funciona tu ruta y tu compañero."
            onPress={() => {
              replayTutorial();
              goBack();
              setTab('home');
            }}
          />
          <SettingsRow
            icon="user"
            iconBg={PASTEL.sky}
            iconColor={THEME.blue}
            label="Cambiar de perfil"
            hint="Tu progreso queda guardado en este dispositivo."
            onPress={logout}
          />
        </Card>
      </Reveal>

      {/* Privacidad */}
      <Reveal index={3}>
        <Card style={{ gap: 4 }}>
          <Text style={styles.cardHeading}>Privacidad y datos</Text>
          <SettingsRow
            icon="shield"
            iconBg={PASTEL.violet}
            iconColor="#6D4AFF"
            label="Política de privacidad"
            onPress={() => openScreen({ name: 'privacy' })}
          />
          <SettingsRow
            icon="sparkle"
            iconBg={PASTEL.butter}
            iconColor={THEME.gold}
            label={consent ? 'Retirar permiso de IA' : 'Permiso de IA: pendiente'}
            hint={
              consent
                ? 'Tu voz y textos solo se envían para corregir tu inglés. Sin permiso, funciona el modo local.'
                : 'Te lo pediremos cuando uses speaking o writing con IA.'
            }
            onPress={() => {
              if (consent) void revokeAiConsent().then(() => setConsent(false));
            }}
          />
          {SUPPORT_EMAIL ? (
            <SettingsRow
              icon="chat"
              iconBg={PASTEL.sky}
              iconColor={THEME.blue}
              label="Contactar soporte"
              hint={SUPPORT_EMAIL}
              onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            />
          ) : null}
        </Card>
      </Reveal>

      {/* Zona de peligro limpia */}
      <Reveal index={4}>
        <Card style={{ gap: 10 }}>
          <Text style={[styles.cardHeading, { color: THEME.red }]}>Eliminar cuenta</Text>
          <Text style={TYPE.footnote}>
            Borra tu perfil, progreso y compañero de este dispositivo. Esta acción no se puede deshacer.
          </Text>
          {!confirming ? (
            <SettingsRow icon="close-circle" label="Eliminar mi cuenta y mis datos" danger onPress={() => setConfirming(true)} />
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={styles.confirmLabel}>Escribe ELIMINAR para confirmar</Text>
              <TextInput
                value={typed}
                onChangeText={setTyped}
                autoCapitalize="characters"
                placeholder="ELIMINAR"
                placeholderTextColor={THEME.ink3}
                style={styles.input}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <PressableScale
                  onPress={() => {
                    setConfirming(false);
                    setTyped('');
                  }}
                  style={[styles.btn, { backgroundColor: THEME.fill }]}
                >
                  <Text style={[styles.btnText, { color: THEME.ink }]}>Cancelar</Text>
                </PressableScale>
                <PressableScale
                  disabled={typed.trim().toUpperCase() !== 'ELIMINAR' || !currentAccount}
                  onPress={() => {
                    if (!currentAccount) return;
                    void revokeAiConsent();
                    deleteAccount(currentAccount.id);
                  }}
                  style={[styles.btn, { backgroundColor: THEME.red, opacity: typed.trim().toUpperCase() === 'ELIMINAR' ? 1 : 0.4 }]}
                >
                  <Text style={styles.btnText}>Eliminar</Text>
                </PressableScale>
              </View>
            </View>
          )}
        </Card>
      </Reveal>

      <Text style={styles.version}>baki {version}</Text>
    </View>
  );
}

function VoiceAndGoalCard() {
  const { dailyGoal, setDailyGoal } = useGame();
  const { locale, setAccent } = useAppState();
  const voice = useVoicePrefs();
  const online = useServerReachable();
  const [testing, setTesting] = useState<'idle' | 'checking' | 'natural' | 'device'>('idle');
  const [muted, setMuted] = useState(() => isSfxMuted());

  const setSfx = (wantMuted: boolean) => {
    if (wantMuted === muted) return;
    const nextMuted = toggleSfxMuted();
    setMuted(nextMuted);
    if (!nextMuted) playSfx('correct');
  };

  useEffect(() => {
    void recheckServer();
  }, []);

  const testVoice = async () => {
    setTesting('checking');
    const natural = voice.voice === 'natural' && (await recheckServer()) && (await neuralTtsAvailable());
    setTesting(natural ? 'natural' : 'device');
    sayEnglish("Hi! This is how I sound. Let's practise English together.", locale);
  };

  return (
    <Card style={{ gap: 14 }}>
      <Text style={styles.cardHeading}>Voz, audio y meta</Text>

      <OptionGroup label="Voz">
        <Chip label="Natural (IA)" icon="sparkle" color="#6D4AFF" active={voice.voice === 'natural'} onPress={() => setVoicePrefs({ voice: 'natural' })} />
        <Chip label="Del teléfono" icon="volume" color="#6D4AFF" active={voice.voice === 'device'} onPress={() => setVoicePrefs({ voice: 'device' })} />
      </OptionGroup>

      <OptionGroup label="Velocidad">
        {VOICE_SPEEDS.map((sp) => (
          <Chip key={sp.value} label={sp.label} color="#6D4AFF" active={voice.speed === sp.value} onPress={() => setVoicePrefs({ speed: sp.value })} />
        ))}
      </OptionGroup>

      <OptionGroup label="Acento">
        <Chip label="US · Americano" color="#6D4AFF" active={locale === 'en-US'} onPress={() => setAccent('en-US')} />
        <Chip label="UK · Británico" color="#6D4AFF" active={locale === 'en-GB'} onPress={() => setAccent('en-GB')} />
      </OptionGroup>

      <OptionGroup label="Efectos de sonido">
        <Chip label="Activados" icon="volume" color={THEME.green} active={!muted} onPress={() => setSfx(false)} />
        <Chip label="Silencio" icon="mic-off" color={THEME.ink2} active={muted} onPress={() => setSfx(true)} />
      </OptionGroup>

      <OptionGroup label="Meta diaria">
        {GOALS.map((g) => (
          <Chip key={g} label={`${g} al día`} color="#6D4AFF" active={dailyGoal === g} onPress={() => setDailyGoal(g)} />
        ))}
      </OptionGroup>

      <View style={styles.voiceTest}>
        <View style={[styles.statusDot, { backgroundColor: online === null ? THEME.ink3 : online ? THEME.green : THEME.orange }]} />
        <Text style={styles.statusText}>
          {online === null ? 'Comprobando IA…' : online ? 'IA conectada' : 'Modo local activo'}
        </Text>
        <PressableScale onPress={() => void testVoice()} hapticKind="select" style={styles.testBtn} accessibilityLabel="Probar voz">
          <FlatIcon name="volume" size={15} color="#FFFFFF" />
          <Text style={styles.testBtnText}>Probar voz</Text>
        </PressableScale>
      </View>
      {testing === 'natural' || testing === 'device' ? (
        <Text style={styles.rowHint}>
          {testing === 'natural'
            ? 'Suena la voz natural. Si no la escuchas, sube el volumen del teléfono.'
            : 'Suena la voz del teléfono. Si no la escuchas, sube el volumen.'}
        </Text>
      ) : null}
    </Card>
  );
}

const PRIVACY_SECTIONS: Array<{ title: string; body: string }> = [
  {
    title: 'Qué datos usamos',
    body: 'Tu nombre, alias, PIN opcional, nivel, progreso, racha y tu compañero Baki se guardan solo en este dispositivo. No necesitas correo ni teléfono.',
  },
  {
    title: 'Voz y textos para la IA',
    body: 'Solo si aceptas, enviamos tu grabación o texto a nuestro servidor para transcribir y darte retroalimentación en speaking o writing. El audio no se usa para publicidad ni se guarda de forma permanente.',
  },
  {
    title: 'Lo que no hacemos',
    body: 'No mostramos anuncios, no vendemos datos ni usamos rastreadores de terceros.',
  },
  {
    title: 'Micrófono',
    body: 'El micrófono solo se activa cuando tocas grabar. Puedes desactivarlo en cualquier momento en los ajustes del sistema.',
  },
  {
    title: 'Tus decisiones',
    body: 'Puedes retirar el permiso de IA o eliminar tu cuenta y todos tus datos cuando quieras desde Ajustes.',
  },
];

export function PrivacyScreen() {
  const { goBack } = useGame();
  return (
    <View style={ui.screen}>
      <View style={styles.topBar}>
        <PressableScale onPress={goBack} style={styles.backBtn} accessibilityLabel="Volver">
          <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
        </PressableScale>
        <Text style={styles.topTitle}>Privacidad</Text>
        <View style={{ width: 40 }} />
      </View>
      {PRIVACY_SECTIONS.map((sec) => (
        <Card key={sec.title} style={{ gap: 6 }}>
          <Text style={TYPE.headline}>{sec.title}</Text>
          <Text style={TYPE.body}>{sec.body}</Text>
        </Card>
      ))}
      {SUPPORT_EMAIL ? <Text style={styles.version}>Soporte: {SUPPORT_EMAIL}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: PASTEL.violet,
    borderRadius: 28,
    padding: 16,
  },
  profileBaki: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  profileSub: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: THEME.ink2,
  },
  cardHeading: {
    fontFamily: FONTS.displaySemi,
    fontSize: 18,
    fontWeight: '600',
    color: THEME.ink,
    marginBottom: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: THEME.ink },
  rowHint: { fontFamily: FONTS.regular, fontSize: 12.5, color: THEME.ink2, marginTop: 2, lineHeight: 17 },
  confirmLabel: { fontFamily: FONTS.bold, fontSize: 14, color: THEME.ink },
  input: {
    backgroundColor: THEME.fill,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: THEME.ink,
  },
  btn: { flex: 1, borderRadius: RADIUS.pill, paddingVertical: 13, paddingHorizontal: 14, alignItems: 'center' },
  btnText: { fontFamily: FONTS.extraBold, color: '#FFFFFF', fontWeight: '800', fontSize: 14.5 },
  version: { textAlign: 'center', fontFamily: FONTS.bold, color: THEME.ink3, fontSize: 12.5, marginTop: 4 },
  optionRow: { gap: 6 },
  optionLabel: { fontFamily: FONTS.bold, fontSize: 13, fontWeight: '700', color: THEME.ink2 },
  optionChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  voiceTest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.hairline,
  },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  statusText: { flex: 1, fontFamily: FONTS.bold, fontSize: 13, color: THEME.ink2, fontWeight: '700' },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  testBtnText: { fontFamily: FONTS.extraBold, color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
