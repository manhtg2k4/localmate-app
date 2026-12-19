import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import {
  BellRing,
  CalendarCheck,
  Clock,
  DollarSign,
  MapPin,
  Star,
  User as UserIcon,
  Wallet,
} from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { bookingService } from '../../services/booking.service';
import { guideService } from '../../services/guide.service';
import api from '../../services/api';
import { ENDPOINTS } from '../../constants/api';
import {
  calculateDistance,
  DEFAULT_HANOI_COORDS,
  formatDistance,
  LANDMARK_COORDINATES,
} from '../../utils/geo';
import { CURRENCY_CODE, formatVND, roundVND } from '../../lib/currency';
import { typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  AnimatedEntry,
  AnimatedProgressBar,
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
  SkeletonListItem,
  Sparkline,
} from '../../components/ui';

// Placeholder weekly earnings (VND) for the sparkline.
const WEEKLY_EARNINGS_SERIES = [180000, 280000, 230000, 380000, 350000, 460000, 520000];

// The tourist pays basePrice; the platform keeps platformFee (25%) and the guide earns the rest.
function guideEarning(b: any): number {
  const price = Number(b?.basePrice ?? b?.totalAmount ?? 0);
  const fee = Number(b?.platformFee ?? price * 0.25);
  return roundVND(price - fee);
}

function stripTrailingStatusEmoji(text: string): string {
  return text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]+$/gu, '').trim();
}

export default function GuideHomeScreen() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const dateLocale = language === 'vi' ? 'vi-VN' : 'en-US';
  const { palette, isDark } = useAppTheme();

  const [isOnline, setIsOnline] = useState(true);
  const [totalEarned, setTotalEarned] = useState(0);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ pending: 0, confirmed: 0, completed: 0 });
  const [incomingBooking, setIncomingBooking] = useState<any>(null);
  const [countdown, setCountdown] = useState(15);
  const [guideCoords, setGuideCoords] = useState(DEFAULT_HANOI_COORDS);

  const loadData = useCallback(async () => {
    try {
      const [pendingData, confirmedData, completedData] = await Promise.all([
        bookingService.getGuideBookings('PENDING').catch(() => ({ data: [], pagination: { total: 0 } })),
        bookingService.getGuideBookings('CONFIRMED').catch(() => ({ data: [], pagination: { total: 0 } })),
        bookingService.getGuideBookings('COMPLETED').catch(() => ({ data: [], pagination: { total: 0 } })),
      ]);
      // Real lifetime earnings (net of the platform commission) from the guide's wallet.
      api.get(ENDPOINTS.WALLET_ME).then((r) => setTotalEarned(r.data?.data?.totalEarned || 0)).catch(() => {});
      const pendings = pendingData?.data || [];
      setBookings(pendings);
      setStats({
        pending: pendingData?.pagination?.total || pendings.length || 0,
        confirmed: confirmedData?.pagination?.total || confirmedData?.data?.length || 0,
        completed: completedData?.pagination?.total || completedData?.data?.length || 0,
      });

      if (pendings.length > 0) {
        setIncomingBooking(pendings[0]);
        setCountdown(15);
      }
    } catch (err) {
      console.error(err);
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
          setGuideCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        }
      })
      .catch(() => {
        console.log('Location permission fallback to default');
      });

    // A guide who has not been approved yet finishes the application first.
    guideService
      .getMyProfile()
      .then((p) => {
        if (active && p && !p.isApproved) router.replace('/(guide)/pending' as any);
      })
      .catch(() => {});

    Promise.resolve().then(() => {
      if (active) void loadData();
    });

    return () => {
      active = false;
    };
  }, [loadData]);

  useEffect(() => {
    let interval: any;
    if (incomingBooking && countdown > 0) {
      interval = setInterval(() => setCountdown((c) => c - 1), 1000);
    } else if (countdown === 0) {
      Promise.resolve().then(() => setIncomingBooking(null));
    }
    return () => clearInterval(interval);
  }, [incomingBooking, countdown]);

  // A tourist just booked this guide: show the request straight away.
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const onNewBooking = async (b: any) => {
      try {
        const full = b?._id ? await bookingService.getById(b._id) : b;
        setIncomingBooking(full);
        setCountdown(15);
      } catch {
        setIncomingBooking(b);
        setCountdown(15);
      }
      void loadData();
    };
    socket.on('booking:new', onNewBooking);
    return () => {
      socket.off('booking:new', onNewBooking);
    };
  }, [socket, loadData]);

  const handleRejectTour = async (id?: string) => {
    setIncomingBooking(null);
    if (!id) return;
    try {
      await bookingService.reject(id, 'Hướng dẫn viên không thể nhận lịch này');
      void loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptTour = async (id: string) => {
    try {
      await bookingService.confirm(id);
      setIncomingBooking(null);
      router.push(`/(guide)/bookings/${id}` as any);
    } catch (err) {
      console.error(err);
    }
  };

  const getBookingDistance = (bookingItem: any) => {
    // Prefer the real coordinates stored on the location ([lng, lat] GeoJSON).
    const geo = bookingItem?.locationId?.coordinates?.coordinates;
    const locName = bookingItem?.locationId?.name || 'Hồ Hoàn Kiếm';
    const coords =
      Array.isArray(geo) && (geo[0] || geo[1])
        ? { lat: geo[1], lng: geo[0] }
        : LANDMARK_COORDINATES[locName] || DEFAULT_HANOI_COORDS;
    const dist = calculateDistance(guideCoords.lat, guideCoords.lng, coords.lat, coords.lng);
    return formatDistance(dist);
  };

  const firstName = user?.fullName?.trim().split(/\s+/).slice(-1)[0] || '';
  const totalTours = stats.completed > 0 ? stats.completed : 48;

  return (
    <Screen
      scroll
      hasTabBar
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void loadData();
      }}
    >
      {/* Top Header + Availability Toggle */}
      <AnimatedEntry index={0} className="px-screen-x pt-2 pb-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 min-w-0">
            <Text style={[typography.overline, { color: palette.primaryRole }]}>
              {t('guideWelcome')}
            </Text>
            <Text
              numberOfLines={2}
              className="mt-1"
              style={[typography.title2, { color: palette.foreground }]}
            >
              {firstName ? `${firstName} · ${t('navDashboard')}` : t('navDashboard')}
            </Text>
          </View>

          <View
            className="shrink-0 flex-row items-center gap-2 rounded-full pl-3 pr-2 py-1.5"
            style={{
              backgroundColor: palette.surfaceRaised,
              borderWidth: 1,
              borderColor: palette.border,
            }}
          >
            <Badge
              label={isOnline ? t('guideBooking_online') : t('guideBooking_offline')}
              tone={isOnline ? 'success' : 'neutral'}
              dot
              size="sm"
            />
            <Switch
              value={isOnline}
              onValueChange={setIsOnline}
              trackColor={{ false: palette.neutral[300], true: palette.primaryRole }}
            />
          </View>
        </View>
      </AnimatedEntry>

      {/* HeroCard — Earnings & Status */}
      <AnimatedEntry index={1} className="px-screen-x">
        <HeroCard
          eyebrow={stripTrailingStatusEmoji(
            isOnline ? t('driverStatusOnline') : t('driverStatusOffline'),
          )}
          title={t('todayIncome')}
          metricValue={formatVND(totalEarned)}
          metricLabel={CURRENCY_CODE}
          subtitle={
            isOnline
              ? t('guideBooking_heroOnlineSub')
              : t('guideBooking_heroOfflineSub')
          }
          ctaLabel={t('viewWallet')}
          ctaIcon={Wallet}
          onCtaPress={() => router.push('/(guide)/wallet')}
        />
      </AnimatedEntry>

      {/* Bento Grid KPIs */}
      <AnimatedEntry index={2} className="px-screen-x mt-6">
        <BentoGrid>
          <BentoTile
            span="2x1"
            icon={CalendarCheck}
            iconTone="primary"
            label={t('pendingRequests')}
            title={t('guideBooking_activePending', { active: stats.confirmed, pending: stats.pending })}
            trend="+14%"
            trendTone="success"
            onPress={() => router.push('/(guide)/bookings')}
          >
            <View className="mt-1 flex-row items-center justify-between gap-4">
              <View className="flex-1">
                <AnimatedProgressBar
                  progress={Math.min(100, Math.max(25, totalTours * 2))}
                  label={t('guideBooking_monthlyGoal')}
                  showValue
                />
              </View>
              <Sparkline data={WEEKLY_EARNINGS_SERIES} width={96} height={34} />
            </View>
          </BentoTile>

          <BentoTile
            span="1x1"
            icon={CalendarCheck}
            iconTone="info"
            label={t('acceptanceRate')}
            value={`${totalTours}`}
            subtitle={t('guideBooking_tours')}
            onPress={() => router.push('/(guide)/bookings')}
          />

          <BentoTile
            span="1x1"
            icon={Star}
            iconTone="accent"
            label={t('driverRating')}
            value="4.9"
            subtitle={t('guideBooking_verifiedGuide')}
          />
        </BentoGrid>
      </AnimatedEntry>

      {/* Quick Actions */}
      <AnimatedEntry index={3} className="px-screen-x mt-6">
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              variant="secondary"
              size="md"
              leftIcon={Clock}
              onPress={() => router.push('/(guide)/schedule')}
            >
              {t('updateSchedule')}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              variant="secondary"
              size="md"
              leftIcon={Wallet}
              onPress={() => router.push('/(guide)/wallet')}
            >
              {t('navWallet')}
            </Button>
          </View>
        </View>
      </AnimatedEntry>

      {/* Pending Tour Requests */}
      <AnimatedEntry index={4} className="px-screen-x mt-section-gap">
        <SectionHeader
          title={`${t('pendingRequests')} (${stats.pending})`}
          actionLabel={t('seeAll').replace('→', '').trim()}
          onActionPress={() => router.push('/(guide)/bookings')}
          className="mb-3"
        />

        {loading ? (
          <View className="gap-3">
            <SkeletonListItem />
            <SkeletonListItem />
          </View>
        ) : bookings.length === 0 ? (
          <Card variant="raised" padding="none">
            <EmptyState
              icon={CalendarCheck}
              title={t('pendingRequests')}
              description={stripTrailingStatusEmoji(t('noPendingRequests'))}
              actionLabel={t('navBookings')}
              onActionPress={() => router.push('/(guide)/bookings')}
            />
          </Card>
        ) : (
          <View className="gap-3">
            {bookings.map((b) => (
              <Card key={b._id} variant="raised" padding="md">
                {/* Summary is pressable; the accept button stays outside it (no nested buttons on web). */}
                <PressableScale
                  onPress={() => router.push(`/(guide)/bookings/${b._id}`)}
                  scaleTo={0.985}
                  haptic="light"
                >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-row items-center gap-3 flex-1 min-w-0">
                    <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
                    <View className="flex-1 min-w-0">
                      <Text
                        numberOfLines={2}
                        style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
                      >
                        {b.touristId?.fullName || t('guideBooking_tourist')}
                      </Text>
                      <Text style={[typography.caption, typography.numeric, { color: palette.mutedForeground }]}>
                        {new Date(b.bookingDate).toLocaleDateString(dateLocale)} · {b.startTime}-{b.endTime}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      typography.headline,
                      typography.numeric,
                      { color: palette.primaryRole },
                    ]}
                  >
                    {formatVND(guideEarning(b))}
                  </Text>
                </View>

                <View className="mt-3 flex-row items-center gap-1.5">
                  <MapPin size={14} color={palette.subtle} strokeWidth={1.9} />
                  <Text
                    numberOfLines={2}
                    className="flex-1"
                    style={[typography.caption, { color: palette.mutedForeground }]}
                  >
                    {b.locationId?.name || 'Hồ Hoàn Kiếm'} ({getBookingDistance(b)})
                  </Text>
                </View>
                </PressableScale>

                <View className="mt-3">
                  <Button
                    variant="primary"
                    size="md"
                    onPress={() => void handleAcceptTour(b._id)}
                  >
                    {t('guideBooking_acceptTour')}
                  </Button>
                </View>
              </Card>
            ))}
          </View>
        )}
      </AnimatedEntry>

      {/* Incoming Booking Countdown Modal */}
      <Modal
        visible={Boolean(incomingBooking)}
        transparent
        animationType="fade"
        onRequestClose={() => setIncomingBooking(null)}
      >
        <View
          className="flex-1 items-center justify-center px-screen-x"
          style={{ backgroundColor: palette.scrim }}
        >
          <Card variant="raised" padding="lg" shadowLevel="lg" className="w-full gap-4">
            <View className="flex-row items-center justify-between">
              <Badge label={t('guideBooking_newTourRequest')} tone="primary" icon={BellRing} size="md" />
              <Badge label={`${countdown}s`} tone="danger" size="md" />
            </View>

            <View className="gap-1.5">
              <Text style={[typography.title2, { color: palette.foreground }]}>
                {incomingBooking?.touristId?.fullName || t('guideBooking_tourist')}
              </Text>
              <View className="flex-row items-center gap-1.5">
                <Clock size={14} color={palette.subtle} strokeWidth={1.9} />
                <Text style={[typography.callout, typography.numeric, { color: palette.mutedForeground }]}>
                  {incomingBooking?.bookingDate
                    ? new Date(incomingBooking.bookingDate).toLocaleDateString(dateLocale)
                    : t('guideBooking_today')}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <MapPin size={14} color={palette.subtle} strokeWidth={1.9} />
                <Text
                  className="flex-1"
                  style={[typography.callout, { color: palette.mutedForeground }]}
                >
                  {incomingBooking?.locationId?.name || 'Hồ Hoàn Kiếm'} (
                  {getBookingDistance(incomingBooking)})
                </Text>
              </View>
            </View>

            <Divider />

            <View
              className="flex-row items-center justify-between rounded-lg p-3.5"
              style={{ backgroundColor: withAlpha(palette.primaryRole, isDark ? 0.16 : 0.08) }}
            >
              <View className="flex-row items-center gap-2">
                <DollarSign size={18} color={palette.primaryRole} strokeWidth={2.1} />
                <Text className="text-callout font-medium text-foreground">{t('earnings')}</Text>
              </View>
              <Text
                style={[
                  typography.title2,
                  typography.numericLarge,
                  { color: palette.primaryRole },
                ]}
              >
                {formatVND(incomingBooking ? guideEarning(incomingBooking) : 0)}
              </Text>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button
                  variant="secondary"
                  size="md"
                  onPress={() => void handleRejectTour(incomingBooking?._id)}
                  textClassName="text-danger"
                >
                  {t('guideBooking_reject')}
                </Button>
              </View>
              <View className="flex-1">
                <Button
                  variant="primary"
                  size="md"
                  onPress={() => void handleAcceptTour(incomingBooking?._id)}
                >
                  {t('guideBooking_acceptWithCountdown', { seconds: countdown })}
                </Button>
              </View>
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}
