import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';
import { PressableScale } from './PressableScale';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Section header with optional subtitle and tactile "See all" action trigger.
 */
export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  className,
  style,
}: SectionHeaderProps) {
  const { palette } = useAppTheme();

  return (
    <View
      className={cn('flex-row items-center justify-between gap-3', className)}
      style={style}
    >
      <View className="flex-1 min-w-0">
        <Text
          numberOfLines={2}
          style={[typography.headline, { color: palette.foreground }]}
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

      {actionLabel && onActionPress ? (
        <PressableScale
          onPress={onActionPress}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          className="shrink-0 flex-row items-center gap-0.5 py-1 pl-2"
        >
          <Text
            style={[
              typography.caption,
              { fontFamily: typography.headline.fontFamily, color: palette.primaryRole },
            ]}
          >
            {actionLabel}
          </Text>
          <ChevronRight size={15} color={palette.primaryRole} strokeWidth={2.2} />
        </PressableScale>
      ) : null}
    </View>
  );
}
