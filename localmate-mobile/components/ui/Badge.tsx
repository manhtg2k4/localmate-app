import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { fontFamilies, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { PressableScale } from './PressableScale';

const badgeVariants = cva('flex-row items-center justify-center gap-1.5 self-start rounded-full', {
  variants: {
    size: {
      sm: 'min-h-[28px] px-3 py-1.5',
      md: 'min-h-[34px] px-4 py-1.5',
    },
  },
  defaultVariants: {
    size: 'sm',
  },
});

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'outline';

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  label: string;
  tone?: BadgeTone;
  selected?: boolean;
  icon?: LucideIcon;
  dot?: boolean;
  onPress?: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Semantic badge and interactive filter chip with haptic selection feedback.
 */
export function Badge({
  label,
  tone = 'neutral',
  selected = false,
  size = 'sm',
  icon: Icon,
  dot = false,
  onPress,
  className,
  style,
}: BadgeProps) {
  const { palette, isDark } = useAppTheme();

  const toneColors: Record<BadgeTone, string> = {
    neutral: palette.mutedForeground,
    primary: palette.primaryRole,
    accent: palette.accentRole,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    info: palette.info,
    outline: palette.mutedForeground,
  };

  const activeTone = selected ? palette.primaryRole : toneColors[tone];
  const bg = selected
    ? palette.primaryRole
    : tone === 'outline'
      ? 'transparent'
      : tone === 'neutral'
        ? withAlpha(palette.neutral[500], isDark ? 0.2 : 0.1)
        : withAlpha(activeTone, isDark ? 0.18 : 0.12);

  const fg = selected ? palette.primaryForeground : tone === 'neutral' ? palette.foreground : activeTone;
  const borderColor = selected
    ? palette.primaryRole
    : tone === 'outline'
      ? palette.borderStrong
      : 'transparent';

  const content = (
    <View
      className={cn(badgeVariants({ size }), className)}
      style={[
        {
          maxWidth: '100%',
          backgroundColor: bg,
          borderColor,
          borderWidth: tone === 'outline' || selected ? 1 : 0,
        },
        style,
      ]}
    >
      {dot ? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 9999,
            backgroundColor: fg,
          }}
        />
      ) : null}
      {Icon ? <Icon size={size === 'md' ? 15 : 13} color={fg} strokeWidth={2} /> : null}
      <Text
        numberOfLines={2}
        className="shrink"
        style={[
          size === 'md' ? typography.caption : typography.overline,
          {
            fontFamily: fontFamilies.semibold,
            color: fg,
            letterSpacing: size === 'sm' ? 0.2 : 0,
            textTransform: 'none',
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        style={{ maxWidth: '100%', flexShrink: 1 }}
      >
        {content}
      </PressableScale>
    );
  }

  return content;
}
