import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { FlatIcon, resolveFlatIcon } from './FlatIcons';
import { DAILY_CATEGORY_META, type DailyCategory, type DailyItem } from '@lingopulse/shared';
import { getUiLanguage, Text } from '../i18n';
import { PressableScale, Reveal } from './motion';
import { Chip, ProgressBar, type IconName } from './ui';
import { SHADOW, THEME, TYPE } from '../theme/colors';

/**
 * Álbum de palabras: "Mi vocabulario" como colección de cartas.
 * Cada palabra del nivel es una carta numerada; las que el estudiante ya descubrió en el Cofre se
 * ven completas (con la fecha en que se ganaron) y las demás quedan como huecos "?" por llenar.
 */

export interface AlbumCategoryStyle {
  icon: IconName;
  /** Color plano de la carta (texto blanco encima ≥ 4.5:1). */
  solid: string;
}

type Filter = 'all' | 'saved' | DailyCategory;

/** Cuántos huecos "?" se muestran después de tus cartas. */
const NEXT_SLOTS = 4;

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-10" → "10 dic" (o "Dec 10" en inglés). */
function shortDate(key: string): string {
  const [, m, d] = key.split('-').map(Number);
  if (!m || !d) return key;
  return getUiLanguage() === 'en' ? `${MONTHS_EN[m - 1]} ${d}` : `${d} ${MONTHS_ES[m - 1]}`;
}

/** Primera fecha en que se respondió el quiz de cada palabra (= cuándo se ganó la carta). */
export function collectedDates(dailyQuizDone: Record<string, string[]>): Map<string, string> {
  const map = new Map<string, string>();
  for (const day of Object.keys(dailyQuizDone).sort()) {
    for (const id of dailyQuizDone[day] ?? []) if (!map.has(id)) map.set(id, day);
  }
  return map;
}

export function WordAlbum({
  items,
  collected,
  savedIds,
  styleFor,
  onOpen,
}: {
  /** Palabras del álbum en orden (las del nivel y, al final, las guardadas de otros niveles). */
  items: DailyItem[];
  collected: Map<string, string>;
  savedIds: string[];
  styleFor: (c: DailyCategory) => AlbumCategoryStyle;
  onOpen: (item: DailyItem) => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const es = getUiLanguage() === 'es';

  const numbered = useMemo(() => items.map((item, i) => ({ item, n: i + 1 })), [items]);
  const owned = numbered.filter(({ item }) => collected.has(item.id) || savedIds.includes(item.id)).length;
  const categories = useMemo(() => [...new Set(items.map((i) => i.category))], [items]);

  const owns = (id: string) => collected.has(id) || savedIds.includes(id);
  const inFilter = numbered.filter(({ item }) =>
    filter === 'all' ? true : filter === 'saved' ? savedIds.includes(item.id) : item.category === filter
  );
  // Se muestran las cartas que ya tienes y solo los próximos huecos: con 100+ palabras, todos los "?"
  // harían el álbum interminable. El resto se resume en un contador.
  const nextSlots = inFilter.filter(({ item }) => !owns(item.id)).slice(0, NEXT_SLOTS);
  const visible = inFilter.filter(({ item }) => owns(item.id) || nextSlots.some((s) => s.item.id === item.id));
  const hiddenCount = inFilter.length - visible.length;

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.cover}>
        <View style={styles.coverIcon}>
          <FlatIcon name="album" size={24} color={THEME.violet} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.coverTitle}>Tu álbum de palabras</Text>
          <Text style={TYPE.footnote}>{`${owned} de ${items.length} cartas · abre el cofre cada día para ganar más`}</Text>
          <ProgressBar value={items.length ? owned / items.length : 0} color={THEME.violet} height={7} />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
        <Chip label="Todas" active={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={`Guardadas · ${savedIds.length}`} icon="bookmark" active={filter === 'saved'} onPress={() => setFilter('saved')} />
        {categories.map((c) => (
          <Chip
            key={c}
            label={es ? DAILY_CATEGORY_META[c].labelEs : DAILY_CATEGORY_META[c].labelEn}
            icon={styleFor(c).icon}
            active={filter === c}
            onPress={() => setFilter(c)}
          />
        ))}
      </ScrollView>

      {visible.length === 0 ? (
        <View style={styles.empty}>
          <FlatIcon name="bookmark" size={26} color={THEME.ink3} />
          <Text style={TYPE.footnote}>Toca el marcador de una palabra en el cofre para guardarla aquí.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {visible.map(({ item, n }, idx) => {
            const earned = collected.get(item.id);
            const saved = savedIds.includes(item.id);
            // Un giro pequeño y distinto en cada carta: se ve pegada a mano, no alineada por una máquina.
            // (Va en una vista aparte porque la animación al tocar usa su propio transform.)
            const tilt = [-1.6, 1.2, 0.8, -1][idx % 4]!;
            return (
              <Reveal key={item.id} index={Math.min(idx, 10)} style={styles.cell}>
                <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
                {owns(item.id) ? (
                  <WordCard item={item} n={n} earned={earned} saved={saved} st={styleFor(item.category)} onPress={() => onOpen(item)} />
                ) : (
                  <View style={styles.slot}>
                    <Text style={styles.slotNum}>#{String(n).padStart(2, '0')}</Text>
                    <View style={styles.slotMark}>
                      <Text style={styles.slotMarkText}>?</Text>
                    </View>
                    <Text style={styles.slotText}>Por descubrir</Text>
                  </View>
                )}
                </View>
              </Reveal>
            );
          })}
        </View>
      )}
      {hiddenCount > 0 ? (
        <View style={styles.more}>
          <FlatIcon name="lock" size={14} color={THEME.ink3} />
          <Text style={styles.moreText}>{`Y ${hiddenCount} cartas más por descubrir`}</Text>
        </View>
      ) : null}
    </View>
  );
}

function WordCard({
  item,
  n,
  earned,
  saved,
  st,
  onPress,
}: {
  item: DailyItem;
  n: number;
  earned?: string;
  saved: boolean;
  st: AlbumCategoryStyle;
  onPress: () => void;
}) {
  const meta = DAILY_CATEGORY_META[item.category];
  return (
    <PressableScale
      onPress={onPress}
      hapticKind="select"
      scaleTo={0.96}
      accessibilityLabel={`${item.term}: ${getUiLanguage() === 'es' ? item.spanish : item.definitionEn}`}
      style={styles.card}
    >
      <View style={[styles.band, { backgroundColor: st.solid }]}>
        <FlatIcon name={resolveFlatIcon(st.icon)} size={14} color="#FFFFFF" />
        <Text style={styles.bandText} numberOfLines={1}>
          {getUiLanguage() === 'es' ? meta.labelEs : meta.labelEn}
        </Text>
        <Text style={styles.bandNum}>#{String(n).padStart(2, '0')}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.term} numberOfLines={2}>
          {item.term}
        </Text>
        <Text style={styles.spanish} numberOfLines={2}>
          {getUiLanguage() === 'es' ? item.spanish : item.definitionEn}
        </Text>
      </View>
      <View style={styles.cardFoot}>
        {earned ? (
          <View style={[styles.dateStamp, { borderColor: st.solid }]}>
            <Text style={[styles.dateStampText, { color: st.solid }]}>{shortDate(earned)}</Text>
          </View>
        ) : (
          <View />
        )}
        {saved ? <FlatIcon name="bookmark" size={16} color={st.solid} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  cover: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.border,
    marginBottom: 4,
    ...SHADOW.card,
  },
  coverIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2EEFF',
    transform: [{ rotate: '-6deg' }],
  },
  coverTitle: { fontSize: 18, fontWeight: '900', color: THEME.ink, letterSpacing: -0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  cell: { width: '48%' },
  card: {
    minHeight: 132,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.border,
    marginBottom: 4,
    ...SHADOW.card,
  },
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  bandText: { flex: 1, fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  bandNum: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.85)', fontVariant: ['tabular-nums'] },
  cardBody: { flex: 1, paddingHorizontal: 12, paddingTop: 10, gap: 4 },
  term: { fontSize: 19, fontWeight: '900', color: THEME.ink, letterSpacing: -0.4 },
  spanish: { fontSize: 13, lineHeight: 17, color: THEME.ink2 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 10, paddingTop: 6 },
  dateStamp: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    transform: [{ rotate: '-4deg' }],
  },
  dateStampText: { fontSize: 11, fontWeight: '800' },
  slot: {
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: THEME.ink4,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 4,
  },
  slotNum: { position: 'absolute', top: 10, left: 12, fontSize: 12, fontWeight: '800', color: THEME.ink3, fontVariant: ['tabular-nums'] },
  slotMark: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.border,
  },
  slotMarkText: { fontSize: 22, fontWeight: '900', color: THEME.ink3 },
  slotText: { fontSize: 13, fontWeight: '700', color: THEME.ink3 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  moreText: { fontSize: 14, fontWeight: '700', color: THEME.ink3 },
});
