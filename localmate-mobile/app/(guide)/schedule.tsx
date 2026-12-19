import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { CalendarCheck, Clock, Save } from 'lucide-react-native';
import { guideService } from '../../services/guide.service';
import { useLanguage } from '../../contexts/LanguageContext';
import { radius, typography, useAppTheme } from '../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  GlassHeader,
  Screen,
  SkeletonCard,
} from '../../components/ui';

type SlotStatus = 'available' | 'booked' | 'blocked';
interface Slot {
  startTime: string;
  endTime: string;
  status: SlotStatus;
  bookingId?: string;
}

// Standard tour blocks a guide can open for booking on any day.
const BLOCKS: { startTime: string; endTime: string }[] = [
  { startTime: '08:00', endTime: '10:00' },
  { startTime: '10:00', endTime: '12:00' },
  { startTime: '13:00', endTime: '15:00' },
  { startTime: '15:00', endTime: '17:00' },
  { startTime: '18:00', endTime: '20:00' },
];

const toKey = (d: Date) => d.toISOString().slice(0, 10);
const todayKey = () => {
  const now = new Date();
  return toKey(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
};

export default function ScheduleScreen() {
  const { language, t } = useLanguage();
  const vi = language !== 'en';
  const { palette, isDark } = useAppTheme();

  const [guideId, setGuideId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => ({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  }));
  const [schedule, setSchedule] = useState<Record<string, Slot[]>>({});
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [draft, setDraft] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadMonth = useCallback(async (id: string, m: number, y: number) => {
    const rows = await guideService.getSchedule(id, m, y);
    const map: Record<string, Slot[]> = {};
    (rows || []).forEach((r: any) => {
      // Merge any records that fall on the same day, keeping one slot per start time.
      const key = toKey(new Date(r.date));
      const merged = [...(map[key] || []), ...(r.slots || [])];
      map[key] = merged
        .filter((s, i) => merged.findIndex((x) => x.startTime === s.startTime) === i)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    setSchedule((prev) => ({ ...prev, ...map }));
  }, []);

  useEffect(() => {
    let active = true;
    guideService
      .getMyProfile()
      .then(async (profile) => {
        if (!active || !profile?._id) return;
        setGuideId(profile._id);
        await loadMonth(profile._id, month.month, month.year);
      })
      .catch((err) => console.error(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // first load only; month changes are handled in onMonthChange
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Editing copy of the selected day's slots.
  useEffect(() => {
    setDraft(schedule[selectedDate] ? [...schedule[selectedDate]] : []);
  }, [selectedDate, schedule]);

  const slotFor = (b: { startTime: string }) => draft.find((s) => s.startTime === b.startTime);

  // Standard blocks plus any custom slot already saved for the day.
  const blocks = useMemo(
    () =>
      [...BLOCKS, ...draft.filter((s) => !BLOCKS.some((b) => b.startTime === s.startTime))].sort((a, b) =>
        a.startTime.localeCompare(b.startTime),
      ),
    [draft],
  );

  const toggle = (b: { startTime: string; endTime: string }) => {
    const current = slotFor(b);
    if (current?.status === 'booked') return; // a booked slot belongs to a tour
    setDraft((prev) =>
      current
        ? prev.filter((s) => s.startTime !== b.startTime)
        : [...prev, { ...b, status: 'available' as const }].sort((x, y) =>
            x.startTime.localeCompare(y.startTime),
          ),
    );
  };

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(schedule[selectedDate] || []),
    [draft, schedule, selectedDate],
  );

  const save = async () => {
    setSaving(true);
    try {
      await guideService.updateSchedule({ date: selectedDate, slots: draft });
      setSchedule((prev) => ({ ...prev, [selectedDate]: draft }));
      Alert.alert(t('guideAccount_saved'), t('guideAccount_scheduleUpdated'));
    } catch (e: any) {
      Alert.alert(t('common_error'), e?.response?.data?.message || e.message);
    } finally {
      setSaving(false);
    }
  };

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    Object.entries(schedule).forEach(([day, slots]) => {
      if (!slots.length) return;
      const hasBooked = slots.some((s) => s.status === 'booked');
      marks[day] = { marked: true, dotColor: hasBooked ? palette.accentRole : palette.primaryRole };
    });
    marks[selectedDate] = {
      ...(marks[selectedDate] || {}),
      selected: true,
      selectedColor: palette.primaryRole,
      selectedTextColor: palette.primaryForeground,
    };
    return marks;
  }, [schedule, selectedDate, palette]);

  const openCount = draft.filter((s) => s.status === 'available').length;
  const bookedCount = draft.filter((s) => s.status === 'booked').length;

  return (
    <Screen
      scroll
      hasTabBar
      header={
        <GlassHeader
          title={t('guideAccount_scheduleTitle')}
          subtitle={t('guideAccount_scheduleSubtitle')}
        />
      }
    >
      <View className="px-screen-x pt-2 pb-6 gap-4">
        {loading ? (
          <SkeletonCard height={360} />
        ) : (
          <>
            <AnimatedEntry index={0}>
              <Card variant="raised" padding="sm">
                <Calendar
                  key={isDark ? 'dark-cal' : 'light-cal'}
                  current={selectedDate}
                  minDate={todayKey()}
                  onDayPress={(day) => setSelectedDate(day.dateString)}
                  onMonthChange={(m) => {
                    setMonth({ month: m.month, year: m.year });
                    if (guideId) void loadMonth(guideId, m.month, m.year).catch(() => {});
                  }}
                  markedDates={markedDates}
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

            <AnimatedEntry index={1}>
              <Card variant="raised" padding="md" className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(vi ? 'vi-VN' : 'en-US', {
                      weekday: 'long',
                      day: '2-digit',
                      month: '2-digit',
                    })}
                  </Text>
                  <View className="flex-row gap-1.5">
                    <Badge label={t('guideAccount_slotsOpen', { count: openCount })} tone="primary" size="sm" />
                    {bookedCount ? (
                      <Badge label={t('guideAccount_slotsBooked', { count: bookedCount })} tone="accent" size="sm" />
                    ) : null}
                  </View>
                </View>

                <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                  {t('guideAccount_scheduleHint')}
                </Text>

                <View className="flex-row flex-wrap gap-2">
                  {blocks.map((b) => {
                    const s = slotFor(b);
                    const booked = s?.status === 'booked';
                    return (
                      <Badge
                        key={b.startTime}
                        label={`${b.startTime} – ${b.endTime}`}
                        icon={booked ? CalendarCheck : Clock}
                        tone={booked ? 'accent' : 'primary'}
                        size="md"
                        selected={Boolean(s) && !booked}
                        onPress={booked ? undefined : () => toggle(b)}
                      />
                    );
                  })}
                </View>

                <Button leftIcon={Save} loading={saving} disabled={!dirty} onPress={() => void save()}>
                  {t('guideAccount_saveDay')}
                </Button>
              </Card>
            </AnimatedEntry>
          </>
        )}
      </View>
    </Screen>
  );
}
