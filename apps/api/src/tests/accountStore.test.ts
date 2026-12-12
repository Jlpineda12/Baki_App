import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  listLeagueStandings,
  loginCloudAccount,
  normalizeHandle,
  registerCloudAccount,
  syncCloudAccount,
} from '../services/accountStore.js';

test('cloud account register, login across devices, PIN protection, and sync', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'baki-account-test-'));
  const prevStore = process.env.ACCOUNT_STORE_FILE;
  const prevSbUrl = process.env.SUPABASE_URL;
  const prevSbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.ACCOUNT_STORE_FILE = join(dir, 'accounts.json');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    assert.equal(normalizeHandle('  Sofia  '), '@sofia');
    assert.equal(normalizeHandle('@Luis123'), '@luis123');

    const reg = await registerCloudAccount({
      handle: '@sofia',
      playerName: 'Sofía',
      pin: '4829',
      account: { id: 'player-1', playerName: 'Sofía', handle: '@sofia', pin: '4829' },
      progress: { xp: 40, coins: 35, level: 'A2', onboarded: true },
      pet: { name: 'Arepita', species: 'arepa', bodyColor: '#FFBA49' },
      stats: { fullness: 90, energy: 85, happiness: 95, lastUpdated: 1000 },
    });
    assert.equal(reg.ok, true);
    if (reg.ok) {
      assert.equal('pin' in reg.data.account, false, 'PIN must never be stored in plain account_json');
      assert.equal(reg.data.progress.xp, 40);
    }

    // Wrong PIN cannot overwrite or register duplicate handle
    const dupWrongPin = await registerCloudAccount({
      handle: '@sofia',
      playerName: 'Sofía',
      pin: '1111',
      account: { id: 'player-evil', playerName: 'Sofía', handle: '@sofia' },
      progress: { xp: 0 },
      pet: { name: 'Fake' },
      stats: {},
    });
    assert.equal(dupWrongPin.ok, false);
    if (!dupWrongPin.ok) assert.equal(dupWrongPin.status, 409);

    // Wrong PIN rejected on login
    const badLogin = await loginCloudAccount({ identifier: 'Sofía', pin: '0000' });
    assert.equal(badLogin.ok, false);
    if (!badLogin.ok) assert.equal(badLogin.status, 401);

    // Second device logs in by playerName or @handle
    const goodLogin = await loginCloudAccount({ identifier: 'sofía', pin: '4829' });
    assert.equal(goodLogin.ok, true);
    if (goodLogin.ok) {
      assert.equal(goodLogin.data.progress.xp, 40);
      assert.equal(goodLogin.data.pet.name, 'Arepita');
    }

    // Sync new progress from phone
    const synced = await syncCloudAccount({
      handle: '@sofia',
      playerName: 'Sofía',
      pin: '4829',
      account: { id: 'player-1', playerName: 'Sofía', handle: '@sofia' },
      progress: { xp: 185, coins: 120, level: 'B1', onboarded: true },
      pet: { name: 'Arepita', species: 'arepa', bodyColor: '#FFBA49' },
      stats: { fullness: 100, energy: 92, happiness: 100, lastUpdated: 2000 },
    });
    assert.equal(synced.ok, true);

    // Laptop pulls latest progress
    const laptopLogin = await loginCloudAccount({ identifier: '@sofia', pin: '4829' });
    assert.equal(laptopLogin.ok, true);
    if (laptopLogin.ok) {
      assert.equal(laptopLogin.data.progress.xp, 185);
      assert.equal(laptopLogin.data.progress.level, 'B1');
    }

    // Real CEFR-grouped League Standings (A1+A2, B1+B2, C1+C2)
    await registerCloudAccount({
      handle: '@camila',
      playerName: 'Camila',
      pin: '1111',
      account: { id: 'player-2', playerName: 'Camila', handle: '@camila' },
      progress: { xp: 90, streak: 3, level: 'A1', weeklyXp: { '2026-W50': 75 }, onboarded: true },
      pet: { name: 'Empanada', bakiShape: 'empanada', bodyColor: '#FF7A3D' },
      stats: { fullness: 90, energy: 90, happiness: 90, lastUpdated: 2000 },
    });
    const standings = await listLeagueStandings('2026-W50');
    assert.equal(standings.bands['A1-A2'].length, 1);
    assert.equal(standings.bands['A1-A2'][0]?.handle, '@camila');
    assert.equal(standings.bands['A1-A2'][0]?.weekXp, 75);
    assert.equal(standings.bands['B1-B2'].length, 1);
    assert.equal(standings.bands['B1-B2'][0]?.handle, '@sofia');
    assert.equal(standings.bands['C1-C2'].length, 0);
  } finally {
    if (prevStore === undefined) delete process.env.ACCOUNT_STORE_FILE;
    else process.env.ACCOUNT_STORE_FILE = prevStore;
    if (prevSbUrl !== undefined) process.env.SUPABASE_URL = prevSbUrl;
    if (prevSbKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSbKey;
    await rm(dir, { recursive: true, force: true });
  }
});
