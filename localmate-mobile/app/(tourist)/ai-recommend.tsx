import React, { type ComponentRef, useRef, useState } from 'react';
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
import { goBack } from '../../lib/navigation';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

const FAQ_KEYS = ['authProfile_faq1', 'authProfile_faq2', 'authProfile_faq3', 'authProfile_faq4'];

export default function AiRecommendScreen() {
  const { language, t } = useLanguage();
  const { palette } = useAppTheme();
  const timeLocale = language === 'vi' ? 'vi-VN' : 'en-US';
  const nowLabel = () => new Date().toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'bot',
      text: t('authProfile_botWelcome'),
      timestamp: nowLabel(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const sendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: nowLabel(),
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
        text: data?.response || data?.message || t('authProfile_botAck'),
        timestamp: nowLabel(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: t('authProfile_botError'),
        timestamp: nowLabel(),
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
          onBack={() => goBack('/(tourist)')}
          title={t('authProfile_chatTitle')}
          subtitle={t('authProfile_chatSubtitle')}
          rightSlot={<Badge label={t('authProfile_chatOnline')} tone="success" dot size="sm" />}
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
              placeholder={t('authProfile_chatPlaceholder')}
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
            accessibilityLabel={t('authProfile_sendMessage')}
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
              {t('authProfile_popularQuestions')}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {FAQ_KEYS.map((key) => (
              <Badge
                key={key}
                label={t(key)}
                tone="outline"
                size="md"
                onPress={() => void sendMessage(t(key))}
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
              <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                {t('authProfile_botTyping')}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
