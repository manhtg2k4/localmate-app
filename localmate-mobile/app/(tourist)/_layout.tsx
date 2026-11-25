import { Tabs } from 'expo-router';
import { Calendar, Compass, Heart, User } from 'lucide-react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppTheme } from '../../lib/theme';
import { GlassTabBar } from '../../components/ui';

export default function TouristLayout() {
  const { t } = useLanguage();
  const { palette } = useAppTheme();

  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} activeTintColor={palette.primaryRole} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('navExplore'),
          tabBarIcon: ({ color, size }) => (
            <Compass size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t('navSaved'),
          tabBarIcon: ({ color, size }) => (
            <Heart size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('navBookings'),
          tabBarIcon: ({ color, size }) => (
            <Calendar size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('navProfile'),
          tabBarIcon: ({ color, size }) => (
            <User size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />

      {/* Hide sub-screens from Bottom Tab Bar */}
      <Tabs.Screen name="matching" options={{ href: null }} />
      <Tabs.Screen name="ai-recommend" options={{ href: null }} />
      <Tabs.Screen name="locations" options={{ href: null }} />
      <Tabs.Screen name="location/[id]" options={{ href: null }} />
      <Tabs.Screen name="guides/index" options={{ href: null }} />
      <Tabs.Screen name="guides/[id]" options={{ href: null }} />
      <Tabs.Screen name="booking/create" options={{ href: null }} />
      <Tabs.Screen name="booking/payment" options={{ href: null }} />
      <Tabs.Screen name="booking/confirm" options={{ href: null }} />
      <Tabs.Screen name="booking/[id]" options={{ href: null }} />
      <Tabs.Screen name="review/[id]" options={{ href: null }} />
      <Tabs.Screen name="chat/[bookingId]" options={{ href: null }} />
    </Tabs>
  );
}
