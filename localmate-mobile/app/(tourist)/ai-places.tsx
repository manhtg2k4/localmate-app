import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, MapPin, Sparkles, Wallet } from 'lucide-react-native';
import { aiService } from '../../services/ai.service';
import { useLanguage } from '../../contexts/LanguageContext';
import { typography, useAppTheme } from '../../lib/theme';
import {
  AnimatedEntry,
  Badge,
  Button,
  Card,
  EmptyState,
  GlassHeader,
  Input,
  PressableScale,
  Screen,
  SkeletonCard,
} from '../../components/ui';
import { goBack } from '../../lib/navigation';

interface Recommendation {
  location_id: string;
  name: string;
  reason: string;
  category: string;
  estimated_cost: string;
  best_time: string;
}

// `value` is matched case-insensitively against Location.city on the server.
const CITIES = [
  { value: '', labelKey: 'authProfile_city_all' },
  { value: 'Hà Nội', labelKey: 'authProfile_city_hanoi' },
  { value: 'Đà Nẵng', labelKey: 'authProfile_city_danang' },
  { value: 'Hội An', labelKey: 'authProfile_city_hoian' },
  { value: 'Huế', labelKey: 'authProfile_city_hue' },
  { value: 'Hồ Chí Minh', labelKey: 'authProfile_city_hcm' },
];

const PROMPT_KEYS = ['authProfile_prompt1', 'authProfile_prompt2', 'authProfile_prompt3', 'authProfile_prompt4'];

export default function AiPlacesScreen() {
  const { t } = useLanguage();
  const { palette } = useAppTheme();

  const [preferences, setPreferences] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<Recommendation[] | null>(null);

  // Translate an API enum value (category / cost) with a fallback to the raw value.
  const label = (prefix: string, key: string) => {
    const k = `${prefix}${key}`;
    const v = t(k);
    return v === k ? key : v;
  };

  const submit = async (text = preferences) => {
    if (!text.trim() || loading) return;
    setPreferences(text);
    setLoading(true);
    setError('');
    try {
      const data = await aiService.recommend(text.trim(), city || undefined);
      setResults(data?.recommendations ?? []);
    } catch {
      setError(t('authProfile_placesError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      scroll
      hasTabBar
      header={
        <GlassHeader
          onBack={() => goBack('/(tourist)')}
          title={t('authProfile_placesTitle')}
          subtitle={t('authProfile_placesSubtitle')}
        />
      }
    >
      <View className="px-screen-x pt-2 pb-6 gap-4">
        <AnimatedEntry index={0}>
          <Card variant="raised" padding="md">
            <Input
              label={t('authProfile_placesQuestion')}
              placeholder={t('authProfile_placesPlaceholder')}
              value={preferences}
              onChangeText={setPreferences}
              multiline
              numberOfLines={3}
              leftIcon={Sparkles}
            />

            <View className="mt-3 flex-row flex-wrap gap-2">
              {PROMPT_KEYS.map((key) => (
                <Badge key={key} label={t(key)} tone="neutral" size="md" onPress={() => setPreferences(t(key))} />
              ))}
            </View>

            <Text className="mt-4 mb-2" style={[typography.caption, { color: palette.mutedForeground }]}>
              {t('authProfile_cityLabel')}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {CITIES.map((c) => (
                <Badge
                  key={c.value || 'all'}
                  label={t(c.labelKey)}
                  tone="primary"
                  size="md"
                  selected={city === c.value}
                  onPress={() => setCity(c.value)}
                />
              ))}
            </View>

            <Button
              className="mt-4"
              leftIcon={Sparkles}
              loading={loading}
              disabled={!preferences.trim()}
              onPress={() => void submit()}
            >
              {t('authProfile_getSuggestions')}
            </Button>
          </Card>
        </AnimatedEntry>

        {error ? (
          <Text style={[typography.callout, { color: palette.danger }]}>{error}</Text>
        ) : null}

        {loading ? (
          <View className="gap-3">
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
          </View>
        ) : results && results.length === 0 ? (
          <Card variant="raised" padding="none">
            <EmptyState
              icon={MapPin}
              title={t('authProfile_noMatchTitle')}
              description={t('authProfile_noMatchDesc')}
            />
          </Card>
        ) : results ? (
          <View className="gap-3">
            <Text style={[typography.headline, { color: palette.foreground }]}>
              {t('authProfile_suggestionsCount', { count: results.length })}
            </Text>
            {results.map((r, idx) => (
              <AnimatedEntry key={r.location_id ?? idx} index={idx}>
                <Card variant="raised" padding="none">
                  <PressableScale
                    onPress={() => router.push(`/(tourist)/location/${r.location_id}`)}
                    scaleTo={0.985}
                    haptic="light"
                    accessibilityLabel={r.name}
                    className="p-4"
                  >
                    <View className="flex-row items-start justify-between gap-3">
                      <Text
                        numberOfLines={2}
                        className="flex-1"
                        style={[typography.headline, { color: palette.foreground, fontSize: 16, lineHeight: 22 }]}
                      >
                        {idx + 1}. {r.name}
                      </Text>
                      <Badge label={label('authProfile_cat_', r.category)} tone="primary" size="sm" />
                    </View>

                    <Text className="mt-2" style={[typography.callout, { color: palette.mutedForeground }]}>
                      {r.reason}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-2">
                      <Badge label={label('authProfile_cost_', r.estimated_cost)} tone="accent" icon={Wallet} size="sm" />
                      {r.best_time ? <Badge label={r.best_time} tone="neutral" icon={Clock} size="sm" /> : null}
                    </View>
                  </PressableScale>
                </Card>
              </AnimatedEntry>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
