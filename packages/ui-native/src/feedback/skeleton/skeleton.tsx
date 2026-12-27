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
    const duration = Math.max(theme.motion.duration.shimmer / 2, 1);
    const shimmer = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.55, duration, useNativeDriver: true }),
    ]);
    shimmer.start();
    return () => shimmer.stop();
  }, [opacity, theme.motion.enabled, theme.motion.duration]);

  return (
    <Animated.View
      style={[
        styles.base,
        styles[shape],
        theme.contrast === 'high' ? styles.high : undefined,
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
