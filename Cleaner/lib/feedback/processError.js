// Cleaner/lib/feedback/processError.js
import { showToast } from '../../utils/showToast';
import { logHelper } from '../../utils/logHelper';

/**
 * Universal error normaliser. Screens and thunks that need "show the user
 * what went wrong" call this. Handles every error shape the API throws at us:
 *
 *   - Axios error     → error.response.data.message / error
 *   - Laravel 422     → error.response.data.errors{ field: [msg] }
 *   - Network failure → error.message ("Network Error", "timeout …")
 *   - Plain Error     → error.message
 *   - Raw string      → use as-is
 *
 * Signature accepts both:
 *   processError(error)             – typical
 *   processError({ message: '…' }) – pre-built message object
 */
export const processError = input => {
  let message = '';

  if (!input) {
    message = 'Something went wrong. Please try again.';
  } else if (typeof input === 'string') {
    message = input;
  } else {
    const data = input?.response?.data ?? input?.data ?? null;

    if (data) {
      // Laravel validation bag: errors.{field:[...]}
      if (data.errors && typeof data.errors === 'object') {
        const firstKey = Object.keys(data.errors)[0];
        const bag = data.errors[firstKey];
        if (Array.isArray(bag) && bag.length) message = bag[0];
        else if (typeof bag === 'string') message = bag;
      }
      if (!message && typeof data.message === 'string') message = data.message;
      if (!message && typeof data.error === 'string') message = data.error;
    }

    if (!message && typeof input.message === 'string') {
      message = input.message;
    }
  }

  if (!message) message = 'Something went wrong. Please try again.';

  logHelper({ message, input }, 'processError');

  showToast({ type: 0, message });
};

export default processError;