import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { colors, radii, spacing } from '../theme';

export function SignInScreen() {
  const { signIn, canSignIn, restoring, error } = useAuth();

  if (restoring) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center}>
        <Text style={styles.eyebrow}>Daily draw</Text>
        <Text style={styles.title}>Numbers</Text>
        <Text style={styles.blurb}>
          Sign in so your draw stays yours — the same numbers all day, on any device.
        </Text>

        <TouchableOpacity
          style={[styles.button, !canSignIn && styles.buttonDisabled]}
          onPress={signIn}
          disabled={!canSignIn}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Continue with Google</Text>
        </TouchableOpacity>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!canSignIn ? (
          // Almost always a missing client id rather than a real fault.
          <Text style={styles.hint}>
            Sign-in isn’t configured. Set EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID and
            EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in client/.env, then restart Expo.
          </Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: { fontSize: 38, fontWeight: '800', color: colors.text },
  blurb: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
    maxWidth: 320,
  },
  button: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: radii.md,
    minWidth: 260,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#0C1020', fontSize: 17, fontWeight: '800' },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', marginTop: spacing.lg },
  hint: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 18,
  },
});
