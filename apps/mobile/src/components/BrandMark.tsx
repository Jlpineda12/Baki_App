import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { THEME } from '../theme/colors';

const BAKI_ISO_BODY =
  'M 16 32 C 16 20 24 15 40 15 C 56 15 64 20 64 32 L 66 56 C 66 66 58 72 40 72 C 22 72 14 66 14 56 Z';

const BAKI_ISO_GLAZE =
  'M 10 12 H 70 V 31 C 66 36 60 36 57 31 C 54 27 50 28 48 33 C 45.5 39 39.5 38.5 38 32 C 36.5 27 31 27.5 28 32 C 24.5 37 18.5 36.5 15 31 C 13 28 11 29 10 31 Z';

/**
 * Isotipo oficial de Baki (100% vector SVG flat, sin sombras):
 * silueta acolchada de ponqué con inclinación alegre, glaseado suave, ojos cápsula y chispa cálida.
 */
export function BrandMark({
  size = 34,
  variant = 'violet',
  style,
}: {
  size?: number;
  variant?: 'violet' | 'badge' | 'light' | 'soft' | 'ink';
  style?: StyleProp<ViewStyle>;
}) {
  const isViolet = variant === 'violet';
  const isLight = variant === 'light';
  const isInk = variant === 'ink';

  const bgFill = isViolet
    ? '#6D4AFF'
    : isInk
      ? '#181920'
      : variant === 'badge'
        ? '#EFE8FF'
        : variant === 'soft'
          ? '#FFF0DB'
          : null;

  const bodyColor = isViolet || isInk || isLight ? '#FFFFFF' : '#181920';
  const glazeColor = isViolet
    ? '#E6DEFF'
    : isInk
      ? '#E5E7F2'
      : isLight
        ? '#E6DEFF'
        : '#2E3142';
  const eyeColor = isViolet || isInk || isLight ? '#181920' : '#FFFFFF';
  const flameColor = isViolet || isInk || isLight ? '#FFCA3A' : '#FF7A3D';
  const clipId = `bakiIso-${variant}-${size}`;

  return (
    <View style={[{ width: size, height: size }, style]} accessibilityLabel="Baki">
      <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <Defs>
          <ClipPath id={clipId}>
            <Path d={BAKI_ISO_BODY} />
          </ClipPath>
        </Defs>

        {bgFill ? <Rect x="0" y="0" width="80" height="80" rx="24" fill={bgFill} /> : null}

        {/* Dots orbitales de pulso */}
        <Circle cx="11" cy="29" r="2.3" fill={isViolet ? '#FFCA3A' : bodyColor} opacity={isViolet ? 0.95 : 0.4} />
        <Circle cx="69" cy="47" r="2.5" fill={bodyColor} opacity={isViolet ? 0.65 : 0.35} />

        <G transform="rotate(-5 40 46)">
          {/* Chispa/llamita superior */}
          <Path d="M 40 5.5 C 43 9.5 43.2 13 40 14.8 C 36.8 13 37 9.5 40 5.5 Z" fill={flameColor} />
          <G clipPath={`url(#${clipId})`}>
            <Path d={BAKI_ISO_BODY} fill={bodyColor} />
            <Path d={BAKI_ISO_GLAZE} fill={glazeColor} />
          </G>
          <Rect x="27.5" y="42" width="7.2" height="14.5" rx="3.6" fill={eyeColor} />
          <Rect x="45.3" y="42" width="7.2" height="14.5" rx="3.6" fill={eyeColor} />
        </G>
      </Svg>
    </View>
  );
}

/**
 * Logotipo escultórico en SVG puro: "baki"
 * Letras minúsculas gorditas y curvas con recortes transparentes (evenodd),
 * ritmo juguetón y el punto de la "i" convertido en un mini Baki inclinado + chispa de voz.
 */
export function BakiWordmarkSvg({
  height = 28,
  inverted = false,
  accentColor,
}: {
  height?: number;
  inverted?: boolean;
  accentColor?: string;
}) {
  const width = Math.round(height * (242 / 84));
  const ink = inverted ? '#FFFFFF' : '#181920';
  const dotBg = accentColor ?? (inverted ? '#FFCA3A' : '#6D4AFF');
  const dotEyes = inverted ? '#181920' : '#FFFFFF';
  const spark = inverted ? '#FFFFFF' : '#FF7A3D';

  return (
    <Svg width={width} height={height} viewBox="0 0 242 84" fill="none" accessibilityLabel="baki">
      {/* b */}
      <G transform="rotate(-3 38 48)">
        <Path
          fillRule="evenodd"
          fill={ink}
          d="M 18 14 C 18 9.6 21.6 6.5 25.8 6.5 C 30 6.5 33.4 9.6 33.4 14 L 33.4 29.5 C 37.2 26.2 42 24.5 47.8 24.5 C 62.6 24.5 72 35.2 72 50.8 C 72 66.4 62.2 76.8 47 76.8 C 39.2 76.8 33.4 74 29.8 69.8 C 28.6 73.2 26.2 75.5 23.2 75.5 C 19.6 75.5 18 72.5 18 68 Z M 46.5 38.5 C 40.5 38.5 36.2 43.2 36.2 50.6 C 36.2 58 40.5 62.8 46.5 62.8 C 52.6 62.8 56.6 58 56.6 50.6 C 56.6 43.2 52.6 38.5 46.5 38.5 Z"
        />
      </G>

      {/* a */}
      <G transform="rotate(2.4 109 52)">
        <Path
          fillRule="evenodd"
          fill={ink}
          d="M 109.5 24.5 C 125 24.5 135.5 34.4 135.5 50.2 L 135.5 65.5 C 135.5 70.6 137.8 73.2 140 74.2 C 136.5 77 128.4 77.6 123.5 73.8 C 122 72.6 121 70.6 120.5 68.5 C 116.4 74.4 109.6 77.2 101 77.2 C 86.8 77.2 77.2 66.5 77.2 51 C 77.2 35.2 88.4 24.5 109.5 24.5 Z M 104.2 38.6 C 97.6 38.6 93.2 43.4 93.2 50.8 C 93.2 58.2 97.6 63 104.2 63 C 111 63 115.6 58.2 115.6 50.8 C 115.6 43.4 111 38.6 104.2 38.6 Z"
        />
      </G>

      {/* k */}
      <G transform="rotate(-1.8 174 44)">
        <Rect x="148" y="7.5" width="15.8" height="69" rx="7.9" fill={ink} />
        <Path
          fill={ink}
          d="M 161 52 C 169 44 176 34 182.2 28.2 C 185.4 25.2 190.4 25.2 193.5 28.4 C 196.5 31.5 196.2 36.4 192.8 39.8 C 186.6 46 178 52.4 170 57.4 Z"
        />
        <Path
          fill={ink}
          d="M 165.5 49 C 175 49 186.2 56.2 194.8 66.2 C 197.6 69.5 196.8 74.4 193.2 76.6 C 189.5 78.8 184.8 78 181.8 74.4 C 175.8 66.6 168 60.5 160 58 Z"
        />
      </G>

      {/* i + punto mini-Baki inclinado */}
      <G transform="rotate(2.2 215 50)">
        <Rect x="206.8" y="25" width="15.6" height="51.2" rx="7.8" fill={ink} />
      </G>
      <G transform="rotate(-10 215 11)">
        <Rect x="205" y="2" width="19.5" height="16.8" rx="6.5" fill={dotBg} />
        <Rect x="210.5" y="7.6" width="2.5" height="5.4" rx="1.25" fill={dotEyes} />
        <Rect x="216.6" y="7.6" width="2.5" height="5.4" rx="1.25" fill={dotEyes} />
      </G>
      <Circle cx="232" cy="7.5" r="3.6" fill={spark} opacity={inverted ? 0.9 : 1} />
    </Svg>
  );
}

/** Marca completa: isotipo Baki + logotipo escultórico en SVG. */
export function BrandWordmark({
  size = 32,
  inverted = false,
  showMark = true,
  stacked = false,
}: {
  size?: number;
  inverted?: boolean;
  showMark?: boolean;
  stacked?: boolean;
}) {
  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      {showMark ? <BrandMark size={size} variant={inverted ? 'light' : 'violet'} /> : null}
      <BakiWordmarkSvg height={Math.round(size * 0.86)} inverted={inverted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  stacked: {
    flexDirection: 'column',
    gap: 10,
  },
  word: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.ink,
    letterSpacing: -0.5,
  },
});
