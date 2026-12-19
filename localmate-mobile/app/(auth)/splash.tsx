import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Compass } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { motion, radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { useLanguage } from '../../contexts/LanguageContext';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export default function SplashScreen() {
  const { palette } = useAppTheme();
  const { t } = useLanguage();
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.88);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  useEffect(() => {
    opacity.set(withTiming(1, { duration: reduceMotion ? motion.duration.fast : 650 }));
    if (!reduceMotion) {
      scale.set(withSpring(1, motion.spring.layout));
    }

    const timer = setTimeout(() => {
      router.replace('/(auth)/onboarding');
    }, 2500);

    return () => clearTimeout(timer);
  }, [opacity, reduceMotion, scale]);

  return (
    <LinearGradient
      colors={palette.heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
    >
      <StatusBar style="light" />
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: '18%', width: 320, height: 320 }}
      >
        <Svg width={320} height={320} viewBox="0 0 320 320">
          <Defs>
            <RadialGradient id="splashGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.primary[300]} stopOpacity="0.34" />
              <Stop offset="65%" stopColor={palette.primary[400]} stopOpacity="0.1" />
              <Stop offset="100%" stopColor={palette.primary[500]} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={160} cy={160} r={160} fill="url(#splashGlow)" />
        </Svg>
      </View>

      <Animated.View style={[{ alignItems: 'center', paddingHorizontal: 24 }, animStyle]}>
        <View
          className="mb-5 h-24 w-24 items-center justify-center"
          style={{
            borderRadius: radius.xl,
            backgroundColor: withAlpha(palette.onHero, 0.16),
            borderWidth: 1,
            borderColor: withAlpha(palette.onHero, 0.28),
          }}
        >
          <Compass size={44} color={palette.onHero} strokeWidth={1.85} />
        </View>
        <Text
          style={[
            typography.display,
            { color: palette.onHero, letterSpacing: 0.4, textAlign: 'center' },
          ]}
        >
          LocalMate
        </Text>
        <Text
          style={[
            typography.callout,
            { color: withAlpha(palette.onHero, 0.82), marginTop: 8, textAlign: 'center' },
          ]}
        >
          {t('authProfile_splashTagline')}
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}
