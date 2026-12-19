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
    Alert.alert(t('signOut'), t('authProfile_signOutConfirm'), [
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
      Alert.alert(t('success'), t('authProfile_profileUpdated'));
      editSheetRef.current?.dismiss();
    } catch (err: any) {
      Alert.alert(t('common_error'), err.message || t('authProfile_updateFailed'));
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
            <Text className="mt-0.5" style={[typography.callout, { color: palette.mutedForeground }]}>
              {user?.email}
            </Text>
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
              title={t('authProfile_darkMode')}
              subtitle={isDark ? t('authProfile_darkModeOn') : t('authProfile_darkModeOff')}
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
        title={t('editProfile')}
        snapPoints={['48%']}
      >
        <View className="gap-3.5 pt-2">
          <Input
            label={t('authProfile_fullName')}
            value={fullName}
            onChangeText={setFullName}
            leftIcon={UserIcon}
          />
          <Input
            label={t('authProfile_nationalityHint')}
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
        title={t('authProfile_supportTitle')}
        snapPoints={['42%']}
      >
        <View className="gap-3 pt-2">
          <Card variant="flat" padding="md" className="gap-1.5">
            <Text style={[typography.headline, { color: palette.foreground, fontSize: 15 }]}>
              {t('authProfile_hotline')}
            </Text>
            <Text style={[typography.callout, { color: palette.mutedForeground }]}>
              {t('authProfile_supportEmail')}
            </Text>
          </Card>
          <Text style={[typography.body, { color: palette.mutedForeground }]}>
            {t('authProfile_supportBody')}
          </Text>
          <Button variant="secondary" size="md" onPress={() => supportSheetRef.current?.dismiss()}>
            {t('authProfile_close')}
          </Button>
        </View>
      </AppBottomSheet>

      {/* Terms Sheet */}
      <AppBottomSheet
        ref={termsSheetRef}
        title={t('termsPrivacy')}
        snapPoints={['40%']}
      >
        <View className="gap-4 pt-2">
          <Text style={[typography.body, { color: palette.mutedForeground }]}>
            {t('authProfile_termsBody')}
          </Text>
          <Button variant="secondary" size="md" onPress={() => termsSheetRef.current?.dismiss()}>
            {t('authProfile_close')}
          </Button>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
