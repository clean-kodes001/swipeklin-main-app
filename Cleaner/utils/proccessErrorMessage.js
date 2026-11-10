// Cleaner/utils/proccessErrorMessage.js
import i18n from '../i18n/i18n';
import { showToast } from './showToast';
import { logHelper } from './logHelper';

/**
 * Inspects an Axios/network error and surfaces the most useful message
 * available: Laravel validation messages, `error` field, generic message,
 * or a translated fallback.
 *
 * Recognises the `{ errors: { field: [msg, ...] } }` shape Laravel 422
 * returns, and joins each field's messages with `\n`.
 */
export const proccessErrorMessage = error => {
  logHelper(error, 'api error');

  const data = error?.response?.data ?? error?.data ?? null;
  let message = '';

  if (data) {
    if (data.errors && typeof data.errors === 'object') {
      const firstField = Object.keys(data.errors)[0];
      const fieldErrors = data.errors[firstField];
      if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
        message = fieldErrors[0];
      } else if (typeof fieldErrors === 'string') {
        message = fieldErrors;
      }
    }
    if (!message && typeof data.message === 'string') message = data.message;
    if (!message && typeof data.error === 'string') message = data.error;
  }

  if (!message && typeof error?.message === 'string') {
    message = error.message;
  }

  if (!message) {
    message = i18n?.t
      ? i18n.t('toasts.error_try_later', { defaultValue: 'Error, Please try again later.' })
      : 'Error, Please try again later.';
  }

  showToast({ type: 0, message: String(message) });
};

export default proccessErrorMessage;