import { Redirect, Tabs, usePathname } from 'expo-router';
import { CalendarCheck, Clock, LayoutDashboard, User, Wallet } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { hrefForRole } from '../../lib/roleRoutes';
import { useAppTheme } from '../../lib/theme';
import { GlassTabBar } from '../../components/ui';

const HIDDEN_TAB = { tabBarItemStyle: { display: 'none' as const } };
// Detail / chat / withdraw screens own a footer CTA or input: hide the floating tab bar there.
const HIDDEN_FULL = { ...HIDDEN_TAB, tabBarStyle: { display: 'none' as const } };

export default function GuideLayout() {
  const { t } = useLanguage();
  const { palette } = useAppTheme();
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  // Both route groups share URLs (/, /profile, /chat/…): never show one role's screens to the other role.
  if (isLoading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== 'GUIDE') return <Redirect href={hrefForRole('TOURIST', pathname) as any} />;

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

      {/* Hide sub-screens from the tab bar. Not `href: null`: since expo-router 58 that
          marks the route `hidden`, which blocks navigating to it. GlassTabBar skips
          routes whose tabBarItemStyle has display: 'none'. */}
      <Tabs.Screen name="bookings/[id]" options={HIDDEN_FULL} />
      <Tabs.Screen name="chat/[bookingId]" options={HIDDEN_FULL} />
      <Tabs.Screen name="withdraw" options={HIDDEN_FULL} />
      {/* Unapproved guides only see the application screen, without the tab bar. */}
      <Tabs.Screen name="pending" options={{ ...HIDDEN_TAB, tabBarStyle: { display: 'none' } }} />
    </Tabs>
  );
}
