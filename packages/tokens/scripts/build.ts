import { mkdirSync, writeFileSync } from 'node:fs';
import { primitives } from '../src/primitives';
import { semantic } from '../src/semantic';
import { themes } from '../src/themes';

function flatten(value: object, prefix: string): Array<[string, string | number]> {
  return Object.entries(value).flatMap(([key, entry]) => {
    const name = prefix ? `${prefix}-${key}` : key;
    if (typeof entry === 'object' && entry !== null) {
      return flatten(entry, name);
    }
    return [[name, entry as string | number]];
  });
}

function declarations(entries: Array<[string, string | number]>, unit = ''): string {
  return entries.map(([name, value]) => `  --${name}: ${value}${unit};`).join('\n');
}

function colorBlock(selector: string, colors: object): string {
  return `${selector} {\n${declarations(flatten(colors, 'color'))}\n}`;
}

const numericGroups = [
  ['space', semantic.space, 'px'],
  ['font-weight', semantic.typography.weight, ''],
  ['radius', semantic.shape.radius, 'px'],
  ['motion-duration', semantic.motion.duration, 'ms'],
  ['breakpoint', semantic.breakpoint, 'px'],
] as const;

function fontSizeDeclarations(sizes: typeof semantic.typography.size): string {
  return Object.entries(sizes)
    .map(([key, value]) => `  --font-size-${key}: ${Number(value) / 16}rem;`)
    .join('\n');
}

const webFontFamilies = {
  default: "var(--font-nunito), 'Nunito Sans', sans-serif",
  readable: "var(--font-atkinson), 'Atkinson Hyperlegible', sans-serif",
  dyslexia: 'var(--font-opendyslexic), OpenDyslexic, sans-serif',
} as const;

const rootVariables = [
  ...numericGroups.map(([name, values, unit]) => declarations(flatten(values, name), unit)),
  fontSizeDeclarations(semantic.typography.size),
  declarations([
    ['border-width', `${semantic.shape.borderWidth}px`],
    ['focus-width', `${semantic.shape.focusWidth}px`],
    ['focus-offset', `${semantic.shape.focusOffset}px`],
    ['shadow-card', semantic.shape.shadowCard],
    ['motion-curve', semantic.motion.curve],
    ['motion-enabled', semantic.motion.enabled],
    ['density', semantic.density],
    ['font-family', webFontFamilies.default],
    ['line-height', semantic.typography.lineHeight.default],
    ['letter-spacing', `${semantic.typography.letterSpacing.default}em`],
    ['word-spacing', `${semantic.typography.wordSpacing.default}em`],
    ['font-max-line-length', `${semantic.typography.maxLineLength}ch`],
    ['font-scale', 1],
  ]),
].join('\n');

const fontBlocks = Object.keys(semantic.typography.family).map((font) => {
  const key = font as keyof typeof semantic.typography.family;
  return `[data-font='${font}'] {\n  --font-family: ${webFontFamilies[key]};\n  --line-height: ${semantic.typography.lineHeight[key]};\n  --letter-spacing: ${semantic.typography.letterSpacing[key]}em;\n  --word-spacing: ${semantic.typography.wordSpacing[key]}em;\n}`;
});

const css = [
  ':root {\n  font-size: 100%;',
  rootVariables,
  '}',
  colorBlock(":root, [data-theme='light'][data-contrast='standard']", themes['light-standard']),
  colorBlock("[data-theme='dark'][data-contrast='standard']", themes['dark-standard']),
  colorBlock("[data-theme='light'][data-contrast='high']", themes['light-high']),
  colorBlock("[data-theme='dark'][data-contrast='high']", themes['dark-high']),
  '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n    color-scheme: dark;\n' +
    declarations(flatten(themes['dark-standard'], 'color')).replaceAll('\n', '\n  ') +
    '\n  }\n}',
  "[data-contrast='high'] {\n  --border-width: 2px;\n  --shadow-card: none;\n}",
  ...fontBlocks,
  "[data-font-level='2'] { font-size: 115%; --font-scale: 1.15; }",
  "[data-font-level='3'] { font-size: 130%; --font-scale: 1.3; }",
  "[data-font-level='4'] { font-size: 150%; --font-scale: 1.5; }",
  "[data-motion='reduced'] {\n  --motion-duration-short: 0ms;\n  --motion-duration-medium: 0ms;\n  --motion-duration-celebrate: 0ms;\n  --motion-enabled: 0;\n}",
  "@media (prefers-reduced-motion: reduce) {\n  :root:not([data-motion='enabled']) {\n    --motion-duration-short: 0ms;\n    --motion-duration-medium: 0ms;\n    --motion-duration-celebrate: 0ms;\n    --motion-enabled: 0;\n  }\n}",
  "[data-complexity='simple'] {\n  --touch-min: var(--space-touchChildMin);\n  --density: simple;\n}",
  ':root { --touch-min: var(--space-touchMin); }',
].join('\n\n');

const output = new URL('../dist/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('tokens.css', output), `${css}\n`);
writeFileSync(
  new URL('tokens.json', output),
  `${JSON.stringify({ primitives, semantic, themes }, null, 2)}\n`,
);
