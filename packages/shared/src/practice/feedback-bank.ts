import { uiLanguageFor } from './language.js';
import type { PracticeLevel } from './types.js';

export type ErrorCategory =
  | 'false_friend'
  | 'preposition'
  | 'verb_form'
  | 'word_order'
  | 'auxiliary'
  | 'article'
  | 'collocation'
  | 'meaning'
  | 'listening';

export interface FeedbackRule {
  id: string;
  category: ErrorCategory;
  tagEs: string;
  tagEn: string;
  pattern: RegExp;
  tipEs: string;
  tipEn: string;
}

/**
 * Banco pedagógico de retroalimentación para errores frecuentes de hispanohablantes
 * y dudas gramaticales/léxicas (A1 a C2). Garantiza que cada fallo dé una pista clara y memorable.
 */
export const FEEDBACK_BANK: FeedbackRule[] = [
  {
    id: 'age-be',
    category: 'false_friend',
    tagEs: 'Edad con "to be"',
    tagEn: 'Age uses "to be"',
    pattern: /\byears?\s+old\b|\bhave\s+\d+\s+years?\b/i,
    tipEs: 'En inglés la edad siempre usa "to be" (I am 20 years old), nunca "have".',
    tipEn: 'In English, age always takes "to be" (I am 20 years old), never "have".',
  },
  {
    id: 'false-friends-common',
    category: 'false_friend',
    tagEs: 'Falso amigo',
    tagEn: 'False friend',
    pattern: /\b(actually|currently|attend|assist|sensible|sensitive|eventually|compromise|commitment|embarrassed|pregnant|library|bookshop|realize|pretend|resume|carpet|exit|success)\b/i,
    tipEs: 'Cuidado con los falsos amigos: palabras parecidas al español suelen tener un significado distinto en inglés.',
    tipEn: 'Watch out for false friends: words that look like Spanish cognates often carry a very different meaning.',
  },
  {
    id: 'explain-to',
    category: 'preposition',
    tagEs: 'Verbo + to + persona',
    tagEn: 'Verb + to + person',
    pattern: /\b(explain|suggest|recommend|describe|say|listen)\b/i,
    tipEs: 'Verbos como "explain", "suggest" y "listen" llevan "to" antes de la persona (explain to me, listen to music).',
    tipEn: 'Verbs like "explain", "suggest", and "listen" require "to" before a person (explain to me).',
  },
  {
    id: 'agree-verb',
    category: 'verb_form',
    tagEs: 'Verbo directo sin "be"',
    tagEn: 'Main verb without "be"',
    pattern: /\b(agree|disagree|depend|belong|consist)\b/i,
    tipEs: '"Agree" y "depend" ya son verbos completos: di "I agree" / "It depends", nunca "I am agree".',
    tipEn: '"Agree" and "depend" are already full verbs: say "I agree" / "It depends", not "I am agree".',
  },
  {
    id: 'no-about',
    category: 'preposition',
    tagEs: 'Sin preposición extra',
    tagEn: 'No extra preposition',
    pattern: /\b(discuss|marry|enter|visit|answer|contact|attend)\b/i,
    tipEs: 'Estos verbos van directo al objeto sin preposición extra (discuss the plan, attend the class, marry her).',
    tipEn: 'These verbs take a direct object with no extra preposition (discuss the plan, attend the class).',
  },
  {
    id: 'didnt-base',
    category: 'auxiliary',
    tagEs: 'Auxiliar + verbo base',
    tagEn: 'Auxiliary + base verb',
    pattern: /\b(didn'?t|don'?t|doesn'?t|did\s+\w+|won'?t|can'?t|shouldn'?t|wouldn'?t)\b/i,
    tipEs: 'Después de un auxiliar (did, didn\'t, does, can, should) el verbo principal siempre va en forma base sin -ed ni -s.',
    tipEn: 'After an auxiliary (did, didn\'t, does, can, should), always use the bare infinitive with no -ed or -s.',
  },
  {
    id: 'gerund-prep',
    category: 'verb_form',
    tagEs: 'Preposición + -ing',
    tagEn: 'Preposition + -ing',
    pattern: /\b(look\s+forward\s+to|used\s+to|good\s+at|interested\s+in|without|before|after|instead\s+of|enjoy|avoid|suggest|keep|mind)\b/i,
    tipEs: 'Después de preposiciones (at, in, without, look forward to) y verbos como enjoy/avoid, el verbo va en -ing.',
    tipEn: 'After prepositions (at, in, without, look forward to) and verbs like enjoy/avoid, use the -ing form.',
  },
  {
    id: 'prepositions-time-place',
    category: 'preposition',
    tagEs: 'Preposición in / on / at',
    tagEn: 'Prepositions in / on / at',
    pattern: /\b(on\s+monday|on\s+tuesday|on\s+friday|at\s+night|at\s+\d|in\s+the\s+morning|in\s+20|on\s+time|in\s+time|depend\s+on|arrive\s+at|arrive\s+in)\b/i,
    tipEs: 'Regla rápida: "at" para horas/puntos exactos, "on" para días/fechas/superficies, "in" para meses, años y espacios cerrados.',
    tipEn: 'Quick rule: "at" for exact times/points, "on" for days/dates/surfaces, "in" for months, years, and enclosed spaces.',
  },
  {
    id: 'conditionals-inversion',
    category: 'auxiliary',
    tagEs: 'Condicional / Inversión',
    tagEn: 'Conditionals & inversion',
    pattern: /\b(would\s+have|had\s+i|not\s+only|seldom|rarely|never\s+have|little\s+did|were\s+i|if\s+i\s+were)\b/i,
    tipEs: 'Con expresiones negativas al inicio (Not only, Never, Rarely) o condicionales formales (Had I known), se invierte auxiliar + sujeto.',
    tipEn: 'With negative openers (Not only, Rarely) or formal conditionals (Had I known), invert auxiliary + subject.',
  },
  {
    id: 'articles-countable',
    category: 'article',
    tagEs: 'Artículos y contables',
    tagEn: 'Articles & uncountables',
    pattern: /\b(advice|information|furniture|news|luggage|equipment|research|work\s+as|an?\s+[aeiou])\b/i,
    tipEs: 'Sustantivos incontables como advice, information, news o furniture no llevan "a/an" ni plural "-s".',
    tipEn: 'Uncountable nouns like advice, information, news, and furniture never take "a/an" or plural "-s".',
  },
  {
    id: 'make-do-collocation',
    category: 'collocation',
    tagEs: 'Colocación natural (make/do/take)',
    tagEn: 'Natural collocation',
    pattern: /\b(make\s+a\s+mistake|make\s+a\s+decision|do\s+homework|do\s+the\s+dishes|take\s+a\s+break|have\s+breakfast|pay\s+attention)\b/i,
    tipEs: 'En inglés muchas parejas verbo + sustantivo son fijas (make a mistake, do homework, pay attention): apréndelas juntas.',
    tipEn: 'Many verb + noun pairings are fixed collocations (make a mistake, do homework, pay attention)—learn them as one chunk.',
  },
];

export interface EnrichedFeedback {
  headline: string;
  explanation: string;
  tag: string;
  tip: string;
}

/**
 * Enriquece cualquier pregunta con retroalimentación clara y pedagógica:
 * combina la explicación específica de la pregunta (`why`) con el banco de reglas para errores típicos.
 */
export function enrichQuestionFeedback(params: {
  q: string;
  answer: string;
  wrongChosen?: string;
  why?: string;
  kind?: 'mc' | 'blocks' | 'match' | 'audio-blocks';
  level?: PracticeLevel;
}): EnrichedFeedback {
  const spanish = uiLanguageFor(params.level) === 'es';
  const haystack = `${params.q} ${params.answer} ${params.wrongChosen ?? ''} ${params.why ?? ''}`;
  const matched = FEEDBACK_BANK.find((r) => r.pattern.test(haystack));

  if (params.kind === 'audio-blocks') {
    return {
      headline: spanish ? 'Escucha el ritmo y el orden' : 'Listen to the rhythm and word order',
      explanation: params.why?.trim() || params.answer,
      tag: spanish ? 'Oído + Sintaxis' : 'Listening + Syntax',
      tip:
        matched?.[spanish ? 'tipEs' : 'tipEn'] ??
        (spanish
          ? 'Repite la frase en voz alta en inglés: el sujeto va primero, luego el verbo y al final lugar/tiempo.'
          : 'Say the sentence aloud: English keeps a steady Subject + Verb + Object + Place/Time order.'),
    };
  }

  if (params.kind === 'blocks') {
    return {
      headline: spanish ? 'Orden natural en inglés' : 'Natural English word order',
      explanation: params.why?.trim() || params.answer,
      tag: matched ? (spanish ? matched.tagEs : matched.tagEn) : spanish ? 'Orden de palabras' : 'Word order',
      tip:
        matched?.[spanish ? 'tipEs' : 'tipEn'] ??
        (spanish
          ? 'Fíjate en el orden fijo: sujeto + auxiliar/verbo + complemento. Armar bloques entrena tu fluidez.'
          : 'Focus on the core skeleton: Subject + Auxiliary/Verb + Complement.'),
    };
  }

  if (params.kind === 'match') {
    return {
      headline: spanish ? 'Conexión rápida de vocabulario' : 'Fast vocabulary recall',
      explanation: params.why?.trim() || params.answer,
      tag: spanish ? 'Vocabulario clave' : 'Key vocabulary',
      tip: spanish
        ? 'Asocia cada palabra con su sonido y un ejemplo corto en vez de traducirla aislada.'
        : 'Link each term to its sound and a short example sentence for faster recall.',
    };
  }

  const baseWhy = params.why?.trim();
  const bankTip = matched ? (spanish ? matched.tipEs : matched.tipEn) : '';
  const fallbackTip = spanish
    ? `La respuesta correcta es “${params.answer}”. Léela completa en contexto para fijarla.`
    : `The natural answer is “${params.answer}”. Read the full sentence aloud to lock it in.`;

  return {
    headline: matched ? (spanish ? matched.tagEs : matched.tagEn) : spanish ? 'Pista clave' : 'Key takeaway',
    explanation: baseWhy || fallbackTip,
    tag: matched ? (spanish ? matched.tagEs : matched.tagEn) : spanish ? 'Precisión' : 'Accuracy',
    tip: bankTip && bankTip !== baseWhy ? bankTip : '',
  };
}
