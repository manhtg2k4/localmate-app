import { Redirect, Tabs, usePathname } from 'expo-router';
import { Calendar, Compass, Heart, User } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { hrefForRole } from '../../lib/roleRoutes';
import { useAppTheme } from '../../lib/theme';
import { GlassTabBar } from '../../components/ui';

const HIDDEN_TAB = { tabBarItemStyle: { display: 'none' as const } };
// Detail / checkout screens own a footer CTA or input: hide the floating tab bar there so it never covers them.
const HIDDEN_FULL = { ...HIDDEN_TAB, tabBarStyle: { display: 'none' as const } };

export default function TouristLayout() {
  const { t } = useLanguage();
  const { palette } = useAppTheme();
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  // Both route groups share URLs (/, /profile, /chat/…): never show one role's screens to the other role.
  if (isLoading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== 'TOURIST') return <Redirect href={hrefForRole('GUIDE', pathname) as any} />;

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

      {/* Hide sub-screens from the tab bar. Not `href: null`: since expo-router 58 that
          marks the route `hidden`, which blocks navigating to it. GlassTabBar skips
          routes whose tabBarItemStyle has display: 'none'. */}
      <Tabs.Screen name="matching" options={HIDDEN_FULL} />
      <Tabs.Screen name="ai-recommend" options={HIDDEN_FULL} />
      <Tabs.Screen name="ai-places" options={HIDDEN_TAB} />
      <Tabs.Screen name="locations" options={HIDDEN_TAB} />
      <Tabs.Screen name="location/[id]" options={HIDDEN_TAB} />
      <Tabs.Screen name="guides/index" options={HIDDEN_TAB} />
      <Tabs.Screen name="guides/[id]" options={HIDDEN_FULL} />
      <Tabs.Screen name="booking/create" options={HIDDEN_FULL} />
      <Tabs.Screen name="booking/payment" options={HIDDEN_FULL} />
      <Tabs.Screen name="booking/confirm" options={HIDDEN_FULL} />
      <Tabs.Screen name="booking/[id]" options={HIDDEN_FULL} />
      <Tabs.Screen name="review/[id]" options={HIDDEN_FULL} />
      <Tabs.Screen name="chat/[bookingId]" options={HIDDEN_FULL} />
    </Tabs>
  );
}
