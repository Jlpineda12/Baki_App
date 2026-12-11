import { QUICK_ROLEPLAY_MISSIONS, type QuickRoleplayMission } from '@lingopulse/shared';
import { apiHeaders, getApiBaseUrl } from './config';
import { ensureAiConsent } from './aiConsent';
import { isServerReachable, markServerDown, markServerUp } from './serverStatus';

/**
 * Roleplay rápido: el servidor da voz al personaje con IA (adaptada al nivel). Sin servidor, sin
 * permiso de IA o si falla, se sigue el guion escrito de la misión para que la práctica no se corte.
 */

export interface RoleplayLine {
  role: 'npc' | 'learner';
  text: string;
}

export interface RoleplayTurnResult {
  reply: string;
  done: boolean;
  tip: string | null;
  usedPhrases: string[];
  progress: number;
  source: 'ai' | 'script';
}

export function missionById(id: string): QuickRoleplayMission | undefined {
  return QUICK_ROLEPLAY_MISSIONS.find((m) => m.id === id);
}

function usedPhrases(mission: QuickRoleplayMission, lines: RoleplayLine[]): string[] {
  const said = lines
    .filter((l) => l.role === 'learner')
    .map((l) => l.text.toLowerCase())
    .join(' ');
  return mission.targetPhrases.filter((p) => said.includes(p.toLowerCase()));
}

/** Guion escrito (mismo que el del servidor): imprevisto en el 2.º turno y cierre en el 3.º. */
function scripted(mission: QuickRoleplayMission, history: RoleplayLine[], learnerText: string): RoleplayTurnResult {
  const all = [...history, { role: 'learner' as const, text: learnerText }];
  const turns = all.filter((l) => l.role === 'learner').length;
  const done = turns >= 2;
  return {
    reply: turns === 1 ? mission.twistLineEn : mission.closingLineEn,
    done,
    tip: null,
    usedPhrases: usedPhrases(mission, all),
    progress: done ? 100 : 50,
    source: 'script',
  };
}

export async function sendRoleplayTurn(
  mission: QuickRoleplayMission,
  history: RoleplayLine[],
  learnerText: string
): Promise<RoleplayTurnResult> {
  const text = learnerText.trim();
  try {
    if (!(await isServerReachable())) throw new Error('offline');
    if (!(await ensureAiConsent())) throw new Error('no_consent');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/roleplay/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...apiHeaders() },
        body: JSON.stringify({ missionId: mission.id, history, learnerText: text }),
        signal: controller.signal,
      });
      markServerUp();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Partial<RoleplayTurnResult>;
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('bad_reply');
      return {
        reply: data.reply,
        done: !!data.done,
        tip: typeof data.tip === 'string' && data.tip.trim() ? data.tip : null,
        usedPhrases: Array.isArray(data.usedPhrases) ? data.usedPhrases.filter((p) => typeof p === 'string') : [],
        progress: typeof data.progress === 'number' ? data.progress : 0,
        source: data.source === 'ai' ? 'ai' : 'script',
      };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    if (err instanceof TypeError) markServerDown();
    return scripted(mission, history, text);
  }
}
