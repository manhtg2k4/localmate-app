import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { cn } from '../../lib/utils';
import { spacing, useAppTheme } from '../../lib/theme';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  hasTabBar?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  keyboardAvoiding?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  scrollProps?: Omit<ScrollViewProps, 'children' | 'refreshControl' | 'contentContainerStyle'>;
  className?: string;
  contentClassName?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * Standard screen container handling safe area, theme background,
 * themed pull-to-refresh, and bottom clearance for floating tab bars.
 */
export function Screen({
  children,
  scroll = false,
  hasTabBar = false,
  edges = ['top', 'left', 'right'],
  refreshing = false,
  onRefresh,
  keyboardAvoiding = false,
  header,
  footer,
  scrollProps,
  className,
  contentClassName,
  style,
  contentContainerStyle,
}: ScreenProps) {
  const { palette, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const bottomPadding = hasTabBar
    ? spacing.tabBarClearance + Math.max(insets.bottom - 12, 0)
    : Math.max(insets.bottom, spacing.lg);

  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={palette.primaryRole}
      colors={[palette.primaryRole]}
      progressBackgroundColor={palette.surfaceRaised}
    />
  ) : undefined;

  const body = scroll ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      {...scrollProps}
      className={cn('flex-1', contentClassName)}
      contentContainerStyle={[
        { paddingBottom: bottomPadding },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      className={cn('flex-1', contentClassName)}
      style={[{ paddingBottom: hasTabBar ? bottomPadding : 0 }, contentContainerStyle]}
    >
      {children}
    </View>
  );

  const inner = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {header}
      {body}
      {footer}
    </KeyboardAvoidingView>
  ) : (
    <>
      {header}
      {body}
      {footer}
    </>
  );

  return (
    <SafeAreaView
      edges={edges}
      className={cn('flex-1 bg-background', className)}
      style={[{ backgroundColor: palette.background }, style]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {inner}
    </SafeAreaView>
  );
}
