// Cleaner/utils/logHelper.js
/**
 * Dev-only logger. `logHelper(payload, 'some label')` prints during development
 * and is a no-op in production, so calls can stay in the codebase safely.
 */
const isDev = typeof __DEV__ !== 'undefined' && __DEV__;

export const logHelper = (value, label) => {
  if (!isDev) return;
  try {
    const tag = label ? `[${label}]` : '[log]';
    if (typeof value === 'object') {
      console.log(tag, JSON.stringify(value, null, 2));
    } else {
      console.log(tag, value);
    }
  } catch {
    // Ignore circular-reference or stringify failures.
  }
};

export default logHelper;