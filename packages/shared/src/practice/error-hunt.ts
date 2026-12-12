import { EXPERIENCE_ERROR_HUNT_ITEMS } from './experience-bank.js';
import type { PracticeLevel } from './types.js';

/**
 * "Encuentra el error" (Spanglish / errores típicos de hispanohablantes):
 * Banco ampliado (56+ frases auténticas de A1 a C1). El jugador toca la palabra
 * incorrecta (`wrongIndex`, contando palabras separadas por espacio) y ve la regla real.
 */
export interface ErrorHuntItem {
  sentence: string;
  wrongIndex: number;
  correction: string;
  explanationEs: string;
  /** Explicación en inglés para alumnos B1+ (app en inglés). */
  explanationEn?: string;
  level?: PracticeLevel;
}

export const ERROR_HUNT_ITEMS: ErrorHuntItem[] = [
  // A1–A2: verbos básicos, ser/tener, artículos, auxiliares, preposiciones frecuentes
  { level: 'A1', sentence: 'I am agree with you', wrongIndex: 1, correction: 'I agree with you', explanationEs: '"Agree" ya es verbo: no lleva "am".', explanationEn: '"Agree" is already a verb: no "am".' },
  { level: 'A1', sentence: 'People is very friendly here', wrongIndex: 1, correction: 'People are very friendly here', explanationEs: '"People" es plural: "people are".', explanationEn: '"People" is plural: "people are".' },
  { level: 'A1', sentence: 'She have two brothers', wrongIndex: 1, correction: 'She has two brothers', explanationEs: 'Con he/she/it: "has".', explanationEn: 'With he/she/it use "has".' },
  { level: 'A1', sentence: 'I have 20 years old', wrongIndex: 1, correction: 'I am 20 years old', explanationEs: 'La edad se dice con "be": "I am 20".', explanationEn: 'Age goes with "be": "I am 20".' },
  { level: 'A1', sentence: 'He can to swim very well', wrongIndex: 2, correction: 'He can swim very well', explanationEs: 'Los modales no llevan "to".', explanationEn: 'Modal verbs are not followed by "to".' },
  { level: 'A1', sentence: 'Is important to sleep well', wrongIndex: 0, correction: 'It is important to sleep well', explanationEs: 'En inglés el sujeto es obligatorio: "It is…".', explanationEn: 'English needs a subject: "It is…".' },
  { level: 'A1', sentence: 'I want to listen music now', wrongIndex: 3, correction: 'I want to listen to music now', explanationEs: '"Listen to" + algo.', explanationEn: 'We say "listen to" + something.' },
  { level: 'A1', sentence: 'She don’t like cold coffee', wrongIndex: 1, correction: 'She doesn’t like cold coffee', explanationEs: 'Con he/she/it en negativo se usa "doesn’t".', explanationEn: 'Use "doesn’t" with he/she/it.' },
  { level: 'A1', sentence: 'We went to home early', wrongIndex: 2, correction: 'We went home early', explanationEs: '"Go home" nunca lleva "to".', explanationEn: 'Say "go home", without "to".' },
  { level: 'A1', sentence: 'I have hungry after class', wrongIndex: 1, correction: 'I am hungry after class', explanationEs: 'Hambre, sed y frío se dicen con "be": "I am hungry".', explanationEn: 'Use "be" for hunger/thirst: "I am hungry".' },
  { level: 'A1', sentence: 'My brother is a engineer', wrongIndex: 3, correction: 'My brother is an engineer', explanationEs: 'Antes de sonido vocal se usa "an": "an engineer".', explanationEn: 'Use "an" before a vowel sound: "an engineer".' },
  { level: 'A1', sentence: 'How many money do you need?', wrongIndex: 1, correction: 'How much money do you need?', explanationEs: '"Money" es incontable: se usa "how much".', explanationEn: '"Money" is uncountable: use "how much".' },
  { level: 'A2', sentence: 'Yesterday I didn’t went out', wrongIndex: 3, correction: 'Yesterday I didn’t go out', explanationEs: 'Después de "didn’t" va el verbo base.', explanationEn: 'After "didn’t" use the base verb.' },
  { level: 'A2', sentence: 'This is more better than that', wrongIndex: 2, correction: 'This is better than that', explanationEs: 'No combines "more" con "better".', explanationEn: 'Don’t combine "more" with "better".' },
  { level: 'A2', sentence: 'I am boring in this class', wrongIndex: 2, correction: 'I am bored in this class', explanationEs: '"Bored" = aburrido (cómo te sientes).', explanationEn: '"Bored" describes how you feel; "boring" describes the class.' },
  { level: 'A2', sentence: 'My sister is married with a pilot', wrongIndex: 4, correction: 'My sister is married to a pilot', explanationEs: 'Se dice "married to", no "married with".', explanationEn: 'We say "married to", not "married with".' },
  { level: 'A2', sentence: 'It depends of the weather', wrongIndex: 2, correction: 'It depends on the weather', explanationEs: '"Depend on", no "depend of".', explanationEn: 'We say "depend on", not "depend of".' },
  { level: 'A2', sentence: 'Can you explain me the rule?', wrongIndex: 3, correction: 'Can you explain the rule to me?', explanationEs: '"Explain" necesita "to" antes de la persona.', explanationEn: '"Explain" needs "to" before the person.' },
  { level: 'A2', sentence: 'I need some informations', wrongIndex: 3, correction: 'I need some information', explanationEs: '"Information" es incontable: sin -s.', explanationEn: '"Information" is uncountable: no -s.' },
  { level: 'A2', sentence: 'She is good in math', wrongIndex: 3, correction: 'She is good at math', explanationEs: 'Se dice "good at", no "good in".', explanationEn: 'Say "good at", not "good in".' },
  { level: 'A2', sentence: 'I arrived to the airport late', wrongIndex: 2, correction: 'I arrived at the airport late', explanationEs: 'Se dice "arrive at" (lugar) o "arrive in" (ciudad), no "arrive to".', explanationEn: 'Use "arrive at" (a place) or "arrive in" (a city).' },
  { level: 'A2', sentence: 'Please close the light before leaving', wrongIndex: 1, correction: 'Please turn off the light before leaving', explanationEs: 'Las luces se apagan con "turn off", no "close".', explanationEn: 'You "turn off" lights, not "close" them.' },
  { level: 'A2', sentence: 'He told to me a funny story', wrongIndex: 2, correction: 'He told me a funny story', explanationEs: '"Tell" va directo con la persona: "told me" (sin "to").', explanationEn: '"Tell" takes the person directly without "to".' },
  { level: 'A2', sentence: 'We made a big party last Friday', wrongIndex: 1, correction: 'We had a big party last Friday', explanationEs: 'En inglés se dice "have/throw a party", no "make a party".', explanationEn: 'Use "have" or "throw" a party, not "make".' },
  { level: 'A2', sentence: 'Did you saw my backpack?', wrongIndex: 2, correction: 'Did you see my backpack?', explanationEs: 'Con "did" el verbo vuelve a su forma base: "see".', explanationEn: 'After "did", use the base verb "see".' },

  // B1: falsos amigos, phrasal verbs, gerundio/infinitivo, presente perfecto, incontables
  { level: 'B1', sentence: 'We discussed about the plan', wrongIndex: 2, correction: 'We discussed the plan', explanationEs: '"Discuss" no lleva "about".', explanationEn: '"Discuss" takes no "about".' },
  { level: 'B1', sentence: 'I look forward to see you', wrongIndex: 4, correction: 'I look forward to seeing you', explanationEs: 'Después de "look forward to" va -ing.', explanationEn: 'After "look forward to" use -ing.' },
  { level: 'B1', sentence: 'I will assist to the meeting', wrongIndex: 2, correction: 'I will attend the meeting', explanationEs: 'Falso amigo: "asistir a" = "attend" ("assist" = ayudar).', explanationEn: 'False friend: use "attend" for events; "assist" means help.' },
  { level: 'B1', sentence: 'I live here since three years', wrongIndex: 3, correction: 'I have lived here for three years', explanationEs: 'Con un periodo de tiempo se usa "for" (y presente perfecto).', explanationEn: 'Use "for" with a duration (and present perfect).' },
  { level: 'B1', sentence: 'She gave me many good advices', wrongIndex: 5, correction: 'She gave me lots of good advice', explanationEs: '"Advice" es incontable: no existe "advices".', explanationEn: '"Advice" is uncountable: never "advices".' },
  { level: 'B1', sentence: 'I bought a novel at the library', wrongIndex: 6, correction: 'I bought a novel at the bookshop', explanationEs: 'Falso amigo: "library" = biblioteca; librería = "bookshop/bookstore".', explanationEn: 'You borrow books at a "library" and buy them at a "bookshop".' },
  { level: 'B1', sentence: 'Actually I live in Bogotá, not Madrid', wrongIndex: 0, correction: 'Currently I live in Bogotá, not Madrid', explanationEs: 'Falso amigo: "actualmente" = "currently"; "actually" = en realidad.', explanationEn: '"Currently" means right now; "actually" means in fact.' },
  { level: 'B1', sentence: 'He is very sensible to cold weather', wrongIndex: 3, correction: 'He is very sensitive to cold weather', explanationEs: 'Falso amigo: "sensible" = sensato; sensible = "sensitive".', explanationEn: '"Sensitive" reacts easily; "sensible" means practical/wise.' },
  { level: 'B1', sentence: 'I am thinking in changing my job', wrongIndex: 3, correction: 'I am thinking about changing my job', explanationEs: 'Se dice "think about/of", no "think in".', explanationEn: 'Use "think about/of", not "think in".' },
  { level: 'B1', sentence: 'Stop to talk during the exam', wrongIndex: 1, correction: 'Stop talking during the exam', explanationEs: '"Stop + -ing" = dejar de hacer algo.', explanationEn: '"Stop + -ing" means quit doing something.' },
  { level: 'B1', sentence: 'She remembered me to call Mom', wrongIndex: 1, correction: 'She reminded me to call Mom', explanationEs: 'Hacerle acordar a alguien es "remind", no "remember".', explanationEn: 'Use "remind someone", not "remember someone".' },
  { level: 'B1', sentence: 'You should make your homework first', wrongIndex: 2, correction: 'You should do your homework first', explanationEs: 'Se dice "do homework", nunca "make homework".', explanationEn: 'Collocation: "do homework", not "make homework".' },
  { level: 'B1', sentence: 'I didn’t knew the answer yesterday', wrongIndex: 2, correction: 'I didn’t know the answer yesterday', explanationEs: 'Tras "didn’t" el verbo va en base: "know".', explanationEn: 'Use the base verb "know" after "didn’t".' },
  { level: 'B1', sentence: 'Every students passed the final quiz', wrongIndex: 1, correction: 'Every student passed the final quiz', explanationEs: '"Every" siempre va con sustantivo singular.', explanationEn: '"Every" is always followed by a singular noun.' },
  { level: 'B1', sentence: 'He suggested me to take a break', wrongIndex: 2, correction: 'He suggested taking a break', explanationEs: '"Suggest" no lleva objeto + to: usa "suggest + -ing" o "suggest that…".', explanationEn: 'Use "suggest + -ing" or "suggest that…", not "suggest me to".' },

  // B2–C1: condicionales, inversiones, matices de registro, falsos amigos sutiles
  { level: 'B2', sentence: 'If I would have time, I would go', wrongIndex: 2, correction: 'If I had time, I would go', explanationEs: 'En la cláusula con "if" del 2.º condicional no va "would".', explanationEn: 'Don’t put "would" inside the "if" clause.' },
  { level: 'B2', sentence: 'Despite of the rain, we walked', wrongIndex: 1, correction: 'Despite the rain, we walked', explanationEs: '"Despite" nunca lleva "of" (sí "in spite of").', explanationEn: 'Say "despite" without "of" (or "in spite of").' },
  { level: 'B2', sentence: 'I am used to wake up early', wrongIndex: 4, correction: 'I am used to waking up early', explanationEs: '"Be used to" (estar acostumbrado) pide verbo en -ing.', explanationEn: '"Be used to" is followed by -ing.' },
  { level: 'B2', sentence: 'The news are very encouraging today', wrongIndex: 2, correction: 'The news is very encouraging today', explanationEs: '"News" es singular incontable: "the news is".', explanationEn: '"News" takes a singular verb: "is".' },
  { level: 'B2', sentence: 'I pretended to finish by Friday', wrongIndex: 1, correction: 'I intended to finish by Friday', explanationEs: 'Falso amigo: "pretend" = fingir; "pretender" = "intend".', explanationEn: '"Pretend" means fake; use "intend" for plans.' },
  { level: 'B2', sentence: 'She insisted in paying for dinner', wrongIndex: 2, correction: 'She insisted on paying for dinner', explanationEs: 'Se dice "insist on + -ing", no "insist in".', explanationEn: 'Use "insist on + -ing", not "insist in".' },
  { level: 'B2', sentence: 'He succeeded to solve the puzzle', wrongIndex: 2, correction: 'He succeeded in solving the puzzle', explanationEs: '"Succeed in + -ing" (o "managed to solve").', explanationEn: 'Say "succeed in + -ing" or "manage to + verb".' },
  { level: 'B2', sentence: 'I asked her where does she live', wrongIndex: 4, correction: 'I asked her where she lives', explanationEs: 'Las preguntas indirectas no invierten auxiliar ("where she lives").', explanationEn: 'Indirect questions keep normal word order: "where she lives".' },
  { level: 'B2', sentence: 'We have less chairs than yesterday', wrongIndex: 2, correction: 'We have fewer chairs than yesterday', explanationEs: 'Con sustantivos contables en plural se usa "fewer".', explanationEn: 'Use "fewer" with countable plural nouns.' },
  { level: 'C1', sentence: 'Hardly I had arrived when it rained', wrongIndex: 1, correction: 'Hardly had I arrived when it rained', explanationEs: 'Al empezar con "Hardly", el inglés invierte auxiliar y sujeto: "Hardly had I…".', explanationEn: 'Negative fronting requires inversion: "Hardly had I arrived".' },
  { level: 'C1', sentence: 'He denied to have seen the memo', wrongIndex: 2, correction: 'He denied having seen the memo', explanationEs: '"Deny" va seguido de gerundio (-ing), no infinitivo.', explanationEn: '"Deny" takes a gerund ("having seen"), not an infinitive.' },
  { level: 'C1', sentence: 'The report comprises of three sections', wrongIndex: 3, correction: 'The report comprises three sections', explanationEs: '"Comprise" no lleva "of" (sí "consist of").', explanationEn: 'Use "comprise" directly without "of" (or "consist of").' },
  { level: 'C1', sentence: 'Neither of the options are viable', wrongIndex: 4, correction: 'Neither of the options is viable', explanationEs: 'En inglés formal, "neither of + plural" va con verbo singular ("is").', explanationEn: 'In formal English, "neither of" takes a singular verb ("is").' },
  { level: 'C1', sentence: 'She is capable to lead the project', wrongIndex: 3, correction: 'She is capable of leading the project', explanationEs: 'Se dice "capable of + -ing", no "capable to".', explanationEn: 'Say "capable of + -ing" (or "able to + verb").' },
];

// Contenido del Banco de Aprendizaje Experiencial (BancodeVocabulario.txt), ver experience-bank.ts.
ERROR_HUNT_ITEMS.push(...EXPERIENCE_ERROR_HUNT_ITEMS);
