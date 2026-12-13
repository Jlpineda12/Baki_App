import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { resolveBakiRoom, type BakiRoomId } from '../game/pet';

/**
 * Escenarios minimalistas planos estilo Pou × Finch para el cuarto de Baki.
 * Cada cuarto usa geometría limpia y contraste cuidado para que Baki y las animaciones Rive siempre brillen al centro.
 */
export function BakiRoomBackdrop({
  roomId,
  sleeping = false,
}: {
  roomId?: BakiRoomId;
  sleeping?: boolean;
}) {
  const room = resolveBakiRoom(roomId);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 320"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Pared base */}
        <Rect x="0" y="0" width="400" height="320" fill={room.bg} />

        {/* Detalles arquitectónicos limpios por cuarto */}
        {room.id === 'bakery' ? (
          <>
            <Path d="M 110 218 V 88 C 110 42 150 22 200 22 C 250 22 290 42 290 88 V 218 Z" fill={room.wall} />
            <Circle cx="332" cy="54" r="24" fill="#FFFFFF" opacity="0.45" />
            <Rect x="28" y="88" width="52" height="8" rx="4" fill={room.accent} opacity="0.16" />
            <Rect x="320" y="108" width="52" height="8" rx="4" fill={room.accent} opacity="0.16" />
          </>
        ) : null}

        {room.id === 'terrace' ? (
          <>
            <Circle cx="328" cy="56" r="28" fill="#FDE047" opacity="0.88" />
            <Circle cx="328" cy="56" r="40" fill="#FEF08A" opacity="0.34" />
            <Path d="M 42 74 C 42 62 54 56 64 60 C 70 48 88 48 94 60 C 106 58 114 66 112 76 C 110 82 50 82 42 74 Z" fill="#FFFFFF" opacity="0.85" />
            <Path d="M 218 46 C 218 38 228 34 236 37 C 242 29 256 29 260 38 C 268 37 274 42 272 48 C 270 52 224 52 218 46 Z" fill="#FFFFFF" opacity="0.72" />
            <Rect x="0" y="204" width="400" height="14" fill="#E2E8F0" opacity="0.55" />
          </>
        ) : null}

        {room.id === 'cafe' ? (
          <>
            {/* Ventana minimalista de café londinense */}
            <Rect x="122" y="28" width="156" height="148" rx="18" fill="#FFFDF9" opacity="0.68" />
            <Line x1="200" y1="28" x2="200" y2="176" stroke={room.wall} strokeWidth="6" />
            <Line x1="122" y1="102" x2="278" y2="102" stroke={room.wall} strokeWidth="6" />
            {/* Lámpara colgante cálida */}
            <Line x1="68" y1="0" x2="68" y2="48" stroke="#9A5B2C" strokeWidth="2.5" opacity="0.5" />
            <Path d="M 48 64 C 48 50 56 44 68 44 C 80 44 88 50 88 64 Z" fill="#C87D4B" opacity="0.7" />
            <Circle cx="68" cy="68" r="18" fill="#FDE68A" opacity="0.28" />
          </>
        ) : null}

        {room.id === 'sakura' ? (
          <>
            <Circle cx="200" cy="146" r="108" fill="#FFFFFF" opacity="0.45" />
            <Path d="M 0 38 C 44 46 78 62 114 58" stroke="#9D4EDD" strokeWidth="4" strokeLinecap="round" opacity="0.3" />
            <Circle cx="44" cy="48" r="12" fill="#F9A8D4" opacity="0.85" />
            <Circle cx="70" cy="54" r="10" fill="#F472B6" opacity="0.7" />
            <Circle cx="94" cy="58" r="8" fill="#FBCFE8" opacity="0.9" />
            <Path d="M 332 62 C 337 56 344 58 342 66 C 339 70 331 67 332 62 Z" fill="#F472B6" opacity="0.7" />
            <Path d="M 294 94 C 298 90 304 92 302 98 C 299 101 293 98 294 94 Z" fill="#FB7185" opacity="0.55" />
            <Path d="M 62 128 C 66 123 73 125 71 131 C 68 134 61 132 62 128 Z" fill="#F472B6" opacity="0.6" />
          </>
        ) : null}

        {room.id === 'library' ? (
          <>
            <Rect x="24" y="42" width="72" height="148" rx="12" fill={room.wall} />
            <Rect x="34" y="64" width="12" height="28" rx="3" fill="#128374" opacity="0.45" />
            <Rect x="49" y="58" width="10" height="34" rx="3" fill="#F59E0B" opacity="0.55" />
            <Rect x="62" y="68" width="12" height="24" rx="3" fill="#6D4AFF" opacity="0.45" />
            <Rect x="32" y="92" width="56" height="5" rx="2.5" fill="#128374" opacity="0.25" />
            <Rect x="36" y="114" width="14" height="28" rx="3" fill="#EC4899" opacity="0.4" />
            <Rect x="54" y="120" width="12" height="22" rx="3" fill="#0EA5E9" opacity="0.45" />
            <Rect x="32" y="142" width="56" height="5" rx="2.5" fill="#128374" opacity="0.25" />
            <Circle cx="332" cy="72" r="32" fill="#FEF08A" opacity="0.32" />
          </>
        ) : null}

        {room.id === 'gamer' ? (
          <>
            {/* Paneles acústicos geométricos + tiras LED neón */}
            <Rect x="24" y="34" width="96" height="110" rx="14" fill={room.wall} />
            <Rect x="280" y="34" width="96" height="110" rx="14" fill={room.wall} />
            <Line x1="28" y1="34" x2="116" y2="34" stroke="#00F0FF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
            <Line x1="284" y1="34" x2="372" y2="34" stroke="#FF3DF0" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
            <Circle cx="200" cy="144" r="98" fill="#6D4AFF" opacity="0.16" />
            <Line x1="0" y1="218" x2="400" y2="218" stroke="#00F0FF" strokeWidth="2.5" opacity="0.55" />
          </>
        ) : null}

        {room.id === 'arcade' ? (
          <>
            {/* Estrellas synth + grilla retro limpia */}
            <Circle cx="52" cy="48" r="3" fill="#FFE66D" opacity="0.9" />
            <Circle cx="344" cy="56" r="3.2" fill="#5EFCE8" opacity="0.9" />
            <Circle cx="106" cy="86" r="2.2" fill="#FF4FD8" opacity="0.85" />
            <Circle cx="296" cy="90" r="2.4" fill="#FFE66D" opacity="0.8" />
            <Circle cx="200" cy="140" r="88" fill="#FF4FD8" opacity="0.14" />
            <Line x1="0" y1="218" x2="400" y2="218" stroke="#FF4FD8" strokeWidth="2.5" opacity="0.75" />
            <Line x1="0" y1="244" x2="400" y2="244" stroke="#5EFCE8" strokeWidth="1.5" opacity="0.32" />
            <Line x1="0" y1="274" x2="400" y2="274" stroke="#5EFCE8" strokeWidth="1.5" opacity="0.24" />
            <Line x1="200" y1="218" x2="200" y2="320" stroke="#FF4FD8" strokeWidth="1.5" opacity="0.3" />
            <Line x1="120" y1="218" x2="54" y2="320" stroke="#FF4FD8" strokeWidth="1.5" opacity="0.25" />
            <Line x1="280" y1="218" x2="346" y2="320" stroke="#FF4FD8" strokeWidth="1.5" opacity="0.25" />
          </>
        ) : null}

        {room.id === 'space' ? (
          <>
            {/* Ventana de nave espacial con planeta anillado */}
            <Circle cx="66" cy="64" r="22" fill="#7C3AED" opacity="0.72" />
            <Ellipse cx="66" cy="64" rx="38" ry="9" stroke="#38BDF8" strokeWidth="2.5" opacity="0.72" transform="rotate(-16 66 64)" />
            <Circle cx="332" cy="48" r="2.8" fill="#FFFFFF" opacity="0.92" />
            <Circle cx="292" cy="76" r="2" fill="#9EF0FF" opacity="0.8" />
            <Circle cx="144" cy="42" r="2.2" fill="#FDE68A" opacity="0.85" />
            <Circle cx="354" cy="108" r="2.2" fill="#C4B5FD" opacity="0.8" />
            <Circle cx="200" cy="146" r="102" fill="#38BDF8" opacity="0.1" />
          </>
        ) : null}

        {/* Piso suave + sombra de contacto bajo Baki */}
        <Rect x="0" y="218" width="400" height="102" fill={room.floor} opacity={room.id === 'arcade' ? 0.52 : 0.96} />
        <Ellipse
          cx="200"
          cy="228"
          rx="68"
          ry="13"
          fill={room.dark ? '#000000' : '#181920'}
          opacity={room.dark ? 0.34 : 0.08}
        />
      </Svg>

      {/* Lámpara apagada suave cuando Baki está durmiendo */}
      {sleeping ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: room.dark ? 'rgba(6, 9, 24, 0.45)' : 'rgba(18, 22, 48, 0.48)' },
          ]}
        />
      ) : null}
    </View>
  );
}
