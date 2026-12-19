import React from 'react';
import { Composition } from 'remotion';
import { BakiInstallTutorial, installTutorialSchema } from './BakiInstallTutorial';
import { BakiCommercial } from './BakiCommercial';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BakiInstallTutorial"
        component={BakiInstallTutorial}
        durationInFrames={480}
        fps={30}
        width={1080}
        height={1350}
        schema={installTutorialSchema}
        defaultProps={{ platform: 'ios' }}
      />
      <Composition
        id="BakiCommercial"
        component={BakiCommercial}
        durationInFrames={1440}
        fps={60}
        width={1920}
        height={1080}
      />
    </>
  );
};
