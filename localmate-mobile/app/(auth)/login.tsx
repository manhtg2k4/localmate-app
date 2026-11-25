import React, { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Briefcase, Compass, Globe, Lock, Mail, User as UserIcon } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  AnimatedEntry,
  AppBottomSheet,
  Badge,
  Button,
  Card,
  IconTile,
  Input,
  PressableScale,
  Screen,
} from '../../components/ui';

function stripLeadingEmoji(label: string): string {
  return label.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu, '').trim();
}

export default function LoginScreen() {
  const { palette, isDark } = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState('');
  const forgotSheetRef = useRef<BottomSheetModal>(null);

  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const handleLogin = async () => {
    if (!email || !password) {
      setFormError('Please fill in all fields');
      Alert.alert(t('error'), 'Please fill in all fields');
      return;
    }
    setFormError('');
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err: any) {
      Alert.alert('Login Failed', err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillAndLogin = async (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
    setFormError('');
    setLoading(true);
    try {
      await login(e, p);
    } catch (err: any) {
      Alert.alert('Login Failed', err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetPassword = () => {
    if (!resetEmail.trim()) {
      setResetError('Please enter your registered email address.');
      Alert.alert('Error', 'Please enter your registered email address.');
      return;
    }
    setResetError('');
    forgotSheetRef.current?.dismiss();
    Alert.alert('Password Reset Sent', `A reset password link has been sent to ${resetEmail}.`);
    setResetEmail('');
  };

  const openForgotModal = () => {
    setResetEmail(email);
    setResetError('');
    forgotSheetRef.current?.present();
  };

  return (
    <Screen scroll keyboardAvoiding edges={['top', 'bottom', 'left', 'right']}>
      {/* Subtle Top Glow */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          withAlpha(palette.primaryRole, isDark ? 0.16 : 0.08),
          withAlpha(palette.background, 0),
        ]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
      />

      <View className="flex-1 px-screen-x pt-3 pb-6">
        {/* Language Switcher */}
        <AnimatedEntry index={0} className="flex-row items-center justify-end gap-2">
          <Globe size={15} color={palette.mutedForeground} strokeWidth={1.9} />
          <Badge
            label="VI"
            selected={language === 'vi'}
            onPress={() => void setLanguage('vi')}
            size="md"
          />
          <Badge
            label="EN"
            selected={language === 'en'}
            onPress={() => void setLanguage('en')}
            size="md"
          />
        </AnimatedEntry>

        {/* Brand Header */}
        <AnimatedEntry index={1} className="items-center pt-6 pb-6">
          <View
            className="mb-4 h-16 w-16 items-center justify-center"
            style={{
              borderRadius: radius.lg,
              backgroundColor: withAlpha(palette.primaryRole, isDark ? 0.2 : 0.12),
              borderWidth: 1,
              borderColor: withAlpha(palette.primaryRole, 0.25),
            }}
          >
            <Compass size={32} color={palette.primaryRole} strokeWidth={1.9} />
          </View>
          <Text className="text-center" style={[typography.title1, { color: palette.foreground }]}>
            {t('welcomeTitle')}
          </Text>
          <Text
            className="mt-1.5 max-w-[300px] text-center"
            style={[typography.callout, { color: palette.mutedForeground }]}
          >
            {t('welcomeSub')}
          </Text>
        </AnimatedEntry>

        {/* Sign-in Form Card */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="lg" className="gap-3.5">
            <Input
              label={t('emailLabel')}
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (formError) setFormError('');
              }}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              leftIcon={Mail}
              error={formError && !email ? formError : undefined}
            />

            <Input
              label={t('passwordLabel')}
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (formError) setFormError('');
              }}
              placeholder="••••••••"
              isPassword
              leftIcon={Lock}
              error={formError && email && !password ? formError : undefined}
            />

            <View className="items-end">
              <PressableScale
                onPress={openForgotModal}
                haptic="light"
                accessibilityLabel={t('forgotPassword')}
                className="py-1"
              >
                <Text className="text-caption font-semibold text-primary">
                  {t('forgotPassword')}
                </Text>
              </PressableScale>
            </View>

            <Button
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              onPress={handleLogin}
            >
              {t('signIn')}
            </Button>
          </Card>
        </AnimatedEntry>

        {/* Quick Demo Login Cards */}
        <AnimatedEntry index={3} className="mt-6">
          <Text
            className="mb-3 text-center"
            style={[typography.overline, { color: palette.mutedForeground }]}
          >
            {t('quickDemoSignIn')}
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Card
                variant="raised"
                padding="md"
                onPress={() => void fillAndLogin('tourist@test.com', 'password123')}
                accessibilityLabel={stripLeadingEmoji(t('touristDemo'))}
              >
                <View className="items-center gap-2 py-1">
                  <IconTile icon={UserIcon} tone="primary" size="md" shape="round" />
                  <Text
                    numberOfLines={1}
                    className="text-center text-callout font-semibold text-foreground"
                  >
                    {stripLeadingEmoji(t('touristDemo'))}
                  </Text>
                  <Text numberOfLines={1} className="text-center text-caption text-subtle">
                    {t('tapToSignIn')}
                  </Text>
                </View>
              </Card>
            </View>

            <View className="flex-1">
              <Card
                variant="raised"
                padding="md"
                onPress={() => void fillAndLogin('guide@test.com', 'password123')}
                accessibilityLabel={stripLeadingEmoji(t('guideDemo'))}
              >
                <View className="items-center gap-2 py-1">
                  <IconTile icon={Briefcase} tone="accent" size="md" shape="round" />
                  <Text
                    numberOfLines={1}
                    className="text-center text-callout font-semibold text-foreground"
                  >
                    {stripLeadingEmoji(t('guideDemo'))}
                  </Text>
                  <Text numberOfLines={1} className="text-center text-caption text-subtle">
                    {t('tapToSignIn')}
                  </Text>
                </View>
              </Card>
            </View>
          </View>
        </AnimatedEntry>

        {/* Register CTA */}
        <AnimatedEntry index={4} className="mt-6 flex-row items-center justify-center gap-1">
          <Text className="text-callout text-muted-foreground">{t('noAccount')}</Text>
          <PressableScale
            onPress={() => router.push('/(auth)/register')}
            haptic="light"
            className="px-1.5 py-1"
          >
            <Text className="text-callout font-bold text-primary">{t('registerNow')}</Text>
          </PressableScale>
        </AnimatedEntry>
      </View>

      {/* Forgot Password Bottom Sheet */}
      <AppBottomSheet
        ref={forgotSheetRef}
        title="Reset Password"
        subtitle="Enter your email address and we will send you a password reset link."
        snapPoints={['44%']}
      >
        <View className="gap-4 pt-2">
          <Input
            label="Email Address"
            value={resetEmail}
            onChangeText={(val) => {
              setResetEmail(val);
              if (resetError) setResetError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={Mail}
            error={resetError || undefined}
          />
          <View className="flex-row gap-3 pt-1">
            <View className="flex-1">
              <Button
                variant="secondary"
                size="md"
                onPress={() => forgotSheetRef.current?.dismiss()}
              >
                {t('cancel')}
              </Button>
            </View>
            <View className="flex-1">
              <Button variant="primary" size="md" onPress={handleSendResetPassword}>
                Send Link
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
