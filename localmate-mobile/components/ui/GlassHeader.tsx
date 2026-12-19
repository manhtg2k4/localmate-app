import React from 'react';
import { Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { cn } from '../../lib/utils';
import { typography, useAppTheme } from '../../lib/theme';
import { useLanguage } from '../../contexts/LanguageContext';
import { PressableScale } from './PressableScale';

export interface GlassHeaderProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  scrollY?: SharedValue<number>;
  transparentInitially?: boolean;
  includeTopInset?: boolean;
  children?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Sticky frosted-glass header with optional scroll-driven opacity transition.
 */
export function GlassHeader({
  title,
  subtitle,
  onBack,
  leftSlot,
  rightSlot,
  scrollY,
  transparentInitially = false,
  includeTopInset = false,
  children,
  className,
  style,
}: GlassHeaderProps) {
  const { palette, isDark } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const animatedBackdropStyle = useAnimatedStyle(() => {
    if (!scrollY || !transparentInitially) {
      return { opacity: 1 };
    }
    return {
      opacity: interpolate(scrollY.value, [0, 64], [0, 1], Extrapolation.CLAMP),
    };
  });

  const barContent = (
    <View style={{ paddingTop: includeTopInset ? insets.top : 0 }}>
      <View className="min-h-[54px] flex-row items-center justify-between gap-2 px-5 py-2">
        <View className="flex-1 min-w-0 flex-row items-center gap-2.5">
          {leftSlot ? (
            <View className="shrink-0">{leftSlot}</View>
          ) : onBack ? (
            <PressableScale
              onPress={onBack}
              haptic="light"
              accessibilityLabel={t('back')}
              className="h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: palette.surfaceRaised,
                borderWidth: 1,
                borderColor: palette.border,
              }}
            >
              <ArrowLeft size={20} color={palette.foreground} strokeWidth={2} />
            </PressableScale>
          ) : null}

          {(title || subtitle) ? (
            <View className="flex-1 min-w-0">
              {title ? (
                <Text
                  numberOfLines={2}
                  style={[typography.headline, { color: palette.foreground }]}
                >
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text
                  numberOfLines={1}
                  style={[typography.caption, { color: palette.mutedForeground }]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {rightSlot ? <View className="shrink-0 flex-row items-center gap-2">{rightSlot}</View> : null}
      </View>
      {children ? <View className="px-5 pb-3">{children}</View> : null}
    </View>
  );

  return (
    <View className={cn('relative z-20', className)} style={style}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderBottomWidth: 1,
            borderBottomColor: palette.border,
            overflow: 'hidden',
          },
          animatedBackdropStyle,
        ]}
      >
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={50}
            tint={isDark ? 'dark' : 'light'}
            style={{ flex: 1, backgroundColor: palette.glassBg }}
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: palette.glassSolid }} />
        )}
      </Animated.View>
      {barContent}
    </View>
  );
}
