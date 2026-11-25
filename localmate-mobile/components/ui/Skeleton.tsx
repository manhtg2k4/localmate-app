import React, { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { cn } from '../../lib/utils';
import { radius, useAppTheme } from '../../lib/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Base shimmer placeholder block synchronized with Reduce Motion accessibility.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  rounded = radius.sm,
  className,
  style,
}: SkeletonProps) {
  const { palette, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(reduceMotion ? 0.55 : 0.45);

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(0.55);
      return;
    }
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.95, { duration: 700 }),
          withTiming(0.45, { duration: 700 }),
        ),
        -1,
        false,
      ),
    );
  }, [opacity, reduceMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const baseBg = isDark ? palette.neutral[800] : palette.neutral[200];

  return (
    <Animated.View
      className={cn(className)}
      style={[
        {
          width,
          height,
          borderRadius: rounded,
          backgroundColor: baseBg,
        },
        animStyle,
        style,
      ]}
    />
  );
}

export function SkeletonAvatar({ size = 44 }: { size?: number }) {
  return <Skeleton width={size} height={size} rounded={radius.full} />;
}

export function SkeletonText({
  lines = 2,
  lastLineWidth = '65%',
}: {
  lines?: number;
  lastLineWidth?: DimensionValue;
}) {
  return (
    <View className="gap-2">
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          height={13}
          width={idx === lines - 1 ? lastLineWidth : '100%'}
          rounded={radius.sm}
        />
      ))}
    </View>
  );
}

export function SkeletonListItem() {
  const { palette } = useAppTheme();
  return (
    <View
      className="flex-row items-center gap-3 rounded-xl p-4"
      style={{
        backgroundColor: palette.surfaceRaised,
        borderWidth: 1,
        borderColor: palette.border,
        borderRadius: radius.xl,
      }}
    >
      <SkeletonAvatar size={44} />
      <View className="flex-1 gap-2">
        <Skeleton width="55%" height={15} />
        <Skeleton width="80%" height={12} />
      </View>
      <Skeleton width={52} height={22} rounded={radius.full} />
    </View>
  );
}

export function SkeletonCard({ height = 164 }: { height?: number }) {
  const { palette } = useAppTheme();
  return (
    <View
      className="overflow-hidden rounded-xl p-4 gap-3"
      style={{
        backgroundColor: palette.surfaceRaised,
        borderWidth: 1,
        borderColor: palette.border,
        borderRadius: radius.xl,
        minHeight: height,
      }}
    >
      <Skeleton width="100%" height={Math.max(height - 76, 84)} rounded={radius.md} />
      <View className="flex-row items-center justify-between">
        <Skeleton width="60%" height={16} />
        <Skeleton width={46} height={20} rounded={radius.full} />
      </View>
      <Skeleton width="42%" height={13} />
    </View>
  );
}
