import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Calendar as CalendarIcon, Clock, FileText, User as UserIcon } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { formatVND, roundVND } from '../../../lib/currency';
import { guideService } from '../../../services/guide.service';
import { bookingService } from '../../../services/booking.service';
import { radius, typography, useAppTheme, withAlpha } from '../../../lib/theme';
import {
  AnimatedEntry,
  Button,
  Card,
  Divider,
  GlassHeader,
  IconTile,
  Input,
  PressableScale,
  Screen,
} from '../../../components/ui';
import { goBack } from '../../../lib/navigation';

// The platform commission is INCLUDED in the listed price (the tourist pays the tour price, nothing extra).
const PLATFORM_FEE_RATE = 0.25;

LocaleConfig.locales.vi = {
  monthNames: ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'],
  monthNamesShort: ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'],
  dayNames: ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'],
  dayNamesShort: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  today: 'Hôm nay',
};

export default function CreateBookingScreen() {
  const { t, language } = useLanguage();
  LocaleConfig.defaultLocale = language === 'vi' ? 'vi' : '';
  const { guideId } = useLocalSearchParams<{ guideId: string }>();
  const { palette, isDark } = useAppTheme();
  const [guide, setGuide] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [bookingType, setBookingType] = useState<'HOURLY' | 'DAILY'>('HOURLY');
  const [specialRequests, setSpecialRequests] = useState('');
  const [loading, setLoading] = useState(false);

  const loadGuide = useCallback(async () => {
    if (!guideId) return;
    try {
      const data = await guideService.getById(guideId);
      setGuide(data);
    } catch (err) {
      console.error(err);
    }
  }, [guideId]);

  useEffect(() => {
    Promise.resolve().then(() => void loadGuide());
  }, [loadGuide]);

  const calculateTotal = () => {
    if (!guide) return { base: 0, fee: 0, total: 0, hours: 0 };
    if (bookingType === 'DAILY') {
      const base = roundVND(guide.dailyRate);
      const fee = roundVND(base * PLATFORM_FEE_RATE);
      return { base, fee, total: base, hours: 8 };
    }
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const hours = (eh * 60 + em - sh * 60 - sm) / 60;
    const base = roundVND(guide.hourlyRate * hours);
    const fee = roundVND(base * PLATFORM_FEE_RATE);
    return { base, fee, total: base, hours };
  };

  const handleBook = async () => {
    if (!selectedDate) {
      Alert.alert(t('common_error'), t('touristBooking_errSelectDate'));
      return;
    }
    const pricing = calculateTotal();
    if (!(pricing.hours >= 2) && bookingType === 'HOURLY') {
      Alert.alert(t('common_error'), t('touristBooking_errMinHours'));
      return;
    }
    setLoading(true);
    try {
      const booking = await bookingService.create({
        guideId,
        bookingDate: selectedDate,
        startTime,
        endTime,
        type: bookingType,
        specialRequests,
      });
      router.replace(`/(tourist)/booking/payment?bookingId=${booking._id}`);
    } catch (err: any) {
      Alert.alert(
        t('common_error'),
        err.response?.data?.message || t('touristBooking_errBookingFailed'),
      );
    } finally {
      setLoading(false);
    }
  };

  const pricing = calculateTotal();
  const today = new Date().toISOString().split('T')[0];

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(tourist)')} title={t('touristBooking_createTitle')} />}
      footer={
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
            loading={loading}
            disabled={loading || !selectedDate}
            onPress={handleBook}
          >
            {selectedDate
              ? t('touristBooking_proceedToPayment', { amount: formatVND(pricing.total) })
              : t('touristBooking_selectDateToContinue')}
          </Button>
        </View>
      }
    >
      <View className="px-screen-x pt-4 pb-6 gap-4">
        {guide ? (
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="md">
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {guide.userId?.fullName}
                  </Text>
                  <Text
                    className="mt-0.5 text-caption text-muted-foreground"
                    style={typography.numeric}
                  >
                    {t('touristBooking_rates', {
                      hourly: formatVND(guide.hourlyRate),
                      daily: formatVND(guide.dailyRate),
                    })}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>
        ) : null}

        {/* Booking Type */}
        <AnimatedEntry index={1}>
          <Card variant="raised" padding="md" className="gap-3">
            <Text style={[typography.headline, { color: palette.foreground }]}>{t('touristBooking_bookingType')}</Text>
            <View className="flex-row gap-3">
              {[
                { value: 'HOURLY' as const, label: t('touristBooking_byHour'),
                  sub: t('touristBooking_byHourSub'),
                  icon: Clock,
                },
                {
                  value: 'DAILY' as const,
                  label: t('touristBooking_fullDay'),
                  sub: t('touristBooking_fullDaySub'),
                  icon: CalendarIcon,
                },
              ].map((opt) => {
                const selected = bookingType === opt.value;
                return (
                  <PressableScale
                    key={opt.value}
                    onPress={() => setBookingType(opt.value)}
                    haptic="selection"
                    className="flex-1 rounded-lg p-3"
                    style={{
                      backgroundColor: selected
                        ? withAlpha(palette.primaryRole, isDark ? 0.18 : 0.1)
                        : palette.surface,
                      borderWidth: selected ? 1.5 : 1,
                      borderColor: selected ? palette.primaryRole : palette.border,
                    }}
                  >
                    <IconTile
                      icon={opt.icon}
                      tone={selected ? 'primary' : 'neutral'}
                      size="sm"
                      className="mb-2"
                    />
                    <Text
                      style={[
                        typography.callout,
                        {
                          fontFamily: typography.headline.fontFamily,
                          color: selected ? palette.primaryRole : palette.foreground,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                      {opt.sub}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </Card>
        </AnimatedEntry>

        {/* Date Picker */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="md" className="gap-2">
            <Text style={[typography.headline, { color: palette.foreground }]}>{t('touristBooking_selectDate')}</Text>
            <Calendar
              key={`${isDark ? 'dark' : 'light'}-cal-${language}`}
              onDayPress={(day) => setSelectedDate(day.dateString)}
              markedDates={
                selectedDate
                  ? {
                      [selectedDate]: {
                        selected: true,
                        selectedColor: palette.primaryRole,
                        selectedTextColor: palette.primaryForeground,
                      },
                    }
                  : {}
              }
              minDate={today}
              theme={{
                backgroundColor: palette.surfaceRaised,
                calendarBackground: palette.surfaceRaised,
                textSectionTitleColor: palette.mutedForeground,
                selectedDayBackgroundColor: palette.primaryRole,
                selectedDayTextColor: palette.primaryForeground,
                todayTextColor: palette.primaryRole,
                dayTextColor: palette.foreground,
                textDisabledColor: palette.subtle,
                monthTextColor: palette.foreground,
                arrowColor: palette.primaryRole,
              }}
              style={{ borderRadius: radius.md }}
            />
          </Card>
        </AnimatedEntry>

        {/* Time Inputs */}
        {bookingType === 'HOURLY' ? (
          <AnimatedEntry index={3}>
            <Card variant="raised" padding="md" className="gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>{t('touristBooking_timeWindow')}</Text>
              <View className="flex-row items-center gap-3">
                <View className="flex-1">
                  <Input
                    label={t('touristBooking_start')}
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="09:00"
                    leftIcon={Clock}
                  />
                </View>
                <Text className="mt-5" style={[typography.callout, { color: palette.mutedForeground }]}>
                  {t('touristBooking_to')}
                </Text>
                <View className="flex-1">
                  <Input
                    label={t('touristBooking_end')}
                    value={endTime}
                    onChangeText={setEndTime}
                    placeholder="12:00"
                    leftIcon={Clock}
                  />
                </View>
              </View>
            </Card>
          </AnimatedEntry>
        ) : null}

        {/* Special Requests */}
        <AnimatedEntry index={4}>
          <Card variant="raised" padding="md">
            <Input
              label={t('touristBooking_specialRequests')}
              value={specialRequests}
              onChangeText={setSpecialRequests}
              placeholder={t('touristBooking_specialRequestsPlaceholder')}
              multiline
              numberOfLines={3}
              leftIcon={FileText}
            />
          </Card>
        </AnimatedEntry>

        {/* Price Summary */}
        <AnimatedEntry index={5}>
          <Card variant="raised" padding="lg" className="gap-2.5">
            <Text style={[typography.headline, { color: palette.foreground }]}>{t('touristBooking_priceSummary')}</Text>
            <View className="flex-row justify-between py-1">
              <Text style={[typography.callout, { color: palette.mutedForeground }]}>{t('touristBooking_tourPrice')}</Text>
              <Text
                style={[
                  typography.callout,
                  typography.numeric,
                  { color: palette.foreground },
                ]}
              >
                {formatVND(pricing.base)}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text style={[typography.callout, { color: palette.mutedForeground }]}>
                {t('touristBooking_platformFeeIncluded', {
                  percent: Math.round(PLATFORM_FEE_RATE * 100),
                })}
              </Text>
              <Text
                style={[
                  typography.callout,
                  typography.numeric,
                  { color: palette.foreground },
                ]}
              >
                {formatVND(pricing.fee)}
              </Text>
            </View>
            <Divider className="my-1" />
            <View className="flex-row items-center justify-between pt-1">
              <Text style={[typography.headline, { color: palette.foreground }]}>{t('touristBooking_total')}</Text>
              <Text
                style={[
                  typography.title1,
                  typography.numericLarge,
                  { color: palette.primaryRole },
                ]}
              >
                {formatVND(pricing.total)}
              </Text>
            </View>
          </Card>
        </AnimatedEntry>
      </View>
    </Screen>
  );
}
