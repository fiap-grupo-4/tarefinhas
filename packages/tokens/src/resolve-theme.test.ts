import { describe, expect, it } from 'vitest';
import { assertContrast, contrastRatio } from './contrast';
import { resolveTheme } from './resolve-theme';
import { themes } from './themes';
import type { Complexity, Contrast, FontFamily, FontLevel, ThemeMode } from './types';

describe('resolveTheme', () => {
  it('resolves all 192 preference combinations', () => {
    const modes: ThemeMode[] = ['light', 'dark'];
    const contrasts: Contrast[] = ['standard', 'high'];
    const families: FontFamily[] = ['default', 'readable', 'dyslexia'];
    const levels: FontLevel[] = [1, 2, 3, 4];
    const complexities: Complexity[] = ['standard', 'simple'];
    let combinations = 0;

    for (const theme of modes) {
      for (const contrast of contrasts) {
        for (const fontFamily of families) {
          for (const fontLevel of levels) {
            for (const complexity of complexities) {
              for (const reducedMotion of [false, true]) {
                const resolved = resolveTheme({
                  theme,
                  contrast,
                  fontFamily,
                  fontLevel,
                  complexity,
                  reducedMotion,
                });
                expect(resolved.colors).toBe(themes[`${theme}-${contrast}`]);
                expect(resolved.typography.fontScale).toBeCloseTo(
                  [1, 1.15, 1.3, 1.5][fontLevel - 1] ?? 1,
                );
                expect(resolved.motion.enabled).toBe(!reducedMotion);
                expect(resolved.motion.duration.short).toBe(reducedMotion ? 0 : 150);
                expect(resolved.attributes['data-font-level']).toBe(String(fontLevel));
                combinations += 1;
              }
            }
          }
        }
      }
    }
    expect(combinations).toBe(192);
  });

  it('uses system theme and motion until preferences are saved', () => {
    const resolved = resolveTheme({}, { colorScheme: 'dark', reducedMotion: true });
    expect(resolved.mode).toBe('dark');
    expect(resolved.reducedMotion).toBe(true);
    expect(resolved.motion.enabled).toBe(false);
  });

  it('multiplies rather than replaces the system font scale', () => {
    const resolved = resolveTheme({ fontLevel: 4 }, { fontScale: 1.2 });
    expect(resolved.typography.fontScale).toBeCloseTo(1.8);
    expect(resolved.typography.fontSize.body).toBeCloseTo(28.8);
  });

  it('applies high contrast borders and reduced density preferences', () => {
    const resolved = resolveTheme({ contrast: 'high', complexity: 'simple' });
    expect(resolved.shape.borderWidth).toBe(2);
    expect(resolved.shape.shadowCard).toBe('none');
    expect(resolved.space.touchMin).toBe(56);
  });
});

describe('theme contrast', () => {
  it.each(Object.entries(themes))('%s meets WCAG contrast targets', (_key, colors) => {
    const high = _key.endsWith('-high');
    const textMinimum = high ? 7 : 4.5;
    const interfaceMinimum = high ? 7 : 3;

    assertContrast(colors.text.default, colors.surface.page, textMinimum);
    assertContrast(colors.text.default, colors.surface.card, textMinimum);
    assertContrast(colors.text.default, colors.surface.muted, textMinimum);
    assertContrast(colors.text.muted, colors.surface.page, textMinimum);
    assertContrast(colors.text.muted, colors.surface.card, textMinimum);
    assertContrast(colors.text.muted, colors.surface.muted, textMinimum);
    assertContrast(colors.action.onPrimary, colors.action.primary, textMinimum);
    assertContrast(colors.action.onDanger, colors.feedback.danger, textMinimum);
    assertContrast(colors.action.primary, colors.surface.page, interfaceMinimum);
    assertContrast(colors.action.primary, colors.surface.card, interfaceMinimum);
    assertContrast(colors.border.default, colors.surface.page, interfaceMinimum);
    assertContrast(colors.focus.outline, colors.surface.page, interfaceMinimum);
    assertContrast(colors.accent.points, colors.surface.page, textMinimum);

    for (const feedback of Object.values(colors.feedback)) {
      assertContrast(feedback, colors.surface.page, textMinimum);
    }
    for (const period of Object.values(colors.period)) {
      assertContrast(colors.text.default, period, textMinimum);
    }
  });

  it('rejects a pair below the minimum', () => {
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(4.5);
    expect(() => assertContrast('#777777', '#888888', 4.5)).toThrow(/below 4.5:1/);
  });
});
