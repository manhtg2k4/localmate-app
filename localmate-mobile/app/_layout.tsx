import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../global.css';
import '../lib/nativewind-interop';
import '../lib/webAlert';
import { View } from 'react-native';
import { rem } from 'nativewind';
import { Stack } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AuthProvider } from '../contexts/AuthContext';
import { SocketProvider } from '../contexts/SocketContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import { LanguageProvider } from '../contexts/LanguageContext';
import { darkTheme, theme } from '../constants/theme';
import { darkPalette, lightPalette, useAppTheme } from '../lib/theme';
import { StripeProvider } from '@stripe/stripe-react-native';

// Match standard Tailwind 16px rem scale across NativeWind spacing/sizing tokens.
rem.set(16);

function RootProviders() {
  const { isDark } = useAppTheme();

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: isDark ? darkPalette.background : lightPalette.background,
        }}
      />
    );
  }

  return (
    <BottomSheetModalProvider>
      <StripeProvider publishableKey="pk_test_xxxxxxxx">
        <LanguageProvider>
          <AuthProvider>
            <SocketProvider>
              <NotificationProvider>
                <PaperProvider theme={isDark ? darkTheme : theme}>
                  <StatusBar style={isDark ? 'light' : 'dark'} />
                  <Stack screenOptions={{ headerShown: false }} />
                </PaperProvider>
              </NotificationProvider>
            </SocketProvider>
          </AuthProvider>
        </LanguageProvider>
      </StripeProvider>
    </BottomSheetModalProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootProviders />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
