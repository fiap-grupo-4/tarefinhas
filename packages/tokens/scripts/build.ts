import { mkdirSync, writeFileSync } from 'node:fs';
import { primitives } from '../src/primitives';
import { shadowToCss } from '../src/resolve-theme';
import { semantic } from '../src/semantic';
import { shadows, themes } from '../src/themes';
import type { Area, ThemeKey } from '../src/types';

type Entry = [string, string | number];

function flatten(value: object, prefix: string): Entry[] {
  return Object.entries(value).flatMap(([key, entry]) => {
    const name = prefix ? `${prefix}-${key}` : key;
    if (typeof entry === 'object' && entry !== null) {
      return flatten(entry, name);
    }
    return [[name, entry as string | number]];
  });
}

function declarations(entries: Entry[], unit = '', indent = '  '): string {
  return entries.map(([name, value]) => `${indent}--${name}: ${value}${unit};`).join('\n');
}

function block(selector: string, body: string): string {
  return `${selector} {\n${body}\n}`;
}

const areas: Area[] = ['guardian', 'child'];
const themeKeys: ThemeKey[] = ['light-standard', 'dark-standard', 'light-high', 'dark-high'];

function areaThemeEntries(area: Area, key: ThemeKey): Entry[] {
  const shape = semantic.shape.area[area];
  return [
    ...flatten(themes[area][key], `${area}-color`),
    [`${area}-shadow-card`, shadowToCss(shadows[area][key].card)],
    [`${area}-shadow-lift`, shadowToCss(shadows[area][key].lift)],
    [
      `${area}-border-width`,
      `${key.endsWith('-high') ? shape.borderWidthHigh : shape.borderWidth}px`,
    ],
  ];
}

function themeDeclarations(key: ThemeKey, indent = '  '): string {
  return declarations(
    areas.flatMap((area) => areaThemeEntries(area, key)),
    '',
    indent,
  );
}

const themeSelectors: Record<ThemeKey, string> = {
  'light-standard': ":root, [data-theme='light'][data-contrast='standard']",
  'dark-standard': "[data-theme='dark'][data-contrast='standard']",
  'light-high':
    ":root:not([data-theme])[data-contrast='high'], [data-theme='light'][data-contrast='high']",
  'dark-high': "[data-theme='dark'][data-contrast='high']",
};

const mappedNames = [
  ...flatten(themes.guardian['light-standard'], 'color').map(([name]) => name),
  'shadow-card',
  'shadow-lift',
  'border-width',
];

function areaMapping(area: Area): string {
  const shape = semantic.shape.area[area];
  const sizes = semantic.typography.size[area];
  const lines = [
    ...mappedNames.map((name) => `  --${name}: var(--${area}-${name});`),
    declarations(flatten(shape.radius, 'radius'), 'px'),
    `  --touch-min: ${semantic.touch[area]}px;`,
    `  --font-weight-action: ${semantic.typography.actionWeight[area]};`,
    ...Object.entries(sizes).map(([key, value]) => `  --font-size-${key}: ${value / 16}rem;`),
    `  --font-family-heading: ${area === 'child' ? 'var(--font-family-heading-child)' : 'var(--font-family)'};`,
  ];
  return lines.join('\n');
}

const webFontFamilies = {
  default: "var(--font-nunito), 'Nunito Sans', sans-serif",
  readable: "var(--font-atkinson), 'Atkinson Hyperlegible', sans-serif",
  dyslexia: 'var(--font-opendyslexic), OpenDyslexic, sans-serif',
} as const;

const roundedHeading = `var(--font-nunito-rounded), '${semantic.typography.roundedHeadingFamily}', ${webFontFamilies.default}`;

const numericGroups = [
  ['space', semantic.space, 'px'],
  ['font-weight', semantic.typography.weight, ''],
  ['motion-duration', semantic.motion.duration, 'ms'],
  ['breakpoint', semantic.breakpoint, 'px'],
] as const;

const rootVariables = [
  ...numericGroups.map(([name, values, unit]) => declarations(flatten(values, name), unit)),
  declarations(flatten(semantic.typography.variantLineHeight, 'line-height')),
  declarations([
    ['focus-width', `${semantic.shape.focusWidth}px`],
    ['focus-offset', `${semantic.shape.focusOffset}px`],
    ['motion-curve', semantic.motion.curve],
    ['motion-enabled', semantic.motion.enabled],
    ['density', semantic.density],
    ['font-family', webFontFamilies.default],
    ['font-family-heading-child', roundedHeading],
    ['line-height', semantic.typography.lineHeight.default],
    ['letter-spacing', `${semantic.typography.letterSpacing.default}em`],
    ['word-spacing', `${semantic.typography.wordSpacing.default}em`],
    ['font-max-line-length', `${semantic.typography.maxLineLength}ch`],
    ['font-scale', 1],
  ]),
].join('\n');

const fontBlocks = Object.keys(semantic.typography.family).map((font) => {
  const key = font as keyof typeof semantic.typography.family;
  const heading = key === 'default' ? roundedHeading : webFontFamilies[key];
  return `[data-font='${font}'] {\n  --font-family: ${webFontFamilies[key]};\n  --font-family-heading-child: ${heading};\n  --line-height: ${semantic.typography.lineHeight[key]};\n  --letter-spacing: ${semantic.typography.letterSpacing[key]}em;\n  --word-spacing: ${semantic.typography.wordSpacing[key]}em;\n}`;
});

const instantMotion = Object.keys(semantic.motion.duration)
  .map((key) => `--motion-duration-${key}: 0ms;`)
  .concat('--motion-enabled: 0;');

const css = [
  block(':root', `  font-size: 100%;\n${rootVariables}`),
  ...themeKeys.map((key) => block(themeSelectors[key], themeDeclarations(key))),
  '@media (prefers-color-scheme: dark) {\n' +
    block(
      ':root:not([data-theme])',
      `    color-scheme: dark;\n${themeDeclarations('dark-standard', '    ')}`,
    ).replace(/^/gm, '  ') +
    '\n' +
    block(
      ":root:not([data-theme])[data-contrast='high']",
      themeDeclarations('dark-high', '    '),
    ).replace(/^/gm, '  ') +
    '\n}',
  block(":root, [data-area='guardian'], [data-theme], [data-contrast]", areaMapping('guardian')),
  block(
    "[data-area='child'], [data-area='child'] [data-theme], [data-area='child'] [data-contrast]",
    areaMapping('child'),
  ),
  ...fontBlocks,
  "[data-font-level='2'] { font-size: 115%; --font-scale: 1.15; }",
  "[data-font-level='3'] { font-size: 130%; --font-scale: 1.3; }",
  "[data-font-level='4'] { font-size: 150%; --font-scale: 1.5; }",
  block("[data-motion='reduced']", instantMotion.map((line) => `  ${line}`).join('\n')),
  `@media (prefers-reduced-motion: reduce) {\n  :root:not([data-motion='enabled']) {\n${instantMotion.map((line) => `    ${line}`).join('\n')}\n  }\n}`,
  "[data-complexity='simple'] {\n  --density: simple;\n}",
].join('\n\n');

const output = new URL('../dist/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('tokens.css', output), `${css}\n`);
writeFileSync(
  new URL('tokens.json', output),
  `${JSON.stringify({ primitives, semantic, themes, shadows }, null, 2)}\n`,
);
