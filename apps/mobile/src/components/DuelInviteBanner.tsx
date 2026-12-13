import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isDuelUnlockedForLevel, type BakiShapeId } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import {
  fetchPendingDuelInvites,
  respondDuelInvite,
  type DuelRecordDTO,
} from '../services/duels';
import { playSfx } from '../services/sfx';
import { BakiMiniShape } from './BakiBuddy';
import { FlatIcon } from './FlatIcons';
import { haptic, PressableScale } from './motion';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';

const POLL_MS = 5000;

/**
 * Banner flotante global de Duelos 1v1 en vivo:
 * 1) Cuando un compañero del mismo nivel (B1+) te reta → permite Aceptar (empiezan al tiempo) o Rechazar.
 * 2) Cuando un duelo termina mientras estás en otra pantalla → te avisa el resultado y puntaje en vivo.
 */
export function DuelInviteBanner() {
  const { currentAccount, progress, screen, openScreen } = useGame();
  const [invite, setInvite] = useState<DuelRecordDTO | null>(null);
  const [completedDuel, setCompletedDuel] = useState<DuelRecordDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const notifiedIdRef = useRef<string | null>(null);
  const notifiedResultIdRef = useRef<string | null>(null);

  const handle = currentAccount?.handle ?? '';
  const pin = currentAccount?.pin ?? '';
  const canPoll =
    Boolean(handle && pin.replace(/\D/g, '').length >= 4) &&
    isDuelUnlockedForLevel(progress.level) &&
    screen.name !== 'duel';

  useEffect(() => {
    if (!canPoll) {
      setInvite(null);
      setCompletedDuel(null);
      return;
    }
    let alive = true;
    const poll = async () => {
      const res = await fetchPendingDuelInvites(handle, pin);
      if (!alive || !res.ok) return;
      const incoming = res.data.invites.find((d) => !dismissedIds.includes(d.id)) ?? null;
      setInvite(incoming);
      if (incoming && notifiedIdRef.current !== incoming.id) {
        notifiedIdRef.current = incoming.id;
        playSfx('fanfare');
      }
      const done = (res.data.recentCompleted ?? []).find((d) => !dismissedIds.includes(`done:${d.id}`)) ?? null;
      setCompletedDuel(incoming ? null : done);
      if (!incoming && done && notifiedResultIdRef.current !== done.id) {
        notifiedResultIdRef.current = done.id;
        playSfx('fanfare');
      }
    };
    void poll();
    const id = setInterval(() => void poll(), POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [canPoll, handle, pin, dismissedIds]);

  /* ---------------- 1) INVITACIÓN ENTRANTE ---------------- */
  if (invite) {
    const challenger = invite.challenger_json;
    const handleRespond = async (action: 'accept' | 'decline') => {
      if (busy) return;
      setBusy(true);
      const res = await respondDuelInvite(handle, pin, invite.id, action);
      setBusy(false);
      setDismissedIds((prev) => [...prev, invite.id]);
      setInvite(null);
      if (action === 'accept' && res.ok) {
        haptic('success');
        openScreen({ name: 'duel', duelId: res.data.duel.id });
      } else if (action === 'decline') {
        haptic('light');
      }
    };

    return (
      <View style={styles.wrap} pointerEvents="box-none">
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.avatar}>
              <BakiMiniShape
                shapeId={(challenger?.bakiShape as BakiShapeId) ?? 'chocoramo'}
                color={challenger?.bodyColor ?? '#6D4AFF'}
                accessory={challenger?.accessory as any}
                eyeStyle={challenger?.eyeStyle as any}
                eyeColor={challenger?.eyeColor}
                size={36}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.tagRow}>
                <FlatIcon name="bolt" size={12} color="#EE428A" />
                <Text style={styles.tagText}>RETO 1V1 EN VIVO · {invite.level}</Text>
              </View>
              <Text style={styles.title} numberOfLines={2}>
                ¡{challenger?.playerName ?? invite.challenger_handle} te reta a un duelo!
              </Text>
              <Text style={styles.sub}>Si aceptas, ambos empiezan al tiempo.</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <PressableScale
              disabled={busy}
              onPress={() => void handleRespond('decline')}
              scaleTo={0.96}
              style={styles.declineBtn}
            >
              <FlatIcon name="close" size={15} color={THEME.ink2} />
              <Text style={styles.declineText}>Rechazar</Text>
            </PressableScale>
            <PressableScale
              disabled={busy}
              onPress={() => void handleRespond('accept')}
              scaleTo={0.96}
              style={styles.acceptBtn}
            >
              <FlatIcon name="bolt" size={15} color="#FFFFFF" />
              <Text style={styles.acceptText}>{busy ? 'Entrando…' : 'Aceptar y jugar'}</Text>
            </PressableScale>
          </View>
        </View>
      </View>
    );
  }

  /* ---------------- 2) RESULTADO DE DUELO COMPLETADO ---------------- */
  if (completedDuel) {
    const isCh = completedDuel.challenger_handle.toLowerCase() === handle.toLowerCase();
    const rival = isCh ? completedDuel.opponent_json : completedDuel.challenger_json;
    const myScore = isCh ? completedDuel.challenger_score ?? 0 : completedDuel.opponent_score ?? 0;
    const oppScore = isCh ? completedDuel.opponent_score ?? 0 : completedDuel.challenger_score ?? 0;
    const iWon = completedDuel.winner_handle?.toLowerCase() === handle.toLowerCase();
    const tie = completedDuel.winner_handle === null;

    const dismissDone = () => {
      setDismissedIds((prev) => [...prev, `done:${completedDuel.id}`]);
      setCompletedDuel(null);
    };

    return (
      <View style={styles.wrap} pointerEvents="box-none">
        <View style={[styles.card, { borderColor: iWon ? THEME.green : '#6D4AFF' }]}>
          <View style={styles.topRow}>
            <View style={[styles.avatar, { backgroundColor: iWon ? PASTEL.mint : PASTEL.violet }]}>
              <FlatIcon name={iWon ? 'crown' : 'trophy'} size={24} color={iWon ? '#F2A318' : '#6D4AFF'} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.tagText, { color: iWon ? THEME.green : '#6D4AFF' }]}>
                RESULTADO DEL DUELO · {completedDuel.level}
              </Text>
              <Text style={styles.title} numberOfLines={2}>
                {iWon ? '¡Ganaste el duelo!' : tie ? '¡Empate épico!' : '¡Terminó tu duelo!'}
              </Text>
              <Text style={styles.sub}>
                Tú {myScore} pts vs {rival?.playerName ?? 'Rival'} {oppScore} pts
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <PressableScale onPress={dismissDone} scaleTo={0.96} style={styles.declineBtn}>
              <Text style={styles.declineText}>Cerrar</Text>
            </PressableScale>
            <PressableScale
              onPress={() => {
                const targetId = completedDuel.id;
                dismissDone();
                openScreen({ name: 'duel', duelId: targetId });
              }}
              scaleTo={0.96}
              style={[styles.acceptBtn, { backgroundColor: '#6D4AFF' }]}
            >
              <FlatIcon name="trophy" size={15} color="#FFFFFF" />
              <Text style={styles.acceptText}>Ver resultado</Text>
            </PressableScale>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    zIndex: 999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 15,
    gap: 12,
    borderWidth: 2,
    borderColor: '#EE428A',
    shadowColor: '#181920',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PASTEL.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tagText: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800', color: '#EE428A', letterSpacing: 0.4 },
  title: { fontFamily: FONTS.displayBold, fontSize: 15.5, fontWeight: '700', color: THEME.ink },
  sub: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2 },
  actions: { flexDirection: 'row', gap: 10 },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: '#F1EFF6',
  },
  declineText: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink2 },
  acceptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.green,
  },
  acceptText: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },
});
