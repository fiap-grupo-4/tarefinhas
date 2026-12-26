import type { ShadowSpec } from '@app/tokens';
import type { ViewStyle } from 'react-native';

export function shadowStyle(shadow: ShadowSpec | null): ViewStyle {
  if (!shadow) return {};
  return {
    shadowColor: shadow.color,
    shadowOpacity: shadow.opacity,
    shadowRadius: shadow.blur / 2,
    shadowOffset: { width: 0, height: shadow.offsetY },
    elevation: Math.max(shadow.offsetY, 1),
  };
}
