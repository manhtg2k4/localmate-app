import React, { useCallback, useState } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type Insets,
  type LayoutChangeEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { cssInterop } from 'nativewind';
import { motion, triggerHaptic, type HapticType } from '../../lib/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// Reanimated components are not registered with NativeWind by default: without this,
// `className` is dropped (layout/padding classes are lost, most visibly on web).
cssInterop(AnimatedPressable, { className: 'style' });
const MIN_TOUCH_TARGET = 44;

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: HapticType;
  ensureMinTouchTarget?: boolean;
}

/**
 * Core tactile press wrapper running spring scale on the UI thread,
 * optional haptic feedback, and automatic >= 44x44pt hitSlop expansion.
 */
export function PressableScale({
  children,
  className,
  style,
  scaleTo = 0.97,
  haptic = 'light',
  ensureMinTouchTarget = true,
  disabled,
  hitSlop,
  onPress,
  onPressIn,
  onPressOut,
  onLayout,
  accessibilityRole = 'button',
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const [autoSlop, setAutoSlop] = useState<Insets | undefined>(undefined);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout?.(e);
      if (!ensureMinTouchTarget || hitSlop !== undefined) return;
      const { width, height } = e.nativeEvent.layout;
      const padX = width > 0 && width < MIN_TOUCH_TARGET ? Math.ceil((MIN_TOUCH_TARGET - width) / 2) : 0;
      const padY = height > 0 && height < MIN_TOUCH_TARGET ? Math.ceil((MIN_TOUCH_TARGET - height) / 2) : 0;
      if (padX > 0 || padY > 0) {
        setAutoSlop({ top: padY, bottom: padY, left: padX, right: padX });
      }
    },
    [ensureMinTouchTarget, hitSlop, onLayout],
  );

  const handlePressIn = useCallback(
    (e: GestureResponderEvent) => {
      if (!disabled) {
        if (reduceMotion) {
          opacity.set(withTiming(0.85, { duration: motion.duration.fast }));
        } else {
          scale.set(withSpring(scaleTo, motion.spring.press));
        }
      }
      onPressIn?.(e);
    },
    [disabled, onPressIn, opacity, reduceMotion, scale, scaleTo],
  );

  const handlePressOut = useCallback(
    (e: GestureResponderEvent) => {
      if (reduceMotion) {
        opacity.set(withTiming(1, { duration: motion.duration.fast }));
      } else {
        scale.set(withSpring(1, motion.spring.press));
      }
      onPressOut?.(e);
    },
    [onPressOut, opacity, reduceMotion, scale],
  );

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      if (disabled) return;
      if (haptic !== 'none') {
        void triggerHaptic(haptic);
      }
      onPress?.(e);
    },
    [disabled, haptic, onPress],
  );

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      hitSlop={hitSlop ?? autoSlop}
      onLayout={handleLayout}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: Boolean(disabled), ...rest.accessibilityState }}
      className={className}
      style={[animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}
