import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import {
  getGetSharedExplainerQueryKey,
  useGetSharedExplainer,
} from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { CUSTOMER_ID } from '@/lib/session';
import { Card, ErrorState, LoadingState, Screen, SectionLabel, SyntheticNote } from '@/components/ui';

export default function ExplainerDetailScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Opening this endpoint records the read receipt server-side and surfaces
  // on the advisor's live activity feed — no extra client call needed.
  const { data, isLoading, isError, refetch } = useGetSharedExplainer(
    CUSTOMER_ID,
    id ?? '',
    {
      query: {
        queryKey: getGetSharedExplainerQueryKey(CUSTOMER_ID, id ?? ''),
        enabled: !!id,
        staleTime: Infinity,
        refetchOnWindowFocus: false,
      },
    },
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/explainers' as Href);
  };

  if (isLoading) {
    return (
      <Screen title="Explainer" onBack={goBack} scroll={false}>
        <LoadingState label="Opening…" />
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title="Explainer" onBack={goBack} scroll={false}>
        <ErrorState message="We couldn’t open this explainer." onRetry={() => refetch()} />
      </Screen>
    );
  }

  return (
    <Screen title={data.topic} subtitle={data.sharedAtLabel} onBack={goBack}>
      <Text style={[styles.title, { color: colors.foreground }]}>{data.title}</Text>

      <Card>
        <Text style={[styles.body, { color: colors.foreground }]}>{data.body}</Text>
      </Card>

      <SectionLabel>Prepared by</SectionLabel>
      <Card>
        <View style={styles.row}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Feather name="user" size={18} color={colors.primaryForeground} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.foreground }]}>{data.preparedBy.name}</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {data.preparedBy.roleLabel} · {data.preparedBy.firm}
            </Text>
            <Text style={[styles.meta, { color: colors.secondary, marginTop: 2 }]}>{data.preparedBy.phone}</Text>
          </View>
        </View>
      </Card>

      {data.sources.length > 0 ? (
        <>
          <SectionLabel>Where this comes from</SectionLabel>
          <Card>
            {data.sources.map((src, i) => (
              <View
                key={`${src.documentId}-${i}`}
                style={[
                  styles.sourceRow,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                ]}
              >
                <Feather name="file-text" size={15} color={colors.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sourceTitle, { color: colors.foreground }]}>{src.documentTitle}</Text>
                  <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                    {src.sectionTitle}
                    {src.page ? ` · p. ${src.page}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {data.disclosures.length > 0 ? (
        <>
          <SectionLabel>Important information</SectionLabel>
          <Card style={{ backgroundColor: colors.muted, borderColor: colors.border }}>
            {data.disclosures.map((d, i) => (
              <Text
                key={i}
                style={[styles.disclosure, { color: colors.mutedForeground }, i > 0 && { marginTop: 8 }]}
              >
                {d}
              </Text>
            ))}
          </Card>
        </>
      ) : null}

      <SyntheticNote label={data.syntheticLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontFamily: 'Inter_700Bold', lineHeight: 27 },
  body: { fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 23 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  meta: { fontSize: 12.5, fontFamily: 'Inter_400Regular', marginTop: 2 },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  sourceTitle: { fontSize: 13.5, fontFamily: 'Inter_500Medium' },
  disclosure: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
});
