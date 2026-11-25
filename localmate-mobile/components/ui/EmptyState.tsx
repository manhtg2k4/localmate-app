import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AlertTriangle, Inbox, type LucideIcon } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';
import { IconTile } from './IconTile';
import { Button } from './Button';

export interface EmptyStateProps {
  variant?: 'empty' | 'error';
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Unified empty and error feedback view with tinted focal icon and optional CTA.
 */
export function EmptyState({
  variant = 'empty',
  icon,
  title,
  description,
  actionLabel,
  onActionPress,
  className,
  style,
}: EmptyStateProps) {
  const { palette } = useAppTheme();
  const isError = variant === 'error';
  const Icon = icon ?? (isError ? AlertTriangle : Inbox);

  return (
    <View
      className={cn('items-center justify-center px-6 py-10', className)}
      style={style}
    >
      <IconTile
        icon={Icon}
        tone={isError ? 'danger' : 'primary'}
        size="xl"
        shape="round"
        className="mb-4"
      />
      <Text
        className="text-center"
        style={[typography.title2, { color: palette.foreground }]}
      >
        {title}
      </Text>
      {description ? (
        <Text
          className="mt-2 max-w-[300px] text-center"
          style={[typography.callout, { color: palette.mutedForeground }]}
        >
          {description}
        </Text>
      ) : null}
      {actionLabel && onActionPress ? (
        <View className="mt-6 w-full max-w-[240px]">
          <Button
            variant={isError ? 'secondary' : 'primary'}
            size="md"
            onPress={onActionPress}
          >
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
