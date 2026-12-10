import { StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme';

/**
 * A single drawn number.
 *
 * Size is passed in rather than fixed: six balls have to fit across the
 * narrowest phone, and the row works out what that allows.
 */
export function NumberBall({ value, size = 46, bonus = false }) {
  return (
    <View
      style={[
        styles.ball,
        { width: size, height: size, borderRadius: radii.pill },
        bonus && { backgroundColor: colors.ballBonus },
      ]}
    >
      <Text
        style={[styles.text, { fontSize: Math.round(size * 0.38) }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ball: {
    backgroundColor: colors.ball,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  text: { fontWeight: '800', color: colors.ballText, paddingHorizontal: 4 },
});
