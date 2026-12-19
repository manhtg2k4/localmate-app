import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Star, User as UserIcon } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { bookingService } from '../../../services/booking.service';
import { reviewService } from '../../../services/review.service';
import { typography, useAppTheme } from '../../../lib/theme';
import {
  AnimatedEntry,
  Button,
  Card,
  EmptyState,
  GlassHeader,
  IconTile,
  Input,
  PressableScale,
  Screen,
  SkeletonCard,
  SkeletonListItem,
} from '../../../components/ui';
import { goBack } from '../../../lib/navigation';

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); // bookingId
  const { t, language } = useLanguage();
  const { palette } = useAppTheme();
  const [booking, setBooking] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!id) return;
    try {
      const data = await bookingService.getById(id);
      setBooking(data);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      Promise.resolve().then(() => void loadBooking());
    }
  }, [id, loadBooking]);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      setCommentError(t('touristBooking_errFeedbackRequired'));
      Alert.alert(t('touristBooking_validationError'), t('touristBooking_errFeedbackRequired'));
      return;
    }

    setCommentError('');
    setSubmitting(true);
    try {
      await reviewService.createReview({
        bookingId: id!,
        rating,
        comment,
      });
      Alert.alert(t('touristBooking_thankYou'), t('touristBooking_reviewSubmitted'), [
        { text: t('common_ok'), onPress: () => router.replace('/(tourist)/history') },
      ]);
    } catch (err: any) {
      Alert.alert(
        t('common_error'),
        err.response?.data?.message || t('touristBooking_errReviewFailed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(tourist)')} title={t('touristBooking_reviewTitle')} />}
      footer={
        !loading && booking ? (
          <View
            className="px-screen-x py-3.5"
            style={{
              backgroundColor: palette.surface,
              borderTopWidth: 1,
              borderTopColor: palette.border,
            }}
          >
            <Button
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={submitting}
              onPress={handleSubmit}
            >
              {t('touristBooking_submitReview')}
            </Button>
          </View>
        ) : undefined
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonListItem />
          <SkeletonCard height={180} />
        </View>
      ) : loadError ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title={t('touristBooking_reviewLoadErrorTitle')}
            description={t('touristBooking_reviewLoadErrorDesc')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadBooking();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 pb-6 gap-4">
          <AnimatedEntry index={0}>
            <Card variant="raised" padding="lg">
              <View className="flex-row items-center gap-3">
                <IconTile icon={UserIcon} tone="primary" size="lg" shape="round" />
                <View className="flex-1">
                  <Text style={[typography.headline, { color: palette.foreground }]}>
                    {booking?.guideId?.userId?.fullName || t('touristBooking_localGuide')}
                  </Text>
                  <Text
                    className="mt-0.5 text-caption text-muted-foreground"
                    style={typography.numeric}
                  >
                    {t('touristBooking_tourDate', {
                      date: new Date(booking?.bookingDate).toLocaleDateString(
                        language === 'vi' ? 'vi-VN' : 'en-US',
                      ),
                    })}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="items-center gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('touristBooking_rateExperience')}
              </Text>
              <View className="flex-row items-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= rating;
                  return (
                    <PressableScale
                      key={star}
                      onPress={() => setRating(star)}
                      haptic="selection"
                      accessibilityLabel={t('touristBooking_starsLabel', { count: star })}
                      className="h-11 w-11 items-center justify-center rounded-full"
                    >
                      <Star
                        size={30}
                        color={active ? palette.accentRole : palette.neutral[300]}
                        fill={active ? palette.accentRole : 'transparent'}
                        strokeWidth={1.9}
                      />
                    </PressableScale>
                  );
                })}
              </View>
              <Text
                style={[
                  typography.callout,
                  typography.numeric,
                  { color: palette.mutedForeground },
                ]}
              >
                {t('touristBooking_outOf5', { rating })}
              </Text>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={2}>
            <Card variant="raised" padding="lg">
              <Input
                label={t('touristBooking_yourFeedback')}
                value={comment}
                onChangeText={(v) => {
                  setComment(v);
                  if (commentError) setCommentError('');
                }}
                placeholder={t('touristBooking_feedbackPlaceholder')}
                multiline
                numberOfLines={5}
                error={commentError || undefined}
              />
            </Card>
          </AnimatedEntry>
        </View>
      )}
    </Screen>
  );
}
