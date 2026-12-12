export interface DailyQuestSnapshot {
  todayActivitiesCount: number;
  todayXp: number;
  dailyDropCount: number;
  minigamesPlayedToday: number;
  mistakesClearedToday: number;
  speakingDoneToday: boolean;
}

export interface DailyQuestItem {
  id: string;
  titleEs: string;
  titleEn: string;
  icon: 'bolt' | 'chest' | 'mic' | 'game' | 'star' | 'trophy';
  current: number;
  target: number;
  done: boolean;
  rewardCoins: number;
  rewardXp: number;
}

function dayHash(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) h = Math.imul(h ^ dateKey.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Genera 3 misiones diarias claras y alcanzables estilo Duolingo (deterministas por fecha):
 * 1) Volumen de práctica, 2) Meta de XP del día, 3) Reto rotativo (Cofre, Voz o Minijuego).
 */
export function getDailyQuests(dateKey: string, snap: DailyQuestSnapshot): DailyQuestItem[] {
  const rotate = dayHash(dateKey) % 3;

  const q1: DailyQuestItem = {
    id: `${dateKey}:acts`,
    titleEs: 'Completa 2 actividades hoy',
    titleEn: 'Complete 2 activities today',
    icon: 'bolt',
    current: Math.min(2, snap.todayActivitiesCount),
    target: 2,
    done: snap.todayActivitiesCount >= 2,
    rewardCoins: 15,
    rewardXp: 15,
  };

  const q2: DailyQuestItem = {
    id: `${dateKey}:xp`,
    titleEs: 'Gana 45 XP en tus prácticas',
    titleEn: 'Earn 45 XP from practice',
    icon: 'star',
    current: Math.min(45, snap.todayXp),
    target: 45,
    done: snap.todayXp >= 45,
    rewardCoins: 20,
    rewardXp: 15,
  };

  const q3: DailyQuestItem =
    rotate === 0
      ? {
          id: `${dateKey}:chest`,
          titleEs: 'Domina 3 palabras del Cofre Diario',
          titleEn: 'Master 3 Daily Chest words',
          icon: 'chest',
          current: Math.min(3, snap.dailyDropCount),
          target: 3,
          done: snap.dailyDropCount >= 3,
          rewardCoins: 20,
          rewardXp: 20,
        }
      : rotate === 1
        ? {
            id: `${dateKey}:speak`,
            titleEs: 'Completa 1 práctica de Speaking',
            titleEn: 'Finish 1 Speaking session',
            icon: 'mic',
            current: snap.speakingDoneToday ? 1 : 0,
            target: 1,
            done: snap.speakingDoneToday,
            rewardCoins: 20,
            rewardXp: 20,
          }
        : {
            id: `${dateKey}:game`,
            titleEs: 'Juega 1 minijuego o limpia un error',
            titleEn: 'Play 1 minigame or clear a mistake',
            icon: 'game',
            current: Math.min(1, snap.minigamesPlayedToday + snap.mistakesClearedToday),
            target: 1,
            done: snap.minigamesPlayedToday + snap.mistakesClearedToday >= 1,
            rewardCoins: 20,
            rewardXp: 20,
          };

  return [q1, q2, q3];
}
