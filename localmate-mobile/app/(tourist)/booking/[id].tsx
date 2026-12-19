import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CreditCard, Mail, MessageSquare, Star, User as UserIcon } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatVND } from '../../../lib/currency';
import { bookingService } from '../../../services/booking.service';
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

export default function TouristBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { palette } = useAppTheme();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [acting, setActing] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const cancelSheetRef = useRef<BottomSheetModal>(null);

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

  const handleOpenCancel = () => {
    setCancelReason('');
    setCancelError('');
    cancelSheetRef.current?.present();
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      setCancelError(t('touristBooking_errReasonRequired'));
      return;
    }
    setActing(true);
    try {
      await bookingService.cancel(id!, cancelReason.trim());
      cancelSheetRef.current?.dismiss();
      Alert.alert(t('status_CANCELLED'), t('touristBooking_cancelledMsg'), [
        { text: t('common_ok'), onPress: () => goBack('/(tourist)/history') },
      ]);
    } catch (err: any) {
      Alert.alert(
        t('common_error'),
        err.response?.data?.message || t('touristBooking_errCancelFailed'),
      );
    } finally {
      setActing(false);
    }
  };

  const guide = booking?.guideId?.userId;
  const tone = STATUS_TONE[booking?.status] || 'neutral';
  const statusLabel = (status: string) => {
    const label = t(`status_${status}`);
    return label === `status_${status}` ? status : label;
  };
  const paymentLabel = booking?.paymentStatus
    ? booking.paymentStatus === 'PAID'
      ? t('touristBooking_paid')
      : statusLabel(booking.paymentStatus)
    : t('touristBooking_paid');
  const dateLocale = language === 'vi' ? 'vi-VN' : 'en-US';

  const renderFooter = () => {
    if (!booking) return null;
    if (booking.status === 'PENDING') {
      // Unpaid: let the tourist resume checkout. Paid: the money is in escrow while the guide decides.
      const unpaid = booking.paymentStatus !== 'HELD';
      return (
        <View
          className="px-screen-x py-3.5 gap-2.5"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          {unpaid ? (
            <Button
              variant="primary"
              size="lg"
              leftIcon={CreditCard}
              onPress={() => router.push(`/(tourist)/booking/payment?bookingId=${booking._id}`)}
            >
              {t('touristBooking_payNow')}
            </Button>
          ) : (
            <Text style={[typography.caption, { color: palette.mutedForeground, textAlign: 'center' }]}>
              {t('touristBooking_heldWaiting')}
            </Text>
          )}
          <Button
            variant="secondary"
            size="md"
            loading={acting}
            disabled={acting}
            onPress={handleOpenCancel}
            textClassName="text-danger"
          >
            {t('touristBooking_cancelBooking')}
          </Button>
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
            onPress={() => router.push(`/(tourist)/chat/${booking._id}`)}
          >
            {t('touristBooking_chatWithGuide')}
          </Button>
          <Button
            variant="secondary"
            size="md"
            loading={acting}
            disabled={acting}
            onPress={handleOpenCancel}
            textClassName="text-danger"
          >
            {t('touristBooking_cancelBooking')}
          </Button>
        </View>
      );
    }

    if (booking.status === 'COMPLETED') {
      return (
        <View
          className="px-screen-x py-3.5"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          <Button
            variant="primary"
            size="lg"
            leftIcon={Star}
            onPress={() => router.push(`/(tourist)/review/${booking._id}`)}
          >
            {t('touristBooking_writeReview')}
          </Button>
        </View>
      );
    }

    return null;
  };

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
          onBack={() => goBack('/(tourist)/history')}
          title={t('touristBooking_detailTitle')}
          rightSlot={
            booking ? <Badge label={statusLabel(booking.status)} tone={tone} dot size="md" /> : undefined
          }
        />
      }
      footer={renderFooter()}
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonListItem />
          <SkeletonCard height={180} />
          <SkeletonCard height={140} />
        </View>
      ) : loadError || !booking ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title={t('touristBooking_loadErrorTitle')}
            description={t('touristBooking_loadErrorDesc')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadBooking();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 pb-6 gap-4">
          {/* Guide Info */}
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('touristBooking_guideInfo')}
              </Text>
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {guide?.fullName || t('touristBooking_localGuide')}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Mail size={13} color={palette.subtle} strokeWidth={1.9} />
                    <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                      {guide?.email || t('touristBooking_notAvailable')}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          {/* Tour Schedule & Location */}
          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('touristBooking_scheduleLocation')}
              </Text>
              <Divider />
              {[
                {
                  label: t('touristBooking_date'),
                  value: new Date(booking.bookingDate).toLocaleDateString(dateLocale),
                },
                { label: t('touristBooking_time'), value: `${booking.startTime} - ${booking.endTime}` },
                {
                  label: t('touristBooking_duration'),
                  value: t('touristBooking_durationValue', { hours: booking.totalHours }),
                },
                {
                  label: t('touristBooking_meetingLocation'),
                  value: booking.locationId?.name || t('touristBooking_tbd'),
                },
              ].map((row) => (
                <View key={row.label} className="flex-row items-start justify-between gap-4 py-1">
                  <Text
                    className="shrink-0"
                    style={[typography.callout, { color: palette.mutedForeground }]}
                  >
                    {row.label}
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
                    {row.value}
                  </Text>
                </View>
              ))}
            </Card>
          </AnimatedEntry>

          {/* Payment Details */}
          <AnimatedEntry index={2}>
            <Card variant="raised" padding="lg" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('touristBooking_paymentDetails')}
              </Text>
              <Divider />
              <View className="flex-row items-center justify-between py-1">
                <Text style={[typography.callout, { color: palette.mutedForeground }]}>{t('touristBooking_totalPaid')}</Text>
                <Text
                  style={[
                    typography.title2,
                    typography.numericLarge,
                    { color: palette.primaryRole },
                  ]}
                >
                  {formatVND(booking.totalAmount)}
                </Text>
              </View>
              <View className="flex-row items-center justify-between py-1">
                <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                  {t('touristBooking_paymentStatus')}
                </Text>
                <Badge label={paymentLabel} tone="success" size="sm" />
              </View>
            </Card>
          </AnimatedEntry>
        </View>
      )}

      {/* Cancel Reason Bottom Sheet (Cross-platform replacement for iOS-only Alert.prompt) */}
      <AppBottomSheet
        ref={cancelSheetRef}
        title={t('touristBooking_cancelBooking')}
        subtitle={t('touristBooking_cancelSheetSubtitle')}
        snapPoints={['44%']}
      >
        <View className="gap-4 pt-2">
          <Input
            label={t('touristBooking_cancelReasonLabel')}
            value={cancelReason}
            onChangeText={(val) => {
              setCancelReason(val);
              if (cancelError) setCancelError('');
            }}
            placeholder={t('touristBooking_cancelReasonPlaceholder')}
            error={cancelError || undefined}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                variant="secondary"
                size="md"
                onPress={() => cancelSheetRef.current?.dismiss()}
              >
                {t('touristBooking_keepBooking')}
              </Button>
            </View>
            <View className="flex-1">
              <Button
                variant="destructive"
                size="md"
                loading={acting}
                disabled={acting}
                onPress={handleConfirmCancel}
              >
                {t('touristBooking_confirmCancel')}
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
