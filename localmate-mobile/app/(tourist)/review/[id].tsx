import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Star, User as UserIcon } from 'lucide-react-native';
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

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); // bookingId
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
      setCommentError('Please share a few words about your experience.');
      Alert.alert('Validation Error', 'Please share a few words about your experience.');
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
      Alert.alert('Thank You!', 'Your review has been submitted.', [
        { text: 'OK', onPress: () => router.replace('/(tourist)/history') },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => router.back()} title="Write a Review" />}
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
              Submit Review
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
            title="Could not load tour"
            description="Unable to load booking information for review."
            actionLabel="Retry"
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
                    {booking?.guideId?.userId?.fullName || 'Local Guide'}
                  </Text>
                  <Text
                    className="mt-0.5 text-caption text-muted-foreground"
                    style={typography.numeric}
                  >
                    Tour date: {new Date(booking?.bookingDate).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="items-center gap-3">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                Rate Your Experience
              </Text>
              <View className="flex-row items-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= rating;
                  return (
                    <PressableScale
                      key={star}
                      onPress={() => setRating(star)}
                      haptic="selection"
                      accessibilityLabel={`${star} stars`}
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
                {rating} out of 5 stars
              </Text>
            </Card>
          </AnimatedEntry>

          <AnimatedEntry index={2}>
            <Card variant="raised" padding="lg">
              <Input
                label="Your Feedback"
                value={comment}
                onChangeText={(v) => {
                  setComment(v);
                  if (commentError) setCommentError('');
                }}
                placeholder="Tell us what you enjoyed or how the guide made your tour special..."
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
