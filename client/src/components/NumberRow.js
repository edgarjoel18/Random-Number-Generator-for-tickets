import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { NumberBall } from './NumberBall';
import { colors, spacing } from '../theme';

const GAP = 6;
const MAX_BALL = 52;

/**
 * One line of a draw.
 *
 * Ball size is computed from the available width rather than hardcoded: six
 * balls at a fixed 54pt overflow a narrow phone, and letting them wrap would
 * break the one-line-per-row reading that makes a draw scannable.
 */
export function NumberRow({
  label,
  numbers,
  bonusLast = true,
  horizontalPadding = spacing.xl * 2 + spacing.xl * 2,
}) {
  const { width } = useWindowDimensions();

  const available = width - horizontalPadding;
  const size = Math.max(
    28,
    Math.min(MAX_BALL, Math.floor((available - GAP * (numbers.length - 1)) / numbers.length)),
  );

  return (
    <View style={styles.row}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.balls, { gap: GAP }]}>
        {numbers.map((n, i) => (
          // Position is the key: the same value can appear twice in a draw.
          // The final number is the bonus, drawn separately from the rest.
          <NumberBall
            key={`${n}-${i}`}
            value={n}
            size={size}
            bonus={bonusLast && i === numbers.length - 1}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  balls: { flexDirection: 'row', alignItems: 'center' },
});
