import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Dropdown } from '../components/Dropdown';
import { createSession, listSessions } from '../api';
import { getGame } from '../games';
import { formatSessionTime } from '../dates';
import { confirm } from '../dialog';
import { colors, radii, spacing } from '../theme';

/** Ticket counts on offer. The server refuses anything above 20. */
const TICKET_OPTIONS = Array.from({ length: 20 }, (_, i) => i + 1);

/**
 * A game's sessions — one per visit to the store.
 *
 * The ticket count is asked for once, when a session is created. Opening an
 * existing session never asks again: its numbers were drawn and stored at
 * creation, so there is nothing left to decide.
 */
export function GameScreen({ route, navigation }) {
  const game = getGame(route.params?.gameId);

  const [sessions, setSessions] = useState([]);
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!game) return;
    setLoading(true);
    setError(null);
    try {
      setSessions(await listSessions(game.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [game]);

  // Reloads when returning from a session, so a newly created one appears in
  // the list rather than only after a manual pull.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const addSession = useCallback(async () => {
    const ok = await confirm({
      title: `Start a session with ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}?`,
      message: 'New numbers are drawn once and kept for this session.',
      confirmText: 'Yes',
    });
    if (!ok) return;

    setCreating(true);
    setError(null);
    try {
      const { session } = await createSession(game.id, tickets);
      navigation.navigate('Session', {
        gameId: game.id,
        sessionId: session.id,
        title: formatSessionTime(session.createdAt),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }, [game, tickets, navigation]);

  if (!game) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Unknown game.</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      data={sessions}
      keyExtractor={(s) => s.id}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />
      }
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.tagline}>{game.tagline}</Text>

          <View style={styles.controls}>
            <Dropdown
              label="Tickets purchased"
              value={tickets}
              options={TICKET_OPTIONS}
              onChange={setTickets}
              disabled={creating}
            />

            <TouchableOpacity
              style={[styles.add, creating && styles.addBusy]}
              onPress={addSession}
              disabled={creating}
              accessibilityRole="button"
              accessibilityLabel={`Add a session with ${tickets} tickets`}
            >
              <Text style={styles.addText}>{creating ? '…' : 'Add session'}</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {sessions.length ? (
            <Text style={styles.sectionTitle}>
              {sessions.length} session{sessions.length === 1 ? '' : 's'}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xl }} />
        ) : (
          <Text style={styles.empty}>
            No sessions yet. Choose how many tickets you bought and add one.
          </Text>
        )
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.session}
          activeOpacity={0.85}
          onPress={() =>
            navigation.navigate('Session', {
              gameId: game.id,
              sessionId: item.id,
              title: formatSessionTime(item.createdAt),
            })
          }
          accessibilityRole="button"
        >
          <View style={styles.sessionText}>
            <Text style={styles.sessionTime}>{formatSessionTime(item.createdAt)}</Text>
            <Text style={styles.sessionMeta}>
              {item.tickets} {item.tickets === 1 ? 'ticket' : 'tickets'}
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.bg },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  header: { gap: spacing.lg, paddingBottom: spacing.lg },
  tagline: { fontSize: 14, color: colors.textMuted },
  controls: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  add: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
  },
  addBusy: { opacity: 0.6 },
  addText: { color: '#0C1020', fontSize: 16, fontWeight: '800' },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  session: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sessionText: { gap: 2, flexShrink: 1 },
  sessionTime: { fontSize: 16, fontWeight: '700', color: colors.text },
  sessionMeta: { fontSize: 13, color: colors.textMuted },
  chevron: { color: colors.accent, fontSize: 22, fontWeight: '700' },
  empty: {
    color: colors.textFaint,
    fontSize: 14,
    textAlign: 'center',
    paddingTop: spacing.xl,
    lineHeight: 20,
  },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
