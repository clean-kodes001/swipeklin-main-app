// src/lib/proccessErrorMessage.ts
import { showToast } from './showToast';

export const proccessErrorMessage = (e: any, category?: string): void => {
  let message: string;

  const raw =
    e?.response?.data?.message ??
    e?.message ??
    (typeof e === 'string' ? e : undefined);

  switch (raw) {
    case 'Internal Server Error':
    case 'Server Error':
      message = 'Error, please try again later.';
      break;
    case 'Unauthenticated.':
      message = 'Session expired. Please log in again.';
      break;
    case 'Network Error':
      message = 'Check your internet connection.';
      break;
    case 'Clean could not be found!':
      message = 'Your cleaning request has been cancelled.';
      break;
    default: {
      let text =
        raw ??
        (e as string) ??
        'An error has occurred.';

      const errors = e?.response?.data?.errors;
      if (errors && typeof errors === 'object') {
        const firstKey = Object.keys(errors)[0];
        if (firstKey && Array.isArray(errors[firstKey])) {
          text = errors[firstKey][0];
        }
      }

      message = String(text).replace(/\s*\(and \d+ more errors?\)/gi, '');
    }
  }

  showToast({
    type: message === 'Your clean has automatically ended!' ? 2 : 0,
    title: category,
    message,
  });
};