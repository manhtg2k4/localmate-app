import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Calendar, CheckCircle2, Home, MessageSquare } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { typography, useAppTheme, withAlpha } from '../../../lib/theme';
import { useReduceMotion } from '../../../hooks/useReduceMotion';
import { Badge, Button, IconTile, Screen } from '../../../components/ui';

export default function BookingConfirmScreen() {
  const { t } = useLanguage();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { palette, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(palette.success, isDark ? 0.18 : 0.1),
          withAlpha(palette.background, 0),
        ]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
      />

      <View className="flex-1 items-center justify-center px-8">
        <Animated.View
          entering={reduceMotion ? FadeIn.duration(120) : ZoomIn.duration(320)}
          className="items-center"
        >
          <IconTile
            icon={CheckCircle2}
            tone="success"
            size="xl"
            shape="round"
            className="mb-6"
          />
          <Text className="text-center" style={[typography.title1, { color: palette.foreground }]}>
            {t('touristBooking_confirmedTitle')}
          </Text>
          <Text
            className="mt-2.5 max-w-[300px] text-center"
            style={[typography.body, { color: palette.mutedForeground }]}
          >
            {t('touristBooking_confirmedDesc')}
          </Text>
          <View className="mt-4">
            <Badge
              label={t('touristBooking_bookingId', {
                id: bookingId?.slice(-6).toUpperCase() || t('touristBooking_new'),
              })}
              tone="primary"
              size="md"
            />
          </View>
        </Animated.View>
      </View>

      <View className="px-screen-x pb-4 gap-3">
        <Button
          variant="primary"
          size="lg"
          leftIcon={MessageSquare}
          onPress={() => router.push(`/(tourist)/chat/${bookingId}`)}
        >
          {t('touristBooking_chatWithGuide')}
        </Button>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              variant="secondary"
              size="md"
              leftIcon={Home}
              onPress={() => router.replace('/(tourist)')}
            >
              {t('touristBooking_goHome')}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              variant="ghost"
              size="md"
              leftIcon={Calendar}
              onPress={() => router.push('/(tourist)/history')}
            >
              {t('touristBooking_viewBookings')}
            </Button>
          </View>
        </View>
      </View>
    </Screen>
  );
}
