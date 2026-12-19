import React, { memo, useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Heart, MapPin, Star, User as UserIcon } from 'lucide-react-native';
import api from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { ENDPOINTS } from '../../constants/api';
import { spacing, useAppTheme } from '../../lib/theme';
import {
  Badge,
  Card,
  EmptyState,
  GlassHeader,
  ListItem,
  Screen,
  SkeletonListItem,
} from '../../components/ui';

const FavoriteRow = memo(function FavoriteRow({
  item,
  activeTab,
  onPress,
}: {
  item: any;
  activeTab: 'guides' | 'places';
  onPress: () => void;
}) {
  const { t } = useLanguage();
  const title = item.name || t('touristDiscovery_favoriteItem');
  const subtitle =
    item.city || t('touristDiscovery_ratingValue', { rating: item.ratingAvg?.toFixed(1) || '5.0' });

  return (
    <Card variant="raised" padding="none" noShadow onPress={onPress}>
      <ListItem
        title={title}
        subtitle={subtitle}
        icon={activeTab === 'places' ? MapPin : UserIcon}
        iconTone={activeTab === 'places' ? 'primary' : 'accent'}
        showChevron
        rightSlot={
          item.ratingAvg ? (
            <Badge
              label={item.ratingAvg.toFixed(1)}
              tone="accent"
              icon={Star}
              size="sm"
            />
          ) : undefined
        }
      />
    </Card>
  );
});

export default function FavoritesScreen() {
  const { palette } = useAppTheme();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'guides' | 'places'>('guides');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await api.get(ENDPOINTS.BOOKMARKS, {
        params: { targetType: activeTab === 'places' ? 'location' : 'guide' },
      });
      setItems(res.data.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadFavorites();
    });
    return () => {
      active = false;
    };
  }, [activeTab, loadFavorites]);

  const handleTabChange = (tab: 'guides' | 'places') => {
    if (tab === activeTab) return;
    setLoading(true);
    setActiveTab(tab);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void loadFavorites();
  };

  return (
    <Screen
      hasTabBar
      header={
        <GlassHeader title={t('touristDiscovery_savedFavorites')}>
          <View className="flex-row items-center gap-2">
            <Badge
              label={t('touristDiscovery_tabGuides')}
              selected={activeTab === 'guides'}
              onPress={() => handleTabChange('guides')}
              size="md"
            />
            <Badge
              label={t('touristDiscovery_tabPlaces')}
              selected={activeTab === 'places'}
              onPress={() => handleTabChange('places')}
              size="md"
            />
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
            title={t('touristDiscovery_favoritesLoadFailedTitle')}
            description={t('common_connectionHint')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadFavorites();
            }}
          />
        </View>
      ) : (
        <FlashList
          data={items}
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
              icon={Heart}
              title={t('touristDiscovery_noFavoritesTitle')}
              description={t('touristDiscovery_noFavoritesDesc')}
              actionLabel={t('touristDiscovery_explorePlaces')}
              onActionPress={() => router.push('/(tourist)/locations')}
            />
          }
          renderItem={({ item }) => (
            <FavoriteRow
              item={item}
              activeTab={activeTab}
              onPress={() =>
                router.push(
                  item.targetType === 'location'
                    ? `/(tourist)/location/${item.targetId}`
                    : `/(tourist)/guides/${item.targetId}`,
                )
              }
            />
          )}
        />
      )}
    </Screen>
  );
}
