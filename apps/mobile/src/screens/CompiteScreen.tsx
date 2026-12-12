import React, { useState } from 'react';
import { View } from 'react-native';
import { isDuelUnlockedForLevel } from '@lingopulse/shared';
import { useGame } from '../context/GameContext';
import { Reveal } from '../components/motion';
import { SegmentTabs } from '../components/SegmentTabs';
import { LargeTitle, ui } from '../components/ui';
import { DuelScreen } from './DuelScreen';
import { LeagueScreen } from './LeagueScreen';

/**
 * Pestaña dedicada "Compite" (estilo Duolingo Arena):
 * Reúne en un solo lugar de primer nivel los Duelos 1v1 en vivo (B1+) y las Ligas reales por nivel (A1–C2).
 */
export function CompiteScreen() {
  const { progress } = useGame();
  const duelUnlocked = isDuelUnlockedForLevel(progress.level);
  const [section, setSection] = useState<'duel' | 'league'>(duelUnlocked ? 'duel' : 'league');

  return (
    <View style={ui.screen}>
      <Reveal index={0}>
        <LargeTitle
          subtitle={
            duelUnlocked
              ? `Nivel ${progress.level} · Retos en vivo y clasificación semanal`
              : `Nivel ${progress.level} · Clasificación semanal en vivo`
          }
        >
          Compite
        </LargeTitle>
      </Reveal>

      <SegmentTabs
        compact
        value={section}
        onChange={setSection}
        items={[
          {
            id: 'duel',
            label: duelUnlocked ? 'Duelo 1v1' : 'Duelo 1v1 (B1+)',
            icon: 'bolt',
          },
          {
            id: 'league',
            label: 'Ligas',
            icon: 'trophy',
          },
        ]}
      />

      {section === 'duel' ? <DuelScreen embedded /> : <LeagueScreen embedded />}
    </View>
  );
}
