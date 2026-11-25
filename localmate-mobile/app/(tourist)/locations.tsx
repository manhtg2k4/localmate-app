import React, { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, Image, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { MapPin, Search, Star } from 'lucide-react-native';
import { locationService } from '../../services/location.service';
import { spacing, typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  Badge,
  Card,
  EmptyState,
  GlassHeader,
  Input,
  Screen,
  SkeletonCard,
} from '../../components/ui';

const CATEGORIES = ['All', 'Culture', 'Food', 'Nature', 'History', 'Nightlife'];

const LocationListCard = memo(function LocationListCard({ item }: { item: any }) {
  const { palette, isDark } = useAppTheme();

  return (
    <Card
      variant="raised"
      padding="none"
      noShadow
      onPress={() => router.push(`/(tourist)/location/${item._id}`)}
      accessibilityLabel={item.name}
    >
      <View className="relative">
        <Image
          source={{ uri: item.images?.[0] || `https://picsum.photos/480/240?random=${item._id}` }}
          className="h-[168px] w-full"
          resizeMode="cover"
        />
        <View
          className="absolute right-3 top-3 flex-row items-center gap-1 rounded-full px-2.5 py-1"
          style={{
            backgroundColor: withAlpha(palette.neutral[950], isDark ? 0.74 : 0.65),
          }}
        >
          <Star size={13} color={palette.accent[400]} fill={palette.accent[400]} strokeWidth={2} />
          <Text
            style={[
              typography.caption,
              typography.numeric,
              { color: palette.onHero },
            ]}
          >
            {item.ratingAvg?.toFixed(1) || '5.0'}
          </Text>
        </View>
      </View>

      <View className="p-4 gap-1.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text
            numberOfLines={1}
            className="flex-1"
            style={[typography.headline, { color: palette.foreground }]}
          >
            {item.name}
          </Text>
          {item.category ? <Badge label={item.category} tone="primary" size="sm" /> : null}
        </View>

        <View className="flex-row items-center gap-1">
          <MapPin size={13} color={palette.subtle} strokeWidth={1.9} />
          <Text className="text-caption text-muted-foreground">{item.city}</Text>
        </View>

        {item.description ? (
          <Text
            numberOfLines={2}
            className="mt-1 text-callout text-muted-foreground"
            style={{ fontSize: 14, lineHeight: 20 }}
          >
            {item.description}
          </Text>
        ) : null}
      </View>
    </Card>
  );
});

export default function LocationsScreen() {
  const { palette } = useAppTheme();
  const [locations, setLocations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadLocations = useCallback(async (searchText = search, cat = category) => {
    try {
      const selectedCategory = cat === 'All' ? undefined : cat;
      const res = await locationService.list({
        search: searchText || undefined,
        category: selectedCategory,
        limit: 20,
      });
      setLocations(res.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, search]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadLocations();
    });
    return () => {
      active = false;
    };
  }, [category, loadLocations]);

  const handleCategoryChange = (item: string) => {
    if (item === category) return;
    setLoading(true);
    setCategory(item);
  };

  const handleSearch = () => {
    setLoading(true);
    void loadLocations(search, category);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void loadLocations();
  };

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader onBack={() => router.back()} title="Popular Destinations">
          <View className="gap-3">
            <Input
              placeholder="Search places or cities..."
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              leftIcon={Search}
            />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={CATEGORIES}
              keyExtractor={(item) => item}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item }) => (
                <Badge
                  label={item}
                  selected={category === item}
                  onPress={() => handleCategoryChange(item)}
                  size="md"
                />
              )}
            />
          </View>
        </GlassHeader>
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-3">
          <SkeletonCard height={228} />
          <SkeletonCard height={228} />
        </View>
      ) : loadError ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load destinations"
            description="Check your network connection and try again."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadLocations();
            }}
          />
        </View>
      ) : (
        <FlashList
          data={locations}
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
              icon={MapPin}
              title="No Destinations Found"
              description="Try another keyword or clear your category filter."
              actionLabel="Reset Filters"
              onActionPress={() => {
                setSearch('');
                setLoading(true);
                setCategory('All');
              }}
            />
          }
          renderItem={({ item }) => <LocationListCard item={item} />}
        />
      )}
    </Screen>
  );
}
