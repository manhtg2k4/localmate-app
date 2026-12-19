import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle2, Compass, Navigation, Star } from 'lucide-react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatVND } from '../../lib/currency';
import { guideService } from '../../services/guide.service';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  GlassHeader,
  IconTile,
  Screen,
} from '../../components/ui';
import { goBack } from '../../lib/navigation';

export default function GrabMatchingScreen() {
  const { t } = useLanguage();
  const { palette, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const [matchedGuide, setMatchedGuide] = useState<any>(null);
  const [seconds, setSeconds] = useState(0);

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.5);

  useEffect(() => {
    if (!reduceMotion) {
      pulseScale.set(
        withRepeat(withTiming(1.65, { duration: 1500, easing: Easing.out(Easing.ease) }), -1, false),
      );
      pulseOpacity.set(
        withRepeat(withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }), -1, false),
      );
    }

    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    const matchTimer = setTimeout(async () => {
      try {
        const res = await guideService.list({ page: 1, limit: 1 });
        if (res.data?.[0]) {
          setMatchedGuide(res.data[0]);
        }
      } catch (err) {
        console.error(err);
      }
    }, 3500);

    return () => {
      clearInterval(timer);
      clearTimeout(matchTimer);
    };
  }, [pulseOpacity, pulseScale, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(tourist)')} title={t('searchingGuides')} />}
      footer={
        <View className="px-screen-x py-4">
          <Button variant="secondary" size="lg" onPress={() => goBack('/(tourist)')}>
            {t('cancelSearch')}
          </Button>
        </View>
      }
    >
      <View className="flex-1 items-center justify-center px-screen-x">
        {/* Animated Pulsing Radar */}
        <View className="mb-8 h-36 w-36 items-center justify-center">
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: 112,
                height: 112,
                borderRadius: radius.full,
                backgroundColor: withAlpha(palette.primaryRole, isDark ? 0.35 : 0.22),
              },
              pulseStyle,
            ]}
          />
          <View
            className="h-24 w-24 items-center justify-center"
            style={{
              borderRadius: radius.full,
              backgroundColor: withAlpha(palette.primaryRole, isDark ? 0.2 : 0.12),
              borderWidth: 1.5,
              borderColor: palette.primaryRole,
            }}
          >
            {matchedGuide ? (
              <CheckCircle2 size={38} color={palette.primaryRole} strokeWidth={1.9} />
            ) : (
              <Compass size={38} color={palette.primaryRole} strokeWidth={1.9} />
            )}
          </View>
        </View>

        <Text className="text-center" style={[typography.title2, { color: palette.foreground }]}>
          {matchedGuide ? t('matchSuccess') : t('searchingGuides')}
        </Text>
        <Text
          className="mt-2 max-w-[300px] text-center"
          style={[typography.callout, { color: palette.mutedForeground }]}
        >
          {t('radarSub')}
        </Text>

        <View className="mt-4">
          <Badge
            label={t('authProfile_searchingTime', { seconds })}
            tone="primary"
            icon={Navigation}
            size="md"
          />
        </View>

        {matchedGuide ? (
          <AnimatedEntry index={0} className="mt-6 w-full">
            <Card variant="raised" padding="lg" shadowLevel="md">
              <View className="flex-row items-center gap-3">
                <IconTile icon={CheckCircle2} tone="success" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {matchedGuide.userId?.fullName || 'Nguyễn Văn Minh'}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-2">
                    <Star
                      size={13}
                      color={palette.accentRole}
                      fill={palette.accentRole}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        typography.caption,
                        typography.numeric,
                        { color: palette.foreground },
                      ]}
                    >
                      {matchedGuide.ratingAvg?.toFixed(1) || '4.9'}
                    </Text>
                    <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                      · {t('estArrival')}: {t('authProfile_minsValue', { count: 3 })}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    typography.headline,
                    typography.numeric,
                    { color: palette.primaryRole },
                  ]}
                >
                  {formatVND(matchedGuide.hourlyRate || 60000)}{t('common_perHour')}
                </Text>
              </View>

              <View className="mt-4">
                <Button
                  variant="primary"
                  size="lg"
                  onPress={() => router.push(`/(tourist)/guides/${matchedGuide._id}` as any)}
                >
                  {t('authProfile_confirmBook')}
                </Button>
              </View>
            </Card>
          </AnimatedEntry>
        ) : null}
      </View>
    </Screen>
  );
}
