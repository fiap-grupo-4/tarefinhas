import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import type { Illustration, IllustrationFill } from '@app/icons';
import type { ResolvedTheme } from '@app/tokens';

function fillColor(fill: IllustrationFill | undefined, theme: ResolvedTheme): string {
  const pastel = theme.colors.surface.pastel;
  switch (fill ?? 'none') {
    case 'none':
      return 'none';
    case 'ink':
      return theme.colors.text.default;
    case 'card':
      return theme.colors.surface.card;
    case 'lavender':
      return pastel.lavender;
    case 'mint':
      return pastel.mint;
    case 'peach':
      return pastel.peach;
    case 'vanilla':
      return pastel.vanilla;
    case 'rose':
      return pastel.rose;
  }
}

export function IllustrationSvg({
  art,
  size,
  theme,
}: {
  art: Illustration;
  size: number;
  theme: ResolvedTheme;
}) {
  const ink = theme.colors.text.default;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${art.viewBox} ${art.viewBox}`}
      fill="none"
      stroke={ink}
      strokeWidth={art.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art.shapes.map((shape, index) => {
        const common = {
          fill: fillColor(shape.fill, theme),
          stroke: shape.stroke === false ? 'none' : ink,
        };
        switch (shape.kind) {
          case 'path':
            return <Path key={index} d={shape.d} {...common} />;
          case 'circle':
            return <Circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} {...common} />;
          case 'rect':
            return (
              <Rect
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
              <Ellipse
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                rx={shape.rx}
                ry={shape.ry}
                {...(shape.rotate
                  ? { transform: `rotate(${shape.rotate} ${shape.cx} ${shape.cy})` }
                  : {})}
                {...common}
              />
            );
        }
      })}
    </Svg>
  );
}
