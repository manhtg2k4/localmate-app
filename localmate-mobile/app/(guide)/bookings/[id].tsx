import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CheckCircle2, Globe, MessageSquare, User as UserIcon } from 'lucide-react-native';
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

export default function GuideBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { palette } = useAppTheme();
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

  const handleConfirm = async () => {
    setActing(true);
    try {
      await bookingService.confirm(id);
      Alert.alert('Confirmed!', 'Tour request accepted.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed');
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
      setRejectError('Please provide a reason.');
      return;
    }
    setActing(true);
    try {
      await bookingService.reject(id, rejectReason.trim());
      rejectSheetRef.current?.dismiss();
      Alert.alert('Rejected', 'Tour request rejected.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed');
    } finally {
      setActing(false);
    }
  };

  const handleMarkCompleted = async () => {
    setActing(true);
    try {
      await bookingService.complete(id);
      Alert.alert('Trip Completed!', 'Earnings credited to your wallet.');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed');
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
              Reject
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
              Accept Request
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
            Contact Traveler
          </Button>
          <Button
            variant="secondary"
            size="md"
            leftIcon={CheckCircle2}
            loading={acting}
            disabled={acting}
            onPress={handleMarkCompleted}
          >
            Mark Completed
          </Button>
        </View>
      );
    }

    return null;
  };

  const tone = STATUS_TONE[booking?.status] || 'neutral';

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
          title="Order Detail"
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
          <SkeletonCard height={150} />
        </View>
      ) : loadError || !booking ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load order"
            description="Unable to load tour details right now."
            actionLabel="Retry"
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
                Traveler Details
              </Text>
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {booking.touristId?.fullName || 'John Smith'}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Globe size={13} color={palette.subtle} strokeWidth={1.9} />
                    <Text className="text-caption text-muted-foreground">
                      {booking.touristId?.nationality || 'International Traveler'}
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
                Trip Information
              </Text>
              <Divider />
              {[
                { label: 'Date', value: new Date(booking.bookingDate).toLocaleDateString() },
                { label: 'Schedule', value: `${booking.startTime} - ${booking.endTime}` },
                { label: 'Duration', value: `${booking.totalHours} hours` },
                {
                  label: 'Meeting Location',
                  value: booking.locationId?.name || 'Hồ Hoàn Kiếm, Hà Nội',
                },
              ].map((item) => (
                <View key={item.label} className="flex-row items-center justify-between gap-4 py-1">
                  <Text className="text-callout text-muted-foreground">{item.label}</Text>
                  <Text
                    className="text-callout font-semibold text-foreground"
                    style={typography.numeric}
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
                Earnings Breakdown
              </Text>
              <Divider />
              <View className="flex-row justify-between py-1">
                <Text className="text-callout text-muted-foreground">Traveler Paid</Text>
                <Text
                  style={[
                    typography.callout,
                    typography.numeric,
                    { color: palette.foreground },
                  ]}
                >
                  ${booking.totalAmount}
                </Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-callout text-muted-foreground">Platform Fee (15%)</Text>
                <Text
                  style={[
                    typography.callout,
                    typography.numeric,
                    { color: palette.danger },
                  ]}
                >
                  -${booking.platformFee || (booking.totalAmount * 0.15).toFixed(2)}
                </Text>
              </View>
              <Divider />
              <View className="flex-row items-center justify-between pt-1">
                <Text style={[typography.headline, { color: palette.foreground }]}>
                  Net Earnings
                </Text>
                <Text
                  style={[
                    typography.title1,
                    typography.numericLarge,
                    { color: palette.primaryRole },
                  ]}
                >
                  ${booking.basePrice || (booking.totalAmount * 0.85).toFixed(2)}
                </Text>
              </View>
            </Card>
          </AnimatedEntry>
        </View>
      )}

      {/* Reject Reason Bottom Sheet */}
      <AppBottomSheet
        ref={rejectSheetRef}
        title="Reject Tour Request"
        subtitle="Provide a brief reason for the traveler."
        snapPoints={['44%']}
      >
        <View className="gap-4 pt-2">
          <Input
            label="Reason"
            value={rejectReason}
            onChangeText={(val) => {
              setRejectReason(val);
              if (rejectError) setRejectError('');
            }}
            placeholder="Schedule conflict, unavailable..."
            error={rejectError || undefined}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                variant="secondary"
                size="md"
                onPress={() => rejectSheetRef.current?.dismiss()}
              >
                Cancel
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
                Confirm Reject
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
