import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  accent,
  BAKI_ACCESSORIES,
  BAKI_COLORS,
  BAKI_SHAPES,
  resolveBakiColor,
  resolveBakiShape,
  type BakiAccessoryDef,
  type BakiColorDef,
  type BakiShapeId,
  type BakiStyleCategory,
} from '@lingopulse/shared';
import { Text } from '../i18n';
import {
  BAKI_ROOMS,
  resolveBakiRoom,
  type BakiRoomDef,
  type EyeStyle,
  type PetConfig,
  type PetStage,
} from '../game/pet';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { BakiMiniShape } from './BakiBuddy';
import { FlatIcon, type FlatIconName } from './FlatIcons';
import { haptic, PressableScale } from './motion';

type StudioTab = 'shape' | 'color' | 'eyes' | 'accessory' | 'room';
type FilterCat = 'all' | BakiStyleCategory;

const EYE_OPTIONS: Array<{ id: EyeStyle; label: string; icon: FlatIconName }> = [
  { id: 'round', label: 'Píldora', icon: 'eye-pill' },
  { id: 'sparkle', label: 'Redondos', icon: 'eye-round' },
  { id: 'cool', label: 'Visor', icon: 'visor' },
  { id: 'happy', label: 'Feliz', icon: 'smile' },
  { id: 'wink', label: 'Guiño', icon: 'eye' },
  { id: 'sleepy', label: 'Zen', icon: 'moon' },
];

const CATEGORY_FILTERS: Array<{ id: FilterCat; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'geek', label: 'Geek' },
  { id: 'style', label: 'Estilo' },
  { id: 'cute', label: 'Cute' },
  { id: 'classic', label: 'Clásico' },
];

function accessoryIcon(id: BakiAccessoryDef['id']): FlatIconName {
  if (id === 'candle') return 'candle';
  if (id === 'cherry') return 'cherry';
  if (id === 'glasses' || id === 'shades' || id === 'pixel_shades') return 'glasses';
  if (id === 'headphones' || id === 'cat_headphones') return 'headphones';
  if (id === 'halo') return 'halo';
  if (id === 'crown' || id === 'tiara') return 'crown';
  if (id === 'vr') return 'visor';
  if (id === 'lightning') return 'bolt';
  if (id === 'sprout' || id === 'flower') return 'sparkle';
  if (id === 'none') return 'none';
  return 'star';
}

function skinBadgeTag(c: BakiColorDef): string | null {
  if (c.pattern === 'cyber') return 'NEON';
  if (c.pattern === 'galaxy') return 'PRO';
  if (c.pattern === 'rainbow') return 'PRIDE';
  if (c.pattern === 'pixel') return '8-BIT';
  if (c.pattern === 'gold') return 'VIP';
  if (c.pattern === 'sakura') return 'CUTE';
  if (c.pattern === 'ice') return 'COOL';
  return null;
}

/**
 * Estudio & Tienda limpia de estilo de Baki:
 * - Skins (20 acabados), Ojos (6), Accesorios (24: geek, gamer, coquette, street, adultos, cultura) y Cuartos (8).
 * - Los artículos especiales se desbloquean con monedas ganadas estudiando inglés.
 */
export function BakiCustomizer({
  pet,
  onChange,
  allowShapeChange = false,
  coins,
  unlockedItems = [],
  onBuyOrEquip,
}: {
  pet: PetConfig;
  onChange: (patch: Partial<PetConfig>) => void;
  allowShapeChange?: boolean;
  stage?: PetStage;
  xp?: number;
  coins?: number;
  unlockedItems?: string[];
  onBuyOrEquip?: (
    kind: 'skin' | 'accessory' | 'room',
    id: string,
    cost: number,
    label: string,
  ) => void;
}) {
  const tabs: Array<{ id: StudioTab; label: string }> = allowShapeChange
    ? [
        { id: 'shape', label: 'Compañero' },
        { id: 'color', label: 'Skins' },
        { id: 'eyes', label: 'Ojos' },
        { id: 'accessory', label: 'Extras' },
      ]
    : [
        { id: 'color', label: 'Skins' },
        { id: 'accessory', label: 'Extras' },
        { id: 'room', label: 'Cuartos' },
        { id: 'eyes', label: 'Ojos' },
      ];

  const [tab, setTab] = useState<StudioTab>(allowShapeChange ? 'shape' : 'color');
  const [filter, setFilter] = useState<FilterCat>('all');

  const currentShape = resolveBakiShape(pet.bakiShape);
  const currentColor = resolveBakiColor(pet.bodyColor ?? currentShape.defaultColor);
  const currentRoom = resolveBakiRoom(pet.room);

  const isOwned = (kind: 'skin' | 'accessory' | 'room', id: string, cost = 0) => {
    if (cost <= 0) return true;
    return unlockedItems.includes(`${kind}:${id}`);
  };

  const visibleColors = useMemo(() => {
    const base = allowShapeChange ? BAKI_COLORS.filter((c) => (c.cost ?? 0) === 0) : BAKI_COLORS;
    if (filter === 'all') return base;
    return base.filter((c) => (c.category ?? 'classic') === filter);
  }, [allowShapeChange, filter]);

  const visibleAccessories = useMemo(() => {
    const base = allowShapeChange ? BAKI_ACCESSORIES.filter((a) => a.cost === 0) : BAKI_ACCESSORIES;
    if (filter === 'all') return base;
    return base.filter((a) => a.id === 'none' || a.category === filter);
  }, [allowShapeChange, filter]);

  const visibleRooms = useMemo(() => {
    if (filter === 'all') return BAKI_ROOMS;
    return BAKI_ROOMS.filter((r) => r.category === filter);
  }, [filter]);

  const pickShape = (id: BakiShapeId) => {
    const s = resolveBakiShape(id);
    haptic('select');
    onChange({
      bakiShape: id,
      bodyColor: s.defaultColor,
      accessory: s.defaultAccessory,
      glasses: s.defaultAccessory === 'glasses' ? 'round' : 'none',
    });
  };

  const handleSelectSkin = (c: BakiColorDef) => {
    haptic('select');
    if (onBuyOrEquip) {
      onBuyOrEquip('skin', c.id, c.cost ?? 0, c.label);
    } else {
      onChange({ bodyColor: c.fill });
    }
  };

  const handleSelectAccessory = (opt: BakiAccessoryDef) => {
    haptic('select');
    if (onBuyOrEquip) {
      onBuyOrEquip('accessory', opt.id, opt.cost, opt.label);
    } else {
      onChange({ accessory: opt.id, glasses: opt.id === 'glasses' ? 'round' : 'none' });
    }
  };

  const handleSelectRoom = (r: BakiRoomDef) => {
    haptic('select');
    if (onBuyOrEquip) {
      onBuyOrEquip('room', r.id, r.cost, r.label);
    } else {
      onChange({ room: r.id });
    }
  };

  const showCategoryBar = !allowShapeChange && (tab === 'color' || tab === 'accessory' || tab === 'room');

  return (
    <View style={styles.wrap}>
      {/* Barra principal de pestañas */}
      <View style={styles.tabBar}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <PressableScale
              key={t.id}
              onPress={() => {
                haptic('select');
                setTab(t.id);
              }}
              scaleTo={0.96}
              hapticKind={null}
              style={[styles.tabPill, active && styles.tabPillActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>
                {t.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {/* Filtros de vibra (Geek, Estilo, Cute, Clásico) + saldo de monedas */}
      {showCategoryBar ? (
        <View style={styles.filterHeader}>
          <View style={styles.filterRow}>
            {CATEGORY_FILTERS.map((cat) => {
              const active = filter === cat.id;
              return (
                <PressableScale
                  key={cat.id}
                  onPress={() => {
                    haptic('select');
                    setFilter(cat.id);
                  }}
                  scaleTo={0.95}
                  hapticKind={null}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {cat.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
          {typeof coins === 'number' ? (
            <View style={styles.coinPill}>
              <FlatIcon name="coin" size={14} color="#D97706" />
              <Text style={styles.coinText}>{coins}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Formas (solo en registro) */}
      {allowShapeChange && tab === 'shape' ? (
        <View style={styles.shapeGrid}>
          {BAKI_SHAPES.map((s) => {
            const active = currentShape.id === s.id;
            return (
              <PressableScale
                key={s.id}
                onPress={() => pickShape(s.id)}
                scaleTo={0.94}
                hapticKind={null}
                style={[styles.shapeTile, active && styles.tileActive]}
              >
                <BakiMiniShape shapeId={s.id} color={active ? currentColor.fill : s.defaultColor} size={38} />
                <Text style={[styles.shapeLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                  {s.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {/* Skins (20 estilos) */}
      {tab === 'color' ? (
        <View style={styles.grid}>
          {visibleColors.map((c) => {
            const active = currentColor.id === c.id;
            const owned = isOwned('skin', c.id, c.cost ?? 0);
            const tag = skinBadgeTag(c);
            return (
              <PressableScale
                key={c.id}
                onPress={() => handleSelectSkin(c)}
                scaleTo={0.94}
                hapticKind={null}
                style={[styles.swatchTile, active && styles.tileActive, !owned && styles.tileShop]}
              >
                <View
                  style={[
                    styles.swatchCircle,
                    {
                      backgroundColor: c.fill,
                      borderWidth: c.light ? 1.2 : 0,
                      borderColor: 'rgba(31,29,43,0.18)',
                    },
                  ]}
                >
                  {active ? (
                    <FlatIcon name="check" size={13} color={c.light ? THEME.ink : '#FFFFFF'} />
                  ) : c.pattern && c.pattern !== 'none' ? (
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 3.5,
                        backgroundColor: c.visorGlow,
                      }}
                    />
                  ) : null}
                </View>
                <View style={{ gap: 1 }}>
                  <Text style={[styles.tileLabel, active && styles.tileLabelActive]}>{c.label}</Text>
                  {tag && owned ? <Text style={styles.microTag}>{tag}</Text> : null}
                </View>
                {!owned && (c.cost ?? 0) > 0 ? (
                  <View style={styles.priceBadge}>
                    <FlatIcon name="coin" size={11} color="#B45309" />
                    <Text style={styles.priceText}>{c.cost}</Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {/* Ojos (6 expresiones) */}
      {tab === 'eyes' ? (
        <View style={styles.grid}>
          {EYE_OPTIONS.map((opt) => {
            const active = (pet.eyeStyle ?? 'round') === opt.id;
            return (
              <PressableScale
                key={opt.id}
                onPress={() => {
                  haptic('select');
                  onChange({ eyeStyle: opt.id });
                }}
                scaleTo={0.95}
                hapticKind={null}
                style={[styles.optionTile, active && styles.tileActive]}
              >
                <FlatIcon name={opt.icon} size={18} color={active ? THEME.violet : THEME.ink2} />
                <Text style={[styles.tileLabel, active && styles.tileLabelActive]}>{opt.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {/* Accesorios (24 artículos: Geek, Estilo, Cute, Clásico) */}
      {tab === 'accessory' ? (
        <View style={styles.grid}>
          {visibleAccessories.map((opt) => {
            const active = (pet.accessory ?? 'none') === opt.id;
            const owned = isOwned('accessory', opt.id, opt.cost);
            return (
              <PressableScale
                key={opt.id}
                onPress={() => handleSelectAccessory(opt)}
                scaleTo={0.95}
                hapticKind={null}
                style={[styles.optionTile, active && styles.tileActive, !owned && styles.tileShop]}
              >
                <View style={[styles.accDot, { backgroundColor: `${opt.swatch}22` }]}>
                  <FlatIcon name={accessoryIcon(opt.id)} size={15} color={active ? '#6D4AFF' : opt.swatch} />
                </View>
                <Text style={[styles.tileLabel, active && styles.tileLabelActive]}>{opt.label}</Text>
                {!owned && opt.cost > 0 ? (
                  <View style={styles.priceBadge}>
                    <FlatIcon name="coin" size={11} color="#B45309" />
                    <Text style={styles.priceText}>{opt.cost}</Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {/* Cuartos minimalistas estilo Pou (8 escenarios) */}
      {tab === 'room' ? (
        <View style={styles.roomGrid}>
          {visibleRooms.map((r) => {
            const active = currentRoom.id === r.id;
            const owned = isOwned('room', r.id, r.cost);
            return (
              <PressableScale
                key={r.id}
                onPress={() => handleSelectRoom(r)}
                scaleTo={0.96}
                hapticKind={null}
                style={[styles.roomCard, active && styles.tileActive, !owned && styles.tileShop]}
              >
                <View style={[styles.roomPreview, { backgroundColor: r.bg }]}>
                  <View style={[styles.roomPreviewFloor, { backgroundColor: r.floor }]} />
                  <View style={[styles.roomPreviewDot, { backgroundColor: r.accent }]} />
                  {active ? (
                    <View style={styles.roomCheckBadge}>
                      <FlatIcon name="check" size={11} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <View style={styles.roomMeta}>
                  <Text style={[styles.tileLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                    {r.label}
                  </Text>
                  {!owned && r.cost > 0 ? (
                    <View style={styles.priceBadge}>
                      <FlatIcon name="coin" size={11} color="#B45309" />
                      <Text style={styles.priceText}>{r.cost}</Text>
                    </View>
                  ) : (
                    <Text style={styles.ownedTag}>{active ? 'Activo' : 'Listo'}</Text>
                  )}
                </View>
              </PressableScale>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: 12,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: THEME.fill,
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: THEME.surface,
  },
  tabText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink2,
  },
  tabTextActive: {
    color: THEME.ink,
    fontWeight: '800',
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.fill,
  },
  filterChipActive: {
    backgroundColor: '#181920',
  },
  filterChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink2,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: PASTEL.butter,
  },
  coinText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#92400E',
  },
  shapeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shapeTile: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  shapeLabel: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatchTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  optionTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  tileActive: {
    borderColor: '#6D4AFF',
    backgroundColor: accent.violet.soft,
  },
  tileShop: {
    backgroundColor: '#FCFBFF',
  },
  swatchCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  tileLabelActive: {
    color: '#6D4AFF',
    fontWeight: '800',
  },
  microTag: {
    fontFamily: FONTS.extraBold,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#6D4AFF',
  },
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  priceText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  roomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  roomCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  roomPreview: {
    height: 54,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  roomPreviewFloor: {
    height: 18,
    width: '100%',
  },
  roomPreviewDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 14,
    height: 14,
    borderRadius: 7,
    opacity: 0.85,
  },
  roomCheckBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 6,
  },
  ownedTag: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink3,
  },
});
