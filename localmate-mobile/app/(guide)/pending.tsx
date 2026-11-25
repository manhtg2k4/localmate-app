import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock, LogOut, ShieldCheck } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { typography, useAppTheme, withAlpha } from '../../lib/theme';
import { AnimatedEntry, Badge, Button, Card, IconTile, Screen } from '../../components/ui';

export default function GuidePendingScreen() {
  const { logout } = useAuth();
  const { palette, isDark } = useAppTheme();

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(palette.accentRole, isDark ? 0.16 : 0.08),
          withAlpha(palette.background, 0),
        ]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}
      />

      <View className="flex-1 justify-center px-screen-x">
        <AnimatedEntry index={0}>
          <Card variant="raised" padding="lg" className="items-center gap-4">
            <IconTile icon={Clock} tone="warning" size="xl" shape="round" />

            <Badge label="Under Review · 24–48h" tone="warning" icon={ShieldCheck} size="md" />

            <Text
              className="text-center"
              style={[typography.title1, { color: palette.foreground }]}
            >
              Account Pending Review
            </Text>

            <Text
              className="text-center"
              style={[typography.body, { color: palette.mutedForeground }]}
            >
              Thank you for registering as a LocalMate Guide! Your application is currently being
              reviewed by our team.
            </Text>

            <Text
              className="text-center"
              style={[typography.caption, { color: palette.subtle }]}
            >
              This usually takes 24–48 hours. We will notify you once your account is verified and
              ready to accept bookings.
            </Text>
          </Card>
        </AnimatedEntry>
      </View>

      <View className="px-screen-x pb-4">
        <Button
          variant="secondary"
          size="lg"
          leftIcon={LogOut}
          onPress={logout}
          textClassName="text-danger"
        >
          Sign Out
        </Button>
      </View>
    </Screen>
  );
}
