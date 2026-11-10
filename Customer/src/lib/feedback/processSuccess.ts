// Customer/src/lib/feedback/processSuccess.ts
import Toast from 'react-native-toast-message';

export const processSuccess = (
  message: string,
  kind: 'success' | 'info' = 'success',
): void => {
  Toast.show({
    type: kind,
    text1: kind === 'info' ? 'Info' : 'Success',
    text2: message,
    position: 'top',
    topOffset: 40,
    autoHide: true,
  });
};