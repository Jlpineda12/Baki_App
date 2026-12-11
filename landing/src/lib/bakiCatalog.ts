export const APP_URL = 'https://baki-s1a4.onrender.com';

export interface BakiPiece {
  d: string;
  color: 'tone' | 'fill' | string;
  clipped?: boolean;
  opacity?: number;
}

export interface BakiItem {
  id: string;
  label: string;
  defaultName: string;
  originLabel: string;
  fill: string;
  tone: string;
  eye: string;
  cardBg: string;
  path: string;
  glazePath?: string;
  extraPath?: string;
  extraStroke?: boolean;
  evenOdd?: boolean;
  hasSteam?: boolean;
  details?: BakiPiece[];
  eyeX: number;
  eyeY: number;
  eyeScale?: number;
  tilt: number;
}

export const BAKI_CAST: BakiItem[] = [
  {
    id: 'chocoramo',
    label: 'Ponqué',
    defaultName: 'Baki',
    originLabel: 'Cacao',
    fill: '#181920',
    tone: '#2E3142',
    eye: '#FFFFFF',
    cardBg: '#EFEAFF',
    path: 'M 24 44 C 24 27 33 23 60 23 C 87 23 96 27 96 44 L 97 76 C 97 93 88 99 60 99 C 32 99 23 93 23 76 Z',
    glazePath: 'M 20 20 H 100 V 44 C 95 51 89 51 85 45 C 81 39 76 40 73 48 C 70 55 63 55 60 47 C 57 40 51 40 47 47 C 43 53 35 53 31 46 C 28 40 24 42 20 46 Z',
    eyeX: 60,
    eyeY: 68,
    tilt: -3,
  },
  {
    id: 'tinto',
    label: 'Tinto',
    defaultName: 'Tinto',
    originLabel: 'Grano',
    fill: '#523222',
    tone: '#3B2216',
    eye: '#FFF8EE',
    cardBg: '#FFF0E4',
    path: 'M 21 43 C 21 36 27 33 54 33 C 81 33 87 36 87 43 L 85 78 C 84 92 73 99 54 99 C 35 99 24 92 23 78 Z',
    glazePath: 'M 19 33 H 89 V 45 C 76 48 32 48 19 45 Z',
    extraPath: 'M 85 49 C 102 49 106 59 103 71 C 100.5 80 92 84 82 82',
    extraStroke: true,
    hasSteam: true,
    details: [
      { d: 'M 29 97 H 79 C 82 97 82 101 79 101 H 29 C 26 101 26 97 29 97 Z', color: 'tone', clipped: false, opacity: 0.55 },
    ],
    eyeX: 54,
    eyeY: 68,
    tilt: -2,
  },
  {
    id: 'empanada',
    label: 'Empanada',
    defaultName: 'Empi',
    originLabel: 'Masa',
    fill: '#F2A318',
    tone: '#D18106',
    eye: '#FFFFFF',
    cardBg: '#FFF6DC',
    path: 'M 12 79 C 12 67 17 57 22 51 C 23 41 31 33 39 34 C 44 26 53 23 60 25 C 67 23 76 26 81 34 C 89 33 97 41 98 51 C 103 57 108 67 108 79 C 108 92 89 98 60 98 C 31 98 12 92 12 79 Z',
    glazePath: 'M 12 66 C 17 42 35 23 60 23 C 85 23 103 42 108 66 C 102 51 85 37 60 37 C 35 37 18 51 12 66 Z',
    details: [
      { d: 'M 30 43 A 2.6 2.6 0 1 0 35.2 43 A 2.6 2.6 0 1 0 30 43 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 43 34 A 2.6 2.6 0 1 0 48.2 34 A 2.6 2.6 0 1 0 43 34 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 57.4 30 A 2.6 2.6 0 1 0 62.6 30 A 2.6 2.6 0 1 0 57.4 30 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 71.8 34 A 2.6 2.6 0 1 0 77 34 A 2.6 2.6 0 1 0 71.8 34 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 84.8 43 A 2.6 2.6 0 1 0 90 43 A 2.6 2.6 0 1 0 84.8 43 Z', color: 'fill', clipped: true, opacity: 0.65 },
    ],
    eyeX: 60,
    eyeY: 72,
    tilt: -3,
  },
  {
    id: 'arepa',
    label: 'Arepa',
    defaultName: 'Arepi',
    originLabel: 'Maíz',
    fill: '#F25C19',
    tone: '#CF460A',
    eye: '#FFFFFF',
    cardBg: '#FFF0E4',
    path: 'M 60 32 C 89 32 106 45 106 66 C 106 87 89 99 60 99 C 31 99 14 87 14 66 C 14 45 31 32 60 32 Z',
    details: [
      { d: 'M 25 54 A 5 3.6 -22 1 0 34 50 A 5 3.6 -22 1 0 25 54 Z', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 84 48 A 5.5 3.8 24 1 0 94 53 A 5.5 3.8 24 1 0 84 48 Z', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 80 82 A 6 3.6 -14 1 0 91 80 A 6 3.6 -14 1 0 80 82 Z', color: 'tone', clipped: true, opacity: 0.65 },
      { d: 'M 46 31 C 46 27 49 25 53 25 L 68 25 C 72 25 74 27 74 31 L 73 38 C 72 41 68 42 63 40 C 59 38.5 55 41 50 40 C 47 39.5 46 36 46 31 Z', color: '#FFE066', clipped: false },
    ],
    eyeX: 60,
    eyeY: 67,
    tilt: 2,
  },
  {
    id: 'dona',
    label: 'Dona',
    defaultName: 'Doni',
    originLabel: 'Bolita',
    fill: '#523222',
    tone: '#3B2216',
    eye: '#FFFFFF',
    cardBg: '#FFEAF2',
    evenOdd: true,
    path:
      'M 60 24 C 91 24 108 42 108 65 C 108 87 90 100 60 100 C 30 100 12 87 12 65 C 12 42 29 24 60 24 Z ' +
      'M 60 36 C 48 36 42 40.5 42 45 C 42 49.5 48 53 60 53 C 72 53 78 49.5 78 45 C 78 40.5 72 36 60 36 Z',
    glazePath: 'M 10 22 H 110 V 74 C 104 82 95 81 90 74 C 85 68 78 69 74 77 C 70 84 63 84 59 76 C 55 69 47 69 43 77 C 38 84 29 83 25 75 C 21 69 15 71 10 75 Z',
    details: [
      { d: 'M 25 46 L 31 41 C 32.3 39.9 34.4 42.1 33.1 43.2 L 27.1 48.2 C 25.8 49.3 23.7 47.1 25 46 Z', color: '#FFCA3A', clipped: true },
      { d: 'M 87 40 L 94 44 C 95.4 44.8 93.9 47.5 92.5 46.7 L 85.5 42.7 C 84.1 41.9 85.6 39.2 87 40 Z', color: '#FF7AA8', clipped: true },
      { d: 'M 23 62 L 30 64 C 31.6 64.5 30.7 67.4 29.1 66.9 L 22.1 64.9 C 20.5 64.4 21.4 61.5 23 62 Z', color: '#7CEBFF', clipped: true },
      { d: 'M 89 60 L 96 58 C 97.6 57.5 98.5 60.4 96.9 60.9 L 89.9 62.9 C 88.3 63.4 87.4 60.5 89 60 Z', color: '#8BF0B6', clipped: true },
    ],
    eyeX: 60,
    eyeY: 67,
    eyeScale: 0.88,
    tilt: -3,
  },
  {
    id: 'pandebono',
    label: 'Pandebono',
    defaultName: 'Bono',
    originLabel: 'Quesito',
    fill: '#0DB39E',
    tone: '#088F7D',
    eye: '#FFFFFF',
    cardBg: '#E3F8EE',
    path: 'M 16 74 C 16 48 33 32 60 32 C 87 32 104 48 104 74 C 104 90 89 98 60 98 C 31 98 16 90 16 74 Z',
    glazePath: 'M 14 82 C 30 87 90 87 106 82 V 100 H 14 Z',
    details: [
      { d: 'M 36 40 C 39 36 45 35 48 38 C 46 42 40 44 36 44 C 34.5 43.5 34.5 41.5 36 40 Z', color: 'tone', clipped: true },
      { d: 'M 54 36 C 58 33 64 33 67 36 C 65 40 59 42 54 41 C 52.5 40 52.5 37.5 54 36 Z', color: 'tone', clipped: true },
      { d: 'M 73 39 C 77 37 83 39 85 43 C 82 46 76 46 73 44 C 71.5 43 71.5 40.5 73 39 Z', color: 'tone', clipped: true },
    ],
    eyeX: 60,
    eyeY: 67,
    tilt: 2,
  },
  {
    id: 'cupcake',
    label: 'Cupcake',
    defaultName: 'Cupi',
    originLabel: 'Crema',
    fill: '#EE428A',
    tone: '#C9276C',
    eye: '#FFFFFF',
    cardBg: '#FFEAF2',
    path: 'M 31 61 C 21 61 18 51 25 44 C 28 33 41 26 57 25 C 62 21 68 21 69 26 C 83 28 93 35 95 44 C 102 51 99 61 89 61 L 84 92 C 83 97 77 99 60 99 C 43 99 37 97 36 92 Z',
    glazePath: 'M 29 61 H 91 L 86 100 H 34 Z',
    details: [
      { d: 'M 44 67 C 44 65.5 47 65.5 47 67 L 48.5 92 C 48.5 93.5 45.5 93.5 45.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
      { d: 'M 58.5 67 C 58.5 65.5 61.5 65.5 61.5 67 L 61.5 92 C 61.5 93.5 58.5 93.5 58.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
      { d: 'M 73 67 C 73 65.5 76 65.5 76 67 L 74.5 92 C 74.5 93.5 71.5 93.5 71.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
    ],
    eyeX: 60,
    eyeY: 47,
    tilt: -2,
  },
  {
    id: 'croissant',
    label: 'Croissant',
    defaultName: 'Croi',
    originLabel: 'Trigo',
    fill: '#6D4AFF',
    tone: '#5232DB',
    eye: '#FFFFFF',
    cardBg: '#EFEAFF',
    path: 'M 14 82 C 11 67 20 43 37 32 C 45 26 53 24 60 24 C 67 24 75 26 83 32 C 100 43 109 67 106 82 C 104 92 94 94 86 87 C 81 82 74 79 60 79 C 46 79 39 82 34 87 C 26 94 16 92 14 82 Z',
    glazePath: 'M 38 27 C 44 43 45 64 41 85 L 33 87 C 37 66 36 46 31 31 Z M 82 27 L 89 31 C 84 46 83 66 87 87 L 79 85 C 75 64 76 43 82 27 Z',
    eyeX: 60,
    eyeY: 54,
    tilt: 0,
  },
  {
    id: 'torta',
    label: 'Torta',
    defaultName: 'Tori',
    originLabel: 'Bizcocho',
    fill: '#1B6EF3',
    tone: '#1051C2',
    eye: '#FFFFFF',
    cardBg: '#E5F1FF',
    path: 'M 22 54 C 22 46 31 39 65 25 C 82 18 97 26 97 41 L 97 82 C 97 93 89 98 75 98 L 35 98 C 25 98 22 92 22 83 Z',
    glazePath: 'M 20 43 C 34 37 56 27 75 20 H 99 V 40 C 90 45 78 46 70 43 C 62 40 53 47 44 49 C 35 51 27 52 20 53 Z M 20 79 H 99 V 87 H 20 Z',
    eyeX: 62,
    eyeY: 62,
    tilt: -2,
  },
  {
    id: 'galleta',
    label: 'Galleta',
    defaultName: 'Gali',
    originLabel: 'Chispita',
    fill: '#22A366',
    tone: '#17804D',
    eye: '#FFFFFF',
    cardBg: '#E3F8EE',
    path: 'M 60 22 C 67 22 73 23.5 78 26.5 C 75.5 31 77.5 36.5 82.5 38 C 86.5 39.2 90 38 92.5 36 C 98 43 101 51.5 101 61 C 101 84 84 99 60 99 C 36 99 19 84 19 61 C 19 38 36 22 60 22 Z',
    details: [
      { d: 'M 33 41 A 5.5 5.5 0 1 0 44 41 A 5.5 5.5 0 1 0 33 41 Z', color: 'tone', clipped: true },
      { d: 'M 56 32 A 4 4 0 1 0 64 32 A 4 4 0 1 0 56 32 Z', color: 'tone', clipped: true },
      { d: 'M 28 73 A 5 5 0 1 0 38 73 A 5 5 0 1 0 28 73 Z', color: 'tone', clipped: true },
      { d: 'M 79 75 A 5.5 5.5 0 1 0 90 75 A 5.5 5.5 0 1 0 79 75 Z', color: 'tone', clipped: true },
      { d: 'M 94 25 A 2.6 2.6 0 1 0 99.2 25 A 2.6 2.6 0 1 0 94 25 Z', color: 'fill', clipped: false },
    ],
    eyeX: 58,
    eyeY: 60,
    tilt: 3,
  },
];
