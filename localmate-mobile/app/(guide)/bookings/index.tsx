import React, { memo, useCallback, useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { CalendarCheck, Clock, User as UserIcon } from 'lucide-react-native';
import { bookingService } from '../../../services/booking.service';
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

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

const GuideBookingCard = memo(function GuideBookingCard({ item }: { item: any }) {
  const { palette } = useAppTheme();
  const tone = STATUS_TONE[item.status] || 'neutral';

  return (
    <Card
      variant="raised"
      padding="md"
      noShadow
      onPress={() => router.push(`/(guide)/bookings/${item._id}`)}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1">
          <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}
            >
              {item.touristId?.fullName || 'Tourist'}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Clock size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text className="text-caption text-muted-foreground" style={typography.numeric}>
                {new Date(item.bookingDate).toLocaleDateString()} · {item.startTime}-{item.endTime}
              </Text>
            </View>
          </View>
        </View>

        <View className="items-end gap-1.5">
          <Badge label={item.status} tone={tone} dot size="sm" />
          <Text
            style={[
              typography.headline,
              typography.numeric,
              { color: palette.primaryRole },
            ]}
          >
            ${item.totalAmount}
          </Text>
        </View>
      </View>
    </Card>
  );
});

export default function GuideBookingsScreen() {
  const { palette } = useAppTheme();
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

  return (
    <Screen
      hasTabBar
      header={<GlassHeader title="My Bookings" />}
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
            title="Could not load bookings"
            description="Unable to reach booking server. Please retry."
            actionLabel="Retry"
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
              title="No Bookings Yet"
              description="Incoming tourist booking requests and confirmed tours will show up here."
            />
          }
          renderItem={({ item }) => <GuideBookingCard item={item} />}
        />
      )}
    </Screen>
  );
}
