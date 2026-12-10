import { Alert, Platform } from 'react-native';

/**
 * Confirmation that works on both platforms.
 *
 * react-native-web does not implement Alert.alert — it silently does nothing,
 * so anything gated behind a confirm just stops working with no error at all.
 * The browser gets window.confirm instead: plainer, but real.
 *
 * Resolves true if confirmed, false if cancelled or dismissed.
 */
export function confirm({ title, message = '', confirmText = 'Yes' }) {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    return Promise.resolve(globalThis.confirm?.(text) ?? false);
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
