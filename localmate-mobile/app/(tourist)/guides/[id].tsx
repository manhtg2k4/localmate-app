import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, RefreshControl, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { ArrowLeft, Heart, Languages, MapPin, Star } from 'lucide-react-native';
import { guideService } from '../../../services/guide.service';
import { radius, spacing, typography, useAppTheme, withAlpha } from '../../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  EmptyState,
  GlassHeader,
  PressableScale,
  Screen,
  SkeletonCard,
  SkeletonListItem,
} from '../../../components/ui';

const FAVORITES_GUIDES_KEY = '@localmate_fav_guides';

export default function GuideProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette, isDark } = useAppTheme();
  const [guide, setGuide] = useState<any>(null);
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

  const loadGuide = useCallback(async () => {
    if (!id) return;
    try {
      const data = await guideService.getById(id);
      setGuide(data);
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
      const favStr = await AsyncStorage.getItem(FAVORITES_GUIDES_KEY);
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
      void loadGuide();
      void checkFavorite();
    });
  }, [id, loadGuide, checkFavorite]);

  const toggleFavorite = async () => {
    if (!id) return;
    try {
      const favStr = await AsyncStorage.getItem(FAVORITES_GUIDES_KEY);
      let favs: string[] = favStr ? JSON.parse(favStr) : [];
      if (isFavorite) {
        favs = favs.filter((favId) => favId !== id);
        setIsFavorite(false);
        Alert.alert('Removed', 'Removed guide from your saved favorites.');
      } else {
        favs.push(id);
        setIsFavorite(true);
        Alert.alert('Saved!', 'Guide saved to your favorites.');
      }
      await AsyncStorage.setItem(FAVORITES_GUIDES_KEY, JSON.stringify(favs));
    } catch (err) {
      console.error(err);
    }
  };

  const renderFooter = () => {
    if (loading || !guide) return null;
    const footerInner = (
      <View className="flex-row items-center justify-between gap-4 px-screen-x py-3.5">
        <View>
          <View className="flex-row items-baseline gap-1">
            <Text
              style={[
                typography.title2,
                typography.numericLarge,
                { color: palette.primaryRole },
              ]}
            >
              ${guide.hourlyRate || 25}
            </Text>
            <Text className="text-caption text-muted-foreground">/hr</Text>
          </View>
          <Text className="text-caption text-subtle">Standard Hourly Rate</Text>
        </View>

        <View className="flex-1 max-w-[200px]">
          <Button
            variant="primary"
            size="lg"
            onPress={() => router.push(`/(tourist)/booking/create?guideId=${id}`)}
          >
            Book This Guide
          </Button>
        </View>
      </View>
    );

    if (Platform.OS === 'ios') {
      return (
        <BlurView
          intensity={55}
          tint={isDark ? 'dark' : 'light'}
          style={{
            backgroundColor: palette.glassBg,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          {footerInner}
        </BlurView>
      );
    }

    return (
      <View
        style={{
          backgroundColor: palette.glassSolid,
          borderTopWidth: 1,
          borderTopColor: palette.border,
        }}
      >
        {footerInner}
      </View>
    );
  };

  const fullName = guide?.userId?.fullName || 'Local Guide';

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          title={fullName}
          scrollY={scrollY}
          transparentInitially={Boolean(guide)}
          leftSlot={
            <PressableScale
              onPress={() => router.back()}
              haptic="light"
              accessibilityLabel="Go back"
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: palette.surfaceRaised,
                borderWidth: 1,
                borderColor: palette.border,
              }}
            >
              <ArrowLeft size={20} color={palette.foreground} strokeWidth={2} />
            </PressableScale>
          }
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
      footer={renderFooter()}
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonCard height={190} />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : loadError || !guide ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load guide profile"
            description="Unable to load guide information right now."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadGuide();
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
                void loadGuide();
              }}
              tintColor={palette.primaryRole}
              colors={[palette.primaryRole]}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: spacing.screenX,
            paddingTop: spacing.md,
            paddingBottom: spacing.xl,
            gap: spacing.cardGap,
          }}
        >
          {/* Guide Hero Profile Card */}
          <AnimatedEntry index={0}>
            <LinearGradient
              colors={palette.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: radius.xl,
                padding: spacing.lg,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: withAlpha(palette.onHero, 0.16),
              }}
            >
              <View
                className="mb-3 h-20 w-20 items-center justify-center rounded-full"
                style={{
                  backgroundColor: palette.onHero,
                }}
              >
                <Text style={[typography.display, { color: palette.primary[800] }]}>
                  {fullName[0]}
                </Text>
              </View>
              <Text style={[typography.title1, { color: palette.onHero, textAlign: 'center' }]}>
                {fullName}
              </Text>
              <View className="mt-2 flex-row items-center gap-2">
                <View className="flex-row items-center gap-1">
                  <Star
                    size={15}
                    color={palette.accent[400]}
                    fill={palette.accent[400]}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      typography.headline,
                      typography.numeric,
                      { color: palette.onHero },
                    ]}
                  >
                    {guide.ratingAvg?.toFixed(1) || '4.9'}
                  </Text>
                </View>
                <Text style={{ color: withAlpha(palette.onHero, 0.85) }}>·</Text>
                <Text
                  style={[
                    typography.callout,
                    typography.numeric,
                    { color: withAlpha(palette.onHero, 0.92) },
                  ]}
                >
                  {guide.totalTours || 48} tours led
                </Text>
              </View>
            </LinearGradient>
          </AnimatedEntry>

          {/* Bio Card */}
          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="gap-2">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                About Your Guide
              </Text>
              <Text style={[typography.body, { color: palette.mutedForeground }]}>
                {guide.bio ||
                  'Passionate local guide eager to share authentic cultural stories and hidden gems.'}
              </Text>
            </Card>
          </AnimatedEntry>

          {/* Languages & Service Areas */}
          <AnimatedEntry index={2}>
            <Card variant="raised" padding="lg" className="gap-4">
              <View className="gap-2.5">
                <Text style={[typography.headline, { color: palette.foreground }]}>
                  Spoken Languages
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {guide.languages?.map((l: string) => (
                    <Badge key={l} label={l} tone="primary" icon={Languages} size="md" />
                  ))}
                </View>
              </View>

              <View className="gap-2.5">
                <Text style={[typography.headline, { color: palette.foreground }]}>
                  Service Areas
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {guide.areas?.map((a: string) => (
                    <Badge key={a} label={a} tone="neutral" icon={MapPin} size="md" />
                  ))}
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          {/* Transparent Pricing */}
          <AnimatedEntry index={3}>
            <Card variant="raised" padding="lg">
              <Text className="mb-3" style={[typography.headline, { color: palette.foreground }]}>
                Transparent Pricing
              </Text>
              <View className="flex-row gap-3">
                <View
                  className="flex-1 items-center rounded-lg p-3.5"
                  style={{
                    backgroundColor: palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border,
                  }}
                >
                  <Text
                    style={[
                      typography.title1,
                      typography.numericLarge,
                      { color: palette.primaryRole },
                    ]}
                  >
                    ${guide.hourlyRate || 25}
                  </Text>
                  <Text className="mt-1 text-caption text-muted-foreground">per hour</Text>
                </View>
                <View
                  className="flex-1 items-center rounded-lg p-3.5"
                  style={{
                    backgroundColor: palette.surface,
                    borderWidth: 1,
                    borderColor: palette.border,
                  }}
                >
                  <Text
                    style={[
                      typography.title1,
                      typography.numericLarge,
                      { color: palette.primaryRole },
                    ]}
                  >
                    ${guide.dailyRate || 150}
                  </Text>
                  <Text className="mt-1 text-caption text-muted-foreground">
                    per full day (8 hrs)
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>
        </Animated.ScrollView>
      )}
    </Screen>
  );
}
