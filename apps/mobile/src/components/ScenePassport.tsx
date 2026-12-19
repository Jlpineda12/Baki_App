import { PersonaAvatar, PropGlyph } from './vocab/SceneArt';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  getUnit,
  sceneOfTheDay,
  scenesForLevel,
  type PracticeLevel,
  type RoleplayScene,
  type ScenePassport as Passport,
} from '@lingopulse/shared';
import { Text, useUiLanguage } from '../i18n';
import { FlatIcon } from './FlatIcons';
import { PressableScale, Reveal } from './motion';
import { PASTEL, THEME } from '../theme/colors';

/**
 * Pasaporte de escenas: una por isla del nivel. Cada escena jugada deja un sello con sus
 * estrellas; la escena del día va destacada arriba.
 */
export function ScenePassport({
  level,
  passport,
  today,
  onOpen,
}: {
  level: PracticeLevel;
  passport: Passport;
  today: string;
  onOpen: (scene: RoleplayScene) => void;
}) {
  const lang = useUiLanguage();
  const { width } = useWindowDimensions();
  const scenes = scenesForLevel(level);
  const daily = sceneOfTheDay(level, today, passport);
  const stamped = scenes.filter((s) => (passport[s.id]?.stars ?? 0) > 0).length;
  const totalStars = scenes.reduce((n, s) => n + (passport[s.id]?.stars ?? 0), 0);
  const cols = width >= 1100 ? 4 : width >= 700 ? 3 : 2;
  const dailyRecord = passport[daily.id];
  const dailyDone = dailyRecord?.lastDate === today;

  return (
    <View style={{ gap: 14 }}>
      <Reveal index={0}>
        <PressableScale onPress={() => onOpen(daily)} scaleTo={0.98} hapticKind="medium" style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              <FlatIcon name="today-sun" size={14} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>ESCENA DE HOY</Text>
              {dailyDone ? <FlatIcon name="check" size={12} color="#FFFFFF" /> : null}
            </View>
            <View style={styles.heroCountRow}>
              <Text style={styles.heroCount}>
                {stamped}/{scenes.length} sellos · {totalStars}
              </Text>
              <FlatIcon name="star" size={13} color={THEME.goldBright} />
            </View>
          </View>
          <View style={styles.heroRow}>
            <PersonaAvatar scene={daily} size={72} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={styles.heroProp}>
                  <PropGlyph prop={daily.icon} size={18} />
                </View>
                <Text style={[styles.heroTitle, { flex: 1 }]} numberOfLines={2}>
                  {lang === 'es' ? daily.titleEs : daily.title}
                </Text>
              </View>
              <Text style={styles.heroSub} numberOfLines={2}>
                {daily.persona.name} · {lang === 'es' ? daily.persona.roleEs : daily.persona.roleEn}
              </Text>
            </View>
            <View style={styles.heroGo}>
              <FlatIcon name={dailyDone ? 'shuffle' : 'play'} size={18} color="#5E35E8" />
            </View>
          </View>
          <Text style={styles.heroHint}>
            {dailyDone
              ? 'Ya la jugaste hoy. Repítela para subir estrellas o prueba otra del pasaporte.'
              : 'Conversación de voz con un personaje real de tu isla. 3 objetivos · unos 3 minutos.'}
          </Text>
        </PressableScale>
      </Reveal>

      <Text style={styles.sectionTitle}>Pasaporte {level}</Text>
      <View style={styles.grid}>
        {scenes.map((s, i) => {
          const rec = passport[s.id];
          const stars = rec?.stars ?? 0;
          const isDaily = s.id === daily.id;
          const unit = getUnit(s.unitId);
          return (
            <Reveal key={s.id} index={1 + i} style={{ width: `${100 / cols}%`, padding: 5 }}>
              <PressableScale
                onPress={() => onOpen(s)}
                hapticKind="select"
                scaleTo={0.96}
                style={[styles.stamp, stars > 0 && styles.stampDone, isDaily && styles.stampDaily]}
                accessibilityLabel={`${s.titleEs}, ${stars} estrellas`}
              >
                <Text style={styles.stampIsland} numberOfLines={1}>
                  Isla {i + 1}
                  {unit ? ` · ${unit.title}` : ''}
                </Text>
                <View style={[styles.stampArt, stars === 0 && { opacity: 0.6 }]}>
                  <PersonaAvatar scene={s} size={64} pose={stars > 0 ? 'happy' : 'wave'} />
                </View>
                <Text style={styles.stampTitle} numberOfLines={2}>
                  {lang === 'es' ? s.titleEs : s.title}
                </Text>
                <View style={styles.stampStars}>
                  {[0, 1, 2].map((k) => (
                    <FlatIcon key={k} name="star" size={14} color={k < stars ? THEME.goldBright : THEME.fill2} />
                  ))}
                </View>
              </PressableScale>
            </Reveal>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 16, gap: 12, backgroundColor: '#6D4AFF' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 },
  heroBadgeText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '900', letterSpacing: 0.5 },
  heroCount: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', opacity: 0.9 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroProp: { width: 28, height: 28, borderRadius: 9, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  heroCountRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  heroSub: { color: '#FFFFFF', fontSize: 13.5, opacity: 0.88 },
  heroGo: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFCA3A', alignItems: 'center', justifyContent: 'center' },
  heroHint: { color: '#FFFFFF', fontSize: 13.5, lineHeight: 19, opacity: 0.92 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: THEME.ink, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  stamp: {
    minHeight: 150,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: THEME.fill2,
    backgroundColor: THEME.surface,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  stampDone: { borderStyle: 'solid', borderColor: '#C9B8FF', backgroundColor: PASTEL.violet },
  stampDaily: { borderStyle: 'solid', borderColor: '#6D4AFF' },
  stampIsland: { fontSize: 11, fontWeight: '800', color: THEME.ink3, alignSelf: 'stretch', textAlign: 'center' },
  stampArt: { marginTop: 2 },
  stampTitle: { fontSize: 13.5, fontWeight: '800', color: THEME.ink, textAlign: 'center' },
  stampStars: { flexDirection: 'row', gap: 2, marginTop: 'auto' },
});
