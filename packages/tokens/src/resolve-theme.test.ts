import { describe, expect, it } from 'vitest';
import { assertContrast, contrastRatio } from './contrast';
import { resolveTheme, shadowToCss } from './resolve-theme';
import { themes } from './themes';
import type { Area, Complexity, Contrast, FontFamily, FontLevel, ThemeMode } from './types';

describe('resolveTheme', () => {
  it('resolves all 384 preference and area combinations', () => {
    const areas: Area[] = ['guardian', 'child'];
    const modes: ThemeMode[] = ['light', 'dark'];
    const contrasts: Contrast[] = ['standard', 'high'];
    const families: FontFamily[] = ['default', 'readable', 'dyslexia'];
    const levels: FontLevel[] = [1, 2, 3, 4];
    const complexities: Complexity[] = ['standard', 'simple'];
    let combinations = 0;

    for (const area of areas) {
      for (const theme of modes) {
        for (const contrast of contrasts) {
          for (const fontFamily of families) {
            for (const fontLevel of levels) {
              for (const complexity of complexities) {
                for (const reducedMotion of [false, true]) {
                  const resolved = resolveTheme(
                    { theme, contrast, fontFamily, fontLevel, complexity, reducedMotion },
                    {},
                    area,
                  );
                  expect(resolved.colors).toBe(themes[area][`${theme}-${contrast}`]);
                  expect(resolved.typography.fontScale).toBeCloseTo(
                    [1, 1.15, 1.3, 1.5][fontLevel - 1] ?? 1,
                  );
                  expect(resolved.motion.enabled).toBe(!reducedMotion);
                  expect(resolved.motion.duration.short).toBe(reducedMotion ? 0 : 150);
                  expect(resolved.attributes['data-font-level']).toBe(String(fontLevel));
                  expect(resolved.attributes['data-area']).toBe(area);
                  combinations += 1;
                }
              }
            }
          }
        }
      }
    }
    expect(combinations).toBe(384);
  });

  it('uses system theme and motion until preferences are saved', () => {
    const resolved = resolveTheme({}, { colorScheme: 'dark', reducedMotion: true });
    expect(resolved.mode).toBe('dark');
    expect(resolved.area).toBe('guardian');
    expect(resolved.reducedMotion).toBe(true);
    expect(resolved.motion.enabled).toBe(false);
  });

  it('multiplies rather than replaces the system font scale', () => {
    const resolved = resolveTheme({ fontLevel: 4 }, { fontScale: 1.2 });
    expect(resolved.typography.fontScale).toBeCloseTo(1.8);
    expect(resolved.typography.fontSize.body).toBeCloseTo(28.8);
  });

  it('applies the guardian and child area scales', () => {
    const guardian = resolveTheme({});
    const child = resolveTheme({}, {}, 'child');
    expect(guardian.space.touchMin).toBe(48);
    expect(child.space.touchMin).toBe(56);
    expect(guardian.typography.fontSize.body).toBe(16);
    expect(child.typography.fontSize.body).toBe(18);
    expect(guardian.shape.radius).toMatchObject({ field: 8, button: 12, card: 16 });
    expect(child.shape.radius).toMatchObject({ field: 20, button: 999, card: 28, chip: 20 });
    expect(guardian.shape.borderWidth).toBe(1);
    expect(child.shape.borderWidth).toBe(2);
    expect(child.typography.roundedHeadings).toBe(true);
    expect(resolveTheme({ fontFamily: 'dyslexia' }, {}, 'child').typography.roundedHeadings).toBe(
      false,
    );
  });

  it('keeps density independent from touch targets', () => {
    expect(resolveTheme({ complexity: 'simple' }).space.touchMin).toBe(48);
  });

  it('applies high contrast borders and removes shadows', () => {
    for (const area of ['guardian', 'child'] as const) {
      const resolved = resolveTheme({ contrast: 'high' }, {}, area);
      expect(resolved.shape.borderWidth).toBe(2);
      expect(resolved.shape.shadow).toEqual({ card: null, lift: null });
    }
    expect(shadowToCss(resolveTheme({}, {}, 'child').shape.shadow.card)).toBe(
      '0 2px 0px rgb(27 31 59 / 6%)',
    );
    expect(shadowToCss(null)).toBe('none');
  });
});

const pillPairs = [
  ['success', 'mint'],
  ['attention', 'vanilla'],
  ['info', 'sky'],
] as const;

describe('theme contrast', () => {
  const entries = (['guardian', 'child'] as const).flatMap((area) =>
    Object.entries(themes[area]).map(([key, colors]) => [`${area} ${key}`, colors] as const),
  );

  it.each(entries)('%s meets WCAG contrast targets', (name, colors) => {
    const high = name.endsWith('-high');
    const textMinimum = high ? 7 : 4.5;
    const interfaceMinimum = high ? 7 : 3;
    const surfaces = [
      colors.surface.page,
      colors.surface.card,
      colors.surface.muted,
      ...Object.values(colors.surface.pastel),
    ];

    for (const surface of surfaces) {
      assertContrast(colors.text.default, surface, textMinimum);
      assertContrast(colors.text.muted, surface, textMinimum);
    }
    assertContrast(colors.action.onPrimary, colors.action.primary, textMinimum);
    assertContrast(colors.action.onHelp, colors.action.help, textMinimum);
    expect(
      Math.max(
        contrastRatio(colors.action.help, colors.surface.page),
        contrastRatio(colors.action.helpBorder, colors.surface.page),
      ),
    ).toBeGreaterThanOrEqual(interfaceMinimum);
    assertContrast(colors.action.primary, colors.surface.page, interfaceMinimum);
    assertContrast(colors.action.primary, colors.surface.card, interfaceMinimum);
    assertContrast(colors.action.secondaryBorder, colors.action.secondary, interfaceMinimum);
    assertContrast(colors.text.default, colors.action.secondary, textMinimum);
    assertContrast(colors.border.default, colors.surface.page, interfaceMinimum);
    assertContrast(colors.border.default, colors.surface.card, interfaceMinimum);
    assertContrast(colors.focus.outline, colors.surface.page, interfaceMinimum);
    assertContrast(colors.focus.outline, colors.surface.card, interfaceMinimum);
    assertContrast(colors.accent.points, colors.surface.page, textMinimum);
    assertContrast(colors.accent.points, colors.surface.card, textMinimum);
    assertContrast(colors.accent.points, colors.surface.pastel.peach, textMinimum);

    for (const tone of ['success', 'attention', 'info', 'danger'] as const) {
      assertContrast(colors.feedback[tone], colors.surface.page, textMinimum);
      assertContrast(colors.feedback[tone], colors.surface.card, textMinimum);
    }
    for (const [tone, pastel] of pillPairs) {
      assertContrast(colors.feedback[tone], colors.surface.pastel[pastel], textMinimum);
      assertContrast(colors.feedback[tone], colors.feedback[`${tone}Surface`], textMinimum);
      assertContrast(colors.text.default, colors.feedback[`${tone}Surface`], textMinimum);
    }
    assertContrast(colors.feedback.notice, colors.feedback.noticeSurface, textMinimum);
    assertContrast(colors.text.default, colors.feedback.noticeSurface, textMinimum);
    for (const period of Object.values(colors.period)) {
      assertContrast(colors.text.default, period, textMinimum);
    }
  });

  it('rejects a pair below the minimum', () => {
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(4.5);
    expect(() => assertContrast('#777777', '#888888', 4.5)).toThrow(/below 4.5:1/);
  });
});
