import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../lib/theme';

export default function Index() {
  const { user, isLoading } = useAuth();
  const { palette } = useAppTheme();

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/(auth)/splash');
      else if (user.role === 'TOURIST') router.replace('/(tourist)');
      else if (user.role === 'GUIDE') router.replace('/(guide)');
    }
  }, [user, isLoading]);

  return (
    <View
      className="flex-1 items-center justify-center bg-background"
      style={{ backgroundColor: palette.background }}
    >
      <ActivityIndicator size="large" color={palette.primaryRole} />
    </View>
  );
}
