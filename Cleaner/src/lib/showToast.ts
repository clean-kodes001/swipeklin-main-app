// src/lib/showToast.ts
import Toast from 'react-native-toast-message';

interface ShowToastArgs {
  type: 0 | 1 | 2; // 0 = error, 1 = info, 2 = success
  title?: string;
  message: string;
  top?: number;
  bottom?: number;
}

export const showToast = ({ type, title, message, top, bottom }: ShowToastArgs): void => {
  Toast.show({
    type: type === 1 ? 'info' : type === 0 ? 'error' : 'success',
    text1: title || '',
    text2: message,
    position: bottom ? 'bottom' : 'top',
    bottomOffset: bottom,
    topOffset: top ?? 40,
    autoHide: true,
    onPress: () => Toast.hide(),
  });
};