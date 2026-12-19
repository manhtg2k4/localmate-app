import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CheckCircle2, Globe, MessageSquare, User as UserIcon } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bookingService } from '../../../services/booking.service';
import { formatVND, roundVND } from '../../../lib/currency';
import { typography, useAppTheme } from '../../../lib/theme';
import {
  AnimatedEntry,
  AppBottomSheet,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  GlassHeader,
  IconTile,
  Input,
  Screen,
  SkeletonCard,
  SkeletonListItem,
  type BadgeTone,
} from '../../../components/ui';
import { useBookingUpdates } from '../../../contexts/SocketContext';
import { goBack } from '../../../lib/navigation';

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

export default function GuideBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette } = useAppTheme();
  const { t, language } = useLanguage();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [acting, setActing] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const rejectSheetRef = useRef<BottomSheetModal>(null);

  const loadBooking = useCallback(async () => {
    if (!id) return;
    try {
      const data = await bookingService.getById(id);
      setBooking(data);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      Promise.resolve().then(() => void loadBooking());
    }
  }, [id, loadBooking]);

  // Live: refresh when the other party confirms / rejects / cancels / completes (or a new request arrives).
  useBookingUpdates(() => void loadBooking());

  const handleConfirm = async () => {
    setActing(true);
    try {
      await bookingService.confirm(id);
      Alert.alert(t('guideBooking_confirmedTitle'), t('guideBooking_confirmedMsg'), [
        { text: t('common_ok'), onPress: () => goBack('/(guide)/bookings') },
      ]);
    } catch (err: any) {
      Alert.alert(t('common_error'), err.response?.data?.message || t('guideBooking_failed'));
    } finally {
      setActing(false);
    }
  };

  const handleOpenReject = () => {
    setRejectReason('');
    setRejectError('');
    rejectSheetRef.current?.present();
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      setRejectError(t('guideBooking_reasonRequired'));
      return;
    }
    setActing(true);
    try {
      await bookingService.reject(id, rejectReason.trim());
      rejectSheetRef.current?.dismiss();
      Alert.alert(t('guideBooking_rejectedTitle'), t('guideBooking_rejectedMsg'), [
        { text: t('common_ok'), onPress: () => goBack('/(guide)/bookings') },
      ]);
    } catch (err: any) {
      Alert.alert(t('common_error'), err.response?.data?.message || t('guideBooking_failed'));
    } finally {
      setActing(false);
    }
  };

  const handleMarkCompleted = async () => {
    setActing(true);
    try {
      await bookingService.complete(id);
      Alert.alert(t('guideBooking_completedTitle'), t('guideBooking_completedMsg'));
      goBack('/(guide)/bookings');
    } catch (err: any) {
      Alert.alert(t('common_error'), err.response?.data?.message || t('guideBooking_failed'));
    } finally {
      setActing(false);
    }
  };

  const renderFooter = () => {
    if (!booking) return null;
    if (booking.status === 'PENDING') {
      return (
        <View
          className="flex-row gap-3 px-screen-x py-3.5"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          <View className="flex-1">
            <Button
              variant="secondary"
              size="lg"
              loading={acting}
              disabled={acting}
              onPress={handleOpenReject}
              textClassName="text-danger"
            >
              {t('guideBooking_reject')}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              variant="primary"
              size="lg"
              loading={acting}
              disabled={acting}
              onPress={handleConfirm}
            >
              {t('guideBooking_acceptRequest')}
            </Button>
          </View>
        </View>
      );
    }

    if (booking.status === 'CONFIRMED') {
      return (
        <View
          className="px-screen-x py-3.5 gap-2.5"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          <Button
            variant="primary"
            size="lg"
            leftIcon={MessageSquare}
            onPress={() => router.push(`/(guide)/chat/${id}`)}
          >
            {t('guideBooking_contactTraveler')}
          </Button>
          <Button
            variant="secondary"
            size="md"
            leftIcon={CheckCircle2}
            loading={acting}
            disabled={acting}
            onPress={handleMarkCompleted}
          >
            {t('guideBooking_markCompleted')}
          </Button>
        </View>
      );
    }

    return null;
  };

  const tone = STATUS_TONE[booking?.status] || 'neutral';
  // The tourist pays basePrice; the platform keeps platformFee (25%) and the guide earns the rest.
  const tourPrice = Number(booking?.basePrice ?? booking?.totalAmount ?? 0);
  const platformFee = roundVND(Number(booking?.platformFee ?? tourPrice * 0.25));

  return (
    <Screen
      scroll
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void loadBooking();
      }}
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => goBack('/(guide)/bookings')}
          title={t('guideBooking_orderDetail')}
          rightSlot={
            booking ? <Badge label={t(`status_${booking.status}`)} tone={tone} dot size="md" /> : undefined
          }
        />
      }
      footer={renderFooter()}
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonListItem />
          <SkeletonCard height={180} />
          <SkeletonCard height={150} />
        </View>
      ) : loadError || !booking ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title={t('guideBooking_loadOrderFailed')}
            description={t('guideBooking_loadOrderFailedDesc')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadBooking();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 pb-6 gap-4">
          {/* Traveler Details */}
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('guideBooking_travelerDetails')}
              </Text>
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {booking.touristId?.fullName || t('guideBooking_tourist')}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Globe size={13} color={palette.subtle} strokeWidth={1.9} />
                    <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                      {booking.touristId?.nationality || t('guideBooking_internationalTraveler')}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          {/* Trip Information */}
          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('guideBooking_tripInfo')}
              </Text>
              <Divider />
              {[
                {
                  label: t('guideBooking_date'),
                  value: new Date(booking.bookingDate).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US'),
                },
                { label: t('guideBooking_schedule'), value: `${booking.startTime} - ${booking.endTime}` },
                { label: t('guideBooking_duration'), value: `${booking.totalHours} ${t('common_hours')}` },
                {
                  label: t('guideBooking_meetingLocation'),
                  value: booking.locationId?.name || 'Hồ Hoàn Kiếm, Hà Nội',
                },
              ].map((item) => (
                <View key={item.label} className="flex-row items-start justify-between gap-4 py-1">
                  <Text
                    className="shrink-0"
                    style={[typography.callout, { color: palette.mutedForeground }]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    className="flex-1 text-right"
                    style={[
                      typography.callout,
                      typography.numeric,
                      {
                        fontFamily: typography.headline.fontFamily,
                        color: palette.foreground,
                      },
                    ]}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </Card>
          </AnimatedEntry>

          {/* Fare Breakdown */}
          <AnimatedEntry index={2}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('guideBooking_earningsBreakdown')}
              </Text>
              <Divider />
              <View className="flex-row justify-between py-1">
                <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                  {t('guideBooking_tourPrice')}
                </Text>
                <Text
                  style={[
                    typography.callout,
                    typography.numeric,
                    { color: palette.foreground },
                  ]}
                >
                  {formatVND(booking.totalAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                  {t('guideBooking_platformFee')}
                </Text>
                <Text
                  style={[
                    typography.callout,
                    typography.numeric,
                    { color: palette.danger },
                  ]}
                >
                  -{formatVND(platformFee)}
                </Text>
              </View>
              <Divider />
              <View className="flex-row items-center justify-between pt-1">
                <Text style={[typography.headline, { color: palette.foreground }]}>
                  {t('guideBooking_youEarn')}
                </Text>
                <Text
                  style={[
                    typography.title1,
                    typography.numericLarge,
                    { color: palette.primaryRole },
                  ]}
                >
                  {formatVND(roundVND(tourPrice - platformFee))}
                </Text>
              </View>
            </Card>
          </AnimatedEntry>
        </View>
      )}

      {/* Reject Reason Bottom Sheet */}
      <AppBottomSheet
        ref={rejectSheetRef}
        title={t('guideBooking_rejectTitle')}
        subtitle={t('guideBooking_rejectSubtitle')}
        snapPoints={['44%']}
      >
        <View className="gap-4 pt-2">
          <Input
            label={t('guideBooking_reason')}
            value={rejectReason}
            onChangeText={(val) => {
              setRejectReason(val);
              if (rejectError) setRejectError('');
            }}
            placeholder={t('guideBooking_reasonPlaceholder')}
            error={rejectError || undefined}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                variant="secondary"
                size="md"
                onPress={() => rejectSheetRef.current?.dismiss()}
              >
                {t('cancel')}
              </Button>
            </View>
            <View className="flex-1">
              <Button
                variant="destructive"
                size="md"
                loading={acting}
                disabled={acting}
                onPress={handleConfirmReject}
              >
                {t('guideBooking_confirmReject')}
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
