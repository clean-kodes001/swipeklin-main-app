// Cleaner/utils/validatePhone.js
import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Validates a phone number against a 2-letter country code using libphonenumber-js.
 *
 *   validatePhoneNumber('14165551234', 'CA')  → { isValid: true, formatted: '+14165551234', error: '' }
 *   validatePhoneNumber('123', 'CA')          → { isValid: false, error: 'Enter a valid phone number' }
 *
 * The `defaultCountry` param defaults to 'CA' so callers that forget the
 * second arg don't lose accuracy on the Cleaner app (Canada-only).
 */
export const validatePhoneNumber = (phoneNumber, countryCode = 'CA') => {
  if (!phoneNumber || typeof phoneNumber !== 'string') {
    return { isValid: false, error: 'Phone field is required', formatted: '' };
  }
  const cleaned = phoneNumber.replace(/[\s\-().]/g, '');
  const cc = String(countryCode).toUpperCase();

  try {
    const parsed = parsePhoneNumberFromString(cleaned, cc);
    if (!parsed || !parsed.isValid()) {
      return { isValid: false, error: 'Enter a valid phone number', formatted: '' };
    }
    return { isValid: true, error: '', formatted: parsed.format('E.164') };
  } catch {
    return { isValid: false, error: 'Enter a valid phone number', formatted: '' };
  }
};

export default validatePhoneNumber;