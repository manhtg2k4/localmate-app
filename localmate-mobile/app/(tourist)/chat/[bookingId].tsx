import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useSocket } from '../../../contexts/SocketContext';
import { useAuth } from '../../../contexts/AuthContext';
import { chatService } from '../../../services/chat.service';
import { bookingService } from '../../../services/booking.service';
import { radius, spacing, typography, useAppTheme } from '../../../lib/theme';
import {
  Badge,
  EmptyState,
  GlassHeader,
  PressableScale,
  Screen,
  SkeletonListItem,
} from '../../../components/ui';
import { goBack } from '../../../lib/navigation';

export default function ChatScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { t, language } = useLanguage();
  const { palette } = useAppTheme();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const { socket, isConnected, joinBookingRoom, leaveBookingRoom, sendTyping } = useSocket();
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const typingTimer = useRef<any>(null);

  // The sender gets the message from the REST reply AND from the socket broadcast: show it once.
  const appendMessage = useCallback((msg: any) => {
    setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const loadData = useCallback(async () => {
    if (!bookingId) return;
    try {
      const [msgsData, bookingData] = await Promise.all([
        chatService.getMessages(bookingId),
        bookingService.getById(bookingId),
      ]);
      setMessages(msgsData.data || []);
      setBooking(bookingData);
      await chatService.markRead(bookingId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) return;
    Promise.resolve().then(() => void loadData());
    joinBookingRoom(bookingId);
    socket?.on('message:new', (msg: any) => appendMessage(msg));
    socket?.on('typing:start', () => setIsTyping(true));
    socket?.on('typing:stop', () => setIsTyping(false));
    return () => {
      leaveBookingRoom(bookingId);
      socket?.off('message:new');
      socket?.off('typing:start');
      socket?.off('typing:stop');
    };
  }, [bookingId, joinBookingRoom, leaveBookingRoom, loadData, socket, appendMessage]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !booking || sending) return;
    const receiverId =
      user?._id === booking.touristId?._id ? booking.guideId?.userId?._id : booking.touristId?._id;
    setSending(true);
    try {
      const saved = await chatService.sendMessage(bookingId, { text: body, receiverId });
      appendMessage(saved);
      setText('');
      sendTyping(bookingId, false);
    } catch (err: any) {
      Alert.alert(t('common_error'), err.response?.data?.message || t('touristBooking_sendFailed'));
    } finally {
      setSending(false);
    }
  };

  const handleTyping = (value: string) => {
    setText(value);
    sendTyping(bookingId, true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => sendTyping(bookingId, false), 2000);
  };

  const peerName =
    user?._id === booking?.touristId?._id
      ? booking?.guideId?.userId?.fullName || t('touristBooking_guide')
      : booking?.touristId?.fullName || t('touristBooking_tourist');

  const canSend = Boolean(text.trim() && booking && !sending);

  return (
    <Screen
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => goBack('/(tourist)')}
          title={t('touristBooking_chatTitle')}
          subtitle={peerName}
          rightSlot={
            <Badge
              label={isConnected ? t('touristBooking_live') : t('touristBooking_connecting')}
              tone={isConnected ? 'success' : 'neutral'}
              dot
              size="sm"
            />
          }
        />
      }
      footer={
        <View
          className="flex-row items-center gap-2.5 px-screen-x py-3"
          style={{
            backgroundColor: palette.surface,
            borderTopWidth: 1,
            borderTopColor: palette.border,
          }}
        >
          <View
            className="flex-1 flex-row items-center rounded-control px-3.5 min-h-[48px] py-1.5"
            style={{
              backgroundColor: palette.surfaceRaised,
              borderWidth: 1,
              borderColor: palette.borderStrong,
            }}
          >
            <TextInput
              value={text}
              onChangeText={handleTyping}
              placeholder={t('touristBooking_typeMessage')}
              placeholderTextColor={palette.subtle}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              className="flex-1"
              style={[typography.body, { color: palette.foreground, paddingVertical: 0 }]}
            />
          </View>
          <PressableScale
            onPress={handleSend}
            disabled={!canSend}
            haptic="medium"
            accessibilityLabel={t('touristBooking_sendMessage')}
            className="h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: canSend ? palette.primaryRole : palette.neutral[300],
              opacity: canSend ? 1 : 0.6,
            }}
          >
            <Send size={18} color={palette.onHero} strokeWidth={2} />
          </PressableScale>
        </View>
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-3">
          <SkeletonListItem />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            paddingHorizontal: spacing.screenX,
            paddingVertical: spacing.base,
            flexGrow: 1,
          }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <EmptyState
              title={t('touristBooking_startConversation')}
              description={t('touristBooking_startConversationDesc')}
            />
          }
          ListFooterComponent={
            isTyping ? (
              <View className="flex-row items-center gap-2 py-2">
                <ActivityIndicator size="small" color={palette.primaryRole} />
                <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                  {t('touristBooking_isTyping', { name: peerName })}
                </Text>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isMe = item.senderId?._id === user?._id || item.senderId === user?._id;
            return (
              <View
                className="mb-3 flex-row"
                style={{ justifyContent: isMe ? 'flex-end' : 'flex-start' }}
              >
                <View
                  style={{
                    maxWidth: '78%',
                    padding: 13,
                    borderRadius: radius.lg,
                    borderBottomRightRadius: isMe ? 4 : radius.lg,
                    borderBottomLeftRadius: isMe ? radius.lg : 4,
                    backgroundColor: isMe ? palette.primaryRole : palette.surfaceRaised,
                    borderWidth: isMe ? 0 : 1,
                    borderColor: palette.border,
                  }}
                >
                  {!isMe ? (
                    <Text className="mb-1 text-caption font-semibold text-muted-foreground">
                      {item.senderId?.fullName || peerName}
                    </Text>
                  ) : null}
                  <Text
                    style={[
                      typography.callout,
                      { color: isMe ? palette.onHero : palette.foreground },
                    ]}
                  >
                    {item.text}
                  </Text>
                  <Text
                    className="mt-1 text-right"
                    style={[
                      typography.overline,
                      typography.numeric,
                      {
                        fontSize: 10,
                        letterSpacing: 0.2,
                        textTransform: 'none',
                        color: isMe ? palette.primary[100] : palette.subtle,
                      },
                    ]}
                  >
                    {new Date(item.createdAt).toLocaleTimeString(language === 'vi' ? 'vi-VN' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </Screen>
  );
}
