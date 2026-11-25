import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Compass, Flag, Lock, Mail, User as UserIcon } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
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

  const update = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (fieldError) setFieldError('');
  };

  const handleRegister = async () => {
    if (!form.fullName || !form.email || !form.password) {
      setFieldError('required');
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }
    if (form.password.length < 8) {
      setFieldError('passwordLength');
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    setFieldError('');
    setLoading(true);
    try {
      await register(form as any);
    } catch (err: any) {
      Alert.alert('Registration Failed', err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => router.back()} title="Create Account" />}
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
            Create Account
          </Button>
          <View className="mt-3 flex-row items-center justify-center gap-1">
            <Text className="text-caption text-muted-foreground">Already have an account?</Text>
            <PressableScale onPress={() => router.back()} haptic="light" className="px-1.5 py-0.5">
              <Text className="text-caption font-bold text-primary">Sign In</Text>
            </PressableScale>
          </View>
        </View>
      }
    >
      <View className="px-screen-x pt-4 pb-6 gap-5">
        <AnimatedEntry index={0}>
          <Text style={[typography.title1, { color: palette.foreground }]}>Join LocalMate today</Text>
          <Text className="mt-1 text-callout text-muted-foreground">
            Choose how you want to experience Vietnam.
          </Text>
        </AnimatedEntry>

        {/* Role Selector */}
        <AnimatedEntry index={1}>
          <Text className="mb-2 text-caption font-medium text-muted-foreground">I am a:</Text>
          <View className="flex-row gap-3">
            {[
              { value: 'TOURIST', label: 'Tourist', sub: 'Explore with locals', icon: UserIcon },
              { value: 'GUIDE', label: 'Local Guide', sub: 'Host & earn', icon: Compass },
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
                  <Text className="mt-0.5 text-caption text-muted-foreground">{item.sub}</Text>
                </PressableScale>
              );
            })}
          </View>
        </AnimatedEntry>

        {/* Account Fields */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="lg" className="gap-4">
            <Input
              label="Full Name *"
              value={form.fullName}
              onChangeText={(v) => update('fullName', v)}
              placeholder="Nguyen Van A"
              leftIcon={UserIcon}
              error={
                fieldError === 'required' && !form.fullName
                  ? 'Full name is required'
                  : undefined
              }
            />

            <Input
              label="Email *"
              value={form.email}
              onChangeText={(v) => update('email', v)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={Mail}
              error={
                fieldError === 'required' && !form.email
                  ? 'Email is required'
                  : undefined
              }
            />

            <Input
              label="Password * (min 8 chars)"
              value={form.password}
              onChangeText={(v) => update('password', v)}
              placeholder="At least 8 characters"
              isPassword
              leftIcon={Lock}
              error={
                fieldError === 'required' && !form.password
                  ? 'Password is required'
                  : fieldError === 'passwordLength'
                    ? 'Password must be at least 8 characters'
                    : undefined
              }
            />

            <Input
              label="Nationality (optional)"
              value={form.nationality}
              onChangeText={(v) => update('nationality', v)}
              placeholder="e.g. Vietnam, USA, France"
              leftIcon={Flag}
            />
          </Card>
        </AnimatedEntry>
      </View>
    </Screen>
  );
}
