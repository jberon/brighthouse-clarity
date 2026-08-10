import React from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useGetTodaySummary } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { CUSTOMER_ID, useSession } from '@/lib/session';
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  Screen,
  SectionLabel,
  SyntheticNote,
  severityColors,
  toneColors,
} from '@/components/ui';

function statusMeta(level: string, colors: ReturnType<typeof useColors>) {
  switch (level) {
    case 'action_required':
      return { label: 'Action needed', color: colors.destructive, background: '#981F2A14', icon: 'alert-octagon' as const };
    case 'attention':
      return { label: 'Worth a look', color: colors.warning, background: '#A95C0414', icon: 'alert-circle' as const };
    default:
      return { label: 'All steady', color: colors.success, background: '#115E5914', icon: 'check-circle' as const };
  }
}

export default function TodayScreen() {
  const colors = useColors();
  const { resetDemo, resetting } = useSession();
  const { data, isLoading, isError, refetch } = useGetTodaySummary(CUSTOMER_ID);

  const confirmReset = () => {
    if (Platform.OS === 'web') {
      resetDemo();
      return;
    }
    Alert.alert(
      'Reset the demo?',
      'This returns Linda’s synthetic world to its starting point.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => resetDemo() },
      ],
    );
  };

  const resetButton = (
    <Pressable
      onPress={confirmReset}
      disabled={resetting}
      hitSlop={10}
      style={({ pressed }) => ({ opacity: pressed || resetting ? 0.5 : 1, padding: 6 })}
      testID="button-reset-demo"
    >
      <Feather name="rotate-ccw" size={20} color={colors.mutedForeground} />
    </Pressable>
  );

  if (isLoading) {
    return (
      <Screen title="Today" right={resetButton} scroll={false}>
        <LoadingState label="Checking on your annuity…" />
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen title="Today" right={resetButton} scroll={false}>
        <ErrorState message="We couldn’t load your summary." onRetry={() => refetch()} />
      </Screen>
    );
  }

  const status = statusMeta(data.statusLevel, colors);

  const asOf = (() => {
    const d = new Date(data.lastUpdated);
    return Number.isNaN(d.getTime())
      ? data.lastUpdated
      : `As of ${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`;
  })();

  return (
    <Screen title={data.greeting} subtitle={asOf} right={resetButton}>
      {/* Status hero */}
      <Card tone="primary">
        <View style={styles.statusRow}>
          <Feather name={status.icon} size={18} color="#FCFBF9" />
          <Text style={styles.statusLabel}>{status.label}</Text>
        </View>
        <Text style={styles.heroHeadline}>{data.headline}</Text>
        <Text style={styles.heroSub}>{data.subheadline}</Text>
      </Card>

      {/* Income status */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{data.incomeStatus.headline}</Text>
            <Text style={[styles.cardDetail, { color: colors.mutedForeground }]}>{data.incomeStatus.detail}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.protectedAmount, { color: colors.secondary }]}>{data.incomeStatus.protectedAmount}</Text>
            <Text style={[styles.smallMuted, { color: colors.mutedForeground }]}>protected</Text>
          </View>
        </View>
      </Card>

      {/* Attention items */}
      {data.attentionItems.length > 0 ? (
        <>
          <SectionLabel>Needs your attention</SectionLabel>
          {data.attentionItems.map((item) => {
            const sev = severityColors(item.severity, colors);
            return (
              <Card key={item.id}>
                <Badge label={item.severity === 'urgent' ? 'Urgent' : item.severity === 'warning' ? 'Attention' : 'Good to know'} color={sev.color} background={sev.background} />
                <Text style={[styles.cardTitle, { color: colors.foreground, marginTop: 8 }]}>{item.title}</Text>
                <Text style={[styles.cardDetail, { color: colors.mutedForeground }]}>{item.detail}</Text>
                {item.dueDate ? (
                  <Text style={[styles.smallMuted, { color: sev.color, marginTop: 6 }]}>Due {item.dueDate}</Text>
                ) : null}
              </Card>
            );
          })}
        </>
      ) : null}

      {/* Next milestone */}
      <SectionLabel>Coming up</SectionLabel>
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{data.nextMilestone.title}</Text>
            <Text style={[styles.cardDetail, { color: colors.mutedForeground }]}>{data.nextMilestone.description}</Text>
          </View>
          <View style={[styles.daysPill, { backgroundColor: colors.muted }]}>
            <Text style={[styles.daysNumber, { color: colors.foreground }]}>{data.nextMilestone.daysAway}</Text>
            <Text style={[styles.smallMuted, { color: colors.mutedForeground }]}>days</Text>
          </View>
        </View>
        <Text style={[styles.smallMuted, { color: colors.mutedForeground, marginTop: 8 }]}>{data.nextMilestone.date}</Text>
      </Card>

      {/* Market context */}
      <Card>
        <View style={styles.statusRow}>
          <Feather name="shield" size={16} color={colors.secondary} />
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            {data.marketContext.indexName} · {data.marketContext.periodReturn}
          </Text>
        </View>
        <Text style={[styles.cardDetail, { color: colors.mutedForeground, marginTop: 6 }]}>{data.marketContext.narrative}</Text>
        <Text style={[styles.smallMuted, { color: colors.secondary, marginTop: 6 }]}>Shield rate {data.marketContext.shieldRate}</Text>
      </Card>

      {/* What changed */}
      {data.whatChanged.length > 0 ? (
        <>
          <SectionLabel>What changed</SectionLabel>
          {data.whatChanged.map((change) => {
            const tone = toneColors(change.tone, colors);
            return (
              <Card key={change.id}>
                <View style={styles.statusRow}>
                  <View style={[styles.toneDot, { backgroundColor: tone.color }]} />
                  <Text style={[styles.cardTitle, { color: colors.foreground, flex: 1 }]}>{change.title}</Text>
                </View>
                <Text style={[styles.cardDetail, { color: colors.mutedForeground, marginTop: 4 }]}>{change.detail}</Text>
              </Card>
            );
          })}
        </>
      ) : null}

      {/* Key values */}
      <SectionLabel>Your key numbers</SectionLabel>
      {data.keyValues.map((kv) => (
        <Card key={kv.id}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardDetail, { color: colors.mutedForeground, flex: 1 }]}>{kv.label}</Text>
            <Text style={[styles.keyValue, { color: colors.foreground }]}>{kv.value}</Text>
          </View>
          <Text style={[styles.smallMuted, { color: colors.mutedForeground, marginTop: 6 }]}>{kv.simpleTerms}</Text>
          {kv.isEstimate ? (
            <Text style={[styles.smallMuted, { color: colors.accent, marginTop: 4 }]}>Estimate</Text>
          ) : null}
        </Card>
      ))}

      {/* Ask the assistant */}
      <Pressable
        onPress={() => router.push('/(tabs)/assistant' as Href)}
        style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
        testID="button-ask-assistant"
      >
        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.statusRow}>
              <Feather name="message-circle" size={18} color={colors.secondary} />
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Have a question?</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.cardDetail, { color: colors.mutedForeground, marginTop: 4 }]}>
            Ask the document assistant — answers come only from your contract documents.
          </Text>
        </Card>
      </Pressable>

      <SyntheticNote label={data.prototypeLabel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusLabel: {
    color: '#FCFBF9',
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroHeadline: { color: '#FFFFFF', fontSize: 21, fontFamily: 'Inter_700Bold', marginTop: 10, lineHeight: 28 },
  heroSub: { color: '#FCFBF9CC', fontSize: 14, fontFamily: 'Inter_400Regular', marginTop: 6, lineHeight: 20 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', lineHeight: 21 },
  cardDetail: { fontSize: 13.5, fontFamily: 'Inter_400Regular', lineHeight: 19, marginTop: 2 },
  protectedAmount: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  smallMuted: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  daysPill: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  daysNumber: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  toneDot: { width: 8, height: 8, borderRadius: 4 },
  keyValue: { fontSize: 16, fontFamily: 'Inter_700Bold' },
});
