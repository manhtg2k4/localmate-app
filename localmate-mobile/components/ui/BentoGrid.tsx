import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';
import { Card } from './Card';
import { IconTile, type IconTone } from './IconTile';
import { Badge, type BadgeTone } from './Badge';

export type BentoSpan = '1x1' | '2x1' | '1x2' | '2x2';

export interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * 2-column Bento layout container with uniform 12px gaps.
 */
export function BentoGrid({ children, className, style }: BentoGridProps) {
  return (
    <View
      className={cn('flex-row flex-wrap justify-between gap-y-3', className)}
      style={style}
    >
      {children}
    </View>
  );
}

export interface BentoTileProps {
  span?: BentoSpan;
  title?: string;
  label?: string;
  value?: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  iconTone?: IconTone;
  trend?: string;
  trendTone?: BadgeTone;
  onPress?: () => void;
  children?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Modular Bento tile supporting 1x1, 2x1, 1x2, and 2x2 spans with tabular metrics.
 */
export function BentoTile({
  span = '1x1',
  title,
  label,
  value,
  subtitle,
  icon,
  iconTone = 'primary',
  trend,
  trendTone = 'success',
  onPress,
  children,
  className,
  style,
}: BentoTileProps) {
  const { palette } = useAppTheme();

  const isFullWidth = span === '2x1' || span === '2x2';
  const isTall = span === '1x2' || span === '2x2';
  const widthStyle: ViewStyle = isFullWidth ? { width: '100%' } : { width: '48.3%' };
  const minHeight = isTall ? 212 : isFullWidth ? 124 : 116;

  return (
    <View style={[widthStyle, style]}>
      <Card
        variant="raised"
        padding="md"
        onPress={onPress}
        shadowLevel="sm"
        className={cn('justify-between', className)}
        style={{ minHeight }}
      >
        {(icon || trend || label || title) ? (
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1">
              {icon ? <IconTile icon={icon} tone={iconTone} size="md" className="mb-2.5" /> : null}
              {label ? (
                <Text className="text-caption font-medium text-muted-foreground" numberOfLines={1}>
                  {label}
                </Text>
              ) : null}
              {title ? (
                <Text className="text-headline font-semibold text-foreground" numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
            </View>
            {trend ? <Badge label={trend} tone={trendTone} size="sm" /> : null}
          </View>
        ) : null}

        {value !== undefined ? (
          <View className="mt-2">
            <Text
              numberOfLines={1}
              style={[
                typography.title2,
                typography.numericLarge,
                { color: palette.foreground },
              ]}
            >
              {value}
            </Text>
            {subtitle ? (
              <Text className="mt-0.5 text-caption text-subtle" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}

        {children ? <View className="mt-2">{children}</View> : null}
      </Card>
    </View>
  );
}
