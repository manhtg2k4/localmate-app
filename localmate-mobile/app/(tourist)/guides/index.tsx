import React, { memo, useCallback, useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Compass, Languages, MapPin, Search, Star, User as UserIcon } from 'lucide-react-native';
import { guideService } from '../../../services/guide.service';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatVND } from '../../../lib/currency';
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
import { goBack } from '../../../lib/navigation';

const SORT_OPTIONS = ['rating', 'price', 'tours'];

const GuideRowCard = memo(function GuideRowCard({ guide }: { guide: any }) {
  const { palette } = useAppTheme();
  const { t } = useLanguage();

  return (
    <Card
      variant="raised"
      padding="md"
      noShadow
      onPress={() => router.push(`/(tourist)/guides/${guide._id}`)}
      accessibilityLabel={guide.userId?.fullName || t('touristDiscovery_guide')}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={2}
              style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
            >
              {guide.userId?.fullName || t('touristDiscovery_guide')}
            </Text>
            <View className="mt-0.5 flex-row items-center gap-1">
              <MapPin size={12} color={palette.subtle} strokeWidth={1.9} />
              <Text
                numberOfLines={1}
                className="flex-1"
                style={[typography.caption, { color: palette.mutedForeground }]}
              >
                {guide.areas?.join(', ') || t('touristDiscovery_vietnam')}
              </Text>
            </View>
          </View>
        </View>

        <View className="shrink-0 items-end">
          <Text
            style={[
              typography.headline,
              typography.numeric,
              { color: palette.primaryRole },
            ]}
          >
            {formatVND(guide.hourlyRate)}
          </Text>
          <Text
            style={[
              typography.overline,
              { textTransform: 'none', letterSpacing: 0.2, color: palette.subtle },
            ]}
          >
            {t('common_perHour')}
          </Text>
        </View>
      </View>

      {guide.bio ? (
        <Text
          numberOfLines={2}
          className="mt-2.5"
          style={[typography.callout, { fontSize: 14, lineHeight: 20, color: palette.mutedForeground }]}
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
            {t('touristDiscovery_reviewsCount', { count: guide.totalReviews || 0 })}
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
  const { t } = useLanguage();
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
        <GlassHeader onBack={() => goBack('/(tourist)')} title={t('touristDiscovery_findGuide')}>
          <View className="gap-3">
            <Input
              placeholder={t('touristDiscovery_searchByCity')}
              value={filters.city}
              onChangeText={(city) => setFilters((prev) => ({ ...prev, city }))}
              leftIcon={Search}
            />
            <View className="flex-row items-center gap-2">
              <Text className="text-caption font-medium text-muted-foreground">{t('touristDiscovery_sortLabel')}</Text>
              {SORT_OPTIONS.map((opt) => (
                <Badge
                  key={opt}
                  label={t(`touristDiscovery_sort_${opt}`)}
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
            title={t('touristDiscovery_guidesLoadFailedTitle')}
            description={t('touristDiscovery_guidesLoadFailedDesc')}
            actionLabel={t('common_retry')}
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
              title={t('touristDiscovery_noGuidesFoundTitle')}
              description={t('touristDiscovery_noGuidesFoundDesc')}
              actionLabel={t('touristDiscovery_showAll')}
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
