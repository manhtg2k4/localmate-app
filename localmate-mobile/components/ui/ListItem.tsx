import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';
import { IconTile, type IconTone } from './IconTile';
import { PressableScale } from './PressableScale';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  value?: string;
  valueClassName?: string;
  valueTone?: 'default' | 'primary' | 'danger' | 'success' | 'accent';
  icon?: LucideIcon;
  iconTone?: IconTone;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  danger?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Standardized list row with leading IconTile/avatar, muted subtitle,
 * right-aligned tabular value, and optional chevron or custom trailing slot.
 */
export function ListItem({
  title,
  subtitle,
  value,
  valueClassName,
  valueTone = 'default',
  icon,
  iconTone = 'primary',
  leftSlot,
  rightSlot,
  showChevron = false,
  onPress,
  danger = false,
  className,
  style,
  accessibilityLabel,
}: ListItemProps) {
  const { palette } = useAppTheme();

  const resolvedTitleColor = danger ? palette.danger : palette.foreground;
  const resolvedValueColor =
    valueTone === 'primary'
      ? palette.primaryRole
      : valueTone === 'danger'
        ? palette.danger
        : valueTone === 'success'
          ? palette.success
          : valueTone === 'accent'
            ? palette.accentRole
            : palette.foreground;

  const row = (
    <View
      className={cn('min-h-[56px] flex-row items-center gap-3 px-4 py-3', className)}
      style={style}
    >
      {leftSlot
        ? leftSlot
        : icon
          ? <IconTile icon={icon} tone={danger ? 'danger' : iconTone} size="md" />
          : null}

      <View className="flex-1 min-w-0">
        <Text
          numberOfLines={2}
          style={[
            typography.callout,
            {
              fontFamily: typography.headline.fontFamily,
              color: resolvedTitleColor,
            },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            className="mt-0.5"
            style={[typography.caption, { color: palette.mutedForeground }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {(value || rightSlot || showChevron) ? (
        <View className="shrink-0 flex-row items-center gap-2">
          {value ? (
            <Text
              numberOfLines={2}
              className={valueClassName}
              style={[
                typography.callout,
                typography.numeric,
                { color: resolvedValueColor, textAlign: 'right' },
              ]}
            >
              {value}
            </Text>
          ) : null}
          {rightSlot}
          {showChevron ? (
            <ChevronRight size={18} color={palette.subtle} strokeWidth={2} />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        haptic="light"
        scaleTo={0.985}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
      >
        {row}
      </PressableScale>
    );
  }

  return row;
}
