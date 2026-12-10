import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameCard } from '../components/GameCard';
import { GAMES } from '../games';
import { pacificLongDate } from '../dates';
import { useAuth } from '../auth/AuthContext';
import { confirm } from '../dialog';
import { colors, radii, spacing } from '../theme';

/** The list of games. Tapping one opens its draw. */
export function GamesScreen({ navigation }) {
  // This screen hides the navigation header, so nothing is holding its content
  // clear of the status bar and notch — the inset has to be applied by hand.
  const insets = useSafeAreaInsets();
  const { email, signOut } = useAuth();

  const confirmSignOut = async () => {
    const ok = await confirm({
      title: 'Sign out?',
      message: email ?? '',
      confirmText: 'Sign out',
    });
    if (ok) signOut();
  };

  return (
    <FlatList
      style={styles.screen}
      data={GAMES}
      keyExtractor={(game) => game.id}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Daily draw</Text>
          <Text style={styles.title}>Numbers</Text>
          <Text style={styles.date}>{pacificLongDate()} · Pacific</Text>

          {/* Which account is signed in matters here: sessions belong to a
              person, so seeing an empty list is only meaningful alongside
              knowing who you are. */}
          <View style={styles.account}>
            <Text style={styles.email} numberOfLines={1}>
              {email ?? 'Signed in'}
            </Text>
            <TouchableOpacity
              style={styles.signOut}
              onPress={confirmSignOut}
              accessibilityRole="button"
              accessibilityLabel={`Sign out of ${email ?? 'this account'}`}
            >
              <Text style={styles.signOutText}>Sign out</Text>
            </TouchableOpacity>
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <GameCard
          game={item}
          onPress={() => navigation.navigate('Game', { gameId: item.id, title: item.title })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.xl },
  header: { gap: 2, paddingBottom: spacing.xl },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: { fontSize: 34, fontWeight: '800', color: colors.text },
  date: { fontSize: 14, color: colors.textMuted, marginTop: spacing.xs },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.cardEdge,
  },
  email: { flexShrink: 1, fontSize: 13, color: colors.textFaint },
  signOut: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
  },
  signOutText: { fontSize: 13, fontWeight: '700', color: colors.accent },
});
