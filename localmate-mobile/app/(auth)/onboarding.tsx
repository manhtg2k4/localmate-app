import React, { useRef, useState } from 'react';
import { Dimensions, FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, CalendarCheck, Compass, Sparkles, type LucideIcon } from 'lucide-react-native';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import { AnimatedEntry, Button, IconTile, PressableScale, Screen, type IconTone } from '../../components/ui';

const { width } = Dimensions.get('window');

interface SlideItem {
  id: string;
  icon: LucideIcon;
  tone: IconTone;
  eyebrow: string;
  title: string;
  description: string;
}

const slides: SlideItem[] = [
  {
    id: '1',
    icon: Sparkles,
    tone: 'accent',
    eyebrow: 'SMART CONCIERGE',
    title: 'AI-Powered Recommendations',
    description:
      'Tell us what you love and our AI will suggest the perfect Vietnamese destinations just for you.',
  },
  {
    id: '2',
    icon: Compass,
    tone: 'primary',
    eyebrow: 'VERIFIED LOCALS',
    title: 'Find Local Guides',
    description:
      'Connect with verified local guides who know the hidden gems and best experiences.',
  },
  {
    id: '3',
    icon: CalendarCheck,
    tone: 'info',
    eyebrow: 'FLEXIBLE BOOKING',
    title: 'Book Flexibly',
    description:
      'Hire a guide by hour or day — transparent rates, escrow protection, and instant messaging.',
  },
];

export default function OnboardingScreen() {
  const { palette, isDark } = useAppTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<SlideItem>>(null);

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      setCurrentIndex((prev) => prev + 1);
    } else {
      router.replace('/(auth)/login');
    }
  };

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      {/* Subtle Ambient Header Glow */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(palette.primaryRole, isDark ? 0.16 : 0.08),
          withAlpha(palette.background, 0),
        ]}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 260,
        }}
      />

      {/* Top Skip Action */}
      <AnimatedEntry index={0} className="flex-row items-center justify-between px-screen-x pt-3">
        <Text style={[typography.overline, { color: palette.primaryRole }]}>LOCALMATE</Text>
        <PressableScale
          onPress={() => router.replace('/(auth)/login')}
          haptic="light"
          accessibilityLabel="Skip onboarding"
          className="rounded-full px-3.5 py-2"
          style={{
            backgroundColor: palette.surfaceRaised,
            borderWidth: 1,
            borderColor: palette.border,
          }}
        >
          <Text className="text-caption font-semibold text-muted-foreground">Skip</Text>
        </PressableScale>
      </AnimatedEntry>

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 items-center justify-center px-8">
            <View
              className="mb-8 h-32 w-32 items-center justify-center"
              style={{
                borderRadius: radius.xl,
                backgroundColor: palette.surfaceRaised,
                borderWidth: 1,
                borderColor: palette.border,
              }}
            >
              <IconTile icon={item.icon} tone={item.tone} size="xl" shape="squircle" />
            </View>

            <Text
              className="mb-2 text-center"
              style={[typography.overline, { color: palette.primaryRole }]}
            >
              {item.eyebrow}
            </Text>
            <Text
              className="mb-3 text-center"
              style={[typography.title1, { color: palette.foreground }]}
            >
              {item.title}
            </Text>
            <Text
              className="text-center"
              style={[typography.body, { color: palette.mutedForeground }]}
            >
              {item.description}
            </Text>
          </View>
        )}
      />

      {/* Bottom Indicator & Primary Thumb-zone CTA */}
      <View className="px-screen-x pb-4 pt-2">
        <View className="mb-6 flex-row items-center justify-center gap-2">
          {slides.map((_, i) => {
            const active = i === currentIndex;
            return (
              <View
                key={i}
                style={{
                  height: 7,
                  width: active ? 26 : 7,
                  borderRadius: radius.full,
                  backgroundColor: active ? palette.primaryRole : palette.neutral[300],
                }}
              />
            );
          })}
        </View>

        <Button
          variant="primary"
          size="lg"
          rightIcon={ArrowRight}
          onPress={handleNext}
        >
          {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
        </Button>
      </View>
    </Screen>
  );
}
