import React from 'react';
import { ActivityIndicator, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { typography, useAppTheme, type HapticType } from '../../lib/theme';
import { PressableScale } from './PressableScale';

const buttonVariants = cva('flex-row items-center justify-center rounded-md px-4', {
  variants: {
    variant: {
      primary: 'bg-primary',
      secondary: 'bg-surface-raised border border-border-strong',
      ghost: 'bg-transparent',
      destructive: 'bg-danger',
    },
    size: {
      sm: 'min-h-[38px] px-3.5 py-2 rounded-md',
      md: 'min-h-[46px] px-4 py-2.5 rounded-md',
      lg: 'min-h-[52px] px-5 py-3 rounded-control',
    },
    fullWidth: {
      true: 'w-full',
      false: 'self-start',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'lg',
    fullWidth: true,
  },
});

const labelVariants = cva('font-semibold text-center', {
  variants: {
    variant: {
      primary: 'text-primary-foreground',
      secondary: 'text-foreground',
      ghost: 'text-primary',
      destructive: 'text-white',
    },
    size: {
      sm: 'text-caption',
      md: 'text-callout',
      lg: 'text-body',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'lg',
  },
});

export interface ButtonProps extends VariantProps<typeof buttonVariants> {
  children: React.ReactNode;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  haptic?: HapticType;
  className?: string;
  textClassName?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Tactile button with size-locked loading spinner so width never jumps.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'lg',
  fullWidth = true,
  onPress,
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  haptic,
  className,
  textClassName,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { palette, shadow } = useAppTheme();
  const isDisabled = disabled || loading;

  const iconColor =
    variant === 'primary'
      ? palette.primaryForeground
      : variant === 'destructive'
        ? palette.dangerForeground
        : variant === 'ghost'
          ? palette.primaryRole
          : palette.foreground;

  const iconSize = size === 'sm' ? 16 : 18;
  const resolvedHaptic: HapticType =
    haptic ?? (variant === 'primary' || variant === 'destructive' ? 'medium' : 'light');

  const raisedShadow = variant === 'primary' ? shadow('sm').far : undefined;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      haptic={resolvedHaptic}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (typeof children === 'string' ? children : undefined)
      }
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      className={cn(
        buttonVariants({ variant, size, fullWidth }),
        isDisabled && 'opacity-50',
        className,
      )}
      style={[
        variant === 'secondary' && { borderColor: palette.borderStrong },
        raisedShadow,
        style,
      ]}
    >
      <View className={cn('shrink flex-row items-center justify-center gap-2', loading && 'opacity-0')}>
        {LeftIcon ? <LeftIcon size={iconSize} color={iconColor} strokeWidth={2} /> : null}
        <Text
          className={cn('shrink', labelVariants({ variant, size }), textClassName)}
          style={
            size === 'sm'
              ? typography.caption
              : size === 'md'
                ? typography.callout
                : typography.body
          }
          numberOfLines={2}
        >
          {children}
        </Text>
        {RightIcon ? <RightIcon size={iconSize} color={iconColor} strokeWidth={2} /> : null}
      </View>

      {loading ? (
        <View className="absolute inset-0 items-center justify-center">
          <ActivityIndicator size="small" color={iconColor} />
        </View>
      ) : null}
    </PressableScale>
  );
}
