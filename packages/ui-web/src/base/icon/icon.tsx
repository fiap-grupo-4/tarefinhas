import { Icon as InnerIcon } from '@app/icons/web';
import type { IconProps } from '@app/ui-contracts';

export function Icon({ name, size = 24, accessibilityLabel, testID }: IconProps) {
  return (
    <InnerIcon
      name={name}
      size={size}
      color="currentColor"
      {...(accessibilityLabel ? { accessibilityLabel } : {})}
      {...(testID ? { testID } : {})}
    />
  );
}
