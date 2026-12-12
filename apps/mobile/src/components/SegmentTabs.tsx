import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { FlatIcon, resolveFlatIcon, type FlatIconName } from './FlatIcons';
import { PressableScale } from './motion';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';

export interface SegmentItem<T extends string> {
  id: T;
  label: string;
  /** Ícono personalizado flat SVG (preferido). */
  icon?: FlatIconName;
  /** Compatibilidad con callers antiguos (se mapea automáticamente a FlatIcon, cero emojis). */
  glyph?: string;
  /** Punto indicador de pendiente. */
  dot?: boolean;
  /** Paso completado (check verde). */
  done?: boolean;
  /** Bloqueado / no clickable (ej. ya completado hoy). */
  disabled?: boolean;
}

/**
 * Selector segmentado limpio 100% flat estilo Baki (cero emojis, cero bordes gruesos de juguete).
 */
export function SegmentTabs<T extends string>({
  items,
  value,
  onChange,
  compact = false,
}: {
  items: SegmentItem<T>[];
  value: T;
  onChange: (id: T) => void;
  compact?: boolean;
}) {
  return (
    <View style={styles.bar}>
      {items.map((it) => {
        const active = it.id === value;
        const iconName: FlatIconName | null = it.done
          ? 'check-circle'
          : it.icon
            ? it.icon
            : it.glyph
              ? resolveFlatIcon(it.glyph)
              : null;
        const iconColor = it.done ? THEME.green : active ? '#6D4AFF' : THEME.ink3;

        return (
          <PressableScale
            key={it.id}
            disabled={it.disabled}
            hapticKind="select"
            onPress={() => {
              if (!it.disabled) onChange(it.id);
            }}
            scaleTo={0.96}
            style={[
              styles.tab,
              compact && styles.tabCompact,
              active && styles.tabActive,
              it.disabled && { opacity: 0.58 },
            ]}
          >
            <View style={[styles.inner, compact && { flexDirection: 'row', gap: 6 }]}>
              {iconName ? (
                <View>
                  <FlatIcon name={iconName} size={compact ? 17 : 20} color={iconColor} accent="#FFCA3A" />
                  {it.dot && !it.done ? <View style={styles.dot} /> : null}
                </View>
              ) : null}
              <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
                {it.label}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: THEME.fill,
    borderRadius: RADIUS.pill,
    padding: 5,
  },
  tab: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  tabCompact: {
    paddingVertical: 10,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  labelActive: {
    color: '#6D4AFF',
    fontWeight: '800',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF7A3D',
  },
});
