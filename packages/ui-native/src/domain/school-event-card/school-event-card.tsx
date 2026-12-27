import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { SchoolEventCardProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { createSchoolEventCardStyles } from './school-event-card.styles';

export function SchoolEventCard({
  title,
  dateLabel,
  kindLabel,
  description,
  testID,
}: SchoolEventCardProps) {
  const theme = useUiTheme();
  const styles = createSchoolEventCardStyles(theme);

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.iconWrap}>
        <InnerIcon name="school" color={theme.colors.feedback.info} />
      </View>
      <View style={styles.content}>
        <Text style={[textStyle('label', theme, 'bold'), styles.kind]}>{kindLabel}</Text>
        <Text style={[textStyle('body', theme, 'bold'), styles.title]} accessibilityRole="header">
          {title}
        </Text>
        {description ? (
          <Text style={[textStyle('body', theme), styles.description]}>{description}</Text>
        ) : null}
        <Text style={[textStyle('caption', theme), styles.date]}>{dateLabel}</Text>
      </View>
    </View>
  );
}
