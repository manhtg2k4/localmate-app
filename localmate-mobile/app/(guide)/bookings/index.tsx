import React, { memo, useCallback, useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { CalendarCheck, Clock, User as UserIcon } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bookingService } from '../../../services/booking.service';
import { formatVND, roundVND } from '../../../lib/currency';
import { spacing, typography, useAppTheme } from '../../../lib/theme';
import {
  Badge,
  Card,
  EmptyState,
  GlassHeader,
  IconTile,
  Screen,
  SkeletonListItem,
  type BadgeTone,
} from '../../../components/ui';
import { useBookingUpdates } from '../../../contexts/SocketContext';

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

// The tourist pays basePrice; the platform keeps platformFee (25%) and the guide earns the rest.
function guideEarning(b: any): number {
  const price = Number(b?.basePrice ?? b?.totalAmount ?? 0);
  const fee = Number(b?.platformFee ?? price * 0.25);
  return roundVND(price - fee);
}

const GuideBookingCard = memo(function GuideBookingCard({ item }: { item: any }) {
  const { palette } = useAppTheme();
  const { t, language } = useLanguage();
  const tone = STATUS_TONE[item.status] || 'neutral';

  return (
    <Card
      variant="raised"
      padding="md"
      noShadow
      onPress={() => router.push(`/(guide)/bookings/${item._id}`)}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={2}
              style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
            >
              {item.touristId?.fullName || t('guideBooking_tourist')}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Clock size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text style={[typography.caption, typography.numeric, { color: palette.mutedForeground }]}>
                {new Date(item.bookingDate).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US')} · {item.startTime}-{item.endTime}
              </Text>
            </View>
          </View>
        </View>

        <View className="shrink-0 items-end gap-1.5">
          <Badge label={t(`status_${item.status}`)} tone={tone} dot size="sm" />
          <Text
            style={[
              typography.headline,
              typography.numeric,
              { color: palette.primaryRole },
            ]}
          >
            {formatVND(guideEarning(item))}
          </Text>
        </View>
      </View>
    </Card>
  );
});

export default function GuideBookingsScreen() {
  const { palette } = useAppTheme();
  const { t } = useLanguage();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadBookings = useCallback(async () => {
    try {
      const r = await bookingService.getGuideBookings();
      setBookings(r.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => void loadBookings());
  }, [loadBookings]);

  // Live: refresh when the other party confirms / rejects / cancels / completes (or a new request arrives).
  useBookingUpdates(() => void loadBookings());

  return (
    <Screen
      hasTabBar
      header={<GlassHeader title={t('guideBooking_myBookings')} />}
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-3">
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : loadError ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title={t('guideBooking_loadBookingsFailed')}
            description={t('guideBooking_loadBookingsFailedDesc')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadBookings();
            }}
          />
        </View>
      ) : (
        <FlashList
          data={bookings}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            paddingHorizontal: spacing.screenX,
            paddingTop: spacing.base,
            paddingBottom: spacing.tabBarClearance,
          }}
          ItemSeparatorComponent={() => <View style={{ height: spacing.cardGap }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadBookings();
              }}
              tintColor={palette.primaryRole}
              colors={[palette.primaryRole]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={CalendarCheck}
              title={t('guideBooking_noBookings')}
              description={t('guideBooking_noBookingsDesc')}
            />
          }
          renderItem={({ item }) => <GuideBookingCard item={item} />}
        />
      )}
    </Screen>
  );
}
