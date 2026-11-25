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
      <View className="flex-1">
        <Text
          numberOfLines={1}
          style={[typography.headline, { color: palette.foreground }]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="mt-0.5 text-caption text-muted-foreground">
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
          className="flex-row items-center gap-0.5 py-1 pl-2"
        >
          <Text className="text-caption font-semibold text-primary">
            {actionLabel}
          </Text>
          <ChevronRight size={15} color={palette.primaryRole} strokeWidth={2.2} />
        </PressableScale>
      ) : null}
    </View>
  );
}
