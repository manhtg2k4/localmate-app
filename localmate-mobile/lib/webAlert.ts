import { Alert, Platform, type AlertButton } from 'react-native';

/**
 * react-native-web ships `Alert.alert` as a no-op, so dialogs (confirm sign-out, "payment successful", …)
 * silently never appear in the browser. Re-implement it with window.alert / window.confirm.
 * iOS and Android keep the native Alert untouched.
 */
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const list = buttons ?? [];

    if (list.length <= 1) {
      window.alert(text);
      list[0]?.onPress?.();
      return;
    }

    // Two or more buttons: OK runs the "action" button (last non-cancel), Cancel runs the cancel button.
    const cancel = list.find((b) => b.style === 'cancel');
    const action = [...list].reverse().find((b) => b.style !== 'cancel') ?? list[list.length - 1];
    if (window.confirm(text)) action.onPress?.();
    else cancel?.onPress?.();
  };
}
