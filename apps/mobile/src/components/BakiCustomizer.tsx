import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  accent,
  BAKI_COLORS,
  BAKI_SHAPES,
  resolveBakiColor,
  resolveBakiShape,
  type BakiAccessoryId,
  type BakiShapeId,
} from '@lingopulse/shared';
import { Text } from '../i18n';
import { PET_STAGES, stageCopyForShape, type EyeStyle, type PetConfig, type PetStage } from '../game/pet';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { BakiMiniShape, canUseAccessories } from './BakiBuddy';
import { FlatIcon, type FlatIconName } from './FlatIcons';
import { AnimatedBar, haptic, PressableScale } from './motion';

type StudioTab = 'shape' | 'color' | 'eyes' | 'accessory';

const EYE_OPTIONS: Array<{ id: EyeStyle; label: string; icon: FlatIconName }> = [
  { id: 'round', label: 'Píldora', icon: 'eye-pill' },
  { id: 'sparkle', label: 'Redondos', icon: 'eye-round' },
  { id: 'cool', label: 'Visor', icon: 'visor' },
  { id: 'happy', label: 'Feliz', icon: 'smile' },
  { id: 'wink', label: 'Guiño', icon: 'eye' },
  { id: 'sleepy', label: 'Zen', icon: 'moon' },
];

const ACCESSORY_OPTIONS: Array<{ id: BakiAccessoryId; label: string; icon: FlatIconName }> = [
  { id: 'candle', label: 'Velita', icon: 'candle' },
  { id: 'cherry', label: 'Cereza', icon: 'cherry' },
  { id: 'glasses', label: 'Gafas', icon: 'glasses' },
  { id: 'headphones', label: 'Audífonos', icon: 'headphones' },
  { id: 'halo', label: 'Halo', icon: 'halo' },
  { id: 'crown', label: 'Corona', icon: 'crown' },
  { id: 'none', label: 'Libre', icon: 'none' },
];

/**
 * Personalizador limpio de Baki:
 * - Durante el registro (`allowShapeChange = true`): el usuario elige 1 de las 10 formas definitivas.
 * - Dentro de la app (`allowShapeChange = false`): la mascota queda fija y solo se personalizan color, ojos y accesorios.
 * - Sin selector de fondo y sin botones manuales de animación (Baki reacciona de forma natural a lo que haces).
 */
export function BakiCustomizer({
  pet,
  onChange,
  allowShapeChange = false,
  stage,
  xp = 0,
}: {
  pet: PetConfig;
  onChange: (patch: Partial<PetConfig>) => void;
  allowShapeChange?: boolean;
  stage?: PetStage;
  xp?: number;
}) {
  const accessoriesUnlocked = canUseAccessories(stage);
  const teenStage = PET_STAGES.find((s) => s.id === 'teen')!;
  const currentStageCopy = stage ? stageCopyForShape(stage, pet.bakiShape) : null;
  const xpNeededForTeen = Math.max(0, teenStage.minXp - xp);
  const teenProgress = Math.max(0.04, Math.min(1, xp / teenStage.minXp));

  const tabs: Array<{ id: StudioTab; label: string; locked?: boolean }> = allowShapeChange
    ? [
        { id: 'shape', label: 'Compañero' },
        { id: 'color', label: 'Color' },
        { id: 'eyes', label: 'Ojos' },
        ...(accessoriesUnlocked ? [{ id: 'accessory' as const, label: 'Extra' }] : []),
      ]
    : [
        { id: 'color', label: 'Color' },
        { id: 'eyes', label: 'Ojos' },
        { id: 'accessory', label: 'Extra', locked: !accessoriesUnlocked },
      ];

  const [tab, setTab] = useState<StudioTab>(allowShapeChange ? 'shape' : 'color');
  const currentShape = resolveBakiShape(pet.bakiShape);
  const currentColor = resolveBakiColor(pet.bodyColor ?? currentShape.defaultColor);

  const pickShape = (id: BakiShapeId) => {
    const s = resolveBakiShape(id);
    haptic('select');
    onChange({
      bakiShape: id,
      bodyColor: s.defaultColor,
      accessory: accessoriesUnlocked ? s.defaultAccessory : 'none',
      glasses: accessoriesUnlocked && s.defaultAccessory === 'glasses' ? 'round' : 'none',
    });
  };

  return (
    <View style={styles.wrap}>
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
              <View style={styles.tabInner}>
                {t.locked ? <FlatIcon name="lock" size={12} color={active ? THEME.ink : THEME.ink3} /> : null}
                <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>
                  {t.label}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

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

      {tab === 'color' ? (
        <View style={styles.grid}>
          {BAKI_COLORS.map((c) => {
            const active = currentColor.id === c.id;
            return (
              <PressableScale
                key={c.id}
                onPress={() => {
                  haptic('select');
                  onChange({ bodyColor: c.fill });
                }}
                scaleTo={0.94}
                hapticKind={null}
                style={[styles.swatchTile, active && styles.tileActive]}
              >
                <View
                  style={[
                    styles.swatchCircle,
                    { backgroundColor: c.fill, borderWidth: c.light ? 1 : 0, borderColor: 'rgba(31,29,43,0.16)' },
                  ]}
                >
                  {active ? <FlatIcon name="check" size={14} color={c.light ? THEME.ink : '#FFFFFF'} /> : null}
                </View>
                <Text style={[styles.tileLabel, active && styles.tileLabelActive]}>{c.label}</Text>
              </PressableScale>
            );
          })}
        </View>
      ) : null}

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

      {tab === 'accessory' ? (
        accessoriesUnlocked ? (
          <View style={styles.grid}>
            {ACCESSORY_OPTIONS.map((opt) => {
              const active = (pet.accessory ?? 'none') === opt.id;
              return (
                <PressableScale
                  key={opt.id}
                  onPress={() => {
                    haptic('select');
                    onChange({ accessory: opt.id, glasses: opt.id === 'glasses' ? 'round' : 'none' });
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
        ) : (
          <View style={styles.lockedCard}>
            <View style={styles.lockedHeader}>
              <View style={styles.lockedIconBadge}>
                <FlatIcon name="lock" size={20} color="#6D4AFF" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.lockedTitle}>Aún es muy pequeño para accesorios</Text>
                <Text style={styles.lockedSub}>
                  Ahora es {currentStageCopy?.label.toLowerCase() ?? 'pequeño'}. Se desbloquean cuando crezca a etapa Joven.
                </Text>
              </View>
            </View>

            <View style={styles.lockedProgressWrap}>
              <View style={styles.lockedProgressRow}>
                <Text style={styles.lockedProgressLabel}>Camino a Joven</Text>
                <Text style={styles.lockedProgressVal}>
                  {xpNeededForTeen > 0 ? `Faltan ${xpNeededForTeen} XP` : '¡Listo!'}
                </Text>
              </View>
              <AnimatedBar value={teenProgress} colors={['#6D4AFF', '#6D4AFF']} height={8} track="#E5E0F5" />
            </View>

            <View style={styles.lockedPreviewRow}>
              {ACCESSORY_OPTIONS.filter((o) => o.id !== 'none').map((opt) => (
                <View key={opt.id} style={styles.lockedChip}>
                  <FlatIcon name={opt.icon} size={15} color={THEME.ink3} />
                  <Text style={styles.lockedChipText}>{opt.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: 14,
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
  tabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  lockedCard: {
    backgroundColor: PASTEL.violet,
    borderRadius: 22,
    padding: 16,
    gap: 14,
  },
  lockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lockedIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    fontWeight: '800',
    color: THEME.ink,
  },
  lockedSub: {
    fontFamily: FONTS.semi,
    fontSize: 13,
    lineHeight: 18,
    color: THEME.ink2,
  },
  lockedProgressWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 7,
  },
  lockedProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockedProgressLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  lockedProgressVal: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  lockedPreviewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  lockedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.68)',
    opacity: 0.72,
  },
  lockedChipText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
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
  shapeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  // 2 columnas amplias en móvil para que ningún nombre ("Empanada", "Pandebono") se corte nunca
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  optionTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  tileActive: {
    borderColor: '#6D4AFF',
    backgroundColor: accent.violet.soft,
  },
  swatchCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink2,
  },
  tileLabelActive: {
    color: '#6D4AFF',
    fontWeight: '800',
  },
});
