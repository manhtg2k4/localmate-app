import React, { type ComponentProps } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type { Tabs } from 'expo-router';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { PressableScale } from './PressableScale';

type RouterTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export interface GlassTabBarProps extends RouterTabBarProps {
  activeTintColor?: string;
}

/**
 * Floating frosted-glass bottom tab bar (iOS BlurView, solid raised surface fallback on Android/Web).
 */
export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  activeTintColor,
}: GlassTabBarProps) {
  const { palette, isDark, shadow } = useAppTheme();
  const shadowPair = shadow('lg');
  const activeColor = activeTintColor ?? palette.primaryRole;

  const visibleRoutes = state.routes.filter((route) => {
    const { options } = descriptors[route.key];
    const hiddenOption = (options as { hidden?: boolean }).hidden;
    if (hiddenOption === true) return false;
    const itemStyle = StyleSheet.flatten(options.tabBarItemStyle);
    return itemStyle?.display !== 'none';
  });

  // A screen can hide the whole bar with `tabBarStyle: { display: 'none' }`.
  const focused = descriptors[state.routes[state.index].key]?.options;
  if (StyleSheet.flatten(focused?.tabBarStyle)?.display === 'none') return null;

  const bottomOffset = Math.max(insets.bottom, 12);

  const tabItems = (
    <View className="flex-row items-center justify-around px-2 py-1.5">
      {visibleRoutes.map((route) => {
        const { options } = descriptors[route.key];
        const routeIndex = state.routes.findIndex((r) => r.key === route.key);
        const isFocused = state.index === routeIndex;

        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;

        const color = isFocused ? activeColor : palette.mutedForeground;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <PressableScale
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            haptic="selection"
            scaleTo={0.94}
            accessibilityRole="tab"
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            accessibilityState={{ selected: isFocused }}
            className="flex-1 items-center justify-center rounded-md px-1 py-2"
            style={
              isFocused
                ? { backgroundColor: withAlpha(activeColor, isDark ? 0.16 : 0.11) }
                : undefined
            }
          >
            {options.tabBarIcon
              ? options.tabBarIcon({ focused: isFocused, color, size: 21 })
              : null}
            <Text
              numberOfLines={1}
              style={[
                typography.overline,
                {
                  fontSize: 11,
                  lineHeight: 15,
                  letterSpacing: 0,
                  textTransform: 'none',
                  color,
                  marginTop: 3,
                  fontFamily: isFocused
                    ? typography.headline.fontFamily
                    : typography.caption.fontFamily,
                },
              ]}
            >
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );

  const containerStyle = {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden' as const,
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: bottomOffset,
      }}
    >
      {Platform.OS === 'ios' ? (
        <View style={shadowPair.far}>
          <View style={shadowPair.near}>
            <BlurView
              intensity={55}
              tint={isDark ? 'dark' : 'light'}
              style={[containerStyle, { backgroundColor: palette.glassBg }]}
            >
              {tabItems}
            </BlurView>
          </View>
        </View>
      ) : (
        <View style={[containerStyle, shadowPair.far, { backgroundColor: palette.glassSolid }]}>
          {tabItems}
        </View>
      )}
    </View>
  );
}
