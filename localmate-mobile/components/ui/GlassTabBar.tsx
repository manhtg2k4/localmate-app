import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { PressableScale } from './PressableScale';

export interface GlassTabBarProps extends BottomTabBarProps {
  activeTintColor?: string;
}

/**
 * Floating frosted-glass bottom tab bar (iOS BlurView, solid raised surface fallback on Android/Web).
 */
export function GlassTabBar({
  state,
  descriptors,
  navigation,
  insets,
  activeTintColor,
}: GlassTabBarProps) {
  const { palette, isDark, shadow } = useAppTheme();
  const shadowPair = shadow('lg');
  const activeColor = activeTintColor ?? palette.primaryRole;

  const visibleRoutes = state.routes.filter((route) => {
    const { options } = descriptors[route.key];
    const itemStyle = StyleSheet.flatten(options.tabBarItemStyle);
    return itemStyle?.display !== 'none';
  });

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
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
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
            className="flex-1 items-center justify-center rounded-lg py-1.5"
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
                  fontSize: 10.5,
                  letterSpacing: 0.1,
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
      <View style={shadowPair.far}>
        <View style={shadowPair.near}>
          {Platform.OS === 'ios' ? (
            <BlurView
              intensity={55}
              tint={isDark ? 'dark' : 'light'}
              style={[containerStyle, { backgroundColor: palette.glassBg }]}
            >
              {tabItems}
            </BlurView>
          ) : (
            <View style={[containerStyle, { backgroundColor: palette.glassSolid }]}>
              {tabItems}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
