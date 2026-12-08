function channel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const match = /^#(?<red>[\da-f]{2})(?<green>[\da-f]{2})(?<blue>[\da-f]{2})$/i.exec(hex);
  if (!match?.groups) {
    throw new Error(`Invalid six-digit hex color: ${hex}`);
  }
  const red = channel(Number.parseInt(match.groups.red ?? '', 16));
  const green = channel(Number.parseInt(match.groups.green ?? '', 16));
  const blue = channel(Number.parseInt(match.groups.blue ?? '', 16));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function assertContrast(foreground: string, background: string, minimum: number): void {
  const ratio = contrastRatio(foreground, background);
  if (ratio < minimum) {
    throw new Error(
      `Contrast ${ratio.toFixed(2)}:1 for ${foreground} on ${background} is below ${minimum}:1`,
    );
  }
}
