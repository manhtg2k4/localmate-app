import React, { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Calendar, Clock, Compass, MessageSquare, Star } from 'lucide-react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatVND } from '../../lib/currency';
import { bookingService } from '../../services/booking.service';
import { spacing, typography, useAppTheme } from '../../lib/theme';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  GlassHeader,
  IconTile,
  PressableScale,
  Screen,
  SkeletonListItem,
  type BadgeTone,
} from '../../components/ui';
import { useBookingUpdates } from '../../contexts/SocketContext';

const STATUS_FILTERS = ['All', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

const BookingRow = memo(function BookingRow({ item }: { item: any }) {
  const { palette } = useAppTheme();
  const { t, language } = useLanguage();
  const guideName = item.guideId?.userId?.fullName || t('touristBooking_guide');
  const statusKey = `status_${item.status}`;
  const statusLabel = t(statusKey) === statusKey ? item.status : t(statusKey);
  const typeLabel =
    item.type === 'HOURLY'
      ? t('touristBooking_byHour')
      : item.type === 'DAILY'
        ? t('touristBooking_fullDay')
        : item.type || t('touristBooking_tourType');
  const tone = STATUS_TONE[item.status] || 'neutral';

  return (
    <Card variant="raised" padding="md" noShadow>
      {/* Only the summary is pressable: the action buttons below must not be nested in it (invalid on web). */}
      <PressableScale
        onPress={() => router.push(`/(tourist)/booking/${item._id}`)}
        scaleTo={0.985}
        haptic="light"
        accessibilityLabel={`${guideName} ${statusLabel}`}
        className="flex-row items-start justify-between gap-3"
      >
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          <IconTile icon={Calendar} tone={tone === 'neutral' ? 'neutral' : 'primary'} size="md" />
          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={2}
              style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
            >
              {guideName}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Clock size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text style={[typography.caption, typography.numeric, { color: palette.mutedForeground }]}>
                {new Date(item.bookingDate).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US')} · {item.startTime}-{item.endTime}
              </Text>
            </View>
          </View>
        </View>

        <View className="shrink-0">
          <Badge label={statusLabel} tone={tone} dot size="sm" />
        </View>
      </PressableScale>

      <Divider className="my-3" />

      <View className="flex-row items-center justify-between gap-2">
        <View>
          <Text style={[typography.overline, { color: palette.subtle }]}>{typeLabel}</Text>
          <Text
            style={[
              typography.title2,
              typography.numericLarge,
              { color: palette.primaryRole, fontSize: 19 },
            ]}
          >
            {formatVND(item.totalAmount)}
          </Text>
        </View>

        <View className="shrink-0 flex-row items-center gap-2">
          {item.status === 'CONFIRMED' ? (
            <Button
              variant="secondary"
              size="sm"
              fullWidth={false}
              leftIcon={MessageSquare}
              onPress={() => router.push(`/(tourist)/chat/${item._id}`)}
            >
              {t('touristBooking_chat')}
            </Button>
          ) : null}
          {item.status === 'COMPLETED' ? (
            <Button
              variant="primary"
              size="sm"
              fullWidth={false}
              leftIcon={Star}
              onPress={() => router.push(`/(tourist)/review/${item._id}`)}
            >
              {t('touristBooking_writeReview')}
            </Button>
          ) : null}
        </View>
      </View>
    </Card>
  );
});

export default function BookingHistoryScreen() {
  const { t } = useLanguage();
  const { palette } = useAppTheme();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');

  const loadBookings = useCallback(async () => {
    try {
      const status = activeFilter === 'All' ? undefined : activeFilter;
      const data = await bookingService.getMyBookings(status);
      setBookings(data.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadBookings();
    });
    return () => {
      active = false;
    };
  }, [loadBookings]);

  // Live: refresh when the other party confirms / rejects / cancels / completes (or a new request arrives).
  useBookingUpdates(() => void loadBookings());

  const handleFilterChange = (filter: string) => {
    if (filter === activeFilter) return;
    setLoading(true);
    setActiveFilter(filter);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void loadBookings();
  };

  return (
    <Screen
      hasTabBar
      header={
        <GlassHeader title={t('touristBooking_historyTitle')}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={STATUS_FILTERS}
            keyExtractor={(item) => item}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => (
              <Badge
                label={
                  item === 'All'
                    ? t('touristBooking_filterAll')
                    : t(`status_${item}`)
                }
                selected={activeFilter === item}
                onPress={() => handleFilterChange(item)}
                size="md"
              />
            )}
          />
        </GlassHeader>
      }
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
            title={t('touristBooking_historyLoadErrorTitle')}
            description={t('touristBooking_historyLoadErrorDesc')}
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
              onRefresh={handleRefresh}
              tintColor={palette.primaryRole}
              colors={[palette.primaryRole]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={Compass}
              title={t('touristBooking_noBookingsTitle')}
              description={t('touristBooking_noBookingsDesc')}
              actionLabel={t('touristBooking_exploreGuides')}
              onActionPress={() => router.push('/(tourist)/guides')}
            />
          }
          renderItem={({ item }) => <BookingRow item={item} />}
        />
      )}
    </Screen>
  );
}
