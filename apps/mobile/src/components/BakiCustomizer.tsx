import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  accent,
  BAKI_ACCESSORIES,
  BAKI_COLORS,
  BAKI_EYE_COLORS,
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

const SKIN_FILTERS: Array<{ id: FilterCat; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'classic', label: 'Clásicos' },
  { id: 'anime', label: 'Anime' },
  { id: 'comics', label: 'Cómics' },
  { id: 'geek', label: 'Geek' },
  { id: 'style', label: 'Estilo' },
  { id: 'cute', label: 'Cute' },
];

const ACCESSORY_FILTERS: Array<{ id: FilterCat; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'anime', label: 'Anime' },
  { id: 'comics', label: 'Cómics' },
  { id: 'series', label: 'Series' },
  { id: 'geek', label: 'Geek' },
  { id: 'style', label: 'Estilo' },
  { id: 'cute', label: 'Cute' },
];

function skinTag(c: BakiColorDef): { text: string; bg: string; fg: string } | null {
  if (c.category === 'anime') return { text: 'ANIME', bg: '#FCE7F3', fg: '#BE185D' };
  if (c.category === 'comics') return { text: 'CÓMIC', bg: '#FEE2E2', fg: '#B91C1C' };
  if (c.category === 'series') return { text: 'SERIE', bg: '#DCFCE7', fg: '#15803D' };
  if (c.category === 'geek') return { text: 'GEEK', bg: '#E0F2FE', fg: '#0369A1' };
  if (c.pattern === 'gold') return { text: 'LEYENDA', bg: '#FEF3C7', fg: '#B45309' };
  if (c.pattern === 'rainbow') return { text: 'PRIDE', bg: '#F3E8FF', fg: '#7E22CE' };
  if (c.category === 'cute') return { text: 'CUTE', bg: '#FCE7F3', fg: '#DB2777' };
  return null;
}

function formatCoins(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n);
}

/**
 * Estudio & Tienda ultra-organizada de Baki:
 * - Colores clásicos en grilla uniforme 5×2 + Ediciones Especiales con vista previa en vivo.
 * - 41 accesorios (Anime, Cómics, Series, Geek, Estilo, Cute) en grilla 3×N con vista previa SVG real sobre tu Baki.
 * - 8 cuartos minimalistas y 6 estilos de ojos.
 */
export function BakiCustomizer({
  pet,
  onChange,
  allowShapeChange = false,
  coins,
  bestStreak = 0,
  unlockedItems = [],
  onBuyOrEquip,
}: {
  pet: PetConfig;
  onChange: (patch: Partial<PetConfig>) => void;
  allowShapeChange?: boolean;
  stage?: PetStage;
  xp?: number;
  coins?: number;
  bestStreak?: number;
  unlockedItems?: string[];
  onBuyOrEquip?: (
    kind: 'shape' | 'skin' | 'accessory' | 'room',
    id: string,
    cost: number,
    label: string,
    unlockStreak?: number,
  ) => void;
}) {
  const tabs: Array<{ id: StudioTab; label: string }> = allowShapeChange
    ? [
        { id: 'shape', label: 'Compañero' },
        { id: 'color', label: 'Colores' },
        { id: 'eyes', label: 'Ojos' },
        { id: 'accessory', label: 'Extras' },
      ]
    : [
        { id: 'shape', label: 'Bakis' },
        { id: 'color', label: 'Colores' },
        { id: 'accessory', label: 'Extras' },
        { id: 'room', label: 'Cuartos' },
        { id: 'eyes', label: 'Ojos' },
      ];

  const [tab, setTab] = useState<StudioTab>(allowShapeChange ? 'shape' : 'shape');
  const [filter, setFilter] = useState<FilterCat>('all');

  const currentShape = resolveBakiShape(pet.bakiShape);
  const currentColor = resolveBakiColor(pet.bodyColor ?? currentShape.defaultColor);
  const currentRoom = resolveBakiRoom(pet.room);

  const isOwned = (kind: 'shape' | 'skin' | 'accessory' | 'room', id: string, cost = 0, unlockStreak?: number) => {
    if (cost <= 0) return true;
    if (unlockStreak && bestStreak >= unlockStreak) return true;
    return unlockedItems.includes(`${kind}:${id}`);
  };

  const classicColors = useMemo(
    () =>
      BAKI_COLORS.filter(
        (c) => (c.category ?? 'classic') === 'classic' && (!allowShapeChange || (c.cost ?? 0) === 0),
      ),
    [allowShapeChange],
  );

  const specialSkins = useMemo(() => {
    if (allowShapeChange) return [];
    const specials = BAKI_COLORS.filter((c) => (c.category ?? 'classic') !== 'classic');
    if (filter === 'all') return specials;
    return specials.filter((c) => c.category === filter);
  }, [allowShapeChange, filter]);

  const visibleAccessories = useMemo(() => {
    const base = allowShapeChange ? BAKI_ACCESSORIES.filter((a) => a.cost === 0) : BAKI_ACCESSORIES;
    if (filter === 'all') return base;
    return base.filter((a) => a.id === 'none' || a.category === filter);
  }, [allowShapeChange, filter]);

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

  const activeFilters = tab === 'color' ? SKIN_FILTERS : tab === 'accessory' ? ACCESSORY_FILTERS : null;

  return (
    <View style={styles.wrap}>
      {/* Barra principal limpia de pestañas */}
      <View style={styles.tabBar}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <PressableScale
              key={t.id}
              onPress={() => {
                haptic('select');
                setTab(t.id);
                setFilter('all');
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

      {/* Filtros temáticos limpios (se reinician al cambiar pestaña) */}
      {!allowShapeChange && activeFilters ? (
        <View style={styles.filterHeader}>
          <View style={styles.filterRow}>
            {activeFilters.map((cat) => {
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
        </View>
      ) : null}

      {/* Personajes Baki: 10 clásicos + 7 coleccionables colombianos (por racha o monedas) */}
      {tab === 'shape' ? (
        allowShapeChange ? (
          <View style={styles.shapeGrid}>
            {BAKI_SHAPES.filter((s) => !s.unlockCost && !s.unlockStreak).map((s) => {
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
        ) : (
          <View style={{ gap: 16 }}>
            <View style={{ gap: 8 }}>
              <Text style={styles.groupHeading}>Colección Panadería Colombiana</Text>
              <View style={styles.accGrid}>
                {BAKI_SHAPES.filter((s) => Boolean(s.unlockCost || s.unlockStreak)).map((s) => {
                  const active = currentShape.id === s.id;
                  const owned = isOwned('shape', s.id, s.unlockCost ?? 0, s.unlockStreak);
                  return (
                    <PressableScale
                      key={s.id}
                      onPress={() => {
                        haptic('select');
                        if (onBuyOrEquip) {
                          onBuyOrEquip('shape', s.id, s.unlockCost ?? 0, s.label, s.unlockStreak);
                        } else {
                          pickShape(s.id);
                        }
                      }}
                      scaleTo={0.95}
                      hapticKind={null}
                      style={[styles.accTile, active && styles.tileActive]}
                    >
                      <View style={styles.accPreviewBox}>
                        <BakiMiniShape
                          shapeId={s.id}
                          color={s.defaultColor}
                          eyeStyle={pet.eyeStyle}
                          eyeColor={pet.eyeColor}
                          size={54}
                        />
                        {active ? (
                          <View style={styles.accCheck}>
                            <FlatIcon name="check" size={10} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.accLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                        {s.label}
                      </Text>
                      {!owned ? (
                        <View style={styles.unlockRow}>
                          {s.unlockStreak ? (
                            <View style={styles.streakMiniPill}>
                              <FlatIcon name="flame" size={9} color="#EA580C" />
                              <Text style={styles.streakMiniText}>{s.unlockStreak}d</Text>
                            </View>
                          ) : null}
                          {(s.unlockCost ?? 0) > 0 ? (
                            <View style={styles.priceBadge}>
                              <FlatIcon name="coin" size={9} color="#B45309" />
                              <Text style={styles.priceText}>{formatCoins(s.unlockCost ?? 0)}</Text>
                            </View>
                          ) : null}
                        </View>
                      ) : (
                        <Text style={styles.ownedTag}>{active ? 'Activo' : 'Tuyo'}</Text>
                      )}
                    </PressableScale>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={styles.groupHeading}>Clásicos iniciales</Text>
              <View style={styles.accGrid}>
                {BAKI_SHAPES.filter((s) => !s.unlockCost && !s.unlockStreak).map((s) => {
                  const active = currentShape.id === s.id;
                  return (
                    <PressableScale
                      key={s.id}
                      onPress={() => {
                        haptic('select');
                        if (onBuyOrEquip) {
                          onBuyOrEquip('shape', s.id, 0, s.label);
                        } else {
                          pickShape(s.id);
                        }
                      }}
                      scaleTo={0.95}
                      hapticKind={null}
                      style={[styles.accTile, active && styles.tileActive]}
                    >
                      <View style={styles.accPreviewBox}>
                        <BakiMiniShape
                          shapeId={s.id}
                          color={active ? currentColor.fill : s.defaultColor}
                          eyeStyle={pet.eyeStyle}
                          eyeColor={pet.eyeColor}
                          size={52}
                        />
                        {active ? (
                          <View style={styles.accCheck}>
                            <FlatIcon name="check" size={10} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.accLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                        {s.label}
                      </Text>
                      <Text style={styles.ownedTag}>{active ? 'Activo' : 'Gratis'}</Text>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          </View>
        )
      ) : null}

      {/* Colores & Skins: organizados en 2 bloques limpios y perfectamente alineados */}
      {tab === 'color' ? (
        <View style={{ gap: 16 }}>
          {filter === 'all' || filter === 'classic' ? (
            <View style={{ gap: 8 }}>
              {!allowShapeChange ? <Text style={styles.groupHeading}>Colores clásicos</Text> : null}
              <View style={styles.classicGrid}>
                {classicColors.map((c) => {
                  const active = currentColor.id === c.id;
                  const owned = isOwned('skin', c.id, c.cost ?? 0);
                  return (
                    <PressableScale
                      key={c.id}
                      onPress={() => handleSelectSkin(c)}
                      scaleTo={0.93}
                      hapticKind={null}
                      style={[styles.classicCell, active && styles.classicCellActive]}
                    >
                      <View
                        style={[
                          styles.classicDot,
                          {
                            backgroundColor: c.fill,
                            borderWidth: c.light ? 1.5 : 0,
                            borderColor: 'rgba(24,25,32,0.16)',
                          },
                          active && styles.classicDotActive,
                        ]}
                      >
                        {active ? (
                          <FlatIcon name="check" size={14} color={c.light ? THEME.ink : '#FFFFFF'} />
                        ) : !owned ? (
                          <FlatIcon name="lock" size={11} color={c.light ? THEME.ink2 : 'rgba(255,255,255,0.88)'} />
                        ) : null}
                      </View>
                      <Text style={[styles.classicLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                        {c.label}
                      </Text>
                      {!owned && (c.cost ?? 0) > 0 ? (
                        <Text style={styles.classicPrice}>{formatCoins(c.cost ?? 0)}</Text>
                      ) : null}
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          ) : null}

          {!allowShapeChange && filter !== 'classic' && specialSkins.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.groupHeading}>Ediciones especiales</Text>
              <View style={styles.specialGrid}>
                {specialSkins.map((c) => {
                  const active = currentColor.id === c.id;
                  const owned = isOwned('skin', c.id, c.cost ?? 0);
                  const badge = skinTag(c);
                  return (
                    <PressableScale
                      key={c.id}
                      onPress={() => handleSelectSkin(c)}
                      scaleTo={0.96}
                      hapticKind={null}
                      style={[styles.specialCard, active && styles.tileActive]}
                    >
                      <View style={styles.specialAvatarWrap}>
                        <BakiMiniShape
                          shapeId={currentShape.id}
                          color={c.fill}
                          eyeStyle={pet.eyeStyle}
                          eyeColor={pet.eyeColor}
                          size={44}
                        />
                      </View>
                      <View style={styles.specialInfo}>
                        <Text style={[styles.specialTitle, active && styles.tileLabelActive]} numberOfLines={1}>
                          {c.label}
                        </Text>
                        <View style={styles.specialMetaRow}>
                          {badge ? (
                            <View style={[styles.tagPill, { backgroundColor: badge.bg }]}>
                              <Text style={[styles.tagText, { color: badge.fg }]}>{badge.text}</Text>
                            </View>
                          ) : null}
                          {!owned && (c.cost ?? 0) > 0 ? (
                            <View style={styles.priceBadge}>
                              <FlatIcon name="coin" size={10} color="#B45309" />
                              <Text style={styles.priceText}>{formatCoins(c.cost ?? 0)}</Text>
                            </View>
                          ) : (
                            <Text style={styles.ownedTag}>{active ? 'Activo' : 'Tuyo'}</Text>
                          )}
                        </View>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Accesorios: grilla uniforme 3×N con vista previa SVG real de tu Baki usándolo */}
      {tab === 'accessory' ? (
        <View style={styles.accGrid}>
          {visibleAccessories.map((opt) => {
            const active = (pet.accessory ?? 'none') === opt.id;
            const owned = isOwned('accessory', opt.id, opt.cost);
            return (
              <PressableScale
                key={opt.id}
                onPress={() => handleSelectAccessory(opt)}
                scaleTo={0.95}
                hapticKind={null}
                style={[styles.accTile, active && styles.tileActive]}
              >
                <View style={styles.accPreviewBox}>
                  <BakiMiniShape
                    shapeId={currentShape.id}
                    color={currentColor.fill}
                    accessory={opt.id}
                    eyeStyle={pet.eyeStyle}
                    eyeColor={pet.eyeColor}
                    size={54}
                  />
                  {active ? (
                    <View style={styles.accCheck}>
                      <FlatIcon name="check" size={10} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.accLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                  {opt.label}
                </Text>
                {!owned && opt.cost > 0 ? (
                  <View style={styles.priceBadge}>
                    <FlatIcon name="coin" size={10} color="#B45309" />
                    <Text style={styles.priceText}>{formatCoins(opt.cost)}</Text>
                  </View>
                ) : (
                  <Text style={styles.ownedTag}>{active ? 'Puesto' : 'Gratis'}</Text>
                )}
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {/* Cuartos minimalistas (grilla limpia 2×4) */}
      {tab === 'room' ? (
        <View style={styles.roomGrid}>
          {BAKI_ROOMS.map((r) => {
            const active = currentRoom.id === r.id;
            const owned = isOwned('room', r.id, r.cost);
            return (
              <PressableScale
                key={r.id}
                onPress={() => handleSelectRoom(r)}
                scaleTo={0.96}
                hapticKind={null}
                style={[styles.roomCard, active && styles.tileActive]}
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
                      <FlatIcon name="coin" size={10} color="#B45309" />
                      <Text style={styles.priceText}>{formatCoins(r.cost)}</Text>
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

      {/* Ojos: forma (3×2) + color de ojos personalizado (5×2) */}
      {tab === 'eyes' ? (
        <View style={{ gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Text style={styles.groupHeading}>Expresión</Text>
            <View style={styles.accGrid}>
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
                    style={[styles.accTile, active && styles.tileActive]}
                  >
                    <BakiMiniShape
                      shapeId={currentShape.id}
                      color={currentColor.fill}
                      eyeStyle={opt.id}
                      eyeColor={pet.eyeColor}
                      size={48}
                    />
                    <Text style={[styles.accLabel, active && styles.tileLabelActive]}>{opt.label}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.groupHeading}>Color de ojos</Text>
            <View style={styles.classicGrid}>
              {BAKI_EYE_COLORS.map((ec) => {
                const currentEyeVal = pet.eyeColor && BAKI_EYE_COLORS.some((x) => x.hex.toLowerCase() === pet.eyeColor?.toLowerCase())
                  ? pet.eyeColor.toLowerCase()
                  : 'auto';
                const active = currentEyeVal === ec.hex.toLowerCase();
                const dotFill = ec.hex === 'auto' ? currentColor.eye : ec.hex;
                return (
                  <PressableScale
                    key={ec.id}
                    onPress={() => {
                      haptic('select');
                      onChange({ eyeColor: ec.hex });
                    }}
                    scaleTo={0.93}
                    hapticKind={null}
                    style={[styles.classicCell, active && styles.classicCellActive]}
                  >
                    <View
                      style={[
                        styles.classicDot,
                        {
                          backgroundColor: dotFill,
                          borderWidth: 1.5,
                          borderColor: 'rgba(24,25,32,0.18)',
                        },
                        active && styles.classicDotActive,
                      ]}
                    >
                      {active ? (
                        <FlatIcon name="check" size={14} color={ec.light || dotFill === '#FFFFFF' ? THEME.ink : '#FFFFFF'} />
                      ) : null}
                    </View>
                    <Text style={[styles.classicLabel, active && styles.tileLabelActive]} numberOfLines={1}>
                      {ec.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {typeof coins === 'number' && !allowShapeChange ? (
        <Text style={styles.shopFootHint}>
          Tienes {coins.toLocaleString('es-CO')} monedas · Completa lecciones, cofres y duelos para ganar más.
        </Text>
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
    fontSize: 12.5,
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
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  groupHeading: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  // Grilla limpia 5×2 para colores clásicos
  classicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  classicCell: {
    width: '18%',
    flexGrow: 1,
    minWidth: 58,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
    gap: 4,
  },
  classicCellActive: {
    borderColor: '#6D4AFF',
    backgroundColor: accent.violet.soft,
  },
  classicDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  classicDotActive: {
    transform: [{ scale: 1.06 }],
  },
  classicLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink2,
    textAlign: 'center',
  },
  classicPrice: {
    fontFamily: FONTS.extraBold,
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  // Tarjetas uniformes 2 columnas para skins especiales
  specialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  specialCard: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  specialAvatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specialInfo: {
    flex: 1,
    gap: 4,
  },
  specialTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  specialMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  tagPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  // Grilla uniforme 3×N para accesorios con vista previa SVG real
  accGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  accTile: {
    width: '30.5%',
    flexGrow: 1,
    minWidth: 96,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
    gap: 5,
  },
  accPreviewBox: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  accCheck: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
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
  tileActive: {
    borderColor: '#6D4AFF',
    backgroundColor: accent.violet.soft,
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
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: RADIUS.pill,
  },
  priceText: {
    fontFamily: FONTS.extraBold,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#92400E',
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  streakMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: RADIUS.pill,
  },
  streakMiniText: {
    fontFamily: FONTS.extraBold,
    fontSize: 10,
    fontWeight: '800',
    color: '#C2410C',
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
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.ink3,
  },
  shopFootHint: {
    fontFamily: FONTS.semi,
    fontSize: 11.5,
    color: THEME.ink3,
    textAlign: 'center',
    marginTop: 2,
  },
});
