import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import {
  Bike,
  Compass,
  Footprints,
  Landmark,
  Languages,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Star,
  User as UserIcon,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatVND } from '../../lib/currency';
import { locationService } from '../../services/location.service';
import { guideService } from '../../services/guide.service';
import { calculateDistance, DEFAULT_HANOI_COORDS, formatDistance } from '../../utils/geo';
import { radius, spacing, typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  BentoGrid,
  BentoTile,
  Button,
  Card,
  Divider,
  EmptyState,
  HeroCard,
  IconTile,
  PressableScale,
  Screen,
  SectionHeader,
  SkeletonCard,
  SkeletonListItem,
  Sparkline,
  type IconTone,
} from '../../components/ui';

interface TourServiceItem {
  id: string;
  name: string;
  category: string;
  icon: LucideIcon;
  tone: IconTone;
}

const ACTIVITY_SPARKLINE = [18, 22, 20, 29, 27, 36, 42];

function stripLeadingEmoji(label: string): string {
  return label.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu, '').trim();
}

const DestinationCard = memo(function DestinationCard({
  item,
  onPress,
}: {
  item: any;
  onPress: () => void;
}) {
  const { palette, isDark } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Card
      variant="raised"
      padding="none"
      noShadow
      onPress={onPress}
      containerClassName="w-[216px] mr-3"
      accessibilityLabel={item.name}
    >
      <View className="relative overflow-hidden rounded-t-xl">
        <Image
          source={{ uri: item.images?.[0] || `https://picsum.photos/320/200?random=${item._id}` }}
          className="h-[132px] w-full"
          resizeMode="cover"
        />
        <View
          className="absolute right-2.5 top-2.5 flex-row items-center gap-1 rounded-full px-2.5 py-1"
          style={{
            backgroundColor: withAlpha(palette.neutral[950], isDark ? 0.72 : 0.64),
          }}
        >
          <Star size={12} color={palette.accent[400]} fill={palette.accent[400]} strokeWidth={2} />
          <Text
            style={[
              typography.caption,
              typography.numeric,
              { color: palette.onHero, fontSize: 12 },
            ]}
          >
            {item.ratingAvg?.toFixed(1) || '4.8'}
          </Text>
        </View>
      </View>

      <View className="p-3.5 gap-1.5">
        <Text
          numberOfLines={2}
          style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
        >
          {item.name}
        </Text>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1 flex-1 min-w-0">
            <MapPin size={13} color={palette.subtle} strokeWidth={1.9} />
            <Text
              numberOfLines={1}
              className="flex-1"
              style={[typography.caption, { color: palette.mutedForeground }]}
            >
              {item.city}
            </Text>
          </View>
          <View className="shrink-0">
            <Badge label={t(`authProfile_cost_${item.priceRange || 'FREE'}`)} tone="neutral" size="sm" />
          </View>
        </View>
      </View>
    </Card>
  );
});

const GuideListCard = memo(function GuideListCard({
  guide,
  distanceLabel,
  toursLabel,
  perHourLabel,
  bookLabel,
  onPressGuide,
  onPressBook,
  isLast,
}: {
  guide: any;
  distanceLabel: string;
  toursLabel: string;
  perHourLabel: string;
  bookLabel: string;
  onPressGuide: () => void;
  onPressBook: () => void;
  isLast: boolean;
}) {
  const { palette, isDark } = useAppTheme();
  const { t } = useLanguage();
  const fullName = guide.userId?.fullName || t('authProfile_localGuide');
  const avatarUri = guide.userId?.avatar || `https://i.pravatar.cc/150?u=${guide._id}`;

  return (
    <View>
      <PressableScale
        onPress={onPressGuide}
        scaleTo={0.985}
        haptic="light"
        accessibilityLabel={fullName}
        className="px-4 pt-4 pb-3"
      >
        <View className="flex-row items-center gap-3">
          <View className="relative">
            <Image
              source={{ uri: avatarUri }}
              className="h-12 w-12 rounded-full"
              style={{ backgroundColor: isDark ? palette.neutral[800] : palette.neutral[200] }}
            />
            <View
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 12,
                height: 12,
                borderRadius: radius.full,
                backgroundColor: palette.success,
                borderWidth: 2,
                borderColor: palette.surfaceRaised,
              }}
            />
          </View>

          <View className="flex-1 min-w-0">
            <View className="flex-row items-center justify-between gap-2">
              <Text
                numberOfLines={2}
                className="flex-1 min-w-0"
                style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
              >
                {fullName}
              </Text>
              <View className="shrink-0 flex-row items-baseline">
                <Text
                  style={[
                    typography.headline,
                    typography.numeric,
                    { color: palette.primaryRole },
                  ]}
                >
                  {formatVND(guide.hourlyRate || 60000)}
                </Text>
                <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                  {perHourLabel}
                </Text>
              </View>
            </View>

            <View className="mt-1 flex-row items-center gap-2">
              <View className="flex-row items-center gap-1">
                <Star size={13} color={palette.accentRole} fill={palette.accentRole} strokeWidth={2} />
                <Text
                  style={[
                    typography.caption,
                    typography.numeric,
                    { color: palette.foreground },
                  ]}
                >
                  {guide.ratingAvg?.toFixed(1) || '4.9'}
                </Text>
              </View>
              <Text style={[typography.caption, { color: palette.subtle }]}>·</Text>
              <Text
                style={[typography.caption, typography.numeric, { color: palette.mutedForeground }]}
              >
                {guide.totalTours || 48} {toursLabel}
              </Text>
            </View>
          </View>
        </View>
      </PressableScale>

      {/* Kept outside the card's pressable: a button nested in a button is invalid on web. */}
      <View className="px-4 pb-4 flex-row items-center justify-between gap-2">
          <View className="flex-row flex-wrap items-center gap-1.5 flex-1 min-w-0">
            <Badge label={distanceLabel} tone="primary" icon={Navigation} dot size="sm" />
            {guide.languages?.slice(0, 2).map((lang: string) => (
              <Badge key={lang} label={lang} tone="neutral" icon={Languages} size="sm" />
            ))}
          </View>
          <View className="shrink-0">
            <Button
              variant="primary"
              size="sm"
              fullWidth={false}
              onPress={onPressBook}
            >
              {bookLabel}
            </Button>
          </View>
      </View>
      {!isLast ? <Divider inset /> : null}
    </View>
  );
});

export default function HomeScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { palette, typography: typo } = useAppTheme();

  const [searchQuery] = useState('');
  const [locations, setLocations] = useState<any[]>([]);
  const [guides, setGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [userCoords, setUserCoords] = useState(DEFAULT_HANOI_COORDS);

  const loadData = useCallback(async () => {
    try {
      let failedCount = 0;
      const [locData, guideData] = await Promise.all([
        locationService.list({ page: 1, limit: 6 }).catch(() => {
          failedCount += 1;
          return { data: [] };
        }),
        guideService.list({ page: 1, limit: 5, sortBy: 'rating' }).catch(() => {
          failedCount += 1;
          return { data: [] };
        }),
      ]);
      setLocations(locData?.data || []);
      setGuides(guideData?.data || []);
      setLoadError(failedCount === 2);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Location.requestForegroundPermissionsAsync()
      .then(({ status }) => (status === 'granted' ? Location.getCurrentPositionAsync({}) : null))
      .then((loc) => {
        if (loc && active) {
          setUserCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        }
      })
      .catch(() => {
        console.log('Location permission fallback to default');
      });

    Promise.resolve().then(() => {
      if (active) void loadData();
    });

    return () => {
      active = false;
    };
  }, [loadData]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const TOUR_SERVICES: TourServiceItem[] = useMemo(
    () => [
      { id: 'scooter', name: stripLeadingEmoji(t('serviceScooter')), category: 'CULTURE', icon: Bike, tone: 'primary' },
      { id: 'food', name: stripLeadingEmoji(t('serviceFood')), category: 'FOOD', icon: Utensils, tone: 'accent' },
      { id: 'culture', name: stripLeadingEmoji(t('serviceCulture')), category: 'CULTURE', icon: Landmark, tone: 'info' },
      { id: 'walking', name: stripLeadingEmoji(t('serviceWalking')), category: 'NATURE', icon: Footprints, tone: 'success' },
      { id: 'ai', name: stripLeadingEmoji(t('serviceAI')), category: 'AI', icon: Sparkles, tone: 'accent' },
      { id: 'places', name: stripLeadingEmoji(t('servicePlaces')), category: 'ALL', icon: Compass, tone: 'primary' },
    ],
    [t],
  );

  const quickServices = TOUR_SERVICES.slice(0, 4);
  const walkingService = TOUR_SERVICES[3];
  const aiServiceItem = TOUR_SERVICES[4];

  const handleServiceClick = useCallback((service: TourServiceItem) => {
    if (service.id === 'ai') {
      router.push('/(tourist)/ai-recommend');
    } else {
      router.push(`/(tourist)/locations?category=${service.category}` as any);
    }
  }, []);

  const getGuideDistance = useCallback(
    (index: number) => {
      const latOffset = index * 0.008 - 0.005;
      const lngOffset = index * 0.006 - 0.004;
      const dist = calculateDistance(
        userCoords.lat,
        userCoords.lng,
        userCoords.lat + latOffset,
        userCoords.lng + lngOffset,
      );
      return formatDistance(dist);
    },
    [userCoords.lat, userCoords.lng],
  );

  const firstName = user?.fullName?.trim().split(/\s+/).slice(-1)[0] || '';
  const isAllEmpty = !loading && !loadError && locations.length === 0 && guides.length === 0;

  return (
    <Screen scroll hasTabBar refreshing={refreshing} onRefresh={handleRefresh}>
      {/* Top Greeting & Avatar Header */}
      <AnimatedEntry index={0} className="px-screen-x pt-2 pb-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-1.5">
              <MapPin size={14} color={palette.primaryRole} strokeWidth={2.1} />
              <Text numberOfLines={1} style={[typo.overline, { color: palette.primaryRole }]}>
                {stripLeadingEmoji(t('currentLocation'))}
              </Text>
            </View>
            <Text
              numberOfLines={2}
              className="mt-1"
              style={[typo.title2, { color: palette.foreground }]}
            >
              {firstName ? `${firstName} · Hồ Hoàn Kiếm` : 'Hồ Hoàn Kiếm, Hà Nội'}
            </Text>
          </View>

          <PressableScale
            onPress={() => router.push('/(tourist)/profile')}
            haptic="light"
            accessibilityLabel={t('navProfile')}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: palette.surfaceRaised,
              borderWidth: 1,
              borderColor: palette.border,
            }}
          >
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} className="h-11 w-11 rounded-full" />
            ) : (
              <UserIcon size={20} color={palette.foreground} strokeWidth={1.9} />
            )}
          </PressableScale>
        </View>
      </AnimatedEntry>

      {/* Hero Option A — Concierge Explorer */}
      <AnimatedEntry index={1} className="px-screen-x">
        <HeroCard
          eyebrow={stripLeadingEmoji(t('smartAssistant'))}
          title={t('whereToExplore')}
          subtitle={t('aiDesc')}
          ctaLabel={t('getRecommendations')}
          ctaIcon={Sparkles}
          onCtaPress={() => router.push('/(tourist)/ai-places')}
        >
          <PressableScale
            onPress={() => router.push('/(tourist)/locations')}
            haptic="light"
            accessibilityLabel={t('searchPlaceholder')}
            className="flex-row items-center gap-2.5 rounded-control px-3.5 min-h-[48px] py-2"
            style={{
              backgroundColor: withAlpha(palette.onHero, 0.16),
              borderWidth: 1,
              borderColor: withAlpha(palette.onHero, 0.24),
            }}
          >
            <Search size={18} color={palette.onHero} strokeWidth={2} />
            <Text
              numberOfLines={1}
              className="flex-1"
              style={[typo.callout, { color: withAlpha(palette.onHero, 0.9) }]}
            >
              {searchQuery || t('searchPlaceholder')}
            </Text>
          </PressableScale>
        </HeroCard>
      </AnimatedEntry>

      {/* Quick Actions Row (4 IconTiles) */}
      <AnimatedEntry index={2} className="px-screen-x mt-6">
        <View className="flex-row justify-between gap-2">
          {quickServices.map((service) => (
            <PressableScale
              key={service.id}
              onPress={() => handleServiceClick(service)}
              haptic="light"
              accessibilityLabel={service.name}
              className="flex-1 items-center gap-2 rounded-lg py-2"
            >
              <IconTile icon={service.icon} tone={service.tone} size="lg" shape="squircle" />
              <Text
                numberOfLines={2}
                className="text-center text-caption font-medium text-foreground px-0.5"
              >
                {service.name}
              </Text>
            </PressableScale>
          ))}
        </View>
      </AnimatedEntry>

      {/* Asymmetric Bento Grid */}
      <AnimatedEntry index={3} className="px-screen-x mt-section-gap">
        <BentoGrid>
          <BentoTile
            span="2x1"
            icon={Navigation}
            iconTone="primary"
            label={stripLeadingEmoji(t('featuredGuides'))}
            title={t('searchingGuides')}
            value={guides.length > 0 ? `${guides.length}+` : '24/7'}
            subtitle={t('radarSub')}
            trend={t('authProfile_gpsLive')}
            trendTone="success"
            onPress={() => router.push('/(tourist)/matching')}
          >
            <View className="mt-1 flex-row items-center justify-between">
              <Text className="text-caption font-semibold text-primary">
                {t('estArrival')}: {t('authProfile_minValue', { count: 3 })}
              </Text>
              <Sparkline data={ACTIVITY_SPARKLINE} width={112} height={34} />
            </View>
          </BentoTile>

          <BentoTile
            span="1x1"
            icon={walkingService.icon}
            iconTone={walkingService.tone}
            label={t('authProfile_cityWalk')}
            title={walkingService.name}
            subtitle={t('popularDestinations')}
            onPress={() => handleServiceClick(walkingService)}
          />

          <BentoTile
            span="1x1"
            icon={aiServiceItem.icon}
            iconTone={aiServiceItem.tone}
            label={t('authProfile_n8nConcierge')}
            title={aiServiceItem.name}
            subtitle={t('tagline')}
            onPress={() => handleServiceClick(aiServiceItem)}
          />
        </BentoGrid>
      </AnimatedEntry>

      {loadError ? (
        <View className="px-screen-x mt-section-gap">
          <Card variant="raised" padding="none">
            <EmptyState
              variant="error"
              title={t('error')}
              description={t('authProfile_homeLoadError')}
              actionLabel={t('common_retry')}
              onActionPress={() => {
                setLoading(true);
                loadData();
              }}
            />
          </Card>
        </View>
      ) : isAllEmpty ? (
        <View className="px-screen-x mt-section-gap">
          <Card variant="raised" padding="none">
            <EmptyState
              icon={Compass}
              title={t('popularDestinations')}
              description={t('noFavoritesSub')}
              actionLabel={t('explorePlaces')}
              onActionPress={() => router.push('/(tourist)/locations')}
            />
          </Card>
        </View>
      ) : (
        <>
          {/* Popular Destinations Carousel */}
          <AnimatedEntry index={4} className="mt-section-gap">
            <SectionHeader
              title={t('popularDestinations')}
              actionLabel={stripLeadingEmoji(t('seeAll').replace('→', ''))}
              onActionPress={() => router.push('/(tourist)/locations')}
              className="px-screen-x mb-3"
            />
            {loading ? (
              <View className="flex-row px-screen-x gap-3">
                <View className="w-[216px]">
                  <SkeletonCard height={206} />
                </View>
                <View className="w-[216px]">
                  <SkeletonCard height={206} />
                </View>
              </View>
            ) : (
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={locations}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ paddingHorizontal: spacing.screenX }}
                renderItem={({ item }) => (
                  <DestinationCard
                    item={item}
                    onPress={() => router.push(`/(tourist)/location/${item._id}`)}
                  />
                )}
              />
            )}
          </AnimatedEntry>

          {/* Featured Local Guides Grouped Card */}
          <AnimatedEntry index={5} className="px-screen-x mt-section-gap">
            <SectionHeader
              title={t('featuredGuides')}
              actionLabel={stripLeadingEmoji(t('seeAll').replace('→', ''))}
              onActionPress={() => router.push('/(tourist)/guides')}
              className="mb-3"
            />
            {loading ? (
              <View className="gap-3">
                <SkeletonListItem />
                <SkeletonListItem />
                <SkeletonListItem />
              </View>
            ) : (
              <Card variant="raised" padding="none">
                {guides.map((guide, idx) => (
                  <GuideListCard
                    key={guide._id}
                    guide={guide}
                    distanceLabel={getGuideDistance(idx + 1)}
                    toursLabel={t('tours')}
                    perHourLabel={t('common_perHour')}
                    bookLabel={t('book')}
                    isLast={idx === guides.length - 1}
                    onPressGuide={() => router.push(`/(tourist)/guides/${guide._id}`)}
                    onPressBook={() => router.push(`/(tourist)/booking/create?guideId=${guide._id}`)}
                  />
                ))}
              </Card>
            )}
          </AnimatedEntry>
        </>
      )}
    </Screen>
  );
}
