import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useGetTransitionCenter } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { CUSTOMER_ID } from '@/lib/session';
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  Screen,
  SectionLabel,
  SyntheticNote,
  toneColors,
} from '@/components/ui';

export default function TransitionScreen() {
  const colors = useColors();
  const { data, isLoading, isError, refetch } = useGetTransitionCenter(CUSTOMER_ID);

  if (isLoading) {
    return (
      <Screen title="Ownership change" scroll={false}>
        <LoadingState label="Loading the timeline…" />
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title="Ownership change" scroll={false}>
        <ErrorState message="We couldn’t load the transition center." onRetry={() => refetch()} />
      </Screen>
    );
  }

  return (
    <Screen title="Ownership change" subtitle={data.asOfLabel}>
      <Card tone="primary">
        <Badge label={data.statusBadge} color="#0A192F" background="#FCFBF9" />
        <Text style={styles.heroHeadline}>{data.headline}</Text>
        <Text style={styles.heroSub}>{data.subheadline}</Text>
      </Card>

      {/* What stays the same */}
      <SectionLabel>What stays the same</SectionLabel>
      <Card>
        {data.whatStaysTheSame.map((line, i) => (
          <View key={i} style={[styles.sameRow, i > 0 && { marginTop: 10 }]}>
            <Feather name="check" size={16} color={colors.secondary} style={{ marginTop: 2 }} />
            <Text style={[styles.sameText, { color: colors.foreground }]}>{line}</Text>
          </View>
        ))}
      </Card>

      {/* Timeline */}
      <SectionLabel>Timeline</SectionLabel>
      <Card>
        {data.timeline.map((m, i) => {
          const isDone = m.status === 'done';
          const isCurrent = m.status === 'current';
          const dotColor = isDone ? colors.secondary : isCurrent ? colors.accent : colors.border;
          return (
            <View key={m.id} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, { backgroundColor: dotColor }, isCurrent && styles.timelineDotCurrent]} />
                {i < data.timeline.length - 1 ? (
                  <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                ) : null}
              </View>
              <View style={styles.timelineBody}>
                <Text style={[styles.timelineDate, { color: isCurrent ? colors.accent : colors.mutedForeground }]}>
                  {m.dateLabel}
                  {isCurrent ? '  ·  now' : ''}
                </Text>
                <Text style={[styles.timelineTitle, { color: colors.foreground }]}>{m.title}</Text>
                <Text style={[styles.timelineDetail, { color: colors.mutedForeground }]}>{m.detail}</Text>
              </View>
            </View>
          );
        })}
      </Card>

      {/* Common questions */}
      <SectionLabel>Common questions</SectionLabel>
      {data.explainers.map((ex) => (
        <Card key={ex.id}>
          <Text style={[styles.question, { color: colors.foreground }]}>{ex.question}</Text>
          <Text style={[styles.answer, { color: colors.mutedForeground }]}>{ex.answer}</Text>
          <View style={styles.sourceRow}>
            <Feather name="file-text" size={13} color={colors.secondary} />
            <Text style={[styles.sourceText, { color: colors.mutedForeground }]}>
              {ex.source.documentTitle} · {ex.source.sectionTitle}
            </Text>
          </View>
        </Card>
      ))}

      {/* Change feed */}
      {data.changeFeed.length > 0 ? (
        <>
          <SectionLabel>Recent updates</SectionLabel>
          {data.changeFeed.map((change) => {
            const tone = toneColors(change.tone, colors);
            return (
              <Card key={change.id}>
                <View style={styles.feedHeader}>
                  <View style={[styles.toneDot, { backgroundColor: tone.color }]} />
                  <Text style={[styles.feedDate, { color: colors.mutedForeground }]}>{change.dateLabel}</Text>
                </View>
                <Text style={[styles.timelineTitle, { color: colors.foreground, marginTop: 4 }]}>{change.title}</Text>
                <Text style={[styles.timelineDetail, { color: colors.mutedForeground }]}>{change.detail}</Text>
              </Card>
            );
          })}
        </>
      ) : null}

      {/* Who to talk to */}
      <SectionLabel>{data.handoff.title}</SectionLabel>
      <Card>
        <Text style={[styles.answer, { color: colors.mutedForeground, marginTop: 0 }]}>{data.handoff.detail}</Text>
        <View style={[styles.contactRow, { borderTopColor: colors.border }]}>
          <Feather name="user" size={16} color={colors.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.contactName, { color: colors.foreground }]}>{data.handoff.advisorName}</Text>
            <Text style={[styles.sourceText, { color: colors.mutedForeground }]}>
              {data.handoff.advisorFirm} · {data.handoff.advisorPhone}
            </Text>
          </View>
        </View>
        <View style={[styles.contactRow, { borderTopColor: colors.border }]}>
          <Feather name="phone" size={16} color={colors.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.contactName, { color: colors.foreground }]}>{data.handoff.servicePhone}</Text>
            <Text style={[styles.sourceText, { color: colors.mutedForeground }]}>{data.handoff.serviceHours}</Text>
          </View>
        </View>
      </Card>

      <SyntheticNote label={data.prototypeLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroHeadline: { color: '#FFFFFF', fontSize: 20, fontFamily: 'Inter_700Bold', marginTop: 12, lineHeight: 27 },
  heroSub: { color: '#FCFBF9CC', fontSize: 14, fontFamily: 'Inter_400Regular', marginTop: 6, lineHeight: 20 },
  sameRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  sameText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 20, flex: 1 },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineRail: { alignItems: 'center', width: 16 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  timelineDotCurrent: { width: 14, height: 14, borderRadius: 7, marginTop: 3 },
  timelineLine: { width: 2, flex: 1, marginVertical: 4 },
  timelineBody: { flex: 1, paddingBottom: 18 },
  timelineDate: { fontSize: 12, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.4, textTransform: 'uppercase' },
  timelineTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginTop: 3, lineHeight: 21 },
  timelineDetail: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 19, marginTop: 2 },
  question: { fontSize: 15, fontFamily: 'Inter_600SemiBold', lineHeight: 21 },
  answer: { fontSize: 13.5, fontFamily: 'Inter_400Regular', lineHeight: 20, marginTop: 6 },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  sourceText: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  feedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  feedDate: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  toneDot: { width: 8, height: 8, borderRadius: 4 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  contactName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
