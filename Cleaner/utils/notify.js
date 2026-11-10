// Cleaner/utils/notify.js
import { showToast } from './showToast';

export const notifySuccess = (message) => {
  if (!message) return;
  try {
    showToast({ type: 1, message });
  } catch {}
};

export const notifyError = (message) => {
  const msg = message || 'Something went wrong. Please try again.';
  try {
    showToast({ type: 0, message: msg });
  } catch {}
};