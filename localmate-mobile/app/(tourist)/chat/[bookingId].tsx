import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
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

export default function ChatScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { palette } = useAppTheme();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const { socket, isConnected, joinBookingRoom, leaveBookingRoom, sendMessage, sendTyping } =
    useSocket();
  const { user } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const typingTimer = useRef<any>(null);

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
    socket?.on('message:new', (msg: any) => {
      setMessages((prev) => [...prev, msg]);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    socket?.on('typing:start', () => setIsTyping(true));
    socket?.on('typing:stop', () => setIsTyping(false));
    return () => {
      leaveBookingRoom(bookingId);
      socket?.off('message:new');
      socket?.off('typing:start');
      socket?.off('typing:stop');
    };
  }, [bookingId, joinBookingRoom, leaveBookingRoom, loadData, socket]);

  const handleSend = () => {
    if (!text.trim() || !booking) return;
    const receiverId =
      user?._id === booking.touristId?._id ? booking.guideId?.userId?._id : booking.touristId?._id;
    sendMessage(bookingId, { text, receiverId });
    setText('');
    sendTyping(bookingId, false);
  };

  const handleTyping = (value: string) => {
    setText(value);
    sendTyping(bookingId, true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => sendTyping(bookingId, false), 2000);
  };

  const peerName =
    user?._id === booking?.touristId?._id
      ? booking?.guideId?.userId?.fullName || 'Guide'
      : booking?.touristId?.fullName || 'Tourist';

  const canSend = Boolean(text.trim() && booking);

  return (
    <Screen
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => router.back()}
          title="Chat"
          subtitle={peerName}
          rightSlot={
            <Badge
              label={isConnected ? 'Live' : 'Connecting'}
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
            className="flex-1 flex-row items-center rounded-control px-3.5 h-12"
            style={{
              backgroundColor: palette.surfaceRaised,
              borderWidth: 1,
              borderColor: palette.borderStrong,
            }}
          >
            <TextInput
              value={text}
              onChangeText={handleTyping}
              placeholder="Type a message..."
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
            accessibilityLabel="Send message"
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
              title="Start the conversation"
              description="Say hello and coordinate your tour meeting point."
            />
          }
          ListFooterComponent={
            isTyping ? (
              <View className="flex-row items-center gap-2 py-2">
                <ActivityIndicator size="small" color={palette.primaryRole} />
                <Text className="text-caption text-muted-foreground">
                  {peerName} is typing...
                </Text>
              </View>
            ) : null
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
                    {new Date(item.createdAt).toLocaleTimeString([], {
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
