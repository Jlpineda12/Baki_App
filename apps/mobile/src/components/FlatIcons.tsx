import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

export type FlatIconName =
  // Comida / Cuidar
  | 'cookie'
  | 'cup'
  | 'berry'
  | 'cake'
  | 'bolt'
  | 'heart'
  | 'drop'
  | 'sparkle'
  // Habilidades e Islas
  | 'mic'
  | 'mic-off'
  | 'headphones'
  | 'book'
  | 'pen'
  | 'chest'
  | 'crown'
  | 'trophy'
  | 'chat'
  | 'compass'
  | 'flame'
  | 'shield'
  | 'star'
  | 'coin'
  | 'home'
  | 'gift'
  // Personalizador de Baki
  | 'candle'
  | 'cherry'
  | 'glasses'
  | 'halo'
  | 'palette'
  | 'eye'
  | 'eye-pill'
  | 'eye-round'
  | 'visor'
  | 'smile'
  | 'moon'
  | 'sun'
  | 'none'
  // UI y Controles
  | 'check'
  | 'check-circle'
  | 'play'
  | 'play-forward'
  | 'stop'
  | 'hourglass'
  | 'volume'
  | 'arrow-right'
  | 'arrow-left'
  | 'chevron-right'
  | 'chevron-left'
  | 'chevron-down'
  | 'chevron-up'
  | 'settings'
  | 'pencil'
  | 'shuffle'
  | 'lock'
  | 'unlock'
  | 'alert'
  | 'clock'
  | 'close'
  | 'close-circle'
  | 'user'
  | 'bulb'
  | 'target'
  | 'arrow-up'
  | 'album'
  | 'bookmark'
  | 'chart'
  | 'speed'
  | 'bell'
  | 'share'
  | 'game'
  | 'map'
  | 'island'
  | 'today-sun'
  | 'album-cards'
  | 'learn-lamp'
  | 'quiz-stars'
  | 'say-wave'
  | 'menu';

/**
 * Mapea nombres heredados (Ionicons / MaterialCommunityIcons) a nuestro set propio 100% flat SVG
 * para garantizar cero íconos genéricos y cero emojis en toda la aplicación.
 */
export function resolveFlatIcon(name?: string): FlatIconName {
  if (!name) return 'sparkle';
  const k = name.toLowerCase();
  if (k.includes('mic-off')) return 'mic-off';
  if (k.includes('mic')) return 'mic';
  if (k.includes('headset') || k.includes('headphone')) return 'headphones';
  if (k.includes('book') || k.includes('reader') || k.includes('document')) return 'book';
  if (k.includes('create') || k.includes('pencil') || k.includes('pen')) return k.includes('pencil') ? 'pencil' : 'pen';
  if (k.includes('chest') || k.includes('treasure') || k.includes('cube')) return 'chest';
  if (k.includes('gift')) return 'gift';
  if (k.includes('trophy') || k.includes('medal')) return 'trophy';
  if (k.includes('ribbon') || k.includes('crown') || k.includes('planet')) return 'crown';
  if (k.includes('chat') || k.includes('bubble')) return 'chat';
  if (k.includes('compass') || k.includes('map') || k.includes('island')) return 'compass';
  if (k.includes('flame') || k.includes('fire')) return 'flame';
  if (k.includes('shield')) return 'shield';
  if (k.includes('star')) return 'star';
  if (k.includes('home')) return 'home';
  if (k.includes('heart')) return 'heart';
  if (k.includes('flash') || k.includes('bolt')) return 'bolt';
  if (k.includes('volume') || k.includes('speaker')) return 'volume';
  if (k.includes('play-forward')) return 'play-forward';
  if (k.includes('play')) return 'play';
  if (k.includes('stop')) return 'stop';
  if (k.includes('hourglass')) return 'hourglass';
  if (k.includes('checkmark-circle')) return 'check-circle';
  if (k.includes('check')) return 'check';
  if (k.includes('arrow-forward')) return 'arrow-right';
  if (k.includes('arrow-back')) return 'arrow-left';
  if (k.includes('chevron-forward')) return 'chevron-right';
  if (k.includes('chevron-back')) return 'chevron-left';
  if (k === 'calendar' || k === 'today-sun') return 'today-sun';
  if (k === 'bookshelf' || k === 'album-cards') return 'album-cards';
  if (k === 'learn-lamp') return 'learn-lamp';
  if (k === 'quiz-stars') return 'quiz-stars';
  if (k === 'say-wave') return 'say-wave';
  if (k.includes('chevron-up')) return 'chevron-up';
  if (k.includes('chevron-down')) return 'chevron-down';
  if (k.includes('bulb')) return 'bulb';
  if (k.includes('bookmark')) return 'bookmark';
  if (k.includes('album')) return 'album';
  if (k.includes('bell') || k.includes('notification')) return 'bell';
  if (k.includes('share')) return 'share';
  if (k.includes('speed') || k.includes('timer')) return 'speed';
  if (k.includes('chart') || k.includes('analytic') || k.includes('stat')) return 'chart';
  if (k.includes('target')) return 'target';
  if (k.includes('game') || k.includes('arcade')) return 'game';
  if (k.includes('close-circle')) return 'close-circle';
  if (k.includes('setting') || k.includes('cog')) return 'settings';
  if (k.includes('shuffle')) return 'shuffle';
  if (k.includes('lock-open')) return 'unlock';
  if (k.includes('lock')) return 'lock';
  if (k.includes('alert') || k.includes('warning') || k.includes('information')) return 'alert';
  if (k.includes('time') || k.includes('clock')) return 'clock';
  if (k.includes('close') || k.includes('remove')) return 'close';
  if (k.includes('palette')) return 'palette';
  if (k.includes('glasses')) return 'glasses';
  if (k.includes('moon')) return 'moon';
  if (k.includes('sun')) return 'sun';
  if (k.includes('person') || k.includes('user')) return 'user';
  return 'sparkle';
}

/**
 * Set oficial de íconos personalizados 100% flat SVG de LingoPulse (sin sombras ni emojis):
 * geometría suave y amigable que habla el mismo idioma visual que la familia Baki.
 */
export function FlatIcon({
  name,
  size = 24,
  color = '#181920',
  accent = '#F7A73B',
  style,
}: {
  name: FlatIconName;
  size?: number;
  color?: string;
  accent?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={style}>
      {/* Comida y bienestar */}
      {name === 'cookie' ? (
        <>
          <Path
            d="M8 6 C11 4.5 14 5.5 16 7 C18 5.5 21 4.5 24 6 C27 7.5 27.5 11 26.5 13.5 C28 16 27 19.5 25.5 22 C24.5 25.5 21 27 18 26 C16 27.5 13 27 11 25.5 C7.5 26 5 23.5 5.5 20 C4 17.5 4.5 14 6 12 C5 9.5 6 7 8 6 Z"
            fill={color}
          />
          <Circle cx="12" cy="13" r="1.7" fill="#FFFFFF" opacity="0.88" />
          <Circle cx="20" cy="14" r="1.5" fill="#FFFFFF" opacity="0.88" />
          <Circle cx="15" cy="20" r="1.8" fill="#FFFFFF" opacity="0.88" />
        </>
      ) : null}

      {name === 'cup' ? (
        <>
          <Path d="M6 12 H21 V20 C21 24 18 26 13.5 26 C9 26 6 24 6 20 Z" fill={color} />
          <Path d="M21 14 H24 C26 14 27 15.5 27 17.5 C27 19.5 26 21 24 21 H21" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M11 8.5 C10.5 6.8 12 6 11.5 4.5 M16 8.5 C15.5 6.8 17 6 16.5 4.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'berry' || name === 'cherry' ? (
        <>
          <Path d="M16 11 C16.8 7.5 19.2 5.2 22.5 4.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <Circle cx="15.2" cy="19.5" r="8" fill={name === 'cherry' ? '#E0434E' : color} />
          <Circle cx="12.6" cy="16.6" r="2" fill="#FFFFFF" opacity="0.55" />
        </>
      ) : null}

      {name === 'cake' ? (
        <>
          <Rect x="6" y="12" width="20" height="14" rx="5" fill={color} />
          <Rect x="14.5" y="7" width="3" height="5.5" rx="1.5" fill={color} />
          <Path d="M16 3 C17.6 4.8 17.6 6.6 16 7.4 C14.4 6.6 14.4 4.8 16 3 Z" fill={accent} />
          <Rect x="6" y="18" width="20" height="2.6" fill="#FFFFFF" opacity="0.35" />
        </>
      ) : null}

      {name === 'candle' ? (
        <>
          <Rect x="13" y="13" width="6" height="14" rx="3" fill={color} />
          <Path d="M16 4 C18.8 7 19 10.2 16 11.8 C13 10.2 13.2 7 16 4 Z" fill={accent} />
        </>
      ) : null}

      {name === 'bolt' ? (
        <Path d="M17.8 4 L8 17.5 H15.2 L13.8 28 L24 14.5 H16.8 Z" fill={color} />
      ) : null}

      {name === 'heart' ? (
        <Path
          d="M16 26.5 C16 26.5 5.5 20 5.5 12.2 C5.5 8.5 8.4 6 11.7 6 C13.7 6 15.2 7 16 8.5 C16.8 7 18.3 6 20.3 6 C23.6 6 26.5 8.5 26.5 12.2 C26.5 20 16 26.5 16 26.5 Z"
          fill={color}
        />
      ) : null}

      {name === 'drop' ? (
        <Path d="M16 4.5 C19 9.5 24.5 14.5 24.5 19.5 C24.5 24.2 20.7 27.5 16 27.5 C11.3 27.5 7.5 24.2 7.5 19.5 C7.5 14.5 13 9.5 16 4.5 Z" fill={color} />
      ) : null}

      {name === 'sparkle' ? (
        <>
          <Path d="M16 4 L18.7 13.3 L28 16 L18.7 18.7 L16 28 L13.3 18.7 L4 16 L13.3 13.3 Z" fill={color} />
          <Circle cx="25" cy="7" r="2.2" fill={accent} />
        </>
      ) : null}

      {/* Habilidades y navegación */}
      {name === 'home' ? (
        <Path
          d="M5 15 L16 5.5 L27 15 V24.5 C27 26.2 25.6 27.5 24 27.5 H19.2 V19.5 C19.2 18.2 18.2 17.2 16.8 17.2 H15.2 C13.8 17.2 12.8 18.2 12.8 19.5 V27.5 H8 C6.4 27.5 5 26.2 5 24.5 Z"
          fill={color}
        />
      ) : null}

      {name === 'mic' ? (
        <>
          <Rect x="11.5" y="4.5" width="9" height="14.5" rx="4.5" fill={color} />
          <Path d="M8 15.5 C8 20 11.6 23 16 23 C20.4 23 24 20 24 15.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M16 23 V27.5 M12 27.5 H20" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'mic-off' ? (
        <>
          <Rect x="11.5" y="5" width="9" height="14" rx="4.5" fill={color} opacity="0.45" />
          <Path d="M6 6 L26 26" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'headphones' ? (
        <>
          <Path d="M6.5 17.5 C6.5 10.5 10.6 6.5 16 6.5 C21.4 6.5 25.5 10.5 25.5 17.5" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <Rect x="4.5" y="15.5" width="5" height="10" rx="2.5" fill={color} />
          <Rect x="22.5" y="15.5" width="5" height="10" rx="2.5" fill={color} />
        </>
      ) : null}

      {name === 'book' ? (
        <>
          <Path d="M5 8.5 C5 7 6.4 6 8.2 6 H15 V25 H8.2 C6.4 25 5 24 5 22.5 Z" fill={color} />
          <Path d="M27 8.5 C27 7 25.6 6 23.8 6 H17 V25 H23.8 C25.6 25 27 24 27 22.5 Z" fill={color} opacity="0.72" />
        </>
      ) : null}

      {name === 'pen' || name === 'pencil' ? (
        <Path d="M22.5 5 L27 9.5 L12.5 24 L6 26 L8 19.5 Z" fill={color} />
      ) : null}

      {name === 'chest' ? (
        <>
          <Rect x="5" y="11" width="22" height="15" rx="4.5" fill={color} />
          <Path d="M5 14 C5 9.5 8 7.5 16 7.5 C24 7.5 27 9.5 27 14 Z" fill={color} opacity="0.82" />
          <Rect x="13.5" y="13.5" width="5" height="5.5" rx="2" fill={accent} />
        </>
      ) : null}

      {name === 'gift' ? (
        <>
          <Rect x="6" y="13" width="20" height="14" rx="4" fill={color} />
          <Rect x="4.5" y="10" width="23" height="5" rx="2.5" fill={color} opacity="0.85" />
          <Rect x="14.2" y="10" width="3.6" height="17" fill={accent} />
          <Circle cx="13" cy="8" r="2.6" stroke={color} strokeWidth="2.2" />
          <Circle cx="19" cy="8" r="2.6" stroke={color} strokeWidth="2.2" />
        </>
      ) : null}

      {name === 'crown' ? (
        <Path d="M5 24 L7 10 L13 15.5 L16 8 L19 15.5 L25 10 L27 24 Z" fill={color} />
      ) : null}

      {name === 'trophy' ? (
        <>
          <Path d="M9 6 H23 V14 C23 18.2 19.9 21 16 21 C12.1 21 9 18.2 9 14 Z" fill={color} />
          <Path d="M9 9 H6 C6 13 7.5 15 10 15 M23 9 H26 C26 13 24.5 15 22 15" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <Rect x="14.2" y="20" width="3.6" height="5" fill={color} />
          <Rect x="10.5" y="24" width="11" height="3.2" rx="1.6" fill={color} />
        </>
      ) : null}

      {name === 'chat' ? (
        <>
          <Path d="M5 12 C5 8.5 8 6 16 6 C24 6 27 8.5 27 14 C27 19.5 24 22 16 22 H12 L7 26.5 V21.2 C5.7 19.8 5 17.5 5 12 Z" fill={color} />
          <Circle cx="12" cy="14" r="1.6" fill="#FFFFFF" />
          <Circle cx="16" cy="14" r="1.6" fill="#FFFFFF" />
          <Circle cx="20" cy="14" r="1.6" fill="#FFFFFF" />
        </>
      ) : null}

      {name === 'compass' ? (
        <>
          <Circle cx="16" cy="16" r="10.5" stroke={color} strokeWidth="2.6" />
          <Path d="M20.2 11.8 L17.8 17.8 L11.8 20.2 L14.2 14.2 Z" fill={color} />
          <Circle cx="16" cy="16" r="1.5" fill={accent} />
        </>
      ) : null}

      {name === 'flame' ? (
        <Path d="M16 4 C20.5 9.5 25 13 24.5 19.5 C24 24.5 20.5 27.5 16 27.5 C11.5 27.5 8 24.5 7.5 19.5 C7 14.5 11 11 12.5 8.5 C13.5 10.5 14.8 11.2 15.5 11.2 C14.8 8 15 6 16 4 Z" fill={color} />
      ) : null}

      {name === 'shield' ? (
        <Path d="M16 4.5 L25.5 8 V15.5 C25.5 21.5 21.4 25.8 16 27.5 C10.6 25.8 6.5 21.5 6.5 15.5 V8 Z" fill={color} />
      ) : null}

      {name === 'star' ? (
        <Path d="M16 4.5 L19.4 11.5 L27 12.6 L21.5 18 L22.8 25.6 L16 22 L9.2 25.6 L10.5 18 L5 12.6 L12.6 11.5 Z" fill={color} />
      ) : null}

      {name === 'coin' ? (
        <>
          <Circle cx="16" cy="16" r="11" fill={color} />
          <Circle cx="16" cy="16" r="6" fill="#FFFFFF" opacity="0.3" />
        </>
      ) : null}

      {/* Personalizador de Baki */}
      {name === 'glasses' ? (
        <>
          <Circle cx="10.5" cy="16" r="5.5" stroke={color} strokeWidth="2.6" />
          <Circle cx="21.5" cy="16" r="5.5" stroke={color} strokeWidth="2.6" />
          <Path d="M16 16 H16" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'halo' ? (
        <Ellipse cx="16" cy="16" rx="11" ry="4.5" stroke={color} strokeWidth="2.6" strokeDasharray="4 3" />
      ) : null}

      {name === 'palette' ? (
        <>
          <Circle cx="11" cy="11" r="4.5" fill={color} />
          <Circle cx="21" cy="11" r="4.5" fill={color} opacity="0.65" />
          <Circle cx="11" cy="21" r="4.5" fill={color} opacity="0.45" />
          <Circle cx="21" cy="21" r="4.5" fill={accent} />
        </>
      ) : null}

      {name === 'eye-pill' ? (
        <>
          <Rect x="9" y="10" width="4.8" height="12" rx="2.4" fill={color} />
          <Rect x="18.2" y="10" width="4.8" height="12" rx="2.4" fill={color} />
        </>
      ) : null}

      {name === 'eye-round' ? (
        <>
          <Circle cx="11" cy="16" r="4" fill={color} />
          <Circle cx="21" cy="16" r="4" fill={color} />
        </>
      ) : null}

      {name === 'visor' ? (
        <>
          <Rect x="4.5" y="10.5" width="23" height="11" rx="5.5" fill={color} />
          <Rect x="10" y="13.5" width="3.5" height="5" rx="1.75" fill="#FFFFFF" />
          <Rect x="18.5" y="13.5" width="3.5" height="5" rx="1.75" fill="#FFFFFF" />
        </>
      ) : null}

      {name === 'smile' ? (
        <>
          <Path d="M8 17.5 C9.5 14 12.5 14 14 17.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <Path d="M18 17.5 C19.5 14 22.5 14 24 17.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'eye' ? (
        <>
          <Rect x="9" y="10.5" width="4.6" height="11" rx="2.3" fill={color} />
          <Path d="M18 16.5 C19.5 13.5 22.5 13.5 24 16.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'moon' ? (
        <Path d="M21 19.5 C16.2 19.5 12.5 15.8 12.5 11 C12.5 9.2 13 7.6 14 6.2 C9.4 7.2 6 11.3 6 16.2 C6 21.8 10.5 26 16.2 26 C20.4 26 24 23.4 25.4 19.7 C24 19.6 22.5 19.5 21 19.5 Z" fill={color} />
      ) : null}

      {name === 'sun' ? (
        <>
          <Circle cx="16" cy="16" r="6" fill={color} />
          <Path d="M16 4.5 V7.5 M16 24.5 V27.5 M4.5 16 H7.5 M24.5 16 H27.5 M8 8 L10 10 M22 22 L24 24 M24 8 L22 10 M10 22 L8 24" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'none' ? (
        <>
          <Circle cx="16" cy="16" r="9.5" stroke={color} strokeWidth="2.4" />
          <Path d="M9.5 22.5 L22.5 9.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : null}

      {/* Controles */}
      {name === 'check' ? (
        <Path d="M7.5 16.5 L13.5 22.2 L24.5 10.5" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'check-circle' ? (
        <>
          <Circle cx="16" cy="16" r="11.5" fill={color} />
          <Path d="M10.5 16.2 L14.4 20 L21.8 12.2" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}

      {name === 'play' ? (
        <Path d="M11 7.8 C11 6.5 12.4 5.7 13.5 6.4 L24.5 14.6 C25.4 15.3 25.4 16.7 24.5 17.4 L13.5 25.6 C12.4 26.3 11 25.5 11 24.2 Z" fill={color} />
      ) : null}

      {name === 'play-forward' ? (
        <>
          <Path d="M6.5 9 C6.5 8 7.6 7.4 8.4 8 L16.2 14.8 C16.9 15.4 16.9 16.6 16.2 17.2 L8.4 24 C7.6 24.6 6.5 24 6.5 23 Z" fill={color} />
          <Path d="M16.8 9 C16.8 8 17.9 7.4 18.7 8 L26.5 14.8 C27.2 15.4 27.2 16.6 26.5 17.2 L18.7 24 C17.9 24.6 16.8 24 16.8 23 Z" fill={color} />
        </>
      ) : null}

      {name === 'stop' ? (
        <Rect x="8" y="8" width="16" height="16" rx="4.5" fill={color} />
      ) : null}

      {name === 'hourglass' ? (
        <>
          <Path d="M9 6 H23 L17.5 16 L23 26 H9 L14.5 16 Z" fill={color} opacity="0.85" />
        </>
      ) : null}

      {name === 'volume' ? (
        <>
          <Path d="M6 12.5 H11 L17.5 7.5 V24.5 L11 19.5 H6 C5 19.5 4.5 18.8 4.5 17.8 V14.2 C4.5 13.2 5 12.5 6 12.5 Z" fill={color} />
          <Path d="M21.5 12.2 C23.2 14 23.2 18 21.5 19.8 M24.8 9.5 C27.6 12.8 27.6 19.2 24.8 22.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'arrow-right' ? (
        <Path d="M7 16 H24 M18 9.5 L24.5 16 L18 22.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'arrow-left' ? (
        <Path d="M25 16 H8 M14 9.5 L7.5 16 L14 22.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'chevron-right' ? (
        <Path d="M12.5 9 L19.5 16 L12.5 23" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'chevron-left' ? (
        <Path d="M19.5 9 L12.5 16 L19.5 23" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'chevron-down' ? (
        <Path d="M9 12.5 L16 19.5 L23 12.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'chevron-up' ? (
        <Path d="M9 19.5 L16 12.5 L23 19.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'arrow-up' ? (
        <Path d="M16 25 V8 M9.5 14 L16 7.5 L22.5 14" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {name === 'close-circle' ? (
        <>
          <Circle cx="16" cy="16" r="11.5" fill={color} />
          <Path d="M11.5 11.5 L20.5 20.5 M20.5 11.5 L11.5 20.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'bulb' ? (
        <>
          <Path d="M16 5 C11.3 5 8 8.3 8 12.5 C8 15.5 9.8 17.8 11.8 19.5 V22.5 H20.2 V19.5 C22.2 17.8 24 15.5 24 12.5 C24 8.3 20.7 5 16 5 Z" fill={color} />
          <Rect x="12.2" y="24.2" width="7.6" height="2.8" rx="1.4" fill={color} opacity="0.7" />
        </>
      ) : null}

      {name === 'target' ? (
        <>
          <Circle cx="16" cy="16" r="11" stroke={color} strokeWidth="2.6" />
          <Circle cx="16" cy="16" r="6" stroke={color} strokeWidth="2.6" />
          <Circle cx="16" cy="16" r="2.6" fill={color} />
        </>
      ) : null}

      {name === 'album' ? (
        <>
          <Rect x="6" y="10" width="20" height="16" rx="4" fill={color} />
          <Rect x="9" y="6.5" width="14" height="2.4" rx="1.2" fill={color} opacity="0.6" />
        </>
      ) : null}

      {name === 'bookmark' ? (
        <Path d="M8.5 6.5 C8.5 5.4 9.4 4.5 10.5 4.5 H21.5 C22.6 4.5 23.5 5.4 23.5 6.5 V26.5 L16 21.8 L8.5 26.5 Z" fill={color} />
      ) : null}

      {name === 'chart' ? (
        <>
          <Rect x="6" y="17" width="4.8" height="9" rx="2.4" fill={color} opacity="0.6" />
          <Rect x="13.6" y="11" width="4.8" height="15" rx="2.4" fill={color} opacity="0.8" />
          <Rect x="21.2" y="6" width="4.8" height="20" rx="2.4" fill={color} />
        </>
      ) : null}

      {name === 'speed' ? (
        <>
          <Path d="M6 21 C6 13.5 10.5 8.5 16 8.5 C21.5 8.5 26 13.5 26 21" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <Path d="M16 20 L21 13.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <Circle cx="16" cy="20.5" r="2.5" fill={color} />
        </>
      ) : null}

      {name === 'bell' ? (
        <>
          <Path d="M16 5 C11.5 5 9 8.4 9 13.2 V18.5 L6.5 21.5 H25.5 L23 18.5 V13.2 C23 8.4 20.5 5 16 5 Z" fill={color} />
          <Circle cx="16" cy="24.8" r="2.6" fill={color} />
        </>
      ) : null}

      {name === 'share' ? (
        <>
          <Path d="M16 19 V6 M10.5 11.5 L16 6 L21.5 11.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M7 17.5 V23.5 C7 24.8 8 25.8 9.3 25.8 H22.7 C24 25.8 25 24.8 25 23.5 V17.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'game' ? (
        <>
          <Rect x="4.5" y="10" width="23" height="13.5" rx="6.75" fill={color} />
          <Path d="M11 14 V19.5 M8.3 16.8 H13.8" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
          <Circle cx="20.2" cy="15.2" r="1.6" fill="#FFFFFF" />
          <Circle cx="23" cy="18" r="1.6" fill="#FFFFFF" />
        </>
      ) : null}

      {name === 'map' || name === 'island' ? (
        <>
          <Path d="M5 22.5 C7.5 16.5 12 13.5 16 13.5 C20 13.5 24.5 16.5 27 22.5 C27 24.5 25.5 25.5 23.5 25.5 H8.5 C6.5 25.5 5 24.5 5 22.5 Z" fill={color} />
          <Circle cx="22" cy="9" r="3.2" fill={accent} />
        </>
      ) : null}

      {/* Íconos exclusivos del Cofre Diario (Hoy, Mi álbum, Aprende, Quiz, Dilo) */}
      {name === 'today-sun' ? (
        <>
          <Rect x="6" y="7.5" width="20" height="19" rx="6" fill={color} />
          <Rect x="10.5" y="4.5" width="3" height="5.5" rx="1.5" fill={color} />
          <Rect x="18.5" y="4.5" width="3" height="5.5" rx="1.5" fill={color} />
          <Circle cx="16" cy="18" r="4" fill="#FFFFFF" />
          <Circle cx="16" cy="18" r="1.8" fill={accent} />
        </>
      ) : null}

      {name === 'album-cards' ? (
        <>
          <Rect x="5" y="9" width="14" height="18" rx="4" fill={color} opacity="0.45" transform="rotate(-8 12 18)" />
          <Rect x="12" y="6.5" width="15" height="19" rx="4.5" fill={color} transform="rotate(6 19 16)" />
          <Circle cx="19.5" cy="14" r="2.6" fill="#FFFFFF" />
          <Rect x="15.5" y="19" width="8" height="2.4" rx="1.2" fill="#FFFFFF" opacity="0.8" />
        </>
      ) : null}

      {name === 'learn-lamp' ? (
        <>
          <Path d="M5.5 10 C5.5 8 7.5 7 10.5 7.5 L15 8.5 V24.5 L10.2 23.3 C7.4 22.6 5.5 21.2 5.5 19 Z" fill={color} />
          <Path d="M26.5 10 C26.5 8 24.5 7 21.5 7.5 L17 8.5 V24.5 L21.8 23.3 C24.6 22.6 26.5 21.2 26.5 19 Z" fill={color} opacity="0.72" />
          <Circle cx="16" cy="5" r="2.3" fill={accent} />
        </>
      ) : null}

      {name === 'quiz-stars' ? (
        <>
          <Rect x="6" y="6" width="20" height="20" rx="7" fill={color} />
          <Path d="M16 10.2 L17.8 14.2 L21.8 16 L17.8 17.8 L16 21.8 L14.2 17.8 L10.2 16 L14.2 14.2 Z" fill="#FFFFFF" />
        </>
      ) : null}

      {name === 'say-wave' ? (
        <>
          <Rect x="6" y="12.5" width="3.6" height="7" rx="1.8" fill={color} opacity="0.65" />
          <Rect x="11.6" y="7.5" width="3.8" height="17" rx="1.9" fill={color} />
          <Rect x="17.4" y="10" width="3.8" height="12" rx="1.9" fill={color} opacity="0.88" />
          <Rect x="23" y="13" width="3.6" height="6" rx="1.8" fill={accent} />
        </>
      ) : null}

      {name === 'menu' ? (
        <>
          <Rect x="6" y="8.5" width="20" height="3" rx="1.5" fill={color} />
          <Rect x="6" y="14.5" width="14.5" height="3" rx="1.5" fill={color} />
          <Rect x="6" y="20.5" width="18" height="3" rx="1.5" fill={color} />
        </>
      ) : null}

      {name === 'settings' ? (
        <>
          <Circle cx="16" cy="16" r="4.2" fill={color} />
          <Circle cx="16" cy="16" r="8.6" stroke={color} strokeWidth="3.2" strokeDasharray="3.8 3" />
        </>
      ) : null}

      {name === 'shuffle' ? (
        <>
          <Path d="M6 11 H11 L21 21 H26 M22.5 17.5 L26 21 L22.5 24.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6 21 H11 L21 11 H26 M22.5 7.5 L26 11 L22.5 14.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}

      {name === 'lock' ? (
        <>
          <Rect x="7.5" y="14" width="17" height="12.5" rx="4" fill={color} />
          <Path d="M11.5 14 V10.5 C11.5 7.8 13.5 6 16 6 C18.5 6 20.5 7.8 20.5 10.5 V14" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'unlock' ? (
        <>
          <Rect x="7.5" y="14" width="17" height="12.5" rx="4" fill={color} />
          <Path d="M11.5 14 V10.5 C11.5 7.8 13.5 6 16 6 C18 6 19.6 7.1 20.2 8.8" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : null}

      {name === 'alert' ? (
        <>
          <Circle cx="16" cy="16" r="11" fill={color} />
          <Rect x="14.7" y="9.5" width="2.6" height="8" rx="1.3" fill="#FFFFFF" />
          <Circle cx="16" cy="21" r="1.5" fill="#FFFFFF" />
        </>
      ) : null}

      {name === 'clock' ? (
        <>
          <Circle cx="16" cy="16" r="10.5" stroke={color} strokeWidth="2.6" />
          <Path d="M16 10.5 V16 L20 18.5" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}

      {name === 'close' ? (
        <Path d="M9.5 9.5 L22.5 22.5 M22.5 9.5 L9.5 22.5" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
      ) : null}

      {name === 'user' ? (
        <>
          <Circle cx="16" cy="11.5" r="5" fill={color} />
          <Path d="M7 25.5 C7.5 20.5 11.2 18 16 18 C20.8 18 24.5 20.5 25 25.5 Z" fill={color} />
        </>
      ) : null}
    </Svg>
  );
}
