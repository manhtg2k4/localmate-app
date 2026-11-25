import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar } from 'react-native-calendars';
import { Calendar as CalendarIcon, Clock, FileText, User as UserIcon } from 'lucide-react-native';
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

export default function CreateBookingScreen() {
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
      const base = guide.dailyRate;
      const fee = parseFloat((base * 0.15).toFixed(2));
      return { base, fee, total: base + fee, hours: 8 };
    }
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const hours = (eh * 60 + em - sh * 60 - sm) / 60;
    const base = guide.hourlyRate * hours;
    const fee = parseFloat((base * 0.15).toFixed(2));
    return {
      base: parseFloat(base.toFixed(2)),
      fee,
      total: parseFloat((base + fee).toFixed(2)),
      hours,
    };
  };

  const handleBook = async () => {
    if (!selectedDate) {
      Alert.alert('Error', 'Please select a date');
      return;
    }
    const pricing = calculateTotal();
    if (pricing.hours < 2 && bookingType === 'HOURLY') {
      Alert.alert('Error', 'Minimum booking is 2 hours');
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
      Alert.alert('Error', err.response?.data?.message || 'Booking failed');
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
      header={<GlassHeader onBack={() => router.back()} title="Book Your Guide" />}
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
            {selectedDate ? `Proceed to Payment · $${pricing.total}` : 'Select a Date to Continue'}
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
                    ${guide.hourlyRate}/hr · ${guide.dailyRate}/day
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>
        ) : null}

        {/* Booking Type */}
        <AnimatedEntry index={1}>
          <Card variant="raised" padding="md" className="gap-3">
            <Text style={[typography.headline, { color: palette.foreground }]}>Booking Type</Text>
            <View className="flex-row gap-3">
              {[
                { value: 'HOURLY' as const, label: 'By Hour', sub: 'Flexible hours', icon: Clock },
                {
                  value: 'DAILY' as const,
                  label: 'Full Day',
                  sub: '8 hours tour',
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
                    <Text className="text-caption text-muted-foreground">{opt.sub}</Text>
                  </PressableScale>
                );
              })}
            </View>
          </Card>
        </AnimatedEntry>

        {/* Date Picker */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="md" className="gap-2">
            <Text style={[typography.headline, { color: palette.foreground }]}>Select Date</Text>
            <Calendar
              key={isDark ? 'dark-cal' : 'light-cal'}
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
              <Text style={[typography.headline, { color: palette.foreground }]}>Time Window</Text>
              <View className="flex-row items-center gap-3">
                <View className="flex-1">
                  <Input
                    label="Start"
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="09:00"
                    leftIcon={Clock}
                  />
                </View>
                <Text className="mt-5 text-callout text-muted-foreground">to</Text>
                <View className="flex-1">
                  <Input
                    label="End"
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
              label="Special Requests (optional)"
              value={specialRequests}
              onChangeText={setSpecialRequests}
              placeholder="Food allergies, preferred spots, pickup notes..."
              multiline
              numberOfLines={3}
              leftIcon={FileText}
            />
          </Card>
        </AnimatedEntry>

        {/* Price Summary */}
        <AnimatedEntry index={5}>
          <Card variant="raised" padding="lg" className="gap-2.5">
            <Text style={[typography.headline, { color: palette.foreground }]}>Price Summary</Text>
            <View className="flex-row justify-between py-1">
              <Text className="text-callout text-muted-foreground">Base price</Text>
              <Text
                style={[
                  typography.callout,
                  typography.numeric,
                  { color: palette.foreground },
                ]}
              >
                ${pricing.base}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-callout text-muted-foreground">Platform fee (15%)</Text>
              <Text
                style={[
                  typography.callout,
                  typography.numeric,
                  { color: palette.foreground },
                ]}
              >
                ${pricing.fee}
              </Text>
            </View>
            <Divider className="my-1" />
            <View className="flex-row items-center justify-between pt-1">
              <Text style={[typography.headline, { color: palette.foreground }]}>Total</Text>
              <Text
                style={[
                  typography.title1,
                  typography.numericLarge,
                  { color: palette.primaryRole },
                ]}
              >
                ${pricing.total}
              </Text>
            </View>
          </Card>
        </AnimatedEntry>
      </View>
    </Screen>
  );
}
