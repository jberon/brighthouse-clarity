import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import colorTokens from '@/constants/colors';

export const RADIUS = colorTokens.radius;

export function useHeaderTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'web' ? 67 : insets.top;
}

/** Scrollable screen shell with a calm custom header. */
export function Screen({
  title,
  subtitle,
  right,
  children,
  scroll = true,
  onBack,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  onBack?: () => void;
}) {
  const colors = useColors();
  const topInset = useHeaderTopInset();

  const header = (
    <View
      style={[
        styles.header,
        { paddingTop: topInset + 12, borderBottomColor: colors.border, backgroundColor: colors.background },
      ]}
    >
      <View style={styles.headerRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            style={({ pressed }) => [styles.backButton, { opacity: pressed ? 0.6 : 1 }]}
            testID="button-back"
          >
            <Feather name="chevron-left" size={26} color={colors.foreground} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );

  if (!scroll) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {header}
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {header}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {children}
        <View style={{ height: Platform.OS === 'web' ? 118 : 96 }} />
      </ScrollView>
    </View>
  );
}

export function Card({
  children,
  style,
  tone,
}: {
  children: React.ReactNode;
  style?: object;
  tone?: 'default' | 'primary';
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tone === 'primary' ? colors.primary : colors.card,
          borderColor: tone === 'primary' ? colors.primary : colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
      {children}
    </Text>
  );
}

export function Badge({
  label,
  color,
  background,
}: {
  label: string;
  color: string;
  background: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/** Small synthetic-data disclaimer strip. */
export function SyntheticNote({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.syntheticRow}>
      <Feather name="info" size={12} color={colors.mutedForeground} />
      <Text style={[styles.syntheticText, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.centerFill}>
      <ActivityIndicator color={colors.primary} />
      {label ? (
        <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{label}</Text>
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.centerFill}>
      <Feather name="alert-circle" size={28} color={colors.destructive} />
      <Text style={[styles.stateText, { color: colors.foreground }]}>{message}</Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
          testID="button-retry"
        >
          <Text style={{ color: colors.primaryForeground, fontFamily: 'Inter_600SemiBold' }}>
            Try again
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function toneColors(
  tone: 'positive' | 'neutral' | 'caution' | string,
  colors: ReturnType<typeof useColors>,
): { color: string; background: string } {
  switch (tone) {
    case 'positive':
      return { color: colors.success, background: '#115E5914' };
    case 'caution':
      return { color: colors.warning, background: '#A95C0414' };
    default:
      return { color: colors.mutedForeground, background: colors.muted };
  }
}

export function severityColors(
  severity: 'info' | 'warning' | 'urgent' | string,
  colors: ReturnType<typeof useColors>,
): { color: string; background: string } {
  switch (severity) {
    case 'urgent':
      return { color: colors.destructive, background: '#981F2A14' };
    case 'warning':
      return { color: colors.warning, background: '#A95C0414' };
    default:
      return { color: colors.info, background: '#115E5914' };
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButton: { marginLeft: -8, marginRight: 2 },
  headerTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', letterSpacing: -0.4 },
  headerSubtitle: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 2 },
  scrollContent: { padding: 20, gap: 14 },
  card: {
    borderRadius: RADIUS + 4,
    borderWidth: 1,
    padding: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: -4,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  syntheticRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 2,
  },
  syntheticText: { fontSize: 11, fontFamily: 'Inter_400Regular', flex: 1 },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 32,
    minHeight: 240,
  },
  stateText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  retryButton: {
    borderRadius: RADIUS,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 4,
  },
});
