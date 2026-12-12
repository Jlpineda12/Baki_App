import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerCloudAccount } from '../services/accountStore.js';
import {
  createDuel,
  getDuelLeaderboard,
  getDuelLobby,
  getDuelStatus,
  getPendingDuelInvites,
  joinDuelByCode,
  respondToDuelInvite,
  submitDuelResult,
} from '../services/duelStore.js';

test('same-level 1v1 duels enforce CEFR level matching and complete end-to-end', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'baki-duel-test-'));
  const prevAcc = process.env.ACCOUNT_STORE_FILE;
  const prevDuel = process.env.DUEL_STORE_FILE;
  const prevSbUrl = process.env.SUPABASE_URL;
  const prevSbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.ACCOUNT_STORE_FILE = join(dir, 'accounts.json');
  process.env.DUEL_STORE_FILE = join(dir, 'duels.json');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    await registerCloudAccount({
      handle: '@ana',
      playerName: 'Ana',
      pin: '1234',
      account: { id: 'p1', playerName: 'Ana', handle: '@ana' },
      progress: { xp: 100, level: 'B1', onboarded: true },
      pet: { name: 'Arepita', bakiShape: 'arepa', bodyColor: '#FFBA49' },
      stats: { fullness: 90, energy: 90, happiness: 90, lastUpdated: 1 },
    });
    await registerCloudAccount({
      handle: '@mateo',
      playerName: 'Mateo',
      pin: '5678',
      account: { id: 'p2', playerName: 'Mateo', handle: '@mateo' },
      progress: { xp: 120, level: 'B1', onboarded: true },
      pet: { name: 'Tintico', bakiShape: 'tinto', bodyColor: '#6D4AFF' },
      stats: { fullness: 90, energy: 90, happiness: 90, lastUpdated: 1 },
    });
    await registerCloudAccount({
      handle: '@valeria',
      playerName: 'Valeria',
      pin: '9999',
      account: { id: 'p3', playerName: 'Valeria', handle: '@valeria' },
      progress: { xp: 400, level: 'C1', onboarded: true },
      pet: { name: 'Donita', bakiShape: 'dona', bodyColor: '#EE428A' },
      stats: { fullness: 90, energy: 90, happiness: 90, lastUpdated: 1 },
    });
    await registerCloudAccount({
      handle: '@santi',
      playerName: 'Santi',
      pin: '4321',
      account: { id: 'p4', playerName: 'Santi', handle: '@santi' },
      progress: { xp: 40, level: 'A2', onboarded: true },
      pet: { name: 'Arepita', bakiShape: 'arepa', bodyColor: '#22B07D' },
      stats: { fullness: 90, energy: 90, happiness: 90, lastUpdated: 1 },
    });

    // A1/A2 students are locked out of 1v1 Duels (B1+ only)
    const a2Lobby = await getDuelLobby({ handle: '@santi', pin: '4321' });
    assert.equal(a2Lobby.ok, false);
    if (!a2Lobby.ok) {
      assert.equal(a2Lobby.status, 403);
      assert.equal(a2Lobby.code, 'duel_level_locked');
    }
    const a2Create = await createDuel({ handle: '@santi', pin: '4321' });
    assert.equal(a2Create.ok, false);
    if (!a2Create.ok) assert.equal(a2Create.code, 'duel_level_locked');

    // Lobby only lists same-level peers (Ana sees Mateo [B1], NOT Valeria [C1])
    const lobby = await getDuelLobby({ handle: '@ana', pin: '1234' });
    assert.equal(lobby.ok, true);
    if (lobby.ok) {
      assert.deepEqual(lobby.data.peers.map((p) => p.handle), ['@mateo']);
    }

    // Cross-level direct challenge MUST be rejected (403)
    const crossDirect = await createDuel({ handle: '@ana', pin: '1234', opponentHandle: '@valeria' });
    assert.equal(crossDirect.ok, false);
    if (!crossDirect.ok) assert.equal(crossDirect.status, 403);

    // Same-level challenge succeeds (code-based open duel too!)
    const created = await createDuel({ handle: '@ana', pin: '1234' });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    // Cross-level join by code MUST be rejected (403)
    const crossJoin = await joinDuelByCode({ handle: '@valeria', pin: '9999', code: created.data.code });
    assert.equal(crossJoin.ok, false);
    if (!crossJoin.ok) assert.equal(crossJoin.status, 403);

    // Same-level join by code succeeds
    const joined = await joinDuelByCode({ handle: '@mateo', pin: '5678', code: created.data.code });
    assert.equal(joined.ok, true);

    // Both players submit their 5 rounds
    const subAna = await submitDuelResult({
      handle: '@ana',
      pin: '1234',
      duelId: created.data.id,
      rounds: [
        { index: 0, correct: true, score: 140 },
        { index: 1, correct: true, score: 130 },
        { index: 2, correct: false, score: 0 },
        { index: 3, correct: true, score: 120 },
        { index: 4, correct: true, score: 135, pronScore: 90 },
      ],
    });
    assert.equal(subAna.ok, true);
    if (subAna.ok) assert.equal(subAna.data.status, 'active');

    const subMateo = await submitDuelResult({
      handle: '@mateo',
      pin: '5678',
      duelId: created.data.id,
      rounds: [
        { index: 0, correct: true, score: 120 },
        { index: 1, correct: false, score: 0 },
        { index: 2, correct: true, score: 110 },
        { index: 3, correct: true, score: 110 },
        { index: 4, correct: true, score: 105, pronScore: 70 },
      ],
    });
    assert.equal(subMateo.ok, true);
    if (subMateo.ok) {
      assert.equal(subMateo.data.status, 'completed');
      assert.equal(subMateo.data.challenger_score, 525);
      assert.equal(subMateo.data.opponent_score, 445);
      assert.equal(subMateo.data.winner_handle, '@ana');
    }

    // Direct peer invite flow: invited -> pending visible to Mateo -> decline -> re-invite -> accept -> active
    const direct1 = await createDuel({ handle: '@ana', pin: '1234', opponentHandle: '@mateo' });
    assert.equal(direct1.ok, true);
    if (!direct1.ok) return;
    assert.equal(direct1.data.status, 'invited');

    const pending1 = await getPendingDuelInvites({ handle: '@mateo', pin: '5678' });
    assert.equal(pending1.ok, true);
    if (pending1.ok) assert.equal(pending1.data.invites.length, 1);

    const declined = await respondToDuelInvite({ handle: '@mateo', pin: '5678', duelId: direct1.data.id, action: 'decline' });
    assert.equal(declined.ok, true);
    if (declined.ok) assert.equal(declined.data.status, 'declined');

    // Declined invite disappears from pending and does NOT consume daily quota
    const direct2 = await createDuel({ handle: '@ana', pin: '1234', opponentHandle: '@mateo' });
    assert.equal(direct2.ok, true);
    if (!direct2.ok) return;
    const accepted = await respondToDuelInvite({ handle: '@mateo', pin: '5678', duelId: direct2.data.id, action: 'accept' });
    assert.equal(accepted.ok, true);
    if (accepted.ok) assert.equal(accepted.data.status, 'active');

    const liveStatus = await getDuelStatus({ handle: '@ana', pin: '1234', duelId: direct2.data.id });
    assert.equal(liveStatus.ok, true);
    if (liveStatus.ok) assert.equal(liveStatus.data.status, 'active');

    // Simultaneous submissions must NOT overwrite each other's scores
    const [r1, r2] = await Promise.all([
      submitDuelResult({
        handle: '@ana',
        pin: '1234',
        duelId: direct2.data.id,
        rounds: [{ index: 0, correct: true, score: 150 }],
      }),
      submitDuelResult({
        handle: '@mateo',
        pin: '5678',
        duelId: direct2.data.id,
        rounds: [{ index: 0, correct: true, score: 120 }],
      }),
    ]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    const finalCheck = await getDuelStatus({ handle: '@ana', pin: '1234', duelId: direct2.data.id });
    assert.equal(finalCheck.ok, true);
    if (finalCheck.ok) {
      assert.equal(finalCheck.data.status, 'completed');
      assert.equal(finalCheck.data.challenger_score, 150);
      assert.equal(finalCheck.data.opponent_score, 120);
      assert.equal(finalCheck.data.winner_handle, '@ana');
    }

    // Mutual challenge auto-merges into one shared active duel
    const m1 = await createDuel({ handle: '@ana', pin: '1234', opponentHandle: '@mateo' });
    assert.equal(m1.ok, true);
    const m2 = await createDuel({ handle: '@mateo', pin: '5678', opponentHandle: '@ana' });
    assert.equal(m2.ok, true);
    if (m1.ok && m2.ok) {
      assert.equal(m2.data.id, m1.data.id);
      assert.equal(m2.data.status, 'active');
    }

    // Duel leaderboard awards +30 pts per win and sorts #1 cleanly
    const board = await getDuelLeaderboard('B1');
    assert.equal(board.winPoints, 30);
    assert.ok(board.entries.length >= 2);
    assert.equal(board.entries[0]?.handle, '@ana');
    assert.equal(board.entries[0]?.wins, 2);
    assert.equal(board.entries[0]?.rankPoints, 60);
    assert.equal(board.entries[0]?.tier, 'challenger');
  } finally {
    if (prevAcc === undefined) delete process.env.ACCOUNT_STORE_FILE;
    else process.env.ACCOUNT_STORE_FILE = prevAcc;
    if (prevDuel === undefined) delete process.env.DUEL_STORE_FILE;
    else process.env.DUEL_STORE_FILE = prevDuel;
    if (prevSbUrl !== undefined) process.env.SUPABASE_URL = prevSbUrl;
    if (prevSbKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSbKey;
    await rm(dir, { recursive: true, force: true });
  }
});
