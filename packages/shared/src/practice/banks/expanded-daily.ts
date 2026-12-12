import type { DailyCategory, DailyItem, PracticeLevel } from '../types.js';

type CompactDaily = [
  id: string,
  level: PracticeLevel,
  category: DailyCategory,
  term: string,
  pos: string,
  ipa: string,
  defEn: string,
  es: string,
  example: string,
  quizSentence: string,
  distractors: [string, string],
  register?: 'informal' | 'neutral' | 'formal',
  watchOutEs?: string,
];

function expand(rows: CompactDaily[]): DailyItem[] {
  return rows.map(([id, level, category, term, partOfSpeech, ipa, definitionEn, spanish, example, quizSentence, distractors, register = 'neutral', watchOutEs]) => ({
    id,
    level,
    category,
    term,
    partOfSpeech,
    ipa,
    definitionEn,
    usageEn: definitionEn,
    examples: [example],
    spanish,
    register,
    region: 'Global',
    watchOutEs,
    quiz: {
      sentence: quizSentence,
      options: [term, distractors[0], distractors[1]],
      answer: term,
    },
  }));
}

/**
 * Banco ampliado y escalable del Cofre Diario por nivel CEFR (A1–C2).
 * Rellena las categorías con menor densidad (slang, idiom, phrasal_verb, verb) para evitar repeticiones.
 */
export const EXPANDED_DAILY_ITEMS: DailyItem[] = expand([
  // ---------------- A1 ----------------
  ['xd-a1-pv-1', 'A1', 'phrasal_verb', 'wake up', 'phrasal verb', '/weɪk ʌp/', 'To stop sleeping and open your eyes.', 'despertarse', 'I wake up at six thirty on school days.', 'What time do you ___ on Mondays?', ['sit down', 'turn off'], 'neutral'],
  ['xd-a1-pv-2', 'A1', 'phrasal_verb', 'sit down', 'phrasal verb', '/sɪt daʊn/', 'To move into a seated position on a chair.', 'sentarse', 'Please sit down and open your notebook.', 'Come in and ___ on the sofa.', ['stand up', 'get up'], 'neutral'],
  ['xd-a1-pv-3', 'A1', 'phrasal_verb', 'turn on', 'phrasal verb', '/tɜːrn ɒn/', 'To start a light, TV, or device.', 'encender / prender', 'Can you turn on the light? It is dark here.', 'Please ___ the screen so we can see.', ['put on', 'go out'], 'neutral'],
  ['xd-a1-pv-4', 'A1', 'phrasal_verb', 'turn off', 'phrasal verb', '/tɜːrn ɒf/', 'To stop a light, phone, or machine.', 'apagar', 'Please turn off your phone during class.', 'Don’t forget to ___ the lamp before bed.', ['turn on', 'wake up'], 'neutral'],
  ['xd-a1-pv-5', 'A1', 'phrasal_verb', 'put on', 'phrasal verb', '/pʊt ɒn/', 'To dress yourself in clothes or shoes.', 'ponerse (ropa)', 'Put on your jacket—it is cold outside.', 'I always ___ my sneakers before walking.', ['take off', 'sit down'], 'neutral'],
  ['xd-a1-pv-6', 'A1', 'phrasal_verb', 'look for', 'phrasal verb', '/lʊk fɔːr/', 'To try to find someone or something.', 'buscar', 'I am looking for my blue backpack.', 'Can you help me ___ my keys?', ['look at', 'listen to'], 'neutral', 'No agregues "for" después de "search" o quites "for" en "look for".'],
  ['xd-a1-sl-1', 'A1', 'slang', 'awesome', 'adjective', '/ˈɔːsəm/', 'Really great or impressive.', 'genial / bacano', 'Your new sneakers look awesome!', 'That movie was ___—I loved it!', ['boring', 'tiny'], 'informal'],
  ['xd-a1-sl-2', 'A1', 'slang', 'cool', 'adjective', '/kuːl/', 'Good, nice, or agreeable in casual speech.', 'chévere / genial', 'Sure, five o’clock is cool with me.', 'Thanks for helping—that is really ___ of you.', ['late', 'cold'], 'informal'],
  ['xd-a1-sl-3', 'A1', 'slang', 'no worries', 'expression', '/noʊ ˈwɜːriz/', 'It is okay; do not worry about it.', 'no pasa nada / tranquilo', 'Sorry I am late! — No worries, we just started.', 'Thanks for waiting! — ___, anytime.', ['no way', 'good luck'], 'informal'],
  ['xd-a1-sl-4', 'A1', 'slang', 'super', 'adverb', '/ˈsuːpər/', 'Very or extremely (casual).', 'súper / muy', 'This math homework is super easy today.', 'I am ___ excited for the school trip!', ['never', 'slowly'], 'informal'],
  ['xd-a1-id-1', 'A1', 'idiom', 'have fun', 'expression', '/hæv fʌn/', 'To enjoy yourself doing an activity.', 'divertirse', 'Have fun at the party tonight!', 'We always ___ when we play soccer.', ['make fun', 'take time'], 'neutral', 'No digas "divert myself"; en inglés natural es "have fun".'],
  ['xd-a1-id-2', 'A1', 'idiom', 'take care', 'expression', '/teɪk ker/', 'A friendly way to say goodbye and wish someone well.', 'cuídate', 'See you Monday—take care!', 'Bye everyone, ___ on your way home!', ['take off', 'have time'], 'neutral'],
  ['xd-a1-id-3', 'A1', 'idiom', 'good job', 'expression', '/ɡʊd dʒɒb/', 'Praise for doing something well.', 'buen trabajo', 'Good job on your English test today!', 'You finished all the exercises—___!', ['good time', 'big deal'], 'neutral'],
  ['xd-a1-id-4', 'A1', 'idiom', 'no problem', 'expression', '/noʊ ˈprɒbləm/', 'A polite reply to "thank you" or an apology.', 'no hay problema / con gusto', 'Thanks for the pen! — No problem.', 'Can you repeat that? — ___, listen closely.', ['no idea', 'not yet'], 'neutral'],

  // ---------------- A2 ----------------
  ['xd-a2-pv-1', 'A2', 'phrasal_verb', 'find out', 'phrasal verb', '/faɪnd aʊt/', 'To discover a fact or piece of information.', 'averiguar / enterarse', 'I need to find out what time the bus leaves.', 'Did you ___ who won the match?', ['give up', 'hang out'], 'neutral'],
  ['xd-a2-pv-2', 'A2', 'phrasal_verb', 'hang out', 'phrasal verb', '/hæŋ aʊt/', 'To spend relaxed time with friends.', 'pasar el rato', 'We usually hang out at the park after class.', 'Do you want to ___ at the mall this Saturday?', ['find out', 'pick up'], 'informal'],
  ['xd-a2-pv-3', 'A2', 'phrasal_verb', 'give up', 'phrasal verb', '/ɡɪv ʌp/', 'To stop trying to do something difficult.', 'rendirse', 'Never give up even when a topic feels hard.', 'The puzzle was tricky, but she didn’t ___.', ['get back', 'go on'], 'neutral'],
  ['xd-a2-pv-4', 'A2', 'phrasal_verb', 'pick up', 'phrasal verb', '/pɪk ʌp/', 'To collect someone in a car or lift something.', 'recoger', 'My dad will pick up my sister from practice.', 'Could you ___ some milk on your way home?', ['put away', 'run out'], 'neutral'],
  ['xd-a2-sl-1', 'A2', 'slang', 'chill', 'adjective', '/tʃɪl/', 'Relaxed, calm, and easygoing.', 'relajado / tranquilo', 'Our new English teacher is super chill.', 'Let’s have a ___ weekend and watch movies.', ['stressed', 'strict'], 'informal'],
  ['xd-a2-sl-2', 'A2', 'slang', 'hangry', 'adjective', '/ˈhæŋɡri/', 'Bad-tempered or irritable because you are hungry.', 'de mal humor por hambre', 'Let’s eat soon—I am getting hangry!', 'Sorry I snapped; I was just really ___.', ['sleepy', 'thirsty'], 'informal'],
  ['xd-a2-sl-3', 'A2', 'slang', 'my bad', 'expression', '/maɪ bæd/', 'Used to quickly admit a small mistake.', 'mala mía / mi error', 'Oops, I brought the wrong charger—my bad!', 'Did I take your pen? ___, here it is.', ['my turn', 'no doubt'], 'informal'],
  ['xd-a2-sl-4', 'A2', 'slang', 'for real', 'expression', '/fɔːr riːl/', 'Seriously? / Truly.', 'en serio / de verdad', 'You won two concert tickets? For real?', 'This taco place is ___ the best in town.', ['for sure', 'at least'], 'informal'],
  ['xd-a2-id-1', 'A2', 'idiom', 'piece of cake', 'idiom', '/piːs əv keɪk/', 'Something that is very easy to do.', 'pan comido', 'The vocabulary quiz was a piece of cake!', 'After practicing all week, the test was a ___.', ['cup of tea', 'change of plan'], 'informal'],
  ['xd-a2-id-2', 'A2', 'idiom', 'once in a while', 'idiom', '/wʌns ɪn ə waɪl/', 'Sometimes, but not very often.', 'de vez en cuando', 'We eat pizza once in a while on Fridays.', 'I still visit my old neighborhood ___.', ['all the time', 'right away'], 'neutral'],
  ['xd-a2-id-3', 'A2', 'idiom', 'in a hurry', 'idiom', '/ɪn ə ˈhɜːri/', 'Needing to do something quickly because you have little time.', 'de afán / con prisa', 'Sorry, I can’t talk now—I am in a hurry.', 'She left ___ and forgot her umbrella.', ['on purpose', 'by mistake'], 'neutral'],
  ['xd-a2-id-4', 'A2', 'idiom', 'make up your mind', 'idiom', '/meɪk ʌp jʊr maɪnd/', 'To make a final decision.', 'decidirse', 'Both jackets look great; I can’t make up my mind.', 'We leave in five minutes—please ___!', ['change your mind', 'lose your mind'], 'neutral'],

  // ---------------- B1 ----------------
  ['xd-b1-sl-1', 'B1', 'slang', 'vibe', 'noun', '/vaɪb/', 'The mood or atmosphere of a place or person.', 'vibra / ambiente', 'This study café has such a calm, cozy vibe.', 'I love the creative ___ in our design club.', ['rule', 'schedule'], 'informal'],
  ['xd-b1-sl-2', 'B1', 'slang', 'legit', 'adjective', '/ləˈdʒɪt/', 'Genuine, real, or genuinely impressive.', 'real / brutal / serio', 'That skateboarding trick was legit amazing.', 'Make sure the scholarship website is ___ before applying.', ['fake', 'random'], 'informal'],
  ['xd-b1-sl-3', 'B1', 'slang', 'burnout', 'noun', '/ˈbɜːrnaʊt/', 'Extreme tiredness from working or studying too hard.', 'agotamiento mental', 'Taking short breaks helps students avoid burnout.', 'He studied until 2 a.m. every night and hit total ___.', ['breakthrough', 'warmup'], 'neutral'],
  ['xd-b1-sl-4', 'B1', 'slang', 'ghost', 'verb', '/ɡoʊst/', 'To suddenly stop replying to someone’s messages.', 'dejar de responder / ghostear', 'I hate it when teammates ghost the group chat.', 'Don’t ___ your partner right before the presentation!', ['tag', 'cheer'], 'informal'],
  ['xd-b1-id-1', 'B1', 'idiom', 'on the same page', 'idiom', '/ɒn ðə seɪm peɪdʒ/', 'Having the same understanding or agreement.', 'en la misma sintonía', 'Let’s review the plan so everyone is on the same page.', 'Before we start coding, let’s make sure we are ___.', ['out of the blue', 'behind the scenes'], 'neutral'],
  ['xd-b1-id-2', 'B1', 'idiom', 'break the ice', 'idiom', '/breɪk ði aɪs/', 'To make people feel relaxed when they first meet.', 'romper el hielo', 'The teacher played a quick game to break the ice.', 'Sharing a fun fact is a great way to ___.', ['miss the boat', 'hit the road'], 'neutral'],
  ['xd-b1-id-3', 'B1', 'idiom', 'out of the blue', 'idiom', '/aʊt əv ðə bluː/', 'Unexpectedly, without any warning.', 'de la nada / inesperadamente', 'An old classmate texted me completely out of the blue.', 'The rain started ___ right as we walked outside.', ['on the bright side', 'in the long run'], 'neutral'],
  ['xd-b1-id-4', 'B1', 'idiom', 'in the long run', 'idiom', '/ɪn ðə lɒŋ rʌn/', 'Over a long period of time in the future.', 'a largo plazo', 'Practicing ten minutes daily pays off in the long run.', 'Buying quality shoes saves money ___.', ['at the last minute', 'on the spot'], 'neutral'],

  // ---------------- B2 ----------------
  ['xd-b2-pv-1', 'B2', 'phrasal_verb', 'follow through', 'phrasal verb', '/ˈfɒloʊ θruː/', 'To complete a plan or promise you started.', 'cumplir hasta el final', 'Great leaders don’t just pitch ideas—they follow through.', 'She promised to mentor the juniors and actually did ___.', ['fall behind', 'back down'], 'neutral'],
  ['xd-b2-pv-2', 'B2', 'phrasal_verb', 'narrow down', 'phrasal verb', '/ˈnæroʊ daʊn/', 'To reduce a list of options to the best few.', 'reducir opciones', 'We narrowed down twenty candidates to three finalists.', 'Let’s ___ the university choices to our top three.', ['brush up', 'drag on'], 'neutral'],
  ['xd-b2-pv-3', 'B2', 'phrasal_verb', 'phase out', 'phrasal verb', '/feɪz aʊt/', 'To gradually stop using or producing something.', 'retirar gradualmente', 'The school plans to phase out single-use plastic bottles.', 'Many cities are starting to ___ older diesel buses.', ['roll out', 'scale up'], 'neutral'],
  ['xd-b2-pv-4', 'B2', 'phrasal_verb', 'weigh in', 'phrasal verb', '/weɪ ɪn/', 'To give your opinion in a discussion or debate.', 'opinar / aportar criterio', 'Several teachers weighed in on the new grading policy.', 'Before we vote, I’d like everyone to ___ on the budget.', ['opt out', 'zone out'], 'neutral'],
  ['xd-b2-sl-1', 'B2', 'slang', 'game changer', 'noun', '/ɡeɪm ˈtʃeɪndʒər/', 'Something that completely transforms a situation.', 'punto de inflexión', 'Real-time pronunciation feedback was a total game changer.', 'Switching to modular design proved to be a ___.', ['red flag', 'dead end'], 'informal'],
  ['xd-b2-sl-2', 'B2', 'slang', 'spot-on', 'adjective', '/spɒt ɒn/', 'Completely accurate or exact.', 'exacto / en el clavo', 'Your analysis of the market trend was spot-on.', 'Her British accent in the play was absolutely ___.', ['far-fetched', 'half-baked'], 'informal'],
  ['xd-b2-sl-3', 'B2', 'slang', 'no-brainer', 'noun', '/noʊ ˈbreɪnər/', 'An easy decision that requires almost no thought.', 'decisión obvia', 'Accepting a full scholarship abroad was a no-brainer.', 'With zero extra cost, upgrading to the faster plan is a ___.', ['close call', 'blind spot'], 'informal'],
  ['xd-b2-sl-4', 'B2', 'slang', 'heads-up', 'noun', '/hɛdz ʌp/', 'An advance warning or helpful notice.', 'aviso previo', 'Just a quick heads-up: the deadline moved to Friday.', 'Thanks for the ___—I would have missed the train.', ['wrap-up', 'mix-up'], 'informal'],
  ['xd-b2-sl-5', 'B2', 'slang', 'deep dive', 'noun', '/diːp daɪv/', 'A thorough, detailed examination of a topic.', 'análisis a fondo', 'Tomorrow we’ll do a deep dive into climate economics.', 'The podcast did a fascinating ___ into how memory works.', ['quick fix', 'rough draft'], 'informal'],
  ['xd-b2-id-1', 'B2', 'idiom', 'cut corners', 'idiom', '/kʌt ˈkɔːrnərz/', 'To do something cheaply or carelessly to save time.', 'tomar atajos / hacer algo a medias', 'If you cut corners on testing, bugs show up in production.', 'We won’t ___ on safety just to ship faster.', ['bridge the gap', 'raise the bar'], 'neutral'],
  ['xd-b2-id-2', 'B2', 'idiom', 'raise the bar', 'idiom', '/reɪz ðə bɑːr/', 'To set a higher standard of quality or achievement.', 'subir el nivel', 'Their science fair project really raised the bar for next year.', 'Every release aims to ___ for user experience.', ['draw the line', 'drop the ball'], 'neutral'],
  ['xd-b2-id-3', 'B2', 'idiom', 'silver lining', 'idiom', '/ˈsɪlvər ˈlaɪnɪŋ/', 'A positive aspect inside an otherwise bad situation.', 'el lado bueno', 'Missing the flight was stressful, but the silver lining was meeting an old friend.', 'Even after losing the final, the ___ was how much the team grew.', ['tip of the iceberg', 'elephant in the room'], 'neutral'],
  ['xd-b2-id-4', 'B2', 'idiom', 'get out of hand', 'idiom', '/ɡɛt aʊt əv hænd/', 'To become chaotic or difficult to control.', 'salirse de control', 'The debate got out of hand until the moderator stepped in.', 'Without a clear budget, event costs can quickly ___.', ['get the hang of', 'keep an eye on'], 'neutral'],

  // ---------------- C1 ----------------
  ['xd-c1-pv-1', 'C1', 'phrasal_verb', 'iron out', 'phrasal verb', '/ˈaɪərn aʊt/', 'To resolve minor problems or disagreements smoothly.', 'pulir / resolver detalles', 'We still need to iron out a few contractual details.', 'Both sides met briefly to ___ the remaining kinks.', ['gloss over', 'stumble upon'], 'neutral'],
  ['xd-c1-pv-2', 'C1', 'phrasal_verb', 'gloss over', 'phrasal verb', '/ɡlɒs ˈoʊvər/', 'To treat a serious issue superficially or ignore it.', 'pasar por alto', 'The annual report glossed over the supply-chain delays.', 'Critics argued the spokesperson tried to ___ the risks.', ['delve into', 'spell out'], 'neutral'],
  ['xd-c1-pv-3', 'C1', 'phrasal_verb', 'zero in on', 'phrasal verb', '/ˈzɪroʊ ɪn ɒn/', 'To focus all attention precisely on one target.', 'enfocarse con precisión en', 'Investigators zeroed in on the exact line of faulty code.', 'Let’s ___ the root cause rather than treating symptoms.', ['branch out from', 'drift away from'], 'neutral'],
  ['xd-c1-pv-4', 'C1', 'phrasal_verb', 'double down on', 'phrasal verb', '/ˈdʌbəl daʊn ɒn/', 'To strengthen your commitment to a strategy despite risk.', 'redoblar la apuesta por', 'Instead of retreating, the studio doubled down on quality.', 'They decided to ___ renewable storage research.', ['back out of', 'scale back on'], 'neutral'],
  ['xd-c1-sl-1', 'C1', 'slang', 'move the needle', 'expression', '/muːv ðə ˈniːdəl/', 'To make a noticeable, measurable difference.', 'hacer una diferencia real', 'Small tweaks won’t move the needle—we need a bolder redesign.', 'Focus on initiatives that genuinely ___ for learners.', ['miss the mark', 'spin your wheels'], 'informal'],
  ['xd-c1-sl-2', 'C1', 'slang', 'elephant in the room', 'idiom', '/ˈɛlɪfənt ɪn ðə ruːm/', 'An obvious major issue everyone avoids discussing.', 'el problema obvio que nadie menciona', 'Let’s address the elephant in the room: our retention dropped.', 'Budget cuts were the ___ throughout the entire summit.', ['needle in a haystack', 'storm in a teacup'], 'neutral'],
  ['xd-c1-sl-3', 'C1', 'slang', 'sanity check', 'noun', '/ˈsænəti tʃɛk/', 'A quick test to verify an idea or number makes sense.', 'verificación rápida de sentido común', 'Can you give my financial model a quick sanity check?', 'Before launching the campaign, let’s run a ___ on the copy.', ['reality show', 'blind test'], 'informal'],
  ['xd-c1-sl-4', 'C1', 'slang', 'baked in', 'adjective', '/beɪkt ɪn/', 'Already included or built permanently into a system.', 'ya integrado / descontado', 'Privacy protections are baked in from day one.', 'Investors say the interest-rate cut is already ___ to prices.', ['phased out', 'tacked on'], 'informal'],
  ['xd-c1-id-1', 'C1', 'idiom', 'play devil’s advocate', 'idiom', '/pleɪ ˈdɛvəlz ˈædvəkət/', 'To argue the opposite view to test how strong an idea is.', 'hacer de abogado del diablo', 'Let me play devil’s advocate: what if demand slows next quarter?', 'She loves to ___ during strategy sessions to spot blind spots.', ['jump on the bandwagon', 'bury the hatchet'], 'neutral'],
  ['xd-c1-id-2', 'C1', 'idiom', 'read between the lines', 'idiom', '/riːd bɪˈtwiːn ðə laɪnz/', 'To detect an unstated meaning hidden in someone’s words.', 'leer entre líneas', 'If you read between the lines, they are hesitant about the merger.', 'Diplomats must constantly ___ during press briefings.', ['speak off the cuff', 'call it a day'], 'neutral'],
  ['xd-c1-id-3', 'C1', 'idiom', 'diminishing returns', 'noun phrase', '/dɪˈmɪnɪʃɪŋ rɪˈtɜːrnz/', 'The point where extra effort produces smaller and smaller gains.', 'rendimientos decrecientes', 'Cramming past midnight quickly hits diminishing returns.', 'Adding more meetings led to ___ in team productivity.', ['economies of scale', 'collateral damage'], 'formal'],

  // ---------------- C2 ----------------
  ['xd-c2-pv-1', 'C2', 'phrasal_verb', 'paper over', 'phrasal verb', '/ˈpeɪpər ˈoʊvər/', 'To hide a serious flaw with a superficial fix.', 'maquillar un problema profundo', 'A polished apology cannot paper over governance failures.', 'Short-term subsidies merely ___ structural deficits.', ['ferret out', 'usher in'], 'formal'],
  ['xd-c2-pv-2', 'C2', 'phrasal_verb', 'usher in', 'phrasal verb', '/ˈʌʃər ɪn/', 'To mark the beginning of a significant new era or change.', 'inaugurar una nueva era', 'The treaty helped usher in a decade of cross-border research.', 'Adaptive tutors may ___ a new paradigm in personalized education.', ['ward off', 'peter out'], 'formal'],
  ['xd-c2-pv-3', 'C2', 'phrasal_verb', 'ferret out', 'phrasal verb', '/ˈfɛrɪt aʊt/', 'To uncover hidden facts through persistent investigation.', 'sacar a la luz investigando', 'Auditors managed to ferret out the accounting discrepancy.', 'Investigative reporters worked for months to ___ the source.', ['gloss over', 'brush off'], 'neutral'],
  ['xd-c2-pv-4', 'C2', 'phrasal_verb', 'peter out', 'phrasal verb', '/ˈpiːtər aʊt/', 'To gradually weaken and come to an end.', 'ir perdiendo fuerza hasta agotarse', 'Initial enthusiasm for the policy began to peter out by autumn.', 'Without sustained mentorship, volunteer drives often ___.', ['snowball into', 'ramp up'], 'neutral'],
  ['xd-c2-pv-5', 'C2', 'phrasal_verb', 'shore up', 'phrasal verb', '/ʃɔːr ʌp/', 'To strengthen something vulnerable to prevent collapse.', 'apuntalar / reforzar', 'The central bank acted swiftly to shore up market confidence.', 'New fellowships were created to ___ rural hospital staffing.', ['whittle down', 'wind down'], 'formal'],
  ['xd-c2-sl-1', 'C2', 'slang', 'steelman', 'verb', '/ˈstiːlmæn/', 'To present the strongest possible version of an opponent’s argument.', 'fortalecer el argumento contrario antes de debatirlo', 'Before critiquing the bill, let’s steelman its core premise.', 'Great debaters ___ opposing views instead of attacking caricatures.', ['strawman', 'stonewall'], 'neutral'],
  ['xd-c2-sl-2', 'C2', 'slang', 'bikeshedding', 'noun', '/ˈbaɪkʃɛdɪŋ/', 'Spending disproportionate time debating trivial details.', 'perder tiempo en detalles triviales', 'We spent an hour on button shades—classic bikeshedding.', 'Good chairs recognize ___ early and steer back to strategy.', ['gatekeeping', 'bootstrapping'], 'informal'],
  ['xd-c2-sl-3', 'C2', 'slang', 'red herring', 'noun', '/rɛd ˈhɛrɪŋ/', 'A misleading clue or distraction from the real issue.', 'pista falsa / distracción', 'The debate over dress codes was a convenient red herring.', 'Do not let a rhetorical ___ derail the core audit.', ['silver bullet', 'litmus test'], 'neutral'],
  ['xd-c2-sl-4', 'C2', 'slang', 'litmus test', 'noun', '/ˈlɪtməs tɛst/', 'A single decisive indicator of true character or quality.', 'prueba de fuego', 'Crisis communication is the ultimate litmus test of leadership.', 'Consistent execution became the ___ for renewal.', ['wild card', 'gray area'], 'neutral'],
  ['xd-c2-id-1', 'C2', 'idiom', 'Pyrrhic victory', 'idiom', '/ˈpɪrɪk ˈvɪktəri/', 'A victory won at such high cost it feels like a defeat.', 'victoria pírrica', 'Winning the price war while exhausting reserves proved a Pyrrhic victory.', 'Passing the vote at the cost of the coalition was a ___.', ['watershed moment', 'fait accompli'], 'formal'],
  ['xd-c2-id-2', 'C2', 'idiom', 'cut both ways', 'idiom', '/kʌt boʊθ weɪz/', 'To have both positive and negative consequences simultaneously.', 'ser un arma de doble filo', 'Algorithmic curation cuts both ways: effortless discovery, narrower horizons.', 'Radical transparency can ___ during delicate negotiations.', ['fall by the wayside', 'beg the question'], 'neutral'],
  ['xd-c2-id-3', 'C2', 'idiom', 'beg the question', 'idiom', '/bɛɡ ðə ˈkwɛstʃən/', 'To assume the truth of the very point you are trying to prove.', 'caer en petición de principio', 'Saying the rule is fair because it is official begs the question.', 'His circular defense seemed to ___ rather than address evidence.', ['split hairs', 'toe the line'], 'formal'],
]);
