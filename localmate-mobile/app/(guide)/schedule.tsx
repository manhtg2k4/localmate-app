import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { CalendarClock } from 'lucide-react-native';
import {
  AnimatedEntry,
  Card,
  EmptyState,
  GlassHeader,
  Screen,
  SkeletonCard,
} from '../../components/ui';

export default function ScheduleScreen() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Screen
      hasTabBar
      header={<GlassHeader title="My Schedule" />}
    >
      <View className="flex-1 justify-center px-screen-x">
        {loading ? (
          <SkeletonCard height={220} />
        ) : (
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="none">
              <EmptyState
                icon={CalendarClock}
                title="Schedule management coming soon"
                description="Manage your weekly availability, blocked dates, and preferred tour time slots here."
                actionLabel="View Bookings"
                onActionPress={() => router.push('/(guide)/bookings')}
              />
            </Card>
          </AnimatedEntry>
        )}
      </View>
    </Screen>
  );
}
