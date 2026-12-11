import { readFileSync, writeFileSync } from 'node:fs';
const src = JSON.parse(readFileSync('pip.scene.json', 'utf8'));

// Huesos: posición ABSOLUTA del pivote en el artboard (400×400) y su padre.
const groups = {
  shadow: { abs: [200, 352] },
  pip: { abs: [200, 345] },
  body: { abs: [200, 345], parent: 'pip' },
  armL: { abs: [106, 250], parent: 'body' },
  armR: { abs: [294, 250], parent: 'body' },
  sprout: { abs: [201, 152], parent: 'body' },
  face: { abs: [200, 240], parent: 'body' },
  eyeL: { abs: [166, 236], parent: 'face' },
  eyeR: { abs: [234, 236], parent: 'face' },
  spark1: { abs: [112, 170], parent: 'pip' },
  spark2: { abs: [296, 150], parent: 'pip' },
  spark3: { abs: [318, 214], parent: 'pip' },
};
// Partes en el orden del SVG (orden de dibujo).
const parts = [
  ['shadowShape', 'shadow'], ['armLShape', 'armL'], ['armRShape', 'armR'], ['footL', 'body'], ['footR', 'body'],
  ['bodyShape', 'body'], ['belly', 'body'], ['shine', 'body'], ['stem', 'sprout'], ['leafL', 'sprout'], ['leafR', 'sprout'],
  ['eyeLShape', 'eyeL'], ['eyeLShine', 'eyeL'], ['eyeRShape', 'eyeR'], ['eyeRShine', 'eyeR'], ['cheekL', 'face'], ['cheekR', 'face'],
  ['mouthSmile', 'face'], ['mouthOpen', 'face'], ['mouthFrown', 'face'], ['spark1Shape', 'spark1'], ['spark2Shape', 'spark2'], ['spark3Shape', 'spark3'],
];
const hidden = new Set(['mouthOpen', 'mouthFrown', 'spark1Shape', 'spark2Shape', 'spark3Shape']);

const groupList = Object.entries(groups).map(([id, g]) => {
  const p = g.parent ? groups[g.parent].abs : [0, 0];
  return { id, x: g.abs[0] - p[0], y: g.abs[1] - p[1], ...(g.parent ? { parent: g.parent } : {}) };
});
const shapes = src.shapes.map((s, i) => {
  const [id, parent] = parts[i];
  const g = groups[parent].abs;
  return { ...s, id, parent, x: s.x - g[0], y: s.y - g[1], ...(hidden.has(id) ? { opacity: 0 } : {}) };
});

/* ------------------------------ Animaciones (60 fps) ------------------------------ */
const k = (pairs, easing = 'ease-in-out') => pairs.map(([frame, value, e]) => ({ frame, value, easing: e ?? easing }));
const T = (target, property, pairs, easing) => ({ target, property, keyframes: k(pairs, easing) });
// Valores de reposo: cada animación los fija para que el cambio de estado no deje restos.
const rest = (len, except = []) =>
  [
    T('pip', 'y', [[0, 345], [len, 345]]),
    T('body', 'rotation', [[0, 0], [len, 0]]),
    T('face', 'y', [[0, -105], [len, -105]]),
    T('mouthOpen', 'opacity', [[0, 0], [len, 0]]),
    T('mouthFrown', 'opacity', [[0, 0], [len, 0]]),
    T('mouthSmile', 'opacity', [[0, 1], [len, 1]]),
    ...['spark1Shape', 'spark2Shape', 'spark3Shape'].map((s) => T(s, 'opacity', [[0, 0], [len, 0]])),
  ].filter((t) => !except.includes(`${t.target}.${t.property}`));

const idle = {
  name: 'idle', fps: 60, duration: 210, loop: 'loop',
  tracks: [
    ...rest(210, ['face.y']),
    T('body', 'scaleY', [[0, 1], [105, 1.03], [210, 1]]),
    T('body', 'scaleX', [[0, 1], [105, 0.985], [210, 1]]),
    T('face', 'y', [[0, -105], [105, -108], [210, -105]]),
    T('sprout', 'rotation', [[0, -5], [105, 6], [210, -5]]),
    T('armL', 'rotation', [[0, 0], [105, -7], [210, 0]]),
    T('armR', 'rotation', [[0, 0], [105, 7], [210, 0]]),
    T('eyeL', 'scaleY', [[0, 1], [150, 1], [156, 0.1], [162, 1], [210, 1]]),
    T('eyeR', 'scaleY', [[0, 1], [150, 1], [156, 0.1], [162, 1], [210, 1]]),
    T('shadow', 'scaleX', [[0, 1], [105, 1.03], [210, 1]]),
  ],
};

const happy = {
  name: 'happy', fps: 60, duration: 66, loop: 'oneShot',
  tracks: [
    ...rest(66, ['pip.y', 'mouthOpen.opacity', 'mouthSmile.opacity', 'spark1Shape.opacity', 'spark2Shape.opacity', 'spark3Shape.opacity']),
    T('pip', 'y', [[0, 345, 'ease-out'], [6, 349, 'emphasized-decel'], [18, 282, 'ease-in'], [34, 345, 'ease-out'], [66, 345]]),
    T('body', 'scaleY', [[0, 1, 'ease-out'], [6, 0.9, 'ease-out'], [16, 1.07, 'ease-in-out'], [32, 1, 'ease-out'], [37, 0.86, 'ease-out-back'], [52, 1.02, 'ease-in-out'], [62, 1]]),
    T('body', 'scaleX', [[0, 1, 'ease-out'], [6, 1.08, 'ease-out'], [16, 0.95, 'ease-in-out'], [32, 1, 'ease-out'], [37, 1.12, 'ease-out-back'], [52, 0.99, 'ease-in-out'], [62, 1]]),
    T('armL', 'rotation', [[0, 0, 'emphasized-decel'], [14, 75], [42, 75, 'ease-in-out'], [58, 0]]),
    T('armR', 'rotation', [[0, 0, 'emphasized-decel'], [14, -75], [42, -75, 'ease-in-out'], [58, 0]]),
    T('mouthOpen', 'opacity', [[0, 0, 'hold'], [4, 1, 'hold'], [56, 0, 'hold'], [66, 0]]),
    T('mouthSmile', 'opacity', [[0, 1, 'hold'], [4, 0, 'hold'], [56, 1, 'hold'], [66, 1]]),
    T('eyeL', 'scaleY', [[0, 1], [8, 0.55], [50, 0.55], [60, 1]]),
    T('eyeR', 'scaleY', [[0, 1], [8, 0.55], [50, 0.55], [60, 1]]),
    T('shadow', 'scaleX', [[0, 1], [18, 0.68], [34, 1.05], [44, 1]]),
    T('sprout', 'rotation', [[0, 0], [16, -14], [34, 16], [48, -6], [62, 0]]),
    ...[['spark1', 10], ['spark2', 14], ['spark3', 18]].flatMap(([s, at]) => [
      T(`${s}Shape`, 'opacity', [[0, 0, 'hold'], [at, 0, 'ease-out'], [at + 6, 1], [at + 32, 1, 'ease-in'], [Math.min(at + 42, 66), 0]]),
      T(s, 'scaleX', [[0, 0.2, 'hold'], [at, 0.2, 'ease-out-back'], [at + 12, 1.1, 'ease-out'], [at + 20, 1]]),
      T(s, 'scaleY', [[0, 0.2, 'hold'], [at, 0.2, 'ease-out-back'], [at + 12, 1.1, 'ease-out'], [at + 20, 1]]),
      T(s, 'rotation', [[0, 0], [66, 60]], 'ease-out'),
    ]),
  ],
};

const sad = {
  name: 'sad', fps: 60, duration: 100, loop: 'oneShot',
  tracks: [
    ...rest(100, ['face.y', 'mouthFrown.opacity', 'mouthSmile.opacity', 'body.rotation']),
    T('face', 'y', [[0, -105, 'ease-out'], [18, -97], [80, -97, 'ease-in-out'], [100, -105]]),
    T('sprout', 'rotation', [[0, 0, 'ease-out'], [22, -30], [80, -30, 'ease-in-out'], [100, 0]]),
    T('body', 'scaleY', [[0, 1, 'ease-out'], [18, 0.95], [80, 0.95, 'ease-in-out'], [100, 1]]),
    T('body', 'scaleX', [[0, 1, 'ease-out'], [18, 1.03], [80, 1.03, 'ease-in-out'], [100, 1]]),
    T('body', 'rotation', [[0, 0], [24, 0], [30, -3], [36, 3], [42, -2], [48, 0], [100, 0]]),
    T('mouthFrown', 'opacity', [[0, 0, 'hold'], [8, 1, 'hold'], [86, 0, 'hold'], [100, 0]]),
    T('mouthSmile', 'opacity', [[0, 1, 'hold'], [8, 0, 'hold'], [86, 1, 'hold'], [100, 1]]),
    T('eyeL', 'scaleY', [[0, 1], [18, 0.72], [80, 0.72], [100, 1]]),
    T('eyeR', 'scaleY', [[0, 1], [18, 0.72], [80, 0.72], [100, 1]]),
    T('armL', 'rotation', [[0, 0], [18, -14], [80, -14], [100, 0]]),
    T('armR', 'rotation', [[0, 0], [18, 14], [80, 14], [100, 0]]),
    T('shadow', 'scaleX', [[0, 1], [100, 1]]),
  ],
};

const wave = {
  name: 'wave', fps: 60, duration: 84, loop: 'oneShot',
  tracks: [
    ...rest(84, ['body.rotation', 'mouthOpen.opacity', 'mouthSmile.opacity']),
    T('armR', 'rotation', [[0, 0, 'emphasized-decel'], [14, -118], [24, -86], [34, -118], [44, -86], [54, -118, 'ease-in-out'], [72, 0]]),
    T('armL', 'rotation', [[0, 0], [84, 0]]),
    T('body', 'rotation', [[0, 0], [14, -4], [56, -4], [72, 0]]),
    T('body', 'scaleY', [[0, 1], [84, 1]]),
    T('body', 'scaleX', [[0, 1], [84, 1]]),
    T('mouthOpen', 'opacity', [[0, 0, 'hold'], [6, 1, 'hold'], [64, 0, 'hold'], [84, 0]]),
    T('mouthSmile', 'opacity', [[0, 1, 'hold'], [6, 0, 'hold'], [64, 1, 'hold'], [84, 1]]),
    T('eyeL', 'scaleY', [[0, 1], [10, 0.6], [62, 0.6], [72, 1]]),
    T('eyeR', 'scaleY', [[0, 1], [10, 0.6], [62, 0.6], [72, 1]]),
    T('sprout', 'rotation', [[0, 0], [24, 10], [48, -8], [72, 0]]),
    T('shadow', 'scaleX', [[0, 1], [84, 1]]),
  ],
};

const ms = (a) => Math.round((a.duration / a.fps) * 1000);
const scene = {
  artboard: { name: 'Pip', width: 400, height: 400 },
  groups: groupList,
  shapes,
  animations: [idle, happy, sad, wave],
  stateMachine: {
    name: 'Pip',
    inputs: [
      { name: 'happy', type: 'trigger' },
      { name: 'sad', type: 'trigger' },
      { name: 'wave', type: 'trigger' },
    ],
    states: [
      { name: 'idle', animation: 'idle' },
      { name: 'happy', animation: 'happy' },
      { name: 'sad', animation: 'sad' },
      { name: 'wave', animation: 'wave' },
    ],
    transitions: [
      { from: 'entry', to: 'idle' },
      { from: 'idle', to: 'happy', condition: { input: 'happy' } },
      { from: 'idle', to: 'sad', condition: { input: 'sad' } },
      { from: 'idle', to: 'wave', condition: { input: 'wave' } },
      { from: 'wave', to: 'happy', condition: { input: 'happy' } },
      { from: 'happy', to: 'idle', exitTimeMs: ms(happy) },
      { from: 'sad', to: 'idle', exitTimeMs: ms(sad) },
      { from: 'wave', to: 'idle', exitTimeMs: ms(wave) },
    ],
  },
};
writeFileSync('pip.rig.json', JSON.stringify(scene));
console.log('bytes', JSON.stringify(scene).length, 'shapes', shapes.length, 'groups', groupList.length);
