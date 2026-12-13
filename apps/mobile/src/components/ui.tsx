import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Text } from '../i18n';
import { COLORS, RADIUS, SHADOW, THEME, TYPE, type GradientKey } from '../theme/colors';
import { FlatIcon, resolveFlatIcon } from './FlatIcons';
import { AnimatedBar, PressableScale, ScoreRing, scoreGradient } from './motion';
import { Glyph } from './Glyph';

export type IconName = string;

export function Icon({ name, size = 20, color = THEME.ink }: { name: IconName; size?: number; color?: string }) {
  return <FlatIcon name={resolveFlatIcon(name)} size={size} color={color} />;
}

const TILE_COLORS: Record<GradientKey, string> = {
  speaking: THEME.red,
  listening: THEME.violet,
  reading: THEME.green,
  writing: THEME.orange,
  daily: THEME.blue,
  lesson: THEME.violet,
  pet: '#EE428A',
  gold: THEME.goldBright,
  ink: THEME.ink,
};

/** Baldosa flat limpia con ícono SVG personalizado (sin degradados plásticos). */
export function IconTile({
  name,
  gradient = 'daily',
  size = 40,
  iconSize,
  style,
}: {
  name: IconName;
  gradient?: GradientKey;
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: TILE_COLORS[gradient] ?? THEME.violet,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <FlatIcon name={resolveFlatIcon(name)} size={iconSize ?? Math.round(size * 0.52)} color="#FFFFFF" />
    </View>
  );
}

type Tone = 'default' | 'blue' | 'purple' | 'green' | 'amber' | 'coral' | 'gold' | 'ink';

/** Tarjetas pastel suaves estilo Paired / Ahead (sin bordes duros de juguete). */
const TONES: Record<Exclude<Tone, 'default'>, { bg: string; edge: string }> = {
  blue: { bg: '#EEF4FF', edge: '#DCE8FF' },
  purple: { bg: '#F2EEFF', edge: '#E4DCFF' },
  green: { bg: '#EAF8F0', edge: '#D2F0DF' },
  amber: { bg: '#FFF5E4', edge: '#FAE4BD' },
  coral: { bg: '#FFF0F2', edge: '#FCD8DE' },
  gold: { bg: '#FDF4DC', edge: '#F4E2B2' },
  ink: { bg: '#F3F1EC', edge: '#E5E2D9' },
};

export function Card({
  children,
  style,
  tone = 'default',
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: Tone;
}) {
  return (
    <View
      style={[
        styles.card,
        tone !== 'default' && { backgroundColor: TONES[tone].bg, borderColor: TONES[tone].edge, shadowOpacity: 0.02 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Eyebrow({
  children,
  color,
  icon,
}: {
  children: React.ReactNode;
  color?: string;
  icon?: IconName;
}) {
  return (
    <View style={styles.eyebrowRow}>
      {icon ? <FlatIcon name={resolveFlatIcon(icon)} size={14} color={color ?? THEME.ink3} /> : null}
      <Text style={[TYPE.caption, color ? { color } : null]}>{children}</Text>
    </View>
  );
}

export function LargeTitle({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={TYPE.largeTitle}>{children}</Text>
      {subtitle ? (
        <Text style={TYPE.subhead}>{subtitle.charAt(0).toUpperCase() + subtitle.slice(1)}</Text>
      ) : null}
    </View>
  );
}

export function Title({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[TYPE.title2, style]}>{children}</Text>;
}

export function Body({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[TYPE.body, style]}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[TYPE.footnote, style]}>{children}</Text>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger' | 'dark' | 'gold' | 'blue';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  small,
  icon,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  small?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const v = {
    primary: { bg: THEME.blue, fg: '#FFFFFF', borderBottom: THEME.blueDeep },
    dark: { bg: THEME.violet, fg: '#FFFFFF', borderBottom: THEME.violetDeep },
    blue: { bg: THEME.blue, fg: '#FFFFFF', borderBottom: THEME.blueDeep },
    secondary: { bg: THEME.fill, fg: THEME.ink, borderBottom: '#D5DFEE' },
    ghost: { bg: 'transparent', fg: THEME.blue, borderBottom: 'transparent' },
    success: { bg: THEME.green, fg: '#FFFFFF', borderBottom: THEME.greenDeep },
    danger: { bg: THEME.red, fg: '#FFFFFF', borderBottom: THEME.redDeep },
    // Sobre el degradado dorado (claro) el texto va en tinta: el blanco no se leía (2.4:1).
    gold: { bg: THEME.goldBright, fg: THEME.ink, borderBottom: THEME.goldDeep },
  }[variant];
  const content = (
    <View style={styles.buttonInner}>
      {icon ? <FlatIcon name={resolveFlatIcon(icon)} size={small ? 15 : 18} color={v.fg} /> : null}
      <Text style={[styles.buttonText, small && styles.buttonTextSmall, { color: v.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
  return (
    <PressableScale
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={[
        styles.button,
        small && styles.buttonSmall,
        {
          backgroundColor: v.bg,
          borderBottomWidth: variant === 'ghost' ? 0 : small ? 3 : 4,
          borderBottomColor: v.borderBottom,
        },
        disabled && { opacity: 0.38 },
        style,
      ]}
    >
      {content}
    </PressableScale>
  );
}

export function Chip({
  label,
  active,
  onPress,
  color = THEME.blue,
  icon,
  glyph,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: IconName;
  /** Ícono propio (ver Glyph). */
  glyph?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      hapticKind="select"
      scaleTo={0.94}
      accessibilityLabel={label}
      style={[
        styles.chip,
        active && {
          backgroundColor: color,
          borderBottomColor: 'rgba(0,0,0,0.18)',
        },
        style,
      ]}
    >
      <View style={styles.buttonInner}>
        {glyph ? <Glyph name={glyph} size={20} /> : null}
        {icon ? <FlatIcon name={resolveFlatIcon(icon)} size={14} color={active ? '#FFFFFF' : THEME.ink2} /> : null}
        <Text style={[styles.chipText, active && { color: '#FFFFFF', fontWeight: '700' }]}>{label}</Text>
      </View>
    </PressableScale>
  );
}

export function Badge({
  label,
  color = THEME.ink2,
  bg = THEME.fill,
  icon,
}: {
  label: string;
  color?: string;
  bg?: string;
  icon?: IconName;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <FlatIcon name={resolveFlatIcon(icon)} size={12} color={color} /> : null}
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({
  value,
  color = THEME.blue,
  height = 8,
  colors,
}: {
  value: number;
  color?: string;
  height?: number;
  colors?: readonly [string, string];
}) {
  return <AnimatedBar value={value} height={height} colors={colors ?? [color, color]} />;
}

export function StatBar({
  label,
  value,
  colors,
  icon,
}: {
  label: string;
  value: number;
  colors: readonly [string, string];
  icon: IconName;
}) {
  return (
    <View style={{ gap: 6 }}>
      <View style={ui.rowBetween}>
        <View style={ui.row}>
          <FlatIcon name={resolveFlatIcon(icon)} size={15} color={colors[1]} />
          <Text style={styles.statLabel}>{label}</Text>
        </View>
        <Text style={styles.statValue}>{Math.round(value)}%</Text>
      </View>
      <AnimatedBar value={value / 100} colors={value < 25 ? ['#FF8A9B', '#FF375F'] : colors} height={6} />
    </View>
  );
}

export function scoreColor(score: number): string {
  return scoreGradient(score)[1];
}

export function ScoreBubble({ score, size = 84, label }: { score: number; size?: number; label?: string }) {
  return <ScoreRing score={score} size={size} label={label} />;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[ui.rowBetween, { marginTop: 10, paddingHorizontal: 2 }]}>
      <Text style={TYPE.title2}>{title}</Text>
      {action ? (
        <PressableScale onPress={onAction} hapticKind="select">
          <View style={ui.row}>
            <Text style={styles.sectionAction}>{action}</Text>
            <FlatIcon name="chevron-right" size={14} color={THEME.blue} />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  gradient,
  icon,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  gradient?: GradientKey;
  icon?: IconName;
}) {
  return (
    <View style={{ gap: 14 }}>
      <PressableScale onPress={onBack} accessibilityLabel="Volver" hapticKind="light" scaleTo={0.95} style={styles.backBtn}>
        <FlatIcon name="arrow-left" size={16} color={THEME.ink} />
        <Text style={styles.backText}>Volver</Text>
      </PressableScale>
      <View style={[ui.row, { gap: 12 }]}>
        {icon && gradient ? <IconTile name={icon} gradient={gradient} size={46} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={TYPE.title1} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? <Text style={TYPE.subhead}>{subtitle}</Text> : null}
        </View>
      </View>
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: THEME.hairline }} />;
}

export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  screen: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 132, gap: 20 },
  input: {
    minHeight: 120,
    borderRadius: RADIUS.control,
    padding: 14,
    fontSize: 16,
    lineHeight: 23,
    color: THEME.ink,
    backgroundColor: THEME.fill,
    textAlignVertical: 'top',
  },
});

const styles = StyleSheet.create({
  // Superficie limpia y espaciosa (estilo Headspace / Paired): aire + elevación sutil sin bordes pesados.
  card: {
    backgroundColor: THEME.surface,
    borderRadius: RADIUS.card,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
  },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  button: {
    paddingVertical: 15,
    paddingHorizontal: 22,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonSmall: { paddingVertical: 10, paddingHorizontal: 16 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  buttonTextSmall: { fontSize: 14 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.surface,
    ...SHADOW.card,
    shadowOpacity: 0.04,
  },
  chipText: { fontSize: 14, fontWeight: '600', color: THEME.ink2, letterSpacing: -0.1 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '600', letterSpacing: -0.1 },
  statLabel: { fontSize: 13, fontWeight: '500', color: THEME.ink2 },
  statValue: { fontSize: 13, fontWeight: '600', color: THEME.ink, fontVariant: ['tabular-nums'] },
  sectionAction: { fontSize: 15, fontWeight: '500', color: THEME.blue },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3,
    borderBottomColor: '#D5D1E3',
  },
  backText: { fontSize: 14, color: THEME.ink, fontWeight: '800', letterSpacing: -0.1 },
});

export { COLORS };
