export type IllustrationFill =
  'none' | 'ink' | 'card' | 'lavender' | 'mint' | 'peach' | 'vanilla' | 'rose';

export type IllustrationShape =
  | { kind: 'path'; d: string; fill?: IllustrationFill; stroke?: boolean }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill?: IllustrationFill; stroke?: boolean }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: IllustrationFill;
      stroke?: boolean;
      rotate?: number;
    }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      fill?: IllustrationFill;
      stroke?: boolean;
    };

export interface Illustration {
  viewBox: number;
  strokeWidth: number;
  shapes: IllustrationShape[];
}

export type MascotPoseName = 'hello' | 'happy' | 'resting' | 'pointing';

const ears = (y: number, left = 38, right = 82): IllustrationShape[] => [
  { kind: 'circle', cx: left, cy: y, r: 9, fill: 'lavender' },
  { kind: 'circle', cx: right, cy: y, r: 9, fill: 'lavender' },
];

const feet = (left = 46, right = 74): IllustrationShape[] => [
  { kind: 'ellipse', cx: left, cy: 108, rx: 9, ry: 5, fill: 'lavender' },
  { kind: 'ellipse', cx: right, cy: 108, rx: 9, ry: 5, fill: 'lavender' },
];

const dot = (cx: number, cy: number, r: number, fill: IllustrationFill): IllustrationShape => ({
  kind: 'circle',
  cx,
  cy,
  r,
  fill,
  stroke: false,
});

/** Tico, the child-area mascot. Drawn with ink strokes over pastel fills. */
export const mascotPoses: Record<MascotPoseName, Illustration> = {
  hello: {
    viewBox: 120,
    strokeWidth: 2.5,
    shapes: [
      ...ears(34),
      ...feet(),
      { kind: 'path', d: 'M25 74Q14 82 18 94' },
      { kind: 'ellipse', cx: 60, cy: 68, rx: 36, ry: 38, fill: 'lavender' },
      { kind: 'path', d: 'M94 70Q108 62 104 46' },
      { kind: 'circle', cx: 104, cy: 42, r: 6, fill: 'lavender' },
      dot(46, 62, 3.5, 'ink'),
      dot(74, 62, 3.5, 'ink'),
      dot(39, 74, 5, 'peach'),
      dot(81, 74, 5, 'peach'),
      { kind: 'path', d: 'M50 76Q60 84 70 76' },
    ],
  },
  happy: {
    viewBox: 120,
    strokeWidth: 2.5,
    shapes: [
      ...ears(34),
      ...feet(),
      { kind: 'path', d: 'M25 70Q12 62 16 46' },
      { kind: 'circle', cx: 16, cy: 42, r: 6, fill: 'lavender' },
      { kind: 'ellipse', cx: 60, cy: 68, rx: 36, ry: 38, fill: 'lavender' },
      { kind: 'path', d: 'M95 70Q108 62 104 46' },
      { kind: 'circle', cx: 104, cy: 42, r: 6, fill: 'lavender' },
      { kind: 'path', d: 'M40 63Q46 56 52 63M68 63Q74 56 80 63' },
      dot(39, 74, 5, 'peach'),
      dot(81, 74, 5, 'peach'),
      { kind: 'path', d: 'M48 75Q60 88 72 75Z', fill: 'card' },
      { kind: 'path', d: 'M60 12v6M52 16l2 5M68 16l-2 5' },
    ],
  },
  resting: {
    viewBox: 120,
    strokeWidth: 2.5,
    shapes: [
      ...ears(40),
      ...feet(),
      { kind: 'ellipse', cx: 60, cy: 74, rx: 36, ry: 34, fill: 'lavender' },
      { kind: 'path', d: 'M40 68Q46 74 52 68M68 68Q74 74 80 68' },
      dot(39, 79, 5, 'peach'),
      dot(81, 79, 5, 'peach'),
      { kind: 'path', d: 'M54 82Q60 86 66 82' },
      { kind: 'path', d: 'M96 14a12 12 0 1 0 12 16a10 10 0 0 1-12-16Z', fill: 'vanilla' },
      { kind: 'path', d: 'M78 18h8l-8 9h8' },
    ],
  },
  pointing: {
    viewBox: 120,
    strokeWidth: 2.5,
    shapes: [
      ...ears(34, 34, 78),
      ...feet(42, 70),
      { kind: 'path', d: 'M21 74Q10 82 14 94' },
      { kind: 'ellipse', cx: 56, cy: 68, rx: 36, ry: 38, fill: 'lavender' },
      { kind: 'path', d: 'M90 74Q102 76 110 72' },
      { kind: 'path', d: 'M110 72l-6-4M110 72l-6 4' },
      dot(46, 62, 3.5, 'ink'),
      dot(68, 62, 3.5, 'ink'),
      dot(37, 74, 5, 'peach'),
      dot(77, 74, 5, 'peach'),
      { kind: 'path', d: 'M48 76Q58 84 68 76' },
    ],
  },
};

/** Skill levels drawn as a growing plant. Always shown next to the level name. */
export const levelIllustrations: Record<1 | 2 | 3 | 4, Illustration> = {
  1: {
    viewBox: 48,
    strokeWidth: 2.5,
    shapes: [
      { kind: 'path', d: 'M6 42c8-8 28-8 36 0Z', fill: 'peach' },
      { kind: 'ellipse', cx: 24, cy: 30, rx: 5, ry: 7, fill: 'mint', rotate: -20 },
    ],
  },
  2: {
    viewBox: 48,
    strokeWidth: 2.5,
    shapes: [
      { kind: 'path', d: 'M6 42c8-8 28-8 36 0Z', fill: 'peach' },
      { kind: 'path', d: 'M24 38V22' },
      { kind: 'path', d: 'M24 26c-9 0-12-5-12-11 8 0 12 4 12 11Z', fill: 'mint' },
      { kind: 'path', d: 'M24 22c0-7 4-11 12-11 0 7-4 11-12 11Z', fill: 'mint' },
    ],
  },
  3: {
    viewBox: 48,
    strokeWidth: 2.5,
    shapes: [
      { kind: 'path', d: 'M6 44c8-8 28-8 36 0Z', fill: 'peach' },
      { kind: 'path', d: 'M24 40V12' },
      { kind: 'path', d: 'M24 34c-8 0-11-4-11-9 7 0 11 3 11 9Z', fill: 'mint' },
      { kind: 'path', d: 'M24 28c0-6 4-9 11-9 0 6-4 9-11 9Z', fill: 'mint' },
      { kind: 'path', d: 'M24 22c-6 0-9-3-9-8 6 0 9 3 9 8Z', fill: 'mint' },
      { kind: 'circle', cx: 24, cy: 9, r: 4, fill: 'rose' },
    ],
  },
  4: {
    viewBox: 48,
    strokeWidth: 2.5,
    shapes: [
      { kind: 'rect', x: 21, y: 28, width: 6, height: 14, fill: 'peach' },
      { kind: 'circle', cx: 14, cy: 24, r: 8, fill: 'mint' },
      { kind: 'circle', cx: 34, cy: 24, r: 8, fill: 'mint' },
      { kind: 'circle', cx: 24, cy: 16, r: 11, fill: 'mint' },
      { kind: 'path', d: 'M8 43h32' },
    ],
  },
};

/** Path of the remaining slice of the visual timer disc (viewBox 96, radius 44). */
export function timerSlicePath(fraction: number, center = 48, radius = 44): string {
  const value = Math.min(Math.max(fraction, 0), 1);
  if (value === 0) return '';
  if (value === 1) {
    return `M${center} ${center - radius}A${radius} ${radius} 0 1 1 ${center - 0.01} ${center - radius}Z`;
  }
  const angle = value * 2 * Math.PI;
  const x = center + radius * Math.sin(angle);
  const y = center - radius * Math.cos(angle);
  const large = value > 0.5 ? 1 : 0;
  return `M${center} ${center}L${center} ${center - radius}A${radius} ${radius} 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`;
}
