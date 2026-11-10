// Customer/src/lib/feedback/processError.ts
// Port of the old app's proccessErrorMessage — keeps the exact message mapping
// so users see identical copy, and drops the "(and N more errors)" suffix that
// Laravel appends to validation errors.
import Toast from 'react-native-toast-message';

const mapMessage = (raw: string): string => {
  switch (raw) {
    case 'Internal Server Error':
    case 'Server Error':
      return 'Error, please try again later.';
    case 'Unauthenticated.':
      return 'Session expired. Please log in again.';
    case 'Network Error':
      return 'Check your internet connection.';
    case 'Clean could not be found!':
      return 'Your cleaning request has been canceled!';
    default:
      return raw;
  }
};

export const processError = (error: any): string => {
  const raw =
    error?.response?.data?.message ?? error?.message ?? String(error ?? '');

  let message = mapMessage(raw);

  const fieldErrors = error?.response?.data?.errors;
  if (fieldErrors && typeof fieldErrors === 'object') {
    const firstKey = Object.keys(fieldErrors)[0];
    if (firstKey && Array.isArray(fieldErrors[firstKey])) {
      message = String(fieldErrors[firstKey][0]);
    }
  }

  message = message.replace(/\s*\(and \d+ more errors?\)/i, '');

  Toast.show({
    type: 'error',
    text1: 'Error',
    text2: message,
    position: 'top',
    topOffset: 40,
    autoHide: true,
  });

  return message;
};