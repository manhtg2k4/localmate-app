import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useStripe } from '@stripe/stripe-react-native';
import { ShieldCheck } from 'lucide-react-native';
import { paymentService } from '../../../services/payment.service';
import { bookingService } from '../../../services/booking.service';
import { typography, useAppTheme, withAlpha } from '../../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  GlassHeader,
  IconTile,
  Screen,
  SkeletonCard,
  SkeletonListItem,
} from '../../../components/ui';

export default function PaymentScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { palette, isDark } = useAppTheme();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [paying, setPaying] = useState(false);
  const [clientSecret, setClientSecret] = useState<string>('');

  const loadBookingAndSetup = useCallback(async () => {
    if (!bookingId) return;
    try {
      const [bookingData, checkoutData] = await Promise.all([
        bookingService.getById(bookingId),
        paymentService.createCheckout(bookingId),
      ]);
      setBooking(bookingData);
      setClientSecret(checkoutData?.clientSecret || '');
      setLoadError(false);

      if (checkoutData?.clientSecret && !checkoutData.clientSecret.startsWith('mock_')) {
        await initPaymentSheet({
          merchantDisplayName: 'LocalMate',
          paymentIntentClientSecret: checkoutData.clientSecret,
          defaultBillingDetails: { name: bookingData.touristId?.fullName || '' },
          appearance: { colors: { primary: palette.primaryRole } },
        });
      }
    } catch (err: any) {
      console.warn('Payment setup note:', err.message);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [bookingId, initPaymentSheet, palette.primaryRole]);

  useEffect(() => {
    if (bookingId) {
      Promise.resolve().then(() => void loadBookingAndSetup());
    }
  }, [bookingId, loadBookingAndSetup]);

  const processDirectConfirmation = async () => {
    try {
      await paymentService.confirmPayment(bookingId, clientSecret);
      Alert.alert(
        'Payment Successful',
        'Your booking is confirmed! Payment is safely held in escrow until tour completion.',
        [
          {
            text: 'View Tour Details',
            onPress: () => router.replace('/(tourist)/history' as any),
          },
        ],
      );
    } catch (e: any) {
      Alert.alert('Payment Error', e.message || 'Confirmation failed');
    } finally {
      setPaying(false);
    }
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      if (clientSecret && !clientSecret.startsWith('mock_')) {
        const { error } = await presentPaymentSheet();
        if (error) {
          if (error.code !== 'Canceled') {
            Alert.alert(
              'Stripe Notice',
              `${error.message}. Would you like to proceed with Demo Escrow Payment?`,
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Demo Pay', onPress: processDirectConfirmation },
              ],
            );
          }
          setPaying(false);
          return;
        }
      }

      await processDirectConfirmation();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Payment could not be processed');
      setPaying(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => router.back()} title="Checkout & Escrow" />}
      footer={
        !loading && booking ? (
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
              leftIcon={ShieldCheck}
              loading={paying}
              disabled={paying}
              onPress={handlePay}
            >
              {`Pay $${booking.totalAmount?.toFixed(2)} & Confirm Tour`}
            </Button>
          </View>
        ) : undefined
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonCard height={220} />
          <SkeletonListItem />
        </View>
      ) : loadError && !booking ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not initialize checkout"
            description="Please verify your booking and try again."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadBookingAndSetup();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 pb-6 gap-4">
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="lg" className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text style={[typography.headline, { color: palette.foreground }]}>
                  Booking Summary
                </Text>
                <Badge
                  label={`#${booking?._id?.slice(-6).toUpperCase() || 'BOOKING'}`}
                  tone="primary"
                  size="sm"
                />
              </View>

              <Divider />

              <View className="gap-2.5">
                {[
                  { label: 'Guide', value: booking?.guideId?.userId?.fullName || 'Local Guide' },
                  { label: 'Destination', value: booking?.locationId?.name || 'Custom Tour' },
                  {
                    label: 'Date',
                    value: booking?.bookingDate
                      ? new Date(booking.bookingDate).toLocaleDateString()
                      : '',
                  },
                  {
                    label: 'Time Window',
                    value: `${booking?.startTime || ''} - ${booking?.endTime || ''}`,
                  },
                ].map((row) => (
                  <View key={row.label} className="flex-row items-center justify-between gap-4">
                    <Text className="text-callout text-muted-foreground">{row.label}</Text>
                    <Text
                      className="text-callout font-semibold text-foreground"
                      style={typography.numeric}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>

              <Divider />

              <View className="gap-2">
                <View className="flex-row justify-between">
                  <Text className="text-callout text-muted-foreground">Guide Fee</Text>
                  <Text
                    style={[
                      typography.callout,
                      typography.numeric,
                      { color: palette.foreground },
                    ]}
                  >
                    ${booking?.basePrice?.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-callout text-muted-foreground">
                    Platform Service Fee (15%)
                  </Text>
                  <Text
                    style={[
                      typography.callout,
                      typography.numeric,
                      { color: palette.foreground },
                    ]}
                  >
                    ${booking?.platformFee?.toFixed(2)}
                  </Text>
                </View>
                <View className="mt-1 flex-row items-center justify-between pt-2">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    Total Escrow Payment
                  </Text>
                  <Text
                    style={[
                      typography.title1,
                      typography.numericLarge,
                      { color: palette.primaryRole },
                    ]}
                  >
                    ${booking?.totalAmount?.toFixed(2)}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={1}>
            <Card
              variant="flat"
              padding="lg"
              style={{
                backgroundColor: withAlpha(palette.success, isDark ? 0.14 : 0.08),
                borderColor: withAlpha(palette.success, 0.25),
              }}
            >
              <View className="flex-row items-start gap-3">
                <IconTile icon={ShieldCheck} tone="success" size="md" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}>
                    Buyer Protection & Escrow Guarantee
                  </Text>
                  <Text className="mt-1 text-caption leading-5 text-muted-foreground">
                    Your funds are held securely in LocalMate Escrow and will only be released to
                    your Guide 48 hours after the tour is completed. Free cancellation is supported
                    up to 24h in advance.
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>
        </View>
      )}
    </Screen>
  );
}
