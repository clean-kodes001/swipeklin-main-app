// Cleaner/utils/validatePostalCode.js
/**
 * Canadian postal code validator (offline).
 *
 *   validatePostalCode('M5V 3L9', 'CA', true)  → { isValid: true, formatted: 'M5V 3L9', error: '' }
 *   validatePostalCode('XYZ', 'CA', true)      → { isValid: false, error: 'Please enter a valid Canadian postal code (e.g., A1A 1A1)' }
 *
 * The third argument (`strict`) — when true — returns an `error` field;
 * when false, only `isValid`/`formatted`. Kept compatible with every
 * caller that passes it.
 */
const CA_POSTAL_RE = /^[ABCEGHJKLMNPRSTVXY]\d[ABCEGHJKLMNPRSTVWXYZ][ -]?\d[ABCEGHJKLMNPRSTVWXYZ]\d$/i;

export const validatePostalCode = (
  postalCode,
  countryCode = 'CA',
  strict = false,
) => {
  const empty = { isValid: false, formatted: '', error: '' };

  if (!postalCode || typeof postalCode !== 'string') {
    if (strict) empty.error = 'Postal code is required';
    return empty;
  }

  const trimmed = postalCode.trim().toUpperCase();
  if (!trimmed) {
    if (strict) empty.error = 'Postal code is required';
    return empty;
  }

  if (String(countryCode).toUpperCase() === 'CA') {
    if (!CA_POSTAL_RE.test(trimmed)) {
      return {
        isValid: false,
        formatted: '',
        error: strict
          ? 'Please enter a valid Canadian postal code (e.g., A1A 1A1)'
          : '',
      };
    }
    // Normalise to "A1A 1A1"
    const compact = trimmed.replace(/[ -]/g, '');
    const formatted = `${compact.slice(0, 3)} ${compact.slice(3)}`;
    return { isValid: true, formatted, error: '' };
  }

  // Fallback for other countries: accept 3+ alnum characters
  if (/^[A-Za-z0-9 -]{3,12}$/.test(trimmed)) {
    return { isValid: true, formatted: trimmed, error: '' };
  }
  return { isValid: false, formatted: '', error: strict ? 'Invalid postal code' : '' };
};

export default validatePostalCode;