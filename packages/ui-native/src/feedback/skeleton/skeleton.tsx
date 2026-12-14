import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import type { DimensionValue } from 'react-native';
import type { SkeletonProps } from '@app/ui-contracts';
import { useUiTheme } from '../../theme/ui-theme-provider';
import { createSkeletonStyles } from './skeleton.styles';

export function Skeleton({ shape, width, height, testID }: SkeletonProps) {
  const theme = useUiTheme();
  const styles = createSkeletonStyles(theme);
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    if (!theme.motion.enabled) {
      opacity.setValue(0.55);
      return;
    }
    const duration = Math.max(theme.motion.duration.celebrate / 2, 1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, theme.motion.enabled, theme.motion.duration]);

  return (
    <Animated.View
      style={[
        styles.base,
        styles[shape],
        width !== undefined ? { width: width as DimensionValue } : undefined,
        height !== undefined ? { height: height as DimensionValue } : undefined,
        { opacity },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    />
  );
}
