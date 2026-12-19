import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useStripe } from '@stripe/stripe-react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatVND } from '../../../lib/currency';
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
import { goBack } from '../../../lib/navigation';

export default function PaymentScreen() {
  const { t, language } = useLanguage();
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
        t('touristBooking_paymentSuccessTitle'),
        t('touristBooking_paymentSuccessMsg'),
        [
          {
            text: t('touristBooking_viewTourDetails'),
            onPress: () => router.replace('/(tourist)/history' as any),
          },
        ],
      );
    } catch (e: any) {
      Alert.alert(
        t('touristBooking_paymentError'),
        e.message || t('touristBooking_errConfirmFailed'),
      );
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
              t('touristBooking_stripeNotice'),
              t('touristBooking_stripeNoticeMsg', { message: error.message }),
              [
                { text: t('touristBooking_cancel'), style: 'cancel' },
                { text: t('touristBooking_demoPay'), onPress: processDirectConfirmation },
              ],
            );
          }
          setPaying(false);
          return;
        }
      }

      await processDirectConfirmation();
    } catch (err: any) {
      Alert.alert(t('common_error'), err.message || t('touristBooking_errPaymentFailed'));
      setPaying(false);
    }
  };

  return (
    <Screen
      scroll
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(tourist)')} title={t('touristBooking_checkoutTitle')} />}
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
              {t('touristBooking_payConfirm', { amount: formatVND(booking.totalAmount) })}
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
            title={t('touristBooking_checkoutErrorTitle')}
            description={t('touristBooking_checkoutErrorDesc')}
            actionLabel={t('common_retry')}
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
                  {t('touristBooking_bookingSummary')}
                </Text>
                <Badge
                  label={`#${booking?._id?.slice(-6).toUpperCase() || t('touristBooking_bookingFallback')}`}
                  tone="primary"
                  size="sm"
                />
              </View>

              <Divider />

              <View className="gap-2.5">
                {[
                  {
                    label: t('touristBooking_guide'),
                    value: booking?.guideId?.userId?.fullName || t('touristBooking_localGuide'),
                  },
                  {
                    label: t('touristBooking_destination'),
                    value: booking?.locationId?.name || t('touristBooking_customTour'),
                  },
                  {
                    label: t('touristBooking_date'),
                    value: booking?.bookingDate
                      ? new Date(booking.bookingDate).toLocaleDateString(
                          language === 'vi' ? 'vi-VN' : 'en-US',
                        )
                      : '',
                  },
                  {
                    label: t('touristBooking_timeWindow'),
                    value: `${booking?.startTime || ''} - ${booking?.endTime || ''}`,
                  },
                ].map((row) => (
                  <View key={row.label} className="flex-row items-start justify-between gap-4">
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
              </View>

              <Divider />

              <View className="gap-2">
                <View className="flex-row justify-between gap-4">
                  <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                    {t('touristBooking_tourPrice')}
                  </Text>
                  <Text
                    style={[
                      typography.callout,
                      typography.numeric,
                      { color: palette.foreground },
                    ]}
                  >
                    {formatVND(booking?.basePrice)}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                    {t('touristBooking_platformFeeIncluded', {
                      percent: booking?.basePrice
                        ? Math.round((booking.platformFee / booking.basePrice) * 100)
                        : 25,
                    })}
                  </Text>
                  <Text
                    style={[
                      typography.callout,
                      typography.numeric,
                      { color: palette.foreground },
                    ]}
                  >
                    {formatVND(booking?.platformFee)}
                  </Text>
                </View>
                <View className="mt-1 flex-row items-center justify-between pt-2">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {t('touristBooking_totalEscrow')}
                  </Text>
                  <Text
                    style={[
                      typography.title1,
                      typography.numericLarge,
                      { color: palette.primaryRole },
                    ]}
                  >
                    {formatVND(booking?.totalAmount)}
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
                    {t('touristBooking_buyerProtectionTitle')}
                  </Text>
                  <Text
                    className="mt-1"
                    style={[typography.caption, { lineHeight: 20, color: palette.mutedForeground }]}
                  >
                    {t('touristBooking_buyerProtectionDesc')}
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
