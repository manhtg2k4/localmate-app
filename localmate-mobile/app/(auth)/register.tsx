import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Compass, Flag, Lock, Mail, User as UserIcon } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  AnimatedEntry,
  Button,
  Card,
  GlassHeader,
  IconTile,
  Input,
  PressableScale,
  Screen,
} from '../../components/ui';
import { goBack } from '../../lib/navigation';

export default function RegisterScreen() {
  const { palette, isDark } = useAppTheme();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    nationality: '',
    role: 'TOURIST',
  });
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { t } = useLanguage();

  const update = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldError) setFieldError('');
  };

  const handleRegister = async () => {
    if (!form.fullName || !form.email || !form.password) {
      setFieldError('required');
      Alert.alert(t('common_error'), t('authProfile_fillRequired'));
      return;
    }
    if (form.password.length < 8) {
      setFieldError('passwordLength');
      Alert.alert(t('common_error'), t('authProfile_passwordMin'));
      return;
    }
    setFieldError('');
    setLoading(true);
    try {
      await register(form as any);
    } catch (err: any) {
      Alert.alert(t('authProfile_registerFailed'), err.response?.data?.message || t('authProfile_somethingWrong'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(auth)/login')} title={t('authProfile_createAccount')} />}
      footer={
        <View
          className="px-screen-x py-3"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          <Button
            variant="primary"
            size="lg"
            loading={loading}
            disabled={loading}
            onPress={handleRegister}
          >
            {t('authProfile_createAccount')}
          </Button>
          <View className="mt-3 flex-row flex-wrap items-center justify-center gap-1">
            <Text style={[typography.caption, { color: palette.mutedForeground }]}>
              {t('authProfile_haveAccount')}
            </Text>
            <PressableScale onPress={() => goBack('/(auth)/login')} haptic="light" className="px-1.5 py-0.5">
              <Text className="text-caption font-bold text-primary">{t('signIn')}</Text>
            </PressableScale>
          </View>
        </View>
      }
    >
      <View className="px-screen-x pt-4 pb-6 gap-5">
        <AnimatedEntry index={0}>
          <Text style={[typography.title1, { color: palette.foreground }]}>{t('authProfile_joinToday')}</Text>
          <Text className="mt-1" style={[typography.callout, { color: palette.mutedForeground }]}>
            {t('authProfile_chooseHow')}
          </Text>
        </AnimatedEntry>

        {/* Role Selector */}
        <AnimatedEntry index={1}>
          <Text className="mb-2 text-caption font-medium text-muted-foreground">{t('authProfile_iAmA')}</Text>
          <View className="flex-row gap-3">
            {[
              { value: 'TOURIST', label: t('authProfile_roleTourist'), sub: t('authProfile_roleTouristSub'), icon: UserIcon },
              { value: 'GUIDE', label: t('authProfile_roleGuide'), sub: t('authProfile_roleGuideSub'), icon: Compass },
            ].map((item) => {
              const selected = form.role === item.value;
              return (
                <PressableScale
                  key={item.value}
                  onPress={() => update('role', item.value)}
                  haptic="selection"
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  className="flex-1 rounded-xl p-3.5"
                  style={{
                    backgroundColor: selected
                      ? withAlpha(palette.primaryRole, isDark ? 0.18 : 0.1)
                      : palette.surfaceRaised,
                    borderWidth: selected ? 1.5 : 1,
                    borderColor: selected ? palette.primaryRole : palette.border,
                  }}
                >
                  <IconTile
                    icon={item.icon}
                    tone={selected ? 'primary' : 'neutral'}
                    size="md"
                    className="mb-2"
                  />
                  <Text
                    style={[
                      typography.headline,
                      {
                        fontSize: 16,
                        color: selected ? palette.primaryRole : palette.foreground,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text className="mt-0.5" style={[typography.caption, { color: palette.mutedForeground }]}>
                    {item.sub}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </AnimatedEntry>

        {/* Account Fields */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="lg" className="gap-4">
            <Input
              label={t('authProfile_fullNameReq')}
              value={form.fullName}
              onChangeText={(v) => update('fullName', v)}
              placeholder={t('authProfile_fullNamePlaceholder')}
              leftIcon={UserIcon}
              error={
                fieldError === 'required' && !form.fullName
                  ? t('authProfile_fullNameRequired')
                  : undefined
              }
            />

            <Input
              label={t('authProfile_emailReq')}
              value={form.email}
              onChangeText={(v) => update('email', v)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={Mail}
              error={
                fieldError === 'required' && !form.email
                  ? t('authProfile_emailRequired')
                  : undefined
              }
            />

            <Input
              label={t('authProfile_passwordReqLabel')}
              value={form.password}
              onChangeText={(v) => update('password', v)}
              placeholder={t('authProfile_passwordPlaceholder')}
              isPassword
              leftIcon={Lock}
              error={
                fieldError === 'required' && !form.password
                  ? t('authProfile_passwordRequired')
                  : fieldError === 'passwordLength'
                    ? t('authProfile_passwordMin')
                    : undefined
              }
            />

            <Input
              label={t('authProfile_nationalityOptional')}
              value={form.nationality}
              onChangeText={(v) => update('nationality', v)}
              placeholder={t('authProfile_nationalityPlaceholder')}
              leftIcon={Flag}
            />
          </Card>
        </AnimatedEntry>
      </View>
    </Screen>
  );
}
