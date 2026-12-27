import { Text, View } from 'react-native';
import type { IconName } from '@app/icons';
import { Icon as InnerIcon } from '@app/icons/native';
import type { SkillMeterProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { ProgressBar } from '../../feedback/progress-bar/progress-bar';
import { createSkillMeterStyles } from './skill-meter.styles';

export function SkillMeter({
  name,
  iconName,
  level,
  progress,
  max,
  valueText,
  testID,
}: SkillMeterProps) {
  const theme = useUiTheme();
  const styles = createSkillMeterStyles(theme);

  return (
    <View style={styles.meter} testID={testID}>
      <View style={styles.iconWrap}>
        <InnerIcon name={iconName as IconName} color={theme.colors.text.default} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[textStyle('body', theme, 'bold'), styles.name]}>{name}</Text>
          <Text style={[textStyle('label', theme, 'bold'), styles.level]}>{level}</Text>
        </View>
        <ProgressBar value={progress} max={max} label={name} valueText={valueText} />
      </View>
    </View>
  );
}
