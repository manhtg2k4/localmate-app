import React, { useState } from 'react';
import {
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { AlertCircle, Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { PressableScale } from './PressableScale';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: LucideIcon;
  rightSlot?: React.ReactNode;
  isPassword?: boolean;
  containerClassName?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: TextInputProps['style'];
}

/**
 * Tactile 52px form field with top caption label, focus glow ring,
 * password visibility toggle, and inline danger validation message.
 */
export function Input({
  label,
  error,
  hint,
  leftIcon: LeftIcon,
  rightSlot,
  isPassword = false,
  multiline = false,
  containerClassName,
  containerStyle,
  inputStyle,
  onFocus,
  onBlur,
  editable = true,
  ...rest
}: InputProps) {
  const { palette, isDark } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const hasError = Boolean(error);
  const borderColor = hasError
    ? palette.danger
    : focused
      ? palette.primaryRole
      : palette.borderStrong;

  const focusGlowStyle: ViewStyle = focused
    ? {
        shadowColor: hasError ? palette.danger : palette.primaryRole,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: isDark ? 0.28 : 0.16,
        shadowRadius: 8,
      }
    : {};

  return (
    <View className={cn('w-full', containerClassName)} style={containerStyle}>
      {label ? (
        <Text
          className="mb-1.5"
          style={[typography.caption, { color: hasError ? palette.danger : palette.mutedForeground }]}
        >
          {label}
        </Text>
      ) : null}

      <View
        className={cn(
          'flex-row items-center gap-2.5 px-3.5',
          multiline ? 'min-h-[104px] items-start py-3.5' : 'min-h-[52px] py-1.5',
          !editable && 'opacity-60',
        )}
        style={[
          {
            backgroundColor: palette.surface,
            borderRadius: radius.control,
            borderWidth: focused || hasError ? 1.5 : 1,
            borderColor,
          },
          focusGlowStyle,
        ]}
      >
        {LeftIcon ? (
          <View style={multiline ? { marginTop: 2 } : undefined}>
            <LeftIcon
              size={18}
              color={hasError ? palette.danger : focused ? palette.primaryRole : palette.subtle}
              strokeWidth={1.9}
            />
          </View>
        ) : null}

        <TextInput
          {...rest}
          editable={editable}
          multiline={multiline}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          placeholderTextColor={palette.subtle}
          selectionColor={palette.primaryRole}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className="flex-1"
          style={[
            typography.body,
            {
              color: palette.foreground,
              paddingVertical: 0,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            inputStyle,
          ]}
        />

        {isPassword ? (
          <PressableScale
            onPress={() => setHidden((prev) => !prev)}
            haptic="selection"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            className="p-1"
          >
            {hidden ? (
              <Eye size={18} color={palette.mutedForeground} strokeWidth={1.9} />
            ) : (
              <EyeOff size={18} color={palette.mutedForeground} strokeWidth={1.9} />
            )}
          </PressableScale>
        ) : (
          rightSlot
        )}
      </View>

      {hasError ? (
        <View
          className="mt-1.5 flex-row items-center gap-1.5 rounded-sm px-2.5 py-1.5"
          style={{ backgroundColor: withAlpha(palette.danger, isDark ? 0.14 : 0.08) }}
        >
          <AlertCircle size={13} color={palette.danger} strokeWidth={2} />
          <Text className="flex-1" style={[typography.caption, { color: palette.danger }]}>
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text className="mt-1" style={[typography.caption, { color: palette.subtle }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
