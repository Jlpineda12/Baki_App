import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PetConfig, PetStage } from '../game/pet';
import { Text } from '../i18n';
import { FONTS, THEME } from '../theme/colors';
import { BakiBuddy } from './BakiBuddy';
import { BakiReactionStage, type BakiReactionKind } from './BakiReactionStage';
import { FlatIcon } from './FlatIcons';
import { AnimatedBar, haptic, PressableScale, usePop, useShake } from './motion';
import { useOptionalGame } from '../context/GameContext';

const NATIVE = Platform.OS !== 'web';

/**
 * Paleta Kahoot × Baki refinada: 4 bloques de alto contraste con formas geométricas
 * clásicas (▲ ◆ ● ■) y borde inferior 3D táctil para lectura instantánea en pantalla completa.
 */
export const KAHOOT_SHAPES = [
  { shape: 'triangle', bg: '#E63956', border: '#D42947', lip: '#B31C37', soft: '#FFE8EC' },
  { shape: 'diamond', bg: '#1D6EF2', border: '#135ED8', lip: '#0D49AD', soft: '#E8F2FF' },
  { shape: 'circle', bg: '#E39200', border: '#CC8000', lip: '#A46400', soft: '#FFF4DD' },
  { shape: 'square', bg: '#17A366', border: '#118E58', lip: '#0B6E43', soft: '#E4F8EE' },
] as const;

export function KahootShapeGlyph({
  shape,
  size = 18,
  color = '#FFFFFF',
}: {
  shape: 'triangle' | 'diamond' | 'circle' | 'square';
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {shape === 'triangle' ? (
        <Polygon points="12,3.5 21.5,20 2.5,20" fill={color} />
      ) : shape === 'diamond' ? (
        <Polygon points="12,2.5 21.5,12 12,21.5 2.5,12" fill={color} />
      ) : shape === 'circle' ? (
        <Circle cx="12" cy="12" r="8.5" fill={color} />
      ) : (
        <Rect x="4" y="4" width="16" height="16" rx="3" fill={color} />
      )}
    </Svg>
  );
}

/**
 * Barra superior minimalista estilo Duolingo (sin corazones):
 * botón ✕ + barra de progreso gruesa y limpia + contador o racha discreta.
 */
export function FocusTopBar({
  progress,
  onClose,
  stepLabel,
  combo = 0,
  accentColor = '#18A86B',
  rightSlot,
}: {
  progress: number;
  onClose?: () => void;
  stepLabel?: string;
  combo?: number;
  accentColor?: string;
  rightSlot?: React.ReactNode;
}) {
  const clamped = Math.max(0.04, Math.min(1, progress));
  return (
    <View style={styles.topBarOuter}>
      <View style={styles.topBarInner}>
        {onClose ? (
          <PressableScale
            onPress={onClose}
            hapticKind="light"
            accessibilityLabel="Cerrar actividad"
            style={styles.closeBtn}
          >
            <FlatIcon name="close" size={20} color="#6E6B7B" />
          </PressableScale>
        ) : null}

        <View style={styles.progressWrap}>
          <AnimatedBar
            value={clamped}
            colors={[accentColor, accentColor]}
            height={14}
            track="#E9E6F0"
          />
        </View>

        <View style={styles.topRightRow}>
          {combo >= 2 ? (
            <View style={[styles.comboBadge, combo >= 3 && styles.comboBadgeHot]}>
              <FlatIcon name="flame" size={14} color={combo >= 3 ? '#FFFFFF' : '#E07A00'} />
              <Text style={[styles.comboText, combo >= 3 && { color: '#FFFFFF' }]}>x{combo}</Text>
            </View>
          ) : null}
          {stepLabel ? (
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>{stepLabel}</Text>
            </View>
          ) : null}
          {rightSlot}
        </View>
      </View>
    </View>
  );
}

/**
 * Escenario central estilo Duolingo: tu compañero Baki junto a una burbuja de diálogo
 * limpia con la pregunta, diálogo o botón de audio.
 */
export function FocusBakiPrompt({
  instruction,
  prompt,
  eyebrow,
  pet,
  stage,
  reactionKind,
  reactionKey = 0,
  onSpeak,
  onSpeakSlow,
  speakLabel = 'Escuchar',
  extraBubbleContent,
}: {
  instruction?: string;
  prompt: string;
  eyebrow?: string;
  pet?: PetConfig;
  stage?: PetStage;
  reactionKind?: BakiReactionKind | null;
  reactionKey?: number;
  onSpeak?: () => void;
  onSpeakSlow?: () => void;
  speakLabel?: string;
  extraBubbleContent?: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 720;
  const game = useOptionalGame();
  const activePet = pet ?? game?.pet;
  const activeStage = stage ?? game?.petStage.stage;

  return (
    <View style={styles.promptSection}>
      {eyebrow ? <Text style={styles.promptEyebrow}>{eyebrow}</Text> : null}
      {instruction ? (
        <Text style={[styles.promptInstruction, isWide && styles.promptInstructionWide]}>
          {instruction}
        </Text>
      ) : null}

      <View style={[styles.bakiBubbleRow, isWide && styles.bakiBubbleRowWide]}>
        {activePet && activeStage ? (
          <View style={styles.bakiAnchor}>
            {reactionKind ? (
              <BakiReactionStage
                kind={reactionKind}
                pet={activePet}
                stage={activeStage}
                variant="compact"
                replayKey={reactionKey}
              />
            ) : (
              <View style={styles.bakiIdleWrap}>
                <BakiBuddy
                  config={activePet}
                  stage={activeStage}
                  mood="happy"
                  state="idle"
                  size={isWide ? 76 : 62}
                  showVoiceDots={false}
                />
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.speechBubbleWrap}>
          {activePet ? <View style={styles.bubbleTail} /> : null}
          <View style={[styles.speechBubble, isWide && styles.speechBubbleWide]}>
            <View style={styles.bubbleContentRow}>
              {onSpeak ? (
                <PressableScale
                  onPress={onSpeak}
                  hapticKind="light"
                  accessibilityLabel={speakLabel}
                  style={styles.speakerCircle}
                >
                  <FlatIcon name="volume" size={18} color="#1D6EF2" />
                </PressableScale>
              ) : null}
              <Text style={[styles.bubblePromptText, isWide && styles.bubblePromptTextWide]}>
                {prompt}
              </Text>
            </View>
            {onSpeakSlow ? (
              <PressableScale onPress={onSpeakSlow} hapticKind="light" style={styles.slowPill}>
                <FlatIcon name="clock" size={13} color="#5B5870" />
                <Text style={styles.slowPillText}>Escuchar lento</Text>
              </PressableScale>
            ) : null}
            {extraBubbleContent}
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Opción individual estilo Kahoot × Baki con figura geométrica (▲ ◆ ● ■),
 * color vibrante, borde 3D táctil, rebote al acertar y sacudida al fallar.
 */
function KahootTile({
  index,
  label,
  state,
  dimmed,
  showKeyHint,
  disabled,
  compact,
  onPress,
}: {
  index: number;
  label: string;
  state: 'idle' | 'right' | 'wrong' | 'reveal';
  dimmed: boolean;
  showKeyHint: boolean;
  disabled: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const shake = useShake();
  const pop = usePop();
  const game = useOptionalGame();
  const prevState = useRef(state);
  const palette = KAHOOT_SHAPES[index % KAHOOT_SHAPES.length]!;

  useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;
    if (state === 'wrong') {
      shake.shake();
      haptic('error');
      game?.recordQuizOutcome(false);
    }
    if (state === 'right') {
      pop.pop();
      haptic('success');
      game?.recordQuizOutcome(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const isSuccess = state === 'right' || state === 'reveal';
  const isWrong = state === 'wrong';

  const bg = isSuccess ? '#17A366' : isWrong ? '#D9304E' : palette.bg;
  const border = isSuccess ? '#118E58' : isWrong ? '#BE223E' : palette.border;
  const lip = isSuccess ? '#0C6F44' : isWrong ? '#99182F' : palette.lip;

  return (
    <Animated.View style={[shake.style, pop.style, { flex: 1 }, dimmed && { opacity: 0.34 }]}>
      <PressableScale
        disabled={disabled}
        onPress={onPress}
        hapticKind={null}
        scaleTo={0.97}
        style={[
          styles.kahootTile,
          compact && styles.kahootTileCompact,
          {
            backgroundColor: bg,
            borderColor: border,
            borderBottomColor: lip,
          },
        ]}
      >
        <View style={styles.kahootShapeWrap}>
          {isSuccess ? (
            <FlatIcon name="check" size={18} color="#FFFFFF" />
          ) : isWrong ? (
            <FlatIcon name="close" size={18} color="#FFFFFF" />
          ) : (
            <KahootShapeGlyph shape={palette.shape} size={18} color="#FFFFFF" />
          )}
        </View>

        <Text style={[styles.kahootText, compact && styles.kahootTextCompact]}>{label}</Text>

        {showKeyHint && !disabled ? (
          <View style={styles.keyHintChip}>
            <Text style={styles.keyHintText}>{index + 1}</Text>
          </View>
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

/**
 * Cuadrícula 2×2 estilo Kahoot en escritorio/tablet y lista limpia táctil en celular.
 */
export function KahootChoiceGrid({
  options,
  picked,
  answerIndex,
  disabled,
  onPick,
  compact,
}: {
  options: string[];
  picked: number | null | undefined;
  answerIndex: number;
  disabled?: boolean;
  onPick: (index: number) => void;
  compact?: boolean;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 960;
  const useGrid = width >= 580 && options.length <= 4;
  const answered = picked !== null && picked !== undefined;

  return (
    <View style={useGrid ? styles.kahootGrid : styles.kahootStack}>
      {options.map((opt, i) => {
        const isAnswer = i === answerIndex;
        const isPicked = picked === i;
        const state: 'idle' | 'right' | 'wrong' | 'reveal' = !answered
          ? 'idle'
          : isPicked
            ? isAnswer
              ? 'right'
              : 'wrong'
            : isAnswer
              ? 'reveal'
              : 'idle';
        const dimmed = answered && state === 'idle';
        return (
          <View key={`${i}-${opt}`} style={useGrid ? styles.kahootGridCell : undefined}>
            <KahootTile
              index={i}
              label={opt}
              state={state}
              dimmed={dimmed}
              showKeyHint={isDesktop}
              disabled={Boolean(disabled || answered)}
              compact={compact}
              onPress={() => onPick(i)}
            />
          </View>
        );
      })}
    </View>
  );
}

/**
 * Barra inferior fija estilo Duolingo:
 * - En espera: botón COMPROBAR / pista limpia.
 * - Al responder: banner verde o coral a todo el ancho con explicación concisa y botón CONTINUAR.
 */
export function FocusBottomBar({
  status = 'idle',
  title,
  detail,
  tip,
  actionLabel,
  actionDisabled = false,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  status?: 'idle' | 'right' | 'wrong';
  title?: string;
  detail?: string;
  tip?: string;
  actionLabel: string;
  actionDisabled?: boolean;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 680;
  const anim = useRef(new Animated.Value(status === 'idle' ? 0 : 1)).current;

  useEffect(() => {
    if (status === 'idle') {
      anim.setValue(0);
      return;
    }
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      friction: 8,
      tension: 88,
      useNativeDriver: NATIVE,
    }).start();
  }, [status, anim]);

  const isRight = status === 'right';
  const isWrong = status === 'wrong';

  const bg = isRight ? '#DDF7E8' : isWrong ? '#FFE7EC' : '#FFFFFF';
  const borderTop = isRight ? '#9AE3BC' : isWrong ? '#F7AEBE' : '#EAE7F2';
  const btnBg = isRight ? '#17A366' : isWrong ? '#D9304E' : actionDisabled ? '#E5E2EE' : '#18A86B';
  const btnLip = isRight ? '#0E7A4B' : isWrong ? '#A81D36' : actionDisabled ? '#D8D4E4' : '#118051';
  const btnTextColor = actionDisabled && status === 'idle' ? '#9B97AC' : '#FFFFFF';

  return (
    <View style={[styles.bottomOuter, { backgroundColor: bg, borderTopColor: borderTop }]}>
      <Animated.View
        style={[
          styles.bottomInner,
          isWide && styles.bottomInnerWide,
          status !== 'idle' && {
            opacity: anim,
            transform: [
              {
                translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
              },
            ],
          },
        ]}
      >
        {status !== 'idle' ? (
          <View style={styles.feedbackInfoCol}>
            <View style={styles.feedbackTitleRow}>
              <View style={[styles.feedbackIconCircle, { backgroundColor: isRight ? '#17A366' : '#D9304E' }]}>
                <FlatIcon name={isRight ? 'check' : 'close'} size={15} color="#FFFFFF" />
              </View>
              <Text style={[styles.feedbackHeadline, { color: isRight ? '#116F46' : '#A61C36' }]}>
                {title ?? (isRight ? '¡Excelente!' : 'Casi — revisa esta pista')}
              </Text>
            </View>
            {detail ? (
              <Text style={[styles.feedbackDetail, { color: isRight ? '#155C3D' : '#80192D' }]}>{detail}</Text>
            ) : null}
            {tip ? <Text style={styles.feedbackTip}>{tip}</Text> : null}
          </View>
        ) : secondaryLabel && onSecondary ? (
          <PressableScale onPress={onSecondary} hapticKind="light" style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>{secondaryLabel}</Text>
          </PressableScale>
        ) : isWide ? (
          <Text style={styles.bottomHint}>{title ?? ''}</Text>
        ) : null}

        <PressableScale
          disabled={actionDisabled}
          onPress={onAction}
          hapticKind="select"
          scaleTo={0.97}
          style={[
            styles.primaryActionBtn,
            isWide && styles.primaryActionBtnWide,
            { backgroundColor: btnBg, borderBottomColor: btnLip },
          ]}
        >
          <Text style={[styles.primaryActionText, { color: btnTextColor }]}>{actionLabel}</Text>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

/**
 * Contenedor a pantalla completa (100% viewport, sin barra lateral ni tabs)
 * para lanzar actividades limpias desde cualquier pestaña (Spanglish, Cofre diario, etc.).
 */
export function FocusModal({
  visible,
  onClose,
  progress,
  stepLabel,
  combo = 0,
  accentColor = '#18A86B',
  rightSlot,
  children,
  footer,
  contentStyle,
}: {
  visible: boolean;
  onClose: () => void;
  progress: number;
  stepLabel?: string;
  combo?: number;
  accentColor?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom', 'left', 'right']}>
        <FocusTopBar
          progress={progress}
          onClose={onClose}
          stepLabel={stepLabel}
          combo={combo}
          accentColor={accentColor}
          rightSlot={rightSlot}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.modalScrollContent,
            isWide && styles.modalScrollContentWide,
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.modalCenterStage}>{children}</View>
        </ScrollView>

        {footer}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBarOuter: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  topBarInner: {
    width: '100%',
    maxWidth: 960,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3,
    borderBottomColor: '#D5D1E3',
  },
  progressWrap: {
    flex: 1,
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  comboBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFF3DC',
  },
  comboBadgeHot: {
    backgroundColor: '#FF7A3D',
  },
  comboText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#D96B00',
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F4F2F8',
  },
  stepPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#5B5870',
    fontVariant: ['tabular-nums'],
  },
  modalScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  modalScrollContentWide: {
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  modalCenterStage: {
    width: '100%',
    maxWidth: 880,
    gap: 22,
  },

  /* Baki + burbuja de pregunta */
  promptSection: {
    gap: 14,
  },
  promptEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: '#7B7791',
  },
  promptInstruction: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
  },
  promptInstructionWide: {
    fontSize: 26,
    lineHeight: 33,
  },
  bakiBubbleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  bakiBubbleRowWide: {
    gap: 20,
  },
  bakiAnchor: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bakiIdleWrap: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  speechBubbleWrap: {
    flex: 1,
    position: 'relative',
  },
  bubbleTail: {
    position: 'absolute',
    left: -7,
    top: '50%',
    marginTop: -7,
    width: 14,
    height: 14,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#E5E2EE',
    transform: [{ rotate: '45deg' }],
    zIndex: 1,
  },
  speechBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#E5E2EE',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 10,
  },
  speechBubbleWide: {
    paddingHorizontal: 22,
    paddingVertical: 20,
  },
  bubbleContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  speakerCircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#EAF3FF',
    borderWidth: 1.5,
    borderColor: '#CFE2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubblePromptText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '800',
    color: THEME.ink,
  },
  bubblePromptTextWide: {
    fontSize: 21,
    lineHeight: 29,
  },
  slowPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F5F4F8',
  },
  slowPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5B5870',
  },

  /* Cuadrícula Kahoot 2×2 */
  kahootGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kahootGridCell: {
    width: '48.5%',
    flexGrow: 1,
  },
  kahootStack: {
    gap: 12,
  },
  kahootTile: {
    minHeight: 72,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1.5,
    borderBottomWidth: 5,
  },
  kahootTileCompact: {
    minHeight: 58,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  kahootShapeWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kahootText: {
    flex: 1,
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  kahootTextCompact: {
    fontSize: 15,
    lineHeight: 20,
  },
  keyHintChip: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: 'rgba(0,0,0,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyHintText: {
    fontSize: 12,
    fontWeight: '900',
    color: 'rgba(255,255,255,0.9)',
  },

  /* Barra inferior fija estilo Duolingo */
  bottomOuter: {
    width: '100%',
    borderTopWidth: 2,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  bottomInner: {
    width: '100%',
    maxWidth: 960,
    gap: 12,
  },
  bottomInnerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  feedbackInfoCol: {
    flex: 1,
    gap: 4,
  },
  feedbackTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  feedbackIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    fontWeight: '700',
  },
  feedbackDetail: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700',
    paddingLeft: 38,
  },
  feedbackTip: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: '#5B5870',
    paddingLeft: 38,
  },
  bottomHint: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#8E8AA0',
  },
  secondaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#DCD8E8',
    borderBottomWidth: 3.5,
    borderBottomColor: '#C8C3D8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#5B5870',
  },
  primaryActionBtn: {
    borderRadius: 18,
    paddingVertical: 15,
    paddingHorizontal: 28,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionBtnWide: {
    minWidth: 210,
  },
  primaryActionText: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
