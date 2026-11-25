import React, { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Calendar, Clock, Compass, MessageSquare, Star } from 'lucide-react-native';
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
  Screen,
  SkeletonListItem,
  type BadgeTone,
} from '../../components/ui';

const STATUS_FILTERS = ['All', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

const BookingRow = memo(function BookingRow({ item }: { item: any }) {
  const { palette } = useAppTheme();
  const guideName = item.guideId?.userId?.fullName || 'Guide';
  const tone = STATUS_TONE[item.status] || 'neutral';

  return (
    <Card
      variant="raised"
      padding="md"
      noShadow
      onPress={() => router.push(`/(tourist)/booking/${item._id}`)}
      accessibilityLabel={`${guideName} ${item.status}`}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1">
          <IconTile icon={Calendar} tone={tone === 'neutral' ? 'neutral' : 'primary'} size="md" />
          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}
            >
              {guideName}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Clock size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text className="text-caption text-muted-foreground" style={typography.numeric}>
                {new Date(item.bookingDate).toLocaleDateString()} · {item.startTime}-{item.endTime}
              </Text>
            </View>
          </View>
        </View>

        <Badge label={item.status} tone={tone} dot size="sm" />
      </View>

      <Divider className="my-3" />

      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-overline text-subtle">{item.type || 'TOUR'}</Text>
          <Text
            style={[
              typography.title2,
              typography.numericLarge,
              { color: palette.primaryRole, fontSize: 19 },
            ]}
          >
            ${item.totalAmount}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {item.status === 'CONFIRMED' ? (
            <Button
              variant="secondary"
              size="sm"
              fullWidth={false}
              leftIcon={MessageSquare}
              onPress={() => router.push(`/(tourist)/chat/${item._id}`)}
            >
              Chat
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
              Write Review
            </Button>
          ) : null}
        </View>
      </View>
    </Card>
  );
});

export default function BookingHistoryScreen() {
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
        <GlassHeader title="My Bookings">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={STATUS_FILTERS}
            keyExtractor={(item) => item}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => (
              <Badge
                label={item}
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
            title="Could not load bookings"
            description="Something went wrong while fetching your booking history."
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
              onRefresh={handleRefresh}
              tintColor={palette.primaryRole}
              colors={[palette.primaryRole]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={Compass}
              title="No Bookings Yet"
              description="You have no tours matching this filter. Find a local guide to start your journey."
              actionLabel="Explore Guides"
              onActionPress={() => router.push('/(tourist)/guides')}
            />
          }
          renderItem={({ item }) => <BookingRow item={item} />}
        />
      )}
    </Screen>
  );
}
