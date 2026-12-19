import React, { useEffect } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { cn } from '../../lib/utils';
import { motion, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export interface AnimatedProgressBarProps {
  progress: number; // 0..100
  label?: string;
  showValue?: boolean;
  tone?: 'primary' | 'accent' | 'success' | 'warning' | 'danger';
  height?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Smooth progress bar animated on the UI thread with tabular percentage readout.
 */
export function AnimatedProgressBar({
  progress,
  label,
  showValue = false,
  tone = 'primary',
  height = 8,
  className,
  style,
}: AnimatedProgressBarProps) {
  const { palette, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const clamped = Math.max(0, Math.min(100, progress));
  const widthPct = useSharedValue(reduceMotion ? clamped : 0);

  useEffect(() => {
    if (reduceMotion) {
      widthPct.set(clamped);
    } else {
      widthPct.set(
        withTiming(clamped, {
          duration: motion.duration.slow,
          easing: motion.easing.in,
        }),
      );
    }
  }, [clamped, reduceMotion, widthPct]);

  const fillColor =
    tone === 'accent'
      ? palette.accentRole
      : tone === 'success'
        ? palette.success
        : tone === 'warning'
          ? palette.warning
          : tone === 'danger'
            ? palette.danger
            : palette.primaryRole;

  const trackColor = withAlpha(fillColor, isDark ? 0.2 : 0.14);

  const animatedBarStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <View className={cn('w-full', className)} style={style}>
      {(label || showValue) ? (
        <View className="mb-1.5 flex-row items-center justify-between">
          {label ? (
            <Text style={[typography.caption, { color: palette.mutedForeground }]}>{label}</Text>
          ) : (
            <View />
          )}
          {showValue ? (
            <Text
              style={[
                typography.caption,
                typography.numeric,
                { color: palette.foreground },
              ]}
            >
              {Math.round(clamped)}%
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        className="w-full overflow-hidden rounded-full"
        style={{ height, backgroundColor: trackColor }}
      >
        <Animated.View
          style={[
            {
              height,
              borderRadius: 9999,
              backgroundColor: fillColor,
            },
            animatedBarStyle,
          ]}
        />
      </View>
    </View>
  );
}
