import React from 'react';
import { View, Text, type ViewProps } from 'react-native';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';

export interface DividerProps extends ViewProps {
  label?: string;
  inset?: boolean;
  className?: string;
}

/**
 * Subtle 1px divider aligned to the active surface border token.
 */
export function Divider({ label, inset = false, className, style, ...rest }: DividerProps) {
  const { palette } = useAppTheme();

  if (label) {
    return (
      <View
        {...rest}
        className={cn('flex-row items-center gap-3', inset && 'mx-5', className)}
        style={style}
      >
        <View style={{ flex: 1, height: 1, backgroundColor: palette.border }} />
        <Text style={[typography.caption, { color: palette.subtle }]}>{label}</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: palette.border }} />
      </View>
    );
  }

  return (
    <View
      {...rest}
      className={cn(inset && 'mx-5', className)}
      style={[{ height: 1, backgroundColor: palette.border }, style]}
    />
  );
}
