import { Tabs } from 'expo-router';
import { CalendarCheck, Clock, LayoutDashboard, User, Wallet } from 'lucide-react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppTheme } from '../../lib/theme';
import { GlassTabBar } from '../../components/ui';

export default function GuideLayout() {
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
          title: t('navDashboard'),
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings/index"
        options={{
          title: t('navBookings'),
          tabBarIcon: ({ color, size }) => (
            <CalendarCheck size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: t('navSchedule'),
          tabBarIcon: ({ color, size }) => (
            <Clock size={size || 21} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: t('navWallet'),
          tabBarIcon: ({ color, size }) => (
            <Wallet size={size || 21} color={color} strokeWidth={1.9} />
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
      <Tabs.Screen name="bookings/[id]" options={{ href: null }} />
      <Tabs.Screen name="chat/[bookingId]" options={{ href: null }} />
      <Tabs.Screen name="withdraw" options={{ href: null }} />
      <Tabs.Screen name="pending" options={{ href: null }} />
    </Tabs>
  );
}
