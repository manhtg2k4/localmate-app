import React from 'react';
import { Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { cn } from '../../lib/utils';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { PressableScale } from './PressableScale';

export interface HeroCardProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  metricValue?: string;
  metricLabel?: string;
  ctaLabel?: string;
  ctaIcon?: LucideIcon;
  onCtaPress?: () => void;
  onPress?: () => void;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
  colors?: readonly [string, string, ...string[]];
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Single focal Hero card per screen combining a subtle multi-stop gradient,
 * radial ambient glow, tabular key metrics, and a high-contrast primary CTA.
 */
export function HeroCard({
  eyebrow,
  title,
  subtitle,
  metricValue,
  metricLabel,
  ctaLabel,
  ctaIcon: CtaIcon,
  onCtaPress,
  onPress,
  rightSlot,
  children,
  colors,
  className,
  style,
}: HeroCardProps) {
  const { palette, shadow } = useAppTheme();
  const gradient = colors ?? palette.heroGradient;
  const shadowPair = shadow('lg');
  const isAndroid = Platform.OS === 'android';

  const gradientSurface = (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className={cn('rounded-xl p-5', className)}
      style={[
        {
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: withAlpha(palette.onHero, 0.16),
          backgroundColor: gradient[0],
        },
        isAndroid ? shadowPair.far : undefined,
        style,
      ]}
    >
      {/* Clipped Glow Layer (confined to card radius without clipping text children) */}
      <View
        pointerEvents="none"
        className="absolute inset-0 overflow-hidden"
        style={{ borderRadius: radius.xl }}
      >
        <View style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200 }}>
          <Svg width={200} height={200} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="heroGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={palette.primary[300]} stopOpacity="0.34" />
                <Stop offset="65%" stopColor={palette.primary[400]} stopOpacity="0.1" />
                <Stop offset="100%" stopColor={palette.primary[500]} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx={100} cy={100} r={100} fill="url(#heroGlow)" />
          </Svg>
        </View>
      </View>

          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              {eyebrow ? (
                <Text
                  style={[
                    typography.overline,
                    { color: withAlpha(palette.onHero, 0.8), marginBottom: 6 },
                  ]}
                >
                  {eyebrow}
                </Text>
              ) : null}
              <Text
                style={[
                  typography.title2,
                  { color: palette.onHero },
                ]}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    typography.callout,
                    { color: withAlpha(palette.onHero, 0.82), marginTop: 6 },
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {rightSlot}
          </View>

          {metricValue ? (
            <View className="mt-4 flex-row items-baseline gap-2">
              <Text
                style={[
                  typography.display,
                  typography.numericLarge,
                  { color: palette.onHero },
                ]}
              >
                {metricValue}
              </Text>
              {metricLabel ? (
                <Text
                  style={[
                    typography.caption,
                    { color: withAlpha(palette.onHero, 0.78) },
                  ]}
                >
                  {metricLabel}
                </Text>
              ) : null}
            </View>
          ) : null}

          {children ? <View className="mt-4">{children}</View> : null}

          {ctaLabel && onCtaPress ? (
            <PressableScale
              onPress={onCtaPress}
              haptic="medium"
              accessibilityRole="button"
              accessibilityLabel={ctaLabel}
              className="mt-4 flex-row items-center justify-center gap-2 self-start rounded-full px-4 py-2.5"
              style={{
                backgroundColor: palette.onHero,
                minHeight: 44,
                maxWidth: '100%',
              }}
            >
              {CtaIcon ? (
                <CtaIcon size={17} color={palette.primary[800]} strokeWidth={2.2} />
              ) : null}
              <Text
                numberOfLines={2}
                className="shrink"
                style={[
                  typography.callout,
                  { fontFamily: typography.headline.fontFamily, color: palette.primary[900] },
                ]}
              >
                {ctaLabel}
              </Text>
            </PressableScale>
          ) : null}
        </LinearGradient>
  );

  const cardInner = isAndroid ? (
    gradientSurface
  ) : (
    <View style={[shadowPair.far, { borderRadius: radius.xl }]}>
      <View style={[shadowPair.near, { borderRadius: radius.xl }]}>{gradientSurface}</View>
    </View>
  );

  if (onPress) {
    return (
      <PressableScale onPress={onPress} haptic="light" accessibilityRole="button">
        {cardInner}
      </PressableScale>
    );
  }

  return cardInner;
}
