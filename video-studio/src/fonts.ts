import { continueRender, delayRender, staticFile } from 'remotion';

let loaded = false;

export function useBakiFonts() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  const handle = delayRender('Loading Baki Fredoka & Nunito fonts');
  const faces = [
    new FontFace('BakiDisplay', `url(${staticFile('fonts/Fredoka_700Bold.ttf')})`, { weight: '700' }),
    new FontFace('BakiSans', `url(${staticFile('fonts/Nunito_600SemiBold.ttf')})`, { weight: '600' }),
    new FontFace('BakiSans', `url(${staticFile('fonts/Nunito_800ExtraBold.ttf')})`, { weight: '800' }),
  ];
  Promise.all(
    faces.map((f) =>
      f.load().then((loadedFace) => {
        document.fonts.add(loadedFace);
      }),
    ),
  )
    .catch(() => undefined)
    .finally(() => continueRender(handle));
}

export const DISPLAY_FONT = '"BakiDisplay", "Fredoka", system-ui, sans-serif';
export const SANS_FONT = '"BakiSans", "Nunito", system-ui, sans-serif';
