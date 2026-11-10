// Cleaner/lib/feedback/processSuccess.js
import { showToast } from '../../utils/showToast';

/**
 * Success-toast helper. Accepts either a raw string or an object with a
 * `message` field so callers can pass either style:
 *
 *   processSuccess('Saved')
 *   processSuccess({ message: 'Saved', title: 'Great!' })
 */
export const processSuccess = input => {
  let message = 'Success';
  let title = '';

  if (typeof input === 'string') {
    message = input;
  } else if (input && typeof input === 'object') {
    if (typeof input.message === 'string') message = input.message;
    if (typeof input.title === 'string') title = input.title;
  }

  showToast({ type: 1, message, title });
};

export default processSuccess;