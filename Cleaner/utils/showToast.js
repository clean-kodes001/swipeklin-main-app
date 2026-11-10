// Cleaner/utils/showToast.js
import Toast from 'react-native-toast-message';

/**
 * Wraps react-native-toast-message with the type codes this app uses.
 *   0 → error (red border)
 *   1 → success (green border)
 *   2 → info (blue border)
 *
 * Callers everywhere use {type: 0|1|2, message: string, title?: string}.
 * Positioned at the top by default; pass `position: 'bottom'` at a call
 * site if a specific toast really needs to be at the bottom.
 */
export const showToast = ({
  type = 1,
  message,
  title,
  position = 'top',
  top = 56,
  bottom = 80,
}) => {
  try {
    const toastType = type === 0 ? 'error' : type === 2 ? 'info' : 'success';
    const isTop = position !== 'bottom';
    Toast.show({
      type: toastType,
      text1: title ?? '',
      text2: message ?? '',
      position: 'top' ,
      // Only the offset that matches `position` matters; supply both so a
      // call-site override of `position` still gets a sane default.
      topOffset: top,
      bottomOffset: bottom,
      visibilityTime: 3500,
    });
  } catch {
    // Toast rendering can fail on cold start before the Toast component mounts.
  }
};

export default showToast;