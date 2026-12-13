import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { THEME } from '../theme/colors';

const BAKI_BODY_PATH =
  'M 22 57 C 22 29 37 17 60 17 C 83 17 98 29 98 57 L 100 81 C 101 98 87 107 60 107 C 33 107 19 98 20 81 Z';

const BAKI_GLAZE_PATH =
  'M 15 12 H 105 V 44 C 98 51 90 50.5 86 43.8 C 82.5 38 76 38.5 72.5 46 C 68.5 54.5 59.5 54.5 55.5 45.8 C 52 38.5 45.5 39 42 45.2 C 38 52 29.5 51.5 25.5 44 C 22.5 38.5 18.5 40 15 43 Z';

const BAKI_GLAZE_SHADOW_PATH =
  'M 15 12 H 105 V 46 C 98 53 90 52.5 86 45.8 C 82.5 40 76 40.5 72.5 48 C 68.5 56.5 59.5 56.5 55.5 47.8 C 52 40.5 45.5 41 42 47.2 C 38 54 29.5 53.5 25.5 46 C 22.5 40.5 18.5 42 15 45 Z';

/**
 * Isotipo oficial de Baki (100% vector SVG natural):
 * compañero ponqué dorado horneado con glaseado cremoso de cacao,
 * ojos expresivos con doble brillo y sonrisa cálida — sin cajas moradas artificiales.
 */
export function BrandMark({
  size = 36,
  variant = 'natural',
  style,
}: {
  size?: number;
  variant?: 'natural' | 'icon' | 'badge' | 'light' | 'soft' | 'ink' | 'violet';
  style?: StyleProp<ViewStyle>;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const framed = variant === 'icon' || variant === 'badge' || variant === 'soft' || variant === 'violet' || variant === 'ink';
  const isInk = variant === 'ink';
  const mascotScale = framed ? 0.92 : 1.05;

  return (
    <View style={[{ width: size, height: size }, style]} accessibilityLabel="Baki">
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <Defs>
          <RadialGradient id={`bg-${uid}`} cx="48%" cy="38%" r="72%">
            <Stop offset="0%" stopColor={isInk ? '#2F2622' : '#FFFDF5'} />
            <Stop offset="56%" stopColor={isInk ? '#231A17' : '#FFEBB8'} />
            <Stop offset="100%" stopColor={isInk ? '#181210' : '#FFD07B'} />
          </RadialGradient>
          <LinearGradient id={`body-${uid}`} x1="28" y1="22" x2="94" y2="108" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FFF2CC" />
            <Stop offset="46%" stopColor="#FACB66" />
            <Stop offset="100%" stopColor="#E59824" />
          </LinearGradient>
          <RadialGradient id={`glow-${uid}`} cx="44%" cy="54%" r="48%">
            <Stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.72" />
            <Stop offset="100%" stopColor="#FACB66" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`glaze-${uid}`} x1="30" y1="14" x2="88" y2="60" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#76412A" />
            <Stop offset="50%" stopColor="#4D2617" />
            <Stop offset="100%" stopColor="#35180E" />
          </LinearGradient>
          <ClipPath id={`clip-${uid}`}>
            <Path d={BAKI_BODY_PATH} />
          </ClipPath>
        </Defs>

        {framed ? <Rect x="0" y="0" width="120" height="120" rx="28" fill={`url(#bg-${uid})`} /> : null}

        <G transform={`translate(60 62) scale(${mascotScale}) translate(-60 -62)`}>
          {/* Sombra cálida de apoyo */}
          {variant !== 'light' ? (
            <Ellipse cx="60" cy="109.5" rx="34" ry="5" fill="#5A2F18" opacity={isInk ? 0.35 : 0.16} />
          ) : null}

          <G transform="rotate(-1.8 60 64)">
            <G clipPath={`url(#clip-${uid})`}>
              {/* Cuerpo horneado dorado */}
              <Path d={BAKI_BODY_PATH} fill={`url(#body-${uid})`} />
              <Ellipse cx="55" cy="68" rx="34" ry="26" fill={`url(#glow-${uid})`} />
              <Path d="M 14 91 C 30 102 90 102 106 91 L 108 114 H 12 Z" fill="#CD7E18" opacity="0.34" />

              {/* Profundidad natural bajo el glaseado */}
              <Path d={BAKI_GLAZE_SHADOW_PATH} fill="#A85E12" opacity="0.25" transform="translate(0 3.2)" />

              {/* Glaseado aterciopelado de cacao */}
              <Path d={BAKI_GLAZE_PATH} fill={`url(#glaze-${uid})`} />

              {/* Brillo suave y orgánico */}
              <Path
                d="M 35 30.5 C 40.5 24.5 49 22 56.5 22.4"
                stroke="#B67B5E"
                strokeWidth="4.4"
                strokeLinecap="round"
                opacity="0.48"
              />
              <Circle cx="63.5" cy="23.2" r="2.1" fill="#B67B5E" opacity="0.48" />
            </G>

            {/* Cejas expresivas suaves */}
            <Path
              d="M 36.5 54.8 C 40 52.4 45.2 52.4 48.5 54.6"
              stroke="#7A441F"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.45"
            />
            <Path
              d="M 71.5 54.6 C 74.8 52.4 80 52.4 83.5 54.8"
              stroke="#7A441F"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.45"
            />

            {/* Mejillas cálidas */}
            <Ellipse cx="29.8" cy="79.8" rx="7.8" ry="4.6" fill="#FF7349" opacity="0.38" />
            <Ellipse cx="90.2" cy="79.8" rx="7.8" ry="4.6" fill="#FF7349" opacity="0.38" />

            {/* Ojos vivos expresivos con doble destello */}
            <Ellipse cx="43.5" cy="68.8" rx="10.4" ry="12.2" fill="#FFFFFF" />
            <Ellipse cx="45.0" cy="69.5" rx="7.1" ry="8.8" fill="#211410" />
            <Path
              d="M 41 75.2 C 43.2 77.2 46.8 77.2 49 75.2"
              stroke="#6E3E26"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.55"
            />
            <Circle cx="42.1" cy="65.0" r="3.2" fill="#FFFFFF" />
            <Circle cx="48.2" cy="73.6" r="1.45" fill="#FFFFFF" opacity="0.9" />

            <Ellipse cx="76.5" cy="68.8" rx="10.4" ry="12.2" fill="#FFFFFF" />
            <Ellipse cx="75.0" cy="69.5" rx="7.1" ry="8.8" fill="#211410" />
            <Path
              d="M 71 75.2 C 73.2 77.2 76.8 77.2 79 75.2"
              stroke="#6E3E26"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.55"
            />
            <Circle cx="72.1" cy="65.0" r="3.2" fill="#FFFFFF" />
            <Circle cx="78.2" cy="73.6" r="1.45" fill="#FFFFFF" opacity="0.9" />

            {/* Sonrisa abierta amigable */}
            <Path
              d="M 51.2 79.8 C 51.2 79.8 53.8 90.4 60 90.4 C 66.2 90.4 68.8 79.8 68.8 79.8 C 65 81.8 55 81.8 51.2 79.8 Z"
              fill="#3C1B10"
            />
            <Path
              d="M 55.0 87.3 C 57.4 85.0 62.6 85.0 65.0 87.3 C 63.4 89.4 61.8 90.2 60 90.2 C 58.2 90.2 56.6 89.4 55.0 87.3 Z"
              fill="#FF8474"
            />
            <Path
              d="M 50.4 79.5 C 54.4 82.0 65.6 82.0 69.6 79.5"
              stroke="#3C1B10"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </G>
        </G>
      </Svg>
    </View>
  );
}

/**
 * Logotipo tipográfico oficial en SVG puro: "baki"
 * Letras minúsculas geométricas suaves con terminales redondeados, línea base limpia
 * y punto dorado cálido con brillo sutil sobre la "i".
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
  const width = Math.round(height * (214 / 76));
  const ink = inverted ? '#FFFFFF' : '#231814';
  const dotFill = accentColor ?? (inverted ? '#FACB66' : '#E88B1E');
  const dotHighlight = inverted ? '#FFF8DC' : '#FFF0C2';

  return (
    <Svg width={width} height={height} viewBox="0 0 214 76" fill="none" accessibilityLabel="baki">
      {/* b */}
      <Path
        fillRule="evenodd"
        fill={ink}
        d="M 12 12 C 12 7.8 15.2 4.8 19.4 4.8 C 23.6 4.8 26.8 7.8 26.8 12 L 26.8 26.8 C 30.8 23.4 35.8 21.6 41.6 21.6 C 56.4 21.6 66.2 32.4 66.2 47.4 C 66.2 62.4 56.2 72.8 41.2 72.8 C 34.4 72.8 29.0 70.4 25.6 66.4 L 25.6 67.2 C 25.6 70.6 22.8 72.6 19.2 72.6 C 15.2 72.6 12 69.8 12 65.6 Z M 39.8 34.8 C 33.4 34.8 28.6 39.8 28.6 47.2 C 28.6 54.6 33.4 59.6 39.8 59.6 C 46.2 59.6 50.8 54.6 50.8 47.2 C 50.8 39.8 46.2 34.8 39.8 34.8 Z"
      />
      {/* a */}
      <Path
        fillRule="evenodd"
        fill={ink}
        d="M 97.6 21.6 C 112.4 21.6 122.4 31.4 122.4 46.8 L 122.4 65.2 C 122.4 69.4 119.2 72.6 115.0 72.6 C 111.2 72.6 108.4 70.2 108.0 66.6 C 104.2 70.8 98.4 72.8 91.6 72.8 C 77.4 72.8 68.4 62.4 68.4 47.4 C 68.4 32.2 79.4 21.6 97.6 21.6 Z M 94.8 34.8 C 88.2 34.8 83.6 39.8 83.6 47.2 C 83.6 54.6 88.2 59.6 94.8 59.6 C 101.4 59.6 106.2 54.6 106.2 47.2 C 106.2 39.8 101.4 34.8 94.8 34.8 Z"
      />
      {/* k */}
      <Rect x="131.5" y="4.8" width="14.8" height="67.8" rx="7.4" fill={ink} />
      <Path
        fill={ink}
        d="M 141.5 47.8 L 163.2 25.0 C 166.0 22.0 170.7 21.8 173.8 24.5 C 176.9 27.2 177.1 32.0 174.3 35.1 L 155.8 54.6 L 141.5 54.6 Z"
      />
      <Path
        fill={ink}
        d="M 142.5 45.2 L 158.2 45.2 L 176.2 61.6 C 179.0 64.5 178.7 69.2 175.6 71.7 C 172.5 74.1 168.0 73.6 165.4 70.6 L 142.5 50.8 Z"
      />
      {/* i */}
      <Rect x="187.5" y="23.4" width="14.8" height="49.2" rx="7.4" fill={ink} />
      <Circle cx="194.9" cy="11.8" r="8.0" fill={dotFill} />
      <Circle cx="192.4" cy="9.4" r="2.3" fill={dotHighlight} opacity="0.88" />
    </Svg>
  );
}

/** Marca completa: isotipo natural de Baki + logotipo limpio en SVG. */
export function BrandWordmark({
  size = 34,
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
      {showMark ? <BrandMark size={Math.round(size * 1.06)} variant={inverted ? 'light' : 'natural'} /> : null}
      <BakiWordmarkSvg height={Math.round(size * 0.78)} inverted={inverted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
