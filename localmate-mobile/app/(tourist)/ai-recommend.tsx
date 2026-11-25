import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Bot, Send, Sparkles } from 'lucide-react-native';
import { aiService } from '../../services/ai.service';
import { useLanguage } from '../../contexts/LanguageContext';
import { radius, spacing, typography, useAppTheme } from '../../lib/theme';
import {
  Badge,
  GlassHeader,
  IconTile,
  PressableScale,
  Screen,
} from '../../components/ui';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

const FAQ_CHIPS = [
  'Làm sao để đặt tour?',
  'Chính sách hủy tour & hoàn tiền?',
  'Thanh toán qua hình thức nào?',
  'An toàn & Bảo mật HDV?',
];

export default function AiRecommendScreen() {
  const { language } = useLanguage();
  const { palette } = useAppTheme();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'bot',
      text:
        language === 'vi'
          ? 'Xin chào! Tôi là Trợ lý AI LocalMate (kết nối n8n Chatbot). Tôi có thể giúp gì cho bạn về chuyến đi, hướng dẫn viên hay chính sách đặt tour?'
          : 'Hello! I am your LocalMate Assistant (n8n Chatbot). How can I help you regarding your trip or local guide bookings?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const sendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setLoading(true);

    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const data = await aiService.sendChatbotMessage(text.trim(), language);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: data?.response || data?.message || 'Tôi đã ghi nhận yêu cầu của bạn.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: 'Rất tiếc, đã có lỗi kết nối. Vui lòng thử lại sau.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const canSend = !loading && Boolean(inputText.trim());

  return (
    <Screen
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <GlassHeader
          onBack={() => router.back()}
          title="n8n Support Chatbot"
          subtitle="Trợ lý Hỗ trợ Du lịch 24/7"
          rightSlot={<Badge label="n8n Online" tone="success" dot size="sm" />}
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
              placeholder="Nhập câu hỏi hỗ trợ..."
              placeholderTextColor={palette.subtle}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => void sendMessage()}
              returnKeyType="send"
              className="flex-1"
              style={[typography.body, { color: palette.foreground, paddingVertical: 0 }]}
            />
          </View>

          <PressableScale
            onPress={() => void sendMessage()}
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
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{
          paddingHorizontal: spacing.screenX,
          paddingTop: spacing.base,
          paddingBottom: spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Quick FAQ Chips */}
        <View className="mb-4 gap-2">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={palette.accentRole} strokeWidth={2} />
            <Text className="text-caption font-semibold text-muted-foreground">
              Câu hỏi phổ biến
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {FAQ_CHIPS.map((faq, idx) => (
              <Badge
                key={idx}
                label={faq}
                tone="outline"
                size="md"
                onPress={() => void sendMessage(faq)}
              />
            ))}
          </View>
        </View>

        {/* Chat Messages */}
        <View className="gap-3">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <View
                key={msg.id}
                className="flex-row items-end gap-2"
                style={{ justifyContent: isUser ? 'flex-end' : 'flex-start' }}
              >
                {!isUser ? <IconTile icon={Bot} tone="primary" size="sm" shape="round" /> : null}
                <View
                  style={{
                    maxWidth: '80%',
                    padding: 13,
                    borderRadius: radius.lg,
                    borderBottomRightRadius: isUser ? 4 : radius.lg,
                    borderBottomLeftRadius: isUser ? radius.lg : 4,
                    backgroundColor: isUser ? palette.primaryRole : palette.surfaceRaised,
                    borderWidth: isUser ? 0 : 1,
                    borderColor: palette.border,
                  }}
                >
                  <Text
                    style={[
                      typography.callout,
                      { color: isUser ? palette.onHero : palette.foreground },
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text
                    className="mt-1 self-end"
                    style={[
                      typography.overline,
                      typography.numeric,
                      {
                        fontSize: 10,
                        letterSpacing: 0.2,
                        textTransform: 'none',
                        color: isUser ? palette.primary[100] : palette.subtle,
                      },
                    ]}
                  >
                    {msg.timestamp}
                  </Text>
                </View>
              </View>
            );
          })}

          {loading ? (
            <View className="flex-row items-center gap-2 py-1">
              <ActivityIndicator size="small" color={palette.primaryRole} />
              <Text className="text-caption text-muted-foreground">
                n8n Bot đang soạn tin nhắn...
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
