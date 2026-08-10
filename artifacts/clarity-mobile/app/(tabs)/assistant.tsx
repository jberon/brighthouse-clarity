import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChatMessage,
  getGetConversationQueryKey,
  useCreateConversation,
  useGetConversation,
  useGetTodaySummary,
  useListConversations,
  useSendMessage,
} from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { CUSTOMER_ID } from '@/lib/session';
import { RADIUS, Screen } from '@/components/ui';

export default function AssistantScreen() {
  const { data: conversations, isLoading: listLoading } = useListConversations(CUSTOMER_ID);
  const createConv = useCreateConversation();
  const [convId, setConvId] = useState<string | null>(null);
  const creatingRef = useRef(false);

  useEffect(() => {
    if (listLoading || !conversations || convId) return;
    if (conversations.length > 0) {
      setConvId(conversations[0].id);
    } else if (!creatingRef.current) {
      creatingRef.current = true;
      createConv.mutate(
        { customerId: CUSTOMER_ID, data: {} },
        {
          onSuccess: (data) => setConvId(data.id),
          onSettled: () => {
            creatingRef.current = false;
          },
        },
      );
    }
  }, [listLoading, conversations, convId, createConv]);

  return (
    <Screen
      title="Assistant"
      subtitle="Answers come only from your contract documents"
      scroll={false}
    >
      {convId ? (
        <Chat convId={convId} />
      ) : (
        <View style={styles.centerFill}>
          <ActivityIndicator />
        </View>
      )}
    </Screen>
  );
}

function Chat({ convId }: { convId: string }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: conv } = useGetConversation(convId, {
    query: { queryKey: getGetConversationQueryKey(convId), refetchInterval: 5000 },
  });
  const { data: today } = useGetTodaySummary(CUSTOMER_ID);
  const sendMsg = useSendMessage();
  const [input, setInput] = useState('');

  const messages = useMemo(() => {
    const list = conv?.messages ?? [];
    return [...list].reverse(); // inverted FlatList
  }, [conv?.messages]);

  const send = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || sendMsg.isPending) return;
    setInput('');
    sendMsg.mutate(
      { conversationId: convId, data: { content: trimmed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
        },
      },
    );
  };

  const suggestions = today?.suggestedQuestions ?? [];
  const bottomPad = Platform.OS === 'web' ? 118 : 90 + insets.bottom;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <FlatList
        inverted
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 8, gap: 10 }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollEnabled={messages.length > 0}
        ListHeaderComponent={
          sendMsg.isPending ? (
            <View style={[styles.typingRow]}>
              <ActivityIndicator size="small" color={colors.mutedForeground} />
              <Text style={[styles.typingText, { color: colors.mutedForeground }]}>
                Checking your documents…
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Feather name="shield" size={26} color={colors.secondary} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              Ask about your annuity
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Every answer is grounded in your verified contract documents, with
              citations. Educational only — never advice.
            </Text>
            {suggestions.length > 0 ? (
              <View style={styles.chips}>
                {suggestions.slice(0, 4).map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => send(q)}
                    style={({ pressed }) => [
                      styles.chip,
                      { borderColor: colors.border, backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
                    ]}
                    testID={`chip-suggestion`}
                  >
                    <Text style={[styles.chipText, { color: colors.foreground }]}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        }
      />
      <View
        style={[
          styles.inputBar,
          {
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            paddingBottom: bottomPad,
          },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about your contract…"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.input,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground },
          ]}
          multiline
          testID="input-assistant"
        />
        <Pressable
          onPress={() => send(input)}
          disabled={!input.trim() || sendMsg.isPending}
          style={({ pressed }) => [
            styles.sendButton,
            {
              backgroundColor: input.trim() && !sendMsg.isPending ? colors.primary : colors.muted,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          testID="button-send"
        >
          <Feather
            name="arrow-up"
            size={20}
            color={input.trim() && !sendMsg.isPending ? colors.primaryForeground : colors.mutedForeground}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const colors = useColors();
  const isUser = message.role === 'user';

  return (
    <View style={[styles.bubbleRow, isUser && { justifyContent: 'flex-end' }]}>
      <View
        style={[
          styles.bubble,
          isUser
            ? { backgroundColor: colors.primary, borderBottomRightRadius: 4 }
            : {
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                borderBottomLeftRadius: 4,
              },
        ]}
      >
        {message.refused ? (
          <View style={styles.refusedRow}>
            <Feather name="alert-circle" size={13} color={colors.warning} />
            <Text style={[styles.refusedLabel, { color: colors.warning }]}>
              Outside what I can help with
            </Text>
          </View>
        ) : null}
        <Text
          style={[
            styles.bubbleText,
            { color: isUser ? colors.primaryForeground : colors.foreground },
          ]}
        >
          {message.content}
        </Text>
        {!isUser && message.citations.length > 0 ? (
          <View style={[styles.citations, { borderTopColor: colors.border }]}>
            {message.citations.map((c, i) => (
              <View key={`${c.documentId}-${i}`} style={styles.citationRow}>
                <Feather name="file-text" size={12} color={colors.secondary} />
                <Text style={[styles.citationText, { color: colors.mutedForeground }]} numberOfLines={2}>
                  {c.documentTitle} · {c.sectionTitle}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {!isUser && message.confidence ? (
          <Text style={[styles.confidence, { color: colors.mutedForeground }]}>
            Confidence: {message.confidence}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '86%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleText: { fontSize: 14.5, fontFamily: 'Inter_400Regular', lineHeight: 21 },
  refusedRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  refusedLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.3 },
  citations: { marginTop: 8, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  citationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  citationText: { fontSize: 11.5, fontFamily: 'Inter_400Regular', flex: 1 },
  confidence: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 6 },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  typingText: { fontSize: 12.5, fontFamily: 'Inter_400Regular' },
  emptyChat: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 40,
    paddingHorizontal: 20,
    transform: [{ scaleY: -1 }], // counteract inverted list
  },
  emptyTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  emptySub: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 19 },
  chips: { gap: 8, marginTop: 12, alignSelf: 'stretch' },
  chip: { borderWidth: 1, borderRadius: RADIUS + 4, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { fontSize: 13.5, fontFamily: 'Inter_500Medium' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 14.5,
    fontFamily: 'Inter_400Regular',
    maxHeight: 110,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
