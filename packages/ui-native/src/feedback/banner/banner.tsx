import { Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { BannerProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { toneColor, toneIcons, toneSurface } from '../tone';
import { createBannerStyles } from './banner.styles';

export function Banner({
  title,
  message,
  tone,
  iconName,
  actionLabel,
  onAction,
  testID,
}: BannerProps) {
  const theme = useUiTheme();
  const styles = createBannerStyles(theme);
  const color = toneColor(tone, theme);

  return (
    <View
      style={[styles.banner, { borderColor: color, backgroundColor: toneSurface(tone, theme) }]}
      accessibilityLiveRegion={tone === 'danger' || tone === 'warning' ? 'assertive' : 'polite'}
      testID={testID}
    >
      <InnerIcon name={(iconName as IconName | undefined) ?? toneIcons[tone]} color={color} />
      <View style={styles.content}>
        {title ? (
          <Text style={[textStyle('label', theme, 'extrabold'), styles.title]}>{title}</Text>
        ) : null}
        <Text style={[textStyle('body', theme, 'semibold'), styles.message]}>{message}</Text>
        {actionLabel && onAction ? (
          <Button label={actionLabel} onPress={onAction} variant="secondary" />
        ) : null}
      </View>
    </View>
  );
}
