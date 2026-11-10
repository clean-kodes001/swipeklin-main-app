// Customer/src/lib/feedback/Toast.tsx
// Custom toast configuration — success / error / info, matching the old app's
// visual language (colored left border, width 90%, taps dismiss).
import React from 'react';
import Toast, {
  BaseToast,
  ErrorToast,
  InfoToast,
  ToastConfig,
} from 'react-native-toast-message';

const hide = () => Toast.hide();

export const ToastHost: React.FC = () => {
  const config: ToastConfig = {
    success: props => (
      <BaseToast
        {...props}
        text2NumberOfLines={3}
        contentContainerStyle={{ paddingVertical: 10, paddingHorizontal: 10 }}
        style={{
          borderLeftColor: '#198754',
          height: '100%',
          width: '90%',
        }}
        onPress={hide}
      />
    ),
    error: props => (
      <ErrorToast
        {...props}
        text2NumberOfLines={3}
        contentContainerStyle={{ paddingVertical: 10, paddingHorizontal: 10 }}
        style={{
          borderLeftColor: '#dc3545',
          height: '100%',
          width: '90%',
        }}
        onPress={hide}
      />
    ),
    info: props => (
      <InfoToast
        {...props}
        text2NumberOfLines={3}
        contentContainerStyle={{ paddingVertical: 10, paddingHorizontal: 10 }}
        style={{
          borderLeftColor: '#0dcaf0',
          height: '100%',
          width: '90%',
        }}
        onPress={hide}
      />
    ),
  };

  return <Toast config={config} />;
};

export default ToastHost;