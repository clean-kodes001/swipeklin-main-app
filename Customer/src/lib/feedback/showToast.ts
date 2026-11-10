// Customer/src/lib/feedback/showToast.ts
import Toast from 'react-native-toast-message';

interface ShowToastArgs {
  /**
   * 0 → error (red), 1 → info (blue), 2 or omitted → success (green)
   * Mirrors the old app's mapping so existing call sites don't need changes.
   */
  type?: number;
  title?: string;
  message?: string;
  top?: number;
  bottom?: number;
}

export const showToast = ({
  type,
  title,
  message,
  top,
  bottom,
}: ShowToastArgs): void => {
  Toast.show({
    type: type === 1 ? 'info' : type === 0 ? 'error' : 'success',
    text1: title || 'Notification Message',
    text2: message,
    text1Style: {},
    text2Style: {},
    position: bottom ? 'bottom' : 'top',
    bottomOffset: bottom,
    topOffset: top || 30,
    autoHide: true,
    onPress: () => {
      Toast.hide();
    },
  });
};

export default showToast;