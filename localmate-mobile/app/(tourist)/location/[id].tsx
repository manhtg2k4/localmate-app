import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, RefreshControl, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { Heart, MapPin, Star, User as UserIcon } from 'lucide-react-native';
import { locationService } from '../../../services/location.service';
import { bookmarkService } from '../../../services/bookmark.service';
import { guideService } from '../../../services/guide.service';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatVND } from '../../../lib/currency';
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
import { goBack } from '../../../lib/navigation';


export default function LocationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette, isDark } = useAppTheme();
  const { t } = useLanguage();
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
      setIsFavorite(await bookmarkService.isBookmarked('location', id));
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
      const saved = await bookmarkService.toggle('location', id);
      setIsFavorite(saved);
      Alert.alert(
        saved ? t('touristDiscovery_placeSavedTitle') : t('touristDiscovery_removedTitle'),
        saved ? t('touristDiscovery_placeSaved') : t('touristDiscovery_placeRemoved'),
      );
    } catch (err: any) {
      console.error(err);
      Alert.alert(t('common_error'), err.response?.data?.message || t('touristDiscovery_favoriteUpdateFailed'));
    }
  };

  // API enums (CULTURE, BUDGET...) are shown through translated labels; unknown values fall back to the raw text.
  const enumLabel = (prefix: string, value?: string) => {
    if (!value) return '';
    const key = `touristDiscovery_${prefix}_${value.toLowerCase()}`;
    const label = t(key);
    return label === key ? value : label;
  };
  const categoryLabel = enumLabel('cat', location?.category);
  const priceLabel = location?.priceRange ? enumLabel('price', location.priceRange) : t('touristDiscovery_price_free');

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => goBack('/(tourist)')}
          title={location?.name || t('touristDiscovery_destination')}
          scrollY={scrollY}
          transparentInitially={Boolean(location)}
          rightSlot={
            <PressableScale
              onPress={toggleFavorite}
              haptic="selection"
              accessibilityLabel={isFavorite ? t('touristDiscovery_removeFavorite') : t('touristDiscovery_addFavorite')}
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
            title={t('touristDiscovery_locationLoadFailedTitle')}
            description={t('touristDiscovery_locationLoadFailedDesc')}
            actionLabel={t('common_retry')}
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
              <View className="relative overflow-hidden rounded-t-xl">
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
                  <View className="flex-1 min-w-0">
                    <Text style={[typography.title1, { color: palette.foreground }]}>
                      {location.name}
                    </Text>
                    <View className="mt-1.5 flex-row items-center gap-1.5">
                      <MapPin size={14} color={palette.primaryRole} strokeWidth={2} />
                      <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                        {location.city} · {categoryLabel}
                      </Text>
                    </View>
                  </View>
                  <View className="shrink-0">
                    <Badge label={priceLabel} tone="primary" size="md" />
                  </View>
                </View>

                <Divider />

                <View>
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {t('touristDiscovery_aboutPlace')}
                  </Text>
                  <Text
                    className="mt-1.5"
                    style={[typography.body, { color: palette.mutedForeground }]}
                  >
                    {location.description || t('touristDiscovery_placeDescFallback')}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={1} className="mt-section-gap">
            <Text className="mb-3" style={[typography.headline, { color: palette.foreground }]}>
              {t('touristDiscovery_localGuidesIn', { city: location.city })}
            </Text>

            {guides.length === 0 ? (
              <Card variant="raised" padding="none">
                <EmptyState
                  icon={UserIcon}
                  title={t('touristDiscovery_noGuidesTitle')}
                  description={t('touristDiscovery_noGuidesDesc')}
                />
              </Card>
            ) : (
              <Card variant="raised" padding="none">
                {guides.map((guide, idx) => (
                  <View key={guide._id}>
                    {/* Row = pressable guide info + sibling button (a button nested in a button is invalid on web). */}
                    <View className="flex-row items-center gap-3 pr-4">
                    <PressableScale
                      onPress={() => router.push(`/(tourist)/guides/${guide._id}`)}
                      scaleTo={0.985}
                      haptic="light"
                      className="flex-1 min-w-0 flex-row items-center gap-3 py-4 pl-4"
                    >
                      <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
                      <View className="flex-1 min-w-0">
                        <Text
                          numberOfLines={2}
                          style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
                        >
                          {guide.userId?.fullName || t('touristDiscovery_localGuide')}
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
                            {guide.ratingAvg?.toFixed(1) || '5.0'} · {formatVND(guide.hourlyRate)}{t('common_perHour')}
                          </Text>
                        </View>
                      </View>
                    </PressableScale>
                      <View className="shrink-0">
                        <Button
                          variant="primary"
                          size="sm"
                          fullWidth={false}
                          onPress={() => router.push(`/(tourist)/booking/create?guideId=${guide._id}`)}
                        >
                          {t('book')}
                        </Button>
                      </View>
                    </View>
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
