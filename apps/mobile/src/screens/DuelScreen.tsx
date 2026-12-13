import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  alignWords,
  buildDuelMatch,
  DUEL_CATEGORY_META,
  isDuelUnlockedForLevel,
  scoreDuelMcRound,
  scoreDuelPronRound,
  type AlignmentResult,
  type BakiShapeId,
  type DuelRoundResult,
  type PronunciationReport,
} from '@lingopulse/shared';
import { getUiLanguage, Text, TextInput } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiMiniShape } from '../components/BakiBuddy';
import { DuelVsIntro } from '../components/DuelVsIntro';
import { BakiReactionStage } from '../components/BakiReactionStage';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { AlignmentView } from '../components/FeedbackView';
import { FlatIcon } from '../components/FlatIcons';
import { FocusBakiPrompt, FocusBottomBar, KahootChoiceGrid } from '../components/FocusStage';
import { PronunciationReportView } from '../components/PronunciationReportView';
import { RecorderPanel } from '../components/RecorderPanel';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../components/motion';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import {
  createNewDuel,
  fetchDuelLeaderboard,
  fetchDuelLobby,
  fetchDuelStatus,
  joinDuelCode,
  respondDuelInvite,
  submitDuelScores,
  type DuelLeaderboardEntryDTO,
  type DuelPlayerCard,
  type DuelRankTier,
  type DuelRecordDTO,
} from '../services/duels';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

const ROUND_SECONDS = 20;
const MAX_DUELS_PER_DAY = 3;
const DUEL_WIN_PTS = 30;
const DUEL_TIE_PTS = 15;

const RANK_TIER_META: Record<DuelRankTier, { label: string; color: string; bg: string }> = {
  rookie: { label: 'Aspirante', color: '#6D4AFF', bg: '#F2EEFF' },
  challenger: { label: 'Retador', color: '#1B6EF3', bg: '#EAF2FF' },
  champion: { label: 'Campeón', color: '#147A52', bg: '#E6F8F0' },
  legend: { label: 'Leyenda 1v1', color: '#B87400', bg: '#FFF4DC' },
};

/**
 * Duelo 1v1 estilo Preguntados (100% flat marca Baki):
 * - Estricto emparejamiento por MISMO nivel CEFR (ej. B1 solo contra B1).
 * - 4 rondas de trivia cronometradas (Vocabulario, Gramática, Uso real, Situaciones)
 *   + Ronda 5 final de Pronunciación con voz real.
 * - Soporta reto directo a compañeros del mismo nivel o por código de 6 caracteres.
 */
export function DuelScreen({ initialDuelId, embedded = false }: { initialDuelId?: string; embedded?: boolean } = {}) {
  const { goBack, setTab, currentAccount, progress, pet, petStage, completeActivity } = useGame();
  const { locale } = useAppState();
  const isEn = getUiLanguage() === 'en';
  const duelUnlocked = isDuelUnlockedForLevel(progress.level);

  const [view, setView] = useState<'lobby' | 'waiting' | 'countdown' | 'play' | 'result'>('lobby');
  const [countdown, setCountdown] = useState(3);
  const [lobbyTab, setLobbyTab] = useState<'peers' | 'duels' | 'ranking'>('peers');
  const [previewVs, setPreviewVs] = useState(false);
  const [previewCount, setPreviewCount] = useState(3);
  const [rankScope, setRankScope] = useState<'level' | 'all'>('level');
  const [ranking, setRanking] = useState<DuelLeaderboardEntryDTO[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [peers, setPeers] = useState<DuelPlayerCard[]>([]);
  const [duels, setDuels] = useState<DuelRecordDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const initialLoadedRef = useRef<string | null>(null);

  // Duelo activo
  const [activeDuel, setActiveDuel] = useState<DuelRecordDTO | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [picked, setPicked] = useState<number | null>(null);
  const [pickedElapsed, setPickedElapsed] = useState(0);
  const [voiceScore, setVoiceScore] = useState<number | null>(null);
  const [voiceTried, setVoiceTried] = useState(false);
  const [voicePron, setVoicePron] = useState<PronunciationReport | null>(null);
  const [voiceAlign, setVoiceAlign] = useState<AlignmentResult | null>(null);
  const [roundResults, setRoundResults] = useState<DuelRoundResult[]>([]);
  const [confettiTick, setConfettiTick] = useState(0);
  const roundStartRef = useRef(Date.now());
  const rewardedDuelRef = useRef<string | null>(null);

  const handle = currentAccount?.handle ?? '';
  const pin = currentAccount?.pin ?? '';
  const hasCloudAuth = Boolean(handle && pin.replace(/\D/g, '').length >= 4);

  const loadLobby = useCallback(async (silent = false) => {
    if (!hasCloudAuth || !duelUnlocked) {
      setLoading(false);
      return;
    }
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    const res = await fetchDuelLobby(handle, pin);
    if (res.ok) {
      setPeers(res.data.peers);
      setDuels(res.data.duels);
    } else if (!silent) {
      setError(res.error);
    }
    if (!silent) setLoading(false);
  }, [handle, pin, hasCloudAuth, duelUnlocked]);

  const loadRanking = useCallback(async (scope: 'level' | 'all' = rankScope, silent = false) => {
    if (!silent) setRankingLoading(true);
    const res = await fetchDuelLeaderboard(scope === 'level' ? progress.level : 'ALL');
    if (res.ok) {
      setRanking(res.data.entries);
    }
    if (!silent) setRankingLoading(false);
  }, [rankScope, progress.level]);

  useEffect(() => {
    void loadLobby();
  }, [loadLobby]);

  useEffect(() => {
    void loadRanking(rankScope);
  }, [loadRanking, rankScope]);

  // Refresco silencioso en el lobby cada 4 s para ver invitaciones entrantes en vivo
  useEffect(() => {
    if (view !== 'lobby' || !hasCloudAuth || !duelUnlocked) return;
    const id = setInterval(() => void loadLobby(true), 4000);
    return () => clearInterval(id);
  }, [view, hasCloudAuth, duelUnlocked, loadLobby]);

  useEffect(() => () => stopAllAudio(), []);

  const rounds = useMemo(
    () => (activeDuel ? buildDuelMatch(activeDuel.level, activeDuel.seed) : []),
    [activeDuel],
  );
  const currentRound = rounds[roundIdx];

  const myRole = useMemo<'challenger' | 'opponent' | null>(() => {
    if (!activeDuel || !handle) return null;
    if (activeDuel.challenger_handle.toLowerCase() === handle.toLowerCase()) return 'challenger';
    if (activeDuel.opponent_handle?.toLowerCase() === handle.toLowerCase()) return 'opponent';
    return null;
  }, [activeDuel, handle]);

  const beginPlayNow = useCallback((duel: DuelRecordDTO, withCountdown = false) => {
    stopAllAudio();
    const isCh = duel.challenger_handle.toLowerCase() === handle.toLowerCase();
    const alreadySubmitted = isCh ? duel.challenger_score !== null : duel.opponent_score !== null;
    setActiveDuel(duel);
    if (alreadySubmitted || duel.status === 'completed') {
      setView('result');
      return;
    }
    setRoundIdx(0);
    setPicked(null);
    setPickedElapsed(0);
    setVoiceScore(null);
    setVoiceTried(false);
    setVoicePron(null);
    setVoiceAlign(null);
    setRoundResults([]);
    setTimeLeft(ROUND_SECONDS);
    roundStartRef.current = Date.now();
    if (withCountdown) {
      setCountdown(3);
      playSfx('fanfare');
      setView('countdown');
    } else {
      setView('play');
    }
  }, [handle]);

  const startPlayingDuel = useCallback((duel: DuelRecordDTO) => {
    stopAllAudio();
    const isCh = duel.challenger_handle.toLowerCase() === handle.toLowerCase();
    const alreadySubmitted = isCh ? duel.challenger_score !== null : duel.opponent_score !== null;
    setActiveDuel(duel);
    if (alreadySubmitted || duel.status === 'completed') {
      setView('result');
      return;
    }
    if (duel.status === 'invited' || duel.status === 'waiting') {
      setView('waiting');
      return;
    }
    beginPlayNow(duel, true);
  }, [handle, beginPlayNow]);

  // Si llegamos desde el banner global al aceptar un reto, abrimos directamente la cuenta regresiva sincronizada
  useEffect(() => {
    if (!initialDuelId || !hasCloudAuth || !duelUnlocked) return;
    if (initialLoadedRef.current === initialDuelId) return;
    initialLoadedRef.current = initialDuelId;
    fetchDuelStatus(handle, pin, initialDuelId).then((res) => {
      if (res.ok) beginPlayNow(res.data.duel, res.data.duel.status === 'active');
    });
  }, [initialDuelId, hasCloudAuth, duelUnlocked, handle, pin, beginPlayNow]);

  const activeDuelId = activeDuel?.id ?? null;
  const activeDuelStatus = activeDuel?.status ?? null;

  // Sala de espera: consulta cada 2 s hasta que el rival acepte (o rechace)
  useEffect(() => {
    if (view !== 'waiting' || !activeDuelId || !hasCloudAuth) return;
    let alive = true;
    const id = setInterval(async () => {
      const res = await fetchDuelStatus(handle, pin, activeDuelId);
      if (!alive || !res.ok) return;
      const fresh = res.data.duel;
      setActiveDuel(fresh);
      if (fresh.status === 'active') {
        beginPlayNow(fresh, true);
      } else if (fresh.status === 'declined') {
        playSfx('wrong');
      }
    }, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [view, activeDuelId, hasCloudAuth, handle, pin, beginPlayNow]);

  // Cuenta regresiva sincronizada 3 -> 2 -> 1 -> ¡a responder los dos al tiempo!
  useEffect(() => {
    if (view !== 'countdown') return;
    if (countdown <= 0) {
      roundStartRef.current = Date.now();
      setTimeLeft(ROUND_SECONDS);
      setView('play');
      return;
    }
    const t = setTimeout(() => {
      playSfx('tap');
      setCountdown((c) => c - 1);
    }, 850);
    return () => clearTimeout(t);
  }, [view, countdown]);

  useEffect(() => {
    if (!previewVs) return;
    if (previewCount <= 0) return;
    const t = setTimeout(() => setPreviewCount((c) => c - 1), 850);
    return () => clearTimeout(t);
  }, [previewVs, previewCount]);

  // En pantalla de resultado: sincroniza automáticamente cada 2.5 s hasta que ambos terminen
  useEffect(() => {
    if (view !== 'result' || !activeDuelId || activeDuelStatus === 'completed' || !hasCloudAuth) return;
    let alive = true;
    const id = setInterval(async () => {
      const res = await fetchDuelStatus(handle, pin, activeDuelId);
      if (!alive || !res.ok) return;
      const fresh = res.data.duel;
      setActiveDuel(fresh);
      if (fresh.status === 'completed') {
        if (fresh.winner_handle?.toLowerCase() === handle.toLowerCase()) {
          playSfx('fanfare');
          setConfettiTick((c) => c + 1);
        }
        void loadLobby(true);
      }
    }, 2500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [view, activeDuelId, activeDuelStatus, hasCloudAuth, handle, pin, loadLobby]);

  // Temporizador para las 4 rondas trivia
  useEffect(() => {
    if (view !== 'play' || !currentRound || currentRound.kind !== 'mc' || picked !== null) return;
    if (timeLeft <= 0) {
      setPickedElapsed(ROUND_SECONDS * 1000);
      setPicked(-1);
      playSfx('wrong');
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [view, currentRound, picked, timeLeft]);

  const finishMatch = async (allRounds: DuelRoundResult[]) => {
    if (!activeDuel || busy) return;
    setBusy(true);
    setError(null);
    const res = await submitDuelScores(handle, pin, activeDuel.id, allRounds.slice(0, 5));
    setBusy(false);
    if (res.ok) {
      const updated = res.data.duel;
      setActiveDuel(updated);
      setView('result');
      const won = updated.status === 'completed' && updated.winner_handle?.toLowerCase() === handle.toLowerCase();
      if (won) setConfettiTick((c) => c + 1);
      if (rewardedDuelRef.current !== updated.id) {
        rewardedDuelRef.current = updated.id;
        const total = allRounds.reduce((s, r) => s + r.score, 0);
        const pct = Math.min(100, Math.round((total / 750) * 100));
        completeActivity({
          kind: 'speaking',
          title: `Duelo 1v1 · ${updated.level}`,
          score: pct,
        });
      }
      void loadLobby(true);
    } else {
      setError(res.error);
    }
  };

  const advanceRound = (result: DuelRoundResult) => {
    stopAllAudio();
    const nextList = [...roundResults.slice(0, roundIdx), result];
    setRoundResults(nextList);
    if (roundIdx + 1 >= rounds.length) {
      void finishMatch(nextList);
      return;
    }
    setRoundIdx((i) => i + 1);
    setPicked(null);
    setPickedElapsed(0);
    setVoiceScore(null);
    setVoiceTried(false);
    setVoicePron(null);
    setVoiceAlign(null);
    setTimeLeft(ROUND_SECONDS);
    roundStartRef.current = Date.now();
  };

  const handleChallengePeer = async (opponentHandle?: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await createNewDuel(handle, pin, opponentHandle);
    setBusy(false);
    if (res.ok) {
      haptic('success');
      startPlayingDuel(res.data.duel);
    } else {
      setError(res.error);
    }
  };

  const handleJoinByCode = async () => {
    const clean = joinCode.trim().toUpperCase();
    if (!clean || busy) return;
    setBusy(true);
    setError(null);
    const res = await joinDuelCode(handle, pin, clean);
    setBusy(false);
    if (res.ok) {
      haptic('success');
      setJoinCode('');
      startPlayingDuel(res.data.duel);
    } else {
      setError(res.error);
    }
  };

  const handleRespondInvite = async (duelId: string, action: 'accept' | 'decline') => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await respondDuelInvite(handle, pin, duelId, action);
    setBusy(false);
    if (res.ok) {
      if (action === 'accept') {
        beginPlayNow(res.data.duel, true);
      } else {
        haptic('light');
        if (view === 'waiting') setView('lobby');
        void loadLobby(true);
      }
    } else {
      setError(res.error);
    }
  };

  const todayUtc = new Date().toISOString().slice(0, 10);
  const duelsPlayedToday = duels.filter(
    (d) => d.status !== 'declined' && d.created_at.slice(0, 10) === todayUtc
  ).length;
  const duelLimitReached = duelsPlayedToday >= MAX_DUELS_PER_DAY;
  const completedDuels = duels.filter((d) => d.status === 'completed');
  const totalWins = completedDuels.filter((d) => d.winner_handle?.toLowerCase() === handle.toLowerCase()).length;
  const totalTies = completedDuels.filter((d) => d.winner_handle === null).length;
  const myLocalRankPoints = totalWins * DUEL_WIN_PTS + totalTies * DUEL_TIE_PTS;
  const myRankingIdx = ranking.findIndex((r) => r.handle.toLowerCase() === handle.toLowerCase());
  const myRankingEntry = myRankingIdx >= 0 ? ranking[myRankingIdx] : null;
  const myRankPoints = myRankingEntry ? myRankingEntry.rankPoints : myLocalRankPoints;

  const incomingInvites = duels.filter(
    (d) => d.status === 'invited' && d.opponent_handle?.toLowerCase() === handle.toLowerCase()
  );

  const pendingMyTurn = duels.filter((d) => {
    const isCh = d.challenger_handle.toLowerCase() === handle.toLowerCase();
    return (
      (d.status === 'active' || d.status === 'waiting') &&
      (isCh ? d.challenger_score === null : d.opponent_score === null)
    );
  });

  /* ------------------------------ VISTA 1B: SALA DE ESPERA EN VIVO ------------------------------ */
  if (view === 'waiting' && activeDuel) {
    const opp = activeDuel.opponent_json;
    const declined = activeDuel.status === 'declined';
    return (
      <View style={styles.screen}>
        <ScreenHeader
          title="Sala de Duelo"
          subtitle={`Nivel ${activeDuel.level} · Código ${activeDuel.code}`}
          onBack={() => setView('lobby')}
          icon="bolt"
        />
        <Reveal index={0}>
          <Card tone={declined ? 'amber' : 'purple'} style={styles.resultCard}>
            <Badge
              label={
                declined
                  ? 'Reto rechazado'
                  : opp
                    ? 'Esperando respuesta en vivo…'
                    : 'Esperando a que entre con el código…'
              }
              bg="#FFFFFF"
              color={declined ? THEME.red : '#6D4AFF'}
              icon={declined ? 'close' : 'clock'}
            />

            <View style={styles.vsBigRow}>
              <View style={styles.vsPlayerCol}>
                <BakiBuddy
                  config={pet}
                  stage={petStage.stage}
                  mood={declined ? 'oops' : 'happy'}
                  size={84}
                  showVoiceDots={false}
                />
                <Text style={styles.vsName} numberOfLines={1}>
                  {currentAccount?.playerName ?? 'Tú'}
                </Text>
              </View>

              <View style={styles.vsCenterBadge}>
                <Text style={styles.vsCenterText}>VS</Text>
              </View>

              <View style={styles.vsPlayerCol}>
                <BakiBuddy
                  config={{
                    bakiShape: (opp?.bakiShape as BakiShapeId) ?? 'arepa',
                    bodyColor: opp?.bodyColor ?? '#22B07D',
                    accessory: (opp?.accessory as any) ?? 'none',
                    eyeStyle: (opp?.eyeStyle as any) ?? 'round',
                    eyeColor: opp?.eyeColor,
                  }}
                  mood="happy"
                  size={84}
                  showVoiceDots={false}
                />
                <Text style={styles.vsName} numberOfLines={1}>
                  {opp?.playerName ?? (isEn ? 'Waiting…' : 'Esperando…')}
                </Text>
              </View>
            </View>

            <Text style={[TYPE.subhead, { textAlign: 'center', maxWidth: 340 }]}>
              {declined
                ? `${opp?.playerName ?? 'Tu rival'} no pudo aceptar el duelo en este momento.`
                : opp
                  ? `Le enviamos una invitación en vivo a ${opp.playerName}. Apenas acepte, los dos empiezan al tiempo.`
                  : `Comparte este código con un compañero de nivel ${activeDuel.level}. Apenas entre, ambos empiezan al tiempo:`}
            </Text>

            {!declined && !opp ? (
              <View style={styles.codeShareBox}>
                <Text style={styles.codeBig}>{activeDuel.code}</Text>
              </View>
            ) : null}

            <View style={{ width: '100%' }}>
              {declined ? (
                <Button label="Volver a Duelos" icon="arrow-left" onPress={() => setView('lobby')} />
              ) : (
                <Button
                  label="Cancelar reto"
                  icon="close"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => void handleRespondInvite(activeDuel.id, 'decline')}
                />
              )}
            </View>
          </Card>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ VISTA 1C: ENFRENTAMIENTO VS ANIMADO 3-2-1 ------------------------------ */
  if (view === 'countdown' && activeDuel) {
    const opp = myRole === 'challenger' ? activeDuel.opponent_json : activeDuel.challenger_json;
    return (
      <View style={styles.screen}>
        <DuelVsIntro
          me={{
            name: currentAccount?.playerName ?? 'Tú',
            handle: currentAccount?.handle,
            level: activeDuel.level,
            bakiShape: pet.bakiShape,
            bodyColor: pet.bodyColor,
            accessory: pet.accessory,
            eyeStyle: pet.eyeStyle,
            eyeColor: pet.eyeColor,
          }}
          myPet={pet}
          myStage={petStage.stage}
          opponent={{
            name: opp?.playerName ?? 'Rival',
            handle: opp?.handle,
            level: activeDuel.level,
            bakiShape: (opp?.bakiShape as BakiShapeId) ?? 'arepa',
            bodyColor: opp?.bodyColor ?? '#22B07D',
            accessory: opp?.accessory,
            eyeStyle: opp?.eyeStyle,
            eyeColor: opp?.eyeColor,
          }}
          level={activeDuel.level}
          countdown={countdown}
        />
      </View>
    );
  }

  /* ------------------------------ VISTA 2: ARENA DE JUEGO ------------------------------ */
  if (view === 'play' && activeDuel && currentRound) {
    const meta = DUEL_CATEGORY_META[currentRound.category];
    const runningScore = roundResults.reduce((s, r) => s + r.score, 0);
    const opp = myRole === 'challenger' ? activeDuel.opponent_json : activeDuel.challenger_json;

    return (
      <View style={styles.screen}>
        {/* Barra superior de 5 rondas estilo Preguntados */}
        <View style={styles.playTopBar}>
          <PressableScale
            onPress={() => {
              stopAllAudio();
              setView('lobby');
            }}
            style={styles.roundBtn}
            accessibilityLabel="Salir del duelo"
          >
            <FlatIcon name="close" size={18} color={THEME.ink} />
          </PressableScale>

          <View style={styles.roundPills}>
            {rounds.map((r, i) => {
              const res = roundResults[i];
              const m = DUEL_CATEGORY_META[r.category];
              const active = i === roundIdx;
              return (
                <View
                  key={r.index}
                  style={[
                    styles.roundPill,
                    res && { backgroundColor: res.correct ? THEME.green : THEME.red },
                    active && { backgroundColor: m.color, height: 10 },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.scoreBadge}>
            <FlatIcon name="bolt" size={13} color="#6D4AFF" />
            <Text style={styles.scoreBadgeText}>{runningScore}</Text>
          </View>
        </View>

        {/* Cabecera VS compacta */}
        <View style={styles.vsMiniBar}>
          <View style={ui.row}>
            <BakiMiniShape
              shapeId={pet.bakiShape ?? 'chocoramo'}
              color={pet.bodyColor}
              accessory={pet.accessory}
              eyeStyle={pet.eyeStyle}
              eyeColor={pet.eyeColor}
              size={30}
            />
            <Text style={styles.vsMiniName} numberOfLines={1}>
              {currentAccount?.playerName ?? 'Tú'}
            </Text>
          </View>
          <View style={styles.vsChip}>
            <Text style={styles.vsChipText}>VS · {activeDuel.level}</Text>
          </View>
          <View style={ui.row}>
            <Text style={styles.vsMiniName} numberOfLines={1}>
              {opp?.playerName ?? (isEn ? 'Open code' : 'Por código')}
            </Text>
            <BakiMiniShape
              shapeId={(opp?.bakiShape as BakiShapeId) ?? 'arepa'}
              color={opp?.bodyColor ?? '#22B07D'}
              accessory={opp?.accessory as any}
              eyeStyle={opp?.eyeStyle as any}
              eyeColor={opp?.eyeColor}
              size={30}
            />
          </View>
        </View>

        <Reveal key={`duel-r-${roundIdx}`} index={0}>
          <Card style={{ gap: 14, overflow: 'hidden', paddingTop: 0, paddingHorizontal: 0 }}>
            {/* Banda de categoría color-coded estilo Preguntados */}
            <View style={[styles.roundHeaderBand, { backgroundColor: meta.color }]}>
              <View style={ui.row}>
                <View style={styles.roundHeaderIcon}>
                  <FlatIcon name={currentRound.kind === 'pronunciation' ? 'mic' : 'bolt'} size={15} color="#FFFFFF" />
                </View>
                <Text style={styles.roundHeaderTitle}>
                  Ronda {roundIdx + 1}/5 · {isEn ? currentRound.categoryLabelEn : currentRound.categoryLabelEs}
                </Text>
              </View>
              {currentRound.kind === 'mc' ? (
                <View style={[styles.roundTimerChip, timeLeft <= 5 && { backgroundColor: '#FFFFFF' }]}>
                  <FlatIcon name="clock" size={13} color={timeLeft <= 5 ? '#EE428A' : '#FFFFFF'} />
                  <Text style={[styles.roundTimerText, timeLeft <= 5 && { color: '#EE428A' }]}>{timeLeft}s</Text>
                </View>
              ) : (
                <View style={styles.roundTimerChip}>
                  <Text style={styles.roundTimerText}>150 pts</Text>
                </View>
              )}
            </View>

            <View style={{ paddingHorizontal: 18, gap: 13 }}>
              {currentRound.kind === 'mc' ? (
                <AnimatedBar
                  value={timeLeft / ROUND_SECONDS}
                  colors={
                    timeLeft <= 5
                      ? ['#EE428A', '#FF375F']
                      : timeLeft <= 10
                        ? ['#F2A318', '#FF7A3D']
                        : ['#22B07D', '#22B07D']
                  }
                  height={7}
                  track="#ECEAF3"
                />
              ) : null}

            {currentRound.kind === 'mc' ? (
              <View style={{ gap: 20 }}>
                <FocusBakiPrompt
                  eyebrow={`Ronda ${roundIdx + 1}/5 · ${isEn ? currentRound.categoryLabelEn : currentRound.categoryLabelEs}`}
                  prompt={currentRound.q}
                  reactionKind={
                    picked === null
                      ? null
                      : picked === currentRound.a
                        ? 'combo'
                        : 'mistake'
                  }
                  reactionKey={roundIdx * 10 + (picked === currentRound.a ? 1 : 2)}
                />

                <KahootChoiceGrid
                  options={currentRound.opts}
                  picked={picked}
                  answerIndex={currentRound.a}
                  onPick={(idx) => {
                    setPickedElapsed(Date.now() - roundStartRef.current);
                    setPicked(idx);
                  }}
                />

                {picked !== null ? (
                  <View style={{ marginHorizontal: -18, marginTop: 4 }}>
                    <FocusBottomBar
                      status={picked === currentRound.a ? 'right' : 'wrong'}
                      title={
                        picked === currentRound.a
                          ? `+${scoreDuelMcRound(true, pickedElapsed, ROUND_SECONDS * 1000)} pts`
                          : picked === -1
                            ? 'Se acabó el tiempo · 0 pts'
                            : '0 pts · Siguiente ronda'
                      }
                      detail={currentRound.why}
                      actionLabel={roundIdx === 3 ? 'Ir al reto de voz' : 'Continuar'}
                      onAction={() => {
                        const ok = picked === currentRound.a;
                        advanceRound({
                          index: roundIdx,
                          correct: ok,
                          score: scoreDuelMcRound(ok, pickedElapsed, ROUND_SECONDS * 1000),
                          timeMs: pickedElapsed,
                        });
                      }}
                    />
                  </View>
                ) : null}
              </View>
            ) : (
              /* RONDA 5: RETO FINAL DE PRONUNCIACIÓN */
              <View style={{ gap: 12 }}>
                <Text style={TYPE.subhead}>
                  {isEn ? currentRound.promptEn : currentRound.promptEs}
                </Text>
                <View style={styles.voicePromptBox}>
                  <Text style={styles.voiceSentence}>“{currentRound.sentence}”</Text>
                  <PressableScale
                    onPress={() => sayEnglish(currentRound.sentence, locale)}
                    hapticKind="light"
                    style={styles.voiceListenBtn}
                  >
                    <FlatIcon name="volume" size={16} color="#EE428A" />
                    <Text style={styles.voiceListenText}>Escuchar referencia</Text>
                  </PressableScale>
                </View>

                {!voiceTried ? (
                  <RecorderPanel
                    locale={locale}
                    maxSeconds={22}
                    hint={isEn ? currentRound.hintEn : currentRound.hintEs}
                    referenceText={currentRound.sentence}
                    onResult={(out) => {
                      const al = out.transcript ? alignWords(currentRound.sentence, out.transcript) : null;
                      const score = out.pronunciation
                        ? Math.round(out.pronunciation.pronScore)
                        : al
                          ? Math.round(al.accuracy)
                          : 0;
                      setVoiceScore(score);
                      setVoicePron(out.pronunciation);
                      setVoiceAlign(al);
                      setVoiceTried(true);
                      playSfx(score >= 60 ? 'fanfare' : 'wrong');
                    }}
                  />
                ) : (
                  <View style={[styles.roundFeedback, (voiceScore ?? 0) >= 60 ? styles.fbRight : styles.fbWrong]}>
                    <Text style={[styles.fbTitle, { color: (voiceScore ?? 0) >= 60 ? '#147A52' : '#B81F3D' }]}>
                      Pronunciación: {voiceScore ?? 0}% → +{scoreDuelPronRound(voiceScore ?? 0)} pts
                    </Text>
                    {voicePron ? (
                      <PronunciationReportView report={voicePron} locale={locale} />
                    ) : voiceAlign ? (
                      <AlignmentView result={voiceAlign} />
                    ) : null}
                    {error ? <Text style={styles.errorText}>{error}</Text> : null}
                    <Button
                      label={busy ? 'Enviando duelo…' : 'Terminar y ver resultado'}
                      icon="trophy"
                      variant="success"
                      disabled={busy}
                      onPress={() =>
                        advanceRound({
                          index: roundIdx,
                          correct: (voiceScore ?? 0) >= 60,
                          score: scoreDuelPronRound(voiceScore ?? 0),
                          pronScore: voiceScore ?? 0,
                        })
                      }
                    />
                  </View>
                )}
              </View>
            )}
            </View>
          </Card>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ VISTA 3: RESULTADO VS ------------------------------ */
  if (view === 'result' && activeDuel) {
    const meCard = myRole === 'opponent' ? activeDuel.opponent_json : activeDuel.challenger_json;
    const oppCard = myRole === 'opponent' ? activeDuel.challenger_json : activeDuel.opponent_json;
    const myScore = myRole === 'opponent' ? activeDuel.opponent_score : activeDuel.challenger_score;
    const oppScore = myRole === 'opponent' ? activeDuel.challenger_score : activeDuel.opponent_score;
    const completed = activeDuel.status === 'completed';
    const iWon = completed && activeDuel.winner_handle?.toLowerCase() === handle.toLowerCase();
    const tie = completed && activeDuel.winner_handle === null;

    return (
      <View style={styles.screen}>
        <ScreenHeader
          title="Resultado del Duelo"
          subtitle={`Nivel ${activeDuel.level} · Código ${activeDuel.code}`}
          onBack={() => setView('lobby')}
          icon="trophy"
        />

        <Reveal index={0}>
          <Card tone={iWon ? 'gold' : completed ? 'purple' : 'blue'} style={styles.resultCard}>
            <ConfettiBurst trigger={confettiTick} count={24} />
            <BakiReactionStage
              kind={iWon ? 'perfect' : !completed || tie ? 'passed' : 'retry'}
              pet={pet}
              stage={petStage.stage}
              variant="hero"
              replayKey={confettiTick}
            />
            <Text style={styles.resultTitle}>
              {!completed
                ? '¡Turno completado!'
                : iWon
                  ? '¡Ganaste el duelo!'
                  : tie
                    ? '¡Empate épico!'
                    : '¡Buen duelo!'}
            </Text>

            {completed && (iWon || tie) ? (
              <Badge
                label={iWon ? `+${DUEL_WIN_PTS} pts en Ranking de Duelos` : `+${DUEL_TIE_PTS} pts en Ranking de Duelos`}
                bg="#FFFFFF"
                color={iWon ? '#147A52' : '#6D4AFF'}
                icon="trophy"
              />
            ) : null}

            <View style={styles.vsBigRow}>
              <View style={styles.vsPlayerCol}>
                {iWon ? <FlatIcon name="crown" size={22} color="#F2A318" /> : <View style={{ height: 22 }} />}
                <BakiBuddy
                  shapeId={(meCard?.bakiShape as BakiShapeId) ?? pet.bakiShape ?? 'chocoramo'}
                  colorOverride={meCard?.bodyColor ?? pet.bodyColor}
                  stage={petStage.stage}
                  mood={iWon || !completed ? 'celebrate' : 'happy'}
                  state={iWon ? 'celebrate' : 'idle'}
                  size={86}
                  showVoiceDots={false}
                />
                <Text style={styles.vsName} numberOfLines={1}>
                  {meCard?.playerName ?? 'Tú'}
                </Text>
                <Text style={styles.vsBigScore}>{myScore ?? 0}</Text>
              </View>

              <View style={styles.vsCenterBadge}>
                <Text style={styles.vsCenterText}>VS</Text>
              </View>

              <View style={styles.vsPlayerCol}>
                {completed && !iWon && !tie ? (
                  <FlatIcon name="crown" size={22} color="#F2A318" />
                ) : (
                  <View style={{ height: 22 }} />
                )}
                <BakiBuddy
                  config={{
                    bakiShape: (oppCard?.bakiShape as BakiShapeId) ?? 'arepa',
                    bodyColor: oppCard?.bodyColor ?? '#22B07D',
                    accessory: (oppCard?.accessory as any) ?? 'none',
                    eyeStyle: (oppCard?.eyeStyle as any) ?? 'round',
                    eyeColor: oppCard?.eyeColor,
                  }}
                  mood={completed && !iWon && !tie ? 'celebrate' : 'happy'}
                  size={86}
                  showVoiceDots={false}
                />
                <Text style={styles.vsName} numberOfLines={1}>
                  {oppCard?.playerName ?? (isEn ? 'Waiting…' : 'Esperando…')}
                </Text>
                <Text style={styles.vsBigScore}>{oppScore !== null ? oppScore : '—'}</Text>
              </View>
            </View>

            {!completed ? (
              <View style={styles.codeShareBox}>
                {oppCard ? (
                  <Text style={styles.codeShareLabel}>
                    Esperando a que {oppCard.playerName} termine sus 5 rondas… (se actualiza solo)
                  </Text>
                ) : (
                  <>
                    <Text style={styles.codeShareLabel}>
                      Comparte este código con un compañero de nivel {activeDuel.level}:
                    </Text>
                    <Text style={styles.codeBig}>{activeDuel.code}</Text>
                  </>
                )}
              </View>
            ) : null}

            {/* Desglose visual ronda por ronda cuando el duelo está finalizado */}
            {completed && (activeDuel.challenger_rounds?.length || activeDuel.opponent_rounds?.length) ? (
              <View style={styles.breakdownBox}>
                <Text style={styles.breakdownTitle}>Comparativa por ronda</Text>
                {[0, 1, 2, 3, 4].map((idx) => {
                  const myRounds = myRole === 'opponent' ? activeDuel.opponent_rounds : activeDuel.challenger_rounds;
                  const oppRounds = myRole === 'opponent' ? activeDuel.challenger_rounds : activeDuel.opponent_rounds;
                  const myPts = myRounds?.[idx]?.score ?? 0;
                  const oppPts = oppRounds?.[idx]?.score ?? 0;
                  const cat = rounds[idx]?.category ?? 'vocab';
                  const m = DUEL_CATEGORY_META[cat];
                  return (
                    <View key={idx} style={styles.breakdownRow}>
                      <Text style={[styles.breakdownPts, myPts >= oppPts && { color: '#147A52' }]}>{myPts}</Text>
                      <View style={styles.breakdownCenter}>
                        <View style={[styles.breakdownDot, { backgroundColor: m.color }]} />
                        <Text style={styles.breakdownLabel} numberOfLines={1}>
                          R{idx + 1} · {isEn ? m.labelEn : m.labelEs}
                        </Text>
                      </View>
                      <Text style={[styles.breakdownPts, { textAlign: 'right' }, oppPts > myPts && { color: '#EE428A' }]}>
                        {oppPts}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}

            <View style={[ui.row, { width: '100%' }]}>
              <Button
                label="Actualizar"
                icon="refresh"
                variant="secondary"
                small
                onPress={async () => {
                  const res = await fetchDuelLobby(handle, pin);
                  if (res.ok) {
                    setDuels(res.data.duels);
                    const fresh = res.data.duels.find((d) => d.id === activeDuel.id);
                    if (fresh) setActiveDuel(fresh);
                  }
                }}
              />
              <View style={{ flex: 1 }}>
                <Button
                  label={completed && oppCard ? 'Pedir revancha' : 'Volver a Duelos'}
                  icon={completed && oppCard ? 'bolt' : 'arrow-left'}
                  onPress={() => {
                    if (completed && oppCard) void handleChallengePeer(oppCard.handle);
                    else setView('lobby');
                  }}
                />
              </View>
            </View>
          </Card>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ BLOQUEO A1/A2 (SOLO DESDE B1) ------------------------------ */
  if (!duelUnlocked) {
    return (
      <View style={[styles.screen, embedded && { paddingHorizontal: 0, paddingTop: 4 }]}>
        {embedded ? null : (
          <ScreenHeader
            title="Duelo 1v1"
            subtitle="Disponible desde nivel B1"
            onBack={goBack}
            icon="lock"
          />
        )}
        <Reveal index={0}>
          <Card style={{ alignItems: 'center', gap: 14, paddingVertical: 24, borderRadius: 28 }}>
            <Badge label={`Tu nivel actual: ${progress.level} · Se abre en B1`} bg={PASTEL.violet} color="#6D4AFF" icon="lock" />
            <BakiBuddy
              config={pet}
              stage={petStage.stage}
              mood="happy"
              size={94}
              showVoiceDots={false}
            />
            <Text style={[TYPE.title2, { textAlign: 'center' }]}>¡Duelos 1v1 desde nivel B1!</Text>
            <Text style={[TYPE.subhead, { textAlign: 'center', maxWidth: 340 }]}>
              En A1 y A2 fortaleces tus bases primero. Al llegar al nivel B1 se desbloquea la arena 1v1 para retar a compañeros de tu mismo nivel con preguntas y pronunciación.
            </Text>
            <View style={{ width: '100%' }}>
              <Button
                label="Seguir subiendo en Islas"
                icon="compass"
                onPress={() => {
                  setTab('practice');
                }}
              />
            </View>
          </Card>
        </Reveal>
      </View>
    );
  }

  /* ------------------------------ VISTA 1: LOBBY DE DUELOS ------------------------------ */
  return (
    <View style={[styles.screen, embedded && { paddingHorizontal: 0, paddingTop: 4 }]}>
      {embedded ? null : (
        <ScreenHeader
          title="Duelo 1v1"
          subtitle={`Solo contra nivel ${progress.level}`}
          onBack={goBack}
          icon="bolt"
        />
      )}

      {/* Invitaciones entrantes en vivo (Aceptar / Rechazar) */}
      {incomingInvites.length > 0 ? (
        <Reveal index={0} style={{ gap: 10 }}>
          {incomingInvites.map((inv) => (
            <Card key={inv.id} style={styles.inviteCard}>
              <View style={ui.row}>
                <View style={styles.peerAvatar}>
                  <BakiMiniShape
                    shapeId={(inv.challenger_json?.bakiShape as BakiShapeId) ?? 'chocoramo'}
                    color={inv.challenger_json?.bodyColor ?? '#EE428A'}
                    accessory={inv.challenger_json?.accessory as any}
                    eyeStyle={inv.challenger_json?.eyeStyle as any}
                    eyeColor={inv.challenger_json?.eyeColor}
                    size={34}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.inviteKicker}>RETO 1V1 EN VIVO · {inv.level}</Text>
                  <Text style={styles.peerName}>
                    ¡{inv.challenger_json?.playerName ?? inv.challenger_handle} te reta!
                  </Text>
                  <Text style={styles.peerMeta}>Si aceptas, los dos empiezan al tiempo.</Text>
                </View>
              </View>
              <View style={ui.row}>
                <Button
                  label="Rechazar"
                  icon="close"
                  small
                  variant="secondary"
                  disabled={busy}
                  onPress={() => void handleRespondInvite(inv.id, 'decline')}
                />
                <View style={{ flex: 1 }}>
                  <Button
                    label="Aceptar y jugar"
                    icon="bolt"
                    small
                    variant="success"
                    disabled={busy}
                    onPress={() => void handleRespondInvite(inv.id, 'accept')}
                  />
                </View>
              </View>
            </Card>
          ))}
        </Reveal>
      ) : null}

      {/* Banner hero compacto flat + métricas en vivo */}
      <Reveal index={0}>
        <View style={styles.heroCard}>
          <View style={{ flex: 1, gap: 8 }}>
            <View style={styles.heroTag}>
              <FlatIcon name="crown" size={12} color="#FFFFFF" />
              <Text style={styles.heroTagText}>
                Nivel {progress.level} · {Math.min(MAX_DUELS_PER_DAY, duelsPlayedToday)}/{MAX_DUELS_PER_DAY} hoy
              </Text>
            </View>
            <Text style={styles.heroTitle}>Arena 1v1 · Preguntados + Voz</Text>
            <Text style={styles.heroSub}>
              4 rondas rápidas contra tu mismo nivel + reto final de pronunciación.
            </Text>
            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatPill}>
                <FlatIcon name="trophy" size={13} color="#FFCA3A" />
                <Text style={styles.heroStatText}>{myRankPoints} pts</Text>
              </View>
              <View style={styles.heroStatPill}>
                <FlatIcon name="star" size={13} color="#FFCA3A" />
                <Text style={styles.heroStatText}>{totalWins} {totalWins === 1 ? 'victoria' : 'victorias'}</Text>
              </View>
              <PressableScale
                onPress={() => {
                  haptic('select');
                  setPreviewCount(3);
                  setPreviewVs((v) => !v);
                }}
                scaleTo={0.95}
                style={[styles.heroStatPill, { backgroundColor: '#FFFFFF' }]}
              >
                <FlatIcon name="eye" size={13} color="#6D4AFF" />
                <Text style={[styles.heroStatText, { color: '#6D4AFF' }]}>
                  {previewVs ? 'Ocultar VS' : 'Ver intro VS'}
                </Text>
              </PressableScale>
            </View>
          </View>
          <BakiBuddy config={pet} stage={petStage.stage} mood="celebrate" size={78} showVoiceDots={false} />
        </View>
      </Reveal>

      {previewVs ? (
        <Reveal key={`vs-prev-${previewCount === 3 ? 'start' : 'run'}`} index={0}>
          <View style={{ gap: 8 }}>
            <DuelVsIntro
              me={{
                name: currentAccount?.playerName ?? 'Tú',
                handle: currentAccount?.handle,
                level: progress.level,
                bakiShape: pet.bakiShape,
                bodyColor: pet.bodyColor,
                accessory: pet.accessory,
                eyeStyle: pet.eyeStyle,
                eyeColor: pet.eyeColor,
              }}
              myPet={pet}
              myStage={petStage.stage}
              opponent={
                peers[0]
                  ? {
                      name: peers[0].playerName,
                      handle: peers[0].handle,
                      level: peers[0].level,
                      bakiShape: peers[0].bakiShape,
                      bodyColor: peers[0].bodyColor,
                      accessory: peers[0].accessory,
                      eyeStyle: peers[0].eyeStyle,
                      eyeColor: peers[0].eyeColor,
                    }
                  : {
                      name: 'Rival Baki',
                      level: progress.level,
                      bakiShape: 'tamalito',
                      bodyColor: '#12172E',
                      accessory: 'scouter',
                      eyeStyle: 'visor',
                      eyeColor: '#00F0FF',
                    }
              }
              level={progress.level}
              countdown={previewCount}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              <Button
                label="Repetir animación"
                icon="bolt"
                small
                variant="secondary"
                onPress={() => setPreviewCount(3)}
              />
              <Button
                label="Cerrar"
                icon="close"
                small
                variant="secondary"
                onPress={() => setPreviewVs(false)}
              />
            </View>
          </View>
        </Reveal>
      ) : null}

      {!hasCloudAuth ? (
        <Card tone="amber" style={{ gap: 8 }}>
          <Text style={TYPE.headline}>Activa tu PIN para jugar duelos</Text>
          <Text style={TYPE.subhead}>
            Los duelos conectan cuentas sincronizadas del mismo nivel. Crea un perfil con PIN de 4 dígitos para retar a tus compañeros.
          </Text>
        </Card>
      ) : (
        <>
          {/* Acciones rápidas: crear código o unirse con código */}
          <Reveal index={1}>
            <Card style={{ gap: 10 }}>
              <View style={ui.row}>
                <View style={{ flex: 1 }}>
                  <Button
                    label={duelLimitReached ? 'Cupo diario completo (3/3)' : busy ? 'Creando…' : 'Crear código de reto'}
                    icon="bolt"
                    disabled={busy || duelLimitReached}
                    onPress={() => void handleChallengePeer()}
                  />
                </View>
              </View>
              <View style={ui.row}>
                <TextInput
                  value={joinCode}
                  onChangeText={(t) => {
                    setJoinCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    setError(null);
                  }}
                  placeholder="Código de 6 letras (ej. BK7M4Q)"
                  placeholderTextColor={THEME.ink3}
                  autoCapitalize="characters"
                  maxLength={6}
                  style={styles.codeInput}
                />
                <Button
                  label="Entrar"
                  variant="secondary"
                  small
                  disabled={joinCode.length < 4 || busy}
                  onPress={handleJoinByCode}
                />
              </View>
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </Card>
          </Reveal>

          {/* Pestañas: Compañeros | Mis duelos | Ranking (+30 pts) */}
          <View style={styles.segment}>
            <PressableScale
              onPress={() => setLobbyTab('peers')}
              hapticKind="select"
              style={[styles.segBtn, lobbyTab === 'peers' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, lobbyTab === 'peers' && { color: THEME.ink }]} numberOfLines={1}>
                Retar ({peers.length})
              </Text>
            </PressableScale>
            <PressableScale
              onPress={() => setLobbyTab('duels')}
              hapticKind="select"
              style={[styles.segBtn, lobbyTab === 'duels' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, lobbyTab === 'duels' && { color: THEME.ink }]} numberOfLines={1}>
                Duelos ({duels.length})
              </Text>
              {pendingMyTurn.length > 0 ? <View style={styles.notifDot} /> : null}
            </PressableScale>
            <PressableScale
              onPress={() => {
                setLobbyTab('ranking');
                void loadRanking(rankScope);
              }}
              hapticKind="select"
              style={[styles.segBtn, lobbyTab === 'ranking' && styles.segBtnActive]}
            >
              <FlatIcon name="trophy" size={13} color={lobbyTab === 'ranking' ? '#F2A318' : THEME.ink3} />
              <Text style={[styles.segText, lobbyTab === 'ranking' && { color: THEME.ink }]} numberOfLines={1}>
                Ranking
              </Text>
            </PressableScale>
          </View>

          {lobbyTab === 'peers' ? (
            <Reveal key="peers-list" index={0} style={{ gap: 8 }}>
              {loading ? (
                <Card>
                  <Text style={TYPE.subhead}>Buscando compañeros de nivel {progress.level}…</Text>
                </Card>
              ) : peers.length === 0 ? (
                <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
                  <FlatIcon name="compass" size={28} color="#6D4AFF" />
                  <Text style={TYPE.headline}>Aún no hay otros jugadores en {progress.level}</Text>
                  <Text style={[TYPE.subhead, { textAlign: 'center' }]}>
                    Toca “Crear código de reto” arriba y pásale el código a un compañero de tu mismo nivel para empezar.
                  </Text>
                </Card>
              ) : (
                peers.map((p) => (
                  <View key={p.handle} style={styles.peerRow}>
                    <View style={styles.peerAvatar}>
                      <BakiMiniShape
                        shapeId={p.bakiShape ?? 'chocoramo'}
                        color={p.bodyColor}
                        accessory={p.accessory as any}
                        eyeStyle={p.eyeStyle as any}
                        eyeColor={p.eyeColor}
                        size={34}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.peerName} numberOfLines={1}>
                        {p.playerName}
                      </Text>
                      <Text style={styles.peerMeta}>
                        {p.handle} · {p.level} · {p.xp} XP
                      </Text>
                    </View>
                    <Button
                      label={duelLimitReached ? '3/3 hoy' : 'Retar'}
                      icon="bolt"
                      small
                      disabled={busy || duelLimitReached}
                      onPress={() => void handleChallengePeer(p.handle)}
                    />
                  </View>
                ))
              )}
            </Reveal>
          ) : lobbyTab === 'duels' ? (
            <Reveal key="duels-list" index={0} style={{ gap: 8 }}>
              {duels.length === 0 ? (
                <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 20 }}>
                  <Text style={TYPE.headline}>Aún no tienes duelos</Text>
                  <Text style={TYPE.subhead}>Reta a un compañero de nivel {progress.level} para jugar.</Text>
                </Card>
              ) : (
                duels.filter((d) => d.status !== 'declined').map((d) => {
                  const isCh = d.challenger_handle.toLowerCase() === handle.toLowerCase();
                  const rival = isCh ? d.opponent_json : d.challenger_json;
                  const isIncoming = d.status === 'invited' && !isCh;
                  const isWaitingAccept = d.status === 'invited' && isCh;
                  const myTurn =
                    (d.status === 'active' || d.status === 'waiting') &&
                    (isCh ? d.challenger_score === null : d.opponent_score === null);
                  const won = d.status === 'completed' && d.winner_handle?.toLowerCase() === handle.toLowerCase();
                  return (
                    <PressableScale
                      key={d.id}
                      onPress={() => {
                        if (isIncoming) void handleRespondInvite(d.id, 'accept');
                        else startPlayingDuel(d);
                      }}
                      scaleTo={0.98}
                      style={[
                        styles.peerRow,
                        (myTurn || isIncoming) && { borderColor: '#FF7A3D', backgroundColor: '#FFF9F5' },
                      ]}
                    >
                      <View style={styles.peerAvatar}>
                        <BakiMiniShape
                          shapeId={(rival?.bakiShape as BakiShapeId) ?? 'arepa'}
                          color={rival?.bodyColor ?? '#6D4AFF'}
                          accessory={rival?.accessory as any}
                          eyeStyle={rival?.eyeStyle as any}
                          eyeColor={rival?.eyeColor}
                          size={34}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.peerName} numberOfLines={1}>
                          vs {rival?.playerName ?? `Código ${d.code}`}
                        </Text>
                        <Text style={styles.peerMeta}>
                          {d.status === 'completed'
                            ? `${d.challenger_score ?? 0} - ${d.opponent_score ?? 0} · ${won ? '¡Ganaste!' : d.winner_handle ? 'Finalizado' : 'Empate'}`
                            : isIncoming
                              ? '¡Te retó! Toca para aceptar y jugar'
                              : isWaitingAccept
                                ? 'Esperando que acepte el reto…'
                                : myTurn
                                  ? '¡Tu turno! Toca para jugar'
                                  : `Esperando resultado de tu rival…`}
                        </Text>
                      </View>
                      <Badge
                        label={
                          d.status === 'completed'
                            ? won
                              ? 'Victoria'
                              : 'Ver'
                            : isIncoming
                              ? 'Aceptar'
                              : myTurn
                                ? 'Jugar'
                                : 'En espera'
                        }
                        bg={isIncoming ? THEME.green : myTurn ? '#FF7A3D' : won ? PASTEL.mint : PASTEL.violet}
                        color={isIncoming || myTurn ? '#FFFFFF' : won ? THEME.green : '#6D4AFF'}
                      />
                    </PressableScale>
                  );
                })
              )}
            </Reveal>
          ) : (
            /* TABLA DE CLASIFICACIÓN DE DUELOS (+30 pts por victoria · +15 pts por empate) */
            <Reveal key="ranking-list" index={0} style={{ gap: 10 }}>
              <Card style={{ gap: 10, padding: 14 }}>
                <View style={ui.rowBetween}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.peerName}>Clasificación de Duelos 1v1</Text>
                    <Text style={styles.peerMeta}>Victoria +{DUEL_WIN_PTS} pts · Empate +{DUEL_TIE_PTS} pts</Text>
                  </View>
                  <PressableScale
                    onPress={() => void loadRanking(rankScope)}
                    hapticKind="light"
                    style={styles.refreshRankBtn}
                  >
                    <FlatIcon name="sparkle" size={13} color="#6D4AFF" />
                    <Text style={styles.refreshRankText}>Actualizar</Text>
                  </PressableScale>
                </View>

                <View style={ui.row}>
                  <PressableScale
                    onPress={() => setRankScope('level')}
                    hapticKind="select"
                    style={[styles.scopeChip, rankScope === 'level' && styles.scopeChipActive]}
                  >
                    <Text style={[styles.scopeChipText, rankScope === 'level' && styles.scopeChipTextActive]}>
                      Nivel {progress.level}
                    </Text>
                  </PressableScale>
                  <PressableScale
                    onPress={() => setRankScope('all')}
                    hapticKind="select"
                    style={[styles.scopeChip, rankScope === 'all' && styles.scopeChipActive]}
                  >
                    <Text style={[styles.scopeChipText, rankScope === 'all' && styles.scopeChipTextActive]}>
                      Global B1+
                    </Text>
                  </PressableScale>
                  {myRankingIdx >= 0 ? (
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <Badge label={`Tu puesto: #${myRankingIdx + 1}`} bg={PASTEL.violet} color="#6D4AFF" />
                    </View>
                  ) : null}
                </View>
              </Card>

              {rankingLoading ? (
                <Card>
                  <Text style={TYPE.subhead}>Cargando clasificación real de duelos…</Text>
                </Card>
              ) : ranking.length === 0 ? (
                <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 20 }}>
                  <FlatIcon name="trophy" size={28} color="#F2A318" />
                  <Text style={TYPE.headline}>Aún no hay puntos en el ranking</Text>
                  <Text style={[TYPE.subhead, { textAlign: 'center' }]}>
                    Gana tu primer Duelo 1v1 para sumar +{DUEL_WIN_PTS} pts y tomar el #1.
                  </Text>
                </Card>
              ) : (
                ranking.map((entry, idx) => {
                  const isMe = entry.handle.toLowerCase() === handle.toLowerCase();
                  const pos = idx + 1;
                  const tier = RANK_TIER_META[entry.tier] ?? RANK_TIER_META.rookie;
                  const medalColor = pos === 1 ? '#F2A318' : pos === 2 ? '#8E96A8' : pos === 3 ? '#D97736' : THEME.ink3;
                  return (
                    <View
                      key={entry.handle}
                      style={[
                        styles.peerRow,
                        isMe && { borderColor: '#6D4AFF', backgroundColor: '#F6F3FF' },
                      ]}
                    >
                      <View style={styles.rankPosCol}>
                        {pos <= 3 ? (
                          <FlatIcon name={pos === 1 ? 'crown' : 'trophy'} size={18} color={medalColor} />
                        ) : (
                          <Text style={styles.rankPosNum}>{pos}</Text>
                        )}
                      </View>
                      <View style={styles.peerAvatar}>
                        <BakiMiniShape
                          shapeId={isMe ? (pet.bakiShape ?? 'chocoramo') : ((entry.bakiShape as BakiShapeId) ?? 'chocoramo')}
                          color={isMe ? pet.bodyColor : (entry.bodyColor ?? '#6D4AFF')}
                          accessory={(isMe ? pet.accessory : entry.accessory) as any}
                          eyeStyle={(isMe ? pet.eyeStyle : entry.eyeStyle) as any}
                          eyeColor={isMe ? pet.eyeColor : entry.eyeColor}
                          size={40}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={ui.row}>
                          <Text style={styles.peerName} numberOfLines={1}>
                            {entry.playerName}{isMe ? ' (tú)' : ''}
                          </Text>
                          <View style={[styles.tierMiniPill, { backgroundColor: tier.bg }]}>
                            <Text style={[styles.tierMiniText, { color: tier.color }]}>{tier.label}</Text>
                          </View>
                        </View>
                        <Text style={styles.peerMeta}>
                          {entry.level} · {entry.wins}V · {entry.ties}E · {entry.losses}D
                          {entry.avgScore > 0 ? ` · Prom. ${entry.avgScore}` : ''}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.rankPtsVal}>{entry.rankPoints}</Text>
                        <Text style={styles.rankPtsSub}>pts</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </Reveal>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 48, gap: 14 },
  inviteCard: {
    gap: 12,
    borderWidth: 2,
    borderColor: '#EE428A',
    backgroundColor: '#FFF8FB',
  },
  inviteKicker: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800', color: '#EE428A', letterSpacing: 0.4 },
  countdownTitle: { fontFamily: FONTS.displayBold, fontSize: 26, fontWeight: '700', color: THEME.ink },
  countdownCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNum: { fontFamily: FONTS.displayBold, fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#6D4AFF',
    borderRadius: 28,
    padding: 18,
  },
  heroTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  heroTagText: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  heroTitle: { fontFamily: FONTS.displayBold, fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  heroSub: { fontFamily: FONTS.semi, fontSize: 13.5, lineHeight: 19, color: 'rgba(255,255,255,0.9)' },
  codeInput: {
    flex: 1,
    backgroundColor: '#FAF9FC',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    color: THEME.ink,
    letterSpacing: 1.2,
  },
  errorText: { fontFamily: FONTS.bold, fontSize: 13, color: THEME.red },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#ECEAF3',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  segBtnActive: { backgroundColor: '#FFFFFF' },
  segText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: THEME.ink3 },
  notifDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF7A3D' },
  peerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  peerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FAF9FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerName: { fontFamily: FONTS.displayBold, fontSize: 15.5, fontWeight: '700', color: THEME.ink },
  peerMeta: { fontFamily: FONTS.semi, fontSize: 12, color: THEME.ink2 },
  playTopBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPills: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  roundPill: { flex: 1, height: 7, borderRadius: 4, backgroundColor: '#E5E2EE' },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  scoreBadgeText: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: '#6D4AFF' },
  vsMiniBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  vsMiniName: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink, maxWidth: 105 },
  vsChip: { backgroundColor: PASTEL.peach, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  vsChipText: { fontFamily: FONTS.extraBold, fontSize: 11, fontWeight: '800', color: '#D95D22' },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  catPillText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800' },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F1F8',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timerText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: THEME.ink2 },
  questionText: { fontFamily: FONTS.displayBold, fontSize: 18, lineHeight: 24, fontWeight: '700', color: THEME.ink },
  roundFeedback: { borderRadius: 18, padding: 13, gap: 8, borderWidth: 1.5 },
  fbRight: { backgroundColor: '#EAFBF1', borderColor: '#B5EAD0' },
  fbWrong: { backgroundColor: '#FFF1F3', borderColor: '#F9C5CE' },
  fbTitle: { fontFamily: FONTS.displayBold, fontSize: 16, fontWeight: '700' },
  fbWhy: { fontFamily: FONTS.semi, fontSize: 13, lineHeight: 18, color: THEME.ink2 },
  voicePromptBox: {
    backgroundColor: '#FFF5F9',
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#FAD0E2',
  },
  voiceSentence: { fontFamily: FONTS.displayBold, fontSize: 18, lineHeight: 26, color: THEME.ink },
  voiceListenBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  voiceListenText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: '#EE428A' },
  resultCard: { alignItems: 'center', gap: 16, paddingVertical: 22, overflow: 'visible' },
  resultTitle: { fontFamily: FONTS.displayBold, fontSize: 24, fontWeight: '700', color: THEME.ink },
  vsBigRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', width: '100%', gap: 8 },
  vsPlayerCol: { flex: 1, alignItems: 'center', gap: 4 },
  vsName: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: THEME.ink },
  vsBigScore: { fontFamily: FONTS.displayBold, fontSize: 30, fontWeight: '700', color: '#6D4AFF' },
  vsCenterBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsCenterText: { fontFamily: FONTS.displayBold, fontSize: 14, fontWeight: '700', color: THEME.ink2 },
  codeShareBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  codeShareLabel: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2, textAlign: 'center' },
  codeBig: { fontFamily: FONTS.displayBold, fontSize: 28, fontWeight: '700', letterSpacing: 4, color: '#6D4AFF' },
  heroStatsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  heroStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroStatText: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  roundHeaderBand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  roundHeaderIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundHeaderTitle: { fontFamily: FONTS.displayBold, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  roundTimerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  roundTimerText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: '#FFFFFF' },
  breakdownBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  breakdownTitle: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: THEME.ink3, textTransform: 'uppercase', letterSpacing: 0.6 },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 4 },
  breakdownPts: { width: 42, fontFamily: FONTS.displayBold, fontSize: 15, fontWeight: '700', color: THEME.ink },
  breakdownCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  breakdownDot: { width: 8, height: 8, borderRadius: 4 },
  breakdownLabel: { fontFamily: FONTS.bold, fontSize: 13, fontWeight: '700', color: THEME.ink2 },
  refreshRankBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  refreshRankText: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#6D4AFF' },
  scopeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: '#F1EFF6',
  },
  scopeChipActive: { backgroundColor: '#181920' },
  scopeChipText: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink2 },
  scopeChipTextActive: { color: '#FFFFFF' },
  rankPosCol: { width: 26, alignItems: 'center', justifyContent: 'center' },
  rankPosNum: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: THEME.ink3 },
  tierMiniPill: { borderRadius: RADIUS.pill, paddingHorizontal: 7, paddingVertical: 2 },
  tierMiniText: { fontFamily: FONTS.extraBold, fontSize: 10, fontWeight: '800' },
  rankPtsVal: { fontFamily: FONTS.displayBold, fontSize: 18, fontWeight: '700', color: '#6D4AFF', lineHeight: 20 },
  rankPtsSub: { fontFamily: FONTS.bold, fontSize: 10.5, color: THEME.ink3 },
});
