import { Text, View } from 'react-native';
import { Icon as InnerIcon } from '@app/icons/native';
import type { StatusPillProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { textStyle } from '../../theme/text-style';
import { statusIcons, statusColor } from '../visuals';
import { createStatusPillStyles } from './status-pill.styles';

export function StatusPill({ status, label, testID }: StatusPillProps) {
  const theme = useUiTheme();
  const styles = createStatusPillStyles(theme);
  const color = statusColor(status, theme);

  return (
    <View style={[styles.pill, { borderColor: color }]} testID={testID}>
      <InnerIcon name={statusIcons[status]} color={color} />
      <Text style={[textStyle('label', theme), { color }]}>{label}</Text>
    </View>
  );
}
