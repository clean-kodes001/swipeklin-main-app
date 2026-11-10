// Cleaner/utils/processSuccessMessage.js
import { showToast } from './showToast';

/**
 * Thin success-toast helper. Callers do `processSuccessMessage(i18n.t('toasts.x'))`.
 * If a caller passes an error-ish object by mistake, falls back to a generic message.
 */
export const processSuccessMessage = message => {
  showToast({
    type: 1,
    message: typeof message === 'string' ? message : 'Success',
  });
};

export default processSuccessMessage;