import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isDuelUnlockedForLevel, type BakiShapeId } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import { BakiMiniShape } from '../components/BakiBuddy';
import { FlatIcon } from '../components/FlatIcons';
import { PressableScale, Reveal } from '../components/motion';
import { ShareButton } from '../components/ShareCard';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import { eventTimeLeft } from '../game/events';
import { DEMOTE, LEAGUE_SIZE, LEAGUE_TIERS, PROMOTE, zoneFor } from '../game/league';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

const RIVAL_SHAPES: readonly BakiShapeId[] = [
  'chocoramo',
  'arepa',
  'empanada',
  'dona',
  'tinto',
  'croissant',
  'cupcake',
  'pandebono',
  'torta',
  'galleta',
];
const RIVAL_COLORS = ['#6D4AFF', '#22B07D', '#FF7A3D', '#EE428A', '#1B6EF3', '#F2A318'] as const;

/**
 * Liga semanal 100% flat estilo Baki:
 * - Vista por defecto compacta ("Mi zona": top 3 + tus rivales directos) para evitar listas interminables,
 *   con opción de expandir a "Todos (20)".
 * - Iconografía flat + siluetas BakiMiniShape (cero Glyph heredado, cero gradientes pesados).
 */
export function LeagueScreen() {
  const { goBack, league, progress, pet, openScreen, dismissLeagueResult } = useGame();
  const tier = LEAGUE_TIERS[league.tier] ?? LEAGUE_TIERS[0]!;
  const left = eventTimeLeft();
  const result = progress.leagueResult;
  const zone = zoneFor(league.myRank);
  const [filter, setFilter] = useState<'focus' | 'all'>('focus');

  const visibleEntries = useMemo(() => {
    const indexed = league.entries.map((entry, idx) => ({ entry, rank: idx + 1 }));
    if (filter === 'all') return indexed;
    const myIdx = Math.max(0, league.myRank - 1);
    const keep = new Set<number>([0, 1, 2]);
    for (let i = Math.max(0, myIdx - 2); i <= Math.min(indexed.length - 1, myIdx + 2); i++) {
      keep.add(i);
    }
    return indexed.filter((_, idx) => keep.has(idx));
  }, [league.entries, league.myRank, filter]);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={tier.nameEs}
        subtitle={`Termina en ${left.days} d ${left.hours} h`}
        onBack={goBack}
        icon="trophy"
      />

      {result ? (
        <Reveal index={0}>
          <Card tone={result.zone === 'promote' ? 'green' : result.zone === 'demote' ? 'coral' : 'blue'}>
            <View style={ui.rowBetween}>
              <View style={ui.row}>
                <FlatIcon
                  name={result.zone === 'promote' ? 'trophy' : result.zone === 'demote' ? 'alert' : 'star'}
                  size={22}
                  color={result.zone === 'promote' ? THEME.green : result.zone === 'demote' ? THEME.red : THEME.blue}
                />
                <View style={{ flex: 1 }}>
                  <Text style={TYPE.headline}>
                    {result.zone === 'promote'
                      ? `¡Subiste a ${LEAGUE_TIERS[result.toTier]?.nameEs}!`
                      : result.zone === 'demote'
                        ? `Bajaste a ${LEAGUE_TIERS[result.toTier]?.nameEs}`
                        : `Te mantuviste en ${LEAGUE_TIERS[result.toTier]?.nameEs}`}
                  </Text>
                  <Text style={TYPE.footnote}>La semana pasada quedaste #{result.rank}.</Text>
                </View>
              </View>
              <Button label="OK" small variant="secondary" onPress={dismissLeagueResult} />
            </View>
          </Card>
        </Reveal>
      ) : null}

      {/* Tarjeta limpia de posición actual */}
      <Reveal index={1}>
        <View style={[styles.heroCard, { backgroundColor: tier.soft, borderColor: `${tier.color}35` }]}>
          <View style={[styles.trophyCircle, { backgroundColor: tier.color }]}>
            <FlatIcon name="trophy" size={28} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.kicker}>TU POSICIÓN</Text>
            <View style={ui.row}>
              <Text style={[styles.rank, { color: tier.color }]}>#{league.myRank}</Text>
              <Badge
                label={zone === 'promote' ? 'Ascenso' : zone === 'demote' ? 'En riesgo' : 'Zona segura'}
                bg="#FFFFFF"
                color={zone === 'promote' ? THEME.green : zone === 'demote' ? THEME.red : '#6D4AFF'}
              />
            </View>
            <Text style={styles.subMeta}>{league.weekXp} XP acumulados esta semana</Text>
          </View>
          <ShareButton data={{ kind: 'league', rank: league.myRank, leagueName: tier.nameEs }} />
        </View>
      </Reveal>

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

      {/* Progresión de divisiones */}
      <View style={styles.tiers}>
        {LEAGUE_TIERS.map((t) => {
          const current = t.id === league.tier;
          const locked = t.id > league.tier;
          return (
            <View
              key={t.id}
              style={[
                styles.tierDot,
                current && { borderColor: t.color, backgroundColor: t.soft },
                locked && { opacity: 0.45 },
              ]}
            >
              <FlatIcon
                name={locked ? 'lock' : 'crown'}
                size={18}
                color={locked ? THEME.ink3 : t.color}
              />
            </View>
          );
        })}
      </View>

      {/* Filtro compacto para evitar un listado infinito */}
      <View style={styles.segment}>
        <PressableScale
          onPress={() => setFilter('focus')}
          hapticKind="select"
          style={[styles.segBtn, filter === 'focus' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, filter === 'focus' && { color: THEME.ink }]}>Top 3 y mi zona</Text>
        </PressableScale>
        <PressableScale
          onPress={() => setFilter('all')}
          hapticKind="select"
          style={[styles.segBtn, filter === 'all' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, filter === 'all' && { color: THEME.ink }]}>Tabla completa ({LEAGUE_SIZE})</Text>
        </PressableScale>
      </View>

      <View style={styles.list}>
        {visibleEntries.map(({ entry: e, rank }, idx) => {
          const prevRank = idx > 0 ? visibleEntries[idx - 1]!.rank : 0;
          const hasGap = idx > 0 && rank - prevRank > 1;
          const z = zoneFor(rank);
          const shapeId: BakiShapeId = e.isUser
            ? pet.bakiShape ?? 'chocoramo'
            : RIVAL_SHAPES[rank % RIVAL_SHAPES.length]!;
          const color = e.isUser ? pet.bodyColor : RIVAL_COLORS[rank % RIVAL_COLORS.length]!;
          return (
            <View key={e.id}>
              {hasGap ? (
                <Text style={styles.gapDots}>• • •</Text>
              ) : null}
              {filter === 'all' && rank === PROMOTE + 1 ? (
                <ZoneLine label="Zona de ascenso arriba" color={THEME.green} />
              ) : null}
              {filter === 'all' && rank === LEAGUE_SIZE - DEMOTE + 1 ? (
                <ZoneLine label="Zona de descenso abajo" color={THEME.red} />
              ) : null}
              <View
                style={[
                  styles.row,
                  e.isUser && { backgroundColor: PASTEL.violet, borderColor: '#6D4AFF' },
                ]}
              >
                <Text
                  style={[
                    styles.pos,
                    z === 'promote' && { color: THEME.green },
                    z === 'demote' && { color: THEME.red },
                  ]}
                >
                  {rank}
                </Text>
                <View style={styles.avatar}>
                  <BakiMiniShape shapeId={shapeId} color={color} size={28} />
                </View>
                <Text style={[styles.name, e.isUser && { fontFamily: FONTS.extraBold, fontWeight: '800' }]} numberOfLines={1}>
                  {e.isUser ? `${e.name} (tú)` : e.name}
                </Text>
                <Text style={[styles.xp, e.isUser && { color: '#6D4AFF' }]}>{e.xp} XP</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function ZoneLine({ label, color }: { label: string; color: string }) {
  return (
    <View style={styles.zone}>
      <View style={[styles.zoneLine, { backgroundColor: color }]} />
      <Text style={[styles.zoneText, { color }]}>{label}</Text>
      <View style={[styles.zoneLine, { backgroundColor: color }]} />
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
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, color: THEME.ink3 },
  rank: { fontFamily: FONTS.displayBold, fontSize: 34, fontWeight: '700', lineHeight: 38 },
  subMeta: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2 },
  tiers: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  tierDot: {
    flex: 1,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#ECEAF3',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12 },
  segBtnActive: { backgroundColor: '#FFFFFF' },
  segText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: THEME.ink3 },
  list: { gap: 7 },
  gapDots: { textAlign: 'center', color: THEME.ink3, fontSize: 13, fontWeight: '800', paddingVertical: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  pos: { width: 24, fontFamily: FONTS.extraBold, fontSize: 14.5, fontWeight: '800', color: THEME.ink2, textAlign: 'center' },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#FAF9FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1, fontFamily: FONTS.bold, fontSize: 14.5, fontWeight: '700', color: THEME.ink },
  xp: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: THEME.ink2, fontVariant: ['tabular-nums'] },
  zone: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 6 },
  zoneLine: { flex: 1, height: 2, borderRadius: 1, opacity: 0.45 },
  zoneText: { fontFamily: FONTS.extraBold, fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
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
