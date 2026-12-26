import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { StatusPillProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { statusColor, statusIcons, statusSurface } from '../visuals';
import { createStatusPillStyles } from './status-pill.styles';

export function StatusPill({ status, label, testID }: StatusPillProps) {
  const theme = useUiTheme();
  const styles = createStatusPillStyles(theme);
  const color = statusColor(status, theme);

  return (
    <View
      style={[styles.pill, { borderColor: color, backgroundColor: statusSurface(status, theme) }]}
      testID={testID}
    >
      <InnerIcon name={statusIcons[status]} size={18} color={color} />
      <Text style={[textStyle('caption', theme, 'bold'), { color }]}>{label}</Text>
    </View>
  );
}
