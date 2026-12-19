import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isDuelUnlockedForLevel, isoWeekKey, type BakiShapeId } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import { BakiMiniShape } from '../components/BakiBuddy';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import { PressableScale, Reveal } from '../components/motion';
import { ShareButton } from '../components/ShareCard';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import { eventTimeLeft } from '../game/events';
import {
  fetchLeagueStandings,
  leagueBandFor,
  type LeagueBandId,
  type LiveLeagueEntry,
} from '../services/league';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

const BAND_META: Record<
  LeagueBandId,
  {
    id: LeagueBandId;
    tabLabel: string;
    title: string;
    subtitle: string;
    color: string;
    soft: string;
  }
> = {
  'A1-A2': {
    id: 'A1-A2',
    tabLabel: 'A1 + A2',
    title: 'Liga Inicial · A1 + A2',
    subtitle: 'Principiantes y nivel básico',
    color: '#22B07D',
    soft: PASTEL.mint,
  },
  'B1-B2': {
    id: 'B1-B2',
    tabLabel: 'B1 + B2',
    title: 'Liga Intermedia · B1 + B2',
    subtitle: 'Intermedio e intermedio alto',
    color: '#6D4AFF',
    soft: PASTEL.violet,
  },
  'C1-C2': {
    id: 'C1-C2',
    tabLabel: 'C1 + C2',
    title: 'Liga Avanzada · C1 + C2',
    subtitle: 'Nivel avanzado y maestría',
    color: '#F2A318',
    soft: PASTEL.butter,
  },
};

const BAND_ORDER: readonly LeagueBandId[] = ['A1-A2', 'B1-B2', 'C1-C2'];

/**
 * Ligas semanales 100% reales conectadas a Supabase:
 * - Agrupadas por nivel CEFR: A1 + A2, B1 + B2 y C1 + C2 (cero bots falsos).
 * - Ordenadas por XP semanal real (desempate por XP total y racha).
 * - Muestra avatares reales de cada Baki, nivel, racha y posición en vivo.
 */
export function LeagueScreen({ embedded = false }: { embedded?: boolean } = {}) {
  const { goBack, currentAccount, progress, pet, todayKey, openScreen } = useGame();
  const myBand = leagueBandFor(progress.level);
  const weekKey = isoWeekKey(todayKey);
  const left = eventTimeLeft();
  const myLocalWeekXp = progress.weeklyXp?.[weekKey] ?? 0;

  const [selectedBand, setSelectedBand] = useState<LeagueBandId>(myBand);
  const [bands, setBands] = useState<Record<LeagueBandId, LiveLeagueEntry[]>>({
    'A1-A2': [],
    'B1-B2': [],
    'C1-C2': [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStandings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchLeagueStandings(weekKey);
    if (res.ok) {
      setBands(res.data.bands);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [weekKey]);

  useEffect(() => {
    void loadStandings();
  }, [loadStandings]);

  // Refleja inmediatamente el XP local del jugador actual aunque el guardado a la nube tarde 2 s
  const mergedBands = useMemo(() => {
    const myHandle = currentAccount?.handle?.toLowerCase();
    const out: Record<LeagueBandId, LiveLeagueEntry[]> = {
      'A1-A2': [...bands['A1-A2']],
      'B1-B2': [...bands['B1-B2']],
      'C1-C2': [...bands['C1-C2']],
    };
    if (currentAccount && myHandle) {
      for (const b of BAND_ORDER) {
        out[b] = out[b].filter((e) => e.handle.toLowerCase() !== myHandle);
      }
      out[myBand].push({
        handle: currentAccount.handle,
        playerName: currentAccount.playerName,
        level: progress.level,
        band: myBand,
        weekXp: myLocalWeekXp,
        totalXp: progress.xp,
        streak: progress.streak,
        bakiShape: (pet.bakiShape as BakiShapeId) ?? 'chocoramo',
        bodyColor: pet.bodyColor,
        accessory: pet.accessory,
        eyeStyle: pet.eyeStyle,
        eyeColor: pet.eyeColor,
      });
    }
    const sortFn = (a: LiveLeagueEntry, b: LiveLeagueEntry) =>
      b.weekXp - a.weekXp || b.totalXp - a.totalXp || b.streak - a.streak || a.playerName.localeCompare(b.playerName);
    out['A1-A2'].sort(sortFn);
    out['B1-B2'].sort(sortFn);
    out['C1-C2'].sort(sortFn);
    return out;
  }, [
    bands,
    currentAccount,
    myBand,
    myLocalWeekXp,
    progress.level,
    progress.xp,
    progress.streak,
    pet.bakiShape,
    pet.bodyColor,
    pet.accessory,
    pet.eyeStyle,
    pet.eyeColor,
  ]);

  const activeMeta = BAND_META[selectedBand];
  const entries = mergedBands[selectedBand];
  const myRankInOwnBand = useMemo(() => {
    const myHandle = currentAccount?.handle?.toLowerCase();
    if (!myHandle) return 1;
    const idx = mergedBands[myBand].findIndex((e) => e.handle.toLowerCase() === myHandle);
    return idx >= 0 ? idx + 1 : 1;
  }, [mergedBands, myBand, currentAccount?.handle]);
  const myBandTotal = mergedBands[myBand].length;

  return (
    <View style={[styles.screen, embedded && { paddingHorizontal: 0, paddingTop: 4 }]}>
      {embedded ? null : (
        <ScreenHeader
          title={activeMeta.title}
          subtitle={`En vivo · Termina en ${left.days} d ${left.hours} h`}
          onBack={goBack}
          icon="trophy"
        />
      )}

      {/* Tarjeta limpia de tu posición real en tu liga */}
      <Reveal index={0}>
        <View
          style={[
            styles.heroCard,
            { backgroundColor: BAND_META[myBand].soft, borderColor: `${BAND_META[myBand].color}35` },
          ]}
        >
          <View style={[styles.trophyCircle, { backgroundColor: BAND_META[myBand].color }]}>
            <FlatIcon name="trophy" size={26} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
            <Text style={styles.kicker}>TU POSICIÓN EN {BAND_META[myBand].tabLabel}</Text>
            <View style={[ui.rowWrap, { alignItems: 'center' }]}>
              <Text style={[styles.rank, { color: BAND_META[myBand].color }]}>#{myRankInOwnBand}</Text>
              <Badge
                label={myRankInOwnBand <= 3 ? 'Podio Top 3' : `de ${myBandTotal} jugadores`}
                bg="#FFFFFF"
                color={myRankInOwnBand <= 3 ? THEME.green : BAND_META[myBand].color}
              />
            </View>
            <Text style={styles.subMeta}>
              {myLocalWeekXp} XP esta semana · {progress.xp} XP total
            </Text>
          </View>
          <ShareButton data={{ kind: 'league', rank: myRankInOwnBand, leagueName: BAND_META[myBand].title }} />
        </View>
      </Reveal>

      {/* Selector de ligas por nivel: A1 + A2 | B1 + B2 | C1 + C2 */}
      <View style={styles.bandTabs}>
        {BAND_ORDER.map((bandId) => {
          const m = BAND_META[bandId];
          const active = selectedBand === bandId;
          const isMine = myBand === bandId;
          const count = mergedBands[bandId].length;
          return (
            <PressableScale
              key={bandId}
              onPress={() => setSelectedBand(bandId)}
              hapticKind="select"
              style={[
                styles.bandTab,
                active && { backgroundColor: '#FFFFFF', borderColor: m.color, borderWidth: 1.5 },
              ]}
            >
              <Text style={[styles.bandTabLabel, active && { color: m.color }]}>{m.tabLabel}</Text>
              <Text style={styles.bandTabCount}>
                {isMine ? `Tu liga · ${count}` : `${count} jug.`}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {/* Acceso directo a Duelos 1v1 contra compañeros del mismo nivel (activo desde B1) */}
      <Reveal index={1}>
        <PressableScale
          onPress={() => openScreen({ name: 'duel' })}
          scaleTo={0.98}
          hapticKind="select"
          style={[
            styles.duelBanner,
            !isDuelUnlockedForLevel(progress.level) && { backgroundColor: '#F3F2F8', borderColor: '#E5E2EE' },
          ]}
        >
          <View
            style={[
              styles.duelBannerIcon,
              !isDuelUnlockedForLevel(progress.level) && { backgroundColor: '#8D89A0' },
            ]}
          >
            <FlatIcon name={isDuelUnlockedForLevel(progress.level) ? 'bolt' : 'lock'} size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.duelBannerTitle}>
              {isDuelUnlockedForLevel(progress.level)
                ? `Duelo 1v1 · Nivel ${progress.level}`
                : 'Duelo 1v1 · Disponible en B1'}
            </Text>
            <Text
              style={[
                styles.duelBannerSub,
                !isDuelUnlockedForLevel(progress.level) && { color: THEME.ink2 },
              ]}
            >
              {isDuelUnlockedForLevel(progress.level)
                ? 'Reta a un compañero a 4 preguntas + reto de voz'
                : 'Llega al nivel B1 para desbloquear duelos 1v1 del mismo nivel'}
            </Text>
          </View>
          <FlatIcon
            name="chevron-right"
            size={16}
            color={isDuelUnlockedForLevel(progress.level) ? '#EE428A' : THEME.ink3}
          />
        </PressableScale>
      </Reveal>

      {/* Cabecera de tabla + botón actualizar */}
      <View style={ui.rowBetween}>
        <Text style={styles.listHeading}>
          Clasificación {activeMeta.tabLabel} ({entries.length})
        </Text>
        <PressableScale onPress={() => void loadStandings()} hapticKind="light" style={styles.refreshBtn}>
          <FlatIcon name={resolveFlatIcon('refresh')} size={14} color="#6D4AFF" />
          <Text style={styles.refreshText}>{loading ? 'Cargando…' : 'Actualizar'}</Text>
        </PressableScale>
      </View>

      {error ? (
        <Card tone="amber" style={{ gap: 8 }}>
          <Text style={TYPE.subhead}>{error}</Text>
          <Button label="Reintentar" small variant="secondary" icon="refresh" onPress={() => void loadStandings()} />
        </Card>
      ) : null}

      {/* Lista real de estudiantes desde la base de datos */}
      <View style={styles.list}>
        {loading && entries.length === 0 ? (
          <Card>
            <Text style={TYPE.subhead}>Cargando jugadores de {activeMeta.tabLabel}…</Text>
          </Card>
        ) : entries.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
            <FlatIcon name="trophy" size={28} color={activeMeta.color} />
            <Text style={TYPE.headline}>Aún no hay jugadores en {activeMeta.tabLabel}</Text>
            <Text style={[TYPE.subhead, { textAlign: 'center' }]}>
              Cuando otros estudiantes lleguen a estos niveles aparecerán aquí en tiempo real.
            </Text>
          </Card>
        ) : (
          entries.map((e, idx) => {
            const rank = idx + 1;
            const isMe = Boolean(
              currentAccount?.handle && e.handle.toLowerCase() === currentAccount.handle.toLowerCase()
            );
            const medalColor =
              rank === 1 ? '#F2A318' : rank === 2 ? '#8A94A6' : rank === 3 ? '#CD7F32' : THEME.ink3;
            return (
              <View
                key={e.handle}
                style={[
                  styles.row,
                  isMe && { backgroundColor: activeMeta.soft, borderColor: activeMeta.color },
                ]}
              >
                <View style={styles.posBox}>
                  {rank <= 3 ? (
                    <FlatIcon name={rank === 1 ? 'crown' : 'trophy'} size={18} color={medalColor} />
                  ) : (
                    <Text style={styles.pos}>{rank}</Text>
                  )}
                </View>

                <View style={styles.avatar}>
                  <BakiMiniShape
                    shapeId={(e.bakiShape as BakiShapeId) ?? 'chocoramo'}
                    color={e.bodyColor || '#6D4AFF'}
                    accessory={e.accessory as any}
                    eyeStyle={e.eyeStyle as any}
                    eyeColor={e.eyeColor}
                    size={40}
                  />
                </View>

                <View style={{ flex: 1, gap: 2 }}>
                  <View style={[ui.row, { gap: 6 }]}>
                    <Text
                      style={[styles.name, isMe && { fontFamily: FONTS.extraBold, fontWeight: '800' }]}
                      numberOfLines={1}
                    >
                      {isMe ? `${e.playerName} (tú)` : e.playerName}
                    </Text>
                    <View style={[styles.lvlPill, { backgroundColor: `${activeMeta.color}1C` }]}>
                      <Text style={[styles.lvlPillText, { color: activeMeta.color }]}>{e.level}</Text>
                    </View>
                  </View>
                  <Text style={styles.playerSub} numberOfLines={1}>
                    {e.handle} · {e.streak} d racha · {e.totalXp} XP total
                  </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.xp, isMe && { color: activeMeta.color }]}>{e.weekXp} XP</Text>
                  <Text style={styles.xpLabel}>semana</Text>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 48, gap: 14 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 26,
    borderWidth: 1.5,
  },
  trophyCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, color: THEME.ink3 },
  rank: { fontFamily: FONTS.displayBold, fontSize: 30, fontWeight: '700' },
  subMeta: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2 },
  bandTabs: {
    flexDirection: 'row',
    backgroundColor: '#ECEAF3',
    borderRadius: 18,
    padding: 4,
    gap: 4,
  },
  bandTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 14,
    gap: 2,
  },
  bandTabLabel: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink2 },
  bandTabCount: { fontFamily: FONTS.semi, fontSize: 10.5, color: THEME.ink3 },
  listHeading: { fontFamily: FONTS.displayBold, fontSize: 15, fontWeight: '700', color: THEME.ink },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.violet,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  refreshText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: '#6D4AFF' },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 1.5,
    borderColor: '#ECEAF2',
  },
  posBox: { width: 26, alignItems: 'center', justifyContent: 'center' },
  pos: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: THEME.ink3 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#F5F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: FONTS.bold, fontSize: 14.5, fontWeight: '700', color: THEME.ink, flexShrink: 1 },
  lvlPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  lvlPillText: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800' },
  playerSub: { fontFamily: FONTS.semi, fontSize: 11.5, color: THEME.ink3 },
  xp: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: THEME.ink },
  xpLabel: { fontFamily: FONTS.semi, fontSize: 10, color: THEME.ink3 },
  duelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.blush,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#FAD0E2',
  },
  duelBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#EE428A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  duelBannerTitle: { fontFamily: FONTS.displayBold, fontSize: 15.5, fontWeight: '700', color: THEME.ink },
  duelBannerSub: { fontFamily: FONTS.semi, fontSize: 12.5, color: '#9C2558' },
});
