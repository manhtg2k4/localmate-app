import React, { useEffect, useRef } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { cssInterop } from 'nativewind';
import { motion } from '../../lib/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

// Register Reanimated's Animated.View with NativeWind so `className` is applied.
cssInterop(Animated.View, { className: 'style' });

export interface AnimatedEntryProps {
  children: React.ReactNode;
  index?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Runs a single mount-time entrance animation (fade + 10px translateY, 48ms stagger capped at 8 items).
 * Respects Reduce Motion by reducing to a short fade without vertical motion.
 */
export function AnimatedEntry({ children, index = 0, className, style }: AnimatedEntryProps) {
  const reduceMotion = useReduceMotion();
  const hasAnimated = useRef(false);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(reduceMotion ? 0 : motion.entryOffsetY);

  useEffect(() => {
    if (hasAnimated.current) return;
    hasAnimated.current = true;

    const cappedIndex = Math.min(index, motion.maxStaggerItems - 1);
    const delay = reduceMotion ? 0 : cappedIndex * motion.staggerDelay;
    const duration = reduceMotion ? motion.duration.fast : motion.duration.base;

    opacity.set(withDelay(delay, withTiming(1, { duration, easing: motion.easing.in })));
    if (!reduceMotion) {
      translateY.set(withDelay(delay, withTiming(0, { duration, easing: motion.easing.in })));
    }
  }, [index, opacity, reduceMotion, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View className={className} style={[animStyle, style]}>
      {children}
    </Animated.View>
  );
}
