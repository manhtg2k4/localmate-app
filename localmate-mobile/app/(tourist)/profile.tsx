import React, { useRef, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  Calendar,
  Flag,
  Globe,
  Headphones,
  Heart,
  LogOut,
  Moon,
  ShieldCheck,
  User as UserIcon,
  UserPen,
} from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { typography, useAppTheme } from '../../lib/theme';
import {
  AnimatedEntry,
  AppBottomSheet,
  Badge,
  Button,
  Card,
  Divider,
  GlassHeader,
  Input,
  ListItem,
  Screen,
} from '../../components/ui';

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { palette, isDark, toggleColorScheme } = useAppTheme();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [nationality, setNationality] = useState(user?.nationality || '');
  const [saving, setSaving] = useState(false);

  const editSheetRef = useRef<BottomSheetModal>(null);
  const supportSheetRef = useRef<BottomSheetModal>(null);
  const termsSheetRef = useRef<BottomSheetModal>(null);

  const handleLogout = () => {
    Alert.alert(t('signOut'), 'Are you sure you want to sign out?', [
      { text: t('cancel'), style: 'cancel' },
      { text: t('signOut'), style: 'destructive', onPress: logout },
    ]);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      if (updateUser) {
        updateUser({ fullName, nationality });
      }
      Alert.alert('Success', 'Profile updated successfully!');
      editSheetRef.current?.dismiss();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const openEditProfile = () => {
    setFullName(user?.fullName || '');
    setNationality(user?.nationality || '');
    editSheetRef.current?.present();
  };

  return (
    <Screen
      scroll
      hasTabBar
      header={<GlassHeader title={t('profileTitle')} />}
    >
      <View className="px-screen-x pt-4 gap-5">
        {/* Profile Header Card */}
        <AnimatedEntry index={0}>
          <Card variant="raised" padding="lg" className="items-center">
            <View
              className="mb-3 h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: palette.primaryRole }}
            >
              <Text style={[typography.display, { color: palette.primaryForeground }]}>
                {user?.fullName?.[0] || 'U'}
              </Text>
            </View>
            <Text style={[typography.title2, { color: palette.foreground }]}>
              {user?.fullName}
            </Text>
            <Text className="mt-0.5 text-callout text-muted-foreground">{user?.email}</Text>
            {user?.nationality ? (
              <View className="mt-3">
                <Badge label={user.nationality} tone="primary" icon={Globe} size="md" />
              </View>
            ) : null}
          </Card>
        </AnimatedEntry>

        {/* Preferences Card */}
        <AnimatedEntry index={1}>
          <Card variant="raised" padding="none">
            <View className="px-4 pt-4 pb-3 gap-2.5">
              <View className="flex-row items-center gap-2">
                <Globe size={16} color={palette.primaryRole} strokeWidth={2} />
                <Text style={[typography.headline, { color: palette.foreground, fontSize: 16 }]}>
                  {t('appLanguage')}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <Badge
                  label="Tiếng Việt"
                  selected={language === 'vi'}
                  onPress={() => void setLanguage('vi')}
                  size="md"
                />
                <Badge
                  label="English"
                  selected={language === 'en'}
                  onPress={() => void setLanguage('en')}
                  size="md"
                />
              </View>
            </View>
            <Divider inset />
            <ListItem
              title="Dark Mode"
              subtitle={isDark ? 'Deep moss dark appearance' : 'Warm stone light appearance'}
              icon={Moon}
              iconTone="accent"
              rightSlot={
                <Switch
                  value={isDark}
                  onValueChange={toggleColorScheme}
                  trackColor={{ false: palette.neutral[300], true: palette.primaryRole }}
                />
              }
            />
          </Card>
        </AnimatedEntry>

        {/* Account Actions Card */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="none">
            <ListItem
              title={t('editProfile')}
              icon={UserPen}
              iconTone="primary"
              showChevron
              onPress={openEditProfile}
            />
            <Divider inset />
            <ListItem
              title={t('myBookings')}
              icon={Calendar}
              iconTone="info"
              showChevron
              onPress={() => router.push('/(tourist)/history')}
            />
            <Divider inset />
            <ListItem
              title={t('savedFavorites')}
              icon={Heart}
              iconTone="accent"
              showChevron
              onPress={() => router.push('/(tourist)/favorites')}
            />
            <Divider inset />
            <ListItem
              title={t('helpSupport')}
              icon={Headphones}
              iconTone="success"
              showChevron
              onPress={() => supportSheetRef.current?.present()}
            />
            <Divider inset />
            <ListItem
              title={t('termsPrivacy')}
              icon={ShieldCheck}
              iconTone="neutral"
              showChevron
              onPress={() => termsSheetRef.current?.present()}
            />
          </Card>
        </AnimatedEntry>

        {/* Danger Zone */}
        <AnimatedEntry index={3}>
          <Card variant="raised" padding="none">
            <ListItem
              title={t('signOut')}
              icon={LogOut}
              danger
              showChevron
              onPress={handleLogout}
            />
          </Card>
        </AnimatedEntry>
      </View>

      {/* Edit Profile Sheet */}
      <AppBottomSheet
        ref={editSheetRef}
        title="Edit Profile Information"
        snapPoints={['48%']}
      >
        <View className="gap-3.5 pt-2">
          <Input
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            leftIcon={UserIcon}
          />
          <Input
            label="Nationality (e.g. USA, Vietnam, France)"
            value={nationality}
            onChangeText={setNationality}
            leftIcon={Flag}
          />
          <View className="flex-row gap-3 pt-1">
            <View className="flex-1">
              <Button variant="secondary" size="md" onPress={() => editSheetRef.current?.dismiss()}>
                {t('cancel')}
              </Button>
            </View>
            <View className="flex-1">
              <Button
                variant="primary"
                size="md"
                loading={saving}
                disabled={saving}
                onPress={handleSaveProfile}
              >
                {t('save')}
              </Button>
            </View>
          </View>
        </View>
      </AppBottomSheet>

      {/* Support Sheet */}
      <AppBottomSheet
        ref={supportSheetRef}
        title="Customer Support & Help"
        snapPoints={['42%']}
      >
        <View className="gap-3 pt-2">
          <Card variant="flat" padding="md" className="gap-1.5">
            <Text style={[typography.headline, { color: palette.foreground, fontSize: 15 }]}>
              Hotline: 1900-LOCALMATE (24/7)
            </Text>
            <Text className="text-callout text-muted-foreground">Email: support@localmate.com</Text>
          </Card>
          <Text style={[typography.body, { color: palette.mutedForeground }]}>
            Need help booking a tour or communicating with your guide? Our support team is available
            24/7 to assist you.
          </Text>
          <Button variant="secondary" size="md" onPress={() => supportSheetRef.current?.dismiss()}>
            Close
          </Button>
        </View>
      </AppBottomSheet>

      {/* Terms Sheet */}
      <AppBottomSheet
        ref={termsSheetRef}
        title="Terms & Privacy Policy"
        snapPoints={['40%']}
      >
        <View className="gap-4 pt-2">
          <Text style={[typography.body, { color: palette.mutedForeground }]}>
            LocalMate is committed to protecting your privacy and security. All tour payments are
            securely encrypted via Stripe, and verified local guides undergo strict background
            checks.
          </Text>
          <Button variant="secondary" size="md" onPress={() => termsSheetRef.current?.dismiss()}>
            Close
          </Button>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
