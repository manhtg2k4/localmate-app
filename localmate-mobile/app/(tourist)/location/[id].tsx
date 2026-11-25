import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, RefreshControl, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { Heart, MapPin, Star, User as UserIcon } from 'lucide-react-native';
import { locationService } from '../../../services/location.service';
import { guideService } from '../../../services/guide.service';
import { spacing, typography, useAppTheme, withAlpha } from '../../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  GlassHeader,
  IconTile,
  PressableScale,
  Screen,
  SkeletonCard,
  SkeletonListItem,
} from '../../../components/ui';

const FAVORITES_PLACES_KEY = '@localmate_fav_places';

export default function LocationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette, isDark } = useAppTheme();
  const [location, setLocation] = useState<any>(null);
  const [guides, setGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
  });

  const loadLocationData = useCallback(async () => {
    if (!id) return;
    try {
      const locData = await locationService.getById(id);
      setLocation(locData);
      const guidesData = await guideService.list({ city: locData?.city, limit: 5 });
      setGuides(guidesData.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  const checkFavorite = useCallback(async () => {
    if (!id) return;
    try {
      const favStr = await AsyncStorage.getItem(FAVORITES_PLACES_KEY);
      if (favStr) {
        const favs: string[] = JSON.parse(favStr);
        setIsFavorite(favs.includes(id));
      }
    } catch (err) {
      console.error(err);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    Promise.resolve().then(() => {
      void loadLocationData();
      void checkFavorite();
    });
  }, [id, loadLocationData, checkFavorite]);

  const toggleFavorite = async () => {
    if (!id) return;
    try {
      const favStr = await AsyncStorage.getItem(FAVORITES_PLACES_KEY);
      let favs: string[] = favStr ? JSON.parse(favStr) : [];
      if (isFavorite) {
        favs = favs.filter((favId) => favId !== id);
        setIsFavorite(false);
        Alert.alert('Removed', 'Removed place from your saved favorites.');
      } else {
        favs.push(id);
        setIsFavorite(true);
        Alert.alert('Saved!', 'Place saved to your favorites.');
      }
      await AsyncStorage.setItem(FAVORITES_PLACES_KEY, JSON.stringify(favs));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => router.back()}
          title={location?.name || 'Destination'}
          scrollY={scrollY}
          transparentInitially={Boolean(location)}
          rightSlot={
            <PressableScale
              onPress={toggleFavorite}
              haptic="selection"
              accessibilityLabel={isFavorite ? 'Remove favorite' : 'Add favorite'}
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: palette.surfaceRaised,
                borderWidth: 1,
                borderColor: palette.border,
              }}
            >
              <Heart
                size={20}
                color={isFavorite ? palette.danger : palette.foreground}
                fill={isFavorite ? palette.danger : 'transparent'}
                strokeWidth={2}
              />
            </PressableScale>
          }
        />
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonCard height={260} />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : loadError || !location ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load destination"
            description="Unable to fetch place details right now."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadLocationData();
            }}
          />
        </View>
      ) : (
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadLocationData();
              }}
              tintColor={palette.primaryRole}
              colors={[palette.primaryRole]}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: spacing.screenX,
            paddingTop: spacing.md,
            paddingBottom: spacing.xl,
          }}
        >
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="none">
              <View className="relative">
                <Image
                  source={{
                    uri:
                      location.images?.[0] ||
                      `https://picsum.photos/600/340?random=${location._id}`,
                  }}
                  className="h-[220px] w-full"
                  resizeMode="cover"
                />
                <View
                  className="absolute right-3 bottom-3 flex-row items-center gap-1 rounded-full px-3 py-1"
                  style={{
                    backgroundColor: withAlpha(palette.neutral[950], isDark ? 0.78 : 0.68),
                  }}
                >
                  <Star
                    size={14}
                    color={palette.accent[400]}
                    fill={palette.accent[400]}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      typography.callout,
                      typography.numeric,
                      { color: palette.onHero },
                    ]}
                  >
                    {location.ratingAvg?.toFixed(1) || '5.0'}
                  </Text>
                </View>
              </View>

              <View className="p-5 gap-3">
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1">
                    <Text style={[typography.title1, { color: palette.foreground }]}>
                      {location.name}
                    </Text>
                    <View className="mt-1.5 flex-row items-center gap-1.5">
                      <MapPin size={14} color={palette.primaryRole} strokeWidth={2} />
                      <Text className="text-callout text-muted-foreground">
                        {location.city} · {location.category}
                      </Text>
                    </View>
                  </View>
                  <Badge label={location.priceRange || 'Free Entry'} tone="primary" size="md" />
                </View>

                <Divider />

                <View>
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    About this Place
                  </Text>
                  <Text
                    className="mt-1.5"
                    style={[typography.body, { color: palette.mutedForeground }]}
                  >
                    {location.description ||
                      'Explore this amazing destination with top-rated local guides.'}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={1} className="mt-section-gap">
            <Text className="mb-3" style={[typography.headline, { color: palette.foreground }]}>
              Local Guides in {location.city}
            </Text>

            {guides.length === 0 ? (
              <Card variant="raised" padding="none">
                <EmptyState
                  icon={UserIcon}
                  title="No guides yet"
                  description="No local guides found for this city yet."
                />
              </Card>
            ) : (
              <Card variant="raised" padding="none">
                {guides.map((guide, idx) => (
                  <View key={guide._id}>
                    <PressableScale
                      onPress={() => router.push(`/(tourist)/guides/${guide._id}`)}
                      scaleTo={0.985}
                      haptic="light"
                      className="flex-row items-center justify-between gap-3 p-4"
                    >
                      <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}
                        >
                          {guide.userId?.fullName || 'Local Guide'}
                        </Text>
                        <View className="mt-0.5 flex-row items-center gap-1.5">
                          <Star
                            size={12}
                            color={palette.accentRole}
                            fill={palette.accentRole}
                            strokeWidth={2}
                          />
                          <Text
                            style={[
                              typography.caption,
                              typography.numeric,
                              { color: palette.mutedForeground },
                            ]}
                          >
                            {guide.ratingAvg?.toFixed(1) || '5.0'} · ${guide.hourlyRate}/hr
                          </Text>
                        </View>
                      </View>
                      <Button
                        variant="primary"
                        size="sm"
                        fullWidth={false}
                        onPress={() => router.push(`/(tourist)/booking/create?guideId=${guide._id}`)}
                      >
                        Book Tour
                      </Button>
                    </PressableScale>
                    {idx < guides.length - 1 ? <Divider inset /> : null}
                  </View>
                ))}
              </Card>
            )}
          </AnimatedEntry>
        </Animated.ScrollView>
      )}
    </Screen>
  );
}
