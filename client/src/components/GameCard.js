import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing } from '../theme';

/**
 * A game in the list. Tapping opens its draw.
 *
 * Deliberately shows no numbers — the point of the list is choosing a game, and
 * fetching every game's draw just to render a preview would make the first
 * screen slow for information nobody asked for yet.
 */
export function GameCard({ game, onPress }) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${game.title}. ${game.tagline}. Opens today's numbers.`}
    >
      <View style={styles.text}>
        <Text style={styles.title}>{game.title}</Text>
        <Text style={styles.tagline}>{game.tagline}</Text>
      </View>

      <View style={styles.chevron}>
        <Text style={styles.chevronText}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  text: { flexShrink: 1, gap: 4 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: 0.2 },
  tagline: { fontSize: 13, color: colors.textMuted },
  chevron: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronText: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
    marginTop: -2,
  },
});
