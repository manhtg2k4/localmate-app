import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Platform, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Clock, FileUp, ImagePlus, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { guideService } from '../../services/guide.service';
import { radius, typography, useAppTheme, withAlpha } from '../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  IconTile,
  Input,
  PressableScale,
  Screen,
  SkeletonCard,
} from '../../components/ui';

interface Doc {
  uri: string;
  name: string;
  type: string;
  file?: Blob;
}

const MAX_DOCS = 5;

export default function GuidePendingScreen() {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const { socket } = useSocket();
  const { palette, isDark } = useAppTheme();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [form, setForm] = useState({
    bio: '',
    languages: '',
    areas: '',
    hourlyRate: '',
    dailyRate: '',
    yearsExperience: '',
  });

  const load = useCallback(async () => {
    try {
      const p = await guideService.getMyProfile();
      if (p?.isApproved) {
        router.replace('/(guide)' as any);
        return;
      }
      setProfile(p);
      setForm({
        bio: p?.bio || '',
        languages: (p?.languages || []).join(', '),
        areas: (p?.areas || []).join(', '),
        hourlyRate: p?.hourlyRate ? String(p.hourlyRate) : '',
        dailyRate: p?.dailyRate ? String(p.dailyRate) : '',
        yearsExperience: p?.yearsExperience ? String(p.yearsExperience) : '',
      });
      setEditing(!p?.idCardImages?.length || Boolean(p?.rejectionReason));
    } catch (err) {
      console.error(err);
      setEditing(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Live: when the admin approves or rejects the application, this screen updates by itself
  // (approved guides are sent straight to the guide app by load()).
  useEffect(() => {
    if (!socket) return;
    const onReviewed = () => void load();
    socket.on('guide:reviewed', onReviewed);
    return () => {
      socket.off('guide:reviewed', onReviewed);
    };
  }, [socket, load]);

  const pickDocuments = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t('guideBooking_photoAccessNeeded'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_DOCS - docs.length,
      quality: 0.8,
    });
    if (result.canceled) return;
    const picked = result.assets.map((a, i) => ({
      uri: a.uri,
      name: a.fileName || `document-${Date.now()}-${i}.jpg`,
      type: a.mimeType || 'image/jpeg',
      file: Platform.OS === 'web' ? (a as any).file : undefined,
    }));
    setDocs((prev) => [...prev, ...picked].slice(0, MAX_DOCS));
  };

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.bio.trim() || !form.languages.trim() || !form.areas.trim() || !form.hourlyRate) {
      Alert.alert(
        t('guideBooking_missingInfo'),
        t('guideBooking_missingInfoMsg'),
      );
      return;
    }
    if (!docs.length) {
      Alert.alert(
        t('guideBooking_missingDocs'),
        t('guideBooking_missingDocsMsg'),
      );
      return;
    }
    setSubmitting(true);
    try {
      await guideService.submitApplication(
        {
          bio: form.bio.trim(),
          languages: form.languages,
          areas: form.areas,
          hourlyRate: form.hourlyRate,
          dailyRate: form.dailyRate || '0',
          yearsExperience: form.yearsExperience || '0',
        },
        docs,
      );
      setDocs([]);
      Alert.alert(
        t('guideBooking_appSent'),
        t('guideBooking_appSentMsg'),
      );
      await load();
    } catch (e: any) {
      Alert.alert(t('common_error'), e?.response?.data?.message || e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const rejected = Boolean(profile?.rejectionReason);
  const submittedDocs: string[] = profile?.idCardImages || [];

  return (
    <Screen
      scroll
      edges={['top', 'bottom', 'left', 'right']}
      footer={
        <View className="px-screen-x pb-4 pt-2">
          <Button variant="secondary" size="lg" leftIcon={LogOut} onPress={logout} textClassName="text-danger">
            {t('signOut')}
          </Button>
        </View>
      }
    >
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(palette.accentRole, isDark ? 0.16 : 0.08), withAlpha(palette.background, 0)]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}
      />

      <View className="px-screen-x pt-6 pb-6 gap-4">
        {loading ? (
          <SkeletonCard height={320} />
        ) : (
          <>
            <AnimatedEntry index={0}>
              <Card variant="raised" padding="lg" className="items-center gap-3">
                <IconTile
                  icon={rejected ? ShieldAlert : editing ? FileUp : Clock}
                  tone={rejected ? 'danger' : editing ? 'primary' : 'warning'}
                  size="xl"
                  shape="round"
                />
                <Badge
                  label={
                    rejected
                      ? t('guideBooking_appRejected')
                      : editing
                        ? t('guideBooking_lastStep')
                        : t('guideBooking_underReview')
                  }
                  tone={rejected ? 'danger' : editing ? 'primary' : 'warning'}
                  icon={ShieldCheck}
                  size="md"
                />
                <Text className="text-center" style={[typography.title2, { color: palette.foreground }]}>
                  {editing
                    ? t('guideBooking_guideApplication')
                    : t('guideBooking_appUnderReview')}
                </Text>
                <Text className="text-center" style={[typography.callout, { color: palette.mutedForeground }]}>
                  {rejected
                    ? `${t('guideBooking_reasonLabel')}: ${profile.rejectionReason}`
                    : editing
                      ? t('guideBooking_editingHint')
                      : t('guideBooking_reviewHint')}
                </Text>
              </Card>
            </AnimatedEntry>

            {!editing && submittedDocs.length ? (
              <AnimatedEntry index={1}>
                <Card variant="raised" padding="md" className="gap-3">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {t('guideBooking_submittedDocs')}
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {submittedDocs.map((u) => (
                      <Image key={u} source={{ uri: u }} style={{ width: 96, height: 72, borderRadius: radius.md }} />
                    ))}
                  </View>
                </Card>
              </AnimatedEntry>
            ) : null}

            {editing ? (
              <AnimatedEntry index={1}>
                <Card variant="raised" padding="md" className="gap-3">
                  <Input
                    label={t('guideBooking_aboutYou')}
                    placeholder={t('guideBooking_aboutPlaceholder')}
                    value={form.bio}
                    onChangeText={set('bio')}
                    multiline
                    numberOfLines={3}
                  />
                  <Input
                    label={t('guideBooking_languages')}
                    placeholder={t('guideBooking_languagesPlaceholder')}
                    value={form.languages}
                    onChangeText={set('languages')}
                  />
                  <Input
                    label={t('guideBooking_areas')}
                    placeholder={t('guideBooking_areasPlaceholder')}
                    value={form.areas}
                    onChangeText={set('areas')}
                  />
                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <Input
                        label={t('guideBooking_hourlyRate')}
                        keyboardType="numeric"
                        value={form.hourlyRate}
                        onChangeText={set('hourlyRate')}
                      />
                    </View>
                    <View className="flex-1">
                      <Input
                        label={t('guideBooking_dailyRate')}
                        keyboardType="numeric"
                        value={form.dailyRate}
                        onChangeText={set('dailyRate')}
                      />
                    </View>
                  </View>
                  <Input
                    label={t('guideBooking_years')}
                    keyboardType="numeric"
                    value={form.yearsExperience}
                    onChangeText={set('yearsExperience')}
                  />

                  <Text style={[typography.callout, { color: palette.foreground, fontWeight: "600" }]}>
                    {t('guideBooking_idPhotos', { max: MAX_DOCS })}
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {docs.map((d, i) => (
                      <View key={d.uri}>
                        <Image source={{ uri: d.uri }} style={{ width: 96, height: 72, borderRadius: radius.md }} />
                        <PressableScale
                          onPress={() => setDocs((prev) => prev.filter((_, j) => j !== i))}
                          accessibilityLabel={t('guideBooking_removePhoto')}
                          style={{
                            position: 'absolute',
                            top: 4,
                            right: 4,
                            borderRadius: 999,
                            padding: 3,
                            backgroundColor: palette.scrim,
                          }}
                        >
                          <X size={12} color="#fff" />
                        </PressableScale>
                      </View>
                    ))}
                    {docs.length < MAX_DOCS ? (
                      <PressableScale
                        onPress={() => void pickDocuments()}
                        accessibilityLabel={t('guideBooking_addPhoto')}
                        style={{
                          width: 96,
                          height: 72,
                          borderRadius: radius.md,
                          borderWidth: 1.5,
                          borderStyle: 'dashed',
                          borderColor: palette.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <ImagePlus size={22} color={palette.mutedForeground} />
                      </PressableScale>
                    ) : null}
                  </View>

                  <Button size="lg" leftIcon={FileUp} loading={submitting} onPress={() => void submit()}>
                    {t('guideBooking_submit')}
                  </Button>
                </Card>
              </AnimatedEntry>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}
