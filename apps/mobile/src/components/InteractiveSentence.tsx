import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { sayEnglish } from '../services/neuralTts';
import { FONTS, THEME } from '../theme/colors';
import { FlatIcon } from './FlatIcons';
import { PressableScale } from './motion';

/**
 * Oración interactiva estilo Duolingo para mejorar la comprensión real de vocabulario:
 * - Resalta la palabra o expresión objetivo dentro de su contexto real.
 * - Tocar cualquier palabra la pronuncia en voz alta; tocar el término objetivo despliega su pista de comprensión.
 * - Botones limpios de audio normal y lento.
 */
export function InteractiveSentence({
  sentence,
  targetTerm,
  meaningHint,
  usageHint,
  locale,
}: {
  sentence: string;
  targetTerm?: string;
  meaningHint?: string;
  usageHint?: string;
  locale: 'en-US' | 'en-GB';
}) {
  const [showTip, setShowTip] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);

  const tokens = useMemo(() => {
    const rawWords = sentence.trim().split(/\s+/).filter(Boolean);
    const cleanTarget = (targetTerm ?? '')
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .trim();
    const targetParts = cleanTarget
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z'-]/g, ''))
      .filter((w) => w.length >= 2);

    return rawWords.map((word) => {
      const bare = word.toLowerCase().replace(/[^a-z'-]/g, '');
      const isTarget =
        targetParts.length > 0 &&
        bare.length >= 2 &&
        targetParts.some(
          (tp) =>
            bare === tp ||
            (tp.length >= 4 && bare.startsWith(tp.slice(0, Math.max(3, tp.length - 1))))
        );
      return { word, bare, isTarget };
    });
  }, [sentence, targetTerm]);

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <PressableScale
          onPress={() => sayEnglish(sentence, locale)}
          hapticKind="light"
          accessibilityLabel="Escuchar oración"
          style={styles.playBtn}
        >
          <FlatIcon name="volume" size={16} color="#1D6EF2" />
        </PressableScale>

        <View style={styles.wordsWrap}>
          {tokens.map((tok, i) => {
            const selected = activeWordIdx === i;
            return (
              <PressableScale
                key={`${i}-${tok.word}`}
                hapticKind="light"
                scaleTo={0.96}
                onPress={() => {
                  setActiveWordIdx(i);
                  if (tok.bare) sayEnglish(tok.bare, locale, { slow: true });
                  if (tok.isTarget && (meaningHint || usageHint)) {
                    setShowTip((v) => !v);
                  }
                }}
                style={[
                  styles.wordChip,
                  tok.isTarget && styles.wordChipTarget,
                  selected && styles.wordChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.wordText,
                    tok.isTarget && styles.wordTextTarget,
                  ]}
                >
                  {tok.word}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>

      <View style={styles.controlsRow}>
        <PressableScale
          onPress={() => sayEnglish(sentence, locale, { slow: true })}
          hapticKind="light"
          style={styles.miniAction}
        >
          <FlatIcon name="clock" size={13} color="#5B5870" />
          <Text style={styles.miniActionText}>Lento</Text>
        </PressableScale>

        {meaningHint || usageHint ? (
          <PressableScale
            onPress={() => setShowTip((v) => !v)}
            hapticKind="select"
            style={[styles.miniAction, showTip && styles.miniActionActive]}
          >
            <FlatIcon name="bulb" size={13} color={showTip ? '#6D4AFF' : '#5B5870'} />
            <Text style={[styles.miniActionText, showTip && { color: '#6D4AFF' }]}>
              {showTip ? 'Ocultar clave' : 'Ver clave en contexto'}
            </Text>
          </PressableScale>
        ) : null}
      </View>

      {showTip && (meaningHint || usageHint) ? (
        <View style={styles.tipBubble}>
          {meaningHint ? <Text style={styles.tipMeaning}>{meaningHint}</Text> : null}
          {usageHint ? <Text style={styles.tipUsage}>{usageHint}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E7E4F0',
    padding: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EAF3FF',
    borderWidth: 1.5,
    borderColor: '#CFE2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  wordsWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    rowGap: 6,
  },
  wordChip: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 8,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderBottomColor: '#D6D2E4',
  },
  wordChipTarget: {
    backgroundColor: '#FFF3D6',
    borderBottomColor: '#E89212',
    paddingHorizontal: 6,
  },
  wordChipActive: {
    backgroundColor: '#EAF3FF',
    borderBottomColor: '#1D6EF2',
  },
  wordText: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  wordTextTarget: {
    color: '#9C5B00',
    fontWeight: '800',
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 46,
  },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F5F4F8',
    borderWidth: 1,
    borderColor: '#EAE7F2',
  },
  miniActionActive: {
    backgroundColor: '#F2EEFF',
    borderColor: '#D8CEFF',
  },
  miniActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#5B5870',
  },
  tipBubble: {
    marginLeft: 46,
    backgroundColor: '#F8F6FF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E3DCFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  tipMeaning: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '800',
    color: '#3B288A',
  },
  tipUsage: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
    color: THEME.ink2,
  },
});
