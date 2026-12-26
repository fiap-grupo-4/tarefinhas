import { Image, Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { RewardCardProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { Button } from '../../actions/button/button';
import { createRewardCardStyles } from './reward-card.styles';

export function RewardCard({
  title,
  costLabel,
  iconName,
  imageUrl,
  missingLabel,
  requestLabel,
  onRequest,
  disabled = false,
  testID,
}: RewardCardProps) {
  const theme = useUiTheme();
  const styles = createRewardCardStyles(theme);

  return (
    <View style={styles.card} testID={testID}>
      {imageUrl ? (
        <Image style={styles.image} source={{ uri: imageUrl }} accessibilityElementsHidden />
      ) : (
        <View style={styles.iconWrap}>
          <InnerIcon
            name={(iconName as IconName | undefined) ?? 'gift'}
            size={32}
            color={theme.colors.text.default}
          />
        </View>
      )}
      <View style={styles.content}>
        <Text style={[textStyle('body', theme, 'bold'), styles.title]}>{title}</Text>
        <Text style={[textStyle('label', theme, 'bold'), styles.cost]}>{costLabel}</Text>
        {missingLabel ? (
          <Text style={[textStyle('caption', theme), styles.missing]}>{missingLabel}</Text>
        ) : null}
      </View>
      <Button label={requestLabel} onPress={onRequest} disabled={disabled} />
    </View>
  );
}
