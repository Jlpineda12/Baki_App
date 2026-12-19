import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QUICK_ROLEPLAY_MISSIONS } from '@lingopulse/shared';
import { findMission, parseHistory, phrasesUsed, roleplayTurn, scriptedTurn } from './roleplay.js';

describe('Roleplay rápido', () => {
  const mission = QUICK_ROLEPLAY_MISSIONS[0]!;

  it('sin IA sigue el guion: imprevisto en el 2.º turno y cierre después', async () => {
    delete process.env.GEMINI_API_KEY;
    const t1 = await roleplayTurn({ mission, history: [{ role: 'npc', text: mission.openingLineEn }], learnerText: 'Could I get an iced latte, please?' });
    assert.equal(t1.reply, mission.twistLineEn);
    assert.equal(t1.done, false);
    assert.equal(t1.source, 'script');
    const t2 = scriptedTurn(
      mission,
      [
        { role: 'npc', text: mission.openingLineEn },
        { role: 'learner', text: 'Could I get an iced latte, please?' },
        { role: 'npc', text: mission.twistLineEn },
      ],
      'Oat milk is fine, to go please.'
    );
    assert.equal(t2.done, true);
    assert.equal(t2.reply, mission.closingLineEn);
    assert.ok(t2.usedPhrases.includes('to go'));
  });

  it('cuenta las frases objetivo sin depender de mayúsculas', () => {
    const used = phrasesUsed(mission, [{ role: 'learner', text: 'COULD I GET a coffee with OAT MILK' }]);
    assert.deepEqual(used.sort(), ['Could I get', 'oat milk'].sort());
  });

  it('valida el historial y la misión', () => {
    assert.deepEqual(parseHistory([{ role: 'hacker', text: 'x' }, { role: 'npc', text: 'Hi' }, 'nope']), [{ role: 'npc', text: 'Hi' }]);
    assert.throws(() => findMission('nope'), /mission_not_found/);
  });

  it('acepta escenas de isla para el modo libre, sin slots sin llenar', () => {
    const m = findMission('sc-a1-06');
    assert.equal(m.level, 'A1');
    assert.ok(!/[{}]/.test(m.twistLineEn + m.closingLineEn));
  });

  it('sin presupuesto de IA usa el guion aunque haya clave', async () => {
    process.env.GEMINI_API_KEY = 'test-key-not-used';
    const r = await roleplayTurn({ mission, history: [{ role: 'npc', text: mission.openingLineEn }], learnerText: 'A latte, please.', aiAllowed: false });
    delete process.env.GEMINI_API_KEY;
    assert.equal(r.source, 'script');
  });
});
