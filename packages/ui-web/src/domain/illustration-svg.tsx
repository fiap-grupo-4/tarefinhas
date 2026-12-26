import type { Illustration, IllustrationFill } from '@app/icons';

const fillVar: Record<IllustrationFill, string> = {
  none: 'none',
  ink: 'var(--color-text-default)',
  card: 'var(--color-surface-card)',
  lavender: 'var(--color-surface-pastel-lavender)',
  mint: 'var(--color-surface-pastel-mint)',
  peach: 'var(--color-surface-pastel-peach)',
  vanilla: 'var(--color-surface-pastel-vanilla)',
  rose: 'var(--color-surface-pastel-rose)',
};

export function IllustrationSvg({ art, size }: { art: Illustration; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${art.viewBox} ${art.viewBox}`}
      fill="none"
      stroke="var(--color-text-default)"
      strokeWidth={art.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {art.shapes.map((shape, index) => {
        const common = {
          fill: fillVar[shape.fill ?? 'none'],
          stroke: shape.stroke === false ? 'none' : undefined,
        };
        switch (shape.kind) {
          case 'path':
            return <path key={index} d={shape.d} {...common} />;
          case 'circle':
            return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} {...common} />;
          case 'rect':
            return (
              <rect
                key={index}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                {...common}
              />
            );
          case 'ellipse':
            return (
              <ellipse
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                rx={shape.rx}
                ry={shape.ry}
                transform={
                  shape.rotate ? `rotate(${shape.rotate} ${shape.cx} ${shape.cy})` : undefined
                }
                {...common}
              />
            );
        }
      })}
    </svg>
  );
}
