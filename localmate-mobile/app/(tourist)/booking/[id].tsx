import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Mail, MessageSquare, Star, User as UserIcon } from 'lucide-react-native';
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

const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  COMPLETED: 'info',
  CANCELLED: 'neutral',
};

export default function TouristBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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

  const handleOpenCancel = () => {
    setCancelReason('');
    setCancelError('');
    cancelSheetRef.current?.present();
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      setCancelError('Please provide a reason for cancellation.');
      return;
    }
    setActing(true);
    try {
      await bookingService.cancel(id!, cancelReason.trim());
      cancelSheetRef.current?.dismiss();
      Alert.alert('Cancelled', 'Booking has been cancelled.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to cancel');
    } finally {
      setActing(false);
    }
  };

  const guide = booking?.guideId?.userId;
  const tone = STATUS_TONE[booking?.status] || 'neutral';

  const renderFooter = () => {
    if (!booking) return null;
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
            Chat with Guide
          </Button>
          <Button
            variant="secondary"
            size="md"
            loading={acting}
            disabled={acting}
            onPress={handleOpenCancel}
            textClassName="text-danger"
          >
            Cancel Booking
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
            Write Review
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
          onBack={() => router.back()}
          title="Booking Detail"
          rightSlot={
            booking ? <Badge label={booking.status} tone={tone} dot size="md" /> : undefined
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
            title="Could not load booking"
            description="Unable to fetch booking details right now."
            actionLabel="Retry"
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
                Guide Information
              </Text>
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {guide?.fullName || 'Local Guide'}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Mail size={13} color={palette.subtle} strokeWidth={1.9} />
                    <Text className="text-caption text-muted-foreground">
                      {guide?.email || 'N/A'}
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
                Tour Schedule & Location
              </Text>
              <Divider />
              {[
                { label: 'Date', value: new Date(booking.bookingDate).toLocaleDateString() },
                { label: 'Time', value: `${booking.startTime} - ${booking.endTime}` },
                { label: 'Duration', value: `${booking.totalHours} Hours` },
                { label: 'Meeting Location', value: booking.locationId?.name || 'TBD' },
              ].map((row) => (
                <View key={row.label} className="flex-row items-center justify-between gap-4 py-1">
                  <Text className="text-callout text-muted-foreground">{row.label}</Text>
                  <Text
                    className="text-callout font-semibold text-foreground"
                    style={typography.numeric}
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
                Payment Details
              </Text>
              <Divider />
              <View className="flex-row items-center justify-between py-1">
                <Text className="text-callout text-muted-foreground">Total Paid</Text>
                <Text
                  style={[
                    typography.title2,
                    typography.numericLarge,
                    { color: palette.primaryRole },
                  ]}
                >
                  ${booking.totalAmount}
                </Text>
              </View>
              <View className="flex-row items-center justify-between py-1">
                <Text className="text-callout text-muted-foreground">Payment Status</Text>
                <Badge label={booking.paymentStatus || 'PAID'} tone="success" size="sm" />
              </View>
            </Card>
          </AnimatedEntry>
        </View>
      )}

      {/* Cancel Reason Bottom Sheet (Cross-platform replacement for iOS-only Alert.prompt) */}
      <AppBottomSheet
        ref={cancelSheetRef}
        title="Cancel Booking"
        subtitle="Please provide a brief reason for cancelling this tour."
        snapPoints={['44%']}
      >
        <View className="gap-4 pt-2">
          <Input
            label="Reason for cancellation"
            value={cancelReason}
            onChangeText={(val) => {
              setCancelReason(val);
              if (cancelError) setCancelError('');
            }}
            placeholder="Schedule change, travel delay..."
            error={cancelError || undefined}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                variant="secondary"
                size="md"
                onPress={() => cancelSheetRef.current?.dismiss()}
              >
                Keep Booking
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
                Confirm Cancel
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
