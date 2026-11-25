import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { useAppTheme, withAlpha } from '../../lib/theme';

const iconTileVariants = cva('items-center justify-center', {
  variants: {
    size: {
      sm: 'h-9 w-9',
      md: 'h-10 w-10',
      lg: 'h-11 w-11',
      xl: 'h-16 w-16',
    },
    shape: {
      squircle: 'rounded-md',
      round: 'rounded-full',
    },
  },
  defaultVariants: {
    size: 'md',
    shape: 'squircle',
  },
});

export type IconTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface IconTileProps extends VariantProps<typeof iconTileVariants> {
  icon: LucideIcon;
  tone?: IconTone;
  iconSize?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tinted squircle or circular icon badge using consistent Lucide stroke weights.
 */
export function IconTile({
  icon: Icon,
  tone = 'primary',
  size = 'md',
  shape = 'squircle',
  iconSize,
  strokeWidth = 1.9,
  color,
  className,
  style,
}: IconTileProps) {
  const { palette, isDark } = useAppTheme();

  const toneMap: Record<IconTone, string> = {
    primary: palette.primaryRole,
    accent: palette.accentRole,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    info: palette.info,
    neutral: palette.mutedForeground,
  };

  const resolvedColor = color ?? toneMap[tone];
  const resolvedIconSize = iconSize ?? (size === 'xl' ? 28 : size === 'sm' ? 18 : 20);
  const tintBg = withAlpha(resolvedColor, isDark ? 0.16 : 0.12);

  return (
    <View
      className={cn(iconTileVariants({ size, shape }), className)}
      style={[{ backgroundColor: tintBg }, style]}
    >
      <Icon size={resolvedIconSize} color={resolvedColor} strokeWidth={strokeWidth} />
    </View>
  );
}
