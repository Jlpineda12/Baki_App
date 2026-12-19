import http from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = resolve(import.meta.dirname, '../..');
const DIST = join(ROOT, 'apps/mobile/dist');
const OUT_DIR = join(ROOT, 'video-studio/public/gameplay');
const TMP_DIR = join(ROOT, 'video-studio/.tmp-rec');
const CHROME_EXEC =
  '/Users/luiispineda/Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function isoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function localDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildDemoState() {
  const today = localDateKey(0);
  const wk = isoWeekKey();
  const activityLog = {};
  for (let i = -5; i <= -1; i++) {
    activityLog[localDateKey(i)] = [
      { kind: 'daily', title: 'Cofre Diario', score: 100, xp: 30, at: Date.now() + i * 86400000 },
      { kind: 'speaking', title: 'Daily Speaking', score: 92, xp: 45, at: Date.now() + i * 86400000 },
    ];
  }
  activityLog[today] = [
    { kind: 'daily', title: 'Cofre Diario', score: 100, xp: 35, at: Date.now() - 1800000 },
  ];

  const account = {
    id: 'demo-sofia',
    playerName: 'Sofía',
    handle: '@sofia',
    pin: '1234',
    createdAt: Date.now() - 20 * 86400000,
    lastLoginAt: Date.now(),
    petSummary: { name: 'Arepita', species: 'arepa', bodyColor: '#F2A318' },
    statsSummary: { xp: 1480, level: 'B1', streak: 14, coins: 420 },
  };

  const progress = {
    xp: 2680,
    coins: 420,
    streak: 14,
    bestStreak: 14,
    lastActiveDate: today,
    activityLog,
    savedWordIds: ['pv-01', 'vb-01', 'sl-01'],
    dailyQuizDone: { [today]: [] },
    totalSpeakingSec: 1240,
    level: 'B1',
    onboarded: true,
    tutorialDone: true,
    stars: 24,
    streakShields: 2,
    weeklyXp: { [wk]: 340 },
    leagueTier: 2,
    leagueWeek: wk,
    units: {
      'b1-01': { done: ['vocab', 'grammar', 'functions', 'reading', 'listening', 'speaking', 'writing'], quizBest: 95, stars: 3 },
      'b1-02': { done: ['vocab', 'grammar', 'functions', 'reading', 'listening', 'speaking', 'writing'], quizBest: 90, stars: 3 },
      'b1-03': { done: ['vocab', 'grammar'], quizBest: 0, stars: 0 },
    },
    mistakes: [],
    claimedQuests: {},
    mistakesClearedLog: {},
    dailyCompleted: {},
  };

  const pet = {
    name: 'Arepita',
    species: 'arepa',
    bakiShape: 'chocoramo',
    bodyColor: '#6D4AFF',
    eyeStyle: 'happy',
    accessory: 'none',
    catchphrase: 'Let’s crush it!',
  };

  const stats = { fullness: 94, energy: 92, happiness: 98, lastUpdated: Date.now() };
  return { account, progress, pet, stats, wk };
}

function startDemoServer(wk) {
  const mockStandings = {
    ok: true,
    weekKey: wk,
    totalPlayers: 12,
    bands: {
      'A1-A2': [
        { handle: '@camila', playerName: 'Camila', level: 'A2', band: 'A1-A2', weekXp: 290, totalXp: 640, streak: 9, bakiShape: 'dona', bodyColor: '#EE428A' },
        { handle: '@santiago', playerName: 'Santiago', level: 'A2', band: 'A1-A2', weekXp: 245, totalXp: 510, streak: 7, bakiShape: 'chocoramo', bodyColor: '#6D4AFF' },
        { handle: '@luciana', playerName: 'Luciana', level: 'A1', band: 'A1-A2', weekXp: 190, totalXp: 320, streak: 5, bakiShape: 'arepa', bodyColor: '#F25C19' },
        { handle: '@tomas', playerName: 'Tomás', level: 'A1', band: 'A1-A2', weekXp: 140, totalXp: 210, streak: 4, bakiShape: 'tinto', bodyColor: '#523222' },
      ],
      'B1-B2': [
        { handle: '@sofia', playerName: 'Sofía', level: 'B1', band: 'B1-B2', weekXp: 340, totalXp: 1480, streak: 14, bakiShape: 'empanada', bodyColor: '#F2A318' },
        { handle: '@mateo', playerName: 'Mateo', level: 'B1', band: 'B1-B2', weekXp: 315, totalXp: 1290, streak: 11, bakiShape: 'tinto', bodyColor: '#6D4AFF' },
        { handle: '@valeria', playerName: 'Valeria', level: 'B2', band: 'B1-B2', weekXp: 280, totalXp: 1620, streak: 10, bakiShape: 'chocoramo', bodyColor: '#22B07D' },
        { handle: '@sebastian', playerName: 'Sebastián', level: 'B2', band: 'B1-B2', weekXp: 230, totalXp: 1150, streak: 8, bakiShape: 'arepa', bodyColor: '#F25C19' },
        { handle: '@mariana', playerName: 'Mariana', level: 'B1', band: 'B1-B2', weekXp: 195, totalXp: 890, streak: 6, bakiShape: 'dona', bodyColor: '#EE428A' },
      ],
      'C1-C2': [
        { handle: '@andres', playerName: 'Andrés', level: 'C1', band: 'C1-C2', weekXp: 410, totalXp: 2450, streak: 21, bakiShape: 'croissant', bodyColor: '#6D4AFF' },
        { handle: '@isabella', playerName: 'Isabella', level: 'C2', band: 'C1-C2', weekXp: 365, totalXp: 2890, streak: 18, bakiShape: 'cupcake', bodyColor: '#EE428A' },
      ],
    },
  };

  const mockDuelLobby = {
    ok: true,
    me: { handle: '@sofia', playerName: 'Sofía', level: 'B1', xp: 1480, bakiShape: 'empanada', bodyColor: '#F2A318' },
    peers: [
      { handle: '@mateo', playerName: 'Mateo', level: 'B1', xp: 1290, bakiShape: 'tinto', bodyColor: '#6D4AFF' },
      { handle: '@mariana', playerName: 'Mariana', level: 'B1', xp: 890, bakiShape: 'dona', bodyColor: '#EE428A' },
      { handle: '@samuel', playerName: 'Samuel', level: 'B1', xp: 1040, bakiShape: 'arepa', bodyColor: '#22B07D' },
      { handle: '@daniela', playerName: 'Daniela', level: 'B1', xp: 980, bakiShape: 'chocoramo', bodyColor: '#FF7A3D' },
    ],
    duels: [
      {
        id: 'duel-demo-1',
        code: 'BK7M4Q',
        level: 'B1',
        seed: 'demo-seed-1',
        status: 'completed',
        challenger_handle: '@sofia',
        opponent_handle: '@mateo',
        challenger_json: { handle: '@sofia', playerName: 'Sofía', level: 'B1', xp: 1480, bakiShape: 'empanada', bodyColor: '#F2A318' },
        opponent_json: { handle: '@mateo', playerName: 'Mateo', level: 'B1', xp: 1290, bakiShape: 'tinto', bodyColor: '#6D4AFF' },
        challenger_score: 645,
        opponent_score: 580,
        challenger_rounds: null,
        opponent_rounds: null,
        winner_handle: '@sofia',
        created_at: new Date(Date.now() - 3600000).toISOString(),
        updated_at: new Date(Date.now() - 3500000).toISOString(),
      },
    ],
  };

  return new Promise((resolveServer) => {
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (url.pathname === '/api/school/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ required: false, schoolName: 'Colegio Baki' }));
        return;
      }
      if (url.pathname === '/api/coach/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ aiEnabled: true, provider: 'gemini' }));
        return;
      }
      if (url.pathname === '/api/speech/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ sttEnabled: true, provider: 'azure', pronunciation: 'precise', streaming: true }));
        return;
      }
      if (url.pathname === '/api/league/standings') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(mockStandings));
        return;
      }
      if (url.pathname === '/api/duels/lobby') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(mockDuelLobby));
        return;
      }
      if (url.pathname === '/api/duels/leaderboard') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            ok: true,
            level: 'B1',
            entries: [
              { handle: '@sofia', playerName: 'Sofía', level: 'B1', duelPoints: 180, wins: 6, ties: 0, losses: 1, bakiShape: 'empanada', bodyColor: '#F2A318' },
              { handle: '@mateo', playerName: 'Mateo', level: 'B1', duelPoints: 150, wins: 5, ties: 0, losses: 2, bakiShape: 'tinto', bodyColor: '#6D4AFF' },
              { handle: '@valeria', playerName: 'Valeria', level: 'B1', duelPoints: 120, wins: 4, ties: 0, losses: 1, bakiShape: 'chocoramo', bodyColor: '#22B07D' },
              { handle: '@mariana', playerName: 'Mariana', level: 'B1', duelPoints: 90, wins: 3, ties: 0, losses: 2, bakiShape: 'dona', bodyColor: '#EE428A' },
            ],
          })
        );
        return;
      }
      if (url.pathname === '/api/duels/pending') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, invites: [], recentCompleted: [] }));
        return;
      }
      if (url.pathname.startsWith('/api/accounts/')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, code: 'demo_local' }));
        return;
      }

      let filePath = join(DIST, url.pathname === '/' ? 'index.html' : url.pathname);
      try {
        const buf = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(buf);
      } catch {
        const html = await readFile(join(DIST, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function seedContext(context, demo) {
  await context.addInitScript((state) => {
    const P = 'lingopulse:v1:';
    localStorage.setItem(P + 'baki_school_access_v1', JSON.stringify({ unlocked: true, schoolName: 'Colegio Baki', appKey: 'demo', unlockedAt: new Date().toISOString() }));
    localStorage.setItem(P + 'ai_consent_v1', JSON.stringify({ granted: true }));
    localStorage.setItem(P + 'active_account_v1', JSON.stringify({ id: state.account.id }));
    localStorage.setItem(P + 'accounts_v1', JSON.stringify({ list: [state.account] }));
    localStorage.setItem(P + `user:${state.account.id}:progress`, JSON.stringify(state.progress));
    localStorage.setItem(P + `user:${state.account.id}:pet`, JSON.stringify(state.pet));
    localStorage.setItem(P + `user:${state.account.id}:petStats`, JSON.stringify(state.stats));
    // Silencia audio web para grabacion limpia
    window.speechSynthesis && (window.speechSynthesis.speak = () => {});
  }, demo);
}

async function waitForAppReady(page) {
  await page.waitForFunction(
    () => document.body.innerText.includes('Retos extra') || document.body.innerText.includes('Palabra del día'),
    { timeout: 25000 }
  );
  await page.waitForTimeout(900);
}

async function smoothScroll(page, deltaY, durationMs = 1350) {
  await page.evaluate(
    async ({ total, duration }) => {
      const candidates = Array.from(document.querySelectorAll('div')).filter((el) => {
        const s = getComputedStyle(el);
        return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 40;
      });
      candidates.sort((a, b) => b.clientWidth - a.clientWidth);
      const target = candidates[0] || document.scrollingElement;
      if (!target) return;
      const startTop = target.scrollTop;
      const startTime = performance.now();
      const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      await new Promise((resolve) => {
        function tick(now) {
          const t = Math.min(1, (now - startTime) / duration);
          target.scrollTop = startTop + total * easeInOutCubic(t);
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        }
        requestAnimationFrame(tick);
      });
    },
    { total: deltaY, duration: durationMs }
  );
}

async function clickByText(page, text, exact = false) {
  const loc = page.getByText(text, { exact }).first();
  if (await loc.isVisible().catch(() => false)) {
    await loc.click({ force: true });
    return true;
  }
  return false;
}

function transcodeClip(webmPath, outMp4Path, trimStartSec = 2.6) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(trimStartSec),
      '-i',
      webmPath,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '16',
      '-preset',
      'medium',
      '-r',
      '60',
      '-an',
      '-movflags',
      '+faststart',
      outMp4Path,
    ],
    { stdio: 'pipe' }
  );
}

async function recordClip(browser, { name, viewport, deviceScaleFactor = 1, demo, url, script }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor,
    recordVideo: {
      dir: TMP_DIR,
      size: { width: viewport.width * deviceScaleFactor, height: viewport.height * deviceScaleFactor },
    },
  });
  await seedContext(context, demo);
  const page = await context.newPage();
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'networkidle' });
  await waitForAppReady(page);
  const readySec = Math.max(0.5, (Date.now() - t0) / 1000 - 0.1);
  await script(page);
  const video = page.video();
  await context.close();
  const rawPath = await video.path();
  const outPath = join(OUT_DIR, `${name}.mp4`);
  transcodeClip(rawPath, outPath, readySec);
  const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', outPath], { encoding: 'utf8' }).trim();
  console.log(`[recorded] ${name}.mp4 (${viewport.width * deviceScaleFactor}x${viewport.height * deviceScaleFactor}, ${dur}s)`);
}

async function clickRoleButtonContaining(page, text) {
  const loc = page.locator('[role="button"], button').filter({ hasText: text }).first();
  if (await loc.isVisible().catch(() => false)) {
    await loc.click({ force: true });
    return true;
  }
  return false;
}

/** Hace clic en una ficha real del quiz Kahoot (evitando el botón cerrar/comprobar). */
async function clickFirstQuizOption(page) {
  return page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('[role="button"], button'));
    for (const b of btns) {
      const r = b.getBoundingClientRect();
      if (r.width >= 220 && r.height >= 54 && r.top > 180 && r.bottom < window.innerHeight - 95) {
        const txt = (b.textContent || '').trim();
        if (txt && !/comprobar|continuar|volver|cerrar|escuchar|lento/i.test(txt)) {
          b.click();
          return true;
        }
      }
    }
    return false;
  });
}

async function main() {
  await rm(TMP_DIR, { recursive: true, force: true });
  await mkdir(TMP_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const demo = buildDemoState();
  const { server, url } = await startDemoServer(demo.wk);
  const browser = await chromium.launch({ executablePath: CHROME_EXEC, headless: true });

  const ONLY = process.argv[2] || '';
  try {
    // 1. DESKTOP OVERVIEW + LIVE FOCUS QUIZ (1920x1080): Hoy -> Spanglish Focus -> Clic real en respuesta -> Siguiente -> Islas
    if (!ONLY || ONLY === 'overview') await recordClip(browser, {
      name: 'desktop-overview-1080p',
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      demo,
      url,
      script: async (page) => {
        await page.waitForTimeout(550);
        await smoothScroll(page, 260, 750);
        await page.waitForTimeout(250);
        await clickByText(page, 'Spanglish', false);
        await page.waitForTimeout(950);
        // Clic real en una ficha Kahoot para mostrar animación + banner inferior de retroalimentación
        await clickFirstQuizOption(page);
        await page.waitForTimeout(1350);
        await clickByText(page, 'Continuar', false);
        await page.waitForTimeout(850);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(350);
        await clickByText(page, 'Islas', true);
        await page.waitForTimeout(750);
        await smoothScroll(page, 460, 1250);
        await page.waitForTimeout(700);
      },
    });

    // 2. DESKTOP FEATURES (1920x1080): Cofre Diario (oración interactiva) -> Quiz 4x Kahoot (clic real!) -> Voice Arena nuevo
    if (!ONLY || ONLY === 'features') await recordClip(browser, {
      name: 'desktop-features-1080p',
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      demo,
      url,
      script: async (page) => {
        await clickByText(page, 'Cofre', false);
        await page.waitForTimeout(750);
        await clickByText(page, 'Ver clave en contexto', false);
        await page.waitForTimeout(750);
        await clickByText(page, 'Siguiente: quiz', false);
        await page.waitForTimeout(900);
        // Clic real en una de las 4 fichas Kahoot
        await clickFirstQuizOption(page);
        await page.waitForTimeout(1350);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(350);
        await clickByText(page, 'Hoy', true);
        await page.waitForTimeout(450);
        await clickByText(page, 'Voice Arena', false);
        await page.waitForTimeout(750);
        await clickByText(page, '4', true);
        await page.waitForTimeout(1100);
        await clickByText(page, 'Prefiero escribir', false);
        await page.waitForTimeout(1150);
      },
    });

    // 3. DESKTOP COMPETE + BAKI (1920x1080): Liga B1+B2 -> cambia a A1+A2 -> Baki (Arepita) interactivo!
    if (!ONLY || ONLY === 'compete') await recordClip(browser, {
      name: 'desktop-compete-1080p',
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      demo,
      url,
      script: async (page) => {
        await page.waitForTimeout(300);
        await clickByText(page, 'Liga B1+B2', false);
        await page.waitForTimeout(1050);
        await clickByText(page, 'A1 + A2', true);
        await page.waitForTimeout(850);
        await clickByText(page, 'B1 + B2', true);
        await page.waitForTimeout(750);
        await clickByText(page, 'Volver', false);
        await page.waitForTimeout(350);
        await clickByText(page, 'Arepita', true);
        await page.waitForTimeout(900);
        await clickByText(page, 'Estilo', false);
        await page.waitForTimeout(950);
        await smoothScroll(page, 240, 950);
        await page.waitForTimeout(950);
      },
    });

    // 4. MOBILE TOUR FULL-BLEED (430x932 @ 1x — llena el 100% exacto del marco del celular sin bordes grises!)
    if (!ONLY || ONLY === 'mobile') await recordClip(browser, {
      name: 'mobile-tour',
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 1,
      demo,
      url,
      script: async (page) => {
        await page.waitForTimeout(700);
        await smoothScroll(page, 280, 850);
        await page.waitForTimeout(300);
        await clickByText(page, 'Spanglish', false);
        await page.waitForTimeout(950);
        await clickFirstQuizOption(page);
        await page.waitForTimeout(1350);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(350);
        await clickByText(page, 'Islas', true);
        await page.waitForTimeout(850);
        await smoothScroll(page, 320, 1000);
        await page.waitForTimeout(600);
        await clickByText(page, 'Arepita', true);
        await page.waitForTimeout(1050);
      },
    });
  } finally {
    await browser.close();
    server.close();
    await rm(TMP_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
