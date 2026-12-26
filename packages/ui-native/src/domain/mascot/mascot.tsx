import { View } from 'react-native';
import { mascotPoses } from '@app/icons';
import type { MascotProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { IllustrationSvg } from '../illustration-svg';

export function Mascot({ pose, size = 120, accessibilityLabel, testID }: MascotProps) {
  const theme = useUiTheme();
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!accessibilityLabel}
      testID={testID}
    >
      <IllustrationSvg art={mascotPoses[pose]} size={size} theme={theme} />
    </View>
  );
}
