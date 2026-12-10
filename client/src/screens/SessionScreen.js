import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { TicketCard } from '../components/TicketCard';
import { getSession } from '../api';
import { formatSessionDate, formatSessionTime } from '../dates';
import { colors, radii, spacing } from '../theme';

/**
 * One session's tickets.
 *
 * Read-only by design: the numbers were drawn and stored when the session was
 * created, so there's no ticket count to choose and no way to redraw. Coming
 * back here always shows the same thing.
 */
export function SessionScreen({ route }) {
  const { gameId, sessionId } = route.params ?? {};

  const [session, setSession] = useState(null);
  const [draw, setDraw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSession(gameId, sessionId);
      setSession(data.session);
      setDraw(data.draw ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [gameId, sessionId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !session) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <TouchableOpacity style={styles.retry} onPress={load} accessibilityRole="button">
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.date}>{formatSessionDate(session?.createdAt)}</Text>
        <Text style={styles.meta}>
          {formatSessionTime(session?.createdAt)} · {session?.tickets}{' '}
          {session?.tickets === 1 ? 'ticket' : 'tickets'}
        </Text>
      </View>

      <View style={styles.tickets}>
        {draw.map((ticket) => (
          <TicketCard
            key={ticket.ticketNumber}
            number={ticket.ticketNumber}
            lines={ticket.numbers}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.bg },
  content: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.xxl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  header: { gap: 4 },
  date: { fontSize: 24, fontWeight: '800', color: colors.text },
  meta: { fontSize: 14, color: colors.textMuted },
  tickets: { gap: spacing.lg },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retry: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
  },
  retryText: { color: colors.accent, fontWeight: '700', fontSize: 15 },
});
