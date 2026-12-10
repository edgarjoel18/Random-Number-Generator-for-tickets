import { StyleSheet, Text, View } from 'react-native';
import { NumberRow } from './NumberRow';
import { colors, radii, spacing } from '../theme';

/**
 * One ticket and every line on it.
 *
 * Each ticket gets its own card so a screen of twenty doesn't read as one
 * hundred undifferentiated rows — the boundary is the thing people scan for
 * when checking a particular ticket.
 */
export function TicketCard({ number, lines }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Ticket {number}</Text>
        <Text style={styles.count}>
          {lines.length} {lines.length === 1 ? 'line' : 'lines'}
        </Text>
      </View>

      <View style={styles.rows}>
        {lines.map((numbers, i) => (
          <NumberRow
            key={i}
            numbers={numbers}
            // Card padding plus the screen's, so the balls size to fit.
            horizontalPadding={spacing.xl * 2 + spacing.lg * 2}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: { fontSize: 16, fontWeight: '800', color: colors.text, letterSpacing: 0.2 },
  count: { fontSize: 12, color: colors.textFaint },
  rows: { gap: spacing.sm },
});
