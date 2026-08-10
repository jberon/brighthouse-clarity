import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useListSharedExplainers } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { CUSTOMER_ID } from '@/lib/session';
import { Badge, Card, ErrorState, LoadingState, Screen, SyntheticNote } from '@/components/ui';

export default function ExplainersScreen() {
  const colors = useColors();
  const { data, isLoading, isError, refetch } = useListSharedExplainers(CUSTOMER_ID);

  if (isLoading) {
    return (
      <Screen title="From your advisor" scroll={false}>
        <LoadingState label="Loading shared explainers…" />
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title="From your advisor" scroll={false}>
        <ErrorState message="We couldn’t load your explainers." onRetry={() => refetch()} />
      </Screen>
    );
  }

  return (
    <Screen title="From your advisor" subtitle="Plain-language explainers, prepared for you">
      {data.items.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="inbox" size={28} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Nothing here yet. When your advisor shares an explainer, it will appear
            in this list.
          </Text>
        </View>
      ) : (
        data.items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => router.push(`/explainer/${item.id}` as Href)}
            style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
            testID={`link-explainer-${item.id}`}
          >
            <Card>
              <View style={styles.rowBetween}>
                <Badge
                  label={item.read ? 'Read' : 'New'}
                  color={item.read ? colors.mutedForeground : colors.accentForeground}
                  background={item.read ? colors.muted : colors.accent}
                />
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{item.title}</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                {item.advisorName} · {item.sharedAtLabel}
              </Text>
              {item.read && item.firstReadLabel ? (
                <Text style={[styles.meta, { color: colors.secondary, marginTop: 2 }]}>
                  First read {item.firstReadLabel}
                </Text>
              ) : null}
            </Card>
          </Pressable>
        ))
      )}
      <SyntheticNote label="Educational content prepared with your advisor — synthetic demonstration data only." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontFamily: 'Inter_600SemiBold', marginTop: 10, lineHeight: 22 },
  meta: { fontSize: 12.5, fontFamily: 'Inter_400Regular', marginTop: 6 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 60, paddingHorizontal: 24 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
});
