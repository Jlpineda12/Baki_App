import type {
  ListeningTrack,
  PracticeLevel,
  ReadingPassage,
  SpeakingTopic,
  WritingPrompt,
} from './types.js';
import { dayNumberFromKey, localDateKey } from './daily-drops.js';
import { pickNonRepeatingByDay } from './daily-rotation.js';
import { EXPERIENCE_LISTENING_TRACKS, EXPERIENCE_SPEAKING_TOPICS, EXPERIENCE_WRITING_PROMPTS } from './experience-bank.js';
import {
  EXPANDED_LISTENING_TRACKS,
  EXPANDED_READING_PASSAGES,
  EXPANDED_SPEAKING_TOPICS,
  EXPANDED_WRITING_PROMPTS,
} from './banks/expanded-practice-skills.js';
import { UNIT_LISTENING_TRACKS, UNIT_READING_PASSAGES, UNIT_SPEAKING_TOPICS, UNIT_WRITING_PROMPTS } from '../units/index.js';

/* ------------------------------------------------------------------ */
/* SPEAKING                                                            */
/* ------------------------------------------------------------------ */

export const SPEAKING_TOPICS: SpeakingTopic[] = [
  {
    id: 'sp-typical-day',
    level: 'A2',
    emoji: '☀️',
    title: 'Your typical day',
    promptEn: 'Describe a normal day in your life, from the moment you wake up until you go to bed.',
    guidingQuestions: [
      'What time do you usually get up?',
      'What do you do in the morning and in the afternoon?',
      'What is your favourite part of the day? Why?',
    ],
    usefulPhrases: ['First of all,', 'After that,', 'Usually / Sometimes', 'In the evening,'],
    targetWords: ['usually', 'commute', 'after that', 'relax'],
    suggestedSeconds: 60,
  },
  {
    id: 'sp-weekend',
    level: 'A2',
    emoji: '🎉',
    title: 'Last weekend',
    promptEn: 'Tell me what you did last weekend. Did anything unexpected happen?',
    guidingQuestions: [
      'Where did you go and who were you with?',
      'What was the best moment?',
      'Did you end up doing something you did not plan?',
    ],
    usefulPhrases: ['On Saturday, I…', 'Then we…', 'In the end,', 'It was really…'],
    targetWords: ['ended up', 'went', 'had', 'actually'],
    suggestedSeconds: 60,
  },
  {
    id: 'sp-learning-english',
    level: 'B1',
    emoji: '🗣️',
    title: 'Learning English',
    promptEn: 'Why are you learning English, and what do you find most difficult about it?',
    guidingQuestions: [
      'How will English help you in your life or career?',
      'What do you struggle with the most?',
      'What strategies help you improve?',
    ],
    usefulPhrases: ['The main reason is…', 'I struggle with…', 'What helps me most is…', 'To be honest,'],
    targetWords: ['struggle', 'improve', 'figure out', 'achieve'],
    suggestedSeconds: 75,
  },
  {
    id: 'sp-travel-story',
    level: 'B1',
    emoji: '✈️',
    title: 'A memorable trip',
    promptEn: 'Tell the story of a trip you will never forget. What made it so special?',
    guidingQuestions: [
      'Where did you go and when?',
      'What happened that you did not expect?',
      'Would you go back? Why or why not?',
    ],
    usefulPhrases: ['A few years ago,', 'The best part was…', 'Suddenly,', 'Looking back,'],
    targetWords: ['wander', 'ended up', 'unforgettable', 'eventually'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-remote-work',
    level: 'B1',
    emoji: '💻',
    title: 'Working from home',
    promptEn: 'Is working from home better than working in an office? Give your opinion with reasons.',
    guidingQuestions: [
      'What are the advantages of remote work?',
      'What are the disadvantages?',
      'What would be your ideal situation?',
    ],
    usefulPhrases: ['In my opinion,', 'On the one hand…, on the other hand…', 'For example,', 'Overall,'],
    targetWords: ['commute', 'workload', 'reliable', 'cope with'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-tech-habits',
    level: 'B1',
    emoji: '📱',
    title: 'Phones and habits',
    promptEn: 'How much do you use your phone every day? Do you think we rely on technology too much?',
    guidingQuestions: [
      'Which apps do you use the most?',
      'Have you ever tried a digital detox?',
      'What rules would you set for yourself?',
    ],
    usefulPhrases: ['I have to admit that…', 'Most of the time,', 'It depends on…', 'I would say that…'],
    targetWords: ['rely on', 'overwhelmed', 'actually', 'habit'],
    suggestedSeconds: 75,
  },
  {
    id: 'sp-job-interview',
    level: 'B2',
    emoji: '💼',
    title: 'Job interview: tell me about yourself',
    promptEn:
      'Imagine you are in a job interview. Answer: "Tell me about yourself and why you are a good fit for this role."',
    guidingQuestions: [
      'What is your background?',
      'What are your key strengths, with an example?',
      'What do you want to achieve in your next role?',
    ],
    usefulPhrases: ['I have a background in…', 'One of my strengths is…', 'For instance,', 'I am eager to…'],
    targetWords: ['reliable', 'resourceful', 'eager', 'achieve'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-problem-solved',
    level: 'B2',
    emoji: '🧠',
    title: 'A problem you solved',
    promptEn: 'Describe a difficult problem you faced (at work, school or home) and how you solved it.',
    guidingQuestions: [
      'What was the situation?',
      'What options did you consider?',
      'What did you learn from it?',
    ],
    usefulPhrases: ['The challenge was that…', 'I decided to…', 'As a result,', 'If I had to do it again,'],
    targetWords: ['figure out', 'come up with', 'cope with', 'eventually'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-city-life',
    level: 'B2',
    emoji: '🏙️',
    title: 'City or countryside?',
    promptEn: 'Would you rather live in a big city or in the countryside? Compare both options.',
    guidingQuestions: [
      'What does each place offer?',
      'How would your daily routine change?',
      'Where do you see yourself in ten years?',
    ],
    usefulPhrases: ['Whereas…', 'Compared to…', 'The main drawback is…', 'All things considered,'],
    targetWords: ['thrive', 'commute', 'cost an arm and a leg', 'peaceful'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-social-media',
    level: 'C1',
    emoji: '🌐',
    title: 'Social media and society',
    promptEn:
      'Has social media done more harm than good? Present a balanced argument and reach a conclusion.',
    guidingQuestions: [
      'How has it changed the way we communicate?',
      'What effects does it have on mental health and politics?',
      'What responsibility do platforms have?',
    ],
    usefulPhrases: ['It could be argued that…', 'Nevertheless,', 'This raises the question of…', 'To sum up,'],
    targetWords: ['nevertheless', 'acknowledge', 'overwhelmed', 'thrive'],
    suggestedSeconds: 120,
  },
  {
    id: 'sp-ai-future',
    level: 'C1',
    emoji: '🤖',
    title: 'AI and the future of work',
    promptEn: 'How will artificial intelligence change jobs in your field over the next decade?',
    guidingQuestions: [
      'Which tasks will be automated?',
      'Which human skills will become more valuable?',
      'How are you preparing for these changes?',
    ],
    usefulPhrases: ['I anticipate that…', 'It is likely that…', 'On top of that,', 'Ultimately,'],
    targetWords: ['rely on', 'acknowledge', 'thrive', 'resourceful'],
    suggestedSeconds: 120,
  },
  {
    id: 'sp-food',
    level: 'A2',
    emoji: '🍲',
    title: 'Your favourite food',
    promptEn: 'What is your favourite dish? Describe it and explain why you love it.',
    guidingQuestions: [
      'What ingredients does it have?',
      'Who makes it best?',
      'When do you usually eat it?',
    ],
    usefulPhrases: ['My favourite dish is…', 'It is made with…', 'It reminds me of…', 'I usually eat it…'],
    targetWords: ['delicious', 'picky', 'usually', 'recipe'],
    suggestedSeconds: 60,
  },
  {
    id: 'sp-a1-introduce-yourself',
    level: 'A1',
    emoji: '🙋‍♂️',
    title: 'Meet & greet: Who are you?',
    promptEn: 'Say hello! Tell me your name, where you are from, what you do, and one thing you love doing on weekends.',
    guidingQuestions: [
      'What is your name and city?',
      'Do you study or work?',
      'What do you like doing in your free time?',
    ],
    usefulPhrases: ['Hi, my name is…', 'I am from…', 'I work as a…', 'On weekends, I love…'],
    targetWords: ['from', 'usually', 'weekend', 'enjoy'],
    suggestedSeconds: 45,
  },
  {
    id: 'sp-a1-order-coffee',
    level: 'A1',
    emoji: '☕',
    title: 'Ordering at a café',
    promptEn: 'Imagine you are at a coffee shop in New York. Order a drink, something to eat, and ask for the price.',
    guidingQuestions: [
      'What drink and size would you like?',
      'Is it for here or to go?',
      'How would you like to pay?',
    ],
    usefulPhrases: ['Can I get a…', 'For here / to go, please', 'How much is that?', 'Can I pay by card?'],
    targetWords: ['please', 'to go', 'iced', 'card'],
    suggestedSeconds: 45,
  },
  {
    id: 'sp-a1-family-friends',
    level: 'A1',
    emoji: '👨‍👩‍👧',
    title: 'Your favourite person',
    promptEn: 'Tell me about a family member or your best friend. Who are they and why are they special to you?',
    guidingQuestions: [
      'What is their name and how old are they?',
      'What do they look like or what is their personality?',
      'What do you do together?',
    ],
    usefulPhrases: ['My best friend is…', 'He/She is … years old', 'We always…', 'He/She is very kind'],
    targetWords: ['funny', 'together', 'always', 'kind'],
    suggestedSeconds: 45,
  },
  {
    id: 'sp-a2-hotel-checkin',
    level: 'A2',
    emoji: '🏨',
    title: 'Checking into a hotel',
    promptEn: 'You just arrived at a hotel in London. Check in, ask about breakfast hours, and ask for the Wi-Fi password.',
    guidingQuestions: [
      'What name is the reservation under?',
      'What time is breakfast served?',
      'Could you get a quiet room or late check-out?',
    ],
    usefulPhrases: ['I have a reservation under…', 'What time is breakfast?', 'Could I have…', 'Thank you so much'],
    targetWords: ['reservation', 'breakfast', 'floor', 'password'],
    suggestedSeconds: 60,
  },
  {
    id: 'sp-a2-last-weekend',
    level: 'A2',
    emoji: '🎉',
    title: 'How was your weekend?',
    promptEn: 'Tell a coworker what you did last weekend, where you went, and who you spent time with.',
    guidingQuestions: [
      'Did you stay home or go out?',
      'What was the best moment of the weekend?',
      'Did anything funny or unexpected happen?',
    ],
    usefulPhrases: ['On Saturday morning, I…', 'We ended up…', 'It was really fun because…', 'Next weekend I want to…'],
    targetWords: ['ended up', 'hang out', 'chill', 'awesome'],
    suggestedSeconds: 60,
  },
  {
    id: 'sp-b1-standup-update',
    level: 'B1',
    emoji: '💻',
    title: 'Daily Stand-up Update',
    promptEn: 'Give a 60-second daily update to your team: what you finished yesterday, what you are working on today, and any blockers.',
    guidingQuestions: [
      'What task did you wrap up yesterday?',
      'What is your main priority today?',
      'Do you need help from anyone on the team?',
    ],
    usefulPhrases: ['Yesterday I wrapped up…', 'Today my focus is…', 'I need to figure out…', 'Could we sync after the call?'],
    targetWords: ['figure out', 'deadline', 'follow up', 'on track'],
    suggestedSeconds: 75,
  },
  {
    id: 'sp-b1-doctor-visit',
    level: 'B1',
    emoji: '🩺',
    title: 'At the doctor’s office',
    promptEn: 'You have been feeling under the weather for three days while traveling. Explain your symptoms to a doctor.',
    guidingQuestions: [
      'When did the symptoms start?',
      'How do you feel right now?',
      'What questions do you have about the treatment?',
    ],
    usefulPhrases: ['I have been feeling…', 'It started three days ago', 'Every time I…', 'Should I avoid…?'],
    targetWords: ['under the weather', 'since', 'headache', 'recover'],
    suggestedSeconds: 75,
  },
  {
    id: 'sp-b2-salary-negotiation',
    level: 'B2',
    emoji: '💼',
    title: 'Negotiating a salary offer',
    promptEn: 'A company just offered you a job, but the salary is 10% below your expectation. Respond professionally and negotiate.',
    guidingQuestions: [
      'How do you express enthusiasm for the role first?',
      'Why does your experience justify a higher base salary?',
      'What compromise or alternative benefits would you accept?',
    ],
    usefulPhrases: ['I’m thrilled about the offer; however…', 'Given my track record in…', 'Is there room to…', 'We could meet halfway by…'],
    targetWords: ['compromise', 'leverage', 'reliable', 'trade-off'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-b2-startup-pitch',
    level: 'B2',
    emoji: '🚀',
    title: '60-second Elevator Pitch',
    promptEn: 'Pitch an app, business idea, or project you care about in 60–90 seconds to convince an investor or manager.',
    guidingQuestions: [
      'What painful problem does it solve?',
      'How does your solution work differently?',
      'Why is now the right time?',
    ],
    usefulPhrases: ['Right now, millions of people struggle with…', 'Our solution streamlines…', 'What makes this a game-changer is…'],
    targetWords: ['game-changer', 'streamline', 'bottleneck', 'come up with'],
    suggestedSeconds: 90,
  },
  {
    id: 'sp-c1-leadership-conflict',
    level: 'C1',
    emoji: '🤝',
    title: 'Resolving a team conflict',
    promptEn: 'Two senior members of your team strongly disagree on a project direction. Explain how you would mediate and align them.',
    guidingQuestions: [
      'How do you acknowledge both perspectives without taking sides unfairly?',
      'What criteria would you use to make the final call?',
      'How do you keep everyone on the same page afterward?',
    ],
    usefulPhrases: ['First, I would hear both sides out…', 'While both approaches have merit…', 'Ultimately, we need to align on…'],
    targetWords: ['iron out', 'on the same page', 'candid', 'acknowledge'],
    suggestedSeconds: 120,
  },
  {
    id: 'sp-c1-burnout-culture',
    level: 'C1',
    emoji: '🔥',
    title: 'Ambition vs. Burnout',
    promptEn: 'Can high-performing professionals achieve ambitious career goals without burning out? Share your perspective.',
    guidingQuestions: [
      'Why has "hustle culture" become so normalized?',
      'What boundaries actually work in demanding industries?',
      'How should companies measure real productivity?',
    ],
    usefulPhrases: ['There is a fine line between…', 'In the long run,', 'Unless organizations rethink…', 'All things considered,'],
    targetWords: ['burn out', 'overwhelmed', 'sustainable', 'thrive'],
    suggestedSeconds: 120,
  },
  {
    id: 'sp-c2-ethical-dilemma',
    level: 'C2',
    emoji: '⚖️',
    title: 'Algorithmic curation & free will',
    promptEn: 'To what extent do recommendation algorithms shape human desires rather than merely reflecting them? Argue with nuance.',
    guidingQuestions: [
      'Where does convenience end and subtle manipulation begin?',
      'What is the strongest counterargument to your position?',
      'How should society balance hyper-personalization with autonomy?',
    ],
    usefulPhrases: ['It would be naive to assume…', 'Not only does this reshape…, but it also…', 'Paradoxically,', 'Upon closer scrutiny,'],
    targetWords: ['compelling', 'trade-off', 'nevertheless', 'candid'],
    suggestedSeconds: 120,
  },
  {
    id: 'sp-c2-crisis-response',
    level: 'C2',
    emoji: '🎙️',
    title: 'Executive Press Briefing',
    promptEn: 'As CEO, address the press after a major 12-hour service outage. Reassure customers and investors with candor and authority.',
    guidingQuestions: [
      'How do you take unequivocal ownership without causing panic?',
      'What root causes and structural safeguards will you highlight?',
      'How will you rebuild long-term trust?',
    ],
    usefulPhrases: ['First and foremost, we take full ownership…', 'We have already spearheaded a root-cause audit…', 'Going forward, we will never cut corners on…'],
    targetWords: ['spearhead', 'cut corners', 'candid', 'reliable'],
    suggestedSeconds: 120,
  },
];

/* ------------------------------------------------------------------ */
/* LISTENING                                                           */
/* ------------------------------------------------------------------ */

export const LISTENING_TRACKS: ListeningTrack[] = [
  {
    id: 'li-coffee-shop',
    level: 'A2',
    emoji: '☕',
    title: 'At the coffee shop',
    contextEs: 'Un cliente pide en una cafetería. Escucha qué pide y cuánto paga.',
    segments: [
      { speaker: 'A', text: 'Hi there! What can I get for you today?' },
      { speaker: 'B', text: "Hi! Can I have a large latte with oat milk, please?" },
      { speaker: 'A', text: 'Sure. Anything to eat? The banana bread is fresh this morning.' },
      { speaker: 'B', text: "Oh, that sounds good. I'll take a slice. How much is that?" },
      { speaker: 'A', text: "That's seven dollars and fifty cents. Is it for here or to go?" },
      { speaker: 'B', text: "To go, please. I'm already late for work." },
    ],
    questions: [
      {
        question: 'What kind of milk does the customer want?',
        options: ['Whole milk', 'Oat milk', 'Almond milk', 'No milk'],
        answerIndex: 1,
        explanationEn: 'The customer asks for "a large latte with oat milk".',
      },
      {
        question: 'How much does the customer pay?',
        options: ['$5.70', '$7.15', '$7.50', '$17.50'],
        answerIndex: 2,
        explanationEn: '"Seven dollars and fifty cents" = $7.50.',
      },
      {
        question: 'Why does the customer want the order "to go"?',
        options: ['The café is full', 'They are late for work', 'They do not like the café', 'It is raining'],
        answerIndex: 1,
        explanationEn: 'They say "I\'m already late for work."',
      },
    ],
    dictation: [
      'Can I have a large latte with oat milk, please?',
      'Is it for here or to go?',
    ],
  },
  {
    id: 'li-voicemail',
    level: 'B1',
    emoji: '📞',
    title: 'A voicemail from your colleague',
    contextEs: 'Tu compañera Emma te deja un mensaje de voz sobre una reunión.',
    segments: [
      {
        speaker: 'Narrator',
        text:
          "Hi, it's Emma. I'm calling about tomorrow's meeting with the client. They've asked us to put it off until Thursday, because their manager is travelling. So it's now Thursday at ten thirty, not Wednesday at nine. Could you update the slides and send them to me by Wednesday afternoon? Oh, and we'll meet in room four, not on Zoom. Call me back if you have any questions. Thanks!",
      },
    ],
    questions: [
      {
        question: 'Why was the meeting moved?',
        options: [
          'Emma is ill',
          "The client's manager is travelling",
          'The room is not available',
          'The slides are not ready',
        ],
        answerIndex: 1,
        explanationEn: 'Emma says the client\'s manager "is travelling".',
      },
      {
        question: 'When is the new meeting?',
        options: ['Wednesday at 9:00', 'Wednesday at 10:30', 'Thursday at 10:30', 'Thursday at 9:00'],
        answerIndex: 2,
        explanationEn: '"It\'s now Thursday at ten thirty."',
      },
      {
        question: 'What does Emma ask you to do?',
        options: [
          'Book a Zoom call',
          'Update the slides and send them by Wednesday afternoon',
          'Call the client',
          'Cancel the meeting',
        ],
        answerIndex: 1,
        explanationEn: 'She asks you to "update the slides and send them to me by Wednesday afternoon".',
      },
    ],
    dictation: [
      "They've asked us to put it off until Thursday.",
      'Call me back if you have any questions.',
    ],
  },
  {
    id: 'li-weekend-plans',
    level: 'B1',
    emoji: '🏕️',
    title: 'Weekend plans',
    contextEs: 'Dos amigos hacen planes para el fin de semana. ¿Qué deciden al final?',
    segments: [
      { speaker: 'A', text: 'Are you still up for the hiking trip on Saturday?' },
      { speaker: 'B', text: "Honestly, I'm not sure. The forecast says it's going to rain all day." },
      { speaker: 'A', text: 'Oh no. Should we go on Sunday instead?' },
      { speaker: 'B', text: "Sunday works for me, but I have to be back by six. I've got a family dinner." },
      { speaker: 'A', text: "No problem. Let's leave early, around seven, and we'll be back in the afternoon." },
      { speaker: 'B', text: "Perfect. I'll bring the snacks if you drive." },
    ],
    questions: [
      {
        question: 'Why don’t they go on Saturday?',
        options: ['B is working', 'It is going to rain', 'The car is broken', 'A is sick'],
        answerIndex: 1,
        explanationEn: 'The forecast says it\'s going to rain all day.',
      },
      {
        question: 'Why does B need to be back by six?',
        options: ['A football match', 'A family dinner', 'An exam', 'A date'],
        answerIndex: 1,
        explanationEn: '"I\'ve got a family dinner."',
      },
      {
        question: 'Who is going to drive?',
        options: ['Speaker A', 'Speaker B', 'They will take the bus', 'B’s family'],
        answerIndex: 0,
        explanationEn: 'B says "I\'ll bring the snacks if you drive", so A drives.',
      },
    ],
    dictation: [
      'The forecast says it’s going to rain all day.',
      "Let's leave early, around seven.",
    ],
  },
  {
    id: 'li-podcast-sleep',
    level: 'B2',
    emoji: '😴',
    title: 'Podcast: why we need sleep',
    contextEs: 'Fragmento de un pódcast de divulgación sobre el sueño.',
    segments: [
      {
        speaker: 'Narrator',
        text:
          "Most adults need between seven and nine hours of sleep a night, yet around a third of us regularly get less than that. While we sleep, the brain sorts through the day's information, deciding what to keep and what to throw away. That's why students who sleep well after studying tend to remember more than those who stay up all night. Lack of sleep doesn't just make us tired; it affects our mood, our immune system, and even our ability to make sensible decisions. The good news is that small changes, like keeping a regular schedule and avoiding screens before bed, can make a real difference.",
      },
    ],
    questions: [
      {
        question: 'How many adults regularly sleep less than they need?',
        options: ['Around a quarter', 'Around a third', 'Around half', 'Most adults'],
        answerIndex: 1,
        explanationEn: '"Around a third of us regularly get less than that."',
      },
      {
        question: 'According to the speaker, what does the brain do during sleep?',
        options: [
          'It stops working completely',
          'It decides which information to keep',
          'It creates new muscles',
          'It produces caffeine',
        ],
        answerIndex: 1,
        explanationEn: 'The brain "sorts through the day\'s information, deciding what to keep and what to throw away".',
      },
      {
        question: 'Which tip is mentioned?',
        options: [
          'Drinking warm milk',
          'Exercising at night',
          'Avoiding screens before bed',
          'Sleeping in the afternoon',
        ],
        answerIndex: 2,
        explanationEn: 'The speaker mentions "keeping a regular schedule and avoiding screens before bed".',
      },
    ],
    dictation: [
      'Most adults need between seven and nine hours of sleep a night.',
      'Small changes can make a real difference.',
    ],
  },
  {
    id: 'li-airport',
    level: 'B1',
    emoji: '🛫',
    title: 'Airport announcement',
    contextEs: 'Un anuncio en el aeropuerto sobre un vuelo a Londres.',
    segments: [
      {
        speaker: 'Narrator',
        text:
          "Good afternoon, ladies and gentlemen. This is an announcement for passengers on flight BA two four seven to London Heathrow. Due to bad weather, this flight has been delayed by approximately forty-five minutes. The new departure time is five fifteen p.m. Boarding will now take place at gate twelve, not gate eight. We apologise for any inconvenience and thank you for your patience.",
      },
    ],
    questions: [
      {
        question: 'Why is the flight delayed?',
        options: ['A technical problem', 'Bad weather', 'A strike', 'A missing pilot'],
        answerIndex: 1,
        explanationEn: '"Due to bad weather, this flight has been delayed."',
      },
      {
        question: 'What is the new departure time?',
        options: ['4:30 p.m.', '5:15 p.m.', '5:50 p.m.', '4:45 p.m.'],
        answerIndex: 1,
        explanationEn: '"The new departure time is five fifteen p.m."',
      },
      {
        question: 'Where will boarding take place?',
        options: ['Gate 8', 'Gate 12', 'Gate 2', 'Gate 47'],
        answerIndex: 1,
        explanationEn: '"Boarding will now take place at gate twelve, not gate eight."',
      },
    ],
    dictation: [
      'This flight has been delayed by approximately forty-five minutes.',
      'We apologise for any inconvenience.',
    ],
  },
  {
    id: 'li-a1-coffee-shop',
    level: 'A1',
    emoji: '🥐',
    title: 'At the bakery counter',
    contextEs: 'Un cliente pide desayuno en una cafetería de Nueva York.',
    segments: [
      { speaker: 'A', text: 'Good morning! Can I get a small cappuccino and a warm chocolate croissant, please?' },
      { speaker: 'B', text: 'Sure! Would you like regular milk or oat milk in your cappuccino?' },
      { speaker: 'A', text: 'Oat milk, please. And how much is everything?' },
      { speaker: 'B', text: 'That will be eight dollars and fifty cents. Are you paying by cash or card?' },
      { speaker: 'A', text: 'By card. Here you go!' },
    ],
    questions: [
      {
        question: 'What kind of milk does the customer choose?',
        options: ['Regular milk', 'Almond milk', 'Oat milk', 'No milk'],
        answerIndex: 2,
        explanationEn: 'The customer says: "Oat milk, please."',
      },
      {
        question: 'How much does the breakfast cost?',
        options: ['$6.50', '$8.50', '$8.15', '$10.50'],
        answerIndex: 1,
        explanationEn: '"That will be eight dollars and fifty cents."',
      },
      {
        question: 'How does the customer pay?',
        options: ['Cash', 'By card', 'Mobile transfer', 'Gift card'],
        answerIndex: 1,
        explanationEn: 'The customer answers: "By card."',
      },
    ],
    dictation: [
      'Can I get a small cappuccino, please?',
      'Are you paying by cash or card?',
    ],
  },
  {
    id: 'li-a1-directions',
    level: 'A1',
    emoji: '🗺️',
    title: 'Asking for directions',
    contextEs: 'Una turista pregunta cómo llegar a la estación de metro más cercana.',
    segments: [
      { speaker: 'A', text: 'Excuse me, is there a subway station near here?' },
      { speaker: 'B', text: 'Yes! Walk straight ahead for two blocks and turn left at the pharmacy.' },
      { speaker: 'A', text: 'Turn left at the pharmacy. Got it! How long does it take to walk there?' },
      { speaker: 'B', text: 'Only about five minutes. It is right next to the big park.' },
    ],
    questions: [
      {
        question: 'Where should the tourist turn left?',
        options: ['At the supermarket', 'At the pharmacy', 'At the hotel', 'At the library'],
        answerIndex: 1,
        explanationEn: '"Turn left at the pharmacy."',
      },
      {
        question: 'How long does it take to walk to the station?',
        options: ['Two minutes', 'Five minutes', 'Ten minutes', 'Fifteen minutes'],
        answerIndex: 1,
        explanationEn: '"Only about five minutes."',
      },
    ],
    dictation: [
      'Is there a subway station near here?',
      'It is right next to the big park.',
    ],
  },
  {
    id: 'li-b2-tech-standup',
    level: 'B2',
    emoji: '💻',
    title: 'Product launch bottleneck',
    contextEs: 'Dos líderes de producto analizan por qué se retrasó el lanzamiento de una app.',
    segments: [
      { speaker: 'A', text: 'We need to iron out the payment gateway bug before we push the update live on Friday.' },
      { speaker: 'B', text: 'Agreed. The QA team narrowed down the issue to users paying with international cards.' },
      { speaker: 'A', text: 'Can engineering fix it by tomorrow afternoon, or should we put off the marketing campaign?' },
      { speaker: 'B', text: 'They’re confident they can deploy a patch tonight, so we don’t need to postpone the campaign.' },
    ],
    questions: [
      {
        question: 'Who is affected by the bug?',
        options: [
          'All users on Android',
          'Users paying with international cards',
          'Only free-trial users',
          'Employees logging in from home',
        ],
        answerIndex: 1,
        explanationEn: '"The QA team narrowed down the issue to users paying with international cards."',
      },
      {
        question: 'Will they postpone the marketing campaign?',
        options: [
          'Yes, until next month',
          'No, because a patch will be deployed tonight',
          'Yes, they cancelled it completely',
          'They haven’t talked to engineering yet',
        ],
        answerIndex: 1,
        explanationEn: '"They’re confident they can deploy a patch tonight, so we don’t need to postpone."',
      },
    ],
    dictation: [
      'We need to iron out the payment gateway bug.',
      'We don’t need to postpone the campaign.',
    ],
  },
  {
    id: 'li-c1-keynote',
    level: 'C1',
    emoji: '🎙️',
    title: 'Keynote: The attention economy',
    contextEs: 'Extracto de una conferencia sobre enfoque profundo y productividad moderna.',
    segments: [
      {
        speaker: 'Narrator',
        text:
          'We live in an era where our attention is constantly fragmented by algorithmic notifications. Every time you switch from a complex task to check a message, your brain pays a cognitive switching cost that can last up to twenty minutes. Consequently, professionals who cultivate deep, uninterrupted focus have a massive competitive advantage. Rather than relying on willpower alone, high performers design environments where distractions are removed by default.',
      },
    ],
    questions: [
      {
        question: 'What happens when you switch tasks to check a message?',
        options: [
          'Your brain immediately works faster',
          'You pay a cognitive switching cost that can last up to 20 minutes',
          'You save time on emails',
          'Your memory capacity doubles',
        ],
        answerIndex: 1,
        explanationEn: '"Your brain pays a cognitive switching cost that can last up to twenty minutes."',
      },
      {
        question: 'How do high performers avoid distractions?',
        options: [
          'They rely solely on willpower',
          'They design environments that remove distractions by default',
          'They work twenty hours a day',
          'They never use computers',
        ],
        answerIndex: 1,
        explanationEn: '"Rather than relying on willpower alone, high performers design environments where distractions are removed by default."',
      },
    ],
    dictation: [
      'Professionals who cultivate deep focus have a competitive advantage.',
      'Distractions are removed by default.',
    ],
  },
  {
    id: 'li-c2-panel-debate',
    level: 'C2',
    emoji: '🏛️',
    title: 'Economic panel: Urban remote shifts',
    contextEs: 'Debate de nivel C2 sobre cómo el trabajo híbrido transforma la economía de las ciudades.',
    segments: [
      { speaker: 'A', text: 'The narrative that downtown financial districts are doomed is, frankly, somewhat overblown.' },
      { speaker: 'B', text: 'Overblown? Commercial vacancy rates have skyrocketed, and small cafés that relied on five-day commuters are barely scraping by.' },
      { speaker: 'A', text: 'Granted, the transition has been painful. Yet cities that repurpose vacant offices into mixed-use housing are actually thriving.' },
    ],
    questions: [
      {
        question: 'What does Speaker A think about the claim that downtown districts are doomed?',
        options: [
          'It is completely accurate',
          'It is exaggerated ("overblown")',
          'It only applies to rural towns',
          'It was invented by cafés',
        ],
        answerIndex: 1,
        explanationEn: 'Speaker A says the narrative is "somewhat overblown" (exaggerated).',
      },
      {
        question: 'According to Speaker A, how are adaptable cities succeeding?',
        options: [
          'By forcing everyone back to the office seven days a week',
          'By converting vacant offices into mixed-use housing',
          'By closing public transport',
          'By raising taxes on cafés',
        ],
        answerIndex: 1,
        explanationEn: '"Cities that repurpose vacant offices into mixed-use housing are actually thriving."',
      },
    ],
    dictation: [
      'Commercial vacancy rates have skyrocketed.',
      'The transition has been painful.',
    ],
  },
];

/* ------------------------------------------------------------------ */
/* READING                                                             */
/* ------------------------------------------------------------------ */

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 're-four-day-week',
    level: 'B1',
    emoji: '📅',
    title: 'The four-day work week',
    paragraphs: [
      'In recent years, several companies around the world have tried a four-day work week. Employees work 32 hours instead of 40, but they keep the same salary. The idea sounds too good to be true, so why are companies doing it?',
      'The results of many trials have been surprisingly positive. Workers report lower stress levels and a better work-life balance. Many of them say they feel less overwhelmed and more motivated on Monday mornings. At the same time, most companies say productivity stayed the same or even improved, because people wasted less time in long meetings.',
      'However, the model does not work for every job. Hospitals, schools and restaurants need staff every day, so they cannot simply close on Fridays. Critics also point out that some employees end up working longer hours on the other four days. Nevertheless, the idea is gaining popularity, and some governments are now considering new laws to support it.',
    ],
    glossary: {
      salary: 'the fixed amount of money you earn from your job, usually every month',
      'too good to be true': 'so good that it is hard to believe it is real',
      trials: 'tests to see if something works',
      'work-life balance': 'the right amount of time for work and for your personal life',
      overwhelmed: 'feeling that you have too much to deal with',
      productivity: 'how much work is done in a period of time',
      critics: 'people who say what is bad about something',
      'end up': 'to finally be in a situation you did not plan',
      nevertheless: 'despite what was just said; however',
    },
    questions: [
      {
        question: 'In the four-day week described, what happens to salaries?',
        options: ['They go down by 20%', 'They stay the same', 'They go up', 'Workers are paid per hour'],
        answerIndex: 1,
        explanationEn: '"They keep the same salary."',
      },
      {
        question: 'Why did productivity often stay the same?',
        options: [
          'People worked at weekends',
          'Companies hired more staff',
          'People wasted less time in long meetings',
          'Workers used AI tools',
        ],
        answerIndex: 2,
        explanationEn: '"Because people wasted less time in long meetings."',
      },
      {
        question: 'Which problem do critics mention?',
        options: [
          'Workers become lazy',
          'Some employees work longer hours on the other days',
          'Salaries are too high',
          'Companies lose all their clients',
        ],
        answerIndex: 1,
        explanationEn: '"Some employees end up working longer hours on the other four days."',
      },
    ],
    discussionPrompt: 'Would a four-day work week work in your job or country? Why or why not?',
  },
  {
    id: 're-polyglot',
    level: 'B2',
    emoji: '🧠',
    title: 'How polyglots learn languages',
    paragraphs: [
      'Polyglots — people who speak many languages — are often described as naturally gifted. Yet when researchers interview them, a different picture emerges. Most polyglots acknowledge that talent plays a small role; what really matters, they say, is consistent, enjoyable practice.',
      'A common strategy is to start speaking from day one, even with mistakes. Rather than waiting until they feel "ready", polyglots look for real conversations, because speaking forces the brain to retrieve words under pressure. This retrieval, not passive reading, is what makes vocabulary stick.',
      'Another habit is learning words in context. Instead of memorising long lists, they collect useful phrases from films, podcasts and conversations, and review them at increasing intervals — a technique known as spaced repetition. Finally, they treat mistakes as information, not failure. As one learner put it, "Every mistake is a free lesson."',
    ],
    glossary: {
      gifted: 'having a natural ability or talent',
      emerges: 'becomes known or appears',
      acknowledge: 'to accept or admit that something is true',
      consistent: 'done in the same way regularly, over time',
      retrieve: 'to get information back from your memory',
      stick: '(of information) to stay in your memory',
      'spaced repetition': 'reviewing information at longer and longer intervals',
      intervals: 'periods of time between two events',
    },
    questions: [
      {
        question: 'According to polyglots, what matters most?',
        options: ['Natural talent', 'Consistent, enjoyable practice', 'Expensive courses', 'Living abroad'],
        answerIndex: 1,
        explanationEn: '"What really matters, they say, is consistent, enjoyable practice."',
      },
      {
        question: 'Why do polyglots start speaking early?',
        options: [
          'To impress native speakers',
          'Because speaking forces the brain to retrieve words',
          'Because reading is boring',
          'Because teachers require it',
        ],
        answerIndex: 1,
        explanationEn: '"Speaking forces the brain to retrieve words under pressure."',
      },
      {
        question: 'What is spaced repetition?',
        options: [
          'Learning long word lists in one day',
          'Repeating a word aloud many times',
          'Reviewing information at increasing intervals',
          'Studying with a partner',
        ],
        answerIndex: 2,
        explanationEn: 'It means reviewing phrases "at increasing intervals".',
      },
    ],
    discussionPrompt: 'Which of these strategies do you already use? Which one will you try this week?',
  },
  {
    id: 're-street-food',
    level: 'A2',
    emoji: '🌮',
    title: 'A street food tour',
    paragraphs: [
      'Last summer, Lucía visited Mexico City with her best friend. On their second day, they joined a street food tour. Their guide, Carlos, took them to small markets and food stands that tourists usually do not find.',
      'First, they tried tacos al pastor. The meat was cooked on a big vertical grill, with pineapple on top. Then they had tamales and a sweet drink called horchata. Lucía is a bit picky, but she loved everything.',
      'The tour lasted four hours and cost only thirty dollars. At the end, Carlos gave them a list of his favourite places. "That tour was the best part of the trip," Lucía says. "I want to go back next year."',
    ],
    glossary: {
      'food stands': 'small places on the street that sell food',
      vertical: 'standing straight up, from top to bottom',
      grill: 'equipment for cooking food over strong heat',
      picky: 'difficult to please, especially about food',
      lasted: 'continued for a period of time',
    },
    questions: [
      {
        question: 'Who was the tour guide?',
        options: ['Lucía', 'Carlos', 'Lucía’s best friend', 'A chef from the hotel'],
        answerIndex: 1,
        explanationEn: '"Their guide, Carlos, took them to small markets."',
      },
      {
        question: 'What was on top of the tacos al pastor meat?',
        options: ['Cheese', 'Onion', 'Pineapple', 'Avocado'],
        answerIndex: 2,
        explanationEn: '"With pineapple on top."',
      },
      {
        question: 'How long was the tour?',
        options: ['Two hours', 'Three hours', 'Four hours', 'All day'],
        answerIndex: 2,
        explanationEn: '"The tour lasted four hours."',
      },
    ],
    discussionPrompt: 'Describe a typical street food from your city to a tourist.',
  },
  {
    id: 're-digital-detox',
    level: 'B1',
    emoji: '📵',
    title: 'My week without a smartphone',
    paragraphs: [
      'I check my phone about a hundred times a day, so when my editor asked me to try a week without it, I was low-key terrified. I bought a basic phone that could only make calls and send texts, and I put my smartphone in a drawer.',
      'The first two days were awkward. I kept reaching for my pocket, and I got lost twice because I could not use maps. But by Wednesday, something changed. I started reading on the train instead of scrolling, and I actually finished a novel. I also noticed that I was sleeping better.',
      'Of course, there were problems. I missed a friend’s birthday party because the invitation was on a messaging app. When the week ended, I did not throw my smartphone away, but I deleted three social media apps. Now I rely on it a lot less.',
    ],
    glossary: {
      'low-key': '(informal) slightly or secretly',
      terrified: 'extremely afraid',
      drawer: 'a box in a piece of furniture that slides in and out',
      awkward: 'uncomfortable or difficult',
      'reaching for': 'moving your hand to take something',
      scrolling: 'moving content up or down on a screen',
      'rely on': 'to need or depend on something',
    },
    questions: [
      {
        question: 'What could the basic phone do?',
        options: ['Only calls and texts', 'Calls, texts and maps', 'Only music', 'Social media'],
        answerIndex: 0,
        explanationEn: 'It "could only make calls and send texts".',
      },
      {
        question: 'What positive change did the writer notice?',
        options: ['They made new friends', 'They slept better', 'They lost weight', 'They earned more money'],
        answerIndex: 1,
        explanationEn: '"I also noticed that I was sleeping better."',
      },
      {
        question: 'What did the writer do after the week?',
        options: [
          'Threw the smartphone away',
          'Bought a new smartphone',
          'Deleted three social media apps',
          'Stopped using the basic phone',
        ],
        answerIndex: 2,
        explanationEn: '"I deleted three social media apps."',
      },
    ],
    discussionPrompt: 'Could you live for a week without your smartphone? What would be the hardest part?',
  },
  {
    id: 're-a1-first-apartment',
    level: 'A1',
    emoji: '🔑',
    title: 'Sofia’s new apartment',
    paragraphs: [
      'Sofia is twenty-four years old and she works as a nurse in Chicago. Last Saturday, she moved into her first apartment. It is small, but it has a big window with lots of morning sun.',
      'In the living room, there is a green sofa, a wooden table, and three plants. Her favourite part of the apartment is the kitchen because she loves cooking Italian pasta for her friends.',
      'Every morning, Sofia makes a cup of coffee and listens to music before work. The subway station is only five minutes away, so her commute is very easy.',
    ],
    glossary: {
      'moved into': 'started living in a new home',
      wooden: 'made of wood',
      commute: 'the journey from home to work',
    },
    questions: [
      {
        question: 'What is Sofia’s job?',
        options: ['She is a teacher', 'She is a nurse', 'She is a chef', 'She is a student'],
        answerIndex: 1,
        explanationEn: '"She works as a nurse in Chicago."',
      },
      {
        question: 'Why does she love the kitchen?',
        options: [
          'Because it has a green sofa',
          'Because she loves cooking pasta for her friends',
          'Because it has three TVs',
          'Because it is huge',
        ],
        answerIndex: 1,
        explanationEn: '"Because she loves cooking Italian pasta for her friends."',
      },
      {
        question: 'How far is the subway station?',
        options: ['Five minutes away', 'Twenty-four minutes away', 'One hour away', 'Next to the hospital'],
        answerIndex: 0,
        explanationEn: '"The subway station is only five minutes away."',
      },
    ],
    discussionPrompt: 'Describe your favourite room in your home. What is inside it?',
  },
  {
    id: 're-c1-negotiation-psychology',
    level: 'C1',
    emoji: '🤝',
    title: 'The psychology of high-stakes negotiation',
    paragraphs: [
      'Most people enter a negotiation assuming it is a zero-sum battle in which one side’s gain must be the other’s loss. Seasoned negotiators, however, approach the table like detectives. Their primary goal in the first twenty minutes is not to pitch, but to uncover the counterpart’s underlying constraints.',
      'One deceptively simple technique is tactical empathy: explicitly naming the other party’s concerns before they voice them. When a software vendor says, "You probably feel that migrating your team in Q4 is a massive operational risk," defensiveness drops almost immediately. Once people feel genuinely understood, they become far more willing to explore creative trade-offs.',
      'Equally important is comfort with silence. Inexperienced speakers often rush to fill an awkward pause by offering premature concessions. By contrast, asking a calibrated question such as "How am I supposed to do that?" and waiting quietly puts the burden of problem-solving back on the other side.',
    ],
    glossary: {
      'zero-sum': 'a situation where whatever is gained by one side is lost by the other',
      seasoned: 'having a lot of experience in a particular activity',
      constraints: 'limitations or restrictions',
      'trade-offs': 'balances achieved between two desirable but incompatible things',
      concessions: 'things given up in order to reach an agreement',
    },
    questions: [
      {
        question: 'What is the main goal of seasoned negotiators in the first 20 minutes?',
        options: [
          'To demand the highest price immediately',
          'To uncover the other side’s underlying constraints',
          'To talk non-stop so the other person cannot interrupt',
          'To threaten to walk away',
        ],
        answerIndex: 1,
        explanationEn: '"Their primary goal... is not to pitch, but to uncover the counterpart’s underlying constraints."',
      },
      {
        question: 'What mistake do inexperienced negotiators make during silent pauses?',
        options: [
          'They leave the room',
          'They rush to fill the pause by offering premature concessions',
          'They ask too many calibrated questions',
          'They take notes',
        ],
        answerIndex: 1,
        explanationEn: '"Inexperienced speakers often rush to fill an awkward pause by offering premature concessions."',
      },
    ],
    discussionPrompt: 'Think of a negotiation you had recently. How could tactical empathy or silence have helped?',
  },
  {
    id: 're-c2-paradox-of-choice',
    level: 'C2',
    emoji: '🧭',
    title: 'Abundance and the paralysis of choice',
    paragraphs: [
      'Modern consumer culture rests on a seemingly unassailable premise: the more choices individuals possess, the greater their autonomy and consequent well-being. Yet empirical psychology paints a far more ambivalent picture. Beyond a certain threshold, a proliferation of options ceases to liberate and begins to debilitate.',
      'Researchers distinguish between "maximisers"—who exhaustively compare every conceivable alternative before committing—and "satisficers," who settle as soon as an option meets their core criteria. Paradoxically, even when maximisers secure objectively superior outcomes, they report lower satisfaction, haunted by the opportunity cost of the paths not taken.',
      'In an age of algorithmic curation and infinite digital catalogues, cultivating deliberate constraints may be the ultimate cognitive luxury. By narrowing down our default choices in trivial domains, we preserve mental bandwidth for decisions that genuinely warrant scrutiny.',
    ],
    glossary: {
      unassailable: 'impossible to doubt, attack, or question',
      proliferation: 'a rapid increase in the number or amount of something',
      debilitate: 'to weaken or drain energy from someone',
      'opportunity cost': 'the loss of potential gain from other alternatives when one alternative is chosen',
      scrutiny: 'critical observation or careful examination',
    },
    questions: [
      {
        question: 'Why do "maximisers" often feel less satisfied despite achieving good results?',
        options: [
          'Because they spend more money than satisficers',
          'Because they worry about the opportunity cost of the options they did not choose',
          'Because they never research their options',
          'Because algorithms block their choices',
        ],
        answerIndex: 1,
        explanationEn: '"Haunted by the opportunity cost of the paths not taken."',
      },
      {
        question: 'What solution does the author suggest in the final paragraph?',
        options: [
          'Setting deliberate constraints in trivial decisions to save mental energy',
          'Comparing at least 50 products before buying anything',
          'Eliminating all digital catalogues by law',
          'Letting friends make all your financial decisions',
        ],
        answerIndex: 0,
        explanationEn: '"By narrowing down our default choices in trivial domains, we preserve mental bandwidth..."',
      },
    ],
    discussionPrompt: 'Are you more of a "maximiser" or a "satisficer" when making big life decisions?',
  },
];

/* ------------------------------------------------------------------ */
/* WRITING                                                             */
/* ------------------------------------------------------------------ */

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wr-a1-coffee-invite',
    level: 'A1',
    emoji: '☕',
    type: 'message',
    title: 'Invite a friend for coffee',
    promptEn: 'Write a short text message to invite a friend for coffee this Saturday. Suggest a time and a place.',
    instructionsEs: 'Saluda a tu amigo, invítalo a tomar café el sábado, di a qué hora y en qué lugar.',
    minWords: 25,
    targetWords: ['Saturday', 'coffee', 'morning', 'see you'],
    checklist: ['Saludo amigable', 'Propuesta de día y hora', 'Lugar', 'Pregunta para confirmar'],
  },
  {
    id: 'wr-a1-daily-routine',
    level: 'A1',
    emoji: '☀️',
    type: 'story',
    title: 'My perfect Sunday',
    promptEn: 'Describe what you usually do on a relaxing Sunday from morning to night.',
    instructionsEs: 'Escribe 4 o 5 frases simples en presente sobre tu domingo ideal.',
    minWords: 30,
    targetWords: ['usually', 'breakfast', 'afternoon', 'relax'],
    checklist: ['Qué haces por la mañana', 'Qué comes o con quién estás', 'Qué haces por la noche'],
  },
  {
    id: 'wr-intro-message',
    level: 'A2',
    emoji: '👋',
    type: 'message',
    title: 'Introduce yourself',
    promptEn: 'Write a short message to a new language exchange partner. Introduce yourself and your interests.',
    instructionsEs: 'Preséntate: nombre, de dónde eres, a qué te dedicas y 2 hobbies. Termina con una pregunta.',
    minWords: 40,
    targetWords: ['usually', 'really', 'looking forward to'],
    checklist: ['Saludo', 'Quién eres y a qué te dedicas', 'Dos intereses', 'Una pregunta al final'],
  },
  {
    id: 'wr-postpone-email',
    level: 'B1',
    emoji: '📧',
    type: 'email',
    title: 'Postpone a meeting',
    promptEn:
      'Write an email to your manager asking to postpone tomorrow’s meeting. Explain why and suggest a new time.',
    instructionsEs: 'Explica el motivo, propone una nueva fecha y usa un tono profesional pero cercano.',
    minWords: 60,
    targetWords: ['put off', 'deadline', 'acknowledge', 'look forward to'],
    checklist: ['Saludo profesional', 'Motivo claro', 'Nueva propuesta de fecha', 'Cierre cortés'],
  },
  {
    id: 'wr-opinion-remote',
    level: 'B1',
    emoji: '🏠',
    type: 'opinion',
    title: 'Remote work: yes or no?',
    promptEn: 'Is working from home better than working in an office? Write your opinion with two reasons.',
    instructionsEs: 'Da tu opinión, dos razones con ejemplos y una conclusión. Usa conectores (however, because…).',
    minWords: 80,
    targetWords: ['commute', 'workload', 'however', 'nevertheless'],
    checklist: ['Opinión clara', 'Razón 1 con ejemplo', 'Razón 2 con ejemplo', 'Conclusión'],
  },
  {
    id: 'wr-story-unexpected',
    level: 'B1',
    emoji: '📖',
    type: 'story',
    title: 'An unexpected day',
    promptEn: 'Write a short story that begins: "I thought it was going to be a normal day, but…"',
    instructionsEs: 'Cuenta una historia en pasado con un giro inesperado y un final.',
    minWords: 80,
    targetWords: ['ended up', 'eventually', 'suddenly', 'awkward'],
    checklist: ['Pasado simple bien usado', 'Un giro inesperado', 'Conectores de secuencia', 'Final claro'],
  },
  {
    id: 'wr-review',
    level: 'B1',
    emoji: '⭐',
    type: 'review',
    title: 'Review a place',
    promptEn: 'Write a review of a restaurant, café or hotel you visited recently.',
    instructionsEs: 'Describe el lugar, lo mejor, lo peor y si lo recomendarías.',
    minWords: 70,
    targetWords: ['cozy', 'picky', 'reliable', 'cost an arm and a leg'],
    checklist: ['Qué lugar y cuándo', 'Puntos positivos', 'Puntos negativos', 'Recomendación final'],
  },
  {
    id: 'wr-complaint',
    level: 'B2',
    emoji: '📦',
    type: 'email',
    title: 'Complaint email',
    promptEn:
      'Your online order arrived late and damaged. Write an email to customer service to complain and ask for a solution.',
    instructionsEs: 'Explica el problema con detalles, muestra tu molestia con educación y pide una solución concreta.',
    minWords: 90,
    targetWords: ['refund', 'unfortunately', 'acknowledge', 'I would appreciate'],
    checklist: ['Datos del pedido', 'Descripción del problema', 'Tono firme pero educado', 'Solución solicitada'],
  },
  {
    id: 'wr-b2-project-proposal',
    level: 'B2',
    emoji: '💡',
    type: 'email',
    title: 'Pitch a process improvement',
    promptEn: 'Write an email to your team lead proposing a new tool or workflow that will save time every week.',
    instructionsEs: 'Identifica el cuello de botella actual, propón la solución y explica el beneficio medible.',
    minWords: 90,
    targetWords: ['streamline', 'bottleneck', 'trade-off', 'follow up'],
    checklist: ['Problema actual claro', 'Solución propuesta', 'Beneficio para el equipo', 'Llamado a la acción'],
  },
  {
    id: 'wr-opinion-ai',
    level: 'C1',
    emoji: '🤖',
    type: 'opinion',
    title: 'Should schools ban AI?',
    promptEn: 'Some people think schools should ban AI tools. Discuss both views and give your own opinion.',
    instructionsEs: 'Ensayo breve: introducción, ambos puntos de vista, tu postura y conclusión.',
    minWords: 120,
    targetWords: ['nevertheless', 'acknowledge', 'rely on', 'thrive'],
    checklist: ['Introducción', 'Argumentos a favor', 'Argumentos en contra', 'Opinión y conclusión'],
  },
  {
    id: 'wr-c2-executive-memo',
    level: 'C2',
    emoji: '🏛️',
    type: 'opinion',
    title: 'Executive strategic memo',
    promptEn: 'Write a concise executive memo weighing the trade-offs of expanding into a new international market vs. consolidating core products.',
    instructionsEs: 'Redacta un memorando ejecutivo con matices estratégicos, evaluación de riesgos y recomendación clara.',
    minWords: 140,
    targetWords: ['spearhead', 'trade-off', 'compelling', 'nevertheless'],
    checklist: ['Tesis ejecutiva clara', 'Análisis de riesgos y contrapartidas', 'Recomendación fundamentada', 'Registro formal C2'],
  },
  {
    id: 'wr-thank-you',
    level: 'A2',
    emoji: '💌',
    type: 'message',
    title: 'Thank-you note',
    promptEn: 'A friend helped you move to a new apartment. Write a thank-you message.',
    instructionsEs: 'Agradece, menciona qué hizo tu amigo y propón un plan para devolverle el favor.',
    minWords: 40,
    targetWords: ['thoughtful', 'really', 'catch up'],
    checklist: ['Agradecimiento', 'Detalle de la ayuda', 'Propuesta de plan', 'Despedida'],
  },
];

function pickByDay<T extends { level?: PracticeLevel }>(
  list: T[],
  salt: number,
  dateKey: string,
  level?: PracticeLevel
): T {
  const filtered = level ? list.filter((item) => item.level === level) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pickNonRepeatingByDay(pool, dateKey, `practice-${level ?? 'all'}-${salt}`);
}

/** Sugerencias del día (una por habilidad), deterministas por fecha y adaptadas al nivel del jugador. */
export function getDailyPractice(dateKey: string = localDateKey(), level?: PracticeLevel) {
  return {
    speaking: pickByDay(SPEAKING_TOPICS, 3, dateKey, level),
    listening: pickByDay(LISTENING_TRACKS, 1, dateKey, level),
    reading: pickByDay(READING_PASSAGES, 2, dateKey, level),
    writing: pickByDay(WRITING_PROMPTS, 5, dateKey, level),
  };
}

// Contenido del Banco de Aprendizaje Experiencial (BancodeVocabulario.txt), ver experience-bank.ts.
SPEAKING_TOPICS.push(...EXPERIENCE_SPEAKING_TOPICS);
LISTENING_TRACKS.push(...EXPERIENCE_LISTENING_TRACKS);
WRITING_PROMPTS.push(...EXPERIENCE_WRITING_PROMPTS);

// Ejercicios de las islas por tema (units/) + banco ampliado por nivel CEFR.
SPEAKING_TOPICS.push(...UNIT_SPEAKING_TOPICS, ...EXPANDED_SPEAKING_TOPICS);
LISTENING_TRACKS.push(...UNIT_LISTENING_TRACKS, ...EXPANDED_LISTENING_TRACKS);
READING_PASSAGES.push(...UNIT_READING_PASSAGES, ...EXPANDED_READING_PASSAGES);
WRITING_PROMPTS.push(...UNIT_WRITING_PROMPTS, ...EXPANDED_WRITING_PROMPTS);
