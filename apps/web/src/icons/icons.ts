/**
 * Íconos propios de LingoPulse (cuadrícula 32×32, trazo de tinta + relleno de color).
 * El relleno usa var(--i-fill) con un color por defecto, así cada ícono se puede recolorear con CSS.
 * Se dibujan igual desde Astro (Icon.astro) y desde React (Icon.tsx).
 */
const f = (fallback: string) => `fill="var(--i-fill, ${fallback})"`;
const paper = 'fill="var(--lp-surface, #ffffff)"';

export const ICONS = {
  coin: `<circle cx="16" cy="16" r="11.5" ${f('#FFC23D')}/><circle cx="16" cy="16" r="6.8"/><path d="M16 12.6v6.8"/>`,
  flame: `<path d="M16 3c1.5 5 8 7.5 8 15.5a8 8 0 0 1-16 0c0-4 2-6.5 4-8 .3 2.5 1.4 3.9 2.8 4.5C14 11 14.6 7 16 3Z" ${f('#FF8A1F')}/><path d="M16 18.5c1.6 2 3.4 3.2 3.4 5.3a3.4 3.4 0 0 1-6.8 0c0-2.1 1.8-3.3 3.4-5.3Z" fill="#FFE08A"/>`,
  star: `<path d="M16 4.5l3.29 7.97 8.6.67-6.56 5.59 2.02 8.38L16 22.6l-7.35 4.51 2.02-8.38-6.56-5.59 8.6-.67Z" ${f('#FFC23D')}/>`,
  chest: `<path d="M5 15v-3a7 7 0 0 1 7-7h8a7 7 0 0 1 7 7v3Z" ${f('#F29D0C')}/><rect x="5" y="15" width="22" height="12" rx="2.5" ${f('#F29D0C')}/><path d="M5 15h22"/><rect x="13.5" y="12.8" width="5" height="6" rx="1.5" ${paper}/>`,
  compass: `<circle cx="16" cy="16" r="12" ${f('#6FD0FF')}/><path d="M16 7.5 19.4 16h-6.8Z" fill="#FF6B6B"/><path d="M12.6 16h6.8L16 24.5Z" ${paper}/><circle cx="16" cy="16" r="1.4" fill="currentColor" stroke="none"/>`,
  paw: `<ellipse cx="16" cy="20.5" rx="6.2" ry="5.2" ${f('#FF8FB8')}/><circle cx="8.8" cy="13.6" r="2.6" ${f('#FF8FB8')}/><circle cx="13.3" cy="9.4" r="2.6" ${f('#FF8FB8')}/><circle cx="18.7" cy="9.4" r="2.6" ${f('#FF8FB8')}/><circle cx="23.2" cy="13.6" r="2.6" ${f('#FF8FB8')}/>`,
  map: `<path d="M4 8.5l8-3 8 3 8-3v18.5l-8 3-8-3-8 3Z" ${f('#FFD9A8')}/><path d="M12 5.5V24M20 8.5V27"/><path d="M7 19.5c2.5-.5 2.8-4.5 6-4.5s3.5 3 7.5 1.5" stroke="#FF6B6B" stroke-dasharray="2 3"/>`,
  mic: `<rect x="11.5" y="4" width="9" height="14" rx="4.5" ${f('#FF6B6B')}/><path d="M7.5 14.5a8.5 8.5 0 0 0 17 0M16 23v4.5M11.5 27.5h9"/>`,
  headphones: `<path d="M6 19v-3a10 10 0 0 1 20 0v3"/><rect x="4.5" y="17" width="6" height="9.5" rx="2.5" ${f('#7B5CFF')}/><rect x="21.5" y="17" width="6" height="9.5" rx="2.5" ${f('#7B5CFF')}/>`,
  book: `<path d="M16 8.5C13 6.5 8.5 6 4.5 6.5v18c4-.5 8.5 0 11.5 2Z" ${f('#3CC07E')}/><path d="M16 8.5c3-2 7.5-2.5 11.5-2v18c-4-.5-8.5 0-11.5 2Z" ${paper}/><path d="M19.5 12.5c1.6-.6 3.4-.9 5-.9M19.5 17c1.6-.6 3.4-.9 5-.9"/>`,
  quill: `<path d="M26 4.5C15.5 6 9 13 8 24.5l3-1C15 21 22.5 15.5 26 4.5Z" ${f('#2FA9E8')}/><path d="M5.5 28 17 13M13 17.5l4.5 1"/>`,
  trophy: `<path d="M10 5.5h12v6a6 6 0 0 1-12 0Z" ${f('#FF8FB8')}/><path d="M10 8H6.5a3.5 3.5 0 0 0 3.8 5M22 8h3.5a3.5 3.5 0 0 1-3.8 5M16 17.5V22"/><rect x="10.5" y="22" width="11" height="5" rx="1.5" ${f('#FF8FB8')}/>`,
  crown: `<path d="M5 23 4.5 9.5 11 15l5-8.5 5 8.5 6.5-5.5L27 23Z" ${f('#FFC23D')}/><path d="M5 27h22"/><circle cx="16" cy="18.5" r="1.6" fill="#FF6B6B"/>`,
  speaker: `<path d="M5 12.5h4.5L16 7v18l-6.5-5.5H5Z" ${f('#FFFDF8')}/><path d="M20.5 12.2a5.4 5.4 0 0 1 0 7.6M23.6 8.6a10.2 10.2 0 0 1 0 14.8"/>`,
  check: `<path d="M7 16.5l6 6 12-13" stroke-width="3.4"/>`,
  close: `<path d="M9 9l14 14M23 9 9 23" stroke-width="3"/>`,
  lock: `<path d="M11 14v-3a5 5 0 0 1 10 0v3"/><rect x="7" y="14" width="18" height="13" rx="3" ${f('#FFC23D')}/><circle cx="16" cy="20.5" r="1.7" fill="currentColor" stroke="none"/>`,
  back: `<path d="M26 16H7M14 9l-7 7 7 7" stroke-width="3"/>`,
  next: `<path d="M6 16h19M18 9l7 7-7 7" stroke-width="3"/>`,
  sparkle: `<path d="M16 4c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12Z" ${f('#FFC23D')}/>`,
  play: `<path d="M10 6.5v19l16-9.5Z" ${f('#3CC07E')}/>`,
  heart: `<path d="M16 27C6 20.5 3.5 15.5 3.5 11.5A6.5 6.5 0 0 1 16 8.6a6.5 6.5 0 0 1 12.5 2.9c0 4-2.5 9-12.5 15.5Z" ${f('#FF6B6B')}/>`,
  shield: `<path d="M16 4l10 3.5V15c0 6.5-4.5 10.5-10 13-5.5-2.5-10-6.5-10-13V7.5Z" ${f('#6FD0FF')}/><path d="M11.5 16l3 3 6-6.5"/>`,
  gift: `<rect x="5.5" y="14" width="21" height="13" rx="2" ${f('#7B5CFF')}/><rect x="4" y="10" width="24" height="5" rx="1.5" ${f('#7B5CFF')}/><path d="M16 10v17M16 10c-2-4-7-5-7-1.5 0 1.6 4 1.5 7 1.5 3 0 7 .1 7-1.5 0-3.5-5-2.5-7 1.5Z"/>`,
  bolt: `<path d="M18 3 7 18h8l-2 11 11-15h-8Z" ${f('#FFC23D')}/>`,
  wave: `<path d="M3 20c3.3 0 3.3-3 6.5-3s3.3 3 6.5 3 3.3-3 6.5-3 3.2 3 6.5 3" /><path d="M3 25c3.3 0 3.3-3 6.5-3s3.3 3 6.5 3 3.3-3 6.5-3 3.2 3 6.5 3" opacity=".5"/>`,
} as const;

export type IconName = keyof typeof ICONS;

export const ICON_SVG_ATTRS = {
  viewBox: '0 0 32 32',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2.4',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
} as const;
