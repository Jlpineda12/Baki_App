import type { PracticeLevel } from '../practice/types.js';
import { uiLanguageFor } from '../practice/language.js';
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

/** Clave estable de una pregunta, para recordar cuáles ya vio cada estudiante. */
export function questionKey(q: Pick<UnitQuestion, 'q' | 'opts'>): string {
  return `${hash(`${q.q}|${[...q.opts].sort().join('|')}`).toString(36)}`;
}

/**
 * Vuelve a mezclar las opciones de una pregunta de opción múltiple con otra semilla (p. ej. el
 * intento), así la respuesta correcta no queda siempre en la misma posición. Los bloques y los
 * pares no se tocan.
 */
export function shuffleChoices(q: UnitQuestion, seed: string): UnitQuestion {
  if ((q.kind && q.kind !== 'mc') || q.opts.length < 2) return q;
  const correct = q.opts[q.a];
  if (correct === undefined) return q;
  const opts = seededShuffle(q.opts, `${seed}|${q.q}`);
  return { ...q, opts, a: opts.indexOf(correct) };
}

/** Ordena un grupo poniendo primero las preguntas que el estudiante aún no ha visto. */
function unseenFirst(pool: UnitQuestion[], seen?: ReadonlySet<string>): UnitQuestion[] {
  if (!seen || !seen.size) return pool;
  const fresh = pool.filter((q) => !seen.has(questionKey(q)));
  const old = pool.filter((q) => seen.has(questionKey(q)));
  return [...fresh, ...old];
}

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

// En quizzes de islas: A1–A2 explican en español; de B1 en adelante las explicaciones y preguntas van en inglés.
const SPANISH_SUPPORT: PracticeLevel[] = ['A1', 'A2'];

/** Divide una oración en 4–6 fichas únicas y las desordena garantizando que nunca salga ya ordenada. */
function makeBlockQuestion(
  prompt: string,
  sentence: string,
  seed: string,
  why?: string,
  kind: 'blocks' | 'audio-blocks' = 'blocks'
): UnitQuestion | null {
  const clean = sentence.replace(/[“”"]/g, '').trim().replace(/\s+/g, ' ');
  const words = clean.split(' ').filter(Boolean);
  if (words.length < 4) return null;
  const target: string[] = [];
  if (words.length <= 6) {
    target.push(...words);
  } else {
    const chunkSize = Math.ceil(words.length / 5);
    for (let k = 0; k < words.length; k += chunkSize) {
      target.push(words.slice(k, k + chunkSize).join(' '));
    }
  }
  // Evita fichas duplicadas idénticas para que siempre haya opciones únicas y claras
  if (target.length < 3 || new Set(target).size !== target.length) return null;
  let opts = seededShuffle(target, seed);
  if (opts.every((t, idx) => t === target[idx])) {
    opts = [...opts.slice(1), opts[0]!];
  }
  return {
    q: prompt,
    opts,
    a: 0,
    kind,
    blocks: target,
    speak: clean,
    why: why ?? clean,
  };
}

/**
 * Banco ampliado, inteligente y sin preguntas obvias:
 * - Distractores priorizados por misma categoría gramatical (verbo con verbo, sustantivo con sustantivo)
 * - 6 formatos reales: significado, hueco en contexto, comprensión en oración, recuerdo inverso,
 *   expresiones comunicativas en doble dirección, gramática y armar oraciones con bloques.
 */
export function unitQuestionBank(unit: Unit): UnitQuestion[] {
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const vocab = unit.vocab;
  const bank: UnitQuestion[] = [];

  vocab.forEach((v, i) => {
    const others = vocab.filter((o) => o.term !== v.term);
    const samePos = others.filter((o) => o.pos.toLowerCase() === v.pos.toLowerCase());
    const diffPos = others.filter((o) => o.pos.toLowerCase() !== v.pos.toLowerCase());
    const pick = (f: (o: (typeof vocab)[number]) => string, targetText: string, salt = '') => {
      const targetLen = targetText.length;
      const byLen = (list: typeof vocab, tag: string) =>
        seededShuffle(list, `${unit.id}-${v.term}-${i}-${salt}-${tag}`)
          .map((item, idx) => ({ item, score: Math.abs(f(item).length - targetLen) + (idx % 3) * 1.5 }))
          .sort((a, b) => a.score - b.score)
          .map((x) => x.item);
      const ordered = [...byLen(samePos, 'sp'), ...byLen(diffPos, 'dp')];
      return ordered.map(f).filter((x, j, arr) => Boolean(x) && arr.indexOf(x) === j);
    };

    // 1) Significado / Definición (con distractores de la misma categoría gramatical y longitud similar)
    if (spanish) {
      bank.push(mc(`¿Qué significa "${v.term}"?`, v.es, pick((o) => o.es, v.es, 'm'), `${unit.id}-m-${i}`, `${v.term} = ${v.es}. ${v.ex}`));
    } else {
      bank.push(mc(`Which word matches this definition? "${v.def}"`, v.term, pick((o) => o.term, v.term, 'd'), `${unit.id}-d-${i}`, v.ex));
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
          pick((o) => o.term, answer, 'g'),
          `${unit.id}-g-${i}`,
          spanish ? `${v.term} = ${v.es}` : v.def
        )
      );

      // 3) Comprensión en contexto real (deducir significado dentro de la oración)
      const ctxAns = spanish ? v.es : v.def;
      bank.push(
        mc(
          spanish ? `En “${v.ex}”, ¿qué quiere decir "${used}"?` : `In “${v.ex}”, what does "${used}" mean?`,
          ctxAns,
          pick((o) => (spanish ? o.es : o.def), ctxAns, 'ctx'),
          `${unit.id}-ctx-${i}`,
          `${v.term} (${v.pos}): ${ctxAns}`
        )
      );
    }

    // 4) Recuerdo inverso (español → inglés en A1–A2; definición → término en todos con otro ángulo)
    if (spanish) {
      bank.push(mc(`¿Cómo se dice "${v.es}" en inglés?`, v.term, pick((o) => o.term, v.term, 'r'), `${unit.id}-r-${i}`, v.ex));
    }

    // 5) Construir la oración con bloques (ejemplos reales de vocabulario)
    const blockQ = makeBlockQuestion(
      spanish ? `Ordena los bloques para formar la oración (${v.term}):` : `Build the sentence with "${v.term}":`,
      v.ex,
      `${unit.id}-blk-${i}`,
      spanish ? `${v.term} = ${v.es}` : v.def
    );
    if (blockQ) bank.push(blockQ);
  });

  // 6) Ejemplos de gramática convertidos en retos de armar la oración con bloques
  unit.grammar.examples.forEach((ex, gi) => {
    const clean = ex.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s*→.*$/, '').trim();
    const blockQ = makeBlockQuestion(
      spanish ? `Gramática · Ordena los bloques (${unit.grammar.title}):` : `Grammar · Build the sentence (${unit.grammar.title}):`,
      clean,
      `${unit.id}-gblk-${gi}`,
      unit.grammar.explain[0]
    );
    if (blockQ) bank.push(blockQ);
  });

  // 7) Todas las funciones comunicativas y expresiones clave (A1–A2 con apoyo en español; B1–C2 100% en inglés)
  const hasSpanishChars = (s: string | undefined) => Boolean(s && /[áéíóúñ¿¡]/.test(s));
  const allPhrases = (unit.lessons ?? []).flatMap((x, xi) => x.phrases.map((ph) => ({ ...ph, lessonIdx: xi, lessonTitle: x.title })));
  (unit.lessons ?? []).forEach((l, li) => {
    l.practice.forEach((q) => {
      if (!spanish && hasSpanishChars(q.q)) return;
      const safeWhy =
        q.why && (spanish || !hasSpanishChars(q.why))
          ? q.why
          : spanish
            ? `Respuesta correcta: «${q.opts[q.a] ?? ''}» (${l.title}).`
            : `Correct choice: "${q.opts[q.a] ?? ''}" (${l.title}).`;
      bank.push({ ...q, q: `${spanish ? 'Función' : 'Function'} · ${q.q}`, why: safeWhy });
    });
    l.phrases.forEach((ph, pi) => {
      const others = seededShuffle(
        allPhrases.filter((o) => o.en !== ph.en && o.es !== ph.es),
        `${unit.id}-ph-${li}-${pi}`
      );
      const sortByLength = (list: typeof others, targetLen: number) =>
        [...list].sort((a, b) => Math.abs(a.en.length - targetLen) - Math.abs(b.en.length - targetLen));
      const sortByEsLength = (list: typeof others, targetLen: number) =>
        [...list].sort((a, b) => Math.abs(a.es.length - targetLen) - Math.abs(b.es.length - targetLen));
      if (others.length >= 2) {
        if (spanish) {
          const esWhy = ph.note ? `${ph.en} = ${ph.es}. ${ph.note}` : `${ph.en} = ${ph.es}.`;
          bank.push(
            mc(
              `Situación · ¿Qué significa "${ph.en}"?`,
              ph.es,
              sortByEsLength(others, ph.es.length).map((o) => o.es),
              `${unit.id}-phq-a-${li}-${pi}`,
              esWhy
            )
          );
          bank.push(
            mc(
              `Situación · ¿Cómo dirías "${ph.es}" en inglés?`,
              ph.en,
              sortByLength(others, ph.en.length).map((o) => o.en),
              `${unit.id}-phq-b-${li}-${pi}`,
              esWhy
            )
          );
        } else {
          // B1–C2: 100% en inglés usando el contexto real de la situación (nunca mezcla español)
          const otherLessons = others.filter((o) => o.lessonIdx !== li);
          const distractorPool = sortByLength(otherLessons.length >= 3 ? otherLessons : others, ph.en.length);
          const cleanNote = ph.note && !hasSpanishChars(ph.note) ? ph.note : '';
          const enWhy = cleanNote
            ? `Natural phrasing for "${l.title}": "${ph.en}" — ${cleanNote}`
            : `Natural phrasing for "${l.title}": "${ph.en}".`;
          const matchingLineIdx = l.dialogue.findIndex(([, line]) =>
            line.toLowerCase().includes(ph.en.replace(/…|\.{3}/g, '').trim().toLowerCase())
          );
          if (matchingLineIdx > 0) {
            const prevLine = l.dialogue[matchingLineIdx - 1]?.[1] ?? '';
            bank.push(
              mc(
                `Expression · In "${l.title}", someone says: "${prevLine}" — Which response fits naturally?`,
                ph.en,
                distractorPool.map((o) => o.en),
                `${unit.id}-phq-en-${li}-${pi}`,
                enWhy
              )
            );
          } else {
            bank.push(
              mc(
                `Expression · Which phrase fits best in the situation "${l.title}"?`,
                ph.en,
                distractorPool.map((o) => o.en),
                `${unit.id}-phq-en-${li}-${pi}`,
                enWhy
              )
            );
          }
        }
      }
    });
  });

  // 8) Gramática (con opciones mezcladas y explicación garantizada) + preguntas extra de la isla
  unit.grammar.practice.forEach((g, i) => {
    const lead = g.q.includes('___') ? (spanish ? 'Completa: ' : 'Complete: ') : '';
    const safeWhy =
      g.why && (spanish || !hasSpanishChars(g.why))
        ? g.why
        : spanish
          ? `Forma correcta: «${g.a}» (${unit.grammar.title}).`
          : `Correct structure: "${g.a}" (${unit.grammar.title}).`;
    bank.push(mc(`${spanish ? 'Gramática' : 'Grammar'} · ${lead}${g.q}`, g.a, g.opts, `${unit.id}-gr-${i}`, safeWhy));
  });

  // Las explicaciones siguen la política de idioma de la app: español en A1–B1, inglés en B2–C2.
  const spanishWhy = uiLanguageFor(unit.level) === 'es';
  (unit.extraQuiz ?? []).forEach((q) => {
    if (!spanish && hasSpanishChars(q.q)) return;
    const safeWhy =
      q.why && (spanishWhy || !hasSpanishChars(q.why))
        ? q.why
        : spanishWhy
          ? `Respuesta correcta: «${q.opts[q.a] ?? ''}».`
          : `Correct answer: "${q.opts[q.a] ?? ''}".`;
    bank.push({ ...q, why: safeWhy });
  });
  return bank;
}

/** Crea un reto interactivo de unir 4 pares (inglés <-> significado) estilo Duolingo. */
function makeMatchQuestion(unit: Unit, seed: string): UnitQuestion | null {
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const candidates = seededShuffle(unit.vocab, seed);
  const pairs: Array<{ left: string; right: string }> = [];
  const usedLeft = new Set<string>();
  const usedRight = new Set<string>();
  for (const v of candidates) {
    const left = v.term.trim();
    const rawRight = (spanish ? v.es : v.def).split(/[,;]/)[0]?.trim() ?? '';
    const right = rawRight.length > 42 ? `${rawRight.slice(0, 39).trim()}…` : rawRight;
    if (!left || !right) continue;
    if (usedLeft.has(left.toLowerCase()) || usedRight.has(right.toLowerCase())) continue;
    usedLeft.add(left.toLowerCase());
    usedRight.add(right.toLowerCase());
    pairs.push({ left, right });
    if (pairs.length >= 4) break;
  }
  if (pairs.length < 4) return null;
  return {
    q: spanish ? 'Une cada palabra en inglés con su significado' : 'Match each word with its meaning',
    opts: pairs.map((p) => p.left),
    a: 0,
    kind: 'match',
    pairs,
    why: pairs.map((p) => `${p.left} = ${p.right}`).join(' · '),
  };
}

/**
 * Repaso variado de vocabulario (6 preguntas mezclando huecos, significado, contexto,
 * emparejar pares y construir la oración con bloques), distinto en cada intento.
 */
export function buildVocabPractice(unit: Unit, attempt = 0, size = 6, seenKeys?: ReadonlySet<string>): UnitQuestion[] {
  const seed = `${unit.id}-vocab-${attempt}`;
  const bank = unitQuestionBank(unit);
  const handWritten = bank.filter((q) => q.cat === 'vocab');
  const meaning = bank.filter((q) => !q.cat && q.kind !== 'blocks' && /^(¿Qué significa|Which word matches)/.test(q.q));
  const cloze = bank.filter((q) => !q.cat && q.kind !== 'blocks' && /^(Completa:|Complete:)/.test(q.q));
  const context = bank.filter((q) => !q.cat && q.kind !== 'blocks' && /^(En “|In “)/.test(q.q));
  const recall = bank.filter((q) => !q.cat && q.kind !== 'blocks' && /^¿Cómo se dice/.test(q.q));
  const blocks = bank.filter((q) => q.kind === 'blocks' && !/^(Gramática|Grammar) ·/.test(q.q));

  const picked: UnitQuestion[] = [];
  const seen = new Set<string>();
  // Primero solo preguntas que el estudiante no ha visto; las vistas solo rellenan al final.
  const addFrom = (pool: UnitQuestion[], count: number, salt: string, allowSeen = false) => {
    for (const q of unseenFirst(seededShuffle(pool, `${seed}-${salt}`), seenKeys)) {
      if (picked.length >= size || count <= 0) break;
      if (seen.has(q.q)) continue;
      if (!allowSeen && seenKeys?.has(questionKey(q))) continue;
      seen.add(q.q);
      picked.push(q);
      count--;
    }
  };

  const matchQ = makeMatchQuestion(unit, `${seed}-match`);
  if (matchQ) {
    seen.add(matchQ.q);
    picked.push(matchQ);
  }
  // Una pregunta escrita a mano (colocación, la que no encaja, sinónimo…) rompe la monotonía.
  addFrom(handWritten, 1, 'hw');
  addFrom(cloze, 2, 'c');
  addFrom(meaning, 1, 'm');
  addFrom(context, 1, 'ctx');
  addFrom(blocks, 1, 'blk');
  addFrom([...recall, ...cloze, ...meaning, ...context, ...handWritten], size - picked.length, 'fill');
  addFrom([...recall, ...cloze, ...meaning, ...context, ...handWritten, ...blocks], size - picked.length, 'fill-seen', true);
  return seededShuffle(picked, `${seed}-out`)
    .slice(0, size)
    .map((q) => shuffleChoices(q, seed));
}

/**
 * Práctica variada de gramática: mezcla huecos gramaticales + 1 reto de ordenar bloques
 * con los ejemplos de la regla, rotando preguntas y opciones en cada intento.
 */
export function buildGrammarPractice(unit: Unit, attempt = 0, size = 6, seenKeys?: ReadonlySet<string>): UnitQuestion[] {
  const seed = `${unit.id}-grammar-${attempt}`;
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const mcItems = unit.grammar.practice.map((g, i) => {
    const lead = g.q.includes('___') ? (spanish ? 'Completa: ' : 'Complete: ') : '';
    return mc(`${lead}${g.q}`, g.a, g.opts, `${seed}-${i}`, g.why);
  });
  const blockItems = unit.grammar.examples
    .map((ex, gi) => {
      const clean = ex.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s*→.*$/, '').trim();
      const asAudio = gi % 2 === 1;
      return makeBlockQuestion(
        asAudio
          ? spanish
            ? 'Escucha la frase y ármala con los bloques:'
            : 'Listen and build the sentence:'
          : spanish
            ? 'Ordena los bloques para armar la oración:'
            : 'Put the blocks in order:',
        clean,
        `${seed}-gb-${gi}`,
        `${clean} · ${unit.grammar.explain[0] ?? ''}`.trim(),
        asAudio ? 'audio-blocks' : 'blocks'
      );
    })
    .filter((x): x is UnitQuestion => x !== null);

  const handWritten = unseenFirst(
    seededShuffle(
      (unit.extraQuiz ?? []).filter((q) => q.cat === 'grammar'),
      `${seed}-hw`
    ),
    seenKeys
  ).slice(0, 1);
  const pickBlocks = seededShuffle(blockItems, `${seed}-b`).slice(0, 2);
  const room = Math.max(0, size - pickBlocks.length - handWritten.length);
  const pickMc = unseenFirst(seededShuffle(mcItems, `${seed}-m`), seenKeys).slice(0, Math.min(room, mcItems.length));
  return seededShuffle([...pickMc, ...handWritten, ...pickBlocks], `${seed}-mix`).map((q) => shuffleChoices(q, seed));
}

/**
 * Práctica ampliada de una situación comunicativa: une las preguntas de la lección
 * con retos dinámicos sobre sus expresiones clave y 1 reto de bloques del diálogo.
 */
export function buildLessonPractice(unit: Unit, lessonIndex: number, attempt = 0): UnitQuestion[] {
  const lessons = unit.lessons ?? [];
  const lesson = lessons[lessonIndex];
  if (!lesson) return [];
  const spanish = SPANISH_SUPPORT.includes(unit.level);
  const seed = `${unit.id}-lesson-${lessonIndex}-${attempt}`;
  const hasSpanishChars = (s: string | undefined) => Boolean(s && /[áéíóúñ¿¡]/.test(s));
  const allPhrases = lessons.flatMap((l, li) => l.phrases.map((ph) => ({ ...ph, lessonIdx: li })));

  const dynamic: UnitQuestion[] = [];
  lesson.phrases.forEach((ph, pi) => {
    const others = seededShuffle(
      allPhrases.filter((o) => o.en !== ph.en && o.es !== ph.es),
      `${seed}-p-${pi}`
    );
    if (others.length >= 2) {
      const otherLessons = others.filter((o) => o.lessonIdx !== lessonIndex);
      const rawPool = !spanish && otherLessons.length >= 3 ? otherLessons : others;
      const distractorPool = [...rawPool].sort(
        (a, b) => Math.abs(a.en.length - ph.en.length) - Math.abs(b.en.length - ph.en.length)
      );
      const cleanNote = ph.note && (spanish || !hasSpanishChars(ph.note)) ? ph.note : '';
      dynamic.push(
        mc(
          spanish
            ? `¿Qué expresión usarías para decir "${ph.es}"?`
            : `Which expression fits best in "${lesson.title}"?`,
          ph.en,
          distractorPool.map((o) => o.en),
          `${seed}-dyn-${pi}`,
          spanish
            ? `${ph.en} = ${ph.es}${cleanNote ? ` · ${cleanNote}` : ''}`
            : `Natural expression for "${lesson.title}": "${ph.en}"${cleanNote ? ` — ${cleanNote}` : '.'}`
        )
      );
    }
  });

  const blockPool = lesson.phrases
    .map((ph, pi) => {
      const cleanNote = ph.note && (spanish || !hasSpanishChars(ph.note)) ? ph.note : '';
      return makeBlockQuestion(
        pi % 2 === 0
          ? spanish
            ? 'Escucha con atención y arma la expresión:'
            : 'Listen carefully and build the expression:'
          : spanish
            ? `Construye la expresión para "${ph.es}":`
            : `Build the natural expression (${lesson.title}):`,
        ph.en,
        `${seed}-lb-${pi}`,
        spanish
          ? `${ph.en} — ${ph.es}${cleanNote ? ` · ${cleanNote}` : ''}`
          : `${ph.en}${cleanNote ? ` · ${cleanNote}` : ''}`,
        pi % 2 === 0 ? 'audio-blocks' : 'blocks'
      );
    })
    .filter((x): x is UnitQuestion => x !== null);

  const extra = seededShuffle(dynamic, `${seed}-pick`).slice(0, 1);
  const oneBlock = seededShuffle(blockPool, `${seed}-blk`).slice(0, 1);
  return seededShuffle([...lesson.practice, ...extra, ...oneBlock], `${seed}-mix`);
}

/**
 * Quiz final equilibrado: 10 preguntas variadas entre gramática, huecos en contexto,
 * situaciones comunicativas, comprensión en oración y armar oraciones con bloques.
 */
export function buildUnitQuiz(unit: Unit, attempt = 0, size = 10, seenKeys?: ReadonlySet<string>): UnitQuestion[] {
  const seed = `${unit.id}-quiz-${attempt}`;
  const bank = unitQuestionBank(unit);
  const handWritten = bank.filter((q) => q.cat);
  const grammar = bank.filter((q) => q.kind !== 'blocks' && /^(Gramática|Grammar) ·/.test(q.q));
  const situations = bank.filter((q) => q.kind !== 'blocks' && /^(Función|Function|Situación|Expression) ·/.test(q.q));
  const cloze = bank.filter((q) => !q.cat && q.kind !== 'blocks' && /^(Completa:|Complete:)/.test(q.q));
  const blocks = bank.filter((q) => q.kind === 'blocks');
  const other = bank.filter(
    (q) => q.kind !== 'blocks' && !q.cat && !grammar.includes(q) && !situations.includes(q) && !cloze.includes(q)
  );

  const picked: UnitQuestion[] = [];
  const seen = new Set<string>();
  // Primero solo preguntas que el estudiante no ha visto; las vistas solo rellenan al final.
  const addFrom = (pool: UnitQuestion[], count: number, salt: string, allowSeen = false) => {
    for (const q of unseenFirst(seededShuffle(pool, `${seed}-${salt}`), seenKeys)) {
      if (picked.length >= size || count <= 0) break;
      if (seen.has(q.q)) continue;
      if (!allowSeen && seenKeys?.has(questionKey(q))) continue;
      seen.add(q.q);
      picked.push(q);
      count--;
    }
  };

  // Sin historial se alternan mitades de la gramática entre intentos; con historial manda lo no visto.
  const freshGrammar = !seenKeys?.size && grammar.length > 4 && attempt % 2 === 0 ? grammar.slice(4) : grammar;
  // 3 preguntas escritas a mano con formatos distintos (colocaciones, registro, error, inferencia…).
  addFrom(handWritten, 3, 'hw');
  addFrom(freshGrammar.length >= 3 ? freshGrammar : grammar, 2, 'gr');
  addFrom(cloze, 2, 'cl');
  addFrom(situations, 1, 'sit');
  addFrom(blocks, 1, 'blk');
  addFrom(other, size - picked.length, 'voc');
  addFrom(bank, size - picked.length, 'fill');
  addFrom(bank, size - picked.length, 'fill-seen', true);

  // Las opciones se vuelven a mezclar en cada intento: la respuesta cambia de lugar.
  return seededShuffle(picked, `${seed}-all`)
    .slice(0, size)
    .map((q) => shuffleChoices(q, seed));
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
  // Si ya se empezó (o terminó) esta isla, siempre se puede continuar o repasar.
  if ((all[unitId]?.done.length ?? 0) > 0 || unitStars(all[unitId]) > 0) return 'open';
  // Regla global: máximo 1 isla conquistada al día (aplica incluso si cambia de nivel o es la isla #1 de otro nivel).
  const conqueredToday = Object.entries(all).some(
    ([id, prog]) => id !== unitId && Boolean(prog?.completedAt) && dayKeyOf(prog!.completedAt!) >= todayKey
  );
  if (idx <= 0) return conqueredToday ? 'tomorrow' : 'open';
  const prev = all[units[idx - 1]!.id];
  if (unitStars(prev) === 0) return 'previous_not_done';
  if (conqueredToday || (prev?.completedAt && dayKeyOf(prev.completedAt) >= todayKey)) return 'tomorrow';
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
