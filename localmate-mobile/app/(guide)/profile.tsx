import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  CalendarCheck,
  DollarSign,
  FileText,
  Globe,
  Headphones,
  Languages,
  LogOut,
  Moon,
  Star,
  UserPen,
  Wallet,
} from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { guideService } from '../../services/guide.service';
import { typography, useAppTheme } from '../../lib/theme';
import { formatVND, roundVND } from '../../lib/currency';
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

const DEFAULT_HOURLY_RATE_VND = 60000;
const DEFAULT_DAILY_RATE_VND = 410000;

export default function GuideProfileScreen() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { palette, isDark, toggleColorScheme } = useAppTheme();

  const [guideProfile, setGuideProfile] = useState<any>(null);
  const [hourlyRate, setHourlyRate] = useState('60000');
  const [dailyRate, setDailyRate] = useState('410000');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState('');
  const [saving, setSaving] = useState(false);

  const editSheetRef = useRef<BottomSheetModal>(null);
  const supportSheetRef = useRef<BottomSheetModal>(null);

  const loadGuideData = useCallback(async () => {
    try {
      const data = await guideService.getMyProfile();
      setGuideProfile(data);
      if (data) {
        setHourlyRate(String(data.hourlyRate || DEFAULT_HOURLY_RATE_VND));
        setDailyRate(String(data.dailyRate || DEFAULT_DAILY_RATE_VND));
        setBio(data.bio || '');
        setLanguages(data.languages?.join(', ') || 'English, Vietnamese');
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => void loadGuideData());
  }, [loadGuideData]);

  const handleSaveGuideProfile = async () => {
    setSaving(true);
    try {
      const langArray = languages
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      await guideService.updateProfile({
        hourlyRate: roundVND(Number(hourlyRate)),
        dailyRate: roundVND(Number(dailyRate)),
        bio,
        languages: langArray,
      });
      Alert.alert(t('guideAccount_success'), t('guideAccount_profileUpdated'));
      editSheetRef.current?.dismiss();
      void loadGuideData();
    } catch (err: any) {
      Alert.alert(
        t('common_error'),
        err.response?.data?.message || t('guideAccount_profileUpdateFailed'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('signOut'), t('guideAccount_signOutConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('signOut'), style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <Screen
      scroll
      hasTabBar
      header={<GlassHeader title={t('profileTitle')} />}
    >
      <View className="px-screen-x pt-4 gap-5">
        {/* Profile Header */}
        <AnimatedEntry index={0}>
          <Card variant="raised" padding="lg" className="items-center">
            <View
              className="mb-3 h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: palette.accentRole }}
            >
              <Text style={[typography.display, { color: palette.accentForeground }]}>
                {user?.fullName?.[0] || 'G'}
              </Text>
            </View>
            <Text style={[typography.title2, { color: palette.foreground }]}>
              {user?.fullName}
            </Text>
            <Text className="mt-0.5" style={[typography.callout, { color: palette.mutedForeground }]}>
              {user?.email}
            </Text>
            <View className="mt-3 flex-row flex-wrap items-center justify-center gap-2">
              <Badge
                label={t('guideAccount_ratingBadge', {
                  rating: guideProfile?.ratingAvg?.toFixed(1) || '4.8',
                })}
                tone="accent"
                icon={Star}
                size="md"
              />
              <Badge
                label={`${formatVND(guideProfile?.hourlyRate || DEFAULT_HOURLY_RATE_VND)}${t('common_perHour')}`}
                tone="primary"
                size="md"
              />
            </View>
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
              title={t('guideAccount_darkMode')}
              subtitle={isDark ? t('guideAccount_darkModeOn') : t('guideAccount_darkModeOff')}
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

        {/* Guide Menu Card */}
        <AnimatedEntry index={2}>
          <Card variant="raised" padding="none">
            <ListItem
              title={t('editProfile')}
              icon={UserPen}
              iconTone="primary"
              showChevron
              onPress={() => editSheetRef.current?.present()}
            />
            <Divider inset />
            <ListItem
              title={t('myBookings')}
              icon={CalendarCheck}
              iconTone="info"
              showChevron
              onPress={() => router.push('/(guide)/bookings')}
            />
            <Divider inset />
            <ListItem
              title={t('viewWallet')}
              icon={Wallet}
              iconTone="success"
              showChevron
              onPress={() => router.push('/(guide)/wallet')}
            />
            <Divider inset />
            <ListItem
              title={t('helpSupport')}
              icon={Headphones}
              iconTone="accent"
              showChevron
              onPress={() => supportSheetRef.current?.present()}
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

      {/* Edit Guide Profile Sheet */}
      <AppBottomSheet
        ref={editSheetRef}
        title={t('guideAccount_editSheetTitle')}
        snapPoints={['72%']}
        scrollable
      >
        <View className="gap-3.5 pt-2">
          <Input
            label={t('guideAccount_hourlyRate')}
            value={hourlyRate}
            onChangeText={setHourlyRate}
            keyboardType="numeric"
            leftIcon={DollarSign}
          />
          <Input
            label={t('guideAccount_dailyRate')}
            value={dailyRate}
            onChangeText={setDailyRate}
            keyboardType="numeric"
            leftIcon={DollarSign}
          />
          <Input
            label={t('guideAccount_spokenLanguages')}
            value={languages}
            onChangeText={setLanguages}
            leftIcon={Languages}
          />
          <Input
            label={t('guideAccount_bio')}
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
            leftIcon={FileText}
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
                onPress={handleSaveGuideProfile}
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
        title={t('guideAccount_supportTitle')}
        snapPoints={['42%']}
      >
        <View className="gap-3 pt-2">
          <Card variant="flat" padding="md" className="gap-1.5">
            <Text style={[typography.headline, { color: palette.foreground, fontSize: 15 }]}>
              {t('guideAccount_hotline', { number: '1900-LOCALMATE-GUIDE' })}
            </Text>
            <Text style={[typography.callout, { color: palette.mutedForeground }]}>
              {t('guideAccount_email', { email: 'guides@localmate.com' })}
            </Text>
          </Card>
          <Text style={[typography.body, { color: palette.mutedForeground }]}>
            {t('guideAccount_supportText')}
          </Text>
          <Button variant="secondary" size="md" onPress={() => supportSheetRef.current?.dismiss()}>
            {t('guideAccount_close')}
          </Button>
        </View>
      </AppBottomSheet>
    </Screen>
  );
}
