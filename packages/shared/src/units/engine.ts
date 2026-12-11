import type { PracticeLevel } from '../practice/types.js';
import { REQUIRED_BEFORE_QUIZ, type Unit, type UnitProgress, type UnitQuestion, type UnitStep } from './types.js';

/* ------------------------------------------------------------------ */
/* Listening: la dificultad cambia de verdad con el nivel               */
/* ------------------------------------------------------------------ */

export interface ListeningProfile {
  /** Velocidad base de la voz (1 = normal del sistema). */
  rate: number;
  /** Velocidad del botón "lento". */
  slowRate: number;
  /** Escuchas permitidas antes de responder (null = sin límite). */
  maxPlays: number | null;
  /** Cuándo se puede ver la transcripción. */
  transcript: 'always' | 'after_first_play' | 'after_answers';
  /** Pausa entre intervenciones (ms): frases separadas en A1, habla seguida en C1+. */
  gapMs: number;
  /** Se alternan acentos US/UK entre hablantes (B2+). */
  mixAccents: boolean;
  /** Se puede pedir la versión lenta. */
  allowSlow: boolean;
  labelEs: string;
}

export const LISTENING_PROFILES: Record<PracticeLevel, ListeningProfile> = {
  A1: { rate: 0.72, slowRate: 0.58, maxPlays: null, transcript: 'always', gapMs: 900, mixAccents: false, allowSlow: true, labelEs: 'Lento y claro · escuchas ilimitadas · transcripción disponible' },
  A2: { rate: 0.82, slowRate: 0.66, maxPlays: null, transcript: 'after_first_play', gapMs: 650, mixAccents: false, allowSlow: true, labelEs: 'Pausado · transcripción después de la primera escucha' },
  B1: { rate: 0.92, slowRate: 0.74, maxPlays: 3, transcript: 'after_answers', gapMs: 400, mixAccents: false, allowSlow: true, labelEs: 'Ritmo natural · 3 escuchas · transcripción al responder' },
  B2: { rate: 1.0, slowRate: 0.82, maxPlays: 2, transcript: 'after_answers', gapMs: 250, mixAccents: true, allowSlow: false, labelEs: 'Velocidad real · 2 escuchas · acentos US y UK' },
  C1: { rate: 1.06, slowRate: 0.9, maxPlays: 2, transcript: 'after_answers', gapMs: 120, mixAccents: true, allowSlow: false, labelEs: 'Rápido y continuo · 2 escuchas · varios acentos' },
  C2: { rate: 1.14, slowRate: 0.95, maxPlays: 1, transcript: 'after_answers', gapMs: 60, mixAccents: true, allowSlow: false, labelEs: 'Nativo rápido · 1 escucha · sin ayudas' },
};

/* ------------------------------------------------------------------ */
/* Quiz final de la isla                                                */
/* ------------------------------------------------------------------ */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Mezcla estable: la misma semilla da el mismo orden (y cambia entre intentos). */
export function seededShuffle<T>(items: T[], seed: string): T[] {
  return items
    .map((it, i) => ({ it, k: hash(`${seed}:${i}:${JSON.stringify(it).length}`) }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.it);
}

/** Pone la respuesta en una posición mezclada y devuelve la pregunta lista (garantiza opciones únicas). */
function mc(q: string, correct: string, wrong: string[], seed: string, why?: string): UnitQuestion {
  const uniqueWrong: string[] = [];
  const seen = new Set<string>([correct]);
  for (const w of wrong) {
    if (w && !seen.has(w)) {
      seen.add(w);
      uniqueWrong.push(w);
      if (uniqueWrong.length >= 3) break;
    }
  }
  const opts = seededShuffle([correct, ...uniqueWrong], seed);
  return { q, opts, a: opts.indexOf(correct), why };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Formas irregulares frecuentes (pasado y participio) para encontrar el término conjugado. */
const IRREGULAR: Record<string, string[]> = {
  be: ['was', 'were', 'been', 'is', 'are', 'am'], become: ['became'], begin: ['began', 'begun'], break: ['broke', 'broken'],
  bring: ['brought'], build: ['built'], buy: ['bought'], catch: ['caught'], choose: ['chose', 'chosen'], come: ['came'],
  cost: ['cost'], cut: ['cut'], deal: ['dealt'], do: ['did', 'done', 'does'], draw: ['drew', 'drawn'], drink: ['drank', 'drunk'],
  drive: ['drove', 'driven'], eat: ['ate', 'eaten'], fall: ['fell', 'fallen'], feel: ['felt'], fight: ['fought'], find: ['found'],
  fly: ['flew', 'flown'], forget: ['forgot', 'forgotten'], get: ['got', 'gotten'], give: ['gave', 'given'], go: ['went', 'gone'],
  grow: ['grew', 'grown'], have: ['had', 'has'], hear: ['heard'], hide: ['hid', 'hidden'], hold: ['held'], hurt: ['hurt'],
  keep: ['kept'], know: ['knew', 'known'], lead: ['led'], leave: ['left'], lend: ['lent'], let: ['let'], lie: ['lay', 'lain'],
  lose: ['lost'], make: ['made'], mean: ['meant'], meet: ['met'], pay: ['paid'], put: ['put'], quit: ['quit'], read: ['read'],
  ride: ['rode', 'ridden'], ring: ['rang', 'rung'], rise: ['rose', 'risen'], run: ['ran'], say: ['said'], see: ['saw', 'seen'],
  seek: ['sought'], sell: ['sold'], send: ['sent'], set: ['set'], shake: ['shook', 'shaken'], shut: ['shut'], sing: ['sang', 'sung'],
  sit: ['sat'], sleep: ['slept'], speak: ['spoke', 'spoken'], spend: ['spent'], stand: ['stood'], steal: ['stole', 'stolen'],
  stick: ['stuck'], strike: ['struck'], swim: ['swam', 'swum'], take: ['took', 'taken'], teach: ['taught'], tear: ['tore', 'torn'],
  tell: ['told'], think: ['thought'], throw: ['threw', 'thrown'], understand: ['understood'], wake: ['woke', 'woken'],
  wear: ['wore', 'worn'], win: ['won'], write: ['wrote', 'written'], undertake: ['undertook', 'undertaken'],
  overcome: ['overcame'], withdraw: ['withdrew', 'withdrawn'], forgive: ['forgave', 'forgiven'], mislead: ['misled'],
  bear: ['bore', 'borne'], weave: ['wove', 'woven'], shed: ['shed'], spread: ['spread'], upset: ['upset'], bet: ['bet'],
};

/** Variantes conjugadas de una palabra (works, worked, working, studied, stopped, irregulares…). */
function wordForms(word: string): string[] {
  const w = word.toLowerCase();
  const forms = new Set<string>([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`]);
  if (/[^aeiou]y$/.test(w)) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
  }
  if (/e$/.test(w)) forms.add(`${w.slice(0, -1)}ing`);
  if (/[aeiou][bdgklmnprt]$/.test(w)) {
    forms.add(`${w}${w.slice(-1)}ed`);
    forms.add(`${w}${w.slice(-1)}ing`);
  }
  for (const f of IRREGULAR[w] ?? []) forms.add(f);
  return [...forms];
}

/**
 * Busca el término dentro del ejemplo, aceptando la primera palabra conjugada
 * ("take photos" → "took photos", "apply for" → "applied for") y plurales al final.
 * Devuelve el texto tal como aparece en el ejemplo.
 */
export function findTerm(example: string, term: string): string | null {
  const exact = new RegExp(`\\b${escapeRe(term)}\\b`, 'i');
  const hit = example.match(exact);
  if (hit) return hit[0];
  const words = term.trim().split(/\s+/);
  const first = words[0]!.replace(/[^a-zA-Z'-]/g, '');
  if (!first) return null;
  // "someone / something / one's" del término aceptan cualquier palabra ("stand someone up" → "stood me up").
  const PLACEHOLDER = /^(someone|somebody|something|sb|sth|one's|your)$/i;
  const rest = words.slice(1).map((w) => (PLACEHOLDER.test(w) ? '\\S+' : escapeRe(w)));
  const head = `(?:${wordForms(first).map(escapeRe).join('|')})`;
  if (!rest.length) {
    const m = example.match(new RegExp(`\\b${head}\\b`, 'i'));
    return m ? m[0] : null;
  }
  // Primero la frase seguida; si no, se permite un objeto en medio (phrasal verbs separables:
  // "pick me up", "asked her out", "take the internet for granted").
  for (const gap of ['\\s+', '(?:\\s+\\S+){1,3}?\\s+']) {
    const m = example.match(new RegExp(`\\b${head}${gap}${rest.join('\\s+')}(?:s|es)?\\b`, 'i'));
    if (m) return m[0];
  }
  return null;
}

/** Frase de ejemplo con el término en hueco ("___"), o null si el ejemplo no lo contiene. */
export function blankTerm(example: string, term: string): string | null {
  const found = findTerm(example, term);
  return found ? example.replace(found, '___') : null;
}

const SPANISH_SUPPORT: PracticeLevel[] = ['A1', 'A2'];

/**
 * Banco ampliado y variado de preguntas de la isla (6 formatos distintos: significado,
 * hueco en contexto, traducción inversa, uso en oración real, situaciones comunicativas
 * en doble dirección y gramática). Así practicar nunca se vuelve repetitivo.
 */
export function unitQuestionBank(unit: Unit): UnitQuestion[] {
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const vocab = unit.vocab;
  const bank: UnitQuestion[] = [];

  vocab.forEach((v, i) => {
    const others = vocab.filter((o) => o.term !== v.term);
    const pick = (f: (o: (typeof vocab)[number]) => string, salt = '') =>
      seededShuffle(others, `${unit.id}-${v.term}-${i}-${salt}`)
        .map(f)
        .filter((x, j, arr) => Boolean(x) && arr.indexOf(x) === j);

    // 1) Significado / Definición
    if (spanish) {
      bank.push(mc(`¿Qué significa "${v.term}"?`, v.es, pick((o) => o.es, 'm'), `${unit.id}-m-${i}`, `${v.term} = ${v.es}. ${v.ex}`));
    } else {
      bank.push(mc(`Which word matches this definition? "${v.def}"`, v.term, pick((o) => o.term, 'd'), `${unit.id}-d-${i}`, v.ex));
    }

    // 2) Hueco en contexto real
    const used = findTerm(v.ex, v.term);
    if (used) {
      const gap = v.ex.replace(used, '___');
      const answer = used === used.toLowerCase() || /^[A-Z]/.test(v.term) ? used : used.toLowerCase();
      bank.push(
        mc(
          spanish ? `Completa: ${gap}` : `Complete: ${gap}`,
          answer,
          pick((o) => o.term, 'g'),
          `${unit.id}-g-${i}`,
          spanish ? `${v.term} = ${v.es}` : v.def
        )
      );

      // 3) Uso en contexto: entender la palabra dentro de una oración real
      bank.push(
        mc(
          spanish ? `En “${v.ex}”, ¿qué quiere decir "${used}"?` : `In “${v.ex}”, what does "${used}" mean?`,
          spanish ? v.es : v.def,
          pick((o) => (spanish ? o.es : o.def), 'ctx'),
          `${unit.id}-ctx-${i}`,
          `${v.term} (${v.pos}): ${spanish ? v.es : v.def}`
        )
      );
    }

    // 4) Recuerdo inverso (español → inglés en A1-A2) o frase natural que usa el término (en todos los niveles)
    if (spanish) {
      bank.push(mc(`¿Cómo se dice "${v.es}" en inglés?`, v.term, pick((o) => o.term, 'r'), `${unit.id}-r-${i}`, v.ex));
    }
    const otherExamples = pick((o) => o.ex, 'use').filter((ex) => !findTerm(ex, v.term));
    if (otherExamples.length >= 2) {
      bank.push(
        mc(
          spanish ? `¿Qué frase usa correctamente "${v.term}"?` : `Which sentence uses "${v.term}" naturally?`,
          v.ex,
          otherExamples,
          `${unit.id}-use-${i}`,
          spanish ? `${v.term} = ${v.es}` : v.def
        )
      );
    }
  });

  // 5) Todas las funciones comunicativas y expresiones clave en doble dirección
  const allPhrases = (unit.lessons ?? []).flatMap((x) => x.phrases);
  (unit.lessons ?? []).forEach((l, li) => {
    l.practice.forEach((q) => bank.push({ ...q, q: `${spanish ? 'Función' : 'Function'} · ${q.q}` }));
    l.phrases.forEach((ph, pi) => {
      const others = seededShuffle(
        allPhrases.filter((o) => o.en !== ph.en && o.es !== ph.es),
        `${unit.id}-ph-${li}-${pi}`
      );
      if (others.length >= 2) {
        bank.push(
          mc(
            spanish ? `Situación · ¿Qué significa "${ph.en}"?` : `Expression · What does "${ph.en}" convey?`,
            ph.es,
            others.map((o) => o.es),
            `${unit.id}-phq-a-${li}-${pi}`,
            ph.note
          )
        );
        bank.push(
          mc(
            spanish ? `Situación · ¿Cómo dirías "${ph.es}" en inglés?` : `Expression · Which phrase naturally means "${ph.es}"?`,
            ph.en,
            others.map((o) => o.en),
            `${unit.id}-phq-b-${li}-${pi}`,
            ph.note
          )
        );
      }
    });
  });

  // 6) Gramática (con opciones mezcladas) + preguntas extra de la isla
  unit.grammar.practice.forEach((g, i) => {
    const lead = g.q.includes('___') ? (spanish ? 'Completa: ' : 'Complete: ') : '';
    bank.push(mc(`${spanish ? 'Gramática' : 'Grammar'} · ${lead}${g.q}`, g.a, g.opts, `${unit.id}-gr-${i}`, g.why));
  });

  bank.push(...(unit.extraQuiz ?? []));
  return bank;
}

/**
 * Repaso variado de vocabulario (6 preguntas mezclando significado, huecos en contexto,
 * traducción inversa y uso en frase real), diferente en cada intento.
 */
export function buildVocabPractice(unit: Unit, attempt = 0, size = 6): UnitQuestion[] {
  const seed = `${unit.id}-vocab-${attempt}`;
  const bank = unitQuestionBank(unit);
  const meaning = bank.filter((q) => /^(¿Qué significa|Which word matches)/.test(q.q));
  const cloze = bank.filter((q) => /^(Completa:|Complete:)/.test(q.q));
  const context = bank.filter((q) => /^(En “|In “)/.test(q.q));
  const recall = bank.filter((q) => /^(¿Cómo se dice|¿Qué frase usa|Which sentence uses)/.test(q.q));

  const picked: UnitQuestion[] = [];
  const seen = new Set<string>();
  const addFrom = (pool: UnitQuestion[], count: number, salt: string) => {
    for (const q of seededShuffle(pool, `${seed}-${salt}`)) {
      if (picked.length >= size || count <= 0) break;
      if (seen.has(q.q)) continue;
      seen.add(q.q);
      picked.push(q);
      count--;
    }
  };

  addFrom(cloze, 2, 'c');
  addFrom(meaning, 2, 'm');
  addFrom(recall, 1, 'r');
  addFrom(context, 1, 'ctx');
  addFrom([...cloze, ...meaning, ...recall, ...context], size - picked.length, 'fill');
  return seededShuffle(picked, `${seed}-out`).slice(0, size);
}

/**
 * Práctica variada de gramática (mezcla ejercicios y opciones en cada intento, hasta 6).
 */
export function buildGrammarPractice(unit: Unit, attempt = 0, size = 6): UnitQuestion[] {
  const seed = `${unit.id}-grammar-${attempt}`;
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const items = unit.grammar.practice.map((g, i) => {
    const lead = g.q.includes('___') ? (spanish ? 'Completa: ' : 'Complete: ') : '';
    return mc(`${lead}${g.q}`, g.a, g.opts, `${seed}-${i}`, g.why);
  });
  return seededShuffle(items, seed).slice(0, Math.min(size, items.length));
}

/**
 * Práctica ampliada de una situación comunicativa: une las preguntas de la lección
 * con retos dinámicos sobre sus expresiones clave.
 */
export function buildLessonPractice(unit: Unit, lessonIndex: number, attempt = 0): UnitQuestion[] {
  const lessons = unit.lessons ?? [];
  const lesson = lessons[lessonIndex];
  if (!lesson) return [];
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const seed = `${unit.id}-lesson-${lessonIndex}-${attempt}`;
  const allPhrases = lessons.flatMap((l) => l.phrases);

  const dynamic: UnitQuestion[] = [];
  lesson.phrases.forEach((ph, pi) => {
    const others = seededShuffle(
      allPhrases.filter((o) => o.en !== ph.en && o.es !== ph.es),
      `${seed}-p-${pi}`
    );
    if (others.length >= 2) {
      dynamic.push(
        mc(
          spanish ? `¿Qué expresión usarías para decir "${ph.es}"?` : `Which expression naturally means "${ph.es}"?`,
          ph.en,
          others.map((o) => o.en),
          `${seed}-dyn-${pi}`,
          ph.note
        )
      );
    }
  });

  const extra = seededShuffle(dynamic, `${seed}-pick`).slice(0, 2);
  return seededShuffle([...lesson.practice, ...extra], `${seed}-mix`);
}

/**
 * Quiz final equilibrado: 10 preguntas variadas entre gramática, huecos en contexto,
 * situaciones comunicativas, vocabulario y uso en oración, distinto en cada intento.
 */
export function buildUnitQuiz(unit: Unit, attempt = 0, size = 10): UnitQuestion[] {
  const seed = `${unit.id}-quiz-${attempt}`;
  const bank = unitQuestionBank(unit);
  const grammar = bank.filter((q) => /^(Gramática|Grammar) ·/.test(q.q));
  const situations = bank.filter((q) => /^(Función|Function|Situación|Expression) ·/.test(q.q));
  const cloze = bank.filter((q) => /^(Completa:|Complete:)/.test(q.q));
  const other = bank.filter((q) => !grammar.includes(q) && !situations.includes(q) && !cloze.includes(q));

  const picked: UnitQuestion[] = [];
  const seen = new Set<string>();
  const addFrom = (pool: UnitQuestion[], count: number, salt: string) => {
    for (const q of seededShuffle(pool, `${seed}-${salt}`)) {
      if (picked.length >= size || count <= 0) break;
      if (seen.has(q.q)) continue;
      seen.add(q.q);
      picked.push(q);
      count--;
    }
  };

  // Rota el bloque de gramática según el intento para no repetir siempre las mismas 4
  const freshGrammar = grammar.length > 4 && attempt % 2 === 0 ? grammar.slice(4) : grammar;
  addFrom(freshGrammar.length >= 3 ? freshGrammar : grammar, 3, 'gr');
  addFrom(cloze, 2, 'cl');
  addFrom(situations, 2, 'sit');
  addFrom(other, size - picked.length, 'voc');
  addFrom(bank, size - picked.length, 'fill');

  return seededShuffle(picked, `${seed}-all`).slice(0, size);
}

export const QUIZ_PASS = 70;

/** Estrellas de la isla: 1 = quiz aprobado, 2 = quiz ≥ 90, 3 = además speaking y writing. */
export function unitStars(progress: UnitProgress | undefined): number {
  if (!progress?.bestQuiz || progress.bestQuiz < QUIZ_PASS) return 0;
  let stars = 1;
  if (progress.bestQuiz >= 90) stars++;
  if (progress.done.includes('speaking') && progress.done.includes('writing')) stars++;
  return stars;
}

export function isStepUnlocked(step: UnitStep, progress: UnitProgress | undefined): boolean {
  const done = progress?.done ?? [];
  if (step === 'vocab') return true;
  if (step === 'quiz') return REQUIRED_BEFORE_QUIZ.every((s) => done.includes(s));
  // Cada paso se abre al terminar el anterior (writing también tras el listening).
  const order: UnitStep[] = ['vocab', 'grammar', 'functions', 'reading', 'listening', 'speaking', 'writing'];
  const prev = order[order.indexOf(step) - 1];
  return !prev || done.includes(prev) || (step === 'writing' && done.includes('listening'));
}

/** Clave de fecha local (AAAA-MM-DD) de un instante. */
function dayKeyOf(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export type UnitLockReason = 'open' | 'previous_not_done' | 'tomorrow';

/**
 * Una isla por día: la isla n se abre cuando la anterior del mismo nivel está conquistada
 * (≥ 1 estrella) Y se conquistó un día anterior a hoy. Así el estudiante no hace 20 temas
 * de golpe: cada tema nuevo llega al día siguiente.
 */
export function unitLockState(
  units: Unit[],
  unitId: string,
  all: Record<string, UnitProgress | undefined>,
  todayKey: string = dayKeyOf(Date.now())
): UnitLockReason {
  const idx = units.findIndex((u) => u.id === unitId);
  if (idx <= 0) return 'open';
  // Si ya se empezó (o terminó) esta isla, sigue abierta aunque se haya cambiado la regla.
  if ((all[unitId]?.done.length ?? 0) > 0) return 'open';
  const prev = all[units[idx - 1]!.id];
  if (unitStars(prev) === 0) return 'previous_not_done';
  if (prev?.completedAt && dayKeyOf(prev.completedAt) >= todayKey) return 'tomorrow';
  return 'open';
}

export function isUnitUnlocked(
  units: Unit[],
  unitId: string,
  all: Record<string, UnitProgress | undefined>,
  todayKey?: string
): boolean {
  return unitLockState(units, unitId, all, todayKey) === 'open';
}
