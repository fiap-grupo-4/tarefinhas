import { Icon as InnerIcon } from '@app/icons/native';
import type { IconProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';

export function Icon({ name, size = 24, accessibilityLabel, testID }: IconProps) {
  const theme = useUiTheme();

  return (
    <InnerIcon
      name={name}
      size={size}
      color={theme.colors.text.default}
      {...(accessibilityLabel ? { accessibilityLabel } : {})}
      {...(testID ? { testID } : {})}
    />
  );
}
