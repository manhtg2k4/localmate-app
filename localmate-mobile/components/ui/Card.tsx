import React from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { radius, useAppTheme, type ShadowLevel } from '../../lib/theme';
import { PressableScale } from './PressableScale';

const cardVariants = cva('overflow-hidden rounded-xl', {
  variants: {
    variant: {
      flat: 'bg-surface',
      raised: 'bg-surface-raised',
      glass: 'bg-transparent',
      gradient: 'bg-transparent',
    },
    padding: {
      none: 'p-0',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-5',
    },
  },
  defaultVariants: {
    variant: 'raised',
    padding: 'md',
  },
});

export interface CardProps extends VariantProps<typeof cardVariants> {
  children: React.ReactNode;
  onPress?: () => void;
  shadowLevel?: ShadowLevel;
  noShadow?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Multi-layered surface card supporting flat, raised, glass, and gradient variants.
 * Uses 2-layer shadows on iOS and crisp subtle borders in Dark mode.
 */
export function Card({
  children,
  variant = 'raised',
  padding = 'md',
  onPress,
  shadowLevel,
  noShadow = false,
  gradientColors,
  className,
  style,
  accessibilityLabel,
}: CardProps) {
  const { palette, isDark, shadow } = useAppTheme();

  const resolvedShadowLevel: ShadowLevel =
    noShadow || variant === 'flat' ? 'none' : shadowLevel ?? (variant === 'raised' ? 'sm' : 'md');
  const shadowPair = shadow(resolvedShadowLevel);

  const borderStyle: ViewStyle = {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.xl,
  };

  const renderSurface = () => {
    if (variant === 'gradient') {
      const colors = gradientColors ?? palette.heroGradient;
      return (
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className={cn(cardVariants({ variant: 'gradient', padding }), className)}
          style={[borderStyle, style]}
        >
          {children}
        </LinearGradient>
      );
    }

    if (variant === 'glass') {
      if (Platform.OS !== 'ios') {
        return (
          <View
            className={cn(cardVariants({ variant: 'glass', padding }), className)}
            style={[borderStyle, { backgroundColor: palette.glassSolid }, style]}
          >
            {children}
          </View>
        );
      }

      return (
        <BlurView
          intensity={50}
          tint={isDark ? 'dark' : 'light'}
          className={cn(cardVariants({ variant: 'glass', padding }), className)}
          style={[borderStyle, { backgroundColor: palette.glassBg }, style]}
        >
          {children}
        </BlurView>
      );
    }

    const bgColor = variant === 'flat' ? palette.surface : palette.surfaceRaised;

    return (
      <View
        className={cn(cardVariants({ variant, padding }), className)}
        style={[borderStyle, { backgroundColor: bgColor }, style]}
      >
        {isDark && variant === 'raised' ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 16,
              right: 16,
              height: 1,
              backgroundColor: palette.topHighlight,
            }}
          />
        ) : null}
        {children}
      </View>
    );
  };

  const wrapped =
    resolvedShadowLevel === 'none' || Platform.OS === 'android' ? (
      <View style={shadowPair.far}>{renderSurface()}</View>
    ) : (
      <View style={shadowPair.far}>
        <View style={shadowPair.near}>{renderSurface()}</View>
      </View>
    );

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {wrapped}
      </PressableScale>
    );
  }

  return wrapped;
}
