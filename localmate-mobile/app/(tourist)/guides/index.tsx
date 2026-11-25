import React, { memo, useCallback, useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Compass, Languages, MapPin, Search, Star, User as UserIcon } from 'lucide-react-native';
import { guideService } from '../../../services/guide.service';
import { spacing, typography, useAppTheme } from '../../../lib/theme';
import {
  Badge,
  Card,
  EmptyState,
  GlassHeader,
  IconTile,
  Input,
  Screen,
  SkeletonListItem,
} from '../../../components/ui';

const SORT_OPTIONS = ['rating', 'price', 'tours'];

const GuideRowCard = memo(function GuideRowCard({ guide }: { guide: any }) {
  const { palette } = useAppTheme();

  return (
    <Card
      variant="raised"
      padding="md"
      noShadow
      onPress={() => router.push(`/(tourist)/guides/${guide._id}`)}
      accessibilityLabel={guide.userId?.fullName || 'Guide'}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1">
          <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
          <View className="flex-1">
            <Text
              numberOfLines={1}
              style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}
            >
              {guide.userId?.fullName || 'Guide'}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1">
              <MapPin size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text numberOfLines={1} className="text-caption text-muted-foreground flex-1">
                {guide.areas?.join(', ') || 'Vietnam'}
              </Text>
            </View>
          </View>
        </View>

        <View className="items-end">
          <Text
            style={[
              typography.headline,
              typography.numeric,
              { color: palette.primaryRole },
            ]}
          >
            ${guide.hourlyRate}
          </Text>
          <Text className="text-overline text-subtle">/hr</Text>
        </View>
      </View>

      {guide.bio ? (
        <Text
          numberOfLines={2}
          className="mt-2.5 text-callout text-muted-foreground"
          style={{ fontSize: 14, lineHeight: 20 }}
        >
          {guide.bio}
        </Text>
      ) : null}

      <View className="mt-3 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1.5">
          <Star size={14} color={palette.accentRole} fill={palette.accentRole} strokeWidth={2} />
          <Text style={[typography.caption, typography.numeric, { color: palette.foreground }]}>
            {guide.ratingAvg?.toFixed(1) || '4.9'}
          </Text>
          <Text className="text-caption text-muted-foreground" style={typography.numeric}>
            ({guide.totalReviews || 0} reviews)
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-1.5 justify-end flex-1">
          {guide.languages?.slice(0, 2).map((l: string) => (
            <Badge key={l} label={l} tone="neutral" icon={Languages} size="sm" />
          ))}
        </View>
      </View>
    </Card>
  );
});

export default function SearchGuidesScreen() {
  const { palette } = useAppTheme();
  const [guides, setGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [filters, setFilters] = useState({ city: '', sortBy: 'rating' });

  const loadGuides = useCallback(async () => {
    try {
      const data = await guideService.list({ ...filters, page: 1, limit: 10 });
      setGuides(data.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadGuides();
    });
    return () => {
      active = false;
    };
  }, [loadGuides]);

  const handleSortChange = (opt: string) => {
    if (opt === filters.sortBy) return;
    setLoading(true);
    setFilters((prev) => ({ ...prev, sortBy: opt }));
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void loadGuides();
  };

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader onBack={() => router.back()} title="Find Your Guide">
          <View className="gap-3">
            <Input
              placeholder="Search by city..."
              value={filters.city}
              onChangeText={(city) => setFilters((prev) => ({ ...prev, city }))}
              leftIcon={Search}
            />
            <View className="flex-row items-center gap-2">
              <Text className="text-caption font-medium text-muted-foreground">Sort:</Text>
              {SORT_OPTIONS.map((opt) => (
                <Badge
                  key={opt}
                  label={opt}
                  selected={filters.sortBy === opt}
                  onPress={() => handleSortChange(opt)}
                  size="md"
                />
              ))}
            </View>
          </View>
        </GlassHeader>
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-3">
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : loadError ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load guides"
            description="Unable to reach guide directory. Please try again."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadGuides();
            }}
          />
        </View>
      ) : (
        <FlashList
          data={guides}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            paddingHorizontal: spacing.screenX,
            paddingTop: spacing.base,
            paddingBottom: spacing.xl,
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
              title="No Local Guides Found"
              description="Try searching a different city or clearing your search filter."
              actionLabel="Show All"
              onActionPress={() => {
                setLoading(true);
                setFilters({ city: '', sortBy: 'rating' });
              }}
            />
          }
          renderItem={({ item }) => <GuideRowCard guide={item} />}
        />
      )}
    </Screen>
  );
}
