import React from 'react';
import { Composition } from 'remotion';
import { BakiInstallTutorial, installTutorialSchema } from './BakiInstallTutorial';

export const RemotionRoot: React.FC = () => {
  return (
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
  );
};
